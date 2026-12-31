import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultState,SaveManager} from '../src/SaveManager.js';
import {CONTRACTS,contractBoard,contractRequirement,fulfillContract} from '../src/Contracts.js';
import {expansionPlan,expansionRequirement,expansionStatus,startExpansion,finishExpansion,normalizeExpansion} from '../src/BranchExpansion.js';
import {makeCitySnapshot,validateCitySnapshot,cityPreviewState} from '../src/WorldSnapshot.js';
import {EconomyManager} from '../src/EconomyManager.js';
import {switchCafe} from '../src/BusinessPortfolio.js';
import {createShipment,receiveShipment,SHIPMENT_DURATION_MS} from '../src/Logistics.js';
const now=1800000000000;
const home=()=>({...createDefaultState(),locationIndex:1,highestLocationIndex:1,cash:300000,gems:245,totalServed:1290,stations:{espresso:55},staff:{barista:0},upgrades:{seating:4},empire:{facilities:{fac_plantation:2},ownedProperties:[]},locationProgress:{street_cart:{stations:{espresso:19},staff:{barista:1},upgrades:{},passiveRate:1}}});
function storage(){const map=new Map();globalThis.localStorage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};return new SaveManager();}
test('orders consume delivered crates and award one bounded payment; no cash/gems inflation from reload',()=>{
 const mgr=storage(),base=home();
 assert.match(contractRequirement(base,'morning',now),/Need 8/);
 const logistics=receiveShipment(createShipment(base,now),now+SHIPMENT_DURATION_MS);
 const state={...base,logistics};const next=fulfillContract(state,'morning',now);
 assert.equal(next.cash,301800);assert.equal(next.totalEarned,1800);assert.equal(next.logistics.stock,2);assert.equal(next.logistics.received,10);
 assert.equal(next.gems,245);assert.equal(state.logistics.stock,10);assert.ok(mgr.save(next));
 const loaded=mgr.load();assert.equal(fulfillContract(loaded,'morning',now),null);assert.equal(loaded.cash,301800);
 assert.match(contractRequirement(loaded,'market',now),/Need 14/);
});
test('daily contracts lock each order once, never reset on past device date, refresh next UTC day',()=>{
 let state={...home(),logistics:{stock:180}};
 for(const c of CONTRACTS)state=fulfillContract(state,c.id,now);
 assert.equal(state.logistics.stock,128);assert.equal(state.cash,313800);assert.equal(state.contracts.completed,3);
 assert.equal(fulfillContract(state,'hotel',now),null);assert.equal(fulfillContract(state,'hotel',now-86400000),null);
 const next=fulfillContract(state,'hotel',now+86400000);assert.equal(next.contracts.completed,4);assert.deepEqual(next.contracts.claimed,['hotel']);
 assert.equal(contractBoard(next,now).day,next.contracts.day);
 assert.equal(fulfillContract({...home(),locationIndex:0,highestLocationIndex:0,logistics:{stock:180}},'morning',now),null);
});
test('expansion validates ownership, staff branch/cash milestones then charges exactly once',()=>{
 const base=home(),plan=expansionPlan(1,1);
 assert.match(expansionRequirement({...base,cash:1},1,now),/cash/);
 assert.match(expansionRequirement({...base,totalServed:10},1,now),/Serve/);
 assert.match(expansionRequirement({...base,stations:{espresso:1}},1,now),/Espresso/);
 assert.equal(startExpansion(base,2,now),null);
 const next=startExpansion(base,1,now);assert.equal(next.cash,base.cash-plan.cost);assert.equal(base.expansion.sites.cozy_cafe,undefined);
 assert.equal(startExpansion(next,1,now),null);assert.equal(startExpansion(next,0,now),null);
 assert.equal(finishExpansion(next,now+plan.duration-1),null);
 const done=finishExpansion(next,now+plan.duration);
 assert.deepEqual(done.finished,['cozy_cafe']);assert.equal(expansionStatus(done.state,'cozy_cafe').stage,1);
 assert.equal(finishExpansion(done.state,now+plan.duration*2),null);assert.equal(done.state.cash,next.cash);
 const e=new EconomyManager();assert.equal(e.getMaxQueue(done.state),e.getMaxQueue(base)+1);
});
test('construction survives reload and branch switching; second stage is separate and never auto-charges',()=>{
 const mgr=storage(),e=new EconomyManager(),base=home();let next=startExpansion(base,1,now);
 assert.ok(mgr.save(next));next=mgr.load();assert.equal(expansionStatus(next,'cozy_cafe').job.endAt,now+120000);
 assert.ok(switchCafe(next,e,0));const done=finishExpansion(next,now+120000).state;
 assert.equal(expansionStatus(done,'cozy_cafe').stage,1);assert.equal(expansionStatus(done,'street_cart').stage,0);
 assert.ok(switchCafe(done,e,1));const second=startExpansion(done,1,now+120000);
 assert.equal(second.cash,done.cash-expansionPlan(1,2).cost);
 const final=finishExpansion(second,now+420000).state;assert.equal(expansionStatus(final,'cozy_cafe').stage,2);assert.equal(startExpansion(final,1,now+420000),null);
 assert.equal(final.gems,base.gems);assert.equal(final.stations.espresso,55);
});
test('legacy save stays unchanged; malformed jobs and arbitrary shared expansion data rejected',()=>{
 const mgr=storage(),s=home();delete s.expansion;delete s.contracts;
 const next=mgr.migrate(s);assert.equal(next.cash,s.cash);assert.equal(expansionStatus(next,'cozy_cafe').stage,0);assert.deepEqual(next.contracts.claimed,[]);
 assert.deepEqual(normalizeExpansion({sites:{cozy_cafe:{stage:0,job:{stage:2,startAt:0,endAt:120000}},bogus:{stage:2}}}).sites,{});
 const completed={...home(),expansion:{sites:{cozy_cafe:{stage:2,job:null}}},contracts:{day:5,claimed:['morning']},logistics:{stock:50}};
 const snapshot=makeCitySnapshot(completed);assert.equal(snapshot.cafes[1].expansion,2);
 assert.equal(snapshot.cafes[0].expansion,undefined);assert.equal(snapshot.logistics,undefined);assert.equal(snapshot.contracts,undefined);
 assert.equal(expansionStatus(cityPreviewState(snapshot),'cozy_cafe').stage,2);
 assert.throws(()=>validateCitySnapshot({...snapshot,cafes:[snapshot.cafes[0],{...snapshot.cafes[1],expansion:999}]}));
});
