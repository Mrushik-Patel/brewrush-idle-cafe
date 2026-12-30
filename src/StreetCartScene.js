import * as THREE from 'three';
import { streetMaterial, worldUV, leafCardMaterial } from './StreetMaterials.js';
import { attachCafeModel, attachFacadePart } from './RealCafeModels.js';

// An original, compact neighborhood built in world units. All materials and models
// are original procedural geometry with licensed offline photographic surface maps.
// The simulation still owns station levels, orders and payouts.
const PALETTE = { cream:0xf5e8d4, wood:0x9a663e, dark:0x503629, teal:0x437b75, green:0x6c9264, brick:0xba6850, brass:0xc89a53, pavement:0xd7c8b2, road:0x52595b };
const material = (color, roughness=.8, metalness=0) => roughness<.42 && metalness>=.25
  ? new THREE.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.42,clearcoatRoughness:.23})
  : new THREE.MeshStandardMaterial({color,roughness,metalness});
export function kit() {
  const mats = new Map();
  const mat=(c,r=.8,m=0)=>{const key=[c,r,m].join(':'); if(!mats.has(key))mats.set(key,material(c,r,m));return mats.get(key);};
  const box=(p,w,h,d,x,y,z,c,shadow=true)=>{const m=typeof c==='number'?mat(c):c;const geometry=worldUV(new THREE.BoxGeometry(w,h,d),m.userData.worldMeters);const o=new THREE.Mesh(geometry,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o;};
  const cyl=(p,r1,r2,h,x,y,z,c,n=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),typeof c==='number'?mat(c):c);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
  const sphere=(p,r,x,y,z,c)=>{const o=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(c));o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;};
  return {mat,box,cyl,sphere};
}
const surfaceCache=new Map();
function surfaceMaterial(color,style){
  if(style==='brick')return streetMaterial('brick',0xffffff);
  if(style==='roof')return streetMaterial('roof',0xe9cbb0);
  if(style==='wood')return streetMaterial('wood',0xf1dfbd);
  const key=color+':'+style;
  if(surfaceCache.has(key))return surfaceCache.get(key);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');const hex='#'+color.toString(16).padStart(6,'0');ctx.fillStyle=hex;ctx.fillRect(0,0,256,256);
  let seed=137;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<2000;i++){
    ctx.fillStyle=i%2?'rgba(255,255,255,.075)':'rgba(48,29,18,.055)';
    ctx.fillRect(rand()*256,rand()*256,1+rand()*2,1+rand()*2);
  }
  if(style==='brick'){
    ctx.strokeStyle='rgba(89,53,37,.28)';ctx.lineWidth=2;
    for(let y=0;y<256;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();for(let x=(y/25)%2?0:32;x<256;x+=64){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+25);ctx.stroke();}}
  }
  if(style==='roof'){
    ctx.strokeStyle='rgba(65,32,21,.28)';ctx.lineWidth=2;
    for(let y=0;y<256;y+=22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();for(let x=0;x<256;x+=30){ctx.beginPath();ctx.moveTo(x+(y/22%2)*15,y);ctx.lineTo(x+(y/22%2)*15,y+22);ctx.stroke();}}
    ctx.fillStyle='rgba(255,220,184,.13)';for(let y=2;y<256;y+=22)ctx.fillRect(0,y,256,2);
  }
  if(style==='wood'){for(let y=0;y<256;y+=16){ctx.fillStyle=y%32?'rgba(77,39,17,.12)':'rgba(255,228,182,.13)';ctx.fillRect(0,y,256,2);}}
  if(style==='glass'){
    const grad=ctx.createLinearGradient(0,0,256,256);grad.addColorStop(0,'rgba(224,247,238,.55)');grad.addColorStop(.38,'rgba(125,166,166,.30)');grad.addColorStop(1,'rgba(29,65,68,.36)');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
    ctx.save();ctx.translate(150,0);ctx.rotate(Math.PI/5);ctx.fillStyle='rgba(255,255,248,.22)';ctx.fillRect(0,-50,12,380);ctx.fillRect(19,-50,5,380);ctx.restore();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:style==='glass'?.13:.82,metalness:style==='glass'?.25:0,envMapIntensity:style==='glass'?1.2:0.65});
  mat.userData.sharedStreetAsset=true;surfaceCache.set(key,mat);return mat;
}
function signTexture(title,sub,bg='#355b55',fg='#fff1d5'){
  const c=document.createElement('canvas');c.width=768;c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#debd83';ctx.lineWidth=6;ctx.strokeRect(12,12,744,168);
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 58px Georgia, serif';ctx.fillText(title,384,sub?76:96,708);
  if(sub){ctx.font='bold 24px sans-serif';ctx.fillText(sub,384,135,700);}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:tex,roughness:.8,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.075});
}
export function board(p,k,title,sub,w,h,x,y,z,bg,fg){
  k.box(p,w+.12,h+.12,.13,x,y,z-.05,PALETTE.dark);
  return k.box(p,w,h,.025,x,y,z+.025,signTexture(title,sub,bg,fg),false);
}
export function windowFrame(p,k,x,y,z,w,h,frame=PALETTE.cream){
  const opening=new THREE.Group();opening.position.set(x,y-h/2,z);p.add(opening);
  const fallback=new THREE.Group();opening.add(fallback);
  k.box(fallback,w+.13,h+.13,.08,0,h/2,0,frame);
  k.box(fallback,w,h,.05,0,h/2,.058,surfaceMaterial(0x81a3a2,'glass'),false);
  k.box(fallback,.055,h,.065,0,h/2,.095,frame,false);
  k.box(fallback,w,.055,.065,0,h/2,.095,frame,false);
  k.box(fallback,w+.22,.08,.18,0,-.06,.07,frame,false);
  attachFacadePart(opening,w>=1.5?'window_centered_double_02':'window_centered_small_02',w+.13,h+.12,fallback);
}
function gableRoof(p,k,w,d,x,y,z,c){
  // A real pitched roof: two overlapping panels, ridge and end gables.
  const rise=.85, a=Math.atan2(rise,d/2);
  for(const s of [-1,1]){
    const panel=k.box(p,w+.28,.15,Math.hypot(d/2,rise)+.18,x,y+rise/2,z+s*d/4,surfaceMaterial(c,'roof'));
    panel.rotation.x=s*a;
  }
  const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(0,rise);shape.lineTo(d/2,0);shape.closePath();
  const geom=new THREE.ShapeGeometry(shape);
  for(const s of [-1,1]){const o=new THREE.Mesh(geom,k.mat(PALETTE.cream));o.rotation.y=s*Math.PI/2;o.position.set(x+s*w/2,y,z);p.add(o);}
  k.box(p,w+.38,.13,.17,x,y+rise,z,c);
}
export function building(root,k,{x,z,w=3.9,d=2.8,h=3.2,color=PALETTE.cream,trim=PALETTE.teal,name,sub,roof='flat',awning,windows=1}){
  const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
  k.box(g,w+.28,.22,d+.28,0,.11,0,0xb9ad99);
  const masonry=name==='URBAN ROAST'||name==='BEAN REPUBLIC'||name==='MAPLE HOUSE';
  k.box(g,w,h,d,0,.23+h/2,0,masonry?streetMaterial('brick',name==='BEAN REPUBLIC'?0xe3cfb6:0xffffff):surfaceMaterial(color,'stucco'));
  k.box(g,w+.08,.20,d+.08,0,.28,0,0xb2a18c);
  const front=d/2+.05;
  k.box(g,w+.13,.12,.18,0,2.12,front,trim);
  k.box(g,.18,h,.15,-w/2+.05,.23+h/2,front,trim);
  k.box(g,.18,h,.15,w/2-.05,.23+h/2,front,trim);
  const entry=new THREE.Group();entry.position.set(-w*.26,.20,front);g.add(entry);
  const fallbackDoor=new THREE.Group();entry.add(fallbackDoor);
  k.box(fallbackDoor,.95,1.83,.13,0,.92,0,trim);
  k.box(fallbackDoor,.68,1.02,.05,0,1.16,.086,0x97b8b2,false);
  k.box(fallbackDoor,.05,.26,.08,.32,.8,.12,PALETTE.brass,false);
  attachFacadePart(entry,'door_centered_small_01',.99,1.94,fallbackDoor);
  windowFrame(g,k,w*.19,1.13,front,w*.46,1.42,trim);
  if(name)board(g,k,name,sub,w*.87,.54,0,2.54,front+.09,'#394f49');
  if(awning){const a=k.box(g,w*.9,.10,.78,0,2.08,front+.38,awning);a.rotation.x=.22;for(let j=0;j<9;j++)k.box(g,w*.1,.17,.065,-w*.4+j*w*.1,1.94,front+.76,j%2?0xe2d8c4:awning);for(const x of [-w*.39,w*.39]){const brace=k.box(g,.055,.07,.78,x,1.99,front+.37,0x655e50);brace.rotation.x=.22;}}
  if(windows>1){for(const wx of [-w*.29,0,w*.29])windowFrame(g,k,wx,3.36,front,.69,.96,0xc9b79f);k.box(g,w+.12,.13,.20,0,2.99,front,0xc7b39d);}
  // Recessed plinth, signs on projecting cornices, a metal drainpipe.
  k.cyl(g,.033,.033,h,w/2-.13,.2+h/2,-d/2+.05,0x72675b,10);
  k.box(g,w+.18,.11,.12,0,h+.16,front,0xc1ad93);
  // Side facade is visible from the isometric camera, not a bare box.
  for(const zz of [-d*.26,d*.23]){
    const win=new THREE.Group();win.position.set(w/2+.03,1.5,zz);win.rotation.y=Math.PI/2;windowFrame(win,k,0,0,0,.8,1.1,trim);g.add(win);
  }
  // Corners and parapets show real construction detail, not bare blank walls.
  for(const xx of [-w/2+.15,w/2-.15])for(let yy=.48;yy<h;yy+=.46)k.box(g,.24,.19,.08,xx,yy,front+.012,0xd4c3a9,false);
  if(roof==='gable'){gableRoof(g,k,w,d,0,h+.24,0,0x9b5744);k.box(g,.31,.73,.35,-w*.29,h+.90,-d*.19,0xa96f54);k.box(g,.42,.11,.44,-w*.29,h+1.31,-d*.19,0x694732);}
  else {k.box(g,w+.32,.26,d+.30,0,h+.33,0,trim);k.box(g,w-.16,.08,d-.16,0,h+.48,0,0xbda993);k.box(g,w*.6,.34,.12,0,h+.63,-d/2+.04,trim);k.box(g,.73,.24,.58,w*.24,h+.63,-d*.15,0x948d7f);for(let i=0;i<3;i++)k.box(g,.60,.03,.045,w*.24,h+.77,-d*.15-.15+i*.15,0x6c726b,false);}
  return g;
}
function leafyCrown(p,x,y,z,s,seed=137,count=145){
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(.25*s,.31*s),leafCardMaterial(),count);
  const dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,zr=rand()*2-1,rr=Math.cbrt(rand());
    const ring=Math.sqrt(1-zr*zr)*rr;
    dummy.position.set(x+Math.cos(a)*ring*.86*s,y+zr*rr*.75*s,z+Math.sin(a)*ring*.72*s);
    dummy.rotation.set(rand()*Math.PI,rand()*Math.PI*2,rand()*Math.PI*2);
    const size=.60+rand()*.73;dummy.scale.setScalar(size);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
    leaves.setColorAt(i,new THREE.Color().setHSL(.23+rand()*.06,.11+rand()*.11,.69+rand()*.22));
  }
  leaves.castShadow=true;leaves.receiveShadow=true;p.add(leaves);return leaves;
}
function branch(p,k,a,b,r1,r2){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),direction=end.clone().sub(start);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,direction.length(),8),k.mat(0x756047,.94));
  m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());m.castShadow=true;p.add(m);
}
export function tree(p,k,x,z,s=1){
  branch(p,k,[x,.025,z],[x+.04*s,1.6*s,z],.135*s,.045*s);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;branch(p,k,[x,1.04*s,z],[x+Math.cos(a)*.52*s,1.80*s,z+Math.sin(a)*.43*s],.043*s,.012*s);}
  leafyCrown(p,x,1.94*s,z,s,Math.round((x+30)*53+(z+30)*117),470);
}
export function planter(p,k,x,z,w=1,d=.42){
  k.box(p,w,.38,d,x,.19,z,0xb66c48);k.box(p,w-.12,.07,d-.10,x,.405,z,0x574336);
  for(let i=0;i<3;i++){leafyCrown(p,x+(i-1)*w*.28,.60,z,.25,100+i*239,24);const flower=k.sphere(p,.055,x+(i-1)*w*.28,.81,z,i===1?0xe8b75b:0xe29268);flower.scale.set(1.3,.45,1.3);}
}
export function bench(p,k,x,z){
  for(const xx of [-.62,.62])k.box(p,.11,.46,.48,x+xx,.23,z,PALETTE.dark);
  for(let i=0;i<4;i++)k.box(p,1.65,.085,.12,x,.48,z+(i-1.5)*.135,streetMaterial('wood'));
  for(let i=0;i<3;i++)k.box(p,1.65,.09,.08,x,.65+i*.12,z-.23,streetMaterial('wood'));
}
export function lamp(p,k,x,z){
  k.cyl(p,.11,.16,.18,x,.09,z,PALETTE.dark);k.cyl(p,.045,.065,2.18,x,1.19,z,0x394743);
  k.box(p,.48,.07,.14,x+.19,2.26,z,0x394743);k.cyl(p,.19,.24,.13,x+.38,2.19,z,0x394743);
  k.sphere(p,.14,x+.38,2.06,z,0xffdba0);
}
function tileInstances(root,k){
  // World-scaled photo scan, continuous across the sidewalk. Real grout and
  // aggregate come from the maps rather than exaggerated individual cubes.
  k.box(root,20.15,.055,4.82,-1.45,.009,2.90,streetMaterial('paving'),false);
  for(let x=-12.1;x<8.5;x+=.65)k.box(root,.61,.16,.22,x,.04,5.22,0xb6b6aa);
}
function extrudeShape(p,shape,depth,bevel,material,x,y,z){
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:8});
  geometry.translate(0,0,-depth/2);const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;
}
export function vehicle(k,color){
  const g=new THREE.Group(), paint=k.mat(color,.24,.35);
  const shell=new THREE.Shape();shell.moveTo(-.96,.24);shell.lineTo(-.96,.46);shell.quadraticCurveTo(-.91,.56,-.73,.60);shell.lineTo(-.35,.65);shell.lineTo(.25,.65);shell.lineTo(.78,.53);shell.quadraticCurveTo(.98,.46,.99,.36);shell.lineTo(.99,.24);shell.closePath();
  extrudeShape(g,shell,.83,.045,paint,0,0,0);
  const cabin=new THREE.Shape();cabin.moveTo(-.68,.61);cabin.lineTo(-.42,.97);cabin.quadraticCurveTo(-.29,1.02,.15,1.01);cabin.lineTo(.52,.64);cabin.closePath();
  extrudeShape(g,cabin,.72,.035,k.mat(0x4f6266,.14,.32),0,0,0);
  k.box(g,.63,.045,.78,-.13,1.0,0,paint);
  for(const x of [-.57,.58])for(const z of [-.44,.44]){const w=k.cyl(g,.205,.205,.12,x,.225,z,0x252627,18);w.rotation.x=Math.PI/2;const hub=k.cyl(g,.11,.11,.14,x,.225,z,k.mat(0xc9c9c1,.32,.72),14);hub.rotation.x=Math.PI/2;const center=k.cyl(g,.044,.044,.15,x,.225,z,0x4f5150,10);center.rotation.x=Math.PI/2;}
  for(const z of [-.29,.29]){k.box(g,.045,.11,.21,1.01,.43,z,k.mat(0xffe5b2,.22,.15),false);k.box(g,.045,.10,.19,-.99,.44,z,0x923c30,false);k.box(g,.19,.07,.10,.28,.69,z*1.70,paint);}
  k.box(g,.06,.10,.58,1.0,.28,0,0x303737,false);k.box(g,.05,.10,.55,-.99,.27,0,0x303737,false);
  for(const z of [-.40,.40]){k.box(g,.15,.026,.035,-.12,.61,z,0xc9c5b9,false);k.box(g,.025,.35,.025,-.13,.80,z,0x383f40,false);}
  return g;
}

