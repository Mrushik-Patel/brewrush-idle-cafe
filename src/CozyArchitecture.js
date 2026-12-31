import * as THREE from 'three';
import {streetMaterial} from './StreetMaterials.js';
import {attachCafeModel,attachHeightModel,attachInteriorDining} from './RealCafeModels.js';
import {board,windowFrame,batchStreetScenery} from './StreetCartScene.js';

// Metric commercial architecture. The live six-station service spine stays
// at its saved coordinates; architectural visibility never changes gameplay.
const C={masonry:0xeaece4,stone:0xd9e3e5,frame:0x23637b,brass:0xc0a15e,wall:0xf7fbfa};
const group=(root,name,x=0,y=0,z=0)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);root.add(g);return g;};
let shadowTex;
function contact(k,g,x,z,w,d,y=.206){
  if(!shadowTex){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(64,64,15,64,64,63);gr.addColorStop(0,'rgba(30,24,18,.55)');gr.addColorStop(.43,'rgba(28,24,17,.32)');gr.addColorStop(1,'rgba(28,24,17,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);shadowTex=new THREE.CanvasTexture(c);}
  const mat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});mat.userData.sharedStreetAsset=true;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.renderOrder=1;g.add(mesh);
}
function pipe(g,pts,r,mat){const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),20,r,8,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}
function framedGlass(k,g,x,y,z,w,h,rot=0){
  const frame=group(g,'storefront_glazing',x,y,z);frame.rotation.y=rot;
  const glass=new THREE.MeshPhysicalMaterial({color:0x90c9e7,roughness:.10,metalness:.17,clearcoat:.85,clearcoatRoughness:.06,transparent:true,opacity:.25,depthWrite:false,envMapIntensity:1.3});
  k.box(frame,w,h,.036,0,0,0,glass,false);
  for(const xx of [-w/2,w/2])k.box(frame,.075,h+.12,.14,xx,0,.015,C.frame);
  for(const yy of [-h/2,h/2, .48])k.box(frame,w,.075,.14,0,yy,.015,C.frame);
  return frame;
}
function cabinet(k,g,x,z,w=1.2,h=.82){
  const walnut=streetMaterial('plaster',0x8bc7ca),steel=k.mat(0xb4b9b8,.30,.75);
  k.box(g,w,h,.58,x,.20+h/2,z,walnut);
  k.box(g,w+.16,.065,.68,x,.20+h+.032,z,streetMaterial('marble',0xf8faf9));
  for(const sign of [-1,1]){k.box(g,w*.47,h*.68,.036,x+sign*w*.245,.20+h*.48,z+.31,streetMaterial('plaster',0x97d1d4),false);k.box(g,.19,.022,.045,x+sign*w*.245,.20+h*.75,z+.342,steel,false);}
  k.box(g,w-.1,.065,.04,x,.235,z+.30,C.frame,false);
}
function sink(k,g,x,z){
  cabinet(k,g,x,z,1.43,.83);const metal=k.mat(0xbfc4c0,.31,.84),dark=k.mat(0x575b57,.48,.65);
  k.box(g,.88,.025,.47,x,1.074,z,metal);k.box(g,.61,.017,.35,x,1.091,z,dark,false);
  for(const dx of [-.34,.34])k.box(g,.065,.023,.40,x+dx,1.103,z,metal,false);
  pipe(g,[[x,1.12,z-.19],[x,1.36,z-.19],[x,1.41,z],[x,1.32,z+.08]],.023,metal);
  for(const dx of [-.14,.14])k.cyl(g,.044,.044,.035,x+dx,1.13,z-.18,metal,14);
}
function fridge(k,g,x,z){
  const metal=k.mat(0xb0b7b5,.30,.74),black=k.mat(0x37403f,.58,.36);
  k.box(g,1.03,1.99,.70,x,1.20,z,metal);k.box(g,.95,1.86,.055,x,1.25,z+.38,metal);
  k.box(g,.90,.045,.059,x,1.10,z+.42,black,false);
  for(const yy of [.78,1.60])k.box(g,.055,.27,.065,x-.38,yy,z+.43,black,false);
  for(let i=0;i<7;i++)k.box(g,.80,.018,.023,x,.34+i*.02,z+.41,black,false);
  k.box(g,.22,.08,.025,x+.26,2.08,z+.42,k.mat(0x162f2a,.25),false);
}
function paperBag(k,g,x,y,z){const paper=k.mat(0xbda17b,.96);k.box(g,.17,.24,.095,x,y+.12,z,paper);k.box(g,.17,.018,.107,x,y+.247,z,0xa18a65,false);}
function socket(k,g,x,y,z){
  k.box(g,.11,.08,.022,x,y,z,0xe4e0d5,false);for(const dx of [-.021,.021])k.box(g,.013,.018,.004,x+dx,y,z+.014,0x555953,false);
}
function bar(k,g){
  const walnut=streetMaterial('plaster',0x3aa2b0),quartz=streetMaterial('marble',0xffffff),steel=k.mat(0xb4bcbb,.28,.72);
  // The front counter is independent from the cart geometry, with standard
  // 1.05m counter height and a genuine refrigerated display case.
  k.box(g,9.05,.79,.82,-.10,.595,.65,walnut);
  k.box(g,9.22,.070,.96,-.10,1.025,.65,quartz);
  k.box(g,9.22,.042,.96,-.10,1.064,.65,quartz);
  k.box(g,8.99,.12,.05,-.10,.26,1.08,C.frame);
  for(let i=0;i<16;i++){const x=-4.28+i*.55;k.box(g,.48,.63,.025,x,.63,1.08,walnut,false);k.box(g,.018,.68,.035,x-.255,.63,1.105,0x267d91,false);}
  board(g,k,'ORDER HERE','',1.16,.29,-2.97,.73,1.13,'#15516b');
  board(g,k,'COLLECTION','',1.21,.29,3.08,.73,1.13,'#15516b');
  const pos=group(g,'point_of_sale',-3.1,1.10,.68);
  k.box(pos,.35,.045,.33,0,.025,0,C.frame);k.box(pos,.065,.15,.07,0,.13,0,steel);
  k.box(pos,.31,.22,.045,0,.27,.01,C.frame).rotation.x=-.29;const display=k.box(pos,.27,.17,.013,0,.27,.038,k.mat(0x769284,.32),false);display.rotation.x=-.29;
  const showcase=group(g,'refrigerated_pastry_display',1.2,1.10,.68);
  k.box(showcase,1.56,.085,.60,0,.04,0,steel);
  const glass=new THREE.MeshPhysicalMaterial({color:0xe6f0ed,roughness:.055,metalness:.07,clearcoat:1,transparent:true,opacity:.24,depthWrite:false});
  k.box(showcase,1.55,.46,.025,0,.34,.30,glass,false);
  for(const sign of [-1,1]){k.box(showcase,.025,.46,.60,sign*.78,.34,0,glass,false);k.box(showcase,.026,.47,.035,sign*.782,.34,.30,steel,false);}
  k.box(showcase,1.59,.035,.63,0,.58,0,glass,false);
  k.box(showcase,1.51,.018,.56,0,.32,0,glass,false);
  for(const y of [.10,.35])for(const x of [-.51,.01,.51]){
    k.cyl(showcase,.12,.12,.018,x,y,0,0xe2dbcc,24);
    if(y===.10&&x===.01){
      const mount=group(showcase,'scanned_cake',x,y+.014,0);attachCafeModel(mount,'cozyCake',.25);
    }else{
      // Small individual artisan pastries with separate filling and baked crust.
      k.cyl(showcase,.064,.073,.051,x,y+.038,0,0x9b633b,18);k.cyl(showcase,.061,.064,.014,x,y+.072,0,0xe1c29a,18);
    }
  }
  for(let j=0;j<4;j++){k.cyl(g,.048,.038,.115,3.45+j*.15,1.15,.66,0xe6dfd0,16);paperBag(k,g,3.6+j*.17,1.10,.30);}
  contact(k,g,0,.70,10.2,1.55,.205);
}

