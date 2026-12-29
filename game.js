import {
  CITIES,
  STATIONS,
  STAFF_DEFS,
  UPGRADE_DEFS,
  MILESTONES,
  formatMoney,
  formatTime,
} from './config.js';
import { sound } from './audio.js';
import { CafeScene3D } from './scene3d.js';

const SAVE_KEY = 'brewrush_idle_cafe_v1';

const defaultState = () => ({
  cash: 15,
  gems: 10,
  cityIndex: 0,
  level: 1,
  ordersInLevel: 0,
  stations: {
    espresso: 1,
    iced_latte: 0,
    croissant: 0,
    matcha: 0,
    express: 0,
  },
  staff: {
    barista: 1,
    cashier: 0,
  },
  upgrades: {
    beans: 0,
    steam: 0,
    tips: 0,
    tap_power: 0,
  },
  boosts: {
    profitEnd: 0, // timestamp ms
    speedEnd: 0,
  },
  noAds: false,
  soundOn: true,
  swayOn: true,
  lastSave: Date.now(),
  totalEarned: 0,
});

let state = loadState();
let brewProgress = {};
let investorActive = false;
let investorAmount = 0;
let investorCooldown = 28;
let tapHintHidden = false;
let activeTab = 'stations';
let lastUiSync = 0;
let lastSaveTime = performance.now();
let pendingOfflineReward = 0;

// Clean Ad SDK Adapter — swap these functions with AdMob / AppLovin MAX / Poki / CrazyGames SDK
window.BrewRushAds = {
  showRewarded(label, onComplete) {
    openAdModal(label, onComplete);
  },
  showInterstitial(onComplete) {
    if (state.noAds) {
      if (onComplete) onComplete();
      return;
    }
    openAdModal('Quick Break', onComplete, 2.2);
  },
};

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      stations: { ...base.stations, ...(parsed.stations || {}) },
      staff: { ...base.staff, ...(parsed.staff || {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      boosts: { ...base.boosts, ...(parsed.boosts || {}) },
    };
  } catch {
    return defaultState();
  }
}