export function patioSet(k,x,z,index){
  const g=new THREE.Group();g.position.set(x,.045,z);
  const tone=index%2?0xb77851:0x668f7d;
  const fallback=new THREE.Group();g.add(fallback);
  k.cyl(fallback,.075,.15,.52,0,.26,0,PALETTE.dark);
  k.cyl(fallback,.53,.53,.085,0,.56,0,0xd4a46d,16);
  k.cyl(fallback,.12,.09,.13,-.12,.67,.04,PALETTE.cream,10);
  k.cyl(fallback,.10,.1,.025,-.12,.605,.04,0xf3e4ca,12);
  for(const side of [-1,1]){
    const chair=new THREE.Group();chair.position.x=side*.78;chair.rotation.y=-side*Math.PI/2;
    for(const xx of [-.18,.18])for(const zz of [-.18,.18])k.box(chair,.068,.32,.068,xx,.16,zz,PALETTE.dark);
    k.box(chair,.42,.075,.43,0,.35,0,tone);
    k.box(chair,.42,.08,.09,0,.61,-.20,PALETTE.wood);
    for(const xx of [-.16,0,.16])k.box(chair,.055,.28,.07,xx,.47,-.20,PALETTE.wood);
    fallback.add(chair);
  }
  if(index===2||index===5){
    k.cyl(g,.027,.04,1.68,0,.84,0,PALETTE.wood,8);
    const umbrella=new THREE.Mesh(new THREE.ConeGeometry(.90,.30,10),k.mat(tone));umbrella.position.y=1.76;umbrella.castShadow=true;umbrella.userData.windCloth=Array.from(umbrella.geometry.attributes.position.array);g.add(umbrella);
    k.cyl(g,.035,.035,.085,0,1.955,0,PALETTE.brass,8);
  }
  g.userData.seatAnchors=[{x:-.78,y:.39,z:0,heading:Math.PI/2},{x:.78,y:.39,z:0,heading:-Math.PI/2}];
  g.userData.seatBounds={minX:-1.0,maxX:1.0,minZ:-.55,maxZ:.55};
  g.userData.seatingReady=false;
  attachCafeModel(g,'bistro',1.85,fallback,index%2?Math.PI/2:0);
  return g;
}

