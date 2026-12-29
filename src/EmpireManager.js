import { PROPERTIES, AI_INVESTORS, FACTORIES } from './empireConfig.js';
import { formatMoney } from './config.js';

export function createDefaultEmpireState() {
  return {
    ownedProperties: [],
    equitySold: {}, // investorId -> equityPct
    facilities: {}, // facilityId -> level
    totalWholesaleEarned: 0,
  };
}

export class EmpireManager {
  ensure(state) {
    if (!state.empire) state.empire = createDefaultEmpireState();
    if (!Array.isArray(state.empire.ownedProperties)) state.empire.ownedProperties = [];
    if (!state.empire.equitySold) state.empire.equitySold = {};
    if (!state.empire.facilities) state.empire.facilities = {};
    return state.empire;
  }

  getTotalEquitySold(state) {
    const emp = this.ensure(state);
    return Math.min(90, Object.values(emp.equitySold).reduce((a, b) => a + b, 0));
  }

  getPlayerOwnership(state) {
    return Math.max(10, 100 - this.getTotalEquitySold(state));
  }

  getCompanyValuation(state, automatedRate = 0) {
    const emp = this.ensure(state);
    const propVal = PROPERTIES
      .filter((p) => emp.ownedProperties.includes(p.id))
      .reduce((sum, p) => sum + p.purchasePrice, 0);
    return Math.max(5000, Math.floor(automatedRate * 180 + propVal + state.cash * 0.5));
  }

  getPassiveEmpireRate(state) {
    const emp = this.ensure(state);
    let rate = 0;

    for (const p of PROPERTIES) {
      if (emp.ownedProperties.includes(p.id)) {
        rate += p.passiveIncome;
      }
    }
    for (const f of FACTORIES) {
      const lvl = emp.facilities[f.id] || 0;
      if (lvl > 0) {
        const net = Math.max(0, (f.outputPerSec - f.opCostPerSec) * lvl);
        rate += net;
      }
    }
    return rate;
  }

  buyProperty(state, propId) {
    const emp = this.ensure(state);
    const prop = PROPERTIES.find((p) => p.id === propId);
    if (!prop || emp.ownedProperties.includes(propId) || state.cash < prop.purchasePrice) return false;
    state.cash -= prop.purchasePrice;
    emp.ownedProperties.push(propId);
    return true;
  }

  acceptInvestment(state, investorId) {
    const emp = this.ensure(state);
    const inv = AI_INVESTORS.find((i) => i.id === investorId);
    if (!inv || emp.equitySold[inv.id]) return false;
    if (this.getTotalEquitySold(state) + inv.equityPct > 90) return false;
    emp.equitySold[inv.id] = inv.equityPct;
    state.cash += inv.investment;
    state.totalEarned += inv.investment;
    return true;
  }

  buybackEquity(state, investorId) {
    const emp = this.ensure(state);
    const inv = AI_INVESTORS.find((i) => i.id === investorId);
    if (!inv || !emp.equitySold[inv.id]) return false;
    const cost = Math.floor(inv.investment * inv.buybackMult);
    if (state.cash < cost) return false;
    state.cash -= cost;
    delete emp.equitySold[inv.id];
    return true;
  }

  upgradeFacility(state, facilityId) {
    const emp = this.ensure(state);
    const fac = FACTORIES.find((f) => f.id === facilityId);
    if (!fac) return false;
    const lvl = emp.facilities[facilityId] || 0;
    const cost = Math.floor(fac.unlockCost * Math.pow(1.45, lvl));
    if (state.cash < cost) return false;
    state.cash -= cost;
    emp.facilities[facilityId] = lvl + 1;
    return true;
  }

  getFacilityCost(state, fac) {
    const emp = this.ensure(state);
    const lvl = emp.facilities[fac.id] || 0;
    return Math.floor(fac.unlockCost * Math.pow(1.45, lvl));
  }

  getBusinessIntelligence(state, automatedRate) {
    const emp = this.ensure(state);
    const empireRate = this.getPassiveEmpireRate(state);
    const totalRate = automatedRate + empireRate;
    const playerOwn = this.getPlayerOwnership(state);
    const valuation = this.getCompanyValuation(state, totalRate);

    const tips = [];
    if ((state.staff.barista || 0) === 0) {
      tips.push('Hire your first Barista to automate espresso income.');
    }
    if (emp.ownedProperties.length === 0) {
      tips.push('Purchase a Street Corner Lot in Real Estate for passive revenue.');
    }
    if (this.getTotalEquitySold(state) > 0) {
      tips.push(`You hold ${playerOwn}% ownership. Buy back shares to keep full profits.`);
    }
    if (Object.keys(emp.facilities).length === 0 && valuation > 25000) {
      tips.push('Unlock the Coffee Plantation to start vertical supply integration.');
    }
    if (tips.length === 0) {
      tips.push(`Strong momentum! Valuation reached $${formatMoney(valuation)}.`);
    }

    return {
      valuation,
      playerOwn,
      empireRate,
      totalRate,
      propertyCount: emp.ownedProperties.length,
      facilityCount: Object.values(emp.facilities).filter((v) => v > 0).length,
      tips,
    };
  }
}
