import {
  STATIONS,
  STAFF_DEFS,
  UPGRADE_DEFS,
  LOCATIONS,
  MISSIONS,
  DAILY_REWARDS,
  TUTORIAL_STEPS,
  formatMoney,
  formatDuration,
} from './config.js';
import { SaveManager } from './SaveManager.js';
import { EconomyManager } from './EconomyManager.js';
import { AudioManager } from './AudioManager.js';
import { AdService, PurchaseService } from './AdService.js';
import { SceneManager } from './SceneManager.js';
import { StationManager } from './StationManager.js';
import { CustomerManager } from './CustomerManager.js';
import { StaffManager } from './StaffManager.js';
import { PROPERTIES, AI_INVESTORS, FACTORIES } from './empireConfig.js';
import { EmpireManager } from './EmpireManager.js';
import {highestOpenedLocation,ownsCafe,canManageCafe,switchCafe,getSavedCafePassiveRate} from './BusinessPortfolio.js';
import {CITY_SITES,citySiteState} from './CityEstate.js';
import {placeCityLabels} from './CityNavigation.js';
import {BRANCHES,activeBranch,branchState,branchRequirement,startBranch,finishBranch,switchBranch,normalizeFitout,fitoutDuration,startFitout,finishFitout} from './CafeBranches.js';
import {WorldClient} from './WorldClient.js';
import {WorldDirectory} from './WorldDirectory.js';
import {cityPreviewState} from './WorldSnapshot.js';
import {normalizeLogistics,createShipment,receiveShipment,shipmentRequirement,shipmentProgress,STOCK_CAPACITY} from './Logistics.js';
import {CONTRACTS,contractBoard,contractRequirement,fulfillContract} from './Contracts.js';
import {EXPANSION_NAMES,expansionStatus,expansionPlan,expansionRequirement,startExpansion,finishExpansion} from './BranchExpansion.js';
import {CAFE_TIERS,activateCafeFocus,cafeTier,normalizeCafeBuild,cafeBuildRequirement,startCafeBuild,finishCafeBuild,buildTimeLeft} from './CafeDevelopment.js';
import { NotificationService } from './NotificationService.js';
import { AnalyticsService } from './AnalyticsService.js';
import { uiIcon, stationIcon, locationIcon, staffIcon, propertyIcon } from './UiIcons.js';

const saveMgr = new SaveManager();
const economy = new EconomyManager();
const audio = new AudioManager();
const purchases = new PurchaseService();
const empireMgr = new EmpireManager();
const notifications = new NotificationService();
const analytics = new AnalyticsService();

let state = activateCafeFocus(saveMgr.load());
const onlineClient=new WorldClient();let connected=false,checkingConnection=false,firstConnection=true;
empireMgr.ensure(state);
audio.configure(state.settings);
let activeEmpireTab = 'properties';
let selectedCitySite=null;
let cityDirectoryOpen=false,cityDirectoryTab='cafes',showFutureCityLots=false,cityDirectorySignature='';
const cityLabelEls=new Map();let lastCityLabelAt=-Infinity;
let selectedVisitSite=null;
let deliveryFollow=false,deliveryHidden=false,deliveryLastUi=0,deliverySaveRetry=0,expansionSaveRetry=0;
const worldDirectory=new WorldDirectory({getState:()=>state,onVisit:openWorldVisit});

let activeTab = null;
let lastSheetSignature = null;
let bulkMode = '1';
let toastTimer = null;
let vipTimer = 26;
let vipActive = false;
let adTimer = null;
let adCancelFn = null;

// Elements
const fxLayer = document.getElementById('fx-layer');
const overlayLayer = document.getElementById('overlay-layer');
const orderEls = new Map();
const stationBarEls = new Map();

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function spawnFloatText(x, y, text) {
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

// Ad Service wired to Dev Mock Modal
const adService = new AdService(
  (label, { durationSec, onComplete, onCancel }) => {
    const modal = document.getElementById('modal-ad');
    document.getElementById('ad-title').textContent = label;
    document.getElementById('ad-bar').style.width = '0%';
    document.getElementById('ad-countdown').textContent = Math.ceil(durationSec);
    modal.classList.remove('hidden');
    adCancelFn = onCancel;

    const start = performance.now();
    clearInterval(adTimer);
    adTimer = setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      const pct = Math.min(100, (elapsed / durationSec) * 100);
      document.getElementById('ad-bar').style.width = `${pct}%`;
      document.getElementById('ad-countdown').textContent = Math.max(0, Math.ceil(durationSec - elapsed));
      if (elapsed >= durationSec) {
        clearInterval(adTimer);
        onComplete();
      }
    }, 60);
  },
  () => {
    clearInterval(adTimer);
    document.getElementById('modal-ad').classList.add('hidden');
  }
);

document.getElementById('btn-ad-cancel').addEventListener('click', () => {
  if (adCancelFn) adCancelFn();
  showToast('Ad cancelled — no reward granted');
});

// 3D Managers
const sceneMgr = new SceneManager(document.getElementById('canvas-wrap'), (hit) => {
  if(!connected)return;
  audio.unlock();
  if(sceneMgr.districtKind==='visit')return;
  if(hit.type==='city-site'&&state.cafeFocus)return;
  if(hit.type==='city-site'){selectCitySite(hit.id);return;}
  if (hit.type === 'vip') {
    onVipClicked();
    return;
  }
  if (hit.type === 'station') {
    handleStationTap(hit.stationId);
  }
});

sceneMgr.setQuality(state.settings.graphics);
sceneMgr.setVipVisible(false);
sceneMgr.setLighting(state.settings.lighting);
sceneMgr.applyLocation({...economy.getLocation(state),branchId:activeBranch(state).id,branchName:activeBranch(state).name});
sceneMgr.syncCityEstate(state);
sceneMgr.syncCafeConstruction(normalizeCafeBuild(state).job);

const stationMgr = new StationManager(sceneMgr, economy);
const customerMgr = new CustomerManager(sceneMgr);
const staffMgr = new StaffManager(sceneMgr);

stationMgr.syncWithState(state);
staffMgr.syncWithState(state);
sceneMgr.syncUpgrades(state.upgrades);

function gainCash(amount, screenPos, labelPrefix = '+$') {
  state.cash += amount;
  state.totalEarned += amount;
  if (screenPos && screenPos.visible) {
    spawnFloatText(screenPos.x, screenPos.y, `${labelPrefix}${formatMoney(amount)}`);
  }
}

function gainXp(amt) {
  state.xp += amt;
  const need = state.level * 120;
  if (state.xp >= need) {
    state.xp -= need;
    state.level++;
    state.gems += 5;
    audio.playUnlock();
    showToast(`🎉 Cafe Level ${state.level}! +5 ◆`);
  }
}

function deliverStationOrder(stationId) {
  const customerId = stationMgr.claimReady(stationId);
  if (!customerId) return;
  const res = customerMgr.completeOrder(customerId);
  const st = STATIONS.find((s) => s.id === stationId);
  if (!res || !st) return;

  let payout = economy.getStationPrice(st, state);
  const isTip = Math.random() < economy.getTipChance(state);
  if (isTip) payout *= 1.5;

  audio.playCash();
  gainCash(payout, res.screen, isTip ? 'TIP +$' : '+$');
  state.totalServed++;
  gainXp(25);
  advanceTutorialIfNeeded('serve');
  saveMgr.save(state);
}

function handleStationTap(stationId) {
  if ((state.stations[stationId] || 0) <= 0) {
    showToast('Unlock this station in the Stations tab!');
    return;
  }
  const rt = stationMgr.runtime.get(stationId);
  if (!rt) return;

  if (rt.state === 'ready') {
    deliverStationOrder(stationId);
    return;
  }
  if (rt.state === 'preparing') {
    audio.playBrew();
    stationMgr.boostManual(stationId, 0.9);
    return;
  }
  if (rt.state === 'idle') {
    const waiting = customerMgr.getWaitingForStation(stationId);
    if (waiting && stationMgr.startOrder(stationId, waiting.id, state)) {
      waiting.assigned = true;
      waiting.state = 'waiting';
      audio.playBrew();
      advanceTutorialIfNeeded('tap');
    } else {
      sceneMgr.pulseStation(stationId, false);
      showToast('No customer waiting for this item yet');
    }
  }
}

function onVipClicked() {
  if (!vipActive || Date.now() < (state.vipRewardAvailableAt||0)) return;
  const offer = Math.min(300*(state.locationIndex+1)**2,Math.max(80,Math.floor(economy.getActiveAutomatedRate(state,false)*25)));
  adService.showRewarded(`VIP Investor: +$${formatMoney(offer)}`, {
    onReward: () => {
      vipActive = false;
      vipTimer = 60;
      state.vipRewardAvailableAt=Date.now()+10*60*1000;
      sceneMgr.setVipVisible(false);
      audio.playUnlock();
      state.cash += offer;
      state.totalEarned += offer;
      showToast(`💼 Investor funded +$${formatMoney(offer)}!`);
      saveMgr.save(state);
      renderHud();
    },
  });
}

// Tutorial & Missions
function advanceTutorialIfNeeded(event) {
  if (state.tutorialDone) return;
  if (event === 'tap' && state.tutorialStep === 0) state.tutorialStep = 1;
  if (event === 'serve' && state.tutorialStep <= 1) state.tutorialStep = 2;
  if (event === 'upgrade' && state.tutorialStep <= 2) state.tutorialStep = 3;
  if (event === 'barista' && state.tutorialStep <= 3) state.tutorialStep = 4;
  if (event === 'latte' && state.tutorialStep <= 4) {
    state.tutorialDone = true;
    showToast('✨ Tutorial Complete! Have fun!');
  }
}

function getMissionProgress(m) {
  if (m.type === 'served') return state.totalServed;
  if (m.type === 'earned') return state.totalEarned;
  if (m.type === 'station_espresso') return state.stations.espresso || 0;
  if (m.type === 'station_iced_latte') return state.stations.iced_latte || 0;
  if (m.type === 'upgrade_seating') return state.upgrades.seating || 0;
  if(m.type==='location')return highestOpenedLocation(state);
  if(m.type==='property_count')return empireMgr.ensure(state).ownedProperties.length;
  if(m.type==='factory_count')return Object.values(empireMgr.ensure(state).facilities).filter(n=>n>0).length;
  if (m.type === 'staff_total') return Object.values(state.staff).reduce((a, b) => a + b, 0);
  return 0;
}

function missionLabel(m){return m.type==='location'?'Develop '+CAFE_TIERS[m.target].name:m.label;}
function renderObjectiveBanner() {
  const banner = document.getElementById('objective-banner');
  const txt = document.getElementById('objective-text');
  const btn = document.getElementById('objective-claim');

  // Check claimable mission first
  const nextMission = MISSIONS.find((m) => !['property_count','factory_count'].includes(m.type)&&!state.claimedMissions.includes(m.id));
  if (nextMission) {
    const prog = getMissionProgress(nextMission);
    if (prog >= nextMission.target) {
      banner.classList.remove('hidden');
      txt.textContent = `✅ ${missionLabel(nextMission)}`;
      btn.classList.remove('hidden');
      btn.onclick = () => {
        if(state.claimedMissions.includes(nextMission.id)||getMissionProgress(nextMission)<nextMission.target)return;
        state.claimedMissions.push(nextMission.id);
        state.cash += nextMission.rewardCash;
        state.gems += nextMission.rewardGems;
        audio.playUnlock();
        showToast(`Reward: +$${formatMoney(nextMission.rewardCash)} & +${nextMission.rewardGems} ◆`);
        saveMgr.save(state);
        renderAll();
      };
      return;
    }
  }

  btn.classList.add('hidden');
  if (!state.tutorialDone && TUTORIAL_STEPS[state.tutorialStep]) {
    banner.classList.remove('hidden');
    txt.textContent = TUTORIAL_STEPS[state.tutorialStep].text;
  } else if (nextMission) {
    const prog = Math.min(nextMission.target, Math.floor(getMissionProgress(nextMission)));
    banner.classList.remove('hidden');
    txt.textContent = `🎯 ${missionLabel(nextMission)} (${formatMoney(prog)}/${formatMoney(nextMission.target)})`;
  } else {
    banner.classList.add('hidden');
  }
}

