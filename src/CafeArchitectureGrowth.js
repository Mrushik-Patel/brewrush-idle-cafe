import * as THREE from 'three';
import {kit,board,patioSet,batchStreetScenery} from './StreetCartScene.js';
import {streetMaterial} from './StreetMaterials.js';

// These wings belong to the actual managed café at the center of the city.
// No second property or business. Clear the existing queue and service spine.
export function addCafeGrowth(root,tier){
 if(tier<2)return null;
 const k=kit(),g=new THREE.Group();g.name='cafe_growth_tier_'+tier;root.add(g);
 const white=streetMaterial('marble',0xfafbf6),teal=k.mat(0x2386a2,.43,.28),frame=k.mat(0x34566b,.44,.36),glass=k.mat(0x80b3ce,.16,.45),gold=k.mat(0xe9bf50,.55,.2);
 // The right terrace adds real seats (patioSet retains usable seat anchors).
 const terrace=new THREE.Group();terrace.name='terrace_dining_wing';g.add(terrace);
 k.box(terrace,3.18,.035,4.8,9.13,.02,-2.0,white,false);
 for(const x of [7.62,10.64])for(const z of [-4.28,.18])k.box(terrace,.115,2.60,.115,x,1.33,z,frame);
 for(const x of [7.62,10.64])k.box(terrace,.13,.15,4.62,x,2.68,-2.05,teal);
 for(let z=-4.24;z<=.3;z+=.39)k.box(terrace,3.14,.11,.12,9.13,2.76,z,teal);
 k.box(terrace,3.2,.18,.13,9.13,2.68,.24,gold);
 board(terrace,k,'TERRACE','OUTDOOR DINING',2.6,.44,9.13,2.55,.33,'#166b88');
 const table=patioSet(k,9.12,-3.45,1);table.name='terrace_extra_dining';g.add(table);
 if(tier>=3){
  // Left extension reserved for preparation, away from customers and the six live stations.
  const wing=new THREE.Group();wing.name='bakery_studio_wing';wing.position.set(-10.40,0,-.25);wing.userData.walkObstacle={w:2.70,d:2.15};g.add(wing);
  k.box(wing,2.82,.17,2.30,0,.10,0,white,false);
  k.box(wing,2.75,2.6,.16,0,1.47,-1.04,white);
  k.box(wing,.16,2.6,2.15,-1.30,1.47,0,white);
  for(const x of [-1.25,1.25])k.box(wing,.10,2.50,.12,x,1.46,1.03,frame);
  k.box(wing,2.88,.18,2.32,0,2.81,0,teal);
  k.box(wing,2.90,.12,.12,0,2.70,1.07,gold);
  k.box(wing,2.48,.75,.53,0,.57,.65,teal);k.box(wing,2.58,.08,.65,0,.99,.65,white);
  for(let i=0;i<3;i++){k.box(wing,.65,.45,.45,-.78+i*.78,1.28,-.6,frame);k.box(wing,.51,.24,.03,-.78+i*.78,1.30,-.36,glass);}
  k.box(wing,2.05,.31,.035,0,1.20,.96,glass);
  for(let i=0;i<5;i++)k.cyl(wing,.12,.10,.08,-.86+i*.43,1.09,.59,0xbe8b48,14);
  board(wing,k,'ARTISAN BAKERY','FRESH DAILY',2.35,.48,0,2.49,1.11,'#176b8a');
  // A covered passage physically links this side wing to the original café.
  k.box(g,1.70,.16,1.55,-8.26,2.80,-.25,teal);k.box(g,1.72,.10,.12,-8.26,2.73,.53,gold);
 }
 if(tier>=4){
  // A stepped upper-level lounge sits above the existing rear utility strip;
  // it doesn't obscure the interactive ground-floor service counters.
  const lounge=new THREE.Group();lounge.name='flagship_upper_lounge';g.add(lounge);
  k.box(lounge,9.1,.22,2.55,0,3.95,-4.58,white);
  k.box(lounge,9.0,2.30,.15,0,5.22,-5.78,white);
  for(const x of [-4.4,4.4])k.box(lounge,.15,2.3,2.50,x,5.22,-4.58,white);
  for(let i=0;i<6;i++){const x=-3.7+i*1.48;k.box(lounge,1.33,1.7,.075,x,5.15,-3.30,glass);k.box(lounge,.08,1.82,.12,x-.70,5.15,-3.24,frame);}
  k.box(lounge,9.25,.19,2.76,0,6.48,-4.58,teal);
  k.box(lounge,9.30,.14,.13,0,6.35,-3.22,gold);
  board(lounge,k,'BREWRUSH FLAGSHIP','SPECIALTY COFFEE LOUNGE',5.4,.70,0,6.04,-3.18,'#176b8a');
 }
 // Keep object groups/seat anchors available for the existing dining allocator.
 return g;
}
export function createCafeWorks(target){
 const k=kit(),g=new THREE.Group();g.name='active_cafe_construction';g.userData.target=target;
 // Staging material is beside/rearward of the business, never on the order lane.
 const x=target===1?-5.6:target===2?9.05:target===3?-10.4:0;
 const z=target===1?1.55:target===2?-3.50:target===3?-.25:-5.42;
 const y=target===4?3.85:.11,w=target===4?6.7:target===1?1.6:2.35,d=target===4?1.15:1.50;
 g.position.set(x,y,z);
 if(target!==4)g.userData.walkObstacle={w,d};
 const yellow=k.mat(0xf2bb3c,.65),dark=k.mat(0x455a65,.5),stone=streetMaterial('plaster',0xc6cac2);
 k.box(g,w,.075,d,0,.04,0,stone,false);
 for(const xx of [-w/2+.06,w/2-.06])for(const zz of [-d/2+.06,d/2-.06])k.box(g,.09,1.22,.09,xx,.63,zz,yellow);
 for(const zz of [-d/2+.06,d/2-.06])for(const yy of [.35,.92])k.box(g,w,.065,.065,0,yy,zz,dark);
 for(let i=0;i<3;i++)k.box(g,.52,.17,.45,0,.18+i*.18,0,stone);
 board(g,k,'CONSTRUCTION','CAFE DEVELOPMENT',Math.min(2.6,w),.40,0,1.38,d/2+.04,'#97661d');
 batchStreetScenery(g,new Set());return g;
}