function upgradeProps(root,k){
  const upgradeGroups={seating:[],decor:[],beans:[],machines:[]};
  const add=(type,threshold,g)=>{g.visible=false;g.userData.upgradeThreshold=threshold;root.add(g);upgradeGroups[type].push(g);};
  const seats=[[-8.95,1.13],[-7.06,.85],[-9.1,2.76],[-6.75,-.78],[6.66,.92],[8.0,.86]];
  seats.forEach(([x,z],i)=>add('seating',i+1,patioSet(k,x,z,i)));
  const decorSpots=[[-5.55,.55], [5.72,-1.55], [-8.1,-.08], [6.12,2.12], [-10.1,2.95], [4.78,-2.23], [-5.4,-2.32], [8.24,-.10], [-10.55,-1.30], [4.55,2.97]];
  decorSpots.forEach(([x,z],i)=>{
    const g=new THREE.Group();g.position.set(x,.045,z);
    if(i%3===0){k.cyl(g,.27,.20,.40,0,.20,0,0xc47d57,10);k.sphere(g,.36,0,.68,0,0x78a073);k.sphere(g,.16,.15,.88,0,0xa9bc74);}
    else planter(g,k,0,0,.68,.43);
    add('decor',i+1,g);
  });
  for(const [i,level] of [1,4,8,12,16,20].entries()){
    const g=new THREE.Group();g.position.set(-3.95+i*.39,.25,-4.0);
    k.box(g,.31,.36,.28,0,.18,0,0xbe9563); k.box(g,.31,.07,.28,0,.38,0,0x70543a); k.box(g,.17,.14,.025,0,.22,.15,0xf3e4c8,false);
    add('beans',level,g);
  }
  for(const [i,level] of [1,5,10,15].entries()){
    const g=new THREE.Group();g.position.set(2.32+i*.47,.22,-4.0);
    k.cyl(g,.15,.15,.44,0,.24,0,0x84948d,12);k.cyl(g,.18,.18,.08,0,.50,0,PALETTE.brass,12);
    const gauge=k.cyl(g,.085,.085,.05,0,.34,.17,0xe9d9b7,12);gauge.rotation.x=Math.PI/2;
    add('machines',level,g);
  }
  return upgradeGroups;
}

