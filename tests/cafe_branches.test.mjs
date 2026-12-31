import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultState} from '../src/SaveManager.js';
import {activateCafeFocus} from '../src/CafeDevelopment.js';
import {EconomyManager} from '../src/EconomyManager.js';
import {UPGRADE_DEFS} from '../src/config.js';
import {BRANCHES,branchRequirement,branchState,startBranch,finishBranch,switchBranch,startFitout,finishFitout,fitoutDuration} from '../src/CafeBranches.js';
import {handleWorldRequest} from '../server/world-api.mjs';
const now=1800000000000,eco=new EconomyManager();
const progressed=()=>activateCafeFocus({...createDefaultState(),locationIndex:3,highestLocationIndex:3,totalServed:13000,cash:2000000,stations:{espresso:35}});
test('branch purchases require real progress, cost once, and finish after saved deadline',()=>{
 const s=progressed();assert.ok(branchRequirement(activateCafeFocus(createDefaultState()),'market'));assert.ok(branchRequirement(s,'garden'));
 const b=startBranch(s,'market',now);assert.equal(b.cash,s.cash-BRANCHES[1].cost);assert.equal(startBranch(b,'market',now),null);assert.equal(finishBranch(b,now+1),null);
 const done=finishBranch(JSON.parse(JSON.stringify(b)),now+BRANCHES[1].duration);assert.equal(done.cash,b.cash);assert.equal(done.cafeBranches.owned.market.locationIndex,1);assert.equal(finishBranch(done,now+BRANCHES[1].duration),null);
 const branch=switchBranch(done,'market',now);assert.equal(branch.stations.espresso,1);assert.equal(branch.cash,done.cash);
 branch.stations.espresso=7;const home=switchBranch(branch,'home',now);assert.equal(home.stations.espresso,35);assert.equal(switchBranch(home,'market',now).stations.espresso,7);
});
test('fitout is charged once, survives reload and switching cafés, and appears only at completion',()=>{
 const s=progressed(),def=UPGRADE_DEFS.find(d=>d.id==='seating'),job=startFitout(s,def,eco,now);assert.ok(job);assert.equal(job.upgrades.seating,0);assert.equal(startFitout(job,def,eco,now),null);
 assert.equal(finishFitout(job,now+100),null);const done=finishFitout(JSON.parse(JSON.stringify(job)),now+fitoutDuration(def.id,0));assert.equal(done.upgrades.seating,1);assert.equal(done.cash,job.cash);assert.equal(finishFitout(done,now+99999999),null);
 const built=finishBranch(startBranch(job,'market',now),now+BRANCHES[1].duration);const market=switchBranch(built,'market',now);assert.equal(market.upgrades.seating,0);assert.equal(switchBranch(market,'home',now+BRANCHES[1].duration).upgrades.seating,1);
});
test('server provides labelled distinct demos with real, validated snapshots, never fake public players',async()=>{
 const req=path=>handleWorldRequest(new Request('https://world.example/api/world'+path),{list:async()=>[]},{now});
 const list=await (await req('/demos')).json();assert.equal(list.demos.length,3);assert.equal(new Set(list.demos.map(d=>d.style)).size,3);
 for(const d of list.demos){const r=await (await req('/demos/'+d.id)).json();assert.equal(r.city.demo,true);assert.equal(r.snapshot.version,2);}
 assert.deepEqual((await (await req('/cities')).json()).cities,[]);
});