// ---------- UI Rendering ----------

function renderHud() {
  document.getElementById('hud-cash').textContent = formatMoney(state.cash);
  document.getElementById('hud-rate').textContent = `+${formatMoney(economy.getAutomatedIncomePerSec(state))}/s`;
  document.getElementById('hud-gems').textContent = state.gems;

  const loc = economy.getLocation(state);
  const locIcon = document.getElementById('hud-loc-icon');
  if (locIcon.dataset.location !== loc.id) { locIcon.dataset.location = loc.id; locIcon.innerHTML = locationIcon(loc.visualId||loc.id); }
  document.getElementById('hud-loc-name').textContent = loc.name;
  document.getElementById('hud-branch-label').textContent=activeBranch(state).name;
  document.getElementById('btn-city-overview').classList.toggle('hidden',!!sceneMgr.districtScene&&sceneMgr.districtKind!=='city');
  document.getElementById('cozy-lighting-setting').classList.toggle('hidden',cafeTier(state)===0);
  renderCafeBuildHud();
  document.getElementById('hud-level').textContent = `Lv ${state.level}`;
  const need = state.level * 120;
  document.getElementById('hud-xp-fill').style.width = `${Math.min(100, (state.xp / need) * 100)}%`;

  const pLeft = (state.boosts.profitEnd - Date.now()) / 1000;
  const rLeft = (state.boosts.rushEnd - Date.now()) / 1000;
  document.getElementById('timer-profit').textContent = pLeft > 0 ? formatDuration(pLeft) : 'AD';
  document.getElementById('timer-rush').textContent = rLeft > 0 ? formatDuration(rLeft) : 'AD';

  const canStaff = STAFF_DEFS.some((d) => (state.staff[d.id] || 0) < d.maxLevel && state.cash >= economy.getStaffCost(d, state.staff[d.id] || 0) && !economy.getStaffRequirement(d,state.staff[d.id]||0,state));
  const canUpg = UPGRADE_DEFS.some((d) => (state.upgrades[d.id] || 0) < d.maxLevel && state.cash >= economy.getUpgradeCost(d, state.upgrades[d.id] || 0) && !economy.getUpgradeRequirement(d,state.upgrades[d.id]||0,state));
  document.getElementById('dot-staff').classList.toggle('hidden', !canStaff);
  document.getElementById('dot-upgrades').classList.toggle('hidden', !canUpg);

  renderObjectiveBanner();
}

function sheetSignature() {
  // Keep row controls stable while cash/HUD update. Rebuild only when the
  // current tab's prices, levels, or affordability actually change.
  const canAfford = cost => state.cash >= cost;
  let data = [];
  if (activeTab === 'stations') data = STATIONS.map(st => {
    const lvl = state.stations[st.id] || 0;
    const bulk = economy.getBulkUpgrade(st,lvl,bulkMode,state.cash,economy.getStationLimit(state));
    return [lvl,bulk.count,bulk.cost,canAfford(bulk.cost),economy.getStationLimit(state),economy.getStationCapMessage(state),economy.getStationUnlockRequirement(st,state),economy.getStationPrice(st,state),economy.getStationPrepTime(st,state)];
  });
  if (activeTab === 'staff') data = STAFF_DEFS.map(d=>[state.staff[d.id]||0,canAfford(economy.getStaffCost(d,state.staff[d.id]||0)),economy.getStaffRequirement(d,state.staff[d.id]||0,state)]);
  if (activeTab === 'upgrades') data = UPGRADE_DEFS.map(d=>[state.upgrades[d.id]||0,canAfford(economy.getUpgradeCost(d,state.upgrades[d.id]||0)),economy.getUpgradeRequirement(d,state.upgrades[d.id]||0,state),normalizeFitout(state)[d.id]?Math.ceil(buildTimeLeft(normalizeFitout(state)[d.id])/1000):null]);
  if (activeTab === 'build') {const j=normalizeCafeBuild(state).job;data=[cafeTier(state),j?.target,j?Math.ceil(buildTimeLeft(j)/1000):null,...CAFE_TIERS.map((p,i)=>cafeBuildRequirement(state,i)),branchState(state).active,branchState(state).job?Math.ceil(buildTimeLeft(branchState(state).job)/1000):null,...BRANCHES.map(b=>[!!branchState(state).owned[b.id],branchRequirement(state,b.id)])];}
  if (activeTab === 'cities') data = [state.locationIndex,highestOpenedLocation(state),...LOCATIONS.map((loc,idx)=>[canAfford(loc.unlockCost),economy.getCityRequirement(state,idx),canManageCafe(state,idx)])];
  if (activeTab === 'shop') data = [state.gems,state.noAds];
  return JSON.stringify([activeTab,bulkMode,data]);
}