// Static scenery can be batched by material and shadow flags. Upgrades, moving
// cars and character meshes remain individual interactive scene objects.
export function batchStreetScenery(root, excluded){
  root.updateMatrixWorld(true);
  const rootInverse=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const batches=new Map();
  function visit(o){
    if(excluded.has(o)||o.userData.modelMount)return;
    if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent){
      const key=[o.material.uuid,o.castShadow,o.receiveShadow].join(':');
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(o);
    }
    for(const child of [...o.children])visit(child);
  }
  visit(root);
  for(const meshes of batches.values()){
    if(meshes.length<2)continue;
    const parts=meshes.map(m=>{
      const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(rootInverse,m.matrixWorld));return geo;
    });
    if(parts.some(g=>!g.attributes.normal||!g.attributes.uv)){parts.forEach(g=>g.dispose());continue;}
    let count=0;for(const g of parts)count+=g.attributes.position.count;
    const geometry=new THREE.BufferGeometry();
    for(const [attr,size] of [['position',3],['normal',3],['uv',2]]){
      const a=new Float32Array(count*size);let i=0;
      for(const g of parts){a.set(g.attributes[attr].array,i);i+=g.attributes[attr].array.length;}
      geometry.setAttribute(attr,new THREE.BufferAttribute(a,size));
    }
    geometry.computeBoundingSphere();
    const merged=new THREE.Mesh(geometry,meshes[0].material);
    merged.castShadow=meshes[0].castShadow;merged.receiveShadow=meshes[0].receiveShadow;
    root.add(merged);
    for(const m of meshes){m.parent.remove(m);m.geometry.dispose();}
    parts.forEach(g=>g.dispose());
  }
}

