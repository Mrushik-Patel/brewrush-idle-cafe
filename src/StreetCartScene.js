import * as THREE from 'three';

// An original, compact neighborhood built in world units. All materials and models
// are procedural; the simulation still owns station levels, orders and payouts.
const PALETTE = { cream:0xf5e8d4, wood:0x9a663e, dark:0x503629, teal:0x437b75, green:0x6c9264, brick:0xba6850, brass:0xc89a53, pavement:0xd7c8b2, road:0x52595b };
const material = (color, roughness=.8, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
function kit() {
  const mats = new Map();
  const mat=(c,r=.8,m=0)=>{const key=[c,r,m].join(':'); if(!mats.has(key))mats.set(key,material(c,r,m));return mats.get(key);};
  const box=(p,w,h,d,x,y,z,c,shadow=true)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o;};
  const cyl=(p,r1,r2,h,x,y,z,c,n=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),typeof c==='number'?mat(c):c);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
  const sphere=(p,r,x,y,z,c)=>{const o=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(c));o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;};
  return {mat,box,cyl,sphere};
}
const surfaceCache=new Map();
function surfaceMaterial(color,style){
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
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:style==='glass'?.25:.82,metalness:style==='glass'?.12:0});
  surfaceCache.set(key,mat);return mat;
}
function signTexture(title,sub,bg='#355b55',fg='#fff1d5'){
  const c=document.createElement('canvas');c.width=768;c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#debd83';ctx.lineWidth=6;ctx.strokeRect(12,12,744,168);
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 58px Georgia, serif';ctx.fillText(title,384,sub?76:96,708);
  if(sub){ctx.font='bold 24px sans-serif';ctx.fillText(sub,384,135,700);}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:tex,roughness:.8});
}
function board(p,k,title,sub,w,h,x,y,z,bg,fg){
  k.box(p,w+.12,h+.12,.13,x,y,z-.05,PALETTE.dark);
  return k.box(p,w,h,.025,x,y,z+.025,signTexture(title,sub,bg,fg),false);
}
function windowFrame(p,k,x,y,z,w,h,frame=PALETTE.cream){
  k.box(p,w+.13,h+.13,.08,x,y,z,frame);
  k.box(p,w,h,.05,x,y,z+.058,surfaceMaterial(0x81a3a2,'glass'),false);
  k.box(p,.055,h,.065,x,y,z+.095,frame,false);
  k.box(p,w,.055,.065,x,y,z+.095,frame,false);
  k.box(p,w+.22,.08,.18,x,y-h/2-.06,z+.07,frame,false);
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
function building(root,k,{x,z,w=3.9,d=2.8,h=3.2,color=PALETTE.cream,trim=PALETTE.teal,name,sub,roof='flat',awning,windows=1}){
  const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
  k.box(g,w+.28,.22,d+.28,0,.11,0,0xb9ad99);
  k.box(g,w,h,d,0,.23+h/2,0,surfaceMaterial(color,name==='URBAN ROAST'?'brick':'stucco'));
  k.box(g,w+.08,.20,d+.08,0,.28,0,0xb2a18c);
  const front=d/2+.05;
  k.box(g,w+.13,.12,.18,0,2.12,front,trim);
  k.box(g,.18,h,.15,-w/2+.05,.23+h/2,front,trim);
  k.box(g,.18,h,.15,w/2-.05,.23+h/2,front,trim);
  k.box(g,.95,1.83,.13,-w*.26,1.12,front,trim);
  k.box(g,.68,1.02,.05,-w*.26,1.36,front+.086,0x97b8b2,false);
  k.box(g,.05,.26,.08,-w*.26+.32,1.0,front+.12,PALETTE.brass,false);
  windowFrame(g,k,w*.19,1.13,front,w*.46,1.42,trim);
  if(name)board(g,k,name,sub,w*.87,.54,0,2.54,front+.09,'#394f49');
  if(awning){const a=k.box(g,w*.9,.12,.72,0,2.08,front+.35,awning);a.rotation.x=.18;k.box(g,w*.9,.17,.07,0,1.94,front+.7,awning);}
  if(windows>1){for(const wx of [-w*.26,w*.26])windowFrame(g,k,wx,3.36,front,.76,.87,trim);}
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
function tree(p,k,x,z,s=1){
  k.cyl(p,.095*s,.15*s,1.3*s,x,.65*s,z,0x765039);
  for(const [dx,dy,dz,r,c] of [[0,1.52,0,.70,0x6e9b68],[.36,1.75,.1,.52,0x84ae74],[-.3,1.77,-.15,.50,0x5d8c60]])k.sphere(p,r*s,x+dx*s,dy*s,z+dz*s,c);
}
function planter(p,k,x,z,w=1,d=.42){
  k.box(p,w,.38,d,x,.19,z,0xb66c48);k.box(p,w-.12,.07,d-.10,x,.405,z,0x574336);
  for(let i=0;i<3;i++){k.sphere(p,.19,x+(i-1)*w*.28,.6,z,0x638e60);k.sphere(p,.095,x+(i-1)*w*.28,.76,z, i===1?0xe8b75b:0xe29268);}
}
function bench(p,k,x,z){
  for(const xx of [-.62,.62])k.box(p,.11,.46,.48,x+xx,.23,z,PALETTE.dark);
  for(let i=0;i<4;i++)k.box(p,1.65,.085,.12,x,.48,z+(i-1.5)*.135,PALETTE.wood);
  for(let i=0;i<3;i++)k.box(p,1.65,.09,.08,x,.65+i*.12,z-.23,PALETTE.wood);
}
function lamp(p,k,x,z){
  k.cyl(p,.11,.16,.18,x,.09,z,PALETTE.dark);k.cyl(p,.045,.065,2.18,x,1.19,z,0x394743);
  k.box(p,.48,.07,.14,x+.19,2.26,z,0x394743);k.cyl(p,.19,.24,.13,x+.38,2.19,z,0x394743);
  k.sphere(p,.14,x+.38,2.06,z,0xffdba0);
}
function tileInstances(root,k){
  // A single instanced paving mesh, not hundreds of individual draw calls.
  const tiles=new THREE.InstancedMesh(new THREE.BoxGeometry(.96,.055,.57),k.mat(0xffffff), 20*8);
  const d=new THREE.Object3D();let i=0;
  for(let row=0;row<8;row++)for(let col=0;col<20;col++){
    d.position.set(-11+col+(row%2?.25:0),.009,.83+row*.60);d.updateMatrix();tiles.setMatrixAt(i,d.matrix);
    tiles.setColorAt(i,new THREE.Color([0xe3d4c0,0xecdeca,0xddcbb6][(col*7+row*3)%3]));i++;
  }
  tiles.receiveShadow=true;root.add(tiles);
}
function vehicle(k,color){
  const g=new THREE.Group();k.box(g,1.65,.43,.86,0,.40,0,color);k.box(g,.84,.36,.78,-.11,.78,0,0xa0beb9);
  k.box(g,.88,.09,.84,-.1,1.0,0,color);
  for(const x of [-.55,.55])for(const z of [-.43,.43]){const w=k.cyl(g,.17,.17,.13,x,.22,z,0x343636,10);w.rotation.x=Math.PI/2;const hub=k.cyl(g,.075,.075,.14,x,.22,z,0xd3c7b6,10);hub.rotation.x=Math.PI/2;}
  for(const z of [-.27,.27])k.box(g,.05,.12,.19,.84,.42,z,0xffe2a2,false);
  return g;
}

function patioSet(k,x,z,index){
  const g=new THREE.Group();g.position.set(x,.045,z);
  const tone=index%2?0xb77851:0x668f7d;
  k.cyl(g,.075,.15,.52,0,.26,0,PALETTE.dark);
  k.cyl(g,.53,.53,.085,0,.56,0,0xd4a46d,16);
  k.cyl(g,.12,.09,.13,-.12,.67,.04,PALETTE.cream,10);
  k.cyl(g,.10,.1,.025,-.12,.605,.04,0xf3e4ca,12);
  for(const side of [-1,1]){
    const chair=new THREE.Group();chair.position.x=side*.78;chair.rotation.y=side*Math.PI/2;
    for(const xx of [-.18,.18])for(const zz of [-.18,.18])k.box(chair,.068,.32,.068,xx,.16,zz,PALETTE.dark);
    k.box(chair,.42,.075,.43,0,.35,0,tone);
    k.box(chair,.42,.08,.09,0,.61,-.20,PALETTE.wood);
    for(const xx of [-.16,0,.16])k.box(chair,.055,.28,.07,xx,.47,-.20,PALETTE.wood);
    g.add(chair);
  }
  if(index===2||index===5){
    k.cyl(g,.027,.04,1.68,0,.84,0,PALETTE.wood,8);
    const umbrella=new THREE.Mesh(new THREE.ConeGeometry(.90,.30,10),k.mat(tone));umbrella.position.y=1.76;umbrella.castShadow=true;g.add(umbrella);
    k.cyl(g,.035,.035,.085,0,1.955,0,PALETTE.brass,8);
  }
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

export function buildStreetCartScene(){
  const k=kit(),root=new THREE.Group();root.name='street_cart_diorama';
  // Bounded sculpted base: sidewalks, road intersection and rear garden.
  k.box(root,25,.64,18.8,0,-.40,1.75,0x817261);
  k.box(root,24.8,.14,18.6,0,-.06,1.75,0xc4bda3);
  k.box(root,24.8,.08,6.5,0,.005,-4.15,0xd7cbb6);
  k.box(root,24.8,.09,3.55,0,-.015,7.04,PALETTE.road);
  k.box(root,3.3,.09,9.0,10.37,-.012,.76,PALETTE.road);
  tileInstances(root,k);
  k.box(root,24.8,.18,.21,0,.035,5.21,0xb8b0a0);
  k.box(root,24.8,.13,.20,0,.018,8.91,0xb8b0a0);
  for(let x=-11;x<8;x+=2.45)k.box(root,1.12,.014,.07,x,.039,7.04,0xf6e1b1,false);
  for(let z=5.67;z<8.7;z+=.49)k.box(root,1.31,.017,.25,7.9,.041,z,0xf7e6c9,false);
  for(let x=9.02;x<11.9;x+=.47)k.box(root,.24,.016,1.20,x,.042,4.57,0xf7e6c9,false);

  // Open service kiosk: timber platform, full counter, storage, roof silhouette.
  k.box(root,9.45,.16,5.04,-.22,.083,-1.72,PALETTE.wood);
  for(let i=0;i<16;i++)k.box(root,.565,.055,4.83,-4.46+i*.565,.184,-1.72,i%2===0?0xd0a16a:0xd8ae79,false);
  // Low counter with timber slats and pale stone ledge, keeping the workstations visible.
  k.box(root,8.96,.74,.76,-.22,.55,.63,PALETTE.teal);
  for(let i=0;i<19;i++)k.box(root,.32,.55,.035,-4.44+i*.47,.56,1.025,0x568b80,false);
  k.box(root,9.12,.12,.96,-.22,.98,.63,0xf9ead3);
  k.box(root,9.15,.035,.99,-.22,1.06,.63,0xfff2da);
  k.box(root,9.05,.12,.80,-.22,.22,.63,PALETTE.dark);
  // Rear cupboards, timber braces and a roof over the storage strip. Cutaway keeps play visible.
  k.box(root,8.98,1.10,.19,-.22,.75,-4.17,PALETTE.cream);
  for(const x of [-4.63,4.19]){k.box(root,.17,2.82,.17,x,1.62,-4.11,PALETTE.dark);k.box(root,.17,2.82,.17,x,1.62,-2.73,PALETTE.dark);}
  k.box(root,9.4,.14,.19,-.22,2.94,-2.71,PALETTE.dark);
  const roof=k.box(root,9.52,.15,1.55,-.22,3.05,-3.43,surfaceMaterial(PALETTE.brick,'roof'));roof.rotation.x=.10;
  for(let i=0;i<12;i++)k.box(root,.10,.11,1.6,-4.55+i*.79,3.15,-3.43,0xd98161,false).rotation.x=.1;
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
  const shelf=k.box(root,1.00,.10,.31,3.51,2.05,-4.0,PALETTE.wood);
  for(let i=0;i<3;i++)k.cyl(root,.095,.08,.22,3.18+i*.31,2.21,-3.98,PALETTE.cream,10);
  // Storage sacks and crates outside the staff aisle.
  for(const [x,z] of [[-4.81,-3.1],[4.48,-3.1]]){k.box(root,.52,.43,.59,x,.44,z,PALETTE.wood);k.box(root,.55,.09,.62,x,.69,z,0x61432d);}
  // Register, cup sleeves, tip jar and pastry presentation on main service counter.
  k.box(root,.57,.23,.39,-1.1,1.15,.61,0x413a32);k.box(root,.37,.13,.04,-1.1,1.30,.80,0x9cc1ad,false);
  k.cyl(root,.105,.105,.29,-.42,1.19,.71,k.mat(0xdbe5dd,.25),10);
  for(let i=0;i<3;i++)k.cyl(root,.10,.076,.24,2.9+i*.25,1.16,.55,0xffeed5,10);
  k.box(root,1.28,.09,.51,1.42,1.10,.62,PALETTE.wood);
  // Display has its own frame and baked goods; doesn't masquerade as an unlocked station.
  for(let i=0;i<4;i++){const p=k.sphere(root,.16,1.0+i*.27,1.24,.64,0xd5a05e);p.scale.set(1.1,.55,.79);}
  k.box(root,1.30,.06,.56,1.42,1.43,.62,0xb1c8ba);
  for(const x of [.80,2.04])k.box(root,.052,.35,.54,x,1.265,.62,0x9eb9ae,false);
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
  k.box(root,6.3,.12,2.18,-8.36,.025,10.02,0x82a36f);
  k.box(root,6.3,.024,.65,-8.36,.097,10.05,0xd5c5ac,false);
  tree(root,k,-10.5,9.65,.92);tree(root,k,-6.3,10.55,.80);bench(root,k,-8.4,9.52);
  tree(root,k,-10.7,.0,1.04);tree(root,k,6.9,-.92,.9);tree(root,k,8.1,-6.0,.76);
  planter(root,k,7.0,2.2,1.2,.48);bench(root,k,7.0,3.55);
  const car=vehicle(k,0xc57351);car.position.set(-12,.06,7.85);root.add(car);
  const upgradeGroups=upgradeProps(root,k);
  const kioskMilestones=[];
  for(const level of [2,5,10,25]){
    const g=new THREE.Group();g.name='kiosk_expansion_'+level;g.visible=false;g.userData.upgradeThreshold=level;
    if(level===2){g.position.set(-4.40,.21,-2.55);k.box(g,.46,.68,.55,0,.34,0,PALETTE.wood);k.box(g,.52,.09,.62,0,.72,0,PALETTE.cream);k.cyl(g,.10,.07,.25,0,.90,0,0xb7c2b8);}
    if(level===5){g.position.set(4.58,.20,-2.55);k.box(g,1.12,.16,1.30,0,-.10,0,PALETTE.wood);k.box(g,1.15,.045,1.34,0,-.005,0,0xd3a774);k.box(g,.72,.65,1.08,0,.32,0,PALETTE.teal);k.box(g,.80,.12,1.18,0,.71,0,PALETTE.cream);k.box(g,.65,.28,.40,0,.93,-.25,0x738b81);}
    if(level===10){g.position.set(4.58,.20,-2.63);for(const z of [-.63,.63])k.box(g,.11,2.38,.11,.43,1.19,z,PALETTE.dark);const aw=k.box(g,1.26,.12,1.57,.1,2.39,0,surfaceMaterial(PALETTE.brick,'roof'));aw.rotation.z=-.10;board(g,k,'TAKEAWAY','',1.16,.38,.08,2.21,.77,'#3b695e');}
    if(level===25){g.position.set(-.22,.20,-4.23);for(const x of [-3.9,3.9])k.box(g,.17,.81,.19,x,3.08,0,PALETTE.wood);k.box(g,8.24,.15,.32,0,3.53,0,PALETTE.brass);board(g,k,'SPECIALTY COFFEE','BREWRUSH',3.55,.65,0,3.99,.17,'#6a4d32');}
    root.add(g);kioskMilestones.push(g);
  }
  return {root,car,upgradeGroups,kioskMilestones};
}

export function buildStreetStation(st,makeCup){
  const k=kit(),g=new THREE.Group();g.name='street_station_'+st.id;g.position.set(st.pos.x,.20,st.pos.z);
  const base=k.box(g,1.48,.73,.92,0,.365,0,0x5e7865);
  // Actual empty counter, not a floating locked pad. Drawers are integrated in the cabinet.
  k.box(g,1.30,.54,.05,0,.35,.485,0x789281,false);
  k.box(g,.42,.06,.08,0,.58,.53,PALETTE.brass,false);
  const top=k.box(g,1.58,.09,1.02,0,.78,0,0xf1dfbf);
  const machine=new THREE.Group();g.add(machine);
  const silver=k.mat(0xc4c7bc,.27,.55),dark=0x3c3c34;
  if(st.id==='espresso'){
    k.box(machine,1.06,.51,.66,0,1.17,-.02,0x5c7770);
    k.box(machine,.94,.36,.07,0,1.1,.345,silver);
    k.box(machine,1.15,.09,.72,0,1.47,-.02,silver);
    k.box(machine,1.03,.075,.58,0,.86,.16,dark);
    k.box(machine,.73,.24,.07,0,1.15,.395,dark);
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
  const lockPad=new THREE.Group();g.add(lockPad); // no phantom equipment on locked worktops
  const hitBox=new THREE.Mesh(new THREE.BoxGeometry(1.62,1.76,1.16),new THREE.MeshBasicMaterial({visible:false}));hitBox.position.y=.85;hitBox.userData={type:'station',stationId:st.id};g.add(hitBox);
  g.userData={stationId:st.id,base,top,machine,trim,crown,led,readyCup,lockPad,tier2,street:true,bounce:0};
  return {group:g,hitBox};
}