function renderBranches(wrap){
 const n=branchState(state),section=document.createElement('section');section.className='branch-section';
 const h=document.createElement('h3');h.textContent='My café branches';section.append(h);
 for(const b of BRANCHES){
  const row=document.createElement('div');row.className='row-card branch-row';row.dataset.branch=b.id;
  const details=document.createElement('div');details.className='row-info';const title=document.createElement('h4');title.textContent=b.name;const p=document.createElement('p');const button=document.createElement('button');button.className='btn btn-sage';
  if(n.owned[b.id]){p.textContent=CAFE_TIERS[n.owned[b.id].locationIndex].name+' · '+(n.active===b.id?'Currently managing':'Owned');button.textContent=n.active===b.id?'ACTIVE':'Manage';button.disabled=n.active===b.id;button.onclick=()=>manageBranch(b.id);}
  else if(n.job?.id===b.id){p.textContent='Building · '+formatDuration(buildTimeLeft(n.job)/1000)+' left';button.textContent='Building';button.disabled=true;}
  else{const req=branchRequirement(state,b.id);p.textContent='$'+formatMoney(b.cost)+' · '+formatDuration(b.duration/1000)+(req?' · '+req:' · Ready');button.textContent='Build branch';button.className='btn btn-amber';button.disabled=!!req;button.onclick=()=>{if(!connected)return;const next=startBranch(state,b.id);if(!next||!saveMgr.save(next))return;state=next;lastSheetSignature=null;renderAll();showToast('Branch construction started');};}
  details.append(title,p);row.append(details,button);section.append(row);
 }wrap.append(section);
}
function manageBranch(id){
 if(!connected)return;const next=switchBranch(state,id);if(!next||!saveMgr.save(next))return;
 state=next;customerMgr.clear();stationMgr.resetRuntime();sceneMgr.applyLocation({...economy.getLocation(state),branchId:id,branchName:activeBranch(state).name});stationMgr.syncWithState(state);staffMgr.syncWithState(state);sceneMgr.syncUpgrades(state.upgrades);sceneMgr.syncCafeConstruction(normalizeCafeBuild(state).job);lastSheetSignature=null;renderAll();showToast('Managing '+activeBranch(state).name);
}
function tickBranchWorks(now){
 const branch=finishBranch(state,now);
 if(branch&&saveMgr.save(branch)){state=branch;lastSheetSignature=null;showToast('New café branch is ready!');}
 const fitted=finishFitout(state,now);
 if(fitted&&saveMgr.save(fitted)){const before=state.upgrades;state=fitted;stationMgr.syncWithState(state);for(const d of UPGRADE_DEFS)if(before[d.id]!==state.upgrades[d.id])sceneMgr.syncUpgrades(state.upgrades,d.id);lastSheetSignature=null;showToast('Café installation completed!');}
}
function renderCafeBuildPanel(wrap){
 const current=cafeTier(state),job=normalizeCafeBuild(state).job;
 const info=document.createElement('div');info.className='cafe-build-intro';
 info.textContent='Build in real time. Keep serving while construction runs, or return later. No gems or ads required.';
 wrap.append(info);
 for(let i=0;i<CAFE_TIERS.length;i++){
  const plan=CAFE_TIERS[i],card=document.createElement('div');card.className='row-card cafe-build-row';card.dataset.cafeTier=i;
  const details=document.createElement('div');details.className='row-info';
  const title=document.createElement('h4');title.textContent='Stage '+(i+1)+' · '+plan.name;
  const description=document.createElement('p');description.textContent=plan.description;
  const meta=document.createElement('p');meta.className='cafe-build-meta';
  const button=document.createElement('button');button.className='btn btn-amber';
  if(i<=current){meta.textContent=i===current?'Current café':'Completed';button.textContent=i===current?'ACTIVE':'BUILT';button.className='btn btn-sage';button.disabled=true;}
  else if(job?.target===i){meta.textContent='Under construction · '+formatDuration(buildTimeLeft(job)/1000)+' left';button.textContent='Building';button.disabled=true;
    const progress=document.createElement('div');progress.className='cafe-build-meter';const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,(1-buildTimeLeft(job)/plan.duration)*100))+'%';progress.append(fill);details.append(title,description,meta,progress);
  }else{const req=cafeBuildRequirement(state,i);meta.textContent='$'+formatMoney(plan.cost)+' · '+formatDuration(plan.duration/1000)+(req?' · '+req:' · Ready to construct');button.textContent='Build';button.disabled=!!req;button.onclick=()=>beginCafeDevelopment(i);}
  if(!details.firstChild)details.append(title,description,meta);card.append(details,button);wrap.append(card);
 }
 renderBranches(wrap);
}
function beginCafeDevelopment(target){
 const next=startCafeBuild(state,target,Date.now());if(!next){showToast(cafeBuildRequirement(state,target)||'Construction unavailable');return;}
 if(!saveMgr.save(next)){showToast('Save failed. You were not charged.');return;}
 state=next;sceneMgr.syncCafeConstruction(state.cafeDevelopment.job);audio.playUnlock();showToast('Construction started · '+CAFE_TIERS[target].name);lastSheetSignature=null;renderAll();
}
let cafeBuildRetry=0;
function tickCafeDevelopment(now){
 if(now<cafeBuildRetry||sceneMgr.districtKind==='visit')return;
 const next=finishCafeBuild(state,now);if(!next)return;
 if(!saveMgr.save(next)){cafeBuildRetry=now+1000;return;}
 state=next;customerMgr.clear();stationMgr.resetRuntime();sceneMgr.applyLocation({...economy.getLocation(state),branchId:activeBranch(state).id,branchName:activeBranch(state).name});
 stationMgr.syncWithState(state);staffMgr.syncWithState(state);sceneMgr.syncUpgrades(state.upgrades);sceneMgr.syncCafeConstruction(null);
 audio.playUnlock();showToast(CAFE_TIERS[cafeTier(state)].name+' construction complete!');lastSheetSignature=null;renderAll();
}
function renderCafeBuildHud(){
 const job=normalizeCafeBuild(state).job,bar=document.getElementById('cafe-build-hud');
 const branch=branchState(state).job,fit=Object.entries(normalizeFitout(state))[0];
 const active=job||branch||fit?.[1];
 bar.classList.toggle('hidden',!active||activeTab==='build'||sceneMgr.districtKind==='visit');if(!active)return;
 if(!job){document.getElementById('cafe-build-hud-name').textContent=branch?'Building '+BRANCHES.find(b=>b.id===branch.id).name:'Installing '+UPGRADE_DEFS.find(d=>d.id===fit[0]).name;
 document.getElementById('cafe-build-hud-time').textContent=formatDuration(buildTimeLeft(active)/1000)+' left';
 document.getElementById('cafe-build-hud-fill').style.width=(100*(1-buildTimeLeft(active)/(active.endAt-active.startAt)))+'%';return;}
 document.getElementById('cafe-build-hud-name').textContent='Building '+CAFE_TIERS[job.target].name;
 document.getElementById('cafe-build-hud-time').textContent=formatDuration(buildTimeLeft(job)/1000)+' left';
 document.getElementById('cafe-build-hud-fill').style.width=Math.max(0,Math.min(100,(1-buildTimeLeft(job)/CAFE_TIERS[job.target].duration)*100))+'%';
}
function renderSheetContent() {
  const wrap = document.getElementById('sheet-content');
  const bulkEl = document.getElementById('bulk-toggle');
  if (!activeTab) return;
  const signature = sheetSignature();
  if (signature === lastSheetSignature) return;
  lastSheetSignature = signature;

  bulkEl.classList.toggle('hidden', activeTab !== 'stations');
  document.getElementById('sheet-title').textContent = activeTab==='build'?'Develop cafés':activeTab.charAt(0).toUpperCase() + activeTab.slice(1);
  const buildNext=(state.locationIndex===1?[2,5,10,18,25,40,45,50,55,60]:[2,5,10,18,25,40,60,85]).find(n=>n>(state.stations.espresso||0));
  document.getElementById('sheet-subtitle').textContent = ({stations:buildNext?'Next construction: Espresso Lv '+buildNext:'Fully developed equipment',staff:'Build your café team',upgrades:'Improve your café',cities:'Your café network · build & manage',build:'My café network · gradual development',shop:'Optional rewards & boosts'})[activeTab] || '';
  const previousScroll=wrap.scrollTop;wrap.innerHTML = '';

  if (activeTab === 'stations') {
    STATIONS.forEach((st) => {
      const lvl = state.stations[st.id] || 0;
      const bulk = economy.getBulkUpgrade(st, lvl, bulkMode, state.cash,economy.getStationLimit(state));
      const requirement=economy.getStationUnlockRequirement(st,state);
      const capText=bulk.capped?economy.getStationCapMessage(state):'';
      const canBuy = !requirement && !bulk.capped && state.cash >= bulk.cost;
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${uiIcon(st.id)}</div>
          <div class="row-info">
            <h4>${st.name} ${lvl > 0 ? `Lv ${lvl}` : '(Locked)'}</h4>
            <p>${lvl > 0 ? `$${formatMoney(economy.getStationPrice(st, state))} · ${economy.getStationPrepTime(st, state).toFixed(1)}s` : `Base $${st.basePrice} · ${st.basePrepTime}s`}${requirement?' · '+requirement:''}${capText?' · '+capText:''}</p>
          </div>
        </div>
        <button class="btn ${bulk.isUnlock ? 'btn-amber' : 'btn-sage'}" ${canBuy ? '' : 'disabled'}>
          ${bulk.capped ? 'Local max' : requirement ? 'Locked' : bulk.isUnlock ? `Unlock $${formatMoney(bulk.cost)}` : `+${bulk.count} · $${formatMoney(bulk.cost)}`}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (!canBuy || state.cash < bulk.cost || economy.getStationUnlockRequirement(st,state)) return;
        state.cash -= bulk.cost;
        state.stations[st.id] = lvl + bulk.count;
        if (bulk.isUnlock) {
          audio.playUnlock();
          sceneMgr.cameraCtrl.focusOn(st.pos, 1.25);
          const p = sceneMgr.stationMeshes.get(st.id).position.clone();
          p.y += 1.6;
          sceneMgr.spawnConfetti(p, 24);
          showToast(`${st.emoji} ${st.name} Unlocked!`);
          if (st.id === 'iced_latte') advanceTutorialIfNeeded('latte');
        } else {
          audio.playUpgrade();
          sceneMgr.pulseStation(st.id, true);
          advanceTutorialIfNeeded('upgrade');
        }
        stationMgr.syncWithState(state);
        sceneMgr.upgradeStation(st.id,bulk.isUnlock,lvl,lvl+bulk.count);
        if(!bulk.isUnlock)showToast(`${st.name} · Level ${lvl+bulk.count}!`);
        saveMgr.save(state);
        renderAll();
      };
      wrap.appendChild(card);
    });
  } else if (activeTab === 'staff') {
    STAFF_DEFS.forEach((def) => {
      const lvl = state.staff[def.id] || 0;
      const isMax = lvl >= def.maxLevel;
      const cost = economy.getStaffCost(def, lvl);
      const requirement = economy.getStaffRequirement(def,lvl,state);
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${staffIcon(def.id)}</div>
          <div class="row-info">
            <h4>${def.name} (${lvl}/${def.maxLevel})</h4>
            <p>${def.role}${requirement?' · '+requirement:''}</p>
          </div>
        </div>
        <button class="btn btn-sage" ${!isMax && !requirement && state.cash >= cost ? '' : 'disabled'}>
          ${isMax ? 'MAX' : requirement?'Locked':`$${formatMoney(cost)}`}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (isMax || economy.getStaffRequirement(def,lvl,state) || state.cash < cost) return;
        state.cash -= cost;
        state.staff[def.id] = lvl + 1;
        audio.playUnlock();
        staffMgr.syncWithState(state,def.id);
        if (def.id === 'barista') {
          showToast('🤖 Automated brewing active!');
          advanceTutorialIfNeeded('barista');
        }
        saveMgr.save(state);
        renderAll();
      };
      wrap.appendChild(card);
    });
  } else if (activeTab === 'upgrades') {
    UPGRADE_DEFS.forEach((def) => {
      const lvl = state.upgrades[def.id] || 0;
      const isMax = lvl >= def.maxLevel;
      const cost = economy.getUpgradeCost(def, lvl);
      const requirement=economy.getUpgradeRequirement(def,lvl,state);
      const job=normalizeFitout(state)[def.id];
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${uiIcon(def.id)}</div>
          <div class="row-info">
            <h4>${def.name} (${lvl}/${def.maxLevel})</h4>
            <p>${def.desc}${sceneMgr.usesDetailedWorld ? (def.id==='seating'?' · Builds patio furniture':def.id==='decor'?' · Adds landscaping':def.id==='beans'?' · Stock shelf upgrades':' · Boiler equipment upgrades') : ''}${requirement?' · '+requirement:''}${job?' · Installing, '+formatDuration(buildTimeLeft(job)/1000)+' left':isMax?'':' · '+formatDuration(fitoutDuration(def.id,lvl)/1000)+' installation'}</p>
          </div>
        </div>
        <button class="btn btn-sage" ${!job && !isMax && !requirement && state.cash >= cost ? '' : 'disabled'}>
          ${job?'Installing':isMax ? 'MAX' : requirement?'Locked':`$${formatMoney(cost)}`}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        const next=startFitout(state,def,economy);
        if(!connected||!next||!saveMgr.save(next))return;
        state=next;audio.playUpgrade();showToast(def.name+' installation started');lastSheetSignature=null;renderAll();
      };
      wrap.appendChild(card);
    });
  } else if (activeTab === 'build') {
    renderCafeBuildPanel(wrap);wrap.scrollTop=previousScroll;
  } else if (activeTab === 'cities') {
    const highest=highestOpenedLocation(state);
    LOCATIONS.forEach((loc,idx)=>{
      const current=idx===state.locationIndex,owned=ownsCafe(state,idx),next=idx===highest+1;
      const requirement=next?economy.getCityRequirement(state,idx):'';
      const saved=state.locationProgress?.[loc.id],manage=canManageCafe(state,idx);
      const passive=owned&&!current?getSavedCafePassiveRate(state,idx):0;
      const card=document.createElement('div');card.className='row-card';
      const label=current?'ACTIVE':owned?(manage?'Manage':'Archived'):(next&&!requirement?'Build $'+formatMoney(loc.unlockCost):'Locked');
      card.innerHTML=`<div class="row-left"><div class="row-icon">${locationIcon(loc.id)}</div><div class="row-info">
        <h4>${loc.name} · ${loc.multiplier}×</h4>
        <p>${current?'Currently managing':owned?(manage?'Operating · +$'+formatMoney(passive)+'/s passive':'Legacy operating record · +$'+formatMoney(passive)+'/s'):loc.desc+(requirement?' · '+requirement:'' )}</p>
        </div></div>${current?'<span class="lvl-tag">ACTIVE</span>':`<button class="btn ${owned?'btn-sage':'btn-amber'}" data-cafe-action ${(owned?manage:next&&!requirement&&state.cash>=loc.unlockCost)?'':'disabled'}>${label}</button>`}`;
      const btn=card.querySelector('[data-cafe-action]');
      if(btn)btn.onclick=()=>changeManagedCafe(idx,!owned);
      // A separate map affordance for an already owned passive café.
      if(owned&&!current){
        const actions=document.createElement('div');actions.className='site-actions';
        actions.appendChild(btn);
        const map=document.createElement('button');map.className='btn btn-cream';map.textContent='Locate';map.onclick=()=>selectCitySite('cafe_'+loc.id);actions.appendChild(map);card.appendChild(actions);
      }
      wrap.appendChild(card);
    });
  } else if (activeTab === 'shop') {
    const items = [
      { icon: 'video', title: 'Free Gems', desc: 'Watch mock ad for +15 ◆', btn: 'Watch Ad', cls: 'btn-amber', fn: () => {
        adService.showRewarded('Free +15 Gems', {
          onReward: () => { state.gems += 15; audio.playBoost(); showToast('+15 ◆ earned!'); saveMgr.save(state); renderAll(); },
        });
      }},
      { icon: 'boost', title: 'Golden Hour', desc: '30m 2× Profit (20 ◆)', btn: '20 ◆', cls: 'btn-gem', fn: () => {
        if (state.gems < 20) return showToast('Not enough Gems');
        state.gems -= 20;
        state.boosts.profitEnd = Math.min(Date.now()+60*60000,Math.max(Date.now(), state.boosts.profitEnd) + 30 * 60000);
        audio.playBoost(); showToast('2× Profit extended!'); saveMgr.save(state); renderAll();
      }},
      { icon: 'shield', title: 'Remove Forced Ads', desc: 'DEV mock purchase ($2.99)', btn: state.noAds ? 'Owned' : '$2.99', cls: 'btn-sage', disabled: state.noAds, fn: () => {
        purchases.purchase('remove_ads', () => { state.noAds = true; audio.playUnlock(); showToast('Mock purchase complete'); saveMgr.save(state); renderAll(); });
      }},
    ];
    items.filter(it=>it.title!=='Remove Forced Ads').forEach((it) => {
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `<div class="row-left"><div class="row-icon">${uiIcon(it.icon)}</div><div class="row-info"><h4>${it.title}</h4><p>${it.desc}</p></div></div><button class="btn ${it.cls}" ${it.disabled ? 'disabled' : ''}>${it.btn}</button>`;
      card.querySelector('button').onclick = it.fn;
      wrap.appendChild(card);
    });
  }
}

