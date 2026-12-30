import test from 'node:test';
import assert from 'node:assert/strict';
import { EconomyManager } from '../src/EconomyManager.js';
import { EmpireManager } from '../src/EmpireManager.js';
import { createDefaultState } from '../src/SaveManager.js';
import { STATIONS, STAFF_DEFS, UPGRADE_DEFS } from '../src/config.js';
const economy=new EconomyManager();
test('high level legacy save keeps money and levels but future order value and demand are bounded',()=>{
  const s=createDefaultState();s.cash=6000000;s.stations=Object.fromEntries(STATIONS.map(st=>[st.id,50]));
  s.staff={barista:10,waiter:8,cashier:6,manager:5};s.upgrades={beans:20,machines:15,seating:6,decor:10};
  s.boosts.profitEnd=Date.now()+1000000;
  assert.ok(economy.getActiveAutomatedRate(s)<500);
  assert.ok(economy.getStationPrice(STATIONS[0],s)<250);
  assert.equal(s.cash,6000000);assert.equal(s.stations.espresso,50);
  assert.equal(economy.getBulkUpgrade(STATIONS[0],50,'MAX',s.cash,economy.getStationLimit(s)).capped,true);
});
test('massive cash cannot bypass staged station, staff, city and empire requirements',()=>{
  const s=createDefaultState(),empire=new EmpireManager();s.cash=1e9;
  assert.ok(economy.getStationUnlockRequirement(STATIONS[1],s));
  assert.ok(economy.getStaffRequirement(STAFF_DEFS[0],1,s));assert.equal(economy.getStaffRequirement(STAFF_DEFS[0],0,s),'');
  assert.ok(economy.getUpgradeRequirement(UPGRADE_DEFS[2],2,s));assert.ok(economy.getCityRequirement(s,1));
  assert.equal(empire.buyProperty(s,'prop_street'),false);assert.equal(empire.acceptInvestment(s,'inv_roaster'),false);
  assert.equal(empire.upgradeFacility(s,'fac_plantation'),false);assert.equal(s.cash,1e9);
  s.totalServed=180;s.stations.espresso=10;assert.equal(economy.getCityRequirement(s,1),'');
  s.locationIndex=1;s.totalServed=350;assert.equal(empire.propertyRequirement(s,'prop_street'),'');assert.ok(empire.buyProperty(s,'prop_street'));assert.ok(empire.upgradeFacility(s,'fac_plantation'));
});
test('bulk upgrade cannot cross the site level cap',()=>{
  const s=createDefaultState();s.cash=1e9;
  const q=economy.getBulkUpgrade(STATIONS[0],23,'25',s.cash,25);
  assert.equal(q.count,2);assert.ok(q.cost>0);
});
test('retained location rates capped, counted once and not duplicated as active cafe',()=>{
  const s=createDefaultState();s.locationIndex=2;s.staff.barista=1;s.locationProgress={street_cart:{passiveRate:1000000},cozy_cafe:{passiveRate:50000},airport_lounge:{passiveRate:999}};
  assert.equal(economy.getPreviousPassiveRate(s),37);
  const rate=economy.getActiveAutomatedRate(s,false);
  assert.ok(Math.abs(economy.getAutomatedIncomePerSec(s,false)-rate-37)<1e-9);
});
test('offline reward does not multiply hours by a temporary boost',()=>{
  const s=createDefaultState();s.staff.barista=1;s.lastSaveTs=Date.now()-3600000;
  const base=economy.calculateOfflineEarnings(s).amount;
  s.boosts.profitEnd=Date.now()+120000;
  assert.equal(economy.calculateOfflineEarnings(s).amount,base);
});
