import {highestOpenedLocation} from './BusinessPortfolio.js';
export const STOCK_CAPACITY=180;
export const SHIPMENT_DURATION_MS=42000;
export const DISPATCH_INTERVAL_MS=180000;
export const ROUTE_POINTS=[[-39.8,-28.45],[-39.8,-25.4],[-39.8,-23.15],[-27.7,-23.15],[-26.35,-22],[-26.35,-10.3],[-28.1,-10.3]];
const sane=(v,fallback=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):fallback;
export function normalizeLogistics(input){
 const stock=sane(input?.stock,0,STOCK_CAPACITY),received=sane(input?.received),lastId=sane(input?.lastReceipt?.id),lastReceipt=lastId?{id:lastId,amount:sane(input.lastReceipt.amount,0,STOCK_CAPACITY),at:sane(input.lastReceipt.at)}:null;
 let nextId=Math.max(1,sane(input?.nextId,1),lastId+1),shipment=null;
 const j=input?.shipment;
 if(j&&Number.isSafeInteger(j.id)&&j.id>lastId&&j.id>0&&Number.isSafeInteger(j.startAt)&&j.startAt>=0&&j.arriveAt-j.startAt===SHIPMENT_DURATION_MS&&Number.isSafeInteger(j.amount)&&j.amount>0&&j.amount<=30&&stock+j.amount<=STOCK_CAPACITY){
   shipment={id:j.id,startAt:j.startAt,arriveAt:j.arriveAt,amount:j.amount};nextId=Math.max(nextId,j.id+1);
 }
 return {version:1,stock,received,nextId,nextDispatchAt:sane(input?.nextDispatchAt),shipment,lastReceipt};
}
export function shipmentRequirement(state,now=Date.now()){
 const l=normalizeLogistics(state.logistics);
 if(!(state.empire?.facilities?.fac_plantation>0))return 'Build Coffee Plantation first';
 if(highestOpenedLocation(state)<1)return 'Open Cozy Cafe first';
 if(l.shipment)return 'Shipment already in transit';
 if(l.stock>=STOCK_CAPACITY)return 'Cozy storage is full';
 if(now<l.nextDispatchAt)return 'Next delivery in '+Math.ceil((l.nextDispatchAt-now)/1000)+'s';
 return '';
}
export function createShipment(state,now=Date.now()){
 if(shipmentRequirement(state,now))return null;
 const l=normalizeLogistics(state.logistics),level=Math.min(12,Math.max(1,Math.floor(Number(state.empire.facilities.fac_plantation)||1)));
 const amount=Math.min(STOCK_CAPACITY-l.stock,6+level*2);
 return {...l,nextId:l.nextId+1,nextDispatchAt:now+DISPATCH_INTERVAL_MS,shipment:{id:l.nextId,startAt:now,arriveAt:now+SHIPMENT_DURATION_MS,amount}};
}
export function receiveShipment(input,now=Date.now()){
 const l=normalizeLogistics(input),shipment=l.shipment;
 if(!shipment||now<shipment.arriveAt)return null;
 // The receipt and removal of the active shipment belong to the same save.
 // Reloads, double callbacks and lost visual frames cannot create a second receipt.
 return {...l,stock:l.stock+shipment.amount,received:Math.min(Number.MAX_SAFE_INTEGER,l.received+shipment.amount),shipment:null,lastReceipt:{id:shipment.id,amount:shipment.amount,at:now}};
}
export function shipmentProgress(shipment,now=Date.now()){
 if(!shipment)return 0;return Math.max(0,Math.min(1,(now-shipment.startAt)/SHIPMENT_DURATION_MS));
}
const segments=ROUTE_POINTS.slice(1).map((p,i)=>Math.hypot(p[0]-ROUTE_POINTS[i][0],p[1]-ROUTE_POINTS[i][1]));
const total=segments.reduce((a,b)=>a+b,0);
export function routePosition(progress){
 let distance=Math.max(0,Math.min(1,progress))*total;
 for(let i=0;i<segments.length;i++){
  if(distance<=segments[i]||i===segments.length-1){
   const a=ROUTE_POINTS[i],b=ROUTE_POINTS[i+1],t=Math.max(0,Math.min(1,distance/segments[i]));
   return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,heading:-Math.atan2(b[1]-a[1],b[0]-a[0])};
  }distance-=segments[i];
 }
}
