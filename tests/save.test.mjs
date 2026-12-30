import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveManager, createDefaultState } from '../src/SaveManager.js';

const save = 'brewrush_idle_cafe_save';
const previous = save + '_previous';
function setup() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: k => data.get(k) ?? null,
    setItem: (k,v) => data.set(k,v),
    removeItem: k => data.delete(k)
  };
  return { mgr:new SaveManager(), data };
}
test('fresh install keeps original default economy', () => {
  const { mgr } = setup(); const state=mgr.load();
  assert.equal(state.cash,25);assert.equal(state.gems,15);assert.equal(state.stations.espresso,1);
});
test('older save preserves progress, unlocked stations, settings and custom fields', () => {
  const { mgr, data } = setup();
  data.set(save,JSON.stringify({version:1,cash:876,gems:34,stations:{espresso:13,iced_latte:2},staff:{barista:2},settings:{music:false},claimedMissions:['first_order'],custom:'keep'}));
  const state=mgr.load();
  assert.equal(state.cash,876);assert.equal(state.gems,34);assert.equal(state.stations.espresso,13);assert.equal(state.stations.iced_latte,2);
  assert.equal(state.staff.barista,2);assert.equal(state.settings.music,false);assert.equal(state.settings.graphics,'medium');
  assert.deepEqual(state.claimedMissions,['first_order']);assert.equal(state.custom,'keep');
  assert.equal(mgr.save(state),true);assert.equal(mgr.load().cash,876);
});
test('backup restores preceding readable save if current is damaged', () => {
  const { mgr,data } = setup();const s=createDefaultState();s.cash=125;mgr.save(s);s.cash=159;mgr.save(s);
  assert.equal(JSON.parse(data.get(previous)).cash,125);
  data.set(save,'{bad json');assert.equal(mgr.load().cash,125);
  const recovered=mgr.load();recovered.cash=140;mgr.save(recovered);assert.equal(mgr.load().cash,140);assert.equal(JSON.parse(data.get(previous)).cash,125);
});
test('failed write leaves original timestamp and readable save intact', () => {
  const { mgr, data }=setup();const s=createDefaultState();s.cash=300;mgr.save(s);const old=s.lastSaveTs;
  globalThis.localStorage.setItem=()=>{throw new Error('quota');};
  s.cash=350;assert.equal(mgr.save(s),false);assert.equal(s.lastSaveTs,old);assert.equal(JSON.parse(data.get(save)).cash,300);
});
test('reset clears both save versions only when explicitly invoked', () => {
  const { mgr,data }=setup();const s=createDefaultState();mgr.save(s);s.cash=400;mgr.save(s);assert.ok(data.get(previous));assert.equal(mgr.reset().cash,25);assert.equal(data.has(save),false);assert.equal(data.has(previous),false);
});
test('offline reward survives periodic saves and reload, then claims once',()=>{
  const {mgr}=setup();let s=createDefaultState();s.cash=100;mgr.save(s);
  s=mgr.stageOfflineReward(s,{eligible:true,amount:33,elapsedSec:360});
  assert.equal(s.pendingOfflineReward.amount,33);mgr.save(s);
  s=mgr.load(); assert.equal(s.pendingOfflineReward.amount,33);
  const same=mgr.stageOfflineReward(s,{eligible:true,amount:99,elapsedSec:600});
  assert.equal(same.pendingOfflineReward.amount,33);
  s=mgr.claimOfflineReward(s,1);assert.equal(s.cash,133);
  assert.equal(mgr.claimOfflineReward(s,2),null);assert.equal(mgr.load().cash,133);
});
test('double reward and failed claim use the same durable transaction',()=>{
  const {mgr}=setup();let s=createDefaultState();s.cash=100;mgr.save(s);s=mgr.stageOfflineReward(s,{eligible:true,amount:50,elapsedSec:60});
  const write=globalThis.localStorage.setItem;globalThis.localStorage.setItem=()=>{throw new Error('quota');};
  assert.equal(mgr.claimOfflineReward(s,2),null);assert.equal(s.cash,100);assert.equal(s.pendingOfflineReward.amount,50);
  globalThis.localStorage.setItem=write;s=mgr.claimOfflineReward(s,2);assert.equal(s.cash,200);assert.equal(mgr.load().pendingOfflineReward,null);
});

test('offline served credit persists and claims once, not multiplied by double cash',()=>{
 const {mgr}=setup();let s=createDefaultState();s.cash=100;s.totalServed=1050;mgr.save(s);
 s=mgr.stageOfflineReward(s,{eligible:true,amount:1000,elapsedSec:3600,customersServed:120});s=mgr.load();
 assert.equal(s.totalServed,1050);assert.equal(s.pendingOfflineReward.customersServed,120);
 s=mgr.claimOfflineReward(s,2);assert.equal(s.cash,2100);assert.equal(s.totalServed,1170);assert.equal(mgr.load().totalServed,1170);
 assert.equal(mgr.claimOfflineReward(s,1),null);
});
