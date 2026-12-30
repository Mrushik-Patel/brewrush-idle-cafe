import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone } from '../vendor/SkeletonUtils.js';

let sourcePromise;
const source=()=>sourcePromise??=new GLTFLoader().loadAsync(new URL('../assets/models/pedestrian.glb',import.meta.url).href).then(({scene,animations})=>{
  scene.traverse(o=>{if(o.isMesh){o.geometry.userData.sharedModel=true;for(const m of Array.isArray(o.material)?o.material:[o.material])m.userData.sharedStreetAsset=true;}});
  return {scene,animations};
}).catch(err=>{console.warn('Skinned guest fallback:',err.message);return null;});
const X=new THREE.Vector3(1,0,0);
const uniformMaps=new Map();
function clothingMap(original,tone){
  if(!original?.image)return original;
  const color=new THREE.Color(tone??0xb8b4af);
  const key=color.getHex();if(uniformMaps.has(key))return uniformMaps.get(key);
  const {width,height}=original.image,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(original.image,0,0,width,height);
  const pix=ctx.getImageData(0,0,width,height),data=pix.data;
  // UV islands of the original CC0 blue sweatshirt; preserve the jeans,
  // shoes, fabric seams, folds and original AO. Tint only the shirt panels.
  const srgb=color.clone().convertLinearToSRGB();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width,v=y/height;
    const shirt=(u<.38&&v>.305)||(u>.68&&v>.19);
    if(!shirt)continue;
    const i=(y*width+x)*4,lum=(data[i]*.21+data[i+1]*.72+data[i+2]*.07)/255;
    const shade=Math.min(1,.35+lum*1.7);
    data[i]=Math.round(255*srgb.r*shade);data[i+1]=Math.round(255*srgb.g*shade);data[i+2]=Math.round(255*srgb.b*shade);
  }
  ctx.putImageData(pix,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.flipY=original.flipY;map.anisotropy=4;map.userData.sharedStreetAsset=true;
  uniformMaps.set(key,map);return map;
}
const soleSampleCache=new Map(),footPoint=new THREE.Vector3(),rootScale=new THREE.Vector3();
function collectSoleSamples(visual){
  const samples=[];
  visual.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const key=o.geometry.uuid;
    if(!soleSampleCache.has(key)){
      const left=[],right=[];
      for(let i=0;i<o.geometry.attributes.position.count;i++){
        o.getVertexPosition(i,footPoint);footPoint.applyMatrix4(o.matrixWorld);
        // Sample only actual shoe bottoms in the normalized standing pose.
        if(footPoint.y<.125&&footPoint.y>-.035)(footPoint.x<0?left:right).push({i,y:footPoint.y});
      }
      const sample=(a)=>{
        a.sort((l,r)=>l.y-r.y);
        const lowest=a.slice(0,20).map(v=>v.i),stride=Math.max(1,Math.ceil(a.length/22));
        for(let j=0;j<a.length;j+=stride)lowest.push(a[j].i);return [...new Set(lowest)];
      };
      soleSampleCache.set(key,[...sample(left),...sample(right)]);
    }
    const indices=soleSampleCache.get(key);if(indices.length)samples.push({mesh:o,indices});
  });
  return samples;
}
const q=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),targetQ=new THREE.Quaternion();
// Rendered character is an independent skeleton; simulation continues to own the
// hidden pose controls, collisions and customer position, including chair height.
export function attachSkinnedGuest(root,options={}){
  source().then(data=>{
    if(!data||root.userData.characterDisposed)return;
    const visual=clone(data.scene);
    visual.traverse(o=>{
      if(!o.isSkinnedMesh)return;
      o.material=o.material.clone();o.material.userData.sharedStreetAsset=false;
      // Desaturate varied clothing palette. Preserve baked fabric and skin detail.
      if(o.material.name.includes('casualsuit')){
        o.material.map=clothingMap(o.material.map,options.apron??options.shirt??0xb8b4af);o.material.color.setHex(0xffffff);
      }
      if(o.material.name.includes('body')&&options.skin){
        const c=new THREE.Color(options.skin);
        o.material.color.setRGB(.55+.45*c.r,.55+.45*c.g,.55+.45*c.b);
      }
      o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
    });
    // The exported character faces +Z. Fit the rig to the existing actual
    // chair/hip convention (.77m); all root transformations remain unchanged.
    const pelvis=visual.getObjectByName('pelvis');
    if(!pelvis)return;
    const mixer=new THREE.AnimationMixer(visual);
    const idle=data.animations.find(a=>a.name==='idle'),walk=data.animations.find(a=>a.name==='walk');
    let idleAction=idle?mixer.clipAction(idle):null,walkAction=walk?mixer.clipAction(walk):null;
    idleAction?.play();mixer.setTime(0);visual.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(visual,true);
    const hip=pelvis.getWorldPosition(new THREE.Vector3());
    const scale=.77/Math.max(.1,hip.y-box.min.y);
    visual.scale.setScalar(scale);visual.position.y=-box.min.y*scale;
    // Neutral pose frame is the reference for hand-keyed seated interaction.
    visual.updateMatrixWorld(true);
    const bones={};
    for(const name of ['thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','hand_l','hand_r']){
      const b=visual.getObjectByName(name);if(b)bones[name]={bone:b,rest:b.getWorldQuaternion(new THREE.Quaternion())};
    }
    const head=visual.getObjectByName('head');
    if(head){
      const hairColor=options.hair??0x4b3930;
      // Fit a close-cropped scalp to the actual head, with a cap only for
      // workers/selected guests; attach to the skinned head bone.
      const headPos=head.getWorldPosition(new THREE.Vector3());
      const headQ=head.getWorldQuaternion(new THREE.Quaternion());
      const headTop=box.max.y*scale+visual.position.y;
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.084/scale,16,10,0,Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:options.hat?(options.apron??0x344b47):hairColor,roughness:.94}));
      cap.scale.set(1,options.hat?.40:.76,1.03);
      const center=new THREE.Vector3(headPos.x,headTop-.064,headPos.z-.008);
      head.worldToLocal(center);cap.position.copy(center);
      cap.quaternion.copy(headQ.invert());cap.castShadow=true;head.add(cap);
    }
    const soleSamples=collectSoleSamples(visual);
    root.userData.skinned={visual,mixer,idleAction,walkAction,bones,baseY:visual.position.y,soleSamples,playing:'idle',lastPhase:0,mode:'idle',frameTime:0};
    const cup=root.userData.cup;
    // Keep intact simulation pose handles, but hide their old geometric shells.
    root.traverse(o=>{if(o.isMesh&&!cup?.getObjectById(o.id))o.visible=false;});
    root.add(visual);
    if(cup){
      const hand=visual.getObjectByName('hand_r');
      if(hand){hand.add(cup);cup.position.set(0,.085,.006);cup.rotation.set(0,0,-Math.PI/2);cup.scale.setScalar(.65/scale);}
    }
  });
}
function action(r,kind){
  if(r.playing===kind)return;
  r.idleAction?.stop();r.walkAction?.stop();
  const chosen=kind==='walk'?r.walkAction:r.idleAction;chosen?.reset().play();r.playing=kind;
  r.mixer.setTime(0);
}
function poseBone(r,name,angle){
  const item=r.bones[name];if(!item)return;
  // Rotations are expressed in the visual root's coordinate system, not
  // guessed local bone Euler axes. Parent-space conversion preserves skinning.
  const {bone,rest}=item;
  r.visual.getWorldQuaternion(q);
  targetQ.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X,angle)).multiply(rest);
  bone.parent.getWorldQuaternion(parentQ);
  bone.quaternion.copy(parentQ.invert().multiply(targetQ));
  bone.updateMatrixWorld(true);
}
export function advanceSkinnedGuest(root,phase,walking){
  const r=root.userData.skinned;if(!r)return;
  action(r,walking?'walk':'idle');
  const t=Math.max(0,Math.min(.09,(phase-r.lastPhase)/5.2));r.lastPhase=phase;
  r.mixer.update(t*(walking?1.45:1));
  if(!walking){
    for(const side of ['l','r']){const sign=side==='l'?1:-1;aimBone(root,r,'upperarm_'+side,new THREE.Vector3(sign*.045,-.45,.015));aimBone(root,r,'lowerarm_'+side,new THREE.Vector3(sign*.015,-.39,.075));}
  }
  if(root.userData.cup?.visible){const cup=root.userData.cup;cup.parent.getWorldQuaternion(parentQ);root.getWorldQuaternion(q);cup.quaternion.copy(parentQ.invert().multiply(q));}
}
// Ground the actual posed shoe vertices, not the pelvis or a fixed bobbing
// root. One planted foot remains in contact throughout the mocap gait.
export function groundSkinnedGuest(root,floorY){
  root.position.y=floorY;
  const r=root.userData.skinned;
  if(!r||!r.soleSamples?.length)return;
  r.visual.position.y=r.baseY;
  root.updateMatrixWorld(true);
  if(root.getWorldScale(rootScale).y<.60)return; // fresh construction-scale reveal
  let minY=Infinity;
  for(const {mesh,indices} of r.soleSamples){
    for(const i of indices){mesh.getVertexPosition(i,footPoint);footPoint.applyMatrix4(mesh.matrixWorld);if(footPoint.y<minY)minY=footPoint.y;}
  }
  if(Number.isFinite(minY)){
    r.visual.position.y+=THREE.MathUtils.clamp((floorY+.003-minY)/rootScale.y,-.42,.42);
    r.visual.updateMatrixWorld(true);
    r.lastGround={floorY,soleY:minY+(r.visual.position.y-r.baseY)*rootScale.y};
  }
}
export function seatSkinnedGuest(root,t,sip){
  const r=root.userData.skinned;if(!r)return;
  r.visual.position.y=r.baseY;
  action(r,'seat');r.mixer.setTime(0);
  // Hip, knee and foot align with the physical chair while torso remains upright.
  for(const side of ['l','r']){
    poseBone(r,'thigh_'+side,-Math.PI/2*t);
    poseBone(r,'calf_'+side,0);
    poseBone(r,'foot_'+side,0);
    poseBone(r,'upperarm_'+side,(-.26-(side==='r'?.22*sip:0))*t);
    poseBone(r,'lowerarm_'+side,(-.77-(side==='r'?.64*sip:0))*t);
  }
  const cup=root.userData.cup;if(cup?.visible){cup.parent.getWorldQuaternion(parentQ);root.getWorldQuaternion(q);cup.quaternion.copy(parentQ.invert().multiply(q)).multiply(new THREE.Quaternion().setFromAxisAngle(X,sip*.22));}
}
function aimBone(root,r,name,direction){
  const item=r.bones[name];if(!item)return;
  const b=item.bone;
  const current=b.getWorldQuaternion(new THREE.Quaternion());
  const aim=direction.normalize().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
  const axis=new THREE.Vector3(0,1,0).applyQuaternion(current);
  const desired=new THREE.Quaternion().setFromUnitVectors(axis,aim).multiply(current);
  const parent=b.parent.getWorldQuaternion(new THREE.Quaternion());
  b.quaternion.copy(parent.invert().multiply(desired));b.updateMatrixWorld(true);
}
export function refreshSkinnedWorkPose(root,angle){
  const r=root.userData.skinned;if(!r)return;
  aimBone(root,r,'upperarm_r',new THREE.Vector3(-.04,-.42,.14-angle*.15));
  aimBone(root,r,'lowerarm_r',new THREE.Vector3(-.08,-.16,.36-angle*.16));
  aimBone(root,r,'upperarm_l',new THREE.Vector3(.06,-.46,.02));
  aimBone(root,r,'lowerarm_l',new THREE.Vector3(.02,-.34,.08));
}