export function buildStreetCartScene(){
  const k=kit(),root=new THREE.Group();root.name='street_cart_diorama';
  // Bounded sculpted base: sidewalks, road intersection and rear garden.
  k.box(root,83,.26,70,0,-.22,0,streetMaterial('paving'),false);
  k.box(root,24.8,.14,18.6,0,-.06,1.75,streetMaterial('paving'),false);
  k.box(root,24.8,.08,6.5,0,.005,-4.15,streetMaterial('paving'),false);
  k.box(root,80,.09,3.55,0,-.015,7.04,streetMaterial('asphalt'),false);
  k.box(root,3.3,.095,54,10.37,-.012,2.6,streetMaterial('asphalt'),false);
  tileInstances(root,k);
  k.box(root,80,.10,.19,0,.022,5.21,0xb8b0a0);
  k.box(root,80,.13,.20,0,.018,8.91,0xb8b0a0);
  for(let x=-38;x<38;x+=2.45)k.box(root,1.12,.014,.07,x,.039,7.04,0xf6e1b1,false);
  for(let z=5.67;z<8.7;z+=.49)k.box(root,1.31,.017,.25,7.9,.041,z,0xf7e6c9,false);
  for(let x=9.02;x<11.9;x+=.47)k.box(root,.24,.016,1.20,x,.042,4.57,0xf7e6c9,false);

  // Open service kiosk: timber platform, full counter, storage, roof silhouette.
  k.box(root,9.45,.16,5.04,-.22,.083,-1.72,streetMaterial('wood'));
  k.box(root,9.18,.055,4.83,-.22,.184,-1.72,streetMaterial('wood',0xf9e0ba),false);
  // Low counter with timber slats and pale stone ledge, keeping the workstations visible.
  k.box(root,8.96,.74,.76,-.22,.55,.63,streetMaterial('wood',0x648178));
  for(let i=0;i<19;i++)k.box(root,.32,.55,.035,-4.44+i*.47,.56,1.025,streetMaterial('wood',0x74958c),false);
  k.box(root,9.12,.12,.96,-.22,.98,.63,streetMaterial('wood',0xe9d3b0));
  k.box(root,9.15,.035,.99,-.22,1.06,.63,streetMaterial('wood',0xf8e6c4));
  k.box(root,9.05,.12,.80,-.22,.22,.63,PALETTE.dark);
  // Rear cupboards, timber braces and a roof over the storage strip. Cutaway keeps play visible.
  k.box(root,8.98,1.10,.19,-.22,.75,-4.17,PALETTE.cream);
  for(const x of [-4.63,4.19]){k.box(root,.17,2.82,.17,x,1.62,-4.11,PALETTE.dark);k.box(root,.17,2.82,.17,x,1.62,-2.73,PALETTE.dark);}
  k.box(root,9.4,.14,.19,-.22,2.94,-2.71,PALETTE.dark);
  const roof=k.box(root,9.52,.15,1.55,-.22,3.05,-3.43,surfaceMaterial(PALETTE.brick,'roof'));roof.rotation.x=.10;
  for(let i=0;i<12;i++)k.box(root,.045,.065,1.6,-4.55+i*.79,3.12,-3.43,0xa56d50,false).rotation.x=.1;
  k.box(root,9.58,.27,.14,-.22,2.95,-2.60,PALETTE.cream);
  board(root,k,'BREWRUSH','COFFEE CART',4.08,.79,-.22,3.46,-2.51,'#365e54');
  // The roof front fascia is a cream-and-terracotta canvas valance.
  for(let i=0;i<18;i++)k.box(root,.51,.22,.10,-4.53+i*.51,2.87,-2.50,i%2?0xeedbbf:0xc87051,false);
  // Cart wheels and corner caps make the platform read as a purpose-built kiosk.
  for(const x of [-4.42,3.98]){const wheel=k.cyl(root,.27,.27,.15,x,.24,1.10,0x45382f,14);wheel.rotation.x=Math.PI/2;const hub=k.cyl(root,.105,.105,.17,x,.24,1.11,PALETTE.brass,12);hub.rotation.x=Math.PI/2;}
  k.box(root,.20,.85,.83,-4.77,.56,.62,PALETTE.wood);k.box(root,.20,.85,.83,4.33,.56,.62,PALETTE.wood);
  board(root,k,'ORDER','',1.05,.36,-2.80,.66,1.065,'#36625b');
  board(root,k,'PICKUP','',1.05,.36,3.0,.66,1.065,'#36625b');
  // Menu at the left end, separate from the upgrade stations and customer path.
  board(root,k,'COFFEE','FRESHLY BREWED',1.35,.88,-4.18,2.1,-3.99,'#44382c');
  const shelf=k.box(root,1.00,.10,.31,3.51,2.05,-4.0,streetMaterial('wood'));
  for(const x of [-3.5,-.25,3.0]){k.cyl(root,.018,.018,.35,x,2.75,-3.0,0x3d3831,8);const shade=k.cyl(root,.09,.22,.16,x,2.48,-3.0,k.mat(0x385b52,.35,.4),14);k.sphere(root,.10,x,2.40,-3.0,0xffdf9f);}
  for(let i=0;i<3;i++)k.cyl(root,.095,.08,.22,3.18+i*.31,2.21,-3.98,PALETTE.cream,10);
  // Storage sacks and crates outside the staff aisle.
  for(const [x,z] of [[-4.81,-3.1],[4.48,-3.1]]){k.box(root,.52,.43,.59,x,.44,z,PALETTE.wood);k.box(root,.55,.09,.62,x,.69,z,0x61432d);}
  // Register, cup sleeves, tip jar and pastry presentation on main service counter.
  k.box(root,.57,.23,.39,-1.1,1.15,.61,0x413a32);k.box(root,.37,.13,.04,-1.1,1.30,.80,0x9cc1ad,false);
  k.cyl(root,.105,.105,.29,-.42,1.19,.71,k.mat(0xdbe5dd,.25),10);
  for(let i=0;i<3;i++)k.cyl(root,.10,.076,.24,2.9+i*.25,1.16,.55,0xffeed5,10);
  k.box(root,1.28,.09,.51,1.42,1.10,.62,PALETTE.wood);
  // Display has its own frame and baked goods; doesn't masquerade as an unlocked station.
  for(let i=0;i<4;i++){const bun=new THREE.Mesh(new THREE.TorusGeometry(.095,.041,8,18,Math.PI*1.45),k.mat(0xc88a42,.68));bun.position.set(1.0+i*.27,1.20,.64);bun.rotation.x=Math.PI/2;bun.castShadow=true;root.add(bun);}
  const glass=new THREE.MeshPhysicalMaterial({color:0xc5dfdc,transparent:true,opacity:.18,roughness:.09,metalness:.08,depthWrite:false});
  k.box(root,1.30,.025,.56,1.42,1.43,.62,glass,false);k.box(root,1.30,.34,.018,1.42,1.265,.90,glass,false);
  for(const x of [.78,2.06]){k.box(root,.018,.34,.54,x,1.265,.62,glass,false);for(const z of [.36,.89])k.box(root,.036,.35,.035,x,1.265,z,0x9ca6a0,false);}
  for(const z of [.36,.89])k.box(root,1.3,.033,.035,1.42,1.43,z,0xa4aaa3,false);
  k.box(root,.37,.045,.27,4.05,1.07,.64,0xf0e6c9);
  // Queue and pickup painted directly on paving; open pedestrian aisle at z=4.35.
  for(let i=0;i<5;i++)k.box(root,.74,.014,.055,-2.4+i*1.15,.057,1.54,0xbf9c66,false);
  planter(root,k,-5.2,-.4,.78,.57);planter(root,k,4.83,-.45,.78,.57);
  bench(root,k,-6.8,3.03);lamp(root,k,-5.65,4.8);lamp(root,k,5.6,4.8);
  k.cyl(root,.19,.20,.63,5.1,.36,4.86,0x607b68,10);k.cyl(root,.23,.23,.09,5.1,.71,4.86,0x3c5549,10);
  // Neighbor businesses have distinct architecture; keep all behind/aside the cart.
  building(root,k,{x:-8.1,z:-3.24,w:3.5,h:3.12,d:2.9,color:0xe8c9a3,trim:0x548078,name:'SUNRISE',sub:'BAKERY',roof:'gable',awning:0xbf704e});
  building(root,k,{x:-4.9,z:-6.02,w:3.92,h:4.23,d:2.65,color:0xe0ddca,trim:0x566f8a,name:'BEAN REPUBLIC',sub:'ESPRESSO BAR',windows:2});
  building(root,k,{x:.14,z:-6.3,w:4.8,h:3.05,d:2.65,color:0xd39d7f,trim:0x654636,name:'URBAN ROAST',sub:'COFFEE HOUSE',roof:'gable',awning:0x659074});
  building(root,k,{x:5.8,z:-5.55,w:3.7,h:3.38,d:2.9,color:0xe8dfcc,trim:0x678b58,name:'FRESH MART',sub:'NEIGHBORHOOD SHOP',awning:0xd8aa69});
  building(root,k,{x:10.35,z:-5.92,w:3.45,h:4.45,d:2.65,color:0xf0d4a7,trim:0x966f4c,name:'MAPLE HOUSE',sub:'RESIDENCES',roof:'gable',windows:2});
  // Far corner park: grass, path, ornamental trees and bench.
  k.box(root,15.2,.12,6.0,-5.2,.025,12.0,streetMaterial('grass'));
  k.box(root,13.0,.025,1.3,-5.2,.098,10.27,streetMaterial('paving'),false);
  tree(root,k,-10.5,9.65,.92);tree(root,k,-6.3,10.55,.80);bench(root,k,-8.4,9.52);
  tree(root,k,-10.7,.0,1.04);tree(root,k,6.9,-.92,.9);tree(root,k,8.1,-6.0,.76);
  planter(root,k,7.0,2.2,1.2,.48);bench(root,k,7.0,3.55);
  // Background blocks and a continuous road add believable city depth without changing play.
  building(root,k,{x:-13.8,z:-6.85,w:4.7,h:4.6,d:3.5,color:0xc5c9c3,trim:0x6b7166,name:'WEST END',sub:'APARTMENTS',windows:2});
  building(root,k,{x:14.1,z:-6.85,w:4.3,h:4.0,d:3.4,color:0xd8c6a8,trim:0x5a6052,name:'PARKSIDE',sub:'BOOKSHOP',roof:'gable',windows:2});
  for(const [x,z] of [[-15.3,-2],[-13.5,2],[13.6,2.9],[-11.5,12],[2.5,11.7]])tree(root,k,x,z,1.08);
  // Continue the background street behind the first row rather than exposing the edge.
  k.box(root,50,.065,3.8,0,-.015,-10.2,streetMaterial('asphalt'),false);
  for(let x=-25;x<25;x+=2.6)k.box(root,1.3,.014,.07,x,.027,-10.2,0xe2d9bb,false);
  for(const [i,x] of [-18,-12,-6,0,6,12,18].entries()){
    const h=4.5+(i%3)*1.05, w=5.0, d=4.1;
    building(root,k,{x,z:-16,w,d,h,color:[0xbcc1bc,0xd5cbb8,0xc1b3a1][i%3],trim:[0x686d63,0x677c83,0x8c7762][i%3],roof:i%2?'gable':'flat',windows:2});
  }

  const parked=vehicle(k,0x355c66);parked.rotation.y=Math.PI/2;parked.position.set(11.3,.04,1.5);root.add(parked);
  const car=vehicle(k,0xc57351);car.position.set(-12,.06,7.85);root.add(car);
  const trolley=new THREE.Group();trolley.position.set(5.35,.04,-3.50);root.add(trolley);attachCafeModel(trolley,'trolley',1.40,null,Math.PI/2);
  const upgradeGroups=upgradeProps(root,k);
  const kioskMilestones=[];
  for(const level of [2,5,10,18,25,40,60,85]){
    const g=new THREE.Group();g.name='kiosk_expansion_'+level;g.visible=false;g.userData.upgradeThreshold=level;
    if(level===2){g.position.set(-4.40,.21,-2.55);k.box(g,.46,.68,.55,0,.34,0,PALETTE.wood);k.box(g,.52,.09,.62,0,.72,0,PALETTE.cream);k.cyl(g,.10,.07,.25,0,.90,0,0xb7c2b8);}
    if(level===5){g.position.set(4.58,.20,-2.55);k.box(g,1.12,.16,1.30,0,-.10,0,PALETTE.wood);k.box(g,1.15,.045,1.34,0,-.005,0,0xd3a774);k.box(g,.72,.65,1.08,0,.32,0,PALETTE.teal);k.box(g,.80,.12,1.18,0,.71,0,PALETTE.cream);k.box(g,.65,.28,.40,0,.93,-.25,0x738b81);}
    if(level===10){g.position.set(4.58,.20,-2.63);for(const z of [-.63,.63])k.box(g,.11,2.38,.11,.43,1.19,z,PALETTE.dark);const aw=k.box(g,1.26,.12,1.57,.1,2.39,0,surfaceMaterial(PALETTE.brick,'roof'));aw.rotation.z=-.10;board(g,k,'TAKEAWAY','',1.16,.38,.08,2.21,.77,'#3b695e');}
    if(level===18){
      g.position.set(-5.42,.20,-2.45);
      k.box(g,1.83,.15,2.10,0,-.085,0,streetMaterial('wood'));
      k.box(g,1.48,.75,.71,0,.39,-.60,streetMaterial('wood',0x648178));
      k.box(g,1.58,.12,.79,0,.82,-.60,0xf3e2c6);
      for(const z of [-.9,.9])k.box(g,.15,2.45,.15,-.72,1.25,z,PALETTE.dark);
      k.box(g,1.85,.13,2.18,-.10,2.53,0,streetMaterial('roof'));
      board(g,k,'PREP','EXTENSION',1.32,.40,-.1,2.56,1.13,'#375e50');
    }
    if(level===40){
      g.position.set(5.45,.20,-2.45);
      k.box(g,1.73,.15,2.35,0,-.075,0,streetMaterial('wood'));
      k.box(g,1.45,.73,.64,0,.36,.58,streetMaterial('wood',0x6b8b7a));k.box(g,1.56,.10,.72,0,.78,.58,PALETTE.cream);
      for(const z of [-.94,.94])k.box(g,.11,2.42,.11,.69,1.21,z,PALETTE.dark);
      k.box(g,1.85,.16,2.40,0,2.48,0,streetMaterial('roof'));
      board(g,k,'PICKUP','EXPRESS',1.35,.38,0,2.46,1.25,'#36645b');
    }
    if(level===60||level===85){
      g.position.set(level===60?-5.48:5.40,.20,-3.1);
      k.box(g,1.44,.11,.72,0,1.40,-.53,streetMaterial('wood'));
      for(let i=0;i<4;i++)k.cyl(g,.09,.08,.20,-.53+i*.35,1.55,-.53,PALETTE.cream,10);
      k.box(g,1.48,.11,.72,0,2.0,-.53,streetMaterial('wood'));
      for(let i=0;i<4;i++)k.box(g,.24,.28,.28,-.53+i*.35,2.20,-.53,0xc4ab79);
    }
    if(level===25){g.position.set(-.22,.20,-4.23);for(const x of [-3.9,3.9])k.box(g,.17,.81,.19,x,3.08,0,PALETTE.wood);k.box(g,8.24,.15,.32,0,3.53,0,PALETTE.brass);k.box(g,9.12,.20,.79,0,3.66,-.25,streetMaterial('roof'));board(g,k,'SPECIALTY COFFEE','BREWRUSH',3.55,.65,0,3.99,.17,'#6a4d32');}
    root.add(g);kioskMilestones.push(g);
  }
  batchStreetScenery(root,new Set([car,...kioskMilestones,...Object.values(upgradeGroups).flat()]));
  return {root,car,upgradeGroups,kioskMilestones};
}

