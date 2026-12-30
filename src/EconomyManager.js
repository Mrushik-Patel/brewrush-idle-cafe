import { STATIONS, STAFF_DEFS, UPGRADE_DEFS, LOCATIONS, MILESTONES } from './config.js';

export class EconomyManager {
  getLocation(state) {
    return LOCATIONS[state.locationIndex] || LOCATIONS[0];
  }

  getMilestoneMultiplier(level) {
    let mult = 1;
    for (const m of MILESTONES) {
      if (level >= m) mult += .10;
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
    const beans = 1 + Math.min(20,state.upgrades.beans || 0) * .06;
    const manager = 1 + Math.min(5,state.staff.manager || 0) * .08;
    const profitBoost = Date.now() < (state.boosts.profitEnd || 0) ? 2 : 1;
    return loc * (beans + manager - 1) * profitBoost;
  }

  getGlobalSpeedMult(state) {
    const machines = 1 + Math.min(15,state.upgrades.machines || 0) * .07;
    const manager = 1 + Math.min(5,state.staff.manager || 0) * .06;
    const rush = Date.now() < (state.boosts.rushEnd || 0) ? 2 : 1;
    return Math.min(3.5,machines * manager * rush);
  }

  getSingleUpgradeCost(station, level) {
    if (level <= 0) return station.unlockCost;
    return Math.floor(station.upgradeBase * Math.pow(station.costScale, level - 1));
  }

  getBulkUpgrade(station, currentLevel, mode, cash, maxLevel=Infinity) {
    if(currentLevel>=maxLevel)return {count:0,cost:0,isUnlock:false,capped:true};
    if (currentLevel <= 0) {
      return { count: 1, cost: station.unlockCost, isUnlock: true };
    }
    let count = mode === 'MAX' ? 0 : Math.max(1,Math.min(Number(mode)||1,maxLevel-currentLevel));
    let totalCost = 0;

    if (mode === 'MAX') {
      let lvl = currentLevel;
      while (count < 100 && lvl < maxLevel) {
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
    const n=Math.max(0,Math.min(250,lvl-1));
    const base = station.basePrice * (1+.072*n/(1+.028*n));
    return Math.max(1, base * this.getMilestoneMultiplier(lvl) * this.getGlobalProfitMult(state));
  }

  getStationPrepTime(station, state) {
    const lvl = state.stations[station.id] || 0;
    const raw = station.basePrepTime / Math.pow(1.018, Math.max(0, Math.min(100,lvl - 1)));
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

  getStationLimit(state){return [25,40,60,85,120][Math.min(4,state.locationIndex||0)];}

  getStationUnlockRequirement(station,state){
    if((state.stations[station.id]||0)>0)return '';
    const rules={iced_latte:[10,2,0],croissant:[35,5,0],matcha:[100,10,0],frappe:[220,12,1],desserts:[600,15,2]};
    const r=rules[station.id];if(!r)return '';
    if((state.locationIndex||0)<r[2])return 'Open '+LOCATIONS[r[2]].name;
    if((state.totalServed||0)<r[0])return 'Serve '+r[0]+' customers';
    if((state.stations.espresso||0)<r[1])return 'Espresso Lv '+r[1];
    return '';
  }

  getStaffRequirement(def,level,state){
    if(level>=def.maxLevel)return '';
    const stages=[0,35,100,220,400,700,1100,1700,2500,3500];
    const offset=({barista:0,waiter:25,cashier:40,manager:100})[def.id]||0;
    const city=Math.min(4,Math.floor(level/3));
    if((state.locationIndex||0)<city)return 'Open '+LOCATIONS[city].name;
    const orders=(stages[level]||0)+offset;
    return (state.totalServed||0)<orders?'Serve '+orders+' customers':'';
  }

  getUpgradeRequirement(def,level,state){
    if(level>=def.maxLevel)return '';
    const city=state.locationIndex||0;
    const max=({beans:4+city*4,machines:3+city*3,decor:3+city*2,seating:6})[def.id]??def.maxLevel;
    if(level>=max&&city<4)return 'Open '+LOCATIONS[city+1].name;
    const orders=def.id==='seating'?([0,25,60,120,200,350][level]||0):level*level*8;
    return (state.totalServed||0)<orders?'Serve '+orders+' customers':'';
  }

  getCityRequirement(state,index){
    const orders=[0,180,1500,6000,18000][index]||0;
    const espresso=[0,10,15,20,25][index]||0;
    if((state.totalServed||0)<orders)return 'Serve '+orders+' customers';
    if((state.stations.espresso||0)<espresso)return 'Espresso Lv '+espresso;
    return '';
  }

  getCustomerArrivalInterval(state){
    // Equipment speed doesn't manufacture customers. Demand grows by location
    // and a modest decor effect, with a real interval floor.
    const base=[4.0,3.65,3.25,3.5,3.7][Math.min(4,state.locationIndex||0)];
    return Math.max(2.75,base/(1+Math.min(10,state.upgrades.decor||0)*.025));
  }

  getPreviousPassiveRate(state){
    const caps={street_cart:8,cozy_cafe:29,airport_lounge:95,rooftop_cafe:280,beach_resort:700};
    const current=state.locationIndex||0;
    let rate=0;
    for(let i=0;i<current;i++){
      const id=LOCATIONS[i].id,old=state.locationProgress?.[id]?.passiveRate;
      if(Number.isFinite(old)&&old>0)rate+=Math.min(caps[id],old);
    }
    return rate;
  }

  getActiveAutomatedRate(state,includeBoost=true){
    const baristas=Math.min(10,state.staff.barista||0);if(!baristas)return 0;
    const calculation=includeBoost?state:{...state,boosts:{profitEnd:0,rushEnd:0}};
    const unlocked=STATIONS.filter(st=>(state.stations[st.id]||0)>0);
    if(!unlocked.length)return 0;
    const averagePrice=unlocked.reduce((sum,s)=>sum+this.getStationPrice(s,calculation),0)/unlocked.length;
    const averageDuration=unlocked.reduce((sum,s)=>sum+this.getStationPrepTime(s,calculation),0)/unlocked.length;
    const demand=1/this.getCustomerArrivalInterval(calculation);
    const service=Math.min(baristas,unlocked.length)/Math.max(.65,averageDuration);
    return Math.min(demand,service)*averagePrice*(1+this.getTipChance(calculation)*.5)*.90;
  }

  getAutomatedIncomePerSec(state,includeBoost=true) {
    return this.getPreviousPassiveRate(state)+this.getActiveAutomatedRate(state,includeBoost);
  }

  calculateOfflineEarnings(state, now = Date.now()) {
    const lastTs = state.lastSaveTs || now;
    const elapsedSec = Math.max(0, (now - lastTs) / 1000);
    if (elapsedSec < 30) return { eligible: false, elapsedSec: 0, amount: 0, storagePct: 0, customersServed: 0 };

    const maxOfflineSec = 8 * 3600; // 8-hour initial cap
    const cappedSec = Math.min(elapsedSec, maxOfflineSec);
    const rate = this.getAutomatedIncomePerSec(state,false);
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