function saveState() {
  state.lastSave = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

// ---------- Economy Calculations ----------

function getCurrentCity() {
  return CITIES[state.cityIndex] || CITIES[0];
}

function getMilestoneMult(level) {
  let mult = 1;
  for (const m of MILESTONES) {
    if (level >= m) mult *= 2;
  }
  return mult;
}

function getNextMilestone(level) {
  for (const m of MILESTONES) {
    if (level < m) return m;
  }
  return MILESTONES[MILESTONES.length - 1];
}

function getProfitMult() {
  const cityMult = getCurrentCity().multiplier;
  const beansMult = Math.pow(1.5, state.upgrades.beans || 0);
  const adBoost = Date.now() < state.boosts.profitEnd ? 2 : 1;
  return cityMult * beansMult * adBoost;
}

function getSpeedMult() {
  const baristaMult = 1 + ((state.staff.barista || 1) - 1) * 0.28;
  const steamMult = Math.pow(1.2, state.upgrades.steam || 0);
  const adSpeed = Date.now() < state.boosts.speedEnd ? 2 : 1;
  return baristaMult * steamMult * adSpeed;
}

function getStationCost(st) {
  const lvl = state.stations[st.id] || 0;
  if (lvl === 0) return st.baseCost;
  return Math.floor(st.upgradeBase * Math.pow(st.costScale, lvl - 1));
}

function getStationPayout(st) {
  const lvl = state.stations[st.id] || 0;
  if (lvl === 0) return 0;
  return st.baseProfit * lvl * getMilestoneMult(lvl) * getProfitMult();
}

function getStationCycleTime(st) {
  return Math.max(0.45, st.brewTime / getSpeedMult());
}

function getTotalIncomePerSec() {
  let total = 0;
  for (const st of STATIONS) {
    const lvl = state.stations[st.id] || 0;
    if (lvl > 0) {
      total += getStationPayout(st) / getStationCycleTime(st);
    }
  }
  return total;
}

function getStaffCost(def) {
  const lvl = state.staff[def.id] || 0;
  return Math.floor(def.baseCost * Math.pow(def.costScale, lvl));
}

function getUpgradeCost(def) {
  const lvl = state.upgrades[def.id] || 0;
  return Math.floor(def.baseCost * Math.pow(def.costScale, lvl));
}

function getTapReward() {
  const base = Math.max(2, getTotalIncomePerSec() * 0.35);
  return Math.ceil(base * Math.pow(1.6, state.upgrades.tap_power || 0));
}

function getCityProgress() {
  const totalLevels = STATIONS.reduce((sum, st) => sum + (state.stations[st.id] || 0), 0);
  return Math.min(100, (totalLevels / 100) * 100);
}

// ---------- Floating FX & Toasts ----------

const fxLayer = document.getElementById('fx-layer');
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function spawnFloatingText(x, y, text, extraClass = '') {
  const el = document.createElement('div');
  el.className = `float-text ${extraClass}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function spawnRipple(x, y) {
  const el = document.createElement('div');
  el.className = 'tap-ripple';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 460);
}

// ---------- Initialize 3D Scene ----------

sound.setEnabled(state.soundOn);

const scene3d = new CafeScene3D(document.getElementById('canvas-wrap'), (x, y) => {
  sound.playClick();
  spawnRipple(x, y);
  if (!tapHintHidden) {
    tapHintHidden = true;
    document.getElementById('tap-hint').classList.add('fade');
  }
});

scene3d.pickOrder = () => {
  const unlocked = STATIONS.filter((st) => (state.stations[st.id] || 0) > 0);
  const st = unlocked[Math.floor(Math.random() * unlocked.length)] || STATIONS[0];
  return {
    id: st.id,
    emoji: st.emoji,
    name: st.name,
    brewTime: st.brewTime,
  };
};

scene3d.onServe = (order, screen) => {
  const st = STATIONS.find((s) => s.id === order.id) || STATIONS[0];
  let payout = getStationPayout(st);
  const tipChance = (state.upgrades.tips || 0) * 0.10;
  let isTip = false;
  if (tipChance > 0 && Math.random() < tipChance) {
    payout *= 2;
    isTip = true;
  }
  addCash(payout);
  sound.playCoin();
  if (screen && screen.visible) {
    spawnFloatingText(
      screen.x,
      screen.y,
      isTip ? `TIP +$${formatMoney(payout)}` : `+$${formatMoney(payout)}`,
      'profit'
    );
  }
};

scene3d.swayEnabled = state.swayOn;
scene3d.applyCityTheme(getCurrentCity());
scene3d.syncStations(state.stations);
scene3d.syncBaristas(state.staff.barista || 1);
scene3d.syncCustomers(2 + (state.staff.cashier || 0));

function addCash(amount) {
  state.cash += amount;
  state.totalEarned += amount;
}

// ---------- Ad Modal Logic ----------

let adInterval = null;
function openAdModal(title, onComplete, durationSec = 2.6) {
  const modal = document.getElementById('modal-ad');
  const titleEl = document.getElementById('ad-title');
  const countEl = document.getElementById('ad-countdown');
  const barEl = document.getElementById('ad-bar-fill');

  titleEl.textContent = title;
  barEl.style.width = '0%';
  countEl.textContent = Math.ceil(durationSec);
  modal.classList.remove('hidden');

  const start = performance.now();
  clearInterval(adInterval);
  adInterval = setInterval(() => {
    const elapsed = (performance.now() - start) / 1000;
    const pct = Math.min(100, (elapsed / durationSec) * 100);
    barEl.style.width = `${pct}%`;
    countEl.textContent = Math.max(0, Math.ceil(durationSec - elapsed));

    if (elapsed >= durationSec) {
      clearInterval(adInterval);
      modal.classList.add('hidden');
      if (onComplete) onComplete();
    }
  }, 60);
}

// ---------- Offline Earnings Check ----------

function checkOfflineEarnings() {
  const now = Date.now();
  const elapsedSec = (now - (state.lastSave || now)) / 1000;
  if (elapsedSec < 45) return; // only show after 45s away

  const cappedSec = Math.min(elapsedSec, 4 * 3600); // cap 4 hours
  const rate = getTotalIncomePerSec();
  if (rate <= 0) return;

  pendingOfflineReward = Math.floor(rate * cappedSec * 0.65);
  if (pendingOfflineReward < 10) return;

  const mins = Math.floor(cappedSec / 60);
  const label = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${Math.max(1, mins)}m`;
  document.getElementById('offline-time').textContent = label;
  document.getElementById('offline-amount').textContent = `+$${formatMoney(pendingOfflineReward)}`;
  document.getElementById('modal-offline').classList.remove('hidden');
}

// ---------- UI Rendering ----------

function renderTopHud() {
  document.getElementById('hud-cash').textContent = formatMoney(state.cash);
  document.getElementById('hud-rate').textContent = `+${formatMoney(getTotalIncomePerSec())}/s`;
  document.getElementById('hud-gems').textContent = state.gems;

  const city = getCurrentCity();
  document.getElementById('hud-city-icon').textContent = city.icon;
  document.getElementById('hud-city-name').textContent = city.name;
  document.getElementById('hud-city-progress').style.width = `${getCityProgress()}%`;

  const needed = getOrdersNeededForLevel(state.level || 1);
  const done = state.ordersInLevel || 0;
  const lvlName = document.getElementById('hud-level-name');
  const lvlProg = document.getElementById('hud-level-progress');
  if (lvlName) lvlName.textContent = `Lv ${state.level || 1} (${done}/${needed})`;
  if (lvlProg) lvlProg.style.width = `${Math.min(100, (done / needed) * 100)}%`;

  const now = Date.now();
  const profitLeft = (state.boosts.profitEnd - now) / 1000;
  const speedLeft = (state.boosts.speedEnd - now) / 1000;
  document.getElementById('timer-profit').textContent = profitLeft > 0 ? formatTime(profitLeft) : 'AD';
  document.getElementById('timer-speed').textContent = speedLeft > 0 ? formatTime(speedLeft) : 'AD';

  const invBtn = document.getElementById('btn-investor');
  if (investorActive) {
    invBtn.classList.remove('hidden');
    document.getElementById('investor-amount').textContent = `+$${formatMoney(investorAmount)}`;
  } else {
    invBtn.classList.add('hidden');
  }

  // Notification dots
  const canStaff = STAFF_DEFS.some((d) => (state.staff[d.id] || 0) < d.max && state.cash >= getStaffCost(d));
  const canUpg = UPGRADE_DEFS.some((d) => (state.upgrades[d.id] || 0) < d.max && state.cash >= getUpgradeCost(d));
  document.getElementById('dot-staff').classList.toggle('hidden', !canStaff);
  document.getElementById('dot-upgrades').classList.toggle('hidden', !canUpg);
}

function renderStations() {
  const container = document.getElementById('station-list');
  container.innerHTML = '';

  STATIONS.forEach((st) => {
    const lvl = state.stations[st.id] || 0;
    const cost = getStationCost(st);
    const reqMet = !st.reqStation || (state.stations[st.reqStation] || 0) >= st.reqLevel;
    const canAfford = reqMet && state.cash >= cost;
    const nextM = getNextMilestone(lvl);
    const progressPct = lvl === 0 ? 0 : Math.min(100, (lvl / nextM) * 100);

    const card = document.createElement('div');
    card.className = `station-card ${lvl === 0 ? 'locked' : ''}`;
    card.innerHTML = `
      <div class="station-top">
        <div class="station-emoji">${st.emoji}</div>
        <div class="station-info">
          <div class="station-name">${st.name}</div>
          <div class="station-meta">${
            lvl === 0
              ? reqMet
                ? 'Ready to unlock'
                : `Need ${st.reqText}`
              : `Lv ${lvl} · $${formatMoney(getStationPayout(st))} / ${getStationCycleTime(st).toFixed(1)}s`
          }</div>
        </div>
      </div>
      <div class="station-milestone">
        <div class="station-milestone-fill" style="width:${progressPct}%"></div>
      </div>
      ${
        !reqMet
          ? `<span class="station-req">🔒 ${st.reqText}</span>`
          : `<button class="action-btn buy-btn" ${canAfford ? '' : 'disabled'}>
              ${lvl === 0 ? `Unlock $${formatMoney(cost)}` : `Upgrade $${formatMoney(cost)}`}
            </button>`
      }
    `;

    const btn = card.querySelector('button');
    if (btn) {
      btn.addEventListener('click', () => {
        if (!reqMet || state.cash < cost) return;
        state.cash -= cost;
        const wasLocked = lvl === 0;
        state.stations[st.id] = lvl + 1;
        if (wasLocked) {
          sound.playUnlock();
          showToast(`${st.emoji} ${st.name} Unlocked!`);
          scene3d.spawnConfetti(18);
        } else {
          sound.playUpgrade();
          if (MILESTONES.includes(lvl + 1)) {
            showToast(`🔥 ${st.name} Lv ${lvl + 1}! Profit ×2!`);
            scene3d.spawnConfetti(22);
          }
        }
        scene3d.syncStations(state.stations);
        scene3d.pulseStation(st.id);
        renderAll();
        saveState();
      });
    }

    container.appendChild(card);
  });
}

function renderStaff() {
  const container = document.getElementById('staff-list');
  container.innerHTML = '';

  STAFF_DEFS.forEach((def) => {
    const lvl = state.staff[def.id] || 0;
    const isMax = lvl >= def.max;
    const cost = getStaffCost(def);
    const canAfford = !isMax && state.cash >= cost;

    const row = document.createElement('div');
    row.className = 'upgrade-row';
    row.innerHTML = `
      <div class="upgrade-row-left">
        <div class="upgrade-icon">${def.emoji}</div>
        <div>
          <h4>${def.name} (${lvl}/${def.max})</h4>
          <p>${def.desc}</p>
        </div>
      </div>
      <button class="action-btn buy-btn" ${canAfford ? '' : 'disabled'}>
        ${isMax ? 'MAX' : `$${formatMoney(cost)}`}
      </button>
    `;

    row.querySelector('button').addEventListener('click', () => {
      if (isMax || state.cash < cost) return;
      state.cash -= cost;
      state.staff[def.id] = lvl + 1;
      sound.playUpgrade();
      scene3d.syncBaristas(state.staff.barista || 1);
      scene3d.syncCustomers(2 + (state.staff.cashier || 0));
      renderAll();
      saveState();
    });

    container.appendChild(row);
  });
}

function renderUpgrades() {
  const container = document.getElementById('upgrade-list');
  container.innerHTML = '';

  UPGRADE_DEFS.forEach((def) => {
    const lvl = state.upgrades[def.id] || 0;
    const isMax = lvl >= def.max;
    const cost = getUpgradeCost(def);
    const canAfford = !isMax && state.cash >= cost;

    const row = document.createElement('div');
    row.className = 'upgrade-row';
    row.innerHTML = `
      <div class="upgrade-row-left">
        <div class="upgrade-icon">${def.emoji}</div>
        <div>
          <h4>${def.name} (${lvl}/${def.max})</h4>
          <p>${def.desc}</p>
        </div>
      </div>
      <button class="action-btn buy-btn" ${canAfford ? '' : 'disabled'}>
        ${isMax ? 'MAX' : `$${formatMoney(cost)}`}
      </button>
    `;

    row.querySelector('button').addEventListener('click', () => {
      if (isMax || state.cash < cost) return;
      state.cash -= cost;
      state.upgrades[def.id] = lvl + 1;
      sound.playUpgrade();
      showToast(`⬆️ ${def.name} upgraded!`);
      renderAll();
      saveState();
    });

    container.appendChild(row);
  });
}

function renderCityModal() {
  const list = document.getElementById('city-list');
  list.innerHTML = '';

  CITIES.forEach((city, idx) => {
    const isCurrent = idx === state.cityIndex;
    const unlocked = idx <= state.cityIndex;
    const isNext = idx === state.cityIndex + 1;
    const canBuy = isNext && state.cash >= city.unlockCost;

    const row = document.createElement('div');
    row.className = `city-row ${isCurrent ? 'current' : ''}`;
    row.innerHTML = `
      <div class="city-row-info">
        <span style="font-size:1.5rem">${city.icon}</span>
        <div>
          <h4>${city.name}</h4>
          <p>${city.multiplier}× Permanent Profit</p>
        </div>
      </div>
      ${
        isCurrent
          ? '<span style="font-weight:700;color:#c97704;font-size:0.78rem">ACTIVE</span>'
          : unlocked
          ? '<span style="font-weight:700;color:#2d8a5b;font-size:0.78rem">DONE</span>'
          : `<button class="action-btn buy-btn" ${canBuy ? '' : 'disabled'}>${
              isNext ? `$${formatMoney(city.unlockCost)}` : 'Locked'
            }</button>`
      }
    `;

    const btn = row.querySelector('button');
    if (btn && isNext) {
      btn.addEventListener('click', () => {
        if (state.cash < city.unlockCost) return;
        state.cityIndex = idx;
        state.cash = 25;
        state.stations = { espresso: 1, iced_latte: 0, croissant: 0, matcha: 0, express: 0 };
        state.staff = { barista: 1, cashier: 0 };
        brewProgress = {};
        sound.playCityAdvance();
        scene3d.applyCityTheme(city);
        scene3d.syncStations(state.stations);
        scene3d.syncBaristas(1);
        scene3d.syncCustomers(2);
        scene3d.spawnConfetti(38);
        document.getElementById('modal-city').classList.add('hidden');
        showToast(`${city.icon} Welcome to ${city.name}! (${city.multiplier}× Profit)`);
        renderAll();
        saveState();
      });
    }

    list.appendChild(row);
  });
}

function renderAll() {
  renderTopHud();
  if (activeTab === 'stations') renderStations();
  if (activeTab === 'staff') renderStaff();
  if (activeTab === 'upgrades') renderUpgrades();
  document.getElementById('btn-shop-noads').textContent = state.noAds ? 'Owned' : '$2.99';
  document.getElementById('btn-shop-noads').disabled = state.noAds;
}

// ---------- Wire UI Events ----------

document.querySelectorAll('.dock-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    sound.playClick();
    const target = tab.dataset.panel;
    const panelEl = document.getElementById(`panel-${target}`);
    const isAlreadyOpen = !panelEl.classList.contains('hidden');

    if (isAlreadyOpen) {
      panelEl.classList.add('hidden');
      tab.classList.remove('active');
      return;
    }

    activeTab = target;
    document.querySelectorAll('.dock-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.dock-panel').forEach((p) => p.classList.add('hidden'));
    panelEl.classList.remove('hidden');
    renderAll();
  });
});

