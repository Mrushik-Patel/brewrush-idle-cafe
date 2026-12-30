import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

// CC0 locally bundled assets. One parsed source per model; instances share
// immutable geometry/materials so furniture upgrades don't duplicate textures.
const loader=new GLTFLoader(),cache=new Map();
const names={bistro:'bistro-set.glb',trolley:'coffee-trolley.glb',facade:'apartment-detail.glb',lamp:'street-lamp.glb',cozyCake:'cozy-cake.glb',cozyShelf:'cozy-shelf.glb',cozyChair:'cozy-chair.glb',cozyTable:'cozy-table.glb'};
function load(name){
  if(!cache.has(name)){
    const promise=loader.loadAsync(new URL('../assets/models/'+names[name],import.meta.url).href).then(({scene})=>{
      scene.traverse(o=>{
        if(!o.isMesh)return;
        o.geometry.userData.sharedModel=true;
        o.castShadow=true;o.receiveShadow=true;
        for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){m.userData.sharedStreetAsset=true;if(name==='facade'&&m.name.includes('glass')){m.map=null;m.roughnessMap=null;m.metalnessMap=null;m.transparent=false;m.opacity=1;m.depthWrite=true;m.color.setHex(0x7cacc4);m.roughness=.16;m.metalness=.61;m.envMapIntensity=1.55;m.emissive.setHex(0x33536f);m.emissiveIntensity=.11;}}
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
    if(parent.userData.modelDisposed)return;
    if(!source){if(parent.userData.seatAnchors)parent.userData.seatingReady=true;return;}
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
    if(name==='bistro'){
      // The actual CC0 chair slats sit at local y .35–.40 m. Derive
      // the seat centre from those vertices, after model rotation/scale.
      parent.updateWorldMatrix(true,true);
      const table=model.getObjectByName('outdoor_table_chair_set_01_table');
      const tableCenter=table?parent.worldToLocal(new THREE.Box3().setFromObject(table).getCenter(new THREE.Vector3())):new THREE.Vector3();
      const seats=[];
      for(const name of ['outdoor_table_chair_set_01_chair_01','outdoor_table_chair_set_01_chair_02']){
        const chair=model.getObjectByName(name);if(!chair)continue;
        const box=new THREE.Box3();
        chair.traverse(o=>{
          const attr=o.geometry?.attributes.position;if(!attr)return;
          for(let i=0;i<attr.count;i++){
            const y=attr.getY(i);if(y<.35||y>.40)continue;
            const v=new THREE.Vector3(attr.getX(i),y,attr.getZ(i));
            parent.worldToLocal(o.localToWorld(v));box.expandByPoint(v);
          }
        });
        if(box.isEmpty())continue;
        const center=box.getCenter(new THREE.Vector3());center.y=box.max.y;
        const heading=Math.atan2(tableCenter.x-center.x,tableCenter.z-center.z);
        seats.push({x:center.x,y:center.y,z:center.z,heading});
      }
      if(seats.length===2)parent.userData.seatAnchors=seats;
      const b2=new THREE.Box3().setFromObject(model);const a=parent.worldToLocal(b2.min.clone()),c=parent.worldToLocal(b2.max.clone());
      parent.userData.seatBounds={minX:Math.min(a.x,c.x),maxX:Math.max(a.x,c.x),minZ:Math.min(a.z,c.z),maxZ:Math.max(a.z,c.z)};
      parent.userData.seatingReady=true;
    }
  });
}

// Static facade meshes share the same geometry and materials across dozens of
// windows, doors and storeys. Instance them in world-local coordinates after
// async loading to avoid hundreds of individual draw calls on Android.
const facadeQueue=new WeakMap();
function queueFacadeBatch(parent,model){
  let world=parent;
  while(world&&!/^(street_cart_diorama|location_|real_estate_district|production_district)/.test(world.name)){
    if(world.userData.upgradeThreshold||world.userData.dynamicCityPlot)return;
    world=world.parent;
  }
  if(!world)return;
  let pending=facadeQueue.get(world);
  if(!pending){pending=[];facadeQueue.set(world,pending);setTimeout(()=>{
    facadeQueue.delete(world);
    if(world.userData.modelDisposed)return;
    world.updateWorldMatrix(true,true);
    const inv=world.matrixWorld.clone().invert(),groups=new Map();
    for(const m of pending){
      if(!m.parent||m.userData.modelDisposed)continue;
      m.traverse(o=>{
        if(!o.isMesh||!o.visible||Array.isArray(o.material)||o.material.transparent)return;
        const key=o.geometry.uuid+':'+o.material.uuid;
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(o);
      });
    }
    for(const objects of groups.values()){
      if(objects.length<2)continue;
      const first=objects[0],instance=new THREE.InstancedMesh(first.geometry,first.material,objects.length);
      instance.name='facade_instanced';instance.castShadow=first.castShadow;instance.receiveShadow=first.receiveShadow;
      for(const [i,o] of objects.entries()){instance.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.visible=false;}
      instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();world.add(instance);
    }
    world.userData.facadeBatchReady=true;
  },0);}
  pending.push(model);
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
    parent.add(model);if(fallback)fallback.visible=false;parent.userData.modelReady=true;queueFacadeBatch(parent,model);
  });
}