function closeCityDirectory(){
  worldDirectory.unmount();
  cityDirectoryOpen=false;
  document.getElementById('city-directory').classList.add('hidden');
  document.getElementById('btn-city-overview').setAttribute('aria-expanded','false');
  cityDirectorySignature='';
  sceneMgr.cameraCtrl.setPanelOpen(!!activeTab);
}
function openCityDirectory(tab='cafes'){
  deliveryFollow=false;
  closeCitySite();closeManagementDrawer();
  if(tab!=='world')return;
  cityDirectoryTab='world';cityDirectoryOpen=true;cityDirectorySignature='';
  sceneMgr.cameraCtrl.reset();
  sceneMgr.cameraCtrl.setPanelOpen(true);
  document.getElementById('city-directory').classList.remove('hidden');
  document.getElementById('btn-city-overview').setAttribute('aria-expanded','true');
  renderCityDirectory();
}
function returnFromCityDirectory(){
  closeCityDirectory();closeCitySite();
  if(sceneMgr.districtKind==='city')returnToCafe();else sceneMgr.cameraCtrl.reset();
}
function renderCityDirectory(){
  if(!cityDirectoryOpen)return;
  if(state.cafeFocus)cityDirectoryTab='world';
  const directory=document.getElementById('city-directory');
  directory.classList.toggle('world-mode',cityDirectoryTab==='world');
  directory.classList.toggle('contract-mode',cityDirectoryTab==='contracts');
  if(cityDirectoryTab==='world'){
    document.getElementById('city-directory-summary').textContent='Players, saved friends and demo cafés';
    document.querySelectorAll('[data-city-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.cityTab==='world');b.setAttribute('aria-pressed',String(b.dataset.cityTab==='world'));});
    const list=document.getElementById('city-directory-list');
    if(worldDirectory.container!==list){cityDirectorySignature='world';worldDirectory.mount(list);}
    return;
  }
  if(worldDirectory.container)worldDirectory.unmount();
  if(cityDirectoryTab==='contracts'){renderContracts();return;}
  const highest=highestOpenedLocation(state),owned=[highest+1,empireMgr.ensure(state).ownedProperties.length,Object.values(empireMgr.ensure(state).facilities).filter(n=>n>0).length];
  const summary=document.getElementById('city-directory-summary');
  summary.textContent=owned[0]+' cafés · '+owned[2]+' factories · '+owned[1]+' properties';
  const nextId=highest+1,next=LOCATIONS[nextId],progress=next?economy.getCityProgress(state,nextId):null;
  const nextBox=document.getElementById('city-next-cafe');
  if(next&&progress){
    const req=economy.getCityRequirement(state,nextId);
    const progressPercent=Math.min(100,Math.round(progress.served/Math.max(1,progress.orders)*100));
    const msg=progress.remaining?progress.remaining.toLocaleString()+' more customers':req||'Ready to build';
    const nextText='<strong>Next café: '+next.name+'</strong><div class="city-unlock-progress"><span style="width:'+progressPercent+'%"></span></div>'+progress.served.toLocaleString()+' / '+progress.orders.toLocaleString()+' served · '+msg;
    if(nextBox.innerHTML!==nextText)nextBox.innerHTML=nextText;
  }else nextBox.innerHTML='<strong>All five cafés built</strong> Manage any owned branch below.';
  document.querySelectorAll('[data-city-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.cityTab===cityDirectoryTab);b.setAttribute('aria-pressed',String(b.dataset.cityTab===cityDirectoryTab));});
  const future=document.getElementById('city-show-future');future.checked=showFutureCityLots;
  const sites=CITY_SITES.filter(s=>s.kind===cityDirectoryTab);
  const sig=JSON.stringify([cityDirectoryTab,state.locationIndex,highest,state.totalServed,sites.map(site=>{
    const s=citySiteState(state,site);
    if(site.kind==='factories')return [s.owned,s.level,empireMgr.factoryRequirement(state,site.id),state.cash>=empireMgr.getFacilityCost(state,site.entry)];
    if(site.kind==='properties')return [s.owned,empireMgr.propertyRequirement(state,site.id),state.cash>=site.entry.purchasePrice];
    return [s.owned,s.active,s.manageable,s.level,s.staff,s.rate,s.expansionStage,!!s.expansionJob,state.cash>=site.entry.unlockCost,economy.getCityRequirement(state,site.index)];
  })]);
  if(sig===cityDirectorySignature)return;
  cityDirectorySignature=sig;
  const list=document.getElementById('city-directory-list'),scroll=list.scrollTop;list.replaceChildren();
  for(const site of sites){
    const s=citySiteState(state,site),row=document.createElement('div');row.className='city-directory-row'+(s.owned?' owned':'');row.dataset.citySite=site.id;
    let status='',action='',disabled=false,run=null;
    if(site.kind==='cafes'){
      if(s.active){status='MY CAFE · Currently managing';action='Return to café';run=returnFromCityDirectory;}
      else if(s.owned){status='MY CAFE · Espresso Lv '+s.level+' · Passive +$'+formatMoney(s.rate)+'/s';action=s.manageable?'Manage café':'Archived';disabled=!s.manageable;run=()=>changeManagedCafe(site.index,false);}
      else if(site.index===nextId){
        const req=economy.getCityRequirement(state,site.index);
        status='NEXT CAFE · '+(progress?.remaining?progress.remaining.toLocaleString()+' more customers':req||'Ready to build')+' · $'+formatMoney(site.entry.unlockCost);
        action=req?'Locked':'Build $'+formatMoney(site.entry.unlockCost);disabled=!!req||state.cash<site.entry.unlockCost;run=()=>changeManagedCafe(site.index,true);
      }else{status='FUTURE CAFE · Open earlier cafés first';action='Locked';disabled=true;}
    }else if(site.kind==='factories'){
      const req=empireMgr.factoryRequirement(state,site.id);
      status=s.owned?'MY FACTORY · Lv '+s.level+' · Net +$'+formatMoney((site.entry.outputPerSec-site.entry.opCostPerSec)*s.level)+'/s':'FUTURE FACTORY · '+(req||'Ready to build');
      action=s.owned?'Inspect / upgrade':req?'Requirements':'Build site';run=()=>selectCitySite(site.id);
    }else{
      const req=empireMgr.propertyRequirement(state,site.id);
      status=s.owned?'MY PROPERTY · +$'+formatMoney(site.entry.passiveIncome)+'/s passive':'FUTURE PROPERTY · '+(req||'Ready to buy');
      action=s.owned?'Inspect':req?'Requirements':'Buy property';run=()=>selectCitySite(site.id);
    }
    if(site.kind==='cafes'&&s.owned)status+=' · '+(s.expansionJob?'Building':EXPANSION_NAMES[s.expansionStage||0]);
    const main=document.createElement('div');main.className='dir-row-main';
    const icon=document.createElement('div');icon.className='row-icon';icon.innerHTML=site.kind==='cafes'?locationIcon(site.entry.id):site.kind==='factories'?uiIcon('factory'):propertyIcon(site.id);
    const info=document.createElement('div');info.className='dir-row-info';const title=document.createElement('h3');title.textContent=site.entry.name;
    const detail=document.createElement('p');detail.textContent=status;info.append(title,detail);main.append(icon,info);row.appendChild(main);
    const buttons=document.createElement('div');buttons.className='dir-row-actions';
    if(!s.active||site.kind==='cafes'){const locate=document.createElement('button');locate.className='btn btn-cream';locate.textContent='Locate';locate.onclick=()=>selectCitySite(site.id);buttons.appendChild(locate);}
    const btn=document.createElement('button');btn.className='btn '+(s.owned?'btn-sage':'btn-amber');btn.textContent=action;btn.disabled=disabled;btn.onclick=run;buttons.appendChild(btn);row.appendChild(buttons);list.appendChild(row);
  }
  list.scrollTop=scroll;
}
document.getElementById('city-directory-close').onclick=closeCityDirectory;
document.querySelectorAll('[data-city-tab]').forEach(b=>b.onclick=()=>{cityDirectoryTab=b.dataset.cityTab;cityDirectorySignature='';document.getElementById('city-directory-list').scrollTop=0;renderCityDirectory();});
document.getElementById('city-show-future').onchange=e=>{showFutureCityLots=e.target.checked;lastCityLabelAt=-Infinity;};

function syncCityLabels(now){
  if(now-lastCityLabelAt<65)return;lastCityLabelAt=now;
  const layer=document.getElementById('city-label-layer');
  if(state.cafeFocus){layer.classList.add('hidden');return;}
  const visiting=sceneMgr.districtKind==='visit';
  if((!sceneMgr.cityFabric&&!visiting)||document.querySelector('.modal:not(.hidden)')||activeTab){layer.classList.add('hidden');return;}
  layer.classList.remove('hidden');
  const markers=visiting?sceneMgr.getVisitMarkerProjections(selectedVisitSite):sceneMgr.getCityMarkerProjections(state,{future:showFutureCityLots,selected:selectedCitySite});
  if(!visiting&&sceneMgr.deliveryTruck?.parent===sceneMgr.cityFabric&&state.logistics?.shipment){
    const truck=sceneMgr.deliveryTruck.position.clone();truck.y+=1.55;
    markers.push({...sceneMgr.projectToScreen(truck),id:'delivery_truck_board',kind:'delivery',owned:true,name:'Coffee delivery',caption:state.logistics.shipment.amount+' CRATES',priority:115});
  }
  if(!visiting&&sceneMgr.deliveryStockMesh?.parent===sceneMgr.cityFabric&&state.logistics?.stock>0&&selectedCitySite==='cafe_cozy_cafe'&&!expansionStatus(state,'cozy_cafe').job&&!expansionStatus(state,'cozy_cafe').stage){
    const pile=sceneMgr.deliveryStockMesh.position.clone();pile.y+=1.0;
    markers.push({...sceneMgr.projectToScreen(pile),id:'delivery_stock_board',kind:'delivery',owned:true,name:'Cozy coffee stock',caption:state.logistics.stock+' / '+STOCK_CAPACITY+' CRATES',priority:105});
  }
  const excluded=[];
  for(const id of ['objective-banner','district-bar','city-directory','city-site-card','world-site-card','world-visit-summary','world-visit-sites','delivery-tracker']){
    const el=document.getElementById(id);if(el&&!el.classList.contains('hidden')&&el.getClientRects().length)excluded.push(el.getBoundingClientRect());
  }
  const hud=document.getElementById('hud-top').getBoundingClientRect();
  const nav=document.getElementById('bottom-nav');
  const bottom=nav.getClientRects().length?innerHeight-nav.getBoundingClientRect().top:5;
  const compact=innerHeight<=430;
  const accepted=placeCityLabels(markers,{width:innerWidth,height:innerHeight,top:hud.bottom,bottom,excluded,labelWidth:compact?116:148,labelHeight:compact?42:46});
  const visible=new Set();
  for(const m of accepted){
    visible.add(m.id);let el=cityLabelEls.get(m.id);
    if(!el){el=document.createElement('button');el.type='button';el.className='city-map-label';el.dataset.markerId=m.id;el.append(document.createElement('small'),document.createElement('strong'));
      el.onclick=()=>m.id==='delivery_stock_board'?selectCitySite('cafe_cozy_cafe'):m.id==='delivery_truck_board'?followShipment():m.id.startsWith('visit_')?inspectVisitSite(m.id.slice(6)):m.id==='active_cafe_board'?returnFromCityDirectory():selectCitySite(m.id);layer.appendChild(el);cityLabelEls.set(m.id,el);}
    el.classList.remove('hidden');el.dataset.kind=m.kind;el.classList.toggle('future',!m.owned);el.classList.toggle('selected',m.id===selectedCitySite||m.id==='visit_'+selectedVisitSite);
    if(el.firstChild.textContent!==m.caption)el.firstChild.textContent=m.caption;
    if(el.lastChild.textContent!==m.name)el.lastChild.textContent=m.name;
    el.setAttribute('aria-label',m.caption+' '+m.name);
    el.style.left=m.box.left+'px';el.style.top=m.box.top+'px';el.style.setProperty('--arrow-x',m.arrowX+'px');el.classList.toggle('below-anchor',m.below);
  }
  for(const [id,el] of cityLabelEls.entries())el.classList.toggle('hidden',!visible.has(id));
}

function openWorldVisit({city,snapshot}){
 const preview=cityPreviewState(snapshot);if(city.demo)preview.demoStyle=city.style;
 closeCitySite();closeManagementDrawer();
 sceneMgr.enterCafeVisit(preview);
 document.body.classList.remove('city-map-view');document.body.classList.add('district-view','world-visit');
 document.getElementById('district-name').textContent=city.name+(city.demo?' · Demo visit':' · Visiting');
 document.getElementById('btn-return-cafe').textContent='Return home';document.getElementById('district-bar').classList.remove('hidden');
 const overview=document.getElementById('world-visit-summary');overview.textContent=CAFE_TIERS[preview.locationIndex].name+' · Espresso Lv '+(preview.stations.espresso||1)+(city.demo?' · Demo · Read-only':' · Read-only visit');overview.classList.remove('hidden');
 document.getElementById('world-visit-sites').classList.add('hidden');renderAll();
}
function inspectVisitSite(id){
  const lot=sceneMgr.visitEstateMap?.get(id);if(!sceneMgr.focusVisitSite(id)||!lot)return;
  selectedVisitSite=id;const site=lot.userData.citySite,status=lot.userData.siteStatus;
  document.getElementById('world-site-title').textContent=site.entry.name;
  document.getElementById('world-site-detail').textContent=site.kind==='cafes'?'Espresso Lv '+status.level+' · '+status.staff+' staff · '+EXPANSION_NAMES[status.expansionStage||0]:site.kind==='factories'?'Factory level '+status.level:'Owned real estate';
  document.getElementById('world-site-card').classList.remove('hidden');
}
function closeVisitSite(){selectedVisitSite=null;document.getElementById('world-site-card').classList.add('hidden');}
document.getElementById('world-site-close').onclick=closeVisitSite;
function closeCitySite(){
  selectedCitySite=null;document.getElementById('city-site-card').classList.add('hidden');
}
function closeManagementDrawer(){
  closeCityDirectory();
  activeTab=null;lastSheetSignature=null;
  document.getElementById('bottom-sheet').classList.add('hidden');
  document.querySelectorAll('.nav-btn').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-expanded','false');});
  document.getElementById('modal-empire').classList.add('hidden');
  document.getElementById('boost-popover').classList.add('hidden');
  sceneMgr.cameraCtrl.setPanelOpen(false);
}
function changeManagedCafe(index,build=false){
  if(state.cafeFocus)return false;
  const next={...state};
  if(!switchCafe(next,economy,index,{build})){showToast('This café is not ready to manage yet');return false;}
  if(!saveMgr.save(next)){showToast('Save failed. Café progress kept.');return false;}
  state=next;
  closeCitySite();closeManagementDrawer();
  if(sceneMgr.districtScene){sceneMgr.exitDistrict(false);document.body.classList.remove('district-view','city-map-view');document.getElementById('district-bar').classList.add('hidden');}
  customerMgr.clear();stationMgr.resetRuntime();
  const loc=economy.getLocation(state);sceneMgr.applyLocation(loc);
  stationMgr.syncWithState(state);staffMgr.syncWithState(state);sceneMgr.syncUpgrades(state.upgrades);
  sceneMgr.syncCityEstate(state,build?'cafe_'+loc.id:null);
  audio.playUnlock();showToast(build?'Opened '+loc.name+'! Your earlier cafés keep operating.':'Now managing '+loc.name);
  renderAll();return true;
}

function renderContracts(){
 const now=Date.now(),board=contractBoard(state,now),stock=normalizeLogistics(state.logistics).stock;
 document.getElementById('city-directory-summary').textContent='Daily local wholesale orders';
 document.querySelectorAll('[data-city-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.cityTab==='contracts');b.setAttribute('aria-pressed',String(b.dataset.cityTab==='contracts'));});
 const requirements=CONTRACTS.map(c=>contractRequirement(state,c.id,now));
 const signature=JSON.stringify(['contracts',board.day,board.claimed,stock,requirements]);
 if(cityDirectorySignature===signature)return;cityDirectorySignature=signature;
 const list=document.getElementById('city-directory-list'),scroll=list.scrollTop;
 list.replaceChildren();const intro=document.createElement('div');intro.className='contract-stock';
 const amount=document.createElement('strong');amount.textContent=stock+' / '+STOCK_CAPACITY+' crates in Cozy storage';
 const desc=document.createElement('div');desc.textContent=board.claimed.length+' / '+CONTRACTS.length+' complete · Resets 00:00 UTC';
 const source=document.createElement('button');source.className='btn btn-cream contract-locate';source.textContent='Locate plantation';source.onclick=()=>selectCitySite('fac_plantation');
 intro.append(amount,desc,source);list.append(intro);
 for(const [i,c] of CONTRACTS.entries()){
  const row=document.createElement('div');row.className='city-directory-row'+(board.claimed.includes(c.id)?' owned':'');row.dataset.contractId=c.id;
  const info=document.createElement('div');info.className='dir-row-info';
  const title=document.createElement('h3');title.textContent=c.name;
  const detail=document.createElement('p');detail.textContent=c.detail+' · '+c.crates+' crates · $'+formatMoney(c.cash);
  const req=document.createElement('p');req.textContent=requirements[i]||'Ready to fulfill';if(board.claimed.includes(c.id))req.className='contract-done';
  info.append(title,detail,req);row.append(info);
  const buttons=document.createElement('div');buttons.className='dir-row-actions';
  const b=document.createElement('button');b.className='btn btn-amber';b.textContent=board.claimed.includes(c.id)?'Completed':'Fulfill $'+formatMoney(c.cash);b.disabled=!!requirements[i];b.onclick=()=>completeContract(c.id);
  buttons.append(b);row.append(buttons);list.append(row);
 }
 list.scrollTop=scroll;
}
function completeContract(id){
 if(state.cafeFocus)return;
 if(sceneMgr.districtKind==='visit')return;
 const next=fulfillContract(state,id,Date.now());if(!next){showToast(contractRequirement(state,id)||'Contract unavailable');return;}
 if(!saveMgr.save(next)){showToast('Save failed. Stock and cash unchanged.');return;}
 state=next;cityDirectorySignature='';const c=CONTRACTS.find(x=>x.id===id);
 audio.playUnlock();showToast('Contract fulfilled: +$'+formatMoney(c.cash));renderAll();
}
function renderSiteExpansion(site,status){
 const block=document.getElementById('city-site-expansion'),btn=document.getElementById('city-expansion-build');
 block.classList.toggle('hidden',site.kind!=='cafes'||!status.owned);
 if(site.kind!=='cafes'||!status.owned)return;
 const current=expansionStatus(state,site.entry.id),now=Date.now(),plan=expansionPlan(site.index,current.stage+1);
 const title=document.getElementById('city-expansion-title'),detail=document.getElementById('city-expansion-detail'),fill=document.getElementById('city-expansion-fill');
 title.textContent='Development '+current.stage+'/2 · '+EXPANSION_NAMES[current.stage];
 const req=expansionRequirement(state,site.index,now);
 if(current.job){
  const left=Math.max(0,current.job.endAt-now);detail.textContent='Building '+EXPANSION_NAMES[current.job.stage]+' · '+Math.ceil(left/1000)+'s left';
  fill.style.width=Math.round(Math.max(0,Math.min(1,(now-current.job.startAt)/(current.job.endAt-current.job.startAt)))*100)+'%';btn.textContent='Under construction';btn.disabled=true;btn.onclick=null;
 }else if(!plan){
  detail.textContent='Fully developed · +2 customer queue capacity';fill.style.width='100%';btn.textContent='Complete';btn.disabled=true;btn.onclick=null;
 }else{
  detail.textContent=plan.name+' · '+Math.round(plan.duration/60000)+' min · +1 queue capacity'+(req?' · '+req:'');
  fill.style.width=(current.stage*50)+'%';btn.textContent='Build $'+formatMoney(plan.cost);btn.disabled=!!req;btn.onclick=()=>buildExpansion(site.index);
 }
}
function buildExpansion(index){
 if(state.cafeFocus)return;
 if(sceneMgr.districtKind==='visit')return;
 const next=startExpansion(state,index,Date.now());if(!next){showToast(expansionRequirement(state,index)||'Cannot build');return;}
 if(!saveMgr.save(next)){showToast('Save failed. Construction not charged.');return;}
 state=next;const id='cafe_'+LOCATIONS[index].id;
 sceneMgr.syncCityEstate(state,id);showToast('Construction started: '+LOCATIONS[index].name);renderAll();
}
function tickExpansion(now){
 if(now<expansionSaveRetry)return;
 const result=finishExpansion(state,now);if(!result)return;
 if(!saveMgr.save(result.state)){expansionSaveRetry=now+1000;return;}
 state=result.state;
 if(sceneMgr.cityFabric&&sceneMgr.districtKind!=='visit')for(const id of result.finished)sceneMgr.syncCityEstate(state,'cafe_'+id);
 if(sceneMgr.districtKind!=='visit')showToast('Expansion complete: '+result.finished.map(id=>LOCATIONS.find(l=>l.id===id).name).join(', '));renderAll();
}
function renderSiteLogistics(site,status){
  const block=document.getElementById('city-site-logistics'),btn=document.getElementById('city-site-dispatch');
  const plantation=site.id==='fac_plantation',cozy=site.id==='cafe_cozy_cafe';
  block.classList.toggle('hidden',!status.owned||(!plantation&&!cozy));
  if(!status.owned||(!plantation&&!cozy))return;
  const l=normalizeLogistics(state.logistics),job=l.shipment,now=Date.now();
  document.getElementById('city-site-stock').textContent='Cozy café coffee stock: '+l.stock+' / '+STOCK_CAPACITY+' crates';
  const req=shipmentRequirement(state,now);
  const msg=job?'In transit · '+job.amount+' crates · '+Math.ceil(Math.max(0,job.arriveAt-now)/1000)+'s left':req||'Ready to dispatch harvest crates to Cozy Cafe.';
  document.getElementById('city-site-delivery-status').textContent=msg;
  btn.textContent=job?'Track shipment':req?'Delivery unavailable':'Dispatch coffee';
  btn.disabled=!job&&!!req;
  btn.onclick=()=>job?followShipment():dispatchShipment();
}
function dispatchShipment(){
  if(state.cafeFocus)return;
  const logistics=createShipment(state,Date.now());
  if(!logistics){showToast(shipmentRequirement(state)||'Shipment unavailable');return;}
  const next={...state,logistics};
  if(!saveMgr.save(next)){showToast('Could not save shipment. Nothing was dispatched.');return;}
  state=next;deliveryHidden=false;showToast('Coffee truck loading '+logistics.shipment.amount+' crates');
  followShipment();renderAll();
}
function followShipment(){
  if(!state.logistics?.shipment)return;
  if(sceneMgr.districtKind==='visit')return;
  closeCitySite();closeManagementDrawer();openBusinessMap();
  deliveryHidden=false;deliveryFollow=true;
  const pos=sceneMgr.syncDeliveryVisual(state.logistics,Date.now(),false);
  if(pos){sceneMgr.cameraCtrl.focusOn({x:pos.x,y:1.55,z:pos.z},.82);sceneMgr.cameraCtrl.target.copy(sceneMgr.cameraCtrl.desiredTarget);sceneMgr.cameraCtrl._updateCameraPos();}
  updateDeliveryHud(Date.now(),true);
}
function updateDeliveryHud(now,force=false){
  if(!force&&now-deliveryLastUi<250)return;deliveryLastUi=now;
  const l=normalizeLogistics(state.logistics),job=l.shipment,recent=l.lastReceipt&&now>=l.lastReceipt.at&&now-l.lastReceipt.at<12000;
  const bar=document.getElementById('delivery-tracker');
  const hidden=sceneMgr.districtKind==='visit'||deliveryHidden||(!job&&!recent);
  bar.classList.toggle('hidden',hidden);if(hidden)return;
  const fraction=job?shipmentProgress(job,now):1,stage=job?(fraction<.08?'Loading':fraction>.90?'Unloading':'On the road'):'Delivered';
  document.getElementById('delivery-tracker-title').textContent=stage+' · '+(job?.amount||l.lastReceipt.amount)+' coffee crates';
  document.getElementById('delivery-tracker-status').textContent=job?'Plantation → Cozy Cafe · '+Math.ceil(Math.max(0,job.arriveAt-now)/1000)+'s':'Cozy stock '+l.stock+' / '+STOCK_CAPACITY;
  document.getElementById('delivery-meter-fill').style.width=Math.round(fraction*100)+'%';
  const button=document.getElementById('delivery-track-button');
  button.textContent=job?(deliveryFollow?'Stop following':'Follow truck'):'View stock';
  button.onclick=()=>{if(job){if(deliveryFollow){deliveryFollow=false;updateDeliveryHud(Date.now(),true);}else followShipment();}else selectCitySite('cafe_cozy_cafe');};
}
function tickLogistics(now){
  if(deliveryFollow&&(sceneMgr.cameraCtrl.isDragging||sceneMgr.districtKind==='visit'))deliveryFollow=false;
  if(now>=deliverySaveRetry){
    const receipt=receiveShipment(state.logistics,now);
    if(receipt){
      const next={...state,logistics:receipt};
      if(saveMgr.save(next)){
        state=next;deliveryFollow=false;deliveryHidden=false;
        showToast('Delivery received: +'+receipt.lastReceipt.amount+' coffee crates');
      }else deliverySaveRetry=now+1000;
    }
  }
  // Avoid rebuilding visual state when a city is not currently rendered.
  if(sceneMgr.cityFabric)sceneMgr.syncDeliveryVisual(state.logistics,now,deliveryFollow);
  updateDeliveryHud(now);
}
document.getElementById('delivery-close').onclick=()=>{deliveryHidden=true;deliveryFollow=false;updateDeliveryHud(Date.now(),true);};
function renderSelectedCitySite(){
  if(!selectedCitySite)return;
  const site=CITY_SITES.find(s=>s.id===selectedCitySite);if(!site||!sceneMgr.cityFabric){closeCitySite();return;}
  const s=citySiteState(state,site),action=document.getElementById('city-site-action');
  document.getElementById('city-site-kind').textContent=site.kind==='cafes'?'CAFE NETWORK':site.kind==='properties'?'REAL ESTATE':'PRODUCTION SITE';
  document.getElementById('city-site-name').textContent=site.entry.name;
  let detail='',status='',button='',disabled=false,run=null;
  if(site.kind==='factories'){
    const requirement=empireMgr.factoryRequirement(state,site.id),cost=empireMgr.getFacilityCost(state,site.entry);
    status=s.owned?'Operating · Level '+s.level:'Available industrial plot';
    detail=s.owned?'Net +$'+formatMoney(Math.max(0,(site.entry.outputPerSec-site.entry.opCostPerSec)*s.level))+'/s':site.entry.desc;
    if(requirement)detail+=' · '+requirement;
    button=requirement?'Locked':(s.owned?'Upgrade $':'Build $')+formatMoney(cost);disabled=!!requirement||state.cash<cost;
    run=()=>purchaseCityAsset(site.kind,site.id);
  }else if(site.kind==='properties'){
    const requirement=empireMgr.propertyRequirement(state,site.id);
    status=s.owned?'Owned · Operating':'Available property plot';
    detail=site.entry.floorSpace+' · +$'+formatMoney(site.entry.passiveIncome)+'/s passive'+(requirement?' · '+requirement:'');
    button=s.owned?'Owned':requirement?'Locked':'Buy $'+formatMoney(site.entry.purchasePrice);disabled=s.owned||!!requirement||state.cash<site.entry.purchasePrice;
    run=()=>purchaseCityAsset(site.kind,site.id);
  }else{
    const next=site.index===highestOpenedLocation(state)+1,requirement=next?economy.getCityRequirement(state,site.index):'';
    status=s.active?'Currently managing':s.owned?'Owned · Operating':'Future café plot';
    detail=s.owned?'Espresso Lv '+s.level+' · '+s.staff+' staff'+(s.active?'':' · +$'+formatMoney(s.rate)+'/s passive'):site.entry.desc+(requirement?' · '+requirement:'');
    button=s.active?'Return to current café':s.owned?(s.manageable?'Manage café':'Archived'):(next&&!requirement?'Build $'+formatMoney(site.entry.unlockCost):'Locked');
    disabled=s.owned?!s.active&&!s.manageable:!next||!!requirement||state.cash<site.entry.unlockCost;
    run=()=>s.active?(closeCitySite(),sceneMgr.districtKind==='city'?returnToCafe():sceneMgr.cameraCtrl.reset()):changeManagedCafe(site.index,!s.owned);
  }
  document.getElementById('city-site-status').textContent=status;
  document.getElementById('city-site-detail').textContent=detail;
  action.textContent=button;action.disabled=disabled;action.onclick=run;
  document.getElementById('city-site-return').classList.toggle('hidden',site.kind==='cafes'&&s.active);
  renderSiteLogistics(site,s);
  renderSiteExpansion(site,s);
}
function openBusinessMap(builtId=null){
  if(state.cafeFocus)return;
  if(!sceneMgr.cityFabric){
    closeManagementDrawer();sceneMgr.enterCityOverview(state,builtId);
    document.body.classList.add('district-view','city-map-view');
    document.getElementById('district-name').textContent='Your Business City';
    document.getElementById('district-bar').classList.remove('hidden');
  }else sceneMgr.syncCityEstate(state,builtId);
}
function selectCitySite(id,{focus=true}={}){
  if(state.cafeFocus)return false;
  deliveryFollow=false;
  if(!CITY_SITES.some(s=>s.id===id))return false;
  if(!sceneMgr.cityFabric)openBusinessMap();
  if(!sceneMgr.cityFabric)return false;
  closeManagementDrawer();selectedCitySite=id;
  if(focus)sceneMgr.focusCitySite(id);
  document.getElementById('city-site-card').classList.remove('hidden');renderSelectedCitySite();return true;
}
function purchaseCityAsset(kind,id){
  if(state.cafeFocus)return false;
  const cash=state.cash,empire=JSON.parse(JSON.stringify(empireMgr.ensure(state)));
  const result=kind==='factories'?empireMgr.upgradeFacility(state,id):empireMgr.buyProperty(state,id);
  if(!result)return false;
  if(!saveMgr.save(state)){state.cash=cash;state.empire=empire;showToast('Save failed. Purchase not charged.');return false;}
  audio.playUnlock();const site=CITY_SITES.find(s=>s.id===id);
  showToast(site.entry.name+(kind==='factories'?' Lv '+state.empire.facilities[id]:' purchased')+'!');
  analytics.track(kind==='factories'?'factory_upgraded':'property_bought',{id});
  openBusinessMap(id);selectCitySite(id);
  renderAll();return true;
}
document.getElementById('city-site-close').onclick=closeCitySite;
document.getElementById('city-site-return').onclick=()=>{closeCitySite();if(sceneMgr.districtKind==='city')returnToCafe();else sceneMgr.cameraCtrl.reset();};

function renderAll() {
  sceneMgr.syncCityEstate(state);
  if(selectedCitySite)renderSelectedCitySite();
  sceneMgr.cameraCtrl.setPanelOpen(!!activeTab||cityDirectoryOpen);
  if(cityDirectoryOpen)renderCityDirectory();
  renderHud();
  if (activeTab) renderSheetContent();
}

// ---------- Screen-Space Overlays ----------

let overlayHudBottom=55,overlayObjectiveRect=null,overlayLayoutAt=-Infinity;
function syncOverlays() {
  // Keep a projected interaction out of the HUD/tutorial on short phone
  // viewports. The world anchor remains unchanged; only its screen marker moves.
  const now=performance.now();
  if(now-overlayLayoutAt>250){
    overlayLayoutAt=now;
    overlayHudBottom=document.getElementById('hud-top').getBoundingClientRect().bottom;
    const objective=document.getElementById('objective-banner');
    overlayObjectiveRect=objective.classList.contains('hidden')?null:objective.getBoundingClientRect();
  }
  const safeY=(ov,h)=>Math.max(ov.y,overlayHudBottom+h+4,
    overlayObjectiveRect && ov.x>=overlayObjectiveRect.left-28 && ov.x<=overlayObjectiveRect.right+28?overlayObjectiveRect.bottom+h+5:0);
  // Customer order bubbles
  // Multiple customers ordering the same product share its order marker.
  // No orders are merged economically; this is only the compact HUD.
  const orders=new Map();
  for(const bubble of customerMgr.getOrderBubbles()){
    const existing=orders.get(bubble.stationId);
    if(existing)existing.count++;
    else orders.set(bubble.stationId,{...bubble,count:1});
  }
  overlayLayer.classList.toggle('cozy-roof-view',!!sceneMgr.locationGroup?.userData.cozyExterior?.visible);
  const seenCust = new Set();
  for (const ov of orders.values()) {
    seenCust.add(ov.stationId);
    let el = orderEls.get(ov.stationId);
    if (!el) {
      el = document.createElement('button');
      el.className = 'order-bubble';
      el.onclick = () => handleStationTap(ov.stationId);
      overlayLayer.appendChild(el);
      orderEls.set(ov.stationId, el);
    }
    el.classList.toggle('waiting', ov.waiting);
    el.style.left = `${ov.x}px`;
    el.style.top = `${safeY(ov,36)}px`;
    if (el.dataset.station !== ov.stationId) {
      el.dataset.station = ov.stationId;
      el.innerHTML = stationIcon(ov.stationId)+'<span class="order-count hidden"></span>';
    }
    const count=el.querySelector('.order-count');
    if(count.textContent!==String(ov.count))count.textContent=ov.count;
    count.classList.toggle('hidden',ov.count<2);
    const label='Prepare '+(STATIONS.find(st=>st.id===ov.stationId)?.name||'order')+' ('+ov.count+' waiting)';
    if(el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);
  }
  for (const [id, el] of orderEls.entries()) {
    if (!seenCust.has(id)) {
      el.remove();
      orderEls.delete(id);
    }
  }

  // Station preparation progress bars
  const seenSt = new Set();
  for (const ov of stationMgr.getActiveOverlays(state)) {
    seenSt.add(ov.id);
    let el = stationBarEls.get(ov.id);
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'station-bar';
      el.onclick = () => handleStationTap(ov.id);
      overlayLayer.appendChild(el);
      stationBarEls.set(ov.id, el);
    }
    el.style.left = `${ov.x}px`;
    el.style.top = `${safeY(ov,34)}px`;
    if (el.dataset.state !== ov.state) {
      el.dataset.state = ov.state;
      const ready = ov.state === 'ready';
      el.classList.toggle('ready', ready);
      el.setAttribute('aria-label',ready ? 'Serve order' : 'Speed up preparation');
      el.innerHTML = ready ? `${stationIcon(ov.id)} SERVE` : '<span class="station-bar-track"><span class="station-bar-fill"></span></span>';
    }
    const fill = el.querySelector('.station-bar-fill');
    if (fill) fill.style.width = `${Math.floor(ov.progress*100)}%`;
  }
  for (const [id, el] of stationBarEls.entries()) {
    if (!seenSt.has(id)) {
      el.remove();
      stationBarEls.delete(id);
    }
  }
}

// ---------- Wire Controls ----------

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    closeCitySite();closeCityDirectory();
    audio.playClick();
    const tab = btn.dataset.tab;
    const sheet = document.getElementById('bottom-sheet');
    if (activeTab === tab) {
      activeTab = null;
      lastSheetSignature = null;
      sceneMgr.cameraCtrl.setPanelOpen(false);
      sheet.classList.add('hidden');
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
      return;
    }
    activeTab = tab;
    document.getElementById('sheet-content').scrollTop=0;
    lastSheetSignature = null;
    sceneMgr.cameraCtrl.setPanelOpen(true);
    document.querySelectorAll('.nav-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-expanded','false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-expanded','true');
    sheet.classList.remove('hidden');
    renderSheetContent();
  });
});