// Start with dock collapsed on compact landscape screens so the full 3D cafe is unobstructed
if (window.innerHeight <= 540) {
  document.querySelectorAll('.dock-tab').forEach((t) => t.classList.remove('active'));
  document.querySelectorAll('.dock-panel').forEach((p) => p.classList.add('hidden'));
}

document.getElementById('btn-boost-profit').addEventListener('click', () => {
  sound.playClick();
  window.BrewRushAds.showRewarded('2× Profit Boost (+20 min)', () => {
    const base = Math.max(Date.now(), state.boosts.profitEnd);
    const maxEnd = Date.now() + 60 * 60 * 1000; // cap 60 min
    state.boosts.profitEnd = Math.min(maxEnd, base + 20 * 60 * 1000);
    sound.playBoost();
    showToast('💰 2× Profit Active!');
    renderTopHud();
    saveState();
  });
});

document.getElementById('btn-boost-speed').addEventListener('click', () => {
  sound.playClick();
  window.BrewRushAds.showRewarded('Rush Hour: 2× Speed (+3 min)', () => {
    const base = Math.max(Date.now(), state.boosts.speedEnd);
    state.boosts.speedEnd = Math.min(Date.now() + 15 * 60 * 1000, base + 3 * 60 * 1000);
    sound.playBoost();
    showToast('⚡ Rush Hour Active!');
    renderTopHud();
    saveState();
  });
});

