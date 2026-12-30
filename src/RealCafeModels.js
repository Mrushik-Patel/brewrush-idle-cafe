import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

// CC0 locally bundled assets. One parsed source per model; instances share
// immutable geometry/materials so furniture upgrades don't duplicate textures.
const loader=new GLTFLoader(),cache=new Map();
const names={bistro:'bistro-set.glb',trolley:'coffee-trolley.glb',facade:'apartment-detail.glb'};
function load(name){
  if(!cache.has(name)){
    const promise=loader.loadAsync(new URL('../assets/models/'+names[name],import.meta.url).href).then(({scene})=>{
      scene.traverse(o=>{
        if(!o.isMesh)return;
        o.geometry.userData.sharedModel=true;
        o.castShadow=true;o.receiveShadow=true;
        for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)m.userData.sharedStreetAsset=true;
      });
      return scene;
    }).catch(err=>{console.warn('BrewRush model unavailable',name,err.message);return null;});
    cache.set(name,promise);
  }
  return cache.get(name);
}
export function attachCafeModel(parent,name,width,fallback=null,rotation=0){
  parent.userData.modelMount=true;
  load(name).then(source=>{
    if(!source||parent.userData.modelDisposed)return;
    const model=source.clone(true);
    model.rotation.y=rotation;
    model.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3());
    const scale=width/Math.max(.001,Math.max(size.x,size.z));
    model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);
    const fitted=new THREE.Box3().setFromObject(model),center=fitted.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-fitted.min.y,-center.z);
    parent.add(model);
    if(fallback)fallback.visible=false;
    parent.userData.modelReady=true;
  });
}

// Fit an individually selected architectural module to an existing building
// opening, retaining depth and its authored PBR materials.
export function attachFacadePart(parent,name,width,height,fallback=null){
  parent.userData.modelMount=true;
  return load('facade').then(source=>{
    if(!source||parent.userData.modelDisposed)return;
    const original=source.getObjectByName(name);
    if(!original){console.warn('Missing facade part',name);return;}
    const model=original.clone(true);model.position.set(0,0,0);
    model.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3());
    const sx=width/Math.max(.01,sz.x),sy=height/Math.max(.01,sz.y);
    model.scale.set(sx,sy,Math.min(sx,sy));
    model.updateMatrixWorld(true);
    const final=new THREE.Box3().setFromObject(model),center=final.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-final.min.y,-final.min.z+.018);
    parent.add(model);if(fallback)fallback.visible=false;parent.userData.modelReady=true;
  });
}
