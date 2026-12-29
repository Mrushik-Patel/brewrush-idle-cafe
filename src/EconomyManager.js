import { STATIONS, STAFF_DEFS, UPGRADE_DEFS, LOCATIONS, MILESTONES } from './config.js';

export class EconomyManager {
  getLocation(state) {
    return LOCATIONS[state.locationIndex] || LOCATIONS[0];
  }

  getMilestoneMultiplier(level) {
    let mult = 1;
    for (const m of MILESTONES) {
      if (level >= m) mult *= 1.35;
    }
    return mult;
  }

  getNextMilestone(level) {
    for (const m of MILESTONES) {
      if (level < m) return m;
    }
    return MILESTONES[MILESTONES.length - 1];
  }

  getGlobalProfitMult(state) {
    const loc = this.getLocation(state).multiplier;
    const beans = 1 + (state.upgrades.beans || 0) * 0.25;
    const manager = 1 + (state.staff.manager || 0) * 0.2;
    const profitBoost = Date.now() < (state.boosts.profitEnd || 0) ? 2 : 1;
    return loc * beans * manager * profitBoost;
  }

  getGlobalSpeedMult(state) {
    const machines = 1 + (state.upgrades.machines || 0) * 0.12;
    const manager = 1 + (state.staff.manager || 0) * 0.1;
    const rush = Date.now() < (state.boosts.rushEnd || 0) ? 2 : 1;
    return machines * manager * rush;
  }

  getSingleUpgradeCost(station, level) {
    if (level <= 0) return station.unlockCost;
    return Math.floor(station.upgradeBase * Math.pow(station.costScale, level - 1));
  }

  getBulkUpgrade(station, currentLevel, mode, cash) {
    if (currentLevel <= 0) {
      return { count: 1, cost: station.unlockCost, isUnlock: true };
    }
    let count = mode === 'MAX' ? 0 : Number(mode) || 1;
    let totalCost = 0;

    if (mode === 'MAX') {
      let lvl = currentLevel;
      while (count < 100) {
        const nextCost = this.getSingleUpgradeCost(station, lvl);
        if (totalCost + nextCost > cash) break;
        totalCost += nextCost;
        lvl++;
        count++;
      }
      if (count === 0) {
        count = 1;
        totalCost = this.getSingleUpgradeCost(station, currentLevel);
      }
      return { count, cost: totalCost, isUnlock: false };
    }

    for (let i = 0; i < count; i++) {
      totalCost += this.getSingleUpgradeCost(station, currentLevel + i);
    }
    return { count, cost: totalCost, isUnlock: false };
  }

  getStationPrice(station, state) {
    const lvl = state.stations[station.id] || 0;
    if (lvl <= 0) return 0;
    const base = station.basePrice * Math.pow(station.priceScale, lvl - 1);
    return Math.max(1, base * this.getMilestoneMultiplier(lvl) * this.getGlobalProfitMult(state));
  }

  getStationPrepTime(station, state) {
    const lvl = state.stations[station.id] || 0;
    const raw = station.basePrepTime / Math.pow(station.speedScale, Math.max(0, lvl - 1));
    return Math.max(station.minPrepTime, raw / this.getGlobalSpeedMult(state));
  }

  getStaffCost(def, currentLevel) {
    return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel));
  }

  getUpgradeCost(def, currentLevel) {
    return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel));
  }

  getTipChance(state) {
    const waiter = (state.staff.waiter || 0) * 0.05;
    const decor = (state.upgrades.decor || 0) * 0.04;
    return Math.min(0.65, 0.06 + waiter + decor);
  }

  getMaxQueue(state) {
    return 3 + (state.staff.cashier || 0) + (state.upgrades.seating || 0);
  }

  getAutomatedIncomePerSec(state) {
    const baristaCount = state.staff.barista || 0;
    let previousPassive = 0;
    Object.values(state.locationProgress || {}).forEach((lp) => {
      if (lp && Number.isFinite(lp.passiveRate)) previousPassive += lp.passiveRate;
    });

    if (baristaCount <= 0) return previousPassive;

    let activeRate = 0;
    for (const st of STATIONS) {
      const lvl = state.stations[st.id] || 0;
      if (lvl <= 0) continue;
      const price = this.getStationPrice(st, state);
      const time = this.getStationPrepTime(st, state);
      activeRate += price / time;
    }

    const automationFactor = Math.min(1, 0.45 + baristaCount * 0.18);
    return previousPassive + activeRate * automationFactor;
  }

  calculateOfflineEarnings(state, now = Date.now()) {
    const lastTs = state.lastSaveTs || now;
    const elapsedSec = Math.max(0, (now - lastTs) / 1000);
    if (elapsedSec < 30) return { eligible: false, elapsedSec: 0, amount: 0, storagePct: 0, customersServed: 0 };

    const maxOfflineSec = 8 * 3600; // 8-hour initial cap
    const cappedSec = Math.min(elapsedSec, maxOfflineSec);
    const rate = this.getAutomatedIncomePerSec(state);
    if (rate <= 0) return { eligible: false, elapsedSec: cappedSec, amount: 0, storagePct: 0, customersServed: 0 };

    const managerBonus = (state.staff.manager || 0) * 0.04;
    const efficiency = Math.min(0.6, 0.25 + managerBonus);
    const amount = Math.floor(rate * cappedSec * efficiency);
    if (amount < 5) return { eligible: false, elapsedSec: cappedSec, amount: 0, storagePct: 0, customersServed: 0 };

    const storagePct = Math.min(100, Math.round((cappedSec / maxOfflineSec) * 100));
    const customersServed = Math.max(1, Math.floor(cappedSec / 12));
    return { eligible: true, elapsedSec: cappedSec, amount, storagePct, customersServed };
  }
}
