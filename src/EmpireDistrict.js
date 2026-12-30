import * as THREE from 'three';
import { kit, board, building, tree, planter, bench, vehicle, batchStreetScenery } from './StreetCartScene.js';
import { streetMaterial,leafCardMaterial } from './StreetMaterials.js';
import { PROPERTIES, FACTORIES } from './empireConfig.js';

const W=0xe4eff1,STEEL=0x9eaeaa,DARK=0x246481;
function nameplate(k,g,name,detail,w=4.9){
  board(g,k,name,detail,w,.62,0,1.10,3.73,'#365b4b');
}
function plot(k,root,x,z,w=10,d=7.8){
  const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
  k.box(g,w,.12,d,0,.025,0,streetMaterial('paving'),false);
  for(const side of [-1,1]){
    k.box(g,w,.08,.11,0,.12,side*d/2,0xc1c5b8,false);
    k.box(g,.11,.08,d,side*w/2,.12,0,0xc1c5b8,false);
  }
  return g;
}
function locked(k,g,name){
  const mark=0x9a927b;
  for(const side of [-1,1])for(let x=-3.85;x<4;x+=.70)k.box(g,.40,.015,.065,x,.11,side*2.6,mark,false);
  for(const side of [-1,1])for(let z=-2.4;z<2.5;z+=.70)k.box(g,.065,.015,.40,side*3.85,.11,z,mark,false);
  nameplate(k,g,name,'AVAILABLE LOT');
}
function warehouse(k,g,w,d,h,title,sub,trim=DARK){
  k.box(g,w,h,d,0,h/2+.12,-.55,streetMaterial('plaster',0xd5e3e5));
  k.box(g,w+.35,.23,d+.35,0,h+.23,-.55,trim);
  k.box(g,w-.30,.085,d-.30,0,h+.39,-.55,streetMaterial('paving',0xb0c8d0));
  for(let x=-w/2+.30;x<w/2;x+=.54)k.box(g,.06,.045,d-.35,x,h+.46,-.55,0x6b8278,false);
  for(const x of [-w*.28,w*.28]){k.box(g,.76,.28,.72,x,h+.59,-.85,k.mat(0x8b9692,.4,.35));for(let i=0;i<4;i++)k.box(g,.68,.025,.055,x,h+.75,-1.10+i*.15,0x64746c,false);}
  for(let z=-.55-d/2+.28;z<-.55+d/2;z+=.84){
    k.box(g,.11,h*.62,.13,w/2+.045,h*.39,z,0x5b6e63,false);
    k.box(g,.05,.44,.54,w/2+.065,h*.72,z,k.mat(0x839d9f,.24,.45),false);
  }
  const z=-.55+d/2+.08;
  for(const x of [-w*.25,w*.25]){
    k.box(g,w*.35,h*.58,.10,x,h*.29+.14,z,k.mat(0x566d6b,.35,.45));
    for(let y=.34;y<h*.59;y+=.22)k.box(g,w*.34,.038,.12,x,y,z+.07,STEEL,false);
  }
  if(title)board(g,k,title,sub,Math.min(w*.88,5.8),.55,0,h*.77+.12,z+.14,'#384f47');
  for(const x of [-w/2+.13,w/2-.13])k.cyl(g,.05,.05,h,x,h/2+.12,z+.10,0x657269,10);
}
const COLORS={roof:0x9eaaa3,soil:0x8c7460,crop:0x48734c};
function plantation(k,g,level){
  const growth=Math.min(4,Math.max(0,level-1)),rows=3+growth;
  const soil=streetMaterial('grass',0x6a4e33),leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(.23,.30),leafCardMaterial(),rows*8*14),dummy=new THREE.Object3D();
  let seed=481;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  let ix=0;
  // Irrigated planting beds and planted coffee foliage. Empty prepared beds
  // make planned growth visible; each initial level adds a real row.
  for(let r=0;r<7;r++){
    const z=-2.55+r*.72;
    k.box(g,5.2,.085,.49,-1.10,.15,z,soil,false);
    k.cyl(g,.022,.022,5.05,-1.1,.205,z+.21,0x446268,8).rotation.z=Math.PI/2;
    if(r>=rows)continue;
    for(let i=0;i<8;i++){
      const x=-3.35+i*.62;k.cyl(g,.027,.039,.37,x,.32,z,0x655840,7);
      for(let l=0;l<14;l++){
        const a=l*2.399+rnd()*.40,t=rnd()*.6+.4;
        dummy.position.set(x+Math.cos(a)*.19*t,.47+rnd()*.22,z+Math.sin(a)*.19*t);
        dummy.rotation.set(rnd()*Math.PI, a, rnd()*Math.PI);
        dummy.scale.setScalar(.55+rnd()*.5);dummy.updateMatrix();
        leaves.setMatrixAt(ix,dummy.matrix);leaves.setColorAt(ix++,new THREE.Color().setHSL(.23+rnd()*.055,.34,.57+rnd()*.24));
      }
      if(i%2===0)for(const m of [-1,1])k.sphere(g,.032,x+m*.10,.57,z+.10,0xb7453a);
    }
  }
  leaves.castShadow=true;leaves.receiveShadow=true;g.add(leaves);
  // Paved packing bay, utility shed, irrigation reservoir, and actual loading space.
  k.box(g,3.85,.10,6.4,3.05,.15,-.35,streetMaterial('paving',0xc9d7d8),false);
  building(g,k,{x:2.78,z:-1.45,w:2.6,d:2.7,h:2.4,color:0xe5ece0,trim:0x327e91,name:'FARM STORE',sub:'GREEN BEANS',roof:'gable',awning:0x438c9c});
  const tank=k.mat(0xa5c2c8,.30,.58);
  k.cyl(g,.37,.37,1.30,4.30,.85,-2.55,tank,20);k.cyl(g,.40,.37,.12,4.30,1.55,-2.55,tank,20);
  k.cyl(g,.026,.026,1.20,3.72,.27,-2.55,0x516e71,10).rotation.z=Math.PI/2;
  for(const x of [1.83,3.96])for(const z of [.25,1.57])k.box(g,.11,1.88,.11,x,1.16,z,0x3e6975);
  k.box(g,2.36,.10,1.49,2.90,2.13,.92,k.mat(0x388ca3,.52,.24));
  for(let i=0;i<Math.min(6,level);i++){
    const x=1.86+(i%3)*.65,z=.58+Math.floor(i/3)*.55;
    k.box(g,.52,.38,.47,x,.40,z,streetMaterial('wood',0xd5c1a3));k.box(g,.53,.045,.48,x,.61,z,0xb69973);
  }
  k.box(g,8.6,.05,1.10,0,.12,2.83,streetMaterial('asphalt'),false);
  const truck=vehicle(k,0x43889b);truck.scale.set(.95,.78,.82);truck.position.set(2.75,.19,2.68);g.add(truck);
  for(let i=0;i<Math.min(6,Math.max(0,level-5));i++){
    const xx=2.15+(i%3)*.48,zz=1.80+Math.floor(i/3)*.49;k.box(g,.38,.48,.38,xx,.45,zz,streetMaterial('wood',0xcaa67f));
  }
}
function factory(k,g,index,level){
  if(index===0){plantation(k,g,level);nameplate(k,g,'COFFEE PLANTATION','LEVEL '+level);return;}
  const growth=Math.min(4,Math.max(0,level-1));
  const w=4.5+growth*.53,h=2.8+growth*.27,d=3.7;
  warehouse(k,g,w,d,h,['','BEAN PROCESSING','ROASTING WORKS','PACKAGING PLANT'][index],'LEVEL '+level,[0,DARK,0x945d4a,0x526b77][index]);
  // Manufacturing machinery evolves from one unit into a visible bank of
  // storage vessels, exhausts and freight modules.
  for(let i=0;i<=growth;i++){
    const x=-3.85+i*.68;
    if(index===1){k.cyl(g,.34,.34,1.67,x,.97,2.0,k.mat(0xbfc8bf,.28,.55),16);k.cyl(g,.37,.34,.12,x,1.90,2.0,STEEL,16);k.box(g,.7,.06,.13,x,1.66,2.0,0xa89d70);}
    if(index===2){const ax=-w*.35+i*.68;k.cyl(g,.16,.21,1.5+growth*.22,ax,h+1.12+growth*.11,-1.4,0x7f8980,12);k.cyl(g,.23,.23,.105,ax,h+1.91+growth*.22,-1.4,0x394b44,12);}
    if(index===3){k.box(g,.66,.70,.60,x,.48,2.30,streetMaterial('wood'));k.box(g,.67,.08,.61,x,.87,2.3,0xc7ad82);}
  }
  if(index===1){
    // Covered washing line, sloped conveyors and water tank.
    for(const x of [-3.8,-1.7])k.box(g,.11,2.35,.11,x,1.28,.65,DARK);
    k.box(g,2.35,.13,1.45,-2.75,2.47,1.1,streetMaterial('roof'));
    const belt=k.box(g,1.8,.20,.57,-2.62,.82,2.0,0x566a61);belt.rotation.z=.17;
  }
  if(index===2){for(const x of [-3.5,-2.75]){k.cyl(g,.24,.24,.92,x,.57,2.15,0x8b5b3e,12);k.cyl(g,.25,.25,.06,x,1.06,2.15,STEEL,12);}}
  if(index===3){k.box(g,4.6,.12,.96,0,.23,1.92,0xaaa69b);k.box(g,2.0,.12,1.18,0,.17,2.64,0xc0c0b1);for(let i=0;i<5;i++)k.box(g,.53,.55,.48,-1.8+i*.68,.47,2.45,streetMaterial('wood',0xd2b88d));}
  k.box(g,9.0,.055,1.21,0,.126,2.75,streetMaterial('asphalt'),false);
  for(const x of [-4.08,4.08])k.box(g,.085,.014,1.12,x,.163,2.75,0xf1dd96,false);
  for(let i=0;i<Math.min(6,Math.max(0,level-5));i++)k.box(g,.28,.26,.40,-w*.36+i*.44,h+.61,-.92,k.mat(0x8b9aa2,.36,.55),false);
  const lorry=vehicle(k,index===2?0x9e5041:0x607b83);lorry.scale.setScalar(1.08);lorry.position.set(2.65,.12,2.16);g.add(lorry);
  nameplate(k,g,['','PROCESSING MILL','ROASTERY','PACKAGING'][index],'LEVEL '+level);
}
function property(k,g,index,name){
  if(index===0){
    building(g,k,{x:0,z:-.62,w:4.6,d:3.2,h:3.1,color:0xe1d9c6,trim:0x4c7264,name:'BREWRUSH',sub:'STREET CORNER',roof:'gable',awning:0x769386,windows:1});
    for(const x of [-3.2,3.2]){planter(g,k,x,.65,1.05,.55);tree(g,k,x,-1.8,.75);}
  }else if(index===1){
    k.box(g,7.8,3.55,4.3,0,1.9,-.65,streetMaterial('brick',0xd6c6af));
    k.box(g,8.12,.19,4.54,0,3.76,-.65,streetMaterial('paving',0xdad9d0));
    for(let x=-3.48;x<3.5;x+=1.16){k.box(g,1.05,2.02,.09,x,1.40,1.57,k.mat(0x8da7a6,.18,.44));k.box(g,.069,2.08,.16,x-.55,1.40,1.60,W);}
    k.box(g,8.12,.19,1.15,0,2.61,1.95,DARK);board(g,k,'BREWRUSH MALL','SHOPPING OUTLET',5.7,.56,0,3.12,1.62,'#496c5e');
    for(const x of [-3.6,3.6]){k.box(g,.14,2.48,.14,x,1.35,2.22,DARK);planter(g,k,x,2.55,1.06,.50);}
    bench(g,k,-1.65,2.85);bench(g,k,1.65,2.85);
  }else if(index===2){
    k.box(g,7.8,2.85,4.3,0,1.55,-.65,k.mat(0x718c9b,.26,.32));
    for(let x=-3.65;x<=3.65;x+=.91)k.box(g,.055,2.45,.12,x,1.48,1.55,0xc4cfca);
    k.box(g,8.1,.18,4.6,0,3.11,-.65,STEEL);board(g,k,'TERMINAL BAY','AIRPORT COFFEE',5.3,.64,0,2.50,1.67,'#435d76');
    const shuttle=vehicle(k,0x6a899c);shuttle.scale.setScalar(1.15);shuttle.position.set(1.3,.12,2.63);g.add(shuttle);
  }else if(index===3){
    building(g,k,{x:0,z:-.75,w:5.8,d:4.0,h:4.65,color:0xc4c8ba,trim:0x617b75,name:'BREWRUSH',sub:'DOWNTOWN',windows:2,roof:'flat'});
    const tower=k.box(g,5.3,3.3,3.8,0,6.68,-.75,k.mat(0x718e95,.20,.54));
    for(let y=5.2;y<8.4;y+=.66)k.box(g,5.36,.045,.05,0,y,1.19,0xc6d1ca,false);
    k.box(g,5.5,.16,4,0,8.37,-.75,STEEL);
  }else{
    k.box(g,9.6,.03,4.4,0,.13,-1.65,k.mat(0x579ca2,.22,.37),false);
    k.box(g,6.3,.20,4.7,0,.18,.24,streetMaterial('wood',0xe0c49b));
    for(const x of [-2.6,2.6])for(const z of [-1.45,1.1])k.box(g,.18,2.25,.18,x,1.44,z,streetMaterial('wood'));
    k.box(g,5.65,.19,3.0,0,2.64,-.18,streetMaterial('roof',0xd4ac87));
    board(g,k,'COASTAL BREW','RESORT WATERFRONT',4.3,.58,0,2.7,1.40,'#3d7770');
    for(const x of [-3.9,3.9])tree(g,k,x,-1.8,.8);
  }
  nameplate(k,g,name,'OWNED · OPERATING');
}
export function buildEmpireDistrict(kind,state){
  const k=kit(),root=new THREE.Group();root.name=kind==='factories'?'production_district':'real_estate_district';
  k.box(root,170,.24,140,0,-.18,0,streetMaterial('paving'),false);
  k.box(root,168,.06,2.45,0,.0,0,streetMaterial('asphalt'),false);
  for(const cross of kind==='factories'?[0]:[-5.7,5.7])k.box(root,2.0,.06,138,cross,.012,0,streetMaterial('asphalt'),false);
  for(let x=-42;x<43;x+=2.8)k.box(root,1.2,.014,.075,x,.044,0,0xebd4a5,false);
  const emp=state.empire||{};
  const entries=kind==='factories'?FACTORIES:PROPERTIES;
  const coords=kind==='factories'?[[-6.2,-5.6],[6.2,-5.6],[-6.2,5.5],[6.2,5.5]]:[[-11.3,-5.6],[0,-5.6],[11.3,-5.6],[-11.3,5.5],[0,5.5]];
  entries.forEach((entry,i)=>{
    const [x,z]=coords[i],g=plot(k,root,x,z,10.4,8.0);g.name=entry.id;
    if(kind==='factories'){
      const lvl=emp.facilities?.[entry.id]||0;
      if(lvl>0)factory(k,g,i,lvl);else locked(k,g,entry.name.toUpperCase());
    }else{
      if(emp.ownedProperties?.includes(entry.id))property(k,g,i,entry.name.toUpperCase());else locked(k,g,entry.name.toUpperCase());
    }
  });
  if(kind==='properties'){const garden=plot(k,root,11.3,5.5,10.4,8.0);k.box(garden,8.65,.06,5.7,0,.13,0,streetMaterial('grass'));for(const x of [-3,0,3])tree(garden,k,x,-1.6,.8);bench(garden,k,-2,1.2);bench(garden,k,2,1.2);}
  k.box(root,58,.09,7.8,0,.03,-16.0,streetMaterial('grass'),false);
  k.box(root,168,.06,2.70,0,.005,-20.4,streetMaterial('asphalt'),false);
  for(let x=-38;x<39;x+=3.1)k.box(root,1.35,.012,.07,x,.039,-20.4,0xdccda9,false);
  for(const [i,x] of [-20,-13,-6,1,8,15,22].entries()){
    if(kind==='properties')building(root,k,{x,z:-25,w:5.75,d:4.2,h:4.0+(i%3)*.9,color:0xd2c9b8,trim:[0x6a8175,0x7d897c,0x786f65][i%3],roof:i%3===0?'gable':'flat',windows:2});
    else {const g=new THREE.Group();g.position.set(x,0,-25);root.add(g);warehouse(k,g,5.5,4.2,3.0+(i%3)*.35,'','',i%2?0x5d776d:0x677e83);}
  }
  k.box(root,47,.09,6,0,.03,16.0,streetMaterial('grass'),false);
  for(const [x,z] of [[-18,-9],[18,-9],[-18,9],[18,9],[-11,10.3],[11,10.3],[-12,-15],[-4,-15],[4,-15],[12,-15]])tree(root,k,x,z,.9);
  const lots=new Set(root.children.filter(o=>entries.some(e=>o.name===e.id)));for(const lot of lots)batchStreetScenery(lot,new Set());batchStreetScenery(root,lots);return root;
}

// Same physical, state-derived plot used in connected city and standalone
// districts. No separate ownership or passive revenue is created.
export function buildEmpirePlot(kind,id,status){
  const k=kit(),root=new THREE.Group(),entries=kind==='factories'?FACTORIES:PROPERTIES;
  const index=entries.findIndex(e=>e.id===id);if(index<0)throw new Error('Unknown city plot '+id);
  const g=plot(k,root,0,0,10.4,8.0);g.name=id;g.userData.dynamicCityPlot=true;
  const content=new THREE.Group();content.name='site_development';g.add(content);
  if(kind==='factories'){
    if(status.owned)factory(k,content,index,status.level);else locked(k,content,entries[index].name.toUpperCase());
  }else{
    if(status.owned)property(k,content,index,entries[index].name.toUpperCase());else locked(k,content,entries[index].name.toUpperCase());
  }
  batchStreetScenery(content,new Set());batchStreetScenery(g,new Set([content]));root.remove(g);return g;
}
