import test from 'node:test';
import assert from 'node:assert/strict';
import { StationManager } from '../src/StationManager.js';
import { EconomyManager } from '../src/EconomyManager.js';
import { createDefaultState } from '../src/SaveManager.js';
const scene = {setStationLed(){}, syncStations(){}, pulseStation(){}};
test('one fulfilled order can only be claimed once',()=>{
 const state=createDefaultState();const stations=new StationManager(scene,new EconomyManager());stations.syncWithState(state);
 assert.equal(stations.startOrder('espresso','c1',state),true);assert.equal(stations.startOrder('espresso','c2',state),false);
 stations.boostManual('espresso',3.1);stations.update(.1,state,false);
 assert.equal(stations.claimReady('espresso'),'c1');assert.equal(stations.claimReady('espresso'),null);
});
test('locked stations reject orders and transition cannot retain stale ready order',()=>{
 const state=createDefaultState();const stations=new StationManager(scene,new EconomyManager());stations.syncWithState(state);
 assert.equal(stations.startOrder('iced_latte','c1',state),false);stations.startOrder('espresso','old',state);
 stations.boostManual('espresso',5);stations.update(.1,state,false);stations.resetRuntime();stations.syncWithState(state);
 assert.equal(stations.claimReady('espresso'),null);assert.equal(stations.startOrder('espresso','new',state),true);
});
test('offline amount is bounded by existing 8-hour cap and clock rollback earns nothing',()=>{
 const state=createDefaultState();state.staff.barista=1;state.lastSaveTs=1_000_000;const econ=new EconomyManager();
 const a=econ.calculateOfflineEarnings(state,state.lastSaveTs+8*3600*1000);
 const b=econ.calculateOfflineEarnings(state,state.lastSaveTs+8*24*3600*1000);
 assert.equal(a.amount,b.amount);assert.equal(b.elapsedSec,8*3600);
 assert.equal(econ.calculateOfflineEarnings(state,state.lastSaveTs-1).eligible,false);
});
