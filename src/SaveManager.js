import { SAVE_VERSION } from './config.js';

const SAVE_KEY = 'brewrush_idle_cafe_save';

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
    settings: {
      sfx: true,
      music: true,
      haptics: true,
      notifications: true,
      graphics: 'medium',
    },
    firstLaunchTs: Date.now(),
    lastSaveTs: Date.now(),
  };
}

export class SaveManager {
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return this.migrate(parsed);
    } catch {
      return createDefaultState();
    }
  }

  migrate(data) {
    const base = createDefaultState();
    if (!data || typeof data !== 'object') return base;
    return {
      ...base,
      ...data,
      version: SAVE_VERSION,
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
      claimedMissions: Array.isArray(data.claimedMissions) ? data.claimedMissions : [],
      lastSaveTs: Number.isFinite(data.lastSaveTs) ? data.lastSaveTs : Date.now(),
    };
  }

  save(state) {
    state.lastSaveTs = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    return createDefaultState();
  }
}