document.getElementById('btn-investor').addEventListener('click', () => {
  if (!investorActive) return;
  sound.playClick();
  window.BrewRushAds.showRewarded('VIP Investor Offer', () => {
    addCash(investorAmount);
    investorActive = false;
    investorCooldown = 55;
    scene3d.setVipVisible(false);
    scene3d.spawnConfetti(28);
    sound.playUnlock();
    showToast(`💼 Investor funded +$${formatMoney(investorAmount)}!`);
    renderAll();
    saveState();
  });
});

document.getElementById('btn-shop-gems').addEventListener('click', () => {
  sound.playClick();
  window.BrewRushAds.showRewarded('Free +15 Brew Gems', () => {
    state.gems += 15;
    sound.playBoost();
    showToast('◆ +15 Gems received!');
    renderTopHud();
    saveState();
  });
});

document.getElementById('btn-shop-noads').addEventListener('click', () => {
  if (state.noAds) return;
  sound.playUnlock();
  state.noAds = true;
  showToast('🚫 Forced Ads removed! (Demo IAP)');
  renderAll();
  saveState();
});

document.getElementById('btn-shop-boost').addEventListener('click', () => {
  if (state.gems < 20) {
    showToast('Need 20 Gems! Watch an ad for free gems.');
    return;
  }
  state.gems -= 20;
  const base = Math.max(Date.now(), state.boosts.profitEnd);
  state.boosts.profitEnd = base + 30 * 60 * 1000;
  sound.playBoost();
  showToast('🚀 Golden Hour: +30m 2× Profit!');
  renderTopHud();
  saveState();
});

