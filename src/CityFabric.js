import * as THREE from 'three';
import {kit, batchStreetScenery, vehicle} from './StreetCartScene.js';
import {streetMaterial,leafCardMaterial} from './StreetMaterials.js';
import {RESERVED_BLOCKS} from './CityEstate.js';

// Each municipal block is a separately culled mesh cluster. The playable
// cafe, its hit targets, customer queue and economy are not part of this layer.
const ROAD_X=[-51,-25,25,51], ROAD_Z=[-40,-22,8,26,45];
const WORLD={minX:-67,maxX:67,minZ:-57,maxZ:57};
const P={stone:0xb7b1a5,metal:0x464a48,pavement:0xbeb9ae,paint:0xd8d7cc};
function random(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function building(g,k,x,z,w,d,floors,style,seed){
  const rand=random(seed),h=2.8+floors*2.56;
  const limestone=streetMaterial('plaster',0xe3edf1);
  const brick=streetMaterial('brick',style===1?0xcebda5:0xbdb3a1);
  const wall=style===0?limestone:style===1?brick:k.mat(0xbac2bd,.81);
  const trim=k.mat(style===1?0xb5ab9c:0x929b93,.79);
  const glass=k.mat(style===2?0x537e9a:0x47748a,.22,.48);
  const lit=k.mat(0xa0a9a0,.43,.15);
  const shadow=k.mat(0x353e3c,.8);
  const steel=k.mat(0x777e7d,.46,.45);
  const bx=(w0,h0,d0,x0,y0,z0,m,s=true)=>k.box(g,w0,h0,d0,x+x0,y0,z+z0,m,s);
  // Stone foundation, construction joints and inset fenestration on all sides.
  bx(w+.30,.21,d+.30,0,.105,0,limestone);
  bx(w,h,d,0,h/2+.16,0,wall);
  const face=(side,along,length,depth)=>{
    const sg=new THREE.Group();sg.position.set(x,.15,z);sg.rotation.y=side*Math.PI/2;
    if(side===0||side===2)sg.position.z+=(side===0?1:-1)*(d/2+.015);
    else sg.position.x+=(side===1?1:-1)*(w/2+.015);
    g.add(sg);
    const bay=Math.floor(length/1.55),pitch=length/bay;
    for(let row=0;row<=floors;row++){
      const y=row===0?1.36:2.8+(row-.50)*2.56;
      for(let j=0;j<bay;j++){
        const xx=(j+.5)*pitch-length/2,ww=pitch*(style===2?.88:.64),hh=row===0?2.12:style===2?2.12:1.45;
        k.box(sg,ww+.12,hh+.14,.055,xx,y,.013,shadow,false);
        k.box(sg,ww,hh,.04,xx,y,.052,rand()>.83?lit:glass,false);
        k.box(sg,.036,hh,.042,xx,y,.078,steel,false);
        if(style!==2)k.box(sg,ww,.042,.04,xx,y,.078,trim,false);
        k.box(sg,ww+.19,.075,.14,xx,y-hh/2-.055,.056,limestone,false);
        if(style===1&&row>0&&(j+row)%3===0){
          k.box(sg,ww+.31,.11,.71,xx,y-hh/2-.12,.34,limestone);
          k.box(sg,ww+.25,.055,.05,xx,y-hh/2+.70,.67,steel,false);
          for(let a=0;a<4;a++)k.box(sg,.035,.76,.035,xx+(a-1.5)*ww/3,y-hh/2+.31,.67,steel,false);
        }
      }
      if(row>0)k.box(sg,length+.05,.10,.13,0,2.8+(row-1)*2.56,.03,trim,false);
    }
    for(const xx of [-length/2+.08,length/2-.08])k.box(sg,.13,h,.13,xx,h/2,.045,trim,false);
  };
  face(0,0,w,d);face(1,0,d,w);face(2,0,w,d);face(3,0,d,w);
  bx(w+.18,.19,d+.18,0,h+.24,0,limestone);
  bx(w-.2,.025,d-.2,0,h+.35,0,streetMaterial('asphalt'),false);
  // Roof edge, lift headhouse, ventilation equipment and actual solar arrays.
  for(const zz of [-d/2+.07,d/2-.07])bx(w,.37,.14,0,h+.46,zz,wall);
  for(const xx of [-w/2+.07,w/2-.07])bx(.14,.37,d,xx,h+.46,0,wall);
  if(style===1){
    const a=Math.atan2(1.32,d/2);
    for(const sign of [-1,1])bx(w+.3,.14,Math.hypot(1.32,d/2)+.24,0,h+1.0,sign*d/4,streetMaterial('roof')).rotation.x=sign*a;
    // Closed triangular gables (two double-sided end cap faces).
    const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(0,1.32);shape.lineTo(d/2,0);shape.closePath();
    const gm=wall;
    for(const sign of [-1,1]){const cap=new THREE.Mesh(new THREE.ShapeGeometry(shape),gm);cap.rotation.y=sign*Math.PI/2;cap.position.set(x+sign*w/2,h+.34,z);g.add(cap);}
    bx(.44,.86,.48,-w*.26,h+1.32,0,brick);bx(.56,.10,.59,-w*.26,h+1.8,0,limestone);
  }else{
    bx(1.6,.80,1.55,w*.20,h+.75,-d*.19,wall);bx(1.73,.09,1.68,w*.20,h+1.20,-d*.19,trim);
    for(let a=0;a<2;a++){const x0=-w*.25+a*.83;bx(.66,.42,.80,x0,h+.58,d*.20,steel);for(let j=0;j<4;j++)bx(.57,.025,.035,x0,h+.81,d*.20-.25+j*.15,shadow,false);}
    if(style===2)for(let j=0;j<4;j++)bx(.82,.045,1.35,-w*.29+j*.89,h+.48,-d*.24,k.mat(0x293f4d,.24,.49),false).rotation.x=.18;
  }
}
const farMats=new Map();
function farFacade(style,floors,bays){
  const key=style+':'+floors+':'+bays;if(farMats.has(key))return farMats.get(key);
  const c=document.createElement('canvas');c.width=256;c.height=256;
  const ctx=c.getContext('2d'),base=['#cec9b9','#ba947b','#b1c6cc'][style];
  ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  const randomValue=random(style*734+floors*13+bays);
  for(let i=0;i<850;i++){ctx.fillStyle=i%2?'#ffffff13':'#181b1c13';ctx.fillRect(randomValue()*256,randomValue()*256,2,2);}
  const bw=256/bays,bh=256/(floors+1);
  for(let j=0;j<=floors;j++){for(let i=0;i<bays;i++){
    const ww=bw*(style===2?.82:.62),hh=bh*(style===2?.83:.64);
    const x=i*bw+(bw-ww)/2,y=j*bh+(bh-hh)/2;
    ctx.fillStyle='#424d4d';ctx.fillRect(x-2,y-2,ww+4,hh+4);
    const grad=ctx.createLinearGradient(x,y,x+ww,y+hh);grad.addColorStop(0,'#a4c9e2');grad.addColorStop(.38,'#668eac');grad.addColorStop(1,'#36566f');
    ctx.fillStyle=grad;ctx.fillRect(x,y,ww,hh);ctx.fillStyle='#b8bbb3';ctx.fillRect(x+ww/2,y,1.5,hh);ctx.fillRect(x-2,y+hh+1,ww+4,2);
  }ctx.fillStyle='#858981';ctx.fillRect(0,(j+1)*bh-2,256,2);}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const m=new THREE.MeshStandardMaterial({map:tex,roughness:.82});m.userData.sharedStreetAsset=true;farMats.set(key,m);return m;
}
function distantBuilding(g,k,x,z,w,d,floors,style){
  const h=2.8+floors*2.56,roof=style===1?streetMaterial('roof'):streetMaterial('asphalt');
  k.box(g,w,h,d,x,h/2+.16,z,streetMaterial('paving'),true);
  for(const side of [0,1,2,3]){
    const length=side%2?d:w,face=new THREE.Mesh(new THREE.PlaneGeometry(length,h),farFacade(style,floors,Math.max(1,Math.floor(length/1.55))));
    face.rotation.y=side*Math.PI/2;face.position.set(x+(side===1?w/2+.012:side===3?-w/2-.012:0),h/2+.16,z+(side===0?d/2+.012:side===2?-d/2-.012:0));face.receiveShadow=true;g.add(face);
  }
  k.box(g,w+.18,.19,d+.18,x,h+.24,z,0xadaea4);
  if(style===1){const a=Math.atan2(1.32,d/2);for(const sign of [-1,1])k.box(g,w+.3,.14,Math.hypot(1.32,d/2)+.24,x,h+1,z+sign*d/4,roof).rotation.x=sign*a;
    // cap the end wall so distant roofs do not show an empty triangle
    const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(0,1.32);shape.lineTo(d/2,0);shape.closePath();
    for(const sign of [-1,1]){const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),k.mat(0xa39888));m.rotation.y=sign*Math.PI/2;m.position.set(x+sign*w/2,h+.34,z);g.add(m);}
  }else{
    k.box(g,w-.2,.035,d-.2,x,h+.35,z,roof,false);
    for(const zz of [-d/2+.07,d/2-.07])k.box(g,w,.32,.14,x,h+.46,z+zz,0xa8a79c);
    for(const xx of [-w/2+.07,w/2-.07])k.box(g,.14,.32,d,x+xx,h+.46,z,0xa8a79c);
    k.box(g,1.6,.8,1.55,x+w*.2,h+.75,z-d*.19,0xb2b3aa);
    for(let i=0;i<2;i++){k.box(g,.66,.42,.80,x-w*.25+i*.83,h+.58,z+d*.20,0x858d8d);}
    if(style===2)for(let j=0;j<4;j++)k.box(g,.82,.045,1.35,x-w*.29+j*.89,h+.48,z-d*.24,k.mat(0x293f4d,.24,.49),false).rotation.x=.18;
  }
}
function cityTree(g,k,x,z,s,seed){
  // Natural foliage cards instead of solid geometric green spheres.
  const rand=random(seed),n=118,m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.47*s,.62*s),leafCardMaterial(),n),o=new THREE.Object3D();
  k.cyl(g,.075*s,.15*s,2.0*s,x,1*s,z,0x68604d,9);
  for(let j=0;j<n;j++){const a=rand()*Math.PI*2,p=rand()*2-1,r=Math.cbrt(rand())*Math.sqrt(1-p*p);
    o.position.set(x+Math.cos(a)*r*1.16*s,2.26*s+p*.94*s,z+Math.sin(a)*r*1.03*s);
    o.rotation.set(rand()*Math.PI,rand()*Math.PI*2,rand()*Math.PI*2);o.scale.setScalar(.55+rand()*.66);o.updateMatrix();m.setMatrixAt(j,o.matrix);m.setColorAt(j,new THREE.Color().setHSL(.235+rand()*.055,.35,.60+rand()*.33));}
  m.castShadow=true;m.receiveShadow=true;g.add(m);
}
function block(root,k,{x,z,w,d,style,seed,park=false}){
  const g=new THREE.Group();g.name='city-block';g.userData.cityBlock=true;root.add(g);
  k.box(g,w,.16,d,x,.005,z,streetMaterial('paving'),false);
  for(const xx of [-w/2,w/2])k.box(g,.15,.16,d,x+xx,.018,z,P.stone,false);
  for(const zz of [-d/2,d/2])k.box(g,w,.16,.15,x,.018,z+zz,P.stone,false);
  if(park){
    k.box(g,w-2,.07,d-2,x,.11,z,streetMaterial('lawn'),false);
    k.box(g,w-1.8,.033,1.55,x,.16,z,streetMaterial('paving'),false);
    k.box(g,1.35,.033,d-1.8,x,.16,z,streetMaterial('paving'),false);
    for(const dx of [-.32,.32])for(const dz of [-.32,.32])cityTree(g,k,x+w*dx,z+d*dz,1.24,seed+Math.round(dx*100+dz*500));
    for(const dx of [-2.1,2.1]){
      for(const sx of [-.65,.65])k.box(g,.09,.43,.43,x+dx+sx,.36,z-1.25,P.metal);
      k.box(g,1.6,.085,.45,x+dx,.58,z-1.25,streetMaterial('wood'));
      k.box(g,1.6,.3,.065,x+dx,.76,z-1.45,streetMaterial('wood'));
    }
    // Ornamental circular stone planter and planted bed at the civic park.
    k.cyl(g,1.35,1.45,.30,x,.30,z,streetMaterial('paving'),40);
    k.cyl(g,1.15,1.15,.06,x,.47,z,0x635c48,40);
    cityTree(g,k,x,z,1.65,seed+123);
  }else{
    const rand=random(seed),near=new THREE.Group(),far=new THREE.Group();g.add(near,far);g.userData.detailLevels={near,far,x,z};
    const nx=w>18?2:1,nz=d>17?2:1;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const ww=w/nx-3.4,dd=d/nz-3.5;
      const xx=x-w/2+w/nx*(i+.5),zz=z-d/2+d/nz*(j+.5);
      const typ=(style+i+j)%3,fl=typ===2?3+Math.floor(rand()*3):1+Math.floor(rand()*3);
      building(near,k,xx,zz,ww,dd,fl,typ,seed+i*43+j*71);
      distantBuilding(far,k,xx,zz,ww,dd,fl,typ);
    }
    for(const xx of [-w/2+1,w/2-1])cityTree(g,k,x+xx,z+d/2-1.2,.95,seed+Math.round(xx*100));
    batchStreetScenery(near,new Set());batchStreetScenery(far,new Set());far.visible=false;
    batchStreetScenery(g,new Set([near,far]));return;
  }
  batchStreetScenery(g,new Set());
}
export function buildCityFabric({cozy=false,overview=false,decorative=false}={}){
  const root=new THREE.Group(),k=kit();root.name='continuous_city';root.userData.cityBounds=WORLD;
  // This base extends below the existing playable block, never above it.
  k.box(root,170,.30,154,0,-.39,0,streetMaterial('lawn'),false);
  const streets=new THREE.Group();streets.name='city-roads';root.add(streets);
  // Arterials continue beyond the existing café road, avoiding grade changes.
  for(const x of ROAD_X)k.box(streets,5.5,.09,114,x,-.015,0,streetMaterial('asphalt'),false);
  for(const z of ROAD_Z){
    if(z===8){for(const x of [-53.5,53.5])k.box(streets,27,.09,cozy?6:5.4,x,-.015,cozy?8.3:8,streetMaterial('asphalt'),false);}
    else k.box(streets,134,.09,5.5,0,-.015,z,streetMaterial('asphalt'),false);
  }
  for(const x of ROAD_X)for(let z=-55;z<56;z+=3.1)if(!ROAD_Z.some(y=>Math.abs(y-z)<3.5))k.box(streets,.095,.012,1.55,x,.04,z,P.paint,false);
  for(const z of ROAD_Z)for(let x=-65;x<66;x+=3.1)if(!ROAD_X.some(y=>Math.abs(y-x)<3.5)&&(z!==8||Math.abs(x)>41))k.box(streets,1.55,.012,.095,x,.04,z,P.paint,false);
  for(const x of ROAD_X)for(const z of ROAD_Z){
    for(const sign of [-1,1])for(let j=-3;j<=3;j++){
      k.box(streets,.30,.013,1.40,x+j*.63,.043,z+sign*3.25,P.paint,false);
      k.box(streets,1.40,.013,.30,x+sign*3.25,.043,z+j*.63,P.paint,false);
    }
  }
  // Light commercial access drives between the factory loading bay, existing
  // arterial and the Cozy registry branch. Trucks do not traverse lawns.
  if(!decorative){k.box(streets,1.65,.04,3.85,-39.8,.14,-26.67,streetMaterial('asphalt'),false);
  k.box(streets,1.25,.04,1.65,-28.30,.14,-10.3,streetMaterial('asphalt'),false);}
  batchStreetScenery(streets,new Set());
  let count=0;
  // Every named block is independently render-culled. Leave the central cafe
  // block and park unobstructed so moving existing guests still work.
  const xs=[-67,-51,-25,25,51,67],zs=[-57,-40,-22,8,26,45,57];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
    const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
    const w=xs[i+1]-xs[i]-6.0,d=zs[j+1]-zs[j]-6.0;
    if(i===2&&(j===2||j===3)){
      // Surround the foreground park with pedestrian plaza rather than houses
      // that would obstruct the café at normal zoom.
      if(j===3){for(const xx of [-17,17])block(root,k,{x:xx,z:18,w:10,d:9,style:0,seed:777+xx,park:true});}
      continue;
    }
    if(w<6||d<5)continue;
    if(RESERVED_BLOCKS.has(i+':'+j)&&!decorative){
      // Existing road-bounded plot, not an expanded map. Landscape buffer
      // keeps all future construction clear of lanes and surrounding houses.
      const plot=new THREE.Group();plot.name='business_land';root.add(plot);
      k.box(plot,w,.13,d,x,.025,z,streetMaterial('paving',0xdfe7e7),false);
      k.box(plot,w-.3,.024,d-.3,x,.104,z,streetMaterial('lawn'),false);
      batchStreetScenery(plot,new Set());count++;continue;
    }
    block(root,k,{x,z,w,d,style:(i+j)%3,seed:1000+i*37+j*111,park:(i*3+j)%7===0});count++;
  }
  if(overview){
    // Other venues open the same municipal registry, with a civic hub in
    // the center rather than duplicating the active detailed venue.
    block(root,k,{x:0,z:-5,w:22,d:17,style:0,seed:2097,park:true});
    k.box(root,50,.09,cozy?6:5.4,0,-.015,cozy?8.3:8,streetMaterial('asphalt'),false);
    for(let x=-23;x<24;x+=3.1)k.box(root,1.55,.012,.095,x,.04,cozy?8.3:8,P.paint,false);
  }
  // The neighboring public car park and planted pedestrian square fill the
  // former empty wings of the original block. No new path crosses the cafe.
  const plaza=new THREE.Group();plaza.name='civic-plaza';root.add(plaza);
  k.box(plaza,8.9,.13,7.8,18.7,.065,.9,streetMaterial('asphalt'),false);
  k.box(plaza,9.1,.17,.17,18.7,.085,-3.06,P.stone,false);
  k.box(plaza,9.1,.17,.17,18.7,.085,4.88,P.stone,false);
  for(let j=0;j<4;j++){
    const xx=15.5+j*2.0;
    k.box(plaza,.065,.014,2.8,xx,.145,-1.35,P.paint,false);
    k.box(plaza,.065,.014,2.65,xx,.145,3.35,P.paint,false);
  }
  k.box(plaza,3.7,.014,.067,18.6,.145,-2.65,P.paint,false);
  k.box(plaza,3.7,.014,.067,18.6,.145,4.52,P.paint,false);
  // Driveway from the lot to the eastern arterial.
  k.box(plaza,2.2,.09,2.9,23.5,.03,1.0,streetMaterial('asphalt'),false);
  for(const [xx,zz,col,heading] of [[16.4,-1.3,0x536a6c,Math.PI/2],[20.3,3.15,0x96968b,-Math.PI/2]]){
    const car=vehicle(k,col);car.scale.set(1.40,1.20,1.35);car.rotation.y=heading;car.position.set(xx,.16,zz);plaza.add(car);
  }
  // A street corner planting bed, paths and trees give the otherwise bare
  // pavement real land use, while remaining away from the customer queue.
  k.box(plaza,7.2,.16,5.2,-18.2,.095,1.0,streetMaterial('lawn'),false);
  for(const z of [-1.63,3.63])k.box(plaza,7.4,.18,.18,-18.2,.095,z,P.stone,false);
  for(const x of [-21.88,-14.52])k.box(plaza,.18,.18,5.40,x,.095,1.0,P.stone,false);
  k.box(plaza,1.2,.035,5.1,-18.2,.20,1.0,streetMaterial('paving'),false);
  for(const [x,z] of [[-20.2,-.4],[-16.2,2.35]])cityTree(plaza,k,x,z,1.3,1337+Math.round(x*13));
  batchStreetScenery(plaza,new Set());
  root.userData.blockCount=count;
  // Low-cost articulated traffic loops on real lanes, not in cafe queue.
  const traffic=[];
  for(const [i,[z,dir]] of [[26,1],[-22,-1],[45,1],[-40,-1]].entries()){
    const v=vehicle(k,[0x435d66,0x867b66,0x414544,0x8e9999][i]);
    v.scale.set(1.75,1.35,1.55);v.rotation.y=dir===1?0:Math.PI;
    v.position.set(-43+i*21,.06,z+dir*1.35);root.add(v);traffic.push({mesh:v,dir,speed:3.8+i*.3});
  }
  root.userData.traffic=traffic;
  return root;
}
export function tickCityFabric(root,dt,camera){
  if(root&&camera){
    const {x,z}=camera.target;
    for(const block of root.children){
      const lod=block.userData.detailLevels;if(!lod)continue;
      const close=camera.zoom>(lod.near.visible?.57:.63)&&Math.hypot(lod.x-x,lod.z-z)<(lod.near.visible?25:21);
      lod.near.visible=close;lod.far.visible=!close;
    }
  }
  for(const car of root?.userData.traffic||[]){
    car.mesh.position.x+=car.dir*car.speed*dt;
    if(car.mesh.position.x>67)car.mesh.position.x=-67;
    if(car.mesh.position.x<-67)car.mesh.position.x=67;
  }
}
