// Deterministic planning approximation, not measured Android playtime.
// An attentive player serves every arrival, buys selected upgrades, then
// saves for the next site. Excludes tips RNG, ads and daily/mission rewards.
import { EconomyManager } from '../src/EconomyManager.js';
import { createDefaultState } from '../src/SaveManager.js';
import { STATIONS,STAFF_DEFS,UPGRADE_DEFS,LOCATIONS } from '../src/config.js';
const e=new EconomyManager(),s=createDefaultState();
const milestones=[10*60,25*60,60*60,24*3600,7*24*3600],snapshots=[],cities=[];
let sec=0,i=0;
const targetLevels=[12,7,5,3,2,2];
function buy(){
  const barista=STAFF_DEFS[0],count=s.staff.barista;
  if(count<Math.min(3,s.locationIndex+1)&&!e.getStaffRequirement(barista,count,s)){
    const cost=e.getStaffCost(barista,count);if(s.cash>=cost+15){s.cash-=cost;s.staff.barista++;return;}
  }
  const idx=s.locationIndex+1,city=LOCATIONS[idx];
  if(city&&!e.getCityRequirement(s,idx)&&s.cash>=city.unlockCost){
    const prev=LOCATIONS[s.locationIndex].id;s.locationProgress[prev]={passiveRate:Math.floor(e.getActiveAutomatedRate(s,false)*.25),stations:{...s.stations},staff:{...s.staff}};
    s.cash-=city.unlockCost;s.cash=Math.max(50,s.cash);s.locationIndex=idx;s.staff={barista:0,waiter:0,cashier:0,manager:0};s.stations={espresso:1,iced_latte:0,croissant:0,matcha:0,frappe:0,desserts:0};
    cities.push({location:city.name,minutes:Math.round(sec/60),served:s.totalServed,cash:Math.round(s.cash)});return;
  }
  for(const st of STATIONS){
    const lvl=s.stations[st.id]||0;if(lvl>0||e.getStationUnlockRequirement(st,s))continue;
    if(s.cash>=st.unlockCost*1.20){s.cash-=st.unlockCost;s.stations[st.id]=1;return;}
  }
  for(const [j,st] of STATIONS.entries()){
    const lvl=s.stations[st.id]||0,target=j===0?Math.max(targetLevels[j]+s.locationIndex*3,[10,15,20,25,32][s.locationIndex]):targetLevels[j]+s.locationIndex*3;
    if(lvl<=0||lvl>=target)continue;
    const cost=e.getSingleUpgradeCost(st,lvl);
    if(s.cash>=cost*2+40){s.cash-=cost;s.stations[st.id]++;return;}
  }
  for(const def of UPGRADE_DEFS.slice(0,2)){
    const lvl=s.upgrades[def.id]||0;if(lvl>=2+s.locationIndex||e.getUpgradeRequirement(def,lvl,s))continue;
    const cost=e.getUpgradeCost(def,lvl);if(s.cash>=cost*2+50){s.cash-=cost;s.upgrades[def.id]++;return;}
  }
}
while(sec<milestones.at(-1)){
  const dt=e.getCustomerArrivalInterval(s);
  sec+=dt;
  const unlocked=STATIONS.filter(st=>s.stations[st.id]>0),st=unlocked[i++%unlocked.length];
  s.cash+=e.getStationPrice(st,s)*(1+e.getTipChance(s)*.5)+e.getPreviousPassiveRate(s)*dt;
  s.totalServed++;buy();
  while(milestones.length&&sec>=milestones[0]){
    const at=milestones.shift();
    snapshots.push({minutes:Math.round(at/60),location:LOCATIONS[s.locationIndex].name,cash:Math.round(s.cash),served:s.totalServed,stations:{...s.stations}});
  }
}
console.log(JSON.stringify({assumptions:'continuous attentive manual/auto service, round-robin, no ads or rewards, selected early upgrades',cities,snapshots},null,2));