document.getElementById('btn-offline-claim').addEventListener('click', () => {
  sound.playCoin();
  addCash(pendingOfflineReward);
  pendingOfflineReward = 0;
  document.getElementById('modal-offline').classList.add('hidden');
  renderAll();
  saveState();
});

document.getElementById('btn-offline-double').addEventListener('click', () => {
  window.BrewRushAds.showRewarded('Double Offline Earnings', () => {
    sound.playUnlock();
    addCash(pendingOfflineReward * 2);
    pendingOfflineReward = 0;
    document.getElementById('modal-offline').classList.add('hidden');
    showToast('🌙 Claimed 2× Offline Earnings!');
    renderAll();
    saveState();
  });
});

document.getElementById('city-btn').addEventListener('click', () => {
  sound.playClick();
  renderCityModal();
  document.getElementById('modal-city').classList.remove('hidden');
});

document.getElementById('btn-city-close').addEventListener('click', () => {
  sound.playClick();
  document.getElementById('modal-city').classList.add('hidden');
});

function toggleSound() {
  state.soundOn = !state.soundOn;
  sound.setEnabled(state.soundOn);
  document.getElementById('btn-sound').textContent = state.soundOn ? '🔊' : '🔇';
  const pill = document.getElementById('btn-setting-sound');
  pill.textContent = state.soundOn ? 'ON' : 'OFF';
  pill.classList.toggle('on', state.soundOn);
  saveState();
}