document.getElementById('cafe-build-hud').onclick=()=>document.querySelector(normalizeCafeBuild(state).job||branchState(state).job?'[data-tab=build]':'[data-tab=upgrades]').click();
document.getElementById('sheet-close').addEventListener('click', () => {
  activeTab = null;
  lastSheetSignature = null;
  sceneMgr.cameraCtrl.setPanelOpen(false);
  document.getElementById('bottom-sheet').classList.add('hidden');
  document.querySelectorAll('.nav-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-expanded','false'); });
});

document.querySelectorAll('.bulk-btn').forEach((b) => {
  b.addEventListener('click', () => {
    bulkMode = b.dataset.bulk;
    document.querySelectorAll('.bulk-btn').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    renderSheetContent();
  });
});

const fullscreenBtn=document.getElementById('btn-fullscreen');
if(document.fullscreenEnabled && document.documentElement.requestFullscreen){
  fullscreenBtn.classList.remove('hidden');
  fullscreenBtn.addEventListener('click',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{showToast('Fullscreen unavailable in this browser. Open in Chrome.');}
  });
  document.addEventListener('fullscreenchange',()=>{
    const active=!!document.fullscreenElement;
    fullscreenBtn.setAttribute('aria-label',active?'Exit full screen':'Full screen');
    fullscreenBtn.setAttribute('title',active?'Exit full screen':'Full screen');
    fullscreenBtn.setAttribute('aria-pressed',String(active));
  });
}

