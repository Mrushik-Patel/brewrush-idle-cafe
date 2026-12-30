import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultState,SaveManager} from '../src/SaveManager.js';
import {EconomyManager} from '../src/EconomyManager.js';
import {EmpireManager} from '../src/EmpireManager.js';
import {highestOpenedLocation,canManageCafe,switchCafe} from '../src/BusinessPortfolio.js';
import {LOCATIONS} from '../src/config.js';
const e=new EconomyManager(),m=new EmpireManager();
test('opening second café preserves first snapshot and independently resumes both cafés',()=>{
 const s=createDefaultState();s.cash=200000;s.totalServed=350;s.stations.espresso=15;s.staff.barista=2;s.upgrades.seating=3;
 assert.ok(switchCafe(s,e,1,{build:true}));assert.equal(s.cash,155000);
 assert.equal(s.locationIndex,1);assert.equal(highestOpenedLocation(s),1);assert.equal(s.locationProgress.street_cart.stations.espresso,15);assert.equal(s.locationProgress.street_cart.staff.barista,2);assert.equal(s.stations.espresso,1);
 s.stations.espresso=8;s.staff.barista=3;s.upgrades.seating=4;
 const cash=s.cash;assert.ok(switchCafe(s,e,0));assert.equal(s.cash,cash);
 assert.equal(s.stations.espresso,15);assert.equal(s.staff.barista,2);assert.equal(s.upgrades.seating,3);
 assert.equal(s.locationProgress.cozy_cafe.stations.espresso,8);assert.equal(highestOpenedLocation(s),1);
 assert.ok(switchCafe(s,e,1));assert.equal(s.stations.espresso,8);assert.equal(s.staff.barista,3);assert.equal(s.upgrades.seating,4);
 assert.equal(s.cash,cash);
});
test('active branch excluded from passive total; later opened location counted even when managing earlier',()=>{
 const s=createDefaultState();s.locationIndex=0;s.highestLocationIndex=2;s.locationProgress={
  street_cart:{passiveRate:100},cozy_cafe:{passiveRate:20},airport_lounge:{passiveRate:80}
 };
 assert.equal(e.getPreviousPassiveRate(s),100);
 s.locationIndex=1;assert.equal(e.getPreviousPassiveRate(s),88);
});
test('city builds sequentially from newest owned café, no spending on locked site, and empire gates use high-water ownership',()=>{
 const s=createDefaultState();s.cash=1e9;s.locationIndex=0;s.highestLocationIndex=1;s.totalServed=1600;s.stations.espresso=25;
 s.locationProgress.cozy_cafe={stations:{espresso:19},staff:{barista:2},upgrades:{seating:2},passiveRate:8};
 assert.equal(switchCafe(s,e,2,{build:true}),false);assert.equal(s.cash,1e9);
 assert.equal(e.getCityRequirement(s,2),'Manage Cozy Cafe first');
 assert.ok(m.buyProperty(s,'prop_street'));assert.ok(m.upgradeFacility(s,'fac_plantation'));
 assert.ok(switchCafe(s,e,1));assert.ok(switchCafe(s,e,2,{build:true}));assert.equal(highestOpenedLocation(s),2);
 assert.equal(switchCafe(s,e,4,{build:true}),false);
});
test('legacy save retains highest purchased venue and incomplete archived operational records remain passive only',()=>{
 const s=new SaveManager().migrate({version:2,locationIndex:2,cash:1e9,locationProgress:{street_cart:{passiveRate:5},cozy_cafe:{stations:{espresso:12},staff:{barista:2},passiveRate:9}}});
 assert.equal(highestOpenedLocation(s),2);assert.equal(canManageCafe(s,0),false);
 assert.equal(canManageCafe(s,1),true);assert.equal(e.getPreviousPassiveRate(s),14);
 assert.equal(switchCafe(s,e,0),false);assert.equal(s.cash,1e9);
 assert.ok(switchCafe(s,e,1));assert.equal(highestOpenedLocation(s),2);assert.equal(s.stations.espresso,12);
});
