import * as THREE from 'three';

// Offline, cached PBR surface maps. No live asset API at runtime.
const sizes={brick:1.4,asphalt:2,paving:1.8,wood:1.5,roof:2.6,grass:15};
const rough={brick:.92,asphalt:.96,paving:.85,wood:.72,roof:.80,grass:.98};
const baseColors={brick:0xaa8f79,asphalt:0xc7c7c6,paving:0xffffff,wood:0xf5e8cb,roof:0xe8c5a9,grass:0xabce9a};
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
  if(name==='asphalt')mat.color.setRGB(3.2,3.2,3.2);
  mat.userData.worldMeters=sizes[name];mats.set(key,mat);return mat;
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
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);
  const gradient=ctx.createLinearGradient(20,20,108,108);gradient.addColorStop(0,'#899d50');gradient.addColorStop(.5,'#5d8c40');gradient.addColorStop(1,'#355b32');
  ctx.beginPath();ctx.moveTo(64,7);ctx.bezierCurveTo(104,26,120,51,91,92);ctx.bezierCurveTo(83,104,73,110,64,119);ctx.bezierCurveTo(27,98,13,76,18,49);ctx.bezierCurveTo(23,28,45,17,64,7);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
  ctx.strokeStyle='rgba(218,220,160,.55)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(64,10);ctx.lineTo(64,117);ctx.stroke();
  for(let i=0;i<5;i++){const y=30+i*15;ctx.beginPath();ctx.moveTo(64,y+10);ctx.lineTo(29+i*2,y-4);ctx.moveTo(64,y+10);ctx.lineTo(99-i*2,y-4);ctx.stroke();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  leafMaterial=new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.87});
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
