import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {worldStore} from '../server/world-store.mjs';
import {handleWorldRequest,pruneWorld} from '../server/world-api.mjs';
import {makeCitySnapshot,validateCitySnapshot,cityPreviewState} from '../src/WorldSnapshot.js';
import {WorldClient} from '../src/WorldClient.js';
import {createDefaultState} from '../src/SaveManager.js';
const now=1800000000000;
function state(location=0){const s=createDefaultState();s.locationIndex=location;s.highestLocationIndex=location;s.stations.espresso=55;s.staff.barista=2;s.upgrades.seating=3;s.cash=123456;s.gems=999;s.settings={music:false};s.privateEmail='private@example.invalid';s.empire={facilities:{fac_plantation:location?2:0},ownedProperties:location?['prop_street']:[]};return s;}
function setup(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../server/migrations/0001_world.sql',import.meta.url),'utf8'));
 const store=worldStore({first:(sql,...a)=>db.prepare(sql).get(...a),all:(sql,...a)=>db.prepare(sql).all(...a),run:(sql,...a)=>db.prepare(sql).run(...a)});
 const call=(path,method='GET',key,body,options={})=>handleWorldRequest(new Request('https://world.example/api/world'+path,{method,headers:{...(key?{Authorization:'Bearer '+key}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...(options.origin?{Origin:options.origin}:{})},...(body!==undefined?{body:typeof body==='string'?body:JSON.stringify(body)}:{})}),store,{now:options.now??now,origins:options.origins||[]});
 return {db,store,call};
}
const keyA='a'.repeat(64),keyB='b'.repeat(64);
test('published snapshots exclude private and economic state, keep existing branch visuals',()=>{
 const home=state(1),before=JSON.stringify(home),shot=makeCitySnapshot(home);
 assert.deepEqual(Object.keys(shot).sort(),['cafes','factories','properties','version']);
 assert.equal(shot.cafes[1].stations.espresso,55);assert.equal(shot.factories.fac_plantation,2);
 assert.equal(JSON.stringify(home),before);
 for(const secret of ['123456','999','private@example','"cash"','"gems"','"settings"'])assert.ok(!JSON.stringify(shot).includes(secret));
 const view=cityPreviewState(shot);view.stations.espresso=1;assert.equal(home.stations.espresso,55);
});
test('reject unknown content, malformed levels, non-contiguous cafes and oversized legacy fields',()=>{
 const snap=makeCitySnapshot(state(1));
 assert.throws(()=>validateCitySnapshot({...snap,name:'Someone'}));
 assert.throws(()=>validateCitySnapshot({...snap,cafes:[snap.cafes[1]]}));
 assert.throws(()=>validateCitySnapshot({...snap,factories:{...snap.factories,fac_plantation:9999999}}));
 assert.throws(()=>validateCitySnapshot({...snap,cafes:[{...snap.cafes[0],stations:{...snap.cafes[0].stations,espresso:-1}}]}));
 assert.deepEqual(validateCitySnapshot(makeCitySnapshot(state(4))).cafes.length,5);
});
test('two independent player keys publish, discover, visit and only update their own snapshot',async()=>{
 const {db,call}=setup();
 assert.deepEqual((await (await call('/cities')).json()).cities,[]);
 const a=await (await call('/me','PUT',keyA,makeCitySnapshot(state(1)))).json();
 const b=await (await call('/me','PUT',keyB,makeCitySnapshot(state()))).json();
 assert.notEqual(a.city.id,b.city.id);
 const list=await (await call('/cities')).json();assert.equal(list.cities.length,2);
 assert.equal(list.cities.find(c=>c.id===a.city.id).cafes,2);
 const vis=await (await call('/cities/'+a.city.id)).json();assert.equal(vis.snapshot.factories.fac_plantation,2);
 assert.equal((await call('/cities/'+a.city.id,'PUT',keyB,makeCitySnapshot(state()))).status,404);
 assert.equal((await call('/me','PUT',keyA,makeCitySnapshot(state()))).status,429);
 const update=await (await call('/me','PUT',keyA,makeCitySnapshot(state()),{now:now+4000})).json();
 assert.equal(update.city.id,a.city.id);assert.equal(update.city.cafes,1);
 const aRow=db.prepare('SELECT token_hash FROM world_cities WHERE id=?').get(a.city.id);assert.notEqual(aRow.token_hash,keyA);assert.equal(aRow.token_hash.length,64);
 assert.equal((await call('/me','DELETE',keyB)).status,200);
 assert.equal((await call('/cities/'+b.city.id)).status,404);
 assert.equal((await call('/cities/'+a.city.id)).status,200);
 assert.equal((await call('/me','DELETE',undefined)).status,401);
 assert.equal((await call('/me','DELETE',keyA)).status,200);
 assert.equal(db.prepare('SELECT count(*) as n FROM world_cities').get().n,0);
});
test('request size, origin, expiration and pagination protected',async()=>{
 const {call,store}=setup(),snap=makeCitySnapshot(state());
 assert.equal((await call('/me','PUT',keyA,'x'.repeat(8193))).status,413);
 assert.equal((await call('/me','PUT',keyA,snap,{origin:'https://evil.example'})).status,403);
 const allowed=await call('/cities','GET',undefined,undefined,{origin:'https://game.example',origins:['https://game.example']});
 assert.equal(allowed.headers.get('access-control-allow-origin'),'https://game.example');
 for(let i=1;i<=23;i++)assert.equal((await call('/me','PUT',i.toString(16).padStart(64,'0'),snap)).status,200);
 const page=await (await call('/cities')).json();assert.equal(page.cities.length,20);assert.ok(page.nextCursor);
 const second=await (await call('/cities?cursor='+encodeURIComponent(page.nextCursor))).json();assert.equal(second.cities.length,3);assert.ok(second.cities.every(c=>!page.cities.some(p=>p.id===c.id)));
 const after=now+91*86400000;assert.equal((await (await call('/cities','GET',undefined,undefined,{now:after})).json()).cities.length,0);
 await pruneWorld(store,after);assert.equal((await (await call('/cities')).json()).cities.length,0);
});
test('client never shares automatically and can revoke its own generated key',async()=>{
 const {store}=setup(),map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 let writes=0;
 const client=new WorldClient({base:'https://world.example',storage,fetcher:(u,init)=>{if(init.method==='PUT')writes++;return handleWorldRequest(new Request(u,init),store,{now});}});
 assert.deepEqual((await client.list()).cities,[]);assert.equal(await client.mine(),null);assert.equal(map.size,0);assert.equal(writes,0);
 const mine=await client.publish(state(1));assert.equal(map.size,1);assert.equal(writes,1);
 assert.equal((await client.visit(mine.id)).snapshot.cafes.length,2);await client.remove();assert.equal(map.size,0);assert.equal((await client.list()).cities.length,0);
});

test('D1 worker adapter refuses requests without abuse guard and uses bound SQL',async()=>{
 const {default:worker}=await import('../server/worker.mjs');
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../server/migrations/0001_world.sql',import.meta.url),'utf8'));
 const DB={prepare:sql=>({bind:(...a)=>({first:()=>db.prepare(sql).get(...a),all:()=>({results:db.prepare(sql).all(...a)}),run:()=>db.prepare(sql).run(...a)})})};
 const req=()=>new Request('https://world.example/api/world/me',{method:'PUT',headers:{Authorization:'Bearer '+keyA,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(makeCitySnapshot(state()))});
 assert.equal((await worker.fetch(req(),{DB})).status,429);
 let weight=0;const WORLD_LIMITER={limit:async({delta})=>{weight=delta;return {success:true}}};
 const prod=await worker.fetch(req(),{DB,WORLD_LIMITER});assert.equal(prod.status,200);assert.equal(weight,5);
 assert.equal(db.prepare('SELECT count(*) AS n FROM world_cities').get().n,1);
});
test('SQLite snapshots survive closing and reopening the actual database',async()=>{
 const {mkdtempSync,rmSync}=await import('node:fs'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const dir=mkdtempSync(join(tmpdir(),'brew-world-'));let db;
 try{
  const connect=()=>{db=new DatabaseSync(join(dir,'world.sqlite'));db.exec(readFileSync(new URL('../server/migrations/0001_world.sql',import.meta.url),'utf8'));return worldStore({first:(sql,...a)=>db.prepare(sql).get(...a),all:(sql,...a)=>db.prepare(sql).all(...a),run:(sql,...a)=>db.prepare(sql).run(...a)});};
  let store=connect();
  const published=await handleWorldRequest(new Request('https://world.example/api/world/me',{method:'PUT',headers:{Authorization:'Bearer '+keyA,'Content-Type':'application/json'},body:JSON.stringify(makeCitySnapshot(state(1)))}),store,{now});
  const id=(await published.json()).city.id;db.close();db=null;store=connect();
  const visit=await handleWorldRequest(new Request('https://world.example/api/world/cities/'+id),store,{now});
  assert.equal(visit.status,200);assert.equal((await visit.json()).snapshot.cafes.length,2);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