export function buildStreetStation(st,makeCup){
  const k=kit(),g=new THREE.Group();g.name='street_station_'+st.id;g.position.set(st.pos.x,.20,st.pos.z);
  const base=k.box(g,1.48,.73,.92,0,.365,0,streetMaterial('wood',0x698074));
  // Actual empty counter, not a floating locked pad. Drawers are integrated in the cabinet.
  const drawer=k.box(g,1.30,.54,.05,0,.35,.485,streetMaterial('wood',0x829d90),false);
  const handle=k.box(g,.42,.06,.08,0,.58,.53,PALETTE.brass,false);
  const top=k.box(g,1.58,.09,1.02,0,.78,0,streetMaterial('wood',0xf5e4c3));
  const machine=new THREE.Group();g.add(machine);
  const silver=k.mat(0xcbd2d0,.22,.81),dark=0x303330;
  if(st.id==='espresso'){
    const body=new THREE.Shape();body.moveTo(-.50,-.21);body.lineTo(-.50,.18);body.quadraticCurveTo(-.50,.24,-.40,.24);body.lineTo(.40,.24);body.quadraticCurveTo(.50,.24,.50,.16);body.lineTo(.50,-.21);body.closePath();extrudeShape(machine,body,.62,.035,silver,0,1.18,-.025);
    k.box(machine,.94,.36,.055,0,1.1,.345,k.mat(0x455d5b,.30,.5));
    k.box(machine,1.15,.09,.72,0,1.47,-.02,silver);
    k.box(machine,1.03,.075,.58,0,.86,.16,dark);
    k.box(machine,.73,.24,.07,0,1.15,.395,dark);
    for(let i=0;i<6;i++)k.box(machine,.075,.025,.024,-.25+i*.097,1.32,.406,0x8dada1,false);
    for(let i=0;i<7;i++)k.box(machine,.035,.018,.47,-.43+i*.13,.91,.22,silver,false);
    const gauge=k.cyl(machine,.087,.087,.035,-.39,1.38,.37,k.mat(0xe3e2d9,.43),18);gauge.rotation.x=Math.PI/2;
    k.box(machine,.012,.071,.012,-.39,1.38,.397,0x362923,false).rotation.z=.65;
    const steamCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.48,1.29,.31),new THREE.Vector3(.56,1.12,.39),new THREE.Vector3(.58,.91,.44)]);const wand=new THREE.Mesh(new THREE.TubeGeometry(steamCurve,9,.023,7,false),silver);machine.add(wand);
    for(const x of [-.22]){k.cyl(machine,.10,.1,.09,x,1.05,.45,silver,10);k.box(machine,.06,.06,.27,x,1.05,.58,dark);const cup=makeCup(0xffeed9,0x508879);cup.scale.setScalar(.74);cup.position.set(x,.94,.42);machine.add(cup);}
    for(const x of [-.36,0,.36])k.cyl(machine,.085,.085,.13,x,1.58,-.12,0xffecce,10);
    k.cyl(machine,.13,.17,.22,-.61,.95,-.12,dark,10);
    k.cyl(machine,.13,.075,.24,-.61,1.18,-.12,0x86664d,10);
  }else if(st.id==='iced_latte'||st.id==='frappe'){
    k.box(machine,.7,.18,.61,0,.94,.02,st.color);k.cyl(machine,.24,.16,.49,0,1.30,.02,k.mat(0xbad9d4,.28),10);k.cyl(machine,.26,.26,.07,0,1.57,.02,dark,10);
    k.box(machine,.32,.22,.46,.51,.94,-.08,0x7faeac);
  }else if(st.id==='croissant'||st.id==='desserts'){
    k.box(machine,1.04,.57,.62,0,1.14,0,st.color);k.box(machine,.85,.37,.055,0,1.12,.34,0x493f36);
    for(let x=-.29;x<=.3;x+=.29){const bun=k.sphere(machine,.105,x,1.10,.38,0xe4b56c);bun.scale.set(1.2,.64,.75);}
    k.box(machine,.45,.06,.1,0,1.39,.39,silver);
  }else{
    k.box(machine,.86,.14,.67,0,.91,.01,dark);k.cyl(machine,.23,.12,.16,-.24,1.08,.12,0x658c60);k.cyl(machine,.115,.12,.39,.27,1.17,-.04,0xd9cb9f);k.cyl(machine,.12,.12,.06,.27,1.40,-.04,0x4b7053);
  }
  const trim=new THREE.Group();g.add(trim);
  if(st.id==='espresso'){
    k.cyl(trim,.10,.10,.09,.22,1.05,.45,silver,10);k.box(trim,.06,.06,.27,.22,1.05,.58,dark);
    const cup=makeCup(0xffeed9,0x508879);cup.scale.setScalar(.74);cup.position.set(.22,.94,.42);trim.add(cup);
    const gauge=k.cyl(trim,.10,.10,.06,.40,1.37,.35,0xece6d7,12);gauge.rotation.x=Math.PI/2;
  }else{k.box(trim,.39,.38,.47,.46,1.02,-.12,st.accent);k.box(trim,.42,.07,.49,.46,1.24,-.12,silver);}
  trim.visible=false;
  const tier2=new THREE.Group();g.add(tier2);
  k.box(tier2,1.18,.14,.72,0,1.57,-.03,silver);
  k.box(tier2,.45,.19,.055,0,1.48,.39,0x283a36);k.box(tier2,.28,.08,.035,0,1.48,.43,0x89c2a9,false);
  for(const x of [-.34,.34])k.cyl(tier2,.073,.073,.06,x,1.45,.41,PALETTE.brass,10).rotation.x=Math.PI/2;
  tier2.visible=false;
  const crown=new THREE.Group();g.add(crown);k.box(crown,1.20,.13,.06,0,.60,.534,PALETTE.brass,false);k.box(crown,.25,.22,.38,-.57,1.65,-.11,0x3b5f55);crown.visible=false;
  const led=k.sphere(g,.052,.53,1.18,.35,0x4ade80);led.material=new THREE.MeshBasicMaterial({color:0x4ade80});
  const readyCup=makeCup(0xfff7e5,st.accent);readyCup.position.set(.52,.98,.38);readyCup.visible=false;g.add(readyCup);
  const lockPad=new THREE.Group();g.add(lockPad);
  // An unused station is an empty planned work area, not a pre-built cabinet.
  for(const x of [-.72,.72])k.box(lockPad,.035,.013,.92,x,.025,0,0xb8a17e,false);
  for(const z of [-.44,.44])k.box(lockPad,1.42,.013,.035,0,.025,z,0xb8a17e,false);
  const hitBox=new THREE.Mesh(new THREE.BoxGeometry(1.62,1.76,1.16),new THREE.MeshBasicMaterial({visible:false}));hitBox.position.y=.85;hitBox.userData={type:'station',stationId:st.id};g.add(hitBox);
  g.userData={stationId:st.id,base,drawer,handle,top,machine,trim,crown,led,readyCup,lockPad,tier2,street:true,bounce:0};
  return {group:g,hitBox};
}