document.getElementById('btn-my-cafes').addEventListener('click',()=>{
 if(!connected)return;
 if(activeTab!=='build')document.querySelector('[data-tab="build"]').click();
 document.querySelector('.branch-section')?.scrollIntoView({block:'start'});
});
document.getElementById('btn-city-overview').addEventListener('click', () => {
  audio.playClick();if(cityDirectoryOpen)closeCityDirectory();else openCityDirectory('world');
});
document.getElementById('btn-cam-reset').addEventListener('click', () => {
  deliveryFollow=false;
  closeCitySite();closeCityDirectory();
  audio.playClick();
  sceneMgr.cameraCtrl.reset();
});

document.getElementById('btn-boost-fab').addEventListener('click', () => {
  audio.playClick();
  document.getElementById('boost-popover').classList.toggle('hidden');
});

document.getElementById('btn-boost-profit').addEventListener('click', () => {
  document.getElementById('boost-popover').classList.add('hidden');
  adService.showRewarded('2× Profit Boost (+20 min)', {
    onReward: () => {
      const cap = Date.now() + 60 * 60 * 1000;
      state.boosts.profitEnd = Math.min(cap, Math.max(Date.now(), state.boosts.profitEnd) + 20 * 60 * 1000);
      audio.playBoost();
      showToast('2× Profit Active!');
      saveMgr.save(state);
      renderHud();
    },
  });
});