document.getElementById('btn-sound').addEventListener('click', toggleSound);
document.getElementById('btn-setting-sound').addEventListener('click', toggleSound);

document.getElementById('btn-setting-sway').addEventListener('click', () => {
  state.swayOn = !state.swayOn;
  scene3d.swayEnabled = state.swayOn;
  const pill = document.getElementById('btn-setting-sway');
  pill.textContent = state.swayOn ? 'ON' : 'OFF';
  pill.classList.toggle('on', state.swayOn);
  saveState();
});

document.getElementById('btn-settings').addEventListener('click', () => {
  sound.playClick();
  document.getElementById('modal-settings').classList.remove('hidden');
});

document.getElementById('btn-settings-close').addEventListener('click', () => {
  sound.playClick();
  document.getElementById('modal-settings').classList.add('hidden');
});

document.getElementById('btn-setting-reset').addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  state = defaultState();
  brewProgress = {};
  investorActive = false;
  scene3d.setVipVisible(false);
  scene3d.applyCityTheme(getCurrentCity());
  scene3d.syncStations(state.stations);
  scene3d.syncBaristas(1);
  scene3d.syncCustomers(2);
  document.getElementById('modal-settings').classList.add('hidden');
  showToast('Save data reset');
  renderAll();
});

window.addEventListener('beforeunload', saveState);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveState();
});

