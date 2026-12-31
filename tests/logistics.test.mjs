import test from 'node:test';
import assert from 'node:assert/strict';
import {createShipment,receiveShipment,normalizeLogistics,shipmentRequirement,shipmentProgress,routePosition,ROUTE_POINTS,SHIPMENT_DURATION_MS,DISPATCH_INTERVAL_MS,STOCK_CAPACITY} from '../src/Logistics.js';
import {createDefaultState,SaveManager} from '../src/SaveManager.js';
const now=1800000000000;
const home=()=>({...createDefaultState(),locationIndex:1,highestLocationIndex:1,cash:12345,gems:75,empire:{facilities:{fac_plantation:2},ownedProperties:[]}});
test('factory and Cozy branch required; dispatch reserves only stock capacity',()=>{
 const state=home();assert.ok(createShipment(state,now));assert.equal(createShipment({...state,locationIndex:0,highestLocationIndex:0},now),null);
 assert.equal(createShipment({...state,empire:{facilities:{}}},now),null);
 const l=createShipment({...state,logistics:{stock:STOCK_CAPACITY-2}},now);
 assert.equal(l.shipment.amount,2);assert.equal(l.stock,STOCK_CAPACITY-2);
 assert.equal(createShipment({...state,logistics:l},now),null);
 assert.equal(state.cash,12345);assert.equal(state.gems,75);
});
test('receipt atomically clears job and credits green coffee stock exactly once',()=>{
 const state=home(),l=createShipment(state,now);assert.equal(l.shipment.amount,10);
 assert.equal(receiveShipment(l,now+SHIPMENT_DURATION_MS-1),null);
 const r=receiveShipment(l,now+SHIPMENT_DURATION_MS);assert.equal(r.stock,10);assert.equal(r.received,10);
 assert.equal(r.shipment,null);assert.equal(receiveShipment(r,now+SHIPMENT_DURATION_MS*2),null);
 assert.equal(normalizeLogistics({...r,shipment:l.shipment}).shipment,null);
 assert.match(shipmentRequirement({...state,logistics:r},now+SHIPMENT_DURATION_MS),/Next delivery/);
 const next=createShipment({...state,logistics:r},now+DISPATCH_INTERVAL_MS);assert.equal(next.shipment.id,2);
});
test('existing save migrates and active/received shipment survives reload without double stock',()=>{
 const values=new Map();globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const manager=new SaveManager(),state=home();delete state.logistics;
 assert.equal(manager.migrate(state).logistics.stock,0);
 state.logistics=createShipment(state,now);assert.ok(manager.save(state));
 let saved=manager.load();assert.equal(saved.logistics.shipment.id,1);
 saved={...saved,logistics:receiveShipment(saved.logistics,now+SHIPMENT_DURATION_MS)};assert.ok(manager.save(saved));
 const reload=manager.load();assert.equal(reload.logistics.stock,10);assert.equal(reload.cash,12345);assert.equal(reload.gems,75);
 assert.equal(receiveShipment(reload.logistics,now+999999),null);
});
test('road interpolation and rollback keep visible trip bounded',()=>{
 const start=routePosition(0),end=routePosition(1);assert.deepEqual([start.x,start.z],ROUTE_POINTS[0]);assert.deepEqual([end.x,end.z],ROUTE_POINTS.at(-1));
 for(let i=0;i<=100;i++){const p=routePosition(i/100);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.heading));assert.ok(p.x>=-40&&p.x<=-26&&p.z>=-29&&p.z<=-10);}
 const job=createShipment(home(),now).shipment;assert.equal(shipmentProgress(job,now-10000),0);assert.equal(shipmentProgress(job,now+SHIPMENT_DURATION_MS*2),1);
});