export function buildCozyArchitecture(k,root,branchName=null){
  const structure=group(root,'cozy_architecture');
  const outside=group(root,'cozy_exterior');outside.userData.cutawayExterior=true;outside.visible=false;
  const stone=streetMaterial('marble',0xffffff),brick=streetMaterial('plaster',0xf5f7f0),wood=streetMaterial('marble',0xe9f4f3),steel=k.mat(0x89918e,.42,.65);
  // True 15.4 × 7.6m single-story commercial shell, with full structural
  // perimeter and recessed entry. The interior floor follows existing station elevation.
  k.box(structure,15.4,.13,7.70,0,.045,-2.30,stone,false);
  k.box(structure,14.95,.115,7.30,0,.141,-2.30,wood,false);
  k.box(structure,15.2,.30,.29,0,.35,-6.02,stone);
  k.box(structure,15.2,3.23,.26,0,1.94,-6.03,brick);
  for(const x of [-7.50,7.50]){
    k.box(structure,.26,.56,7.30,x,.43,-2.30,brick);
    k.box(structure,.29,.16,7.5,x,3.52,-2.30,stone);
    // public-side cutaway keeps wall thickness; left elevation is permanent.
    const wall=x<0?structure:outside;
    k.box(wall,.26,2.86,2.72,x,1.92,-4.55,brick);
    for(const z of [-2.40,-.58]){const glass=framedGlass(k,wall,x,1.93,z,1.77,2.19,x<0?Math.PI/2:-Math.PI/2);glass.name='side_shop_window';}
    k.box(structure,.30,3.52,.32,x,1.96,1.15,brick);
  }
  // A modern mixed-use café, not a brick box: porcelain cladding, blue
  // ceramic kick-wall and vertical aluminum reveals give the shell distinct rhythm.
  k.box(structure,14.95,1.05,.055,0,.84,-5.85,streetMaterial('plaster',0x5ab3c0),false);
  for(let x=-7.1;x<7.3;x+=.52)k.box(structure,.016,1.04,.025,x,.84,-5.81,0xc3e1e5,false);
  for(const x of [-7.24,-3.82,0,3.82,7.24]){
    k.box(structure,.19,3.0,.12,x,1.97,-5.83,streetMaterial('plaster',0xe4eef0));
  }
  k.box(structure,15.28,.14,.19,0,3.18,-5.80,k.mat(0x237c9f,.43,.30));
  for(const x of [-7.49,7.49]){
    k.box(structure,.28,.44,7.22,x,.43,-2.31,streetMaterial('plaster',0x2e8ba4));
    k.box(structure,.13,.09,7.3,x,3.52,-2.31,k.mat(0x238ca9,.34,.35));
  }
  // Rear recesses, commercial windows, lintels and roof service strip.
  for(const x of [-5.2,-2.6,0,2.6,5.2]){
    k.box(structure,1.95,1.47,.08,x,2.53,-5.875,0x8ebdc9);
    windowFrame(structure,k,x,2.53,-5.80,1.76,1.22,0x528cac);
    k.box(structure,2.12,.11,.24,x,1.88,-5.79,stone);
  }
  k.box(structure,15.28,.22,.55,0,3.59,-5.97,stone);
  k.box(structure,15.40,.20,1.52,0,3.72,-5.27,k.mat(0x247e9d,.48,.45));
  // Building interior has an accessible sales floor, prep zone and
  // utility strip behind it, not a single open counter on a platform.
  k.box(structure,9.25,.022,4.78,0,.209,-1.78,streetMaterial('marble',0xffffff),false);
  k.box(structure,14.7,.027,1.29,0,.211,-4.95,streetMaterial('marble',0xe9f4f4),false);
  for(let j=0;j<9;j++)k.box(structure,1.50,.015,.035,-6.85+j*1.68,.229,-4.25,0xc6dfdf,false);
  bar(k,structure);
  // Back-of-house counter, refrigerator, sink, stock and electrical utility.
  for(const x of [-4.25,-2.90,-1.55,.0,1.35])cabinet(k,structure,x,-5.16,1.25);
  sink(k,structure,2.90,-5.15);fridge(k,structure,4.5,-5.15);
  const stock=group(structure,'real_steel_storage',6.23,.20,-5.10);attachHeightModel(stock,'cozyShelf',1.93,null);
  for(const x of [-3.7,-2.4,-1.0,.5,1.8,3.4])socket(k,structure,x,1.42,-5.79);
  for(let i=0;i<4;i++)paperBag(k,structure,-4.6+i*.4,1.12,-5.1);
  for(let i=0;i<6;i++)k.cyl(structure,.05,.046,.12,-2.0+i*.22,1.14,-5.16,0xe9dfce,16);
  // Visible commercial ventilation trunking and ceiling pendants.
  const duct=k.mat(0x9ba19c,.5,.56);
  const tube=k.cyl(structure,.16,.16,10.6,0,3.14,-5.0,duct,20);tube.rotation.z=Math.PI/2;
  for(let x=-4.6;x<5;x+=1.15){const seam=k.cyl(structure,.175,.175,.035,x,3.14,-5.0,duct,20);seam.rotation.z=Math.PI/2;}
  for(const x of [-4,0,4]){pipe(structure,[[x,3.14,-4.9],[x,3.14,-3.4],[x,3.0,-3.2]],.11,duct);k.box(structure,.40,.08,.37,x,2.96,-3.17,steel);}
  const warm=[];
  for(const x of [-4.4,-1.5,1.5,4.4]){
    k.cyl(structure,.013,.013,.73,x,3.10,-2.20,0x3a3b36,10);
    k.cyl(structure,.13,.21,.13,x,2.67,-2.20,k.mat(0x665c42,.31,.67),24);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.065,16,10),new THREE.MeshStandardMaterial({color:0xffe9ba,emissive:0xffd199,emissiveIntensity:1.2,roughness:.45}));bulb.position.set(x,2.58,-2.2);structure.add(bulb);warm.push(bulb.material);
  }
  board(structure,k,branchName?.toUpperCase()||'BREWRUSH CAFÉ','COFFEE  ·  BAKERY',4.8,.60,0,3.36,-5.68,'#146b8b');
  board(structure,k,'FRESH BAKES','ESPRESSO   ·   BREAD   ·   CAKE',2.65,.58,-2.9,2.62,-5.66,'#216981');
  board(structure,k,'TODAY’S COFFEE','FILTER   ·   LATTE   ·   MATCHA',2.65,.58,2.9,2.62,-5.66,'#216981');
  // Indoor dining wings use actual CC0 leather chairs and wooden tables.
  // Fixed aisle through the front remains open for staff/customer routes.
  for(const x of [-6.45,6.45]){
    const table=group(root,'cozy_indoor_dining',x,.205,-2.80);
    attachInteriorDining(table);
    contact(k,structure,x,-2.80,1.55,2.66,.209);
  }
  // Visually identify the storefront at management distance while retaining
  // open customer sight lines. Two architectural canopy wings with glazing.
  for(const x of [-6.20,6.20]){
    k.box(structure,2.44,.12,1.37,x,3.26,.96,k.mat(0x207894,.42,.26));
    k.box(structure,2.48,.15,.12,x,3.22,1.63,k.mat(0xf5c85e,.56,.10));
    for(const dx of [-1.04,1.04])k.box(structure,.06,.06,1.31,x+dx,3.17,.96,k.mat(0x407b92,.40,.40));
  }
  // Full storefront visible when zoomed far out; automatic cutaway reveals
  // realistic interior at management and inspection distances.
  for(const x of [-5.95,-3.45,3.45,5.95])framedGlass(k,outside,x,1.72,1.26,2.32,2.54,0);
  for(const x of [-1.17,1.17]){const door=framedGlass(k,outside,x,1.53,1.26,1.04,2.20,0);k.box(door,.035,.33,.10,x<0?.35:-.35,-.05,.12,C.brass);}
  k.box(outside,15.3,.32,.42,0,3.36,1.22,brick);
  board(outside,k,branchName?.toUpperCase()||'BREWRUSH CAFÉ','COFFEE & BAKERY',5.5,.56,0,3.23,1.48,'#155f7c');
  // Roof with parapet and drainage, not a painted plane.
  k.box(outside,15.3,.23,7.35,0,3.72,-2.37,stone);
  k.box(outside,15.04,.035,7.12,0,3.857,-2.37,k.mat(0x59788b,.82),false);
  for(const zz of [-4.30,-2.35,-.40])for(let i=0;i<4;i++){
    const x=-5.7+i*1.12;
    const panel=k.box(outside,1.04,.075,1.46,x,3.97,zz,k.mat(0x224f83,.18,.60),false);panel.rotation.x=.14;
    k.box(outside,1.04,.023,.027,x,4.019,zz,k.mat(0x8bb2c5,.45,.55),false);
  }
  const skylight=k.box(outside,3.75,.12,2.4,1.25,4.01,-1.32,k.mat(0x8dcce7,.15,.45));
  for(let i=0;i<5;i++)k.box(outside,.034,.035,2.4,-.55+i*.9,4.09,-1.32,k.mat(0xd8edf5,.4,.48),false);

  for(const x of [-7.53,7.53])k.box(outside,.19,.39,7.3,x,3.98,-2.37,brick);
  for(const z of [-6.02,1.25])k.box(outside,15.3,.39,.20,0,3.98,z,brick);
  k.box(outside,1.55,.59,1.22,4.7,4.15,-3.50,duct);
  for(let i=0;i<7;i++)k.box(outside,1.39,.025,.030,4.7,4.45,-3.99+i*.155,0x4d5653,false);
  for(const x of [-7.64,7.64]){k.cyl(outside,.043,.043,3.8,x,1.96,-5.85,steel,12);k.box(outside,.13,.08,.10,x,.54,-5.85,steel,false);}
  // Rounded architectural transition at the entrance and short outside paving.
  k.box(structure,15.6,.19,1.7,0,.075,1.82,stone,false);
  k.box(structure,2.4,.025,1.25,0,.181,1.69,0x7a786b,false);
  for(const x of [-3.5,3.5]){
    const light=new THREE.PointLight(0xffc58d,.15,7.5,2);light.position.set(x,2.75,-1.95);light.userData.cozyInteriorLight=true;structure.add(light);
  }
  // Warm light pools in the public street, near real cast-iron lamps.
  for(const x of [-7.7,6.9]){
    const light=new THREE.PointLight(0xffd19a,0,9.0,2);light.position.set(x,2.60,5.2);light.userData.cozyStreetLight=true;structure.add(light);
  }
  structure.userData.cozyWarmMaterials=warm;
  batchStreetScenery(outside,new Set());
  return outside;
}