// ---------- Main Simulation Loop ----------

let prevTime = performance.now();

const orderBubbleEls = new Map();

let activeBrewCustomerId = null;
let brewCursorPos = 0;
let brewCursorDir = 1;
let brewPerfectStart = 42;
let brewPerfectWidth = 18;
let pendingLevelReward = 0;

function getOrdersNeededForLevel(lvl) {
  return 4 + Math.min(20, Math.floor(lvl * 1.4));
}

function advanceLevelOrder() {
  state.ordersInLevel = (state.ordersInLevel || 0) + 1;
  const needed = getOrdersNeededForLevel(state.level || 1);
  if (state.ordersInLevel >= needed) {
    state.ordersInLevel = 0;
    pendingLevelReward = Math.floor(40 * Math.pow(1.45, (state.level || 1) - 1) * getCurrentCity().multiplier);
    document.getElementById('level-title').textContent = `Level ${state.level} Complete!`;
    document.getElementById('level-reward').textContent = `+$${formatMoney(pendingLevelReward)}`;
    document.getElementById('modal-level').classList.remove('hidden');
    sound.playCityAdvance();
    scene3d.spawnConfetti(32);
  }
}

document.getElementById('btn-level-claim').addEventListener('click', () => {
  addCash(pendingLevelReward);
  state.gems += 1;
  state.level = (state.level || 1) + 1;
  pendingLevelReward = 0;
  document.getElementById('modal-level').classList.add('hidden');
  sound.playUnlock();
  showToast(`🎉 Level ${state.level} Started!`);
  renderAll();
  saveState();
});

document.getElementById('btn-level-double').addEventListener('click', () => {
  window.BrewRushAds.showRewarded('Double Level Reward', () => {
    addCash(pendingLevelReward * 2);
    state.gems += 2;
    state.level = (state.level || 1) + 1;
    pendingLevelReward = 0;
    document.getElementById('modal-level').classList.add('hidden');
    sound.playCityAdvance();
    showToast(`🏆 2× Bonus + Level ${state.level}!`);
    renderAll();
    saveState();
  });
});

function openBrewBar(customer) {
  activeBrewCustomerId = customer.id;
  brewCursorPos = 0;
  brewCursorDir = 1;
  brewPerfectStart = 28 + Math.random() * 44;
  brewPerfectWidth = 18;
  document.getElementById('brew-zone-perfect').style.left = `${brewPerfectStart}%`;
  document.getElementById('brew-zone-perfect').style.width = `${brewPerfectWidth}%`;
  document.getElementById('brew-item-label').textContent = `${customer.order.emoji} Brew ${customer.order.name}`;
  document.getElementById('brew-bar').classList.remove('hidden');
}

function closeBrewBar() {
  activeBrewCustomerId = null;
  document.getElementById('brew-bar').classList.add('hidden');
}

document.getElementById('brew-cancel').addEventListener('click', closeBrewBar);

