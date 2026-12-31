import * as THREE from 'three';
import {PROPERTIES,FACTORIES} from './empireConfig.js';
import {LOCATIONS,STATIONS} from './config.js';
import {highestOpenedLocation,canManageCafe,getSavedCafePassiveRate} from './BusinessPortfolio.js';
import {buildEmpirePlot} from './EmpireDistrict.js';
import {kit,board,vehicle,batchStreetScenery,buildStreetStation,finishDetailedStation,planter,bench} from './StreetCartScene.js';
import {streetMaterial} from './StreetMaterials.js';
import {expansionStatus} from './BranchExpansion.js';

// Globally fixed registry locations inside the EXISTING street network.
// Gameplay is still rendered around the active management venue at origin;
// the branch registry is a physical city overview of the same business.
const f=[[-43,-31],[-32,-31],[32,-31],[43,-31]],p=[[-43,17],[-32,17],[32,17],[43,17],[38,-7]],c=[[-43,-13],[-32,-13],[-43,-2],[-32,-2],[38,3]];
export const CITY_SITES=[
  ...FACTORIES.map((entry,i)=>({id:entry.id,kind:'factories',entry,index:i,x:f[i][0],z:f[i][1]})),
  ...PROPERTIES.map((entry,i)=>({id:entry.id,kind:'properties',entry,index:i,x:p[i][0],z:p[i][1]})),
  ...LOCATIONS.map((entry,i)=>({id:'cafe_'+entry.id,kind:'cafes',entry,index:i,x:c[i][0],z:c[i][1]}))
];
export const RESERVED_BLOCKS=new Set(['1:1','3:1','1:2','3:2','1:3','3:3']);
export function citySiteState(state,site){
  if(site.kind==='factories'){const level=Math.max(0,state.empire?.facilities?.[site.id]||0);return {owned:level>0,level,active:false,manageable:false};}
  if(site.kind==='properties')return {owned:!!state.empire?.ownedProperties?.includes(site.id),level:0,active:false,manageable:false};
  const owned=site.index<=highestOpenedLocation(state),active=site.index===state.locationIndex;
  const saved=active?state:state.locationProgress?.[site.entry.id];
  const development=expansionStatus(state,site.entry.id);
  return {owned,active,expansionStage:development.stage,expansionJob:development.job,level:saved?.stations?.espresso||1,staff:Object.values(saved?.staff||{}).reduce((a,b)=>a+b,0),stations:{...saved?.stations},seating:saved?.upgrades?.seating||0,manageable:canManageCafe(state,site.index),rate:active?0:getSavedCafePassiveRate(state,site.index)};
}
export function citySiteSignature(status){return [status.owned,status.level,status.active,status.manageable,status.staff||0,status.rate||0,status.seating||0,status.expansionStage||0,status.expansionJob?.stage||0,STATIONS.map(st=>status.stations?.[st.id]||0).join(',')].join(':');}
function expansionModel(k,site,s){
 const g=new THREE.Group();g.name='branch_expansion';
 const stage=s.expansionStage||0,job=s.expansionJob?.stage||0;
 const pale=k.mat(0xf3f6ed,.57),teal=k.mat(0x1f829c,.43,.22),frame=k.mat(0x395b70,.42,.32),glass=k.mat(0x5b9cc0,.19,.46),gold=k.mat(0xf7c34c,.64),deck=streetMaterial('paving',0xe5e9e3);
 if(stage>=1){
  // Paved public terrace, original slender steel pergola, integrated benches
  // and planting. Open lattice keeps the dining tables visible from above.
  k.box(g,7.1,.12,1.64,0,.17,2.52,deck,false);
  for(const x of [-3.43,3.43])for(const z of [1.82,3.22])k.box(g,.095,1.90,.10,x,1.16,z,frame);
  for(const z of [1.82,3.22])k.box(g,7.0,.10,.13,0,2.14,z,teal);
  for(let x=-3.35;x<=3.36;x+=.44)k.box(g,.10,.075,1.52,x,2.22,2.52,teal);
  for(const x of [-3.04,3.04]){k.box(g,.37,.10,1.12,x,.43,2.55,gold);for(const z of [2.15,2.94])k.box(g,.045,.30,.045,x,.25,z,frame);}
  if(stage>=2){
   // Attached service wing: real extended volume, glazed loading hatch,
   // roof ventilator, ribbed siding and gold entry canopy.
   const x=3.77,z=-.55,w=1.45,d=2.55,h=2.42;
   k.box(g,w,.14,d,x,.18,z,deck,false);k.box(g,w,h,d,x,h/2+.25,z,pale);
   k.box(g,w+.16,.15,d+.16,x,h+.29,z,teal);
   k.box(g,.045,1.20,1.75,x+w/2+.01,1.58,z,glass);
   for(const zz of [z-.82,z,z+.82])k.box(g,.071,1.26,.05,x+w/2+.035,1.58,zz,frame);
   k.box(g,w*.78,1.45,.05,x,1.02,z+d/2+.025,glass);
   k.box(g,w+.11,.09,.38,x,1.92,z+d/2+.20,gold);
   k.box(g,.66,.30,.71,x,h+.52,z-.47,frame);
   for(let j=0;j<5;j++)k.box(g,.58,.025,.047,x,h+.69,z-.73+j*.12,pale);
   board(g,k,'SERVICE','ANNEX',1.17,.38,x,2.32,z+d/2+.05,'#176b8a');
  }
 }
 if(job){
  const isTerrace=job===1,x=isTerrace?0:3.77,z=isTerrace?2.52:-.55,w=isTerrace?7.0:1.55,d=isTerrace?1.65:2.65;
  const sand=streetMaterial('paving',0xb5b1a4);k.box(g,w,.075,d,x,.2,z,sand,false);
  for(const dx of [-w/2+.10,w/2-.10])for(const dz of [-d/2+.10,d/2-.10])k.box(g,.095,1.1,.095,x+dx,.79,z+dz,gold);
  for(const dz of [-d/2+.08,d/2-.08])for(const yy of [.52,.99])k.box(g,w-.12,.08,.08,x,yy,z+dz,frame);
  for(const dx of [-w/2+.08,w/2-.08])for(const yy of [.52,.99])k.box(g,.08,.08,d-.1,x+dx,yy,z,frame);
  for(let j=0;j<3;j++)k.box(g,.46,.18,.42,x,.36+j*.19,z,pale);
  board(g,k,'CONSTRUCTION','IN PROGRESS',isTerrace?2.6:1.34,.43,x,1.55,z+d/2,'#9a6b20');
 }
 batchStreetScenery(g,new Set());return g;
}
function branch(k,site,s){
  const g=new THREE.Group();g.name=site.id;g.userData.dynamicCityPlot=true;
  const ground=streetMaterial('paving',0xdce6e7),wall=streetMaterial('plaster',0xf5f7ef),roof=k.mat(0x246b8b,.55,.22),glass=k.mat(0x5894bb,.17,.48),frame=k.mat(0xcbdce2,.45,.40);
  k.box(g,9.5,.12,8.2,0,.035,0,ground,false);
  for(const z of [-4,4])k.box(g,9.5,.09,.10,0,.14,z,0xb6ced6,false);
  for(const x of [-4.7,4.7])k.box(g,.10,.09,8.1,x,.14,0,0xb6ced6,false);
  const body=new THREE.Group();body.name='site_development';g.add(body);
  if(!s.owned){
    k.box(body,8.6,.045,6.1,0,.116,-.40,streetMaterial('lawn'),false);
    for(const z of [-3.15,2.35])for(let x=-3.9;x<4.0;x+=.65)k.box(body,.35,.012,.045,x,.15,z,0x6b8b75,false);
    board(body,k,site.entry.name.toUpperCase(),'FUTURE CAFE',4.3,.57,0,.90,3.1,'#395d68');
  }else{
    const i=site.index,w=[7.45,6.4,7.1,5.6,6.35][i],d=[4.55,3.9,4.3,3.8,4.1][i],h=[2.45,3.15,3.65,7.70,3.30][i];
    // The five site silhouettes reference their unique playable venues:
    // kiosk, modern neighborhood bakery, airport bay, rooftop tower, coastal deck.
    if(i===0){
      k.box(body,w,.18,d,0,.22,-.35,wall);
      k.box(body,w,.81,.64,0,.70,.76,k.mat(0x46a5b2,.48,.14));
      k.box(body,w+.12,.07,.75,0,1.14,.76,wall);
      for(const x of [-w/2+.12,w/2-.12])for(const z of [-2.45,.81])k.box(body,.13,2.22,.14,x,1.35,z,frame);
      k.box(body,w+.34,.17,1.62,0,2.53,-1.98,roof);
      k.box(body,w+.34,.14,.07,0,2.43,-1.12,0xe6b849);
      k.box(body,w,.80,.12,0,.65,-2.50,wall);
      // Reuse the actual saved kitchen assets as a static city preview,
      // not a second order-processing simulation or second income stream.
      const makeCup=()=>{const cup=new THREE.Group();k.cyl(cup,.065,.045,.17,0,0,0,0xeaf4ed,10);return cup;};
      for(const st of STATIONS){
        const lvl=s.stations?.[st.id]||0;
        if(lvl<=0)continue;
        const {group:preview,hitBox}=buildStreetStation(st,makeCup);finishDetailedStation(preview,site.entry.id);
        preview.scale.setScalar(.70);preview.position.set(st.pos.x*.80,.20,st.pos.z*.78+.50);
        preview.userData.readyCup.visible=false;preview.userData.lockPad.visible=false;
        if(preview.userData.tier2)preview.userData.tier2.visible=lvl>=10;
        if(preview.userData.crown)preview.userData.crown.visible=lvl>=25;
        // Static preview must not merge hidden upgrade parts or raycast pads
        // into visible geometry. Actual interactive stations remain separate.
        const removed=[hitBox,preview.userData.readyCup,preview.userData.lockPad];
        if(lvl<10)removed.push(preview.userData.tier2);
        if(lvl<25)removed.push(preview.userData.crown);
        for(const o of removed){if(!o)continue;o.removeFromParent();o.traverse(child=>{if(child.geometry)child.geometry.dispose();});}
        body.add(preview);
      }
    }else if(i===4){
      k.box(body,8.7,.055,6.25,0,.13,-.42,k.mat(0x55aabb,.22,.36),false);
      k.box(body,w,.16,d,0,.25,-.35,wall);
      for(const x of [-w/2+.18,w/2-.18])for(const z of [-d/2+.12,d/2-.16])k.box(body,.17,h-.25,.17,x,h/2+.21,z-.35,frame);
      k.box(body,w+.19,.18,d+.18,0,h+.12,-.35,roof);
      k.box(body,w*.84,.82,.65,0,.81,1.10,k.mat(0x359caa,.4,.2));
      k.box(body,w*.86,.07,.75,0,1.24,1.10,wall);
    }else{
      k.box(body,w,h,d,0,h/2+.14,-.48,wall);
      // Commercial glazing and ground-floor reception rather than a painted box.
      for(const x of [-w*.32,-w*.10,w*.10,w*.32]){
        k.box(body,w*.19,1.92,.065,x,1.34,d/2-.42,glass);
        k.box(body,.055,2.0,.11,x-w*.095,1.34,d/2-.39,frame);
      }
      if(i===2){k.box(body,w+.35,.19,1.12,0,2.68,d/2+.06,roof);for(const x of [-w*.40,w*.40])k.box(body,.13,2.56,.13,x,1.4,d/2+.45,frame);}
      if(i===3){
        for(let f=1;f<=2;f++){const yy=2.8+f*2.13;for(const x of [-1.80,-.60,.60,1.80])k.box(body,1.0,1.56,.055,x,yy,d/2-.42,glass);k.box(body,w+.12,.13,d+.12,0,yy-.86,-.48,frame);}
        k.box(body,w+.30,.19,d+.30,0,h+.12,-.48,roof);k.box(body,w-.35,.075,d-.35,0,h+.28,-.48,streetMaterial('paving'));
        for(const x of [-w*.44,w*.44])k.box(body,.10,.74,d-.18,x,h+.61,-.48,frame);
        for(const x of [-1.3,1.3]){k.cyl(body,.33,.33,.06,x,h+.78,-.30,wall,18);k.cyl(body,.055,.07,.49,x,h+.52,-.30,frame,12);}
      }
      if(i!==3){k.box(body,w+.28,.20,d+.28,0,h+.23,-.48,roof);for(let x=-w*.28;x<w*.20;x+=1.0)k.box(body,.72,.045,.95,x,h+.38,-.88,k.mat(0x285a8b,.18,.56));}
      // Actual building grows equipment/roof modules with saved espresso levels.
      if(s.level>=25){k.box(body,1.15,.50,.95,w*.27,h+.52,-.85,frame);for(let j=0;j<4;j++)k.box(body,.96,.018,.035,w*.27,h+.79,-1.19+j*.19,roof,false);}
    }
    // Visible staff-count-dependent dining furniture and the venue's signage.
    for(const x of [-2.55,0,2.55]){
      k.cyl(body,.36,.36,.065,x,.82,2.26,wall,20);k.cyl(body,.05,.07,.56,x,.49,2.26,frame,12);
      if(s.seating>0){for(const sign of [-1,1]){k.box(body,.31,.06,.31,x+sign*.52,.48,2.26,streetMaterial('wood',0xe6d5b7));for(const q of [-1,1])k.box(body,.035,.35,.035,x+sign*.52+q*.12,.29,2.26,frame,false);k.box(body,.31,.28,.055,x+sign*.52,.68,2.11,frame);}}
    }
    for(const x of [-3.8,3.8])planter(body,k,x,1.6,.82,.48);
    const label=s.active?'ACTIVE CAFE':s.manageable?'OWNED · OPERATING':'OWNED · ARCHIVED';
    board(body,k,site.entry.name.toUpperCase(),label,4.8,.63,0,1.10,3.12,'#176b8a');
    if(s.staff>0){const service=vehicle(k,0x3197ac);service.scale.setScalar(.85);service.position.set(3.3,.12,-2.91);body.add(service);}
  }
  batchStreetScenery(body,new Set());
  const expansion=s.owned&&(s.expansionStage||s.expansionJob)?expansionModel(k,site,s):null;if(expansion)g.add(expansion);
  batchStreetScenery(g,new Set([body,...(expansion?[expansion]:[])]));
  return g;
}
export function makeCitySite(site,s){
  const g=site.kind==='cafes'?branch(kit(),site,s):buildEmpirePlot(site.kind,site.id,s);
  g.position.set(site.x,.075,site.z);g.userData.citySite=site;g.userData.siteStatus=s;g.userData.signature=citySiteSignature(s);
  g.userData.dynamicCityPlot=true;g.scale.setScalar(.88);
  return g;
}
