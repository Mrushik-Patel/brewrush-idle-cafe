import { SAVE_VERSION, LOCATIONS } from './config.js';
import {highestOpenedLocation} from './BusinessPortfolio.js';
import {normalizeLogistics} from './Logistics.js';
import {normalizeContracts} from './Contracts.js';
import {normalizeExpansion} from './BranchExpansion.js';

const SAVE_KEY = 'brewrush_idle_cafe_save';
const BACKUP_KEY = SAVE_KEY + '_previous';

function readSave(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? { raw, value } : null;
  } catch { return null; }
}

export function createDefaultState() {
  return {
    version: SAVE_VERSION,
    cash: 25,
    gems: 15,
    totalEarned: 0,
    totalServed: 0,
    xp: 0,
    level: 1,
    locationIndex: 0,
    highestLocationIndex: 0,
    locationProgress: {
      street_cart: { passiveRate: 0, invested: 0 },
    },
    stations: {
      espresso: 1,
      iced_latte: 0,
      croissant: 0,
      matcha: 0,
      frappe: 0,
      desserts: 0,
    },
    staff: {
      barista: 0,
      waiter: 0,
      cashier: 0,
      manager: 0,
    },
    upgrades: {
      beans: 0,
      machines: 0,
      seating: 0,
      decor: 0,
    },
    claimedMissions: [],
    tutorialStep: 0,
    tutorialDone: false,
    boosts: {
      profitEnd: 0,
      rushEnd: 0,
    },
    daily: {
      streak: 1,
      lastClaimDay: '',
    },
    noAds: false,
    logistics:normalizeLogistics(null),
    contracts:normalizeContracts(null),
    expansion:normalizeExpansion(null),
    pendingOfflineReward: null,
    settings: {
      sfx: true,
      music: true,
      haptics: true,
      notifications: true,
      graphics: 'medium',
      lighting: 'day',
    },
    firstLaunchTs: Date.now(),
    lastSaveTs: Date.now(),
  };
}

function validPendingReward(reward) {
  return !!reward && typeof reward.id === 'string' && Number.isFinite(reward.amount) && reward.amount > 0 && Number.isFinite(reward.elapsedSec) && reward.elapsedSec >= 0;
}

export class SaveManager {
  load() {
    const saved = readSave(SAVE_KEY) || readSave(BACKUP_KEY);
    return saved ? this.migrate(saved.value) : createDefaultState();
  }

  migrate(data) {
    const base = createDefaultState();
    if (!data || typeof data !== 'object') return base;
    return {
      ...base,
      ...data,
      version: SAVE_VERSION,
      locationIndex:Number.isInteger(data.locationIndex)?Math.max(0,Math.min(LOCATIONS.length-1,data.locationIndex)):0,
      highestLocationIndex:highestOpenedLocation(data),
      cash: Number.isFinite(data.cash) && data.cash >= 0 ? data.cash : base.cash,
      gems: Number.isFinite(data.gems) && data.gems >= 0 ? data.gems : base.gems,
      stations: { ...base.stations, ...(data.stations || {}) },
      staff: { ...base.staff, ...(data.staff || {}) },
      upgrades: { ...base.upgrades, ...(data.upgrades || {}) },
      boosts: { ...base.boosts, ...(data.boosts || {}) },
      daily: { ...base.daily, ...(data.daily || {}) },
      settings: { ...base.settings, ...(data.settings || {}) },
      locationProgress: { ...base.locationProgress, ...(data.locationProgress || {}) },
      empire: {
        ownedProperties: Array.isArray(data.empire?.ownedProperties) ? data.empire.ownedProperties : [],
        equitySold: data.empire?.equitySold && typeof data.empire.equitySold === 'object' ? data.empire.equitySold : {},
        facilities: data.empire?.facilities && typeof data.empire.facilities === 'object' ? data.empire.facilities : {},
        totalWholesaleEarned: Number.isFinite(data.empire?.totalWholesaleEarned) ? data.empire.totalWholesaleEarned : 0,
      },
      logistics:normalizeLogistics(data.logistics),
      contracts:normalizeContracts(data.contracts),
      expansion:normalizeExpansion(data.expansion),
      claimedMissions: Array.isArray(data.claimedMissions) ? data.claimedMissions : [],
      pendingOfflineReward: validPendingReward(data.pendingOfflineReward) ? data.pendingOfflineReward : null,
      lastSaveTs: Number.isFinite(data.lastSaveTs) ? data.lastSaveTs : Date.now(),
    };
  }

  save(state) {
    const now = Date.now();
    try {
      const previous = readSave(SAVE_KEY);
      const serialized = JSON.stringify({ ...state, lastSaveTs: now });
      // Preserve the last readable version before replacing the current snapshot.
      // If the backup cannot be written, leave the current save untouched.
      if (previous) localStorage.setItem(BACKUP_KEY, previous.raw);
      localStorage.setItem(SAVE_KEY, serialized);
      state.lastSaveTs = now;
      return true;
    } catch {
      return false;
    }
  }

  stageOfflineReward(state, result) {
    if (validPendingReward(state.pendingOfflineReward)) return state;
    if (!result.eligible || !Number.isFinite(result.amount) || result.amount <= 0) return state;
    const next = { ...state, pendingOfflineReward: { id: 'offline:' + state.lastSaveTs, amount: result.amount, elapsedSec: result.elapsedSec, customersServed: Math.max(0,Math.min(5000,Math.floor(Number(result.customersServed)||0))) } };
    return this.save(next) ? next : state;
  }

  claimOfflineReward(state, multiplier = 1) {
    const reward = state.pendingOfflineReward;
    if (!validPendingReward(reward) || ![1, 2].includes(multiplier)) return null;
    const cash = state.cash + reward.amount * multiplier;
    if (!Number.isFinite(cash)) return null;
    const served=Math.max(0,Math.min(5000,Math.floor(Number(reward.customersServed)||0)));
    const next = { ...state, cash, totalServed: (state.totalServed||0)+served, pendingOfflineReward: null };
    return this.save(next) ? next : null;
  }

  reset() {
    try {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(BACKUP_KEY);
    } catch {
      // ignore
    }
    return createDefaultState();
  }
}
