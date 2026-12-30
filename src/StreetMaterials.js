import * as THREE from 'three';

// Offline, cached PBR surface maps. No live asset API at runtime.
const sizes={brick:1.4,asphalt:2,paving:1.8,wood:1.5,roof:2.6,grass:15,sand:12,plaster:2,marble:2,lawn:2};
const rough={brick:.92,asphalt:.96,paving:.85,wood:.72,roof:.80,grass:.98,sand:.96,plaster:.92,marble:.52,lawn:.92};
const baseColors={brick:0xaa8f79,asphalt:0xc4d0df,paving:0xf1f2f0,wood:0xf5e8cb,roof:0xe8c5a9,grass:0xb5df93,sand:0xffffff,plaster:0xffffff,marble:0xffffff,lawn:0xd4fcb0};
const loader=new THREE.TextureLoader(), textures=new Map(), mats=new Map();
export const streetMaterialLoads=[];
function texture(name,kind){
  const key=name+'-'+kind;
  if(textures.has(key))return textures.get(key);
  let done;
  const ready=new Promise(resolve=>done=resolve);
  const source=new URL('../assets/materials/'+key+'.webp',import.meta.url).href;
  const tex=loader.load(source,()=>done(true),undefined,()=>done(false));
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;
  tex.colorSpace=kind==='albedo'?THREE.SRGBColorSpace:THREE.NoColorSpace;
  textures.set(key,tex);streetMaterialLoads.push(ready);return tex;
}
export function streetMaterial(name, color=baseColors[name]){
  const key=name+':'+color;
  if(mats.has(key))return mats.get(key);
  const mat=new THREE.MeshStandardMaterial({color,map:texture(name,'albedo'),normalMap:texture(name,'normal'),normalScale:new THREE.Vector2(.42,.42),roughness:rough[name],metalness:0});
  if(name==='asphalt')mat.color.setRGB(2.9,3.7,5.0);
  if(['plaster','marble','lawn'].includes(name)){
    mat.roughnessMap=texture(name,'roughness');mat.roughness=1;
    mat.normalScale.setScalar(name==='marble'?.22:.34);
    if(name==='lawn')mat.color.setRGB(1.12,1.22,.86);
  }
  mat.userData.sharedStreetAsset=true;mat.userData.worldMeters=sizes[name];mats.set(key,mat);return mat;
}
export function worldUV(geometry,meter){
  if(!meter)return geometry;
  const pos=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
  if(!uv||!n)return geometry;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    if(ny>=nx&&ny>=nz)uv.setXY(i,x/meter,z/meter);
    else if(nx>=nz)uv.setXY(i,z/meter,y/meter);
    else uv.setXY(i,x/meter,y/meter);
  }
  uv.needsUpdate=true;return geometry;
}
export function makeOutdoorReflection(){
  // Lightweight generated equirectangular daylight reflection. This is not a
  // baked screenshot: Three's PBR shader uses it for material reflections.
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  const grad=ctx.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'#6198ce');grad.addColorStop(.28,'#8ebbd7');grad.addColorStop(.48,'#d8e6ec');
  grad.addColorStop(.51,'#bfccc4');grad.addColorStop(.65,'#9b9a8c');grad.addColorStop(1,'#635a4c');
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);
  const glow=ctx.createRadialGradient(355,95,2,355,95,48);
  glow.addColorStop(0,'#fff9e4');glow.addColorStop(.14,'#fff8df');glow.addColorStop(1,'rgba(255,242,207,0)');
  ctx.fillStyle=glow;ctx.fillRect(295,35,120,120);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.mapping=THREE.EquirectangularReflectionMapping;return tex;
}
let leafMaterial=null;
export function leafCardMaterial(){
  if(leafMaterial)return leafMaterial;
  // Cropped leaf colour and alpha from the original CC0 Tree Small 02 atlas.
  // Instanced leaf cards keep the real foliage texture lightweight on phones.
  const tex=loader.load(new URL('../assets/materials/foliage-card.webp',import.meta.url).href);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  leafMaterial=new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.87});
  leafMaterial.userData.sharedStreetAsset=true;
  return leafMaterial;
}

// Small HDR probe derived from a CC0 photographic sky; background uses a
// tone-mapped color image and reflections use the separate linear HDR data.
export function loadPhotographicSky(onReady) {
  const sky=loader.load(new URL('../assets/materials/sky-background.webp',import.meta.url).href);
  sky.colorSpace=THREE.SRGBColorSpace;sky.mapping=THREE.EquirectangularReflectionMapping;
  fetch(new URL('../assets/materials/sky-probe.rgbe',import.meta.url)).then(r=>{if(!r.ok)throw new Error('Sky texture unavailable');return r.arrayBuffer()}).then(buf=>{
    const b=new Uint8Array(buf);if(b.length!==256*128*4)throw new Error('Invalid sky probe');
    const values=new Uint16Array(b.length);
    for(let i=0;i<b.length;i+=4){
      const f=Math.pow(2,b[i+3]-136);
      values[i]=THREE.DataUtils.toHalfFloat(b[i]*f);values[i+1]=THREE.DataUtils.toHalfFloat(b[i+1]*f);values[i+2]=THREE.DataUtils.toHalfFloat(b[i+2]*f);values[i+3]=THREE.DataUtils.toHalfFloat(1);
    }
    const tex=new THREE.DataTexture(values,256,128,THREE.RGBAFormat,THREE.HalfFloatType);
    tex.colorSpace=THREE.LinearSRGBColorSpace;tex.mapping=THREE.EquirectangularReflectionMapping;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.flipY=true;tex.needsUpdate=true;
    onReady(tex,sky);
  }).catch(()=>{/* The generated daylight environment remains active. */});
  return sky;
}

// Photographic street environment used for reflective glass and metal rather
// than the pure-sky lighting probe; CC0 original, downsampled in linear space.
export function loadUrbanProbe(onReady){
  fetch(new URL('../assets/materials/urban-probe.rgbe',import.meta.url)).then(r=>{if(!r.ok)throw new Error('Street probe unavailable');return r.arrayBuffer()}).then(buf=>{
    const b=new Uint8Array(buf);if(b.length!==256*128*4)throw new Error('Invalid street probe');
    const values=new Uint16Array(b.length);
    for(let i=0;i<b.length;i+=4){
      const f=Math.pow(2,b[i+3]-136);
      values[i]=THREE.DataUtils.toHalfFloat(b[i]*f);values[i+1]=THREE.DataUtils.toHalfFloat(b[i+1]*f);
      values[i+2]=THREE.DataUtils.toHalfFloat(b[i+2]*f);values[i+3]=THREE.DataUtils.toHalfFloat(1);
    }
    const texture=new THREE.DataTexture(values,256,128,THREE.RGBAFormat,THREE.HalfFloatType);
    texture.colorSpace=THREE.LinearSRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.flipY=true;texture.needsUpdate=true;
    onReady(texture);
  }).catch(()=>{/* Keep existing photographic sky lighting. */});
}