document.getElementById('btn-boost-rush').addEventListener('click', () => {
  document.getElementById('boost-popover').classList.add('hidden');
  adService.showRewarded('Rush Hour (60s 2× Speed)', {
    onReward: () => {
      state.boosts.rushEnd = Date.now() + 60 * 1000;
      audio.playBoost();
      showToast('⚡ Rush Hour Active!');
      saveMgr.save(state);
      renderHud();
    },
  });
});

// Daily Reward
function cafeDailyReward(index){const r=DAILY_REWARDS[index];return {...r,cash:Math.min(r.cash,[250,650,1200,2000,3500][cafeTier(state)])};}
function openDailyModal() {
  const dayIdx = ((state.daily.streak - 1) % DAILY_REWARDS.length);
  const r = cafeDailyReward(dayIdx);
  document.getElementById('daily-desc').textContent = `Day ${r.day} Streak Bonus`;
  document.getElementById('daily-reward-text').textContent = `+$${formatMoney(r.cash)} · +${r.gems} ◆`;
  document.getElementById('modal-daily').classList.remove('hidden');
}
document.getElementById('btn-daily-open').addEventListener('click', () => {
  document.getElementById('boost-popover').classList.add('hidden');
  openDailyModal();
});
document.getElementById('btn-daily-close').addEventListener('click', () => {
  document.getElementById('modal-daily').classList.add('hidden');
});
document.getElementById('btn-daily-claim').addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (state.daily.lastClaimDay >= today) {
    showToast('Already claimed today!');
    document.getElementById('modal-daily').classList.add('hidden');
    return;
  }
  const r = cafeDailyReward((state.daily.streak - 1) % DAILY_REWARDS.length);
  state.cash += r.cash;
  state.gems += r.gems;
  state.daily.lastClaimDay = today;
  state.daily.streak = Math.min(7, state.daily.streak + 1);
  audio.playUnlock();
  showToast(`Claimed Day ${r.day} reward!`);
  document.getElementById('modal-daily').classList.add('hidden');
  saveMgr.save(state);
  renderAll();
});

// Offline Earnings
function checkOffline() {
  if (!state.pendingOfflineReward) {
    const res = economy.calculateOfflineEarnings(state);
    state = saveMgr.stageOfflineReward(state, res);
  }
  const pending = state.pendingOfflineReward;
  if (!pending) return;
  document.getElementById('offline-time').textContent = formatDuration(pending.elapsedSec);
  document.getElementById('offline-amount').textContent = `+$${formatMoney(pending.amount)}`;
  const credit=document.getElementById('offline-customers');credit.textContent=pending.customersServed?('+'+pending.customersServed+' customers served while away (same for 1× or 2×)'):'';credit.classList.toggle('hidden',!pending.customersServed);
  document.getElementById('modal-offline').classList.remove('hidden');
}
function collectOffline(multiplier) {
  const next = saveMgr.claimOfflineReward(state, multiplier);
  if (!next) {
    if (state.pendingOfflineReward) showToast('Could not save. Try collecting again.');
    return;
  }
  state = next;
  document.getElementById('modal-offline').classList.add('hidden');
  if (multiplier === 2) { audio.playUnlock(); showToast('Claimed 2× Offline Earnings!'); }
  else audio.playCash();
  renderAll();
}
document.getElementById('btn-offline-1x').addEventListener('click', () => collectOffline(1));
document.getElementById('btn-offline-2x').addEventListener('click', () => {
  if (!state.pendingOfflineReward) return;
  adService.showRewarded('Double Offline Earnings', {
    onReward: () => collectOffline(2),
  });
});

// Settings
document.getElementById('btn-settings').addEventListener('click', () => {
  document.getElementById('modal-settings').classList.remove('hidden');
});
document.getElementById('btn-settings-close').addEventListener('click', () => {
  document.getElementById('modal-settings').classList.add('hidden');
});
['sfx', 'music', 'haptics'].forEach((k) => {
  const el = document.getElementById(`opt-${k}`);
  el.textContent = state.settings[k] ? 'ON' : 'OFF';
  el.classList.toggle('on', state.settings[k]);
  el.onclick = () => {
    state.settings[k] = !state.settings[k];
    el.textContent = state.settings[k] ? 'ON' : 'OFF';
    el.classList.toggle('on', state.settings[k]);
    audio.configure(state.settings);
    saveMgr.save(state);
  };
});
document.querySelectorAll('[data-gfx]').forEach((b) => {
  b.classList.toggle('active', b.dataset.gfx === state.settings.graphics);
  b.onclick = () => {
    state.settings.graphics = b.dataset.gfx;
    document.querySelectorAll('[data-gfx]').forEach((x) => x.classList.toggle('active', x === b));
    sceneMgr.setQuality(state.settings.graphics);
    saveMgr.save(state);
  };
});
document.querySelectorAll('[data-lighting]').forEach(b=>{
  b.classList.toggle('active',b.dataset.lighting===(state.settings.lighting||'day'));
  b.onclick=()=>{
    state.settings.lighting=b.dataset.lighting;
    document.querySelectorAll('[data-lighting]').forEach(x=>x.classList.toggle('active',x===b));
    sceneMgr.setLighting(state.settings.lighting);saveMgr.save(state);
  };
});
document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!window.confirm('Reset all café progress on this device? This cannot be undone.')) return;
  state = activateCafeFocus(saveMgr.reset());saveMgr.save(state);deliveryFollow=false;deliveryHidden=false;
  closeCitySite();closeCityDirectory();
  sceneMgr.setLighting(state.settings.lighting);
  customerMgr.clear();
  stationMgr.resetRuntime();
  if(sceneMgr.districtScene)returnToCafe();
  sceneMgr.applyLocation({...economy.getLocation(state),branchId:activeBranch(state).id,branchName:activeBranch(state).name});
  stationMgr.syncWithState(state);
  staffMgr.syncWithState(state);
  sceneMgr.syncUpgrades(state.upgrades);sceneMgr.syncCafeConstruction(null);
  document.getElementById('modal-settings').classList.add('hidden');
  showToast('Progress reset');
  renderAll();
});

window.addEventListener('beforeunload', () => saveMgr.save(state));

// ---------- Main Loop ----------
let lastTs = performance.now();
let lastUi = 0;
let lastSave = 0;

