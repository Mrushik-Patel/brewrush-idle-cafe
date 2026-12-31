import * as THREE from 'three';
import { kit, board, building, windowFrame, tree, planter, bench, lamp, vehicle, patioSet, batchStreetScenery } from './StreetCartScene.js';
import { streetMaterial } from './StreetMaterials.js';
import { attachCafeModel } from './RealCafeModels.js';
import {buildCozyArchitecture} from './CozyArchitecture.js';
import { Reflector } from '../vendor/Reflector.js';
import {addCafeGrowth} from './CafeArchitectureGrowth.js';

// Distinct original cutaway worlds. Interactive stations intentionally retain
// their common service spine until the customer navigation phase, but each
// location has its own surrounding architecture, furniture and atmosphere.
const C={cream:0xe8ddc7,wood:0x986844,deep:0x314e46,metal:0x97a9a4,brass:0xb99a60,stone:0xbebbb0};
const profiles={
  cozy_cafe:{name:'COZY CAFÉ',tag:'NEIGHBORHOOD BAKERY',trim:0x3d6860,deck:0xf1dcc2,accent:0xa55f4a},
  airport_lounge:{name:'BREWRUSH LOUNGE',tag:'TERMINAL 01 · GATES',trim:0x435e78,deck:0xe0e6e0,accent:0x607e95},
  rooftop_cafe:{name:'SKY TERRACE',tag:'BREWRUSH · ROOFTOP',trim:0x4e6259,deck:0xd3c19a,accent:0xb49564},
  beach_resort:{name:'COASTAL BREW',tag:'BREWRUSH · BEACH CLUB',trim:0x32877d,deck:0xf0d9b6,accent:0xc8a66a}
};
const groupAt=(root,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);root.add(g);return g;};
function glazing(k,root,x,y,z,w,h,trim=C.deep,transparent=false){
  if(!transparent && w<3){windowFrame(root,k,x,y,z,w,h,trim);return;}
  const glass=transparent?new THREE.MeshPhysicalMaterial({color:0xa1c9d0,roughness:.12,metalness:.10,opacity:.39,transparent:true,depthWrite:false}):k.mat(0x809a9c,.22,.44);
  k.box(root,w,h,.07,x,y,z,glass,false);
  k.box(root,w+.12,.09,.15,x,y+h/2,z+.04,trim);
  k.box(root,w+.12,.09,.15,x,y-h/2,z+.04,trim);
  for(let i=0;i<=Math.ceil(w/.95);i++){const xx=x-w/2+i*w/Math.ceil(w/.95);k.box(root,.065,h,.14,xx,y,z+.05,trim);}
  k.box(root,w,.065,.14,x,y-.34,z+.06,trim,false);
}
function coffeeCounter(k,root,profile,style){
  // A service front and equipment floor; leave a continuous staff aisle.
  const b=style==='airport_lounge'?k.mat(0x9bb2b8,.30,.5):streetMaterial('wood',profile.trim);
  const t=style==='airport_lounge'?k.mat(0xe7dfcf,.40,.15):streetMaterial('wood',0xf4e2c8);
  k.box(root,9.4,.16,5.04,-.10,.10,-1.72,streetMaterial('wood',profile.deck));
  k.box(root,9.4,.045,5.04,-.10,.187,-1.72,streetMaterial('wood',profile.deck),false);
  k.box(root,9.1,.75,.82,-.1,.55,.63,b);
  for(let x=-4.46;x<4.45;x+=.44)k.box(root,.32,.63,.035,x,.57,1.065,style==='airport_lounge'?C.metal:streetMaterial('wood',0x8b9d88),false);
  k.box(root,9.24,.13,.99,-.10,1.01,.64,t);
  k.box(root,9.25,.045,1.01,-.10,1.095,.64,C.cream);
  k.box(root,9.16,.09,.84,-.10,.22,.62,0x3f5148);
  board(root,k,'ORDER','',1.13,.35,-2.95,.65,1.09,'#35574c');
  board(root,k,'PICK UP','',1.13,.35,3.04,.65,1.09,'#35574c');
  // Register, takeaway cups, cake counter; visible even before unlocks.
  k.box(root,.60,.24,.41,-1.3,1.22,.63,0x46544e);
  k.box(root,.41,.15,.04,-1.3,1.4,.8,0x9ec5b6,false);
  for(let i=0;i<5;i++){k.cyl(root,.10,.077,.22,3.15+i*.23,1.22,.62,0xf5e8d1,10);}
  const g=k.mat(0xacc0b5,.18,.15);
  k.box(root,1.25,.075,.48,1.34,1.13,.62,0xb99a6b);
  const glass=new THREE.MeshPhysicalMaterial({color:0xe1eff0,transparent:true,opacity:.22,roughness:.10,depthWrite:false});
  k.box(root,1.25,.02,.50,1.34,1.47,.62,glass,false);
  k.box(root,1.25,.31,.02,1.34,1.30,.87,glass,false);
  for(const x of [.73,1.95]){k.box(root,.02,.31,.50,x,1.31,.62,glass,false);k.box(root,.035,.31,.035,x,1.31,.88,g);}
  for(let i=0;i<4;i++){let bun=new THREE.Mesh(new THREE.TorusGeometry(.095,.035,7,14,Math.PI*1.5),k.mat(0xc58c4c));bun.rotation.x=Math.PI/2;bun.position.set(.90+i*.29,1.23,.64);root.add(bun);}
  for(let i=0;i<6;i++)k.box(root,.70,.014,.05,-2.9+i*1.16,.041,1.55,0xb8a47e,false);
  // Rear worktops and storage sit beyond the six live station mounts.
  k.box(root,9.2,.78,.52,-.10,.60,-4.28,b);
  k.box(root,9.32,.10,.62,-.10,1.04,-4.28,t);
  for(let i=0;i<8;i++)k.box(root,.98,.55,.045,-4.14+i*1.15,.63,-3.995,profile.trim,false);
}
function pendant(k,root,x,y,z,metal=0xb09865){
  k.cyl(root,.018,.018,.43,x,y+.25,z,0x534a3a,8);
  k.cyl(root,.10,.22,.16,x,y,z,k.mat(metal,.37,.42),14);
  const glow=k.sphere(root,.095,x,y-.12,z,0xffe3af);glow.material=new THREE.MeshStandardMaterial({color:0xffe6bb,emissive:0xffd291,emissiveIntensity:.65,roughness:.4});
}
function shelf(k,root,x,z,w=2.1){
  for(const y of [1.4,2.0]){
    k.box(root,w,.095,.35,x,y,z,streetMaterial('wood'));
    for(let i=0;i<5;i++){k.cyl(root,.085,.079,.20,x-w*.4+i*w*.19,y+.15,z,C.cream,10);}
  }
}
// Real-scale mixed-use blocks in Cozy's immediate neighborhood. Original
// contemporary profiles: chamfered glass tower, terrace office, stacked
// residential mass, traditional retail podium. No repeated copy-paste facade.
const cozyGlassCache={
  blue:new THREE.MeshPhysicalMaterial({color:0x4c91ba,roughness:.14,metalness:.62,clearcoat:.78,clearcoatRoughness:.12,envMapIntensity:1.45}),
  light:new THREE.MeshPhysicalMaterial({color:0x92c9e4,roughness:.17,metalness:.50,clearcoat:.55,envMapIntensity:1.35})
};
for(const mat of Object.values(cozyGlassCache))mat.userData.sharedStreetAsset=true;
function cozyNeighbor(k,root,{x,z,w,d,floors,style,name,accent}){
  const g=groupAt(root,x,0,z),stone=streetMaterial('plaster',0xf7f8f2),blue=cozyGlassCache.blue,blueLight=cozyGlassCache.light,silver=k.mat(0xc8dce4,.37,.42),dark=k.mat(0x35586d,.40,.28);
  const H=3.15+floors*2.75;
  k.box(g,w+.22,.20,d+.22,0,.10,0,stone);
  k.box(g,w,2.85,d,0,1.58,0,stone);
  // True ground-floor shop window pattern and central entry.
  const front=d/2+.035;
  for(const q of [-1,1]){
    const xx=q*w*.29;k.box(g,w*.36,1.85,.05,xx,1.39,front,blue);
    for(const dx of [-w*.18,0,w*.18])k.box(g,.05,1.91,.12,xx+dx,1.39,front+.045,silver);
    k.box(g,w*.36,.09,.18,xx,.40,front+.04,stone);
  }
  k.box(g,.91,2.1,.10,0,1.31,front,blueLight);
  k.box(g,.05,.31,.08,.31,1.12,front+.075,dark);
  k.box(g,w+.17,.22,.49,0,2.91,front+.13,accent);
  board(g,k,name,'',w*.68,.32,0,2.69,front+.30,'#175779');
  // Stepped profiles for differing building functions, each floor at 2.75m.
  for(let f=0;f<floors;f++){
    const yy=3.15+f*2.75,step=style===2&&f>=floors-1?.80:style===1&&f>=2?.42:0;
    const ww=w-step,dd=d-step;
    const mat=style===0?blue:style===1?stone:style===2?streetMaterial('plaster',0xf6efd9):streetMaterial('plaster',0xdeeef1);
    k.box(g,ww,2.57,dd,0,yy+1.285,0,mat);
    // Window panels or curtain glazing with recessed trim, spandrels and sill.
    const facade=(sign,side)=>{
      const sg=groupAt(g,side?sign*(ww*.5+.035):0,yy,side?0:sign*(dd*.5+.035));sg.rotation.y=side?sign*Math.PI/2:sign===1?0:Math.PI;
      const length=side?dd:ww,bays=Math.max(2,Math.round(length/1.05));
      for(let b=0;b<bays;b++){
        const px=(b+.5)*length/bays-length/2,wide=length/bays;
        if(style===0||style===3){k.box(sg,wide-.07,2.37,.055,px,1.31,.03,(b+f)%4?blue:blueLight,false);}
        else {
          k.box(sg,wide*.74,1.72,.09,px,1.38,.022,dark,false);
          k.box(sg,wide*.66,1.57,.04,px,1.40,.081,blueLight,false);
          k.box(sg,wide*.74,.08,.16,px,.48,.095,silver,false);
          if(style===1&&b%2===0){k.box(sg,wide*.85,.12,.59,px,.40,.27,stone);
            k.box(sg,wide*.80,.05,.04,px,1.10,.54,silver,false);
            for(let i=0;i<4;i++)k.box(sg,.021,.64,.025,px+(i-1.5)*wide*.23,.78,.54,silver,false);
          }
        }
        k.box(sg,.052,2.59,.11,px-wide/2+.035,1.29,.045,silver,false);
        k.box(sg,wide-.03,.055,.11,px,1.69,.065,silver,false);
      }
    };
    for(const sign of [-1,1]){facade(sign,false);facade(sign,true);}
    k.box(g,ww+.15,.18,dd+.15,0,yy+2.66,0,style===0?accent:stone);
    if(style===2&&f===floors-1)for(const xx of [-ww/2+.06,ww/2-.06])k.box(g,.12,1.05,dd,xx,yy+3.18,0,silver);
  }
  // Varied rooftop infrastructure, terrace edging and solar equipment.
  const roofW=w-(style===2?.80:style===1&&floors>2?.42:0),roofD=d-(w-roofW);
  k.box(g,roofW+.16,.15,roofD+.16,0,H+.04,0,stone);
  k.box(g,roofW-.14,.025,roofD-.14,0,H+.13,0,k.mat(0x718a96,.84),false);
  for(const zz of [-roofD/2+.08,roofD/2-.08])k.box(g,roofW,.30,.12,0,H+.26,zz,stone);
  for(const xx of [-roofW/2+.08,roofW/2-.08])k.box(g,.12,.30,roofD,xx,H+.26,0,stone);
  const pent=k.box(g,1.40,.70,1.25,roofW*.21,H+.50,-roofD*.18,stone);
  k.box(g,1.45,.08,1.3,roofW*.21,H+.89,-roofD*.18,accent);
  if(style===0||style===3)for(let i=0;i<3;i++)k.box(g,.82,.06,1.02,-roofW*.28+i*.85,H+.24,roofD*.21,blue).rotation.x=.16;
  else{k.box(g,roofW*.64,.11,roofD*.4,-roofW*.04,H+.19,roofD*.16,streetMaterial('lawn'),false);
    for(const xx of [-roofW*.22,roofW*.22])k.box(g,.72,.28,.66,xx,H+.28,roofD*.20,streetMaterial('plaster',accent),false);}
  return g;
}
function urbanStreet(k,root,focusTier=1){
  k.box(root,78,.27,64,0,-.24,0,streetMaterial('lawn'),false);
  // Paving belongs to a street or building apron, not the entire city.
  k.box(root,48,.13,23.5,0,-.039,-6.55,streetMaterial('plaster',0xc4d5d8),false);
  k.box(root,80,.12,1.7,0,-.037,12.1,streetMaterial('plaster',0xc4d5d8),false);
  // Green tree pits and street planting separate commercial sidewalk from road.
  for(const [x,z,w,d] of [[-12.3,-.9,1.7,1.8],[-11.2,3.2,.9,.85],[11,-.3,1.8,2.0],[11.4,4.6,.9,.9],[-9,11.9,1.4,1.0],[-3,12.4,1.5,1.1]]){
    k.box(root,w,.075,d,x,.055,z,streetMaterial('lawn'),false);
    for(const xx of [-w/2,w/2])k.box(root,.08,.10,d,x+xx,.06,z,0xb3bdb4,false);
    for(const zz of [-d/2,d/2])k.box(root,w,.10,.08,x,.06,z+zz,0xb3bdb4,false);
  }
  // Fresh planted verges framing the opposite sidewalk.
  for(const x of [-16,-9,-2,5,12,19]){
    k.box(root,5.9,.08,.85,x,.025,11.9,streetMaterial('lawn'),false);
  }
  k.box(root,80,.09,6.0,0,-.025,8.30,streetMaterial('asphalt'),false);
  k.box(root,80,.12,.22,0,.015,5.24,0xb8b9ab);
  for(let x=-38;x<39;x+=2.9)k.box(root,1.4,.015,.07,x,.029,8.30,0xe7d9bf,false);
  k.box(root,80,.12,.22,0,.015,11.36,0xb8b9ab);
  for(const x of [-8.4,-1.5,5.7]){
    k.box(root,.38,.018,.27,x,.038,5.43,k.mat(0x414b50,.71,.42),false);
    for(let i=0;i<7;i++)k.box(root,.02,.006,.25,x-.15+i*.05,.05,5.43,0x949d9d,false);
  }
  for(let j=0;j<9;j++)k.box(root,1.38,.013,.26,-10.05,.042,5.66+j*.65,0xf3f2de,false);
  k.box(root,17,.09,7.1,-4.0,.01,13.4,streetMaterial('lawn'),false);
  for(const [x,z] of [[-12.3,-.9],[-11.2,3.2],[11,-.3],[11.4,4.6],[-9,11.1],[-3,12.4]])tree(root,k,x,z,1.04);
  lamp(root,k,-7.7,5.2);lamp(root,k,6.9,5.2);bench(root,k,-9.4,3.5);
  for(const [x,z,w,d,floors,style,name,accent] of [
    [-10.65,-6.25,4.4,3.7,1,1,'PARKSIDE',0x358eab],
    [10.8,-6.25,4.5,3.9,1,3,'BOOKS & CO',0xe2b352],
    [-13.7,-12.6,5.4,4.2,2,2,'WEST END',0x519db9],
    [-6.8,-12.6,5.6,4.2,3,0,'BOTANIC',0x419dc6],
    [0,-12.9,5.6,4.5,2,1,'MAPLE HOUSE',0x6ab7bd],
    [6.9,-12.6,5.5,4.2,3,3,'URBAN ROAST',0xe3b053],
    [13.5,-12.6,5.1,4.1,2,2,'FRESH MART',0x489db0]
  ])if(!(focusTier>=2&&name==='BOOKS & CO'))cozyNeighbor(k,root,{x,z,w,d,floors,style,name,accent});
  const car=vehicle(k,0xa56c57);car.scale.set(1.75,1.35,1.55);car.position.set(-12,.06,9.75);root.add(car);return car;
}
function cozy(k,root,p,focusTier=1,branchName=null){
  const car=urbanStreet(k,root,focusTier);
  const exterior=buildCozyArchitecture(k,root,branchName);root.userData.cozyExterior=exterior;
  for(const [x,z] of [[-7.8,.3],[7.8,.3]]){const t=patioSet(k,x,z,0);root.add(t);}
  planter(root,k,-6.3,2.7,1.0,.5);planter(root,k,6.3,2.7,1,.5);
  return car;
}
function airport(k,root,p){
  // Continuous concourse, glazed terminal wall, large terminal engineering ribs.
  k.box(root,72,.22,51,0,-.21,0,streetMaterial('paving',0xc1c7c7),false);
  k.box(root,23.6,.12,14.8,0,-.025,-1.2,streetMaterial('paving',0xe7e9e2),false);
  k.box(root,24,.12,14.5,0,-.025,-15,streetMaterial('asphalt'),false);
  for(let x=-11;x<=11;x+=2.4)k.box(root,1.2,.014,.08,x,.045,-10.7,0xe7cf73,false);
  glazing(k,root,0,2.22,-6.3,23,4.25,0x788d92,true);
  k.box(root,23.5,.26,.38,0,4.47,-6.27,0xbac3bf);
  for(const x of [-11,-7.5,-4,0,4,7.5,11]){
    k.box(root,.27,4.40,.28,x,2.25,-6.1,C.metal);
    k.box(root,.24,.25,2.75,x,4.35,-4.72,C.metal);
  }
  k.box(root,23.8,.15,2.85,0,4.50,-5.18,k.mat(0xbac7c8,.4,.45));
  // Adjacent aircraft outside the terminal; original geometry, no airline branding.
  const jet=groupAt(root,2,.12,-13.4);const tube=new THREE.Mesh(new THREE.CapsuleGeometry(.62,5.4,6,16),k.mat(0xe5e5dd,.42,.4));tube.rotation.z=Math.PI/2;tube.position.y=1.12;jet.add(tube);
  const wing=new THREE.Shape();wing.moveTo(-1.1,0);wing.lineTo(.45,0);wing.lineTo(2.0,3.0);wing.lineTo(.9,3.1);wing.closePath();
  for(const sign of [-1,1]){const mesh=new THREE.Mesh(new THREE.ShapeGeometry(wing),k.mat(0xbfc9c8,.5,.3));mesh.rotation.x=sign*Math.PI/2;mesh.position.set(0,1.03,.05);jet.add(mesh);}
  const tail=k.box(jet,.62,1.58,.15,-2.67,2.0,0,p.accent);tail.rotation.z=-.30;
  for(let i=0;i<9;i++)k.box(jet,.16,.16,.03,-2.3+i*.52,1.25,.59,0x4e7688,false);
  for(const z of [-1.1,1.1]){const motor=k.cyl(jet,.25,.25,.82,.47,.80,z,0x9aadaf,15);motor.rotation.z=Math.PI/2;}
  // Open service area, boarding screens and stanchion terminal seating.
  coffeeCounter(k,root,p,'airport_lounge');
  for(const x of [-4.6,4.6]){k.box(root,.20,3.25,.20,x,1.86,-4.8,C.metal);k.box(root,.20,3.25,.20,x,1.86,-3.55,C.metal);}
  k.box(root,10.3,.18,1.5,0,3.54,-4.15,k.mat(0xcfd6cf,.36,.25));
  board(root,k,p.name,p.tag,5.8,.85,0,3.73,-3.36,'#365773');
  for(const x of [-3,0,3])pendant(k,root,x,2.77,-4.05,0x8ba1a3);
  for(const x of [-7.4,7.4]){
    for(let i=0;i<3;i++){let s=x+(i-1)*.53;k.box(root,.48,.075,.51,s,.48,-2.0,p.trim);k.box(root,.48,.42,.07,s,.70,-2.23,p.trim);k.box(root,.06,.45,.40,s,.25,-2.02,C.metal);}
    k.box(root,.52,.75,.42,x,.43,1.6,0x55686e);k.box(root,.57,.08,.46,x,.84,1.6,0x8fa1a2);
  }
  for(const [x,z,c] of [[-7,2.4,0x576d82],[7.7,2.2,0x96765f],[-8.8,3.0,0x56685f]]){
    k.box(root,.48,.68,.30,x,.38,z,k.mat(c,.5,.1));k.box(root,.39,.04,.33,x,.74,z,0x3e4845);
    for(const xx of [-.14,.14]){k.box(root,.025,.28,.025,x+xx,.83,z,0x7d8984);k.cyl(root,.065,.065,.065,x+xx,.05,z+.16,0x303a36,8).rotation.z=Math.PI/2;}
    k.box(root,.32,.04,.045,x,.98,z,0x4e6159);
  }
  board(root,k,'DEPARTURES','A 03 · BOARDING',2.7,.80,-8.5,2.55,-5.92,'#354b5c');
  board(root,k,'GATES  12–18','LOUNGE →',2.7,.80,8.5,2.55,-5.92,'#354b5c');
  return null;
}
function railing(k,root,x,z,length,side=false){
  const g=groupAt(root,x,0,z);g.rotation.y=side?Math.PI/2:0;const glass=new THREE.MeshPhysicalMaterial({color:0x97bdba,transparent:true,opacity:.30,roughness:.20,depthWrite:false});
  k.box(g,length,.78,.055,0,.48,0,glass,false);
  k.box(g,length,.07,.09,0,.92,0,C.metal);k.box(g,length,.06,.09,0,.08,0,C.metal);
  for(let i=0;i<=Math.ceil(length/1.5);i++)k.box(g,.072,.90,.072,-length/2+i*length/Math.ceil(length/1.5),.48,0,C.metal);
}
function tower(k,root,x,z,w,d,h){
  const y=-8+h/2;const tint=[0x718e92,0x77938d,0x667b89,0x8b9a97][Math.abs(Math.floor(x+z))%4];const mat=k.mat(tint,.20,.62);
  k.box(root,w,h,d,x,y,z,mat);
  for(let yy=-7.2;yy<-8+h;yy+=.85){k.box(root,w+.05,.048,.06,x,yy,z+d/2+.02,0xabbcb7,false);k.box(root,.06,.048,d+.05,x+w/2+.02,yy,z,0xabbcb7,false);}
  for(let xx=x-w/2+.38;xx<x+w/2;xx+=.70)k.box(root,.05,h,.05,xx,y,z+d/2+.025,0x9eada6,false);
  for(let xx=x-w/2+.42;xx<x+w/2-.22;xx+=.70){
    const glass=k.mat(Math.floor(xx*7)%3===0?0x42636d:0x719296,.24,.58);
    for(let yy=-7.1;yy<-8+h-.25;yy+=.85)k.box(root,.53,.64,.025,xx,yy+.34,z+d/2+.04,glass,false);
  }
  k.box(root,w+.18,.16,d+.18,x,-8+h+.08,z,0x929f97);
  k.box(root,w*.46,.40,d*.48,x,-8+h+.33,z,0x788b89);
}
function rooftop(k,root,p){
  k.box(root,90,.25,70,0,-8.2,0,streetMaterial('paving'),false);
  // Real elevated roof block, perimeter balustrades and glass city towers below.
  k.box(root,24.2,7.8,15.3,0,-4.05,0,k.mat(0x829693,.34,.36));
  k.box(root,24.3,.17,15.4,0,-.13,0,streetMaterial('paving',0xe2d6c0));
  for(const x of [-22,-15,15,22])for(const z of [-15,-5,7])tower(k,root,x,z,4.6,4.8,7.2+((x+z+40)%5)*.7);
  for(const x of [-8,-2,4,10])tower(k,root,x,-15.8,4.5,4.6,9.2+((x+14)%5)*.8);
  railing(k,root,0,-7.45,23.6);railing(k,root,0,7.45,23.6);railing(k,root,-11.72,0,14.8,true);railing(k,root,11.72,0,14.8,true);
  coffeeCounter(k,root,p,'rooftop_cafe');
  // Timber pergola over rear service area, guests enjoy a visible skyline beyond.
  for(const x of [-4.8,4.8])for(const z of [-4.6,-2.8])k.box(root,.18,3.18,.18,x,1.79,z,streetMaterial('wood'));
  for(const z of [-4.65,-2.75])k.box(root,10.0,.20,.20,0,3.44,z,streetMaterial('wood'));
  for(let x=-4.8;x<=4.8;x+=.48)k.box(root,.15,.11,2.20,x,3.58,-3.7,streetMaterial('wood'));
  board(root,k,p.name,p.tag,4.7,.74,0,3.72,-2.59,'#536c5a');
  for(const x of [-3,0,3])pendant(k,root,x,2.87,-3.6);
  for(const [x,z] of [[-8,-4],[8,-4],[-9,5.7],[9,5.7]]){planter(root,k,x,z,1.65,.65);}
  for(const [x,z] of [[-7.5,-.9],[7.5,-.9]]){const t=patioSet(k,x,z,2);root.add(t);}
  bench(root,k,-6.9,5.7);bench(root,k,6.9,5.7);
  return null;
}
function palm(k,root,x,z,s=1){
  const trunk=groupAt(root,x,0,z);
  for(let i=0;i<9;i++){const seg=k.cyl(trunk,.125*s,.145*s,.34*s,.035*i*s,(.17+i*.32)*s,0,k.mat(0xa28c67,.92),10);seg.rotation.z=-.075;}
  const crown=groupAt(trunk,.31*s,2.95*s,0);
  for(let j=0;j<9;j++){
    const frond=new THREE.Group();frond.rotation.y=j*Math.PI*2/9; crown.add(frond);
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(.80*s,.60*s,1.78*s,-.35*s);shape.quadraticCurveTo(.72*s,.12*s,0,0);
    const mat=new THREE.MeshStandardMaterial({color:j%2?0x608b4e:0x739a59,side:THREE.DoubleSide,roughness:.86});
    const leaf=new THREE.Mesh(new THREE.ShapeGeometry(shape,10),mat);leaf.rotation.x=.24;leaf.castShadow=true;frond.add(leaf);
    for(let i=1;i<6;i++){const a=k.box(frond,.30*s,.045*s,.09*s,i*.23*s,.17*s-i*.027*s,(i%2?.07:-.07)*s,0x587a44,false);a.rotation.y=i%2?.60:-.60;}
  }
}
function beach(k,root,p){
  // Warm sand, boardwalk, textured timber cabana, sea and beach architecture.
  k.box(root,80,.25,56,0,-.23,5,streetMaterial('sand'),false);
  // Periodic wave normals give the water actual reflected light, not a flat
  // turquoise plane. Generated in memory, no external texture dependency.
  const n=256,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
    const dx=.26*Math.cos(u*3+v*2)+.10*Math.cos(u*9-v*2);
    const dz=.30*Math.cos(v*4+u)+.12*Math.cos(v*8-u*2);
    const inv=1/Math.sqrt(1+dx*dx+dz*dz),i=(y*n+x)*4;
    data[i]=Math.round(127.5*(1-dx*inv));data[i+1]=Math.round(127.5*(1-dz*inv));data[i+2]=Math.round(127.5*(1+inv));data[i+3]=255;
  }
  const wave=new THREE.DataTexture(data,n,n);wave.wrapS=wave.wrapT=THREE.RepeatWrapping;wave.magFilter=THREE.LinearFilter;wave.minFilter=THREE.LinearMipmapLinearFilter;wave.generateMipmaps=true;wave.needsUpdate=true;
  const sea=new THREE.MeshStandardMaterial({color:0x417f8c,roughness:.19,metalness:.40,normalMap:wave,normalScale:new THREE.Vector2(1.2,1.2),envMapIntensity:1.1});sea.userData.worldMeters=5;
  k.box(root,82,.13,35,0,-.135,-23.9,sea,false);
  // High preset only: actual planar rendering with ripple-distorted UVs.
  // The PBR water remains underneath and serves low/medium presets.
  const shader={...Reflector.ReflectorShader,uniforms:{...Reflector.ReflectorShader.uniforms,uTime:{value:0}},
    vertexShader:Reflector.ReflectorShader.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 vSurface;').replace('vUv = textureMatrix','vSurface = position.xy; vUv = textureMatrix'),
    fragmentShader:Reflector.ReflectorShader.fragmentShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 vSurface; uniform float uTime;').replace('vec4 base = texture2DProj( tDiffuse, vUv );','vec4 uv = vUv; uv.xy += vec2(sin(vSurface.x*1.7+vSurface.y*.5+uTime),cos(vSurface.y*2.1-uTime*.7))*.0045*uv.w; vec2 proj=uv.xy/uv.w; float fade=smoothstep(0.0,0.18,min(proj.x,1.0-proj.x))*smoothstep(0.0,0.18,min(proj.y,1.0-proj.y)); vec4 base = texture2DProj(tDiffuse,uv);').replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4( blendOverlay( base.rgb, color ), 0.30*fade )')};
  const reflection=new Reflector(new THREE.PlaneGeometry(82,35),{color:0x7ca9aa,textureWidth:512,textureHeight:288,clipBias:.003,multisample:0,shader});
  reflection.rotation.x=-Math.PI/2;reflection.position.set(0,-.065,-23.9);
  reflection.material.transparent=true;reflection.material.depthWrite=false;reflection.visible=false;
  reflection.userData.planarWater=true;root.add(reflection);
  const shallows=sea.clone();shallows.color.setHex(0x6eb7b4);shallows.userData.worldMeters=4.3;k.box(root,82,.05,2.6,0,-.085,-7.8,shallows,false);
  // Curved, intermittent wave crests. Thin broken arcs replace rigid dashes.
  const foamMat=new THREE.MeshBasicMaterial({color:0xd8efe5,transparent:true,opacity:.56});
  for(let j=0;j<3;j++)for(let i=0;i<17;i++){
    const x=-37+i*4.6,z=-6.65-j*.74+Math.sin(i*1.21+j)*.34;
    const pts=[];for(let t=0;t<=8;t++){const q=t/8;pts.push(new THREE.Vector3(x+q*(2.8+j*.35),-.041,z+.10*Math.sin(q*Math.PI*2+i)));}
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,.017,3,false),foamMat);
    root.add(mesh);
  }
  k.box(root,23.8,.22,13.9,0,-.13,0,streetMaterial('wood',0xd8b78d),false);
  for(const x of [-11.6,11.6])for(const z of [-6.2,6.3]){k.cyl(root,.16,.18,.70,x,-.17,z,0x6b543b,10);}
  coffeeCounter(k,root,p,'beach_resort');
  // Pitched timber pavilion, rear roof section only to keep all six stations visible.
  for(const x of [-5.1,5.1])for(const z of [-4.7,-2.8])k.box(root,.22,3.20,.22,x,1.79,z,streetMaterial('wood'));
  k.box(root,10.8,.18,2.1,0,3.62,-3.93,streetMaterial('roof',0xc8a274));
  for(let x=-5.3;x<5.4;x+=.44)k.box(root,.07,.12,2.15,x,3.75,-3.92,0xc0a078,false);
  board(root,k,p.name,p.tag,4.6,.82,0,3.63,-2.75,'#307b72');
  for(const x of [-3,0,3])pendant(k,root,x,2.82,-3.84);
  for(const [x,z,s] of [[-10,-5.4,1.2],[10,-5.4,1.18],[-13,3,1.05],[13,4.4,1.07]])palm(k,root,x,z,s);
  for(const [x,z] of [[-7.8,-.8],[7.8,-.8]]){const t=patioSet(k,x,z,2);root.add(t);}
  for(const x of [-9.2,9.2]){const g=groupAt(root,x,.0,6.05);k.box(g,.78,.12,1.43,0,.32,0,streetMaterial('wood'));const back=k.box(g,.78,.11,.65,0,.53,-.60,0xc5d6bf);back.rotation.x=.64;}
  return null;
}
function upgrades(k,root,p,id){
  const upgradeGroups={seating:[],decor:[],beans:[],machines:[]};
  const add=(type,threshold,g)=>{g.visible=false;g.userData.upgradeThreshold=threshold;root.add(g);upgradeGroups[type].push(g);};
  for(const [i,[x,z]] of [[-8.0,1.28],[-6.2,1.30],[-9.6,-1.85],[-9.3,2.5],[6.75,1.0],[9.0,2.7]].entries()){
    add('seating',i+1,patioSet(k,x,z,i));
  }
  for(const [i,[x,z]] of [[-5.7,.2],[5.6,.2],[-7.5,-3.7],[7.4,-3.7],[-10,1.1],[10,1.2],[-6.2,5.2],[6.2,5.2],[-9.7,-2.5],[9.6,-2.5]].entries()){
    const g=new THREE.Group();g.position.set(x,.045,z);planter(g,k,0,0,.80,.46);add('decor',i+1,g);
  }
  for(const [i,level] of [1,4,8,12,16,20].entries()){
    const g=new THREE.Group();g.position.set(-4.05+i*.42,1.09,-4.25);
    k.box(g,.34,.37,.29,0,.19,0,0xc39e6e);k.box(g,.35,.07,.30,0,.39,0,0x765b40);k.box(g,.19,.14,.02,0,.23,.16,p.trim,false);add('beans',level,g);
  }
  for(const [i,level] of [1,5,10,15].entries()){
    const g=new THREE.Group();g.position.set(2.35+i*.46,1.08,-4.25);k.cyl(g,.16,.15,.48,0,.24,0,k.mat(0xa6b8b4,.28,.55),14);
    k.cyl(g,.17,.17,.07,0,.51,0,C.brass,12);const dial=k.cyl(g,.075,.075,.035,0,.36,.17,C.cream,12);dial.rotation.x=Math.PI/2;add('machines',level,g);
  }
  const kioskMilestones=[];
  if(id==='cozy_cafe'){
    const trim=k.mat(0x3aa2b0,.45,.20),steel=k.mat(0xb6cbd1,.32,.65),quartz=streetMaterial('marble',0xffffff);
    for(const threshold of [2,5,10,18,25,40,45,50,55,60]){
      const g=new THREE.Group();g.name='kiosk_expansion_'+threshold;g.userData.upgradeThreshold=threshold;g.visible=false;root.add(g);kioskMilestones.push(g);
      // Equipment grows in utility strip without blocking employee or guest routes.
      if(threshold===2){g.position.set(-4.2,1.1,-5.18);k.cyl(g,.085,.095,.25,0,.125,0,steel,18);k.cyl(g,.075,.075,.06,0,.28,0,trim,12);}
      if(threshold===5){g.position.set(-3.0,1.11,-5.15);k.box(g,.60,.33,.40,0,.22,0,steel);k.box(g,.49,.15,.035,0,.24,.22,0x437b91);}
      if(threshold===10){g.position.set(-5.7,1.6,-5.73);k.box(g,1.40,.12,.28,0,0,0,steel);for(let i=0;i<4;i++)k.cyl(g,.067,.060,.18,-.50+i*.32,.15,.01,0xe3f3f5,14);}
      if(threshold===18){g.position.set(-4.95,1.12,-5.10);k.box(g,.40,.38,.39,0,.20,0,steel);k.box(g,.32,.21,.025,0,.20,.22,0x4c7f90);}
      if(threshold===25){g.position.set(0,3.49,-4.89);board(g,k,'SPECIALTY COFFEE','BARISTA STUDIO',3.50,.42,0,0,0,'#176b8a');}
      if(threshold===40){g.position.set(4.75,.21,-3.9);k.box(g,.72,.77,.72,0,.39,0,trim);k.box(g,.81,.055,.82,0,.80,0,quartz);k.box(g,.54,.38,.47,0,1.025,0,steel);k.box(g,.43,.22,.03,0,1.04,.25,0x426e83);}
      if(threshold===45){g.position.set(2.8,1.11,-5.17);k.box(g,.72,.30,.46,0,.16,0,steel);k.box(g,.65,.16,.03,0,.18,.25,0x1f6583);for(let i=0;i<3;i++)k.box(g,.085,.055,.03,-.20+i*.2,.20,.28,0x78c5d6);}
      if(threshold===50){g.position.set(-.10,2.07,-5.69);k.box(g,2.35,.08,.34,0,0,0,steel);for(let j=0;j<6;j++){k.box(g,.25,.28,.22,-1.02+j*.41,.18,0,0x70b7c5);k.box(g,.20,.07,.022,-1.02+j*.41,.20,.12,0xf3f8f3);}}
      if(threshold===55){g.position.set(4.85,1.1,.64);k.box(g,1.0,.055,.6,0,.03,0,quartz);const glass=new THREE.MeshPhysicalMaterial({color:0xc1e6f6,opacity:.27,transparent:true,depthWrite:false,roughness:.15});k.box(g,1.0,.36,.03,0,.22,.30,glass,false);k.box(g,1.03,.03,.63,0,.43,0,glass,false);for(let i=0;i<3;i++)k.cyl(g,.075,.064,.19,-.29+i*.29,.14,0,0xffffff,16);}
      if(threshold===60){g.position.set(-5.72,2.30,-5.74);k.box(g,1.36,.09,.30,0,0,0,steel);for(let i=0;i<4;i++)k.box(g,.23,.26,.24,-.46+i*.3,.17,0,0x53a5bb);}
    }
    return {upgradeGroups,kioskMilestones};
  }
  for(const threshold of [2,5,10,18,25,40,60,85]){
    const g=new THREE.Group();g.name='kiosk_expansion_'+threshold;g.userData.upgradeThreshold=threshold;g.visible=false;
    if(threshold===2){g.position.set(-4.74,.20,-2.48);k.box(g,.53,.68,.65,0,.34,0,p.trim);k.box(g,.60,.11,.74,0,.74,0,C.cream);k.cyl(g,.11,.095,.28,0,.93,0,C.metal,12);}
    if(threshold===5){g.position.set(4.78,.2,-2.48);k.box(g,.93,.70,1.08,0,.35,0,p.trim);k.box(g,1.01,.11,1.15,0,.76,0,C.cream);k.box(g,.72,.38,.53,0,1.0,-.15,k.mat(0x98aba6,.32,.42));}
    if(threshold===10){g.position.set(4.8,.20,-2.48);for(const z of [-.61,.61])k.box(g,.13,2.35,.13,.46,1.18,z,streetMaterial('wood'));k.box(g,1.32,.16,1.55,.1,2.42,0,p.accent);board(g,k,'TAKE AWAY','',1.05,.32,.1,2.22,.80,'#3c6757');}
    if(threshold===18||threshold===40){
      const side=threshold===18?-1:1;g.position.set(side*5.35,.20,-1.55);
      k.box(g,1.55,.14,1.75,0,-.075,0,streetMaterial('wood',p.deck));
      k.box(g,1.31,.71,.73,0,.36,-.45,p.trim);
      k.box(g,1.40,.11,.82,0,.77,-.45,C.cream);
      for(const z of [-.73,.73])k.box(g,.13,2.24,.13,side*.64,1.14,z,p.trim);
      k.box(g,1.62,.15,1.91,0,2.35,0,p.accent);
      board(g,k,threshold===18?'PREP':'EXPRESS','EXTENSION',1.3,.40,0,2.34,.99,'#425e53');
    }
    if(threshold===60||threshold===85){
      g.position.set(threshold===60?-4.95:4.95,1.07,-4.28);
      k.box(g,1.45,.12,.47,0,.55,0,streetMaterial('wood',p.deck));
      k.box(g,1.45,.12,.47,0,1.12,0,streetMaterial('wood',p.deck));
      for(let i=0;i<4;i++){k.cyl(g,.09,.08,.20,-.48+i*.32,.72,0,C.cream,10);k.box(g,.17,.28,.28,-.48+i*.32,1.32,0,0xb6a17c);}
    }
    if(threshold===25){g.position.set(0,.2,-4.34);board(g,k,'SPECIALTY COFFEE','PREMIUM SERVICE',3.50,.52,0,3.84,.18,'#5b6353');}
    root.add(g);kioskMilestones.push(g);
  }
  return {upgradeGroups,kioskMilestones};
}
export function buildDetailedLocation(id,focusTier=1,branchName=null){
  const p=profiles[id];if(!p)throw new Error('Unknown detailed location: '+id);
  const k=kit(),root=new THREE.Group();root.name='location_'+id;
  const car=({cozy_cafe:cozy,airport_lounge:airport,rooftop_cafe:rooftop,beach_resort:beach})[id](k,root,p,focusTier,branchName);
  const trolley=groupAt(root,5.55,.07,-3.75);attachCafeModel(trolley,'trolley',1.5,null,Math.PI/2);
  const {upgradeGroups,kioskMilestones}=upgrades(k,root,p,id);
  const development=id==='cozy_cafe'?addCafeGrowth(root,focusTier):null;
  batchStreetScenery(root,new Set([car,root.userData.cozyExterior,development,...kioskMilestones,...Object.values(upgradeGroups).flat()]));
  return {root,car,upgradeGroups,kioskMilestones};
}