// Reusable, styled cabinetry maintains the station IDs and tappable geometry
// while upgraded venues use different real-world furnishings.
const stationFinishCache=new Map();
export function finishDetailedStation(group,locationId){
  if(!stationFinishCache.has(locationId)){
    const solid=(color,roughness=.5,metalness=.12)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const finishes={
      street_cart:[streetMaterial('wood',0x698074),streetMaterial('wood',0x829d90),streetMaterial('wood',0xf5e4c3),solid(0xc89a53,.4,.5)],
      cozy_cafe:[streetMaterial('wood',0x597a6c),solid(0x4c7366,.62),solid(0xece2d0,.32,.05),solid(0xad8b56,.38,.55)],
      airport_lounge:[solid(0x8ca5ae,.31,.5),solid(0xb8c8ca,.26,.65),solid(0xe4e6dc,.32,.12),solid(0x647d82,.25,.65)],
      rooftop_cafe:[streetMaterial('wood',0x454f49),solid(0x536c61,.55),solid(0xb5b6ad,.30,.16),solid(0xc7a870,.35,.6)],
      beach_resort:[streetMaterial('wood',0xd0a775),streetMaterial('wood',0xd9b991),solid(0xf1e1c6,.41,.04),solid(0x9e845b,.4,.35)]
    };
    for(const [id,finish] of Object.entries(finishes))stationFinishCache.set(id,finish);
  }
  const [body,drawer,top,handle]=stationFinishCache.get(locationId);
  group.userData.base.material=body;group.userData.drawer.material=drawer;group.userData.top.material=top;group.userData.handle.material=handle;
}