function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden||!connected) {
    lastTs = now;
    return;
  }
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;

  const autoBrew = (state.staff.barista || 0) > 0;
  const speedMult = economy.getGlobalSpeedMult(state);
  // Only this café earns revenue. Archived factories and properties are dormant.

  stationMgr.update(dt, state, autoBrew, (st, customerId) => {
    audio.playBell();
    if (autoBrew) deliverStationOrder(st.id);
  });

  customerMgr.update(dt, state, economy.getMaxQueue(state), speedMult, stationMgr);
  staffMgr.update(dt, state, speedMult);
  if(sceneMgr.districtKind!=='visit')tickBranchWorks(Date.now());
  tickCafeDevelopment(Date.now());
  sceneMgr.update(dt);
  syncOverlays();syncCityLabels(now);

  if (!state.cafeFocus&&!vipActive&&sceneMgr.districtKind!=='visit') {
    vipTimer -= dt;
    if (vipTimer <= 0 && Date.now()>=(state.vipRewardAvailableAt||0)) {
      vipActive = true;
      sceneMgr.setVipVisible(true);
      showToast('💼 VIP Investor spotted! Tap them!');
    }
  }

  if (now - lastUi > 250) {
    lastUi = now;
    renderAll();
  }
  if (now - lastSave > 5000) {
    lastSave = now;
    saveMgr.save(state);
  }
}

// ---------- Visual Empire District ----------
function openEmpireDistrict(kind,builtId=null){
  closeCitySite();
  activeTab=null;lastSheetSignature=null;
  document.getElementById('bottom-sheet').classList.add('hidden');
  document.querySelectorAll('.nav-btn').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-expanded','false');});
  document.getElementById('modal-empire').classList.add('hidden');
  document.getElementById('boost-popover').classList.add('hidden');
  sceneMgr.enterDistrict(kind,state,builtId);
  document.body.classList.add('district-view');
  document.getElementById('district-name').textContent=kind==='factories'?'Production District':'Real Estate District';
  document.getElementById('district-bar').classList.remove('hidden');
}
function returnToCafe(){
  deliveryFollow=false;
  closeCitySite();closeCityDirectory();closeVisitSite();sceneMgr.exitDistrict();
  document.body.classList.remove('world-visit');
  document.getElementById('world-visit-summary').classList.add('hidden');
  document.getElementById('world-visit-sites').classList.add('hidden');
  document.getElementById('btn-return-cafe').textContent='Return to Café';
  document.body.classList.remove('district-view','city-map-view');
  document.getElementById('district-bar').classList.add('hidden');
  tickCafeDevelopment(Date.now());renderAll();
}
document.getElementById('btn-return-cafe').addEventListener('click',returnToCafe);

// ---------- BrewRush V6: Empire View Controller ----------

function renderEmpireView() {
  if(state.cafeFocus)return;
  const wrap = document.getElementById('empire-content');
  if (!wrap) return;
  wrap.innerHTML = '';
  if(activeEmpireTab==='properties'||activeEmpireTab==='factories'){
    const kind=activeEmpireTab;
    const toolbar=document.createElement('div');toolbar.className='district-open';
    const inCity=true;
    toolbar.innerHTML='<span>'+ (kind==='properties'?'See owned properties and future lots':'See your active production sites') +'</span><button class="btn btn-sage">'+(inCity?'View in City':'View District')+'</button>';
    toolbar.querySelector('button').onclick=()=>{if(inCity){const sites=CITY_SITES.filter(s=>s.kind===kind);const site=sites.find(s=>citySiteState(state,s).owned)||sites[0];selectCitySite(site.id);}else openEmpireDistrict(kind);};wrap.appendChild(toolbar);
  }

  if (activeEmpireTab === 'properties') {
    PROPERTIES.forEach((p) => {
      const owned = empireMgr.ensure(state).ownedProperties.includes(p.id);
      const requirement=empireMgr.propertyRequirement(state,p.id);
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${propertyIcon(p.id)}</div>
          <div class="row-info">
            <h4>${p.name} (${p.floorSpace})</h4>
            <p>${p.type} · +$${formatMoney(p.passiveIncome)}/s passive · ${p.trafficBonus}× traffic${requirement?' · '+requirement:''}</p>
          </div>
        </div>
        ${
          owned
            ? '<button class="btn btn-cream" data-map>Locate</button>'
            : `<button class="btn btn-sage" ${!requirement && state.cash >= p.purchasePrice ? '' : 'disabled'}>${requirement?'Locked': '$'+formatMoney(p.purchasePrice)}</button>`
        }
      `;
      const btn=card.querySelector('button');
      if(btn)btn.onclick=()=>owned?selectCitySite(p.id):purchaseCityAsset('properties',p.id);
      wrap.appendChild(card);
    });
  } else if (activeEmpireTab === 'investors') {
    const own = empireMgr.getPlayerOwnership(state);
    const val = empireMgr.getCompanyValuation(state, economy.getAutomatedIncomePerSec(state) + empireMgr.getPassiveEmpireRate(state));
    const header = document.createElement('div');
    header.className = 'kpi-grid';
    header.innerHTML = `
      <div class="kpi-card"><small>Company Valuation</small><strong>$${formatMoney(val)}</strong></div>
      <div class="kpi-card"><small>Your Ownership</small><strong>${own}%</strong></div>
    `;
    wrap.appendChild(header);

    AI_INVESTORS.forEach((inv) => {
      const sold = !!empireMgr.ensure(state).equitySold[inv.id];
      const requirement=empireMgr.investorRequirement(state,inv.id);
      const buybackCost = Math.floor(inv.investment * inv.buybackMult);
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${uiIcon('manager')}</div>
          <div class="row-info">
            <h4>${inv.name} (${inv.equityPct}% equity)</h4>
            <p>${inv.desc} · $${formatMoney(inv.investment)} virtual capital${requirement?' · '+requirement:''}</p>
          </div>
        </div>
        ${
          sold
            ? `<button class="btn btn-amber" ${state.cash >= buybackCost ? '' : 'disabled'}>Buyback $${formatMoney(buybackCost)}</button>`
            : `<button class="btn btn-sage" ${requirement?'disabled':''}>${requirement?'Locked':'Accept +$'+formatMoney(inv.investment)}</button>`
        }
      `;
      const btn = card.querySelector('button');
      if (btn) {
        btn.onclick = () => {
          if (sold) {
            if (empireMgr.buybackEquity(state, inv.id)) {
              audio.playUnlock();
              showToast(`Bought back ${inv.equityPct}% from ${inv.name}!`);
            }
          } else {
            if (empireMgr.acceptInvestment(state, inv.id)) {
              audio.playBoost();
              analytics.track('investment_accepted', { id: inv.id });
              showToast(`Received +$${formatMoney(inv.investment)} from ${inv.name}!`);
            } else {
              showToast('Equity limit reached');
            }
          }
          saveMgr.save(state);
          renderEmpireView();
          renderHud();
        };
      }
      wrap.appendChild(card);
    });
  } else if (activeEmpireTab === 'factories') {
    FACTORIES.forEach((f) => {
      const lvl = empireMgr.ensure(state).facilities[f.id] || 0;
      const cost = empireMgr.getFacilityCost(state, f);
      const requirement=empireMgr.factoryRequirement(state,f.id);
      const net = Math.max(0, (f.outputPerSec - f.opCostPerSec) * Math.max(1, lvl));
      const card = document.createElement('div');
      card.className = 'row-card';
      card.innerHTML = `
        <div class="row-left">
          <div class="row-icon">${uiIcon('factory')}</div>
          <div class="row-info">
            <h4>${f.name} ${lvl > 0 ? `Lv ${lvl}` : '(Locked)'}</h4>
            <p>${f.desc} · Net +$${formatMoney(net)}/s${requirement?' · '+requirement:''}</p>
          </div>
        </div>
        <button class="btn ${lvl > 0 ? 'btn-sage' : 'btn-amber'}" ${!requirement && state.cash >= cost ? '' : 'disabled'}>
          ${requirement?'Locked':lvl > 0 ? `Upgrade $${formatMoney(cost)}` : `Build $${formatMoney(cost)}`}
        </button>
      `;
      const purchase=card.querySelector('button');purchase.onclick=()=>purchaseCityAsset('factories',f.id);
      {
        const actions=document.createElement('div');actions.className='site-actions';actions.appendChild(purchase);
        const map=document.createElement('button');map.className='btn btn-cream';map.textContent='Locate';map.onclick=()=>selectCitySite(f.id);actions.appendChild(map);card.appendChild(actions);
      }
      wrap.appendChild(card);
    });
  } else if (activeEmpireTab === 'intel') {
    const bi = empireMgr.getBusinessIntelligence(state, economy.getAutomatedIncomePerSec(state));
    const grid = document.createElement('div');
    grid.className = 'kpi-grid';
    grid.innerHTML = `
      <div class="kpi-card"><small>Total Valuation</small><strong>$${formatMoney(bi.valuation)}</strong></div>
      <div class="kpi-card"><small>Ownership</small><strong>${bi.playerOwn}%</strong></div>
      <div class="kpi-card"><small>Empire Passive</small><strong>+$${formatMoney(bi.empireRate)}/s</strong></div>
      <div class="kpi-card"><small>Total Auto Rate</small><strong>+$${formatMoney(bi.totalRate)}/s</strong></div>
      <div class="kpi-card"><small>Properties Owned</small><strong>${bi.propertyCount}/${PROPERTIES.length}</strong></div>
      <div class="kpi-card"><small>Active Factories</small><strong>${bi.facilityCount}/${FACTORIES.length}</strong></div>
    `;
    wrap.appendChild(grid);
    bi.tips.forEach((tip) => {
      const t = document.createElement('div');
      t.className = 'intel-tip';
      t.textContent = `💡 ${tip}`;
      wrap.appendChild(t);
    });
  }
}

document.getElementById('btn-empire').addEventListener('click', () => {
  if(state.cafeFocus)return;
  closeCitySite();closeCityDirectory();
  audio.playClick();
  document.getElementById('modal-empire').classList.remove('hidden');
  renderEmpireView();
});
document.getElementById('btn-empire-close').addEventListener('click', () => {
  document.getElementById('modal-empire').classList.add('hidden');
});
document.querySelectorAll('.emp-tab').forEach((t) => {
  t.addEventListener('click', () => {
    activeEmpireTab = t.dataset.etab;
    document.querySelectorAll('.emp-tab').forEach((x) => x.classList.toggle('active', x === t));
    renderEmpireView();
  });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveMgr.save(state);
    notifications.scheduleForBackground(state.settings);
  } else {
    notifications.cancelAll();
    refreshConnection();
  }
});
const connectionScreen=document.getElementById('connection-screen');
function setConnected(value){
 const was=connected;connected=value;
 connectionScreen.classList.toggle('hidden',value);
 for(const child of document.body.children)if(child!==connectionScreen&&child.tagName!=='SCRIPT')child.inert=!value;
 if(value&&!was){if(firstConnection){firstConnection=false;checkOffline();}tickBranchWorks(Date.now());tickCafeDevelopment(Date.now());renderAll();}
 if(!value&&was){document.getElementById('connection-description').textContent='Connection lost. Gameplay is paused until the BrewRush server is reachable.';if(adCancelFn&&!document.getElementById('modal-ad').classList.contains('hidden'))adCancelFn();saveMgr.save(state);}
}
async function refreshConnection(){
 if(checkingConnection)return;checkingConnection=true;if(!connected)document.getElementById('connection-description').textContent='Checking the game server…';
 try{await onlineClient.health();setConnected(true);}
 catch{setConnected(false);document.getElementById('connection-description').textContent='Cannot reach the BrewRush server. Reconnect and try again. Your progress is safe.'}
 finally{checkingConnection=false;}
}
document.getElementById('connection-retry').onclick=refreshConnection;
window.addEventListener('offline',()=>setConnected(false));window.addEventListener('online',refreshConnection);
renderAll();setConnected(false);refreshConnection();setInterval(refreshConnection,10000);
requestAnimationFrame(loop);
