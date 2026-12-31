import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultState,SaveManager} from '../src/SaveManager.js';
import {CAFE_TIERS,activateCafeFocus,cafeBuildRequirement,startCafeBuild,finishCafeBuild,normalizeCafeBuild,buildTimeLeft} from '../src/CafeDevelopment.js';
import {EconomyManager} from '../src/EconomyManager.js';
import {STATIONS} from '../src/config.js';
import {makeCitySnapshot,validateCitySnapshot,cityPreviewState,citySummary} from '../src/WorldSnapshot.js';
const now=1800000000000,e=new EconomyManager();
function setup(){const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};return new SaveManager();}
test('focus migration consolidates the highest purchased cafe and retains cash, gems and all old records',()=>{
 const old={...createDefaultState(),locationIndex:0,highestLocationIndex:2,cash:1460000000,gems:240,stations:{espresso:55},staff:{barista:4},upgrades:{seating:3},locationProgress:{cozy_cafe:{stations:{espresso:25,iced_latte:8},staff:{barista:7},upgrades:{seating:5},passiveRate:999999}},empire:{facilities:{fac_plantation:20},ownedProperties:['prop_street']}};
 const next=activateCafeFocus(old);assert.equal(next.locationIndex,2);assert.equal(next.stations.espresso,55);assert.equal(next.stations.iced_latte,8);assert.equal(next.staff.barista,7);assert.equal(next.upgrades.seating,5);
 assert.equal(next.cash,old.cash);assert.equal(next.gems,old.gems);assert.deepEqual(next.empire,old.empire);assert.deepEqual(next.locationProgress,old.locationProgress);
 assert.equal(e.getPreviousPassiveRate(next),0);assert.equal(e.getLocation(next).name,'Terrace Café');assert.deepEqual(activateCafeFocus(next),next);
});
test('new build is gated, charged once, uses real 30/50 minute, 8/24 hour durations',()=>{
 assert.deepEqual(CAFE_TIERS.slice(1).map(p=>p.duration/60000),[30,50,480,1440]);
 const base=activateCafeFocus(createDefaultState());const rich={...base,cash:1e9};assert.match(cafeBuildRequirement(rich,1),/Serve/);
 const ready={...rich,totalServed:200,stations:{...rich.stations,espresso:10}};
 const job=startCafeBuild(ready,1,now);assert.equal(job.cash,ready.cash-18000);assert.equal(ready.cash,1e9);assert.equal(job.locationIndex,0);
 assert.equal(startCafeBuild(job,1,now),null);assert.equal(startCafeBuild(job,2,now),null);assert.equal(finishCafeBuild(job,now+1799999),null);
 assert.equal(buildTimeLeft(job.cafeDevelopment.job,now-100000),1800000);
 const done=finishCafeBuild(job,now+1800000);assert.equal(done.locationIndex,1);assert.equal(done.highestLocationIndex,1);assert.equal(done.cash,job.cash);assert.deepEqual(done.stations,ready.stations);assert.deepEqual(done.staff,ready.staff);assert.equal(finishCafeBuild(done,now+1800001),null);
});
test('construction catches up after game is closed; reload does not restart timer or charge',()=>{
 const mgr=setup(),base=activateCafeFocus({...createDefaultState(),locationIndex:1,highestLocationIndex:1,cash:1000000,totalServed:1600,stations:{espresso:25,iced_latte:8},staff:{barista:2}});
 let state=startCafeBuild(base,2,now);assert.ok(mgr.save(state));
 state=activateCafeFocus(mgr.load());assert.equal(state.cafeDevelopment.job.endAt,now+3000000);assert.equal(state.stations.iced_latte,8);
 const finish=finishCafeBuild(state,now+3600000);assert.ok(mgr.save(finish));const reload=activateCafeFocus(mgr.load());
 assert.equal(reload.locationIndex,2);assert.equal(reload.cash,base.cash-110000);assert.equal(reload.staff.barista,2);assert.equal(finishCafeBuild(reload,now+9999999),null);
});
test('wild cash or station levels cannot skip construction gates and early sales remain modest',()=>{
 const s=activateCafeFocus(createDefaultState());s.cash=1e9;s.stations=Object.fromEntries(STATIONS.map(x=>[x.id,160]));s.staff={barista:10,waiter:8,cashier:6,manager:5};s.upgrades={beans:20,machines:15,seating:6,decor:10};s.boosts.profitEnd=now+99999999999;
 for(const station of STATIONS)assert.ok(e.getStationPrice(station,s)<=60);
 const theoretical=Math.ceil(25*60/e.getCustomerArrivalInterval(s))*60*1.5;
 assert.ok(theoretical<40000,theoretical);assert.equal(startCafeBuild(s,1,now),null);
 s.lastSaveTs=now-8*3600000;assert.ok(e.calculateOfflineEarnings(s,now).amount<=1500);
});
test('only opt-in café visualization is published, legacy v1 snapshot stays readable',()=>{
 const old={...createDefaultState(),locationIndex:2,highestLocationIndex:2,empire:{facilities:{fac_plantation:7},ownedProperties:['prop_street']}};
 const state=activateCafeFocus(old);const snap=makeCitySnapshot(state);
 assert.deepEqual(Object.keys(snap).sort(),['cafe','version']);assert.equal(snap.version,2);assert.equal(snap.cafe.tier,2);
 assert.deepEqual(citySummary(snap),{cafes:1,factories:0,properties:0});assert.equal(cityPreviewState(snap).locationIndex,2);
 assert.equal(cityPreviewState(makeCitySnapshot(old)).locationIndex,2);
 assert.throws(()=>validateCitySnapshot({...snap,cafe:{...snap.cafe,tier:9}}));assert.throws(()=>validateCitySnapshot({...snap,cash:1}));
});
test('invalid construction data cannot produce completed new tier',()=>{
 const s=activateCafeFocus(createDefaultState());s.cafeDevelopment={job:{target:4,startAt:now,endAt:now+1}};
 assert.equal(normalizeCafeBuild(s).job,null);assert.equal(finishCafeBuild(s,now+5000000),null);
});
