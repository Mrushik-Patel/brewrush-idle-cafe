import * as THREE from 'three';
import {kit} from './StreetCartScene.js';
import {streetMaterial} from './StreetMaterials.js';
import {routePosition,shipmentProgress} from './Logistics.js';
function crate(k,g,x,y,z,s=.40){
 const wood=streetMaterial('wood',0xe0c094),trim=k.mat(0xae825a,.73);
 k.box(g,s,s*.78,s,x,y,z,wood);
 for(const dx of [-s*.35,s*.35]){k.box(g,s*.10,s*.82,s+.018,x+dx,y,z,trim);k.box(g,s*.10,.045,s+.018,x+dx,y+s*.41,z,trim);}
}
export function createDeliveryTruck(){
 const k=kit(),root=new THREE.Group();root.name='brew_delivery_truck';
 const teal=k.mat(0x238ba6,.34,.32),white=k.mat(0xedf6f0,.43,.21),glass=k.mat(0x325469,.15,.38),tire=k.mat(0x20272b,.82),steel=k.mat(0x9caab0,.34,.58);
 // Small rigid flatbed cargo truck with cab glazing, rails and loaded crates.
 k.box(root,2.45,.16,.91,-.05,.35,0,steel);
 k.box(root,.84,.78,.87,.73,.82,0,teal);
 k.box(root,.79,.12,.91,.73,1.27,0,white);
 k.box(root,.035,.35,.68,1.165,1.03,0,glass);
 for(const z of [-.447,.447]){k.box(root,.47,.30,.025,.75,1.04,z,glass);k.box(root,.15,.04,.035,.64,.76,z,steel);k.box(root,.12,.065,.08,1.00,1.02,z*1.2,teal);}
 k.box(root,.13,.12,.91,1.23,.40,0,steel);
 for(const z of [-.30,.30]){k.box(root,.04,.13,.16,1.18,.70,z,0xffedbf);k.box(root,.04,.10,.14,-1.28,.40,z,0xd63c3c);}
 k.box(root,1.55,.14,.97,-.64,.53,0,white);
 for(const z of [-.49,.49]){
  k.box(root,1.48,.18,.07,-.64,.68,z,teal);
  for(const x of [-1.31,-.70,-.02])k.box(root,.06,.32,.055,x,.77,z,steel);
 }
 k.box(root,.08,.28,.97,-1.39,.74,0,teal);
 for(let i=0;i<3;i++)for(const z of [-.20,.20])crate(k,root,-1.15+i*.45,.83,z,.38);
 for(const x of [-.94,.85])for(const z of [-.50,.50]){
  k.cyl(root,.24,.24,.16,x,.24,z,tire,20).rotation.x=Math.PI/2;
  k.cyl(root,.15,.15,.17,x,.24,z,steel,16).rotation.x=Math.PI/2;
 }
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return root;
}
export function updateDeliveryTruck(root,shipment,now){
 const p=routePosition(Math.max(0,Math.min(1,(shipmentProgress(shipment,now)-.08)/.82)));const sourceRise=Math.abs(p.x+39.8)<.1?Math.max(0,Math.min(1,(-24.5-p.z)/.55)):0;
 const destRise=Math.abs(p.z+10.3)<.1?Math.max(0,Math.min(1,(-27.55-p.x)/.55)):0;
 root.position.set(p.x,.045+.115*Math.max(sourceRise,destRise),p.z);root.rotation.y=p.heading;return p;
}
export function createStockCrates(stock){
 const root=new THREE.Group(),k=kit();root.name='cozy_stock_crates';
 const count=Math.min(8,Math.max(2,Math.ceil(stock/22)));
 for(let i=0;i<count;i++)crate(k,root,0,Math.floor(i/4)*.35+.21,-(i%4)*.43,.38);
 // A real small stock stack along registry café's exterior side, not a station.
 root.position.set(-28.94,.16,-11.7);return root;
}