export function attachHeightModel(parent,name,height,fallback){
  parent.userData.modelMount=true;
  load(name).then(source=>{
    if(!source||parent.userData.modelDisposed)return;
    const model=source.clone(true);model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model);
    const scale=height/Math.max(.001,b.max.y-b.min.y);model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);
    const fitted=new THREE.Box3().setFromObject(model),c=fitted.getCenter(new THREE.Vector3());
    model.position.set(-c.x,-fitted.min.y,-c.z);parent.add(model);if(fallback)fallback.visible=false;parent.userData.modelReady=true;if(name==='lamp')queueFacadeBatch(parent,model);
  });
}


// Individually fitted authored furniture, with seat coordinates measured from
// chair mesh surface rather than inferred from a toy-block model.
export function attachInteriorDining(parent){
  parent.userData.modelMount=true;parent.userData.seatingReady=false;
  parent.userData.seatBounds={minX:-.53,maxX:.53,minZ:-1.24,maxZ:1.24};
  Promise.all([load('cozyTable'),load('cozyChair')]).then(([tableSource,chairSource])=>{
    if(parent.userData.modelDisposed||!tableSource||!chairSource)return;
    const fit=(source,w,h,d,rotation,x,z)=>{
      const model=source.clone(true);model.rotation.y=rotation;model.updateMatrixWorld(true);
      const original=new THREE.Box3().setFromObject(model),size=original.getSize(new THREE.Vector3());
      // model-space scale before rotation; source chair and table are authored Y-up glTF
      model.scale.set(w/size.x,h/size.y,d/size.z);model.updateMatrixWorld(true);
      const b=new THREE.Box3().setFromObject(model),mid=b.getCenter(new THREE.Vector3());
      model.position.set(x-mid.x,-b.min.y,z-mid.z);parent.add(model);return model;
    };
    fit(tableSource,.87,.75,.87,0,0,0);
    const seats=[];
    for(const sign of [-1,1]){
      const model=fit(chairSource,.49,.94,.57,sign===1?Math.PI:0,0,sign*.86);
      // Measure the seat surface via vertical rays across its central area.
      // Ignore backrest/leg hits; median is insensitive to tufted creases.
      parent.updateWorldMatrix(true,true);
      const heights=[];
      for(const dx of [-.09,0,.09])for(const dz of [-.09,0,.09]){
        const origin=parent.localToWorld(new THREE.Vector3(dx,.73,sign*.86+dz));
        const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0),0,.41);
        const hits=ray.intersectObject(model,true);
        const hit=hits.map(h=>parent.worldToLocal(h.point.clone()).y).find(y=>y>=.36&&y<=.535);
        if(hit!==undefined)heights.push(hit);
      }
      heights.sort((a,b)=>a-b);const y=heights.length?heights[Math.floor(heights.length/2)]:.46;
      seats.push({x:0,y,z:sign*.86,heading:sign>0?Math.PI:0});
    }
    parent.userData.seatAnchors=seats;parent.userData.seatingReady=true;parent.userData.modelReady=true;
  });
}