document.getElementById('brew-stop-btn').addEventListener('click', () => {
  if (!activeBrewCustomerId) return;
  const target = scene3d.customers.find((c) => c.id === activeBrewCustomerId);
  const inPerfect = brewCursorPos >= brewPerfectStart && brewCursorPos <= brewPerfectStart + brewPerfectWidth;
  closeBrewBar();

  if (!target || target.state !== 'waiting' || !target.order) return;

  const st = STATIONS.find((s) => s.id === target.order.id) || STATIONS[0];
  let payout = getStationPayout(st);
  const screen = scene3d.projectToScreen(target.mesh.position.clone().add({ x: 0, y: 1.5, z: 0 }));

  if (inPerfect) {
    payout *= 2;
    sound.playUnlock();
    scene3d.spawnConfetti(16);
    spawnFloatingText(screen.x, screen.y, `PERFECT! +$${formatMoney(payout)}`, 'profit');
    showToast('✨ PERFECT BREW! 2× Tip!');
  } else {
    sound.playCoin();
    spawnFloatingText(screen.x, screen.y, `+$${formatMoney(payout)}`, 'profit');
  }

  addCash(payout);
  advanceLevelOrder();
  target.order = null;
  target.state = 'leaving';
  target.mesh.userData.cup.visible = true;
  scene3d.pulseStation(st.id);
  renderAll();
  saveState();
});

function syncOrderBubbles() {
  const overlays = scene3d.getActiveCustomerOverlays();
  const seen = new Set();

  for (const ov of overlays) {
    seen.add(ov.id);
    let el = orderBubbleEls.get(ov.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'order-bubble';
      el.style.pointerEvents = 'auto';
      el.style.cursor = 'pointer';
      el.innerHTML = `
        <div class="order-bubble-top">
          <span class="ob-emoji"></span>
          <span class="order-bubble-time"></span>
        </div>
        <div class="order-bar-track"><div class="order-bar-fill"></div></div>
      `;
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const target = scene3d.customers.find((c) => c.id === ov.id);
        if (target && target.state === 'waiting' && target.order) {
          sound.playClick();
          openBrewBar(target);
        }
      });
      fxLayer.appendChild(el);
      orderBubbleEls.set(ov.id, el);
    }
    el.style.left = `${ov.x}px`;
    el.style.top = `${ov.y}px`;
    el.querySelector('.ob-emoji').textContent = ov.emoji;
    const pct = Math.min(100, Math.floor(ov.progress * 100));
    el.querySelector('.order-bubble-time').textContent = pct === 0 ? 'BREW!' : `${pct}%`;
    el.querySelector('.order-bar-fill').style.width = `${pct}%`;
  }

  for (const [id, el] of orderBubbleEls.entries()) {
    if (!seen.has(id)) {
      el.remove();
      orderBubbleEls.delete(id);
    }
  }
}

function tick(now) {
  const dt = Math.min(0.1, (now - prevTime) / 1000);
  prevTime = now;

  const activeStationIds = STATIONS
    .filter((st) => (state.stations[st.id] || 0) > 0)
    .map((st) => st.id);

  // VIP Investor spawn timer
  if (!investorActive) {
    investorCooldown -= dt;
    if (investorCooldown <= 0) {
      investorActive = true;
      investorAmount = Math.max(120, Math.floor(getTotalIncomePerSec() * 45));
      scene3d.setVipVisible(true);
      sound.playBoost();
      showToast('💼 VIP Investor arrived!');
    }
  }

  scene3d.update(dt, getSpeedMult(), activeStationIds);
  syncOrderBubbles();

  if (activeBrewCustomerId) {
    const speed = 82 + Math.min(55, (state.level || 1) * 4);
    brewCursorPos += brewCursorDir * speed * dt;
    if (brewCursorPos >= 100) {
      brewCursorPos = 100;
      brewCursorDir = -1;
    } else if (brewCursorPos <= 0) {
      brewCursorPos = 0;
      brewCursorDir = 1;
    }
    const cursorEl = document.getElementById('brew-cursor');
    if (cursorEl) cursorEl.style.left = `${brewCursorPos}%`;
  }

  if (now - lastUiSync > 220) {
    lastUiSync = now;
    renderAll();
  }

  if (now - lastSaveTime > 5000) {
    lastSaveTime = now;
    saveState();
  }

  requestAnimationFrame(tick);
}

// Boot
document.getElementById('btn-sound').textContent = state.soundOn ? '🔊' : '🔇';
renderAll();
checkOfflineEarnings();
requestAnimationFrame(tick);
