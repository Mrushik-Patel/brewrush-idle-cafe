import {walkSurfaceHeight} from './PedestrianGround.js';
import {createCafeWorks} from './CafeArchitectureGrowth.js';
import * as THREE from 'three';
import { STATIONS, GRAPHICS_PRESETS, LOCATIONS } from './config.js';
import { CameraController } from './CameraController.js';
import { buildLocationEnvironment, buildDetailedStationVisual } from './LocationBuilders.js';
import { buildStreetCartScene, buildStreetStation, finishDetailedStation } from './StreetCartScene.js';
import { buildDetailedLocation } from './DetailedLocations.js';
import {buildCityFabric,tickCityFabric} from './CityFabric.js';
import {createDeliveryTruck,createStockCrates,updateDeliveryTruck} from './DeliveryVisual.js';
import {CITY_SITES,citySiteState,citySiteSignature,makeCitySite} from './CityEstate.js';
import { buildEmpireDistrict } from './EmpireDistrict.js';
import { makeOutdoorReflection, loadPhotographicSky, loadUrbanProbe } from './StreetMaterials.js';
import { makeStreetCharacter } from './StreetCharacter.js';
import { attachSkinnedGuest, advanceSkinnedGuest, seatSkinnedGuest, refreshSkinnedWorkPose, groundSkinnedGuest } from './SkinnedGuest.js';

function createTileTex(a, b, grid = 4) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const step = c.width / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? a : b;
      ctx.fillRect(x * step, y * step, step, step);
      ctx.strokeStyle = 'rgba(60,40,25,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step, y * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAwningTex(hexA, hexB) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const colA = '#' + hexA.toString(16).padStart(6, '0');
  const colB = '#' + hexB.toString(16).padStart(6, '0');
  const w = c.width / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(i * w, 0, w, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4a3022';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#f5c16c';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 96);
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BREWRUSH CAFE', 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMenuTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2c3d35';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = 'rgba(255,244,220,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 168);
  ctx.fillStyle = '#ffe5a3';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FRESH MENU', 256, 48);
  ctx.fillStyle = '#f7f1e6';
  ctx.font = '600 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('• Espresso        $10', 38, 92);
  ctx.fillText('• Iced Latte      $25', 38, 126);
  ctx.fillText('• Croissant       $60', 38, 160);
  ctx.fillText('• Matcha          $150', 278, 92);
  ctx.fillText('• Frappé          $350', 278, 126);
  ctx.fillText('• Desserts        $800', 278, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeTakeawayCup(color = 0xfff8f0, sleeveColor = 0xb07d56) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.06, 0.2, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
  );
  g.add(body);
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.085, 10),
    new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.85 })
  );
  g.add(sleeve);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.032, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2619, roughness: 0.45 })
  );
  lid.position.y = 0.11;
  g.add(lid);
  return g;
}

export function makeCartoonCharacter({
  shirt = 0xd97248,
  apron = null,
  hat = false,
  skin = 0xf2c6a0,
  hair = 0x3b2416,
  pants = 0x3f3732,
}) {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x261e1a, roughness: 0.7 });

  const legs = [];
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.26, 8), legMat);
    leg.position.set(lx, 0.19, 0);
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.2), shoeMat);
    shoe.position.set(lx, 0.045, 0.03);
    shoe.castShadow = true;
    g.add(shoe);
    legs.push(leg);
  });

  const bodyMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.65 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 10), bodyMat);
  body.position.y = 0.6;
  body.castShadow = true;
  g.add(body);

  const armGeo = new THREE.CapsuleGeometry(0.068, 0.2, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.3, 0.6, 0);
  leftArm.rotation.z = 0.18;
  g.add(leftArm);
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.3, 0.6, 0);
  rightArm.rotation.z = -0.18;
  g.add(rightArm);

  if (apron !== null) {
    const aMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.4, 0.09),
      new THREE.MeshStandardMaterial({ color: apron, roughness: 0.85 })
    );
    aMesh.position.set(0, 0.52, 0.22);
    g.add(aMesh);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.1, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.85 })
    );
    pocket.position.set(0, 0.44, 0.27);
    g.add(pocket);
  }

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55 })
  );
  head.position.y = 1.09;
  head.castShadow = true;
  g.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1512 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf4a493, transparent: true, opacity: 0.55 });
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    eye.position.set(ex, 1.11, 0.22);
    g.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(ex * 1.4, 1.06, 0.205);
    g.add(cheek);
  });

  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshStandardMaterial({ color: hair, roughness: 0.85 })
  );
  hairMesh.position.set(0, 1.12, -0.02);
  g.add(hairMesh);

  if (hat) {
    const capColor = apron !== null ? apron : shirt;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.26, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.75 })
    );
    cap.position.y = 1.28;
    g.add(cap);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.03, 0.19),
      new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.75 })
    );
    brim.position.set(0, 1.24, 0.2);
    g.add(brim);
  }

  const cup = makeTakeawayCup();
  cup.position.set(0.32, 0.62, 0.24);
  cup.visible = false;
  g.add(cup);

  g.userData = { cup, leftArm, rightArm, legs };
  return g;
}

export function disposeCharacter(mesh) {
  mesh.userData.characterDisposed=true;
  const rig=mesh.userData.skinned;if(rig){rig.mixer.stopAllAction();rig.mixer.uncacheRoot(rig.visual);}
  const skeletons=new Set();
  const resources = new Set();
  mesh.traverse(obj => { if(obj.skeleton)skeletons.add(obj.skeleton);if(obj.geometry&&!obj.geometry.userData.sharedModel)resources.add(obj.geometry);for(const m of Array.isArray(obj.material)?obj.material:[obj.material])if(m&&!m.userData.sharedStreetAsset)resources.add(m); });
  skeletons.forEach(s=>s.dispose());resources.forEach(r => r.dispose());
}

export function makeRealisticCharacter(options) { const g=makeStreetCharacter(options,makeTakeawayCup); attachSkinnedGuest(g,options);return g; }

export function animateCharacter(mesh,phase,walking) {
  const swing = walking ? Math.sin(phase)*.46 : 0;
  const {legs,leftArm,rightArm} = mesh.userData;
  if (!legs) return;
  legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
  if(legs[0].userData.knee){legs[0].userData.knee.rotation.x=walking?Math.max(0,-swing)*.70:0;legs[1].userData.knee.rotation.x=walking?Math.max(0,swing)*.70:0;}
  leftArm.rotation.x = -swing; rightArm.rotation.x = swing;
  if(leftArm.userData.elbow)leftArm.userData.elbow.rotation.x=0;
  if(rightArm.userData.elbow){rightArm.userData.elbow.rotation.x=0;mesh.userData.cup.rotation.x=-swing;}
  advanceSkinnedGuest(mesh,phase,walking);
}
export function poseSeatedCharacter(mesh,amount=1,sip=0){
  const {legs,leftArm,rightArm,cup}=mesh.userData;
  if(!legs?.[0]?.userData.knee)return;
  const t=Math.max(0,Math.min(1,amount));
  for(const leg of legs){
    leg.rotation.x=-Math.PI/2*t;
    leg.userData.knee.rotation.x=Math.PI/2*t;
  }
  leftArm.rotation.x=-.27*t;
  rightArm.rotation.x=(-.32-.28*sip)*t;
  if(leftArm.userData.elbow)leftArm.userData.elbow.rotation.x=-.62*t;
  if(rightArm.userData.elbow){
    rightArm.userData.elbow.rotation.x=(-.95-.65*sip)*t;
    if(cup)cup.rotation.x=-(rightArm.rotation.x+rightArm.userData.elbow.rotation.x)+sip*.22;
  }
  seatSkinnedGuest(mesh,t,sip);
}


export class SceneManager {
  constructor(container, onInteract) {
    this.container = container;
    this.onInteract = onInteract;
    this.quality = 'medium';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf1e6d6);
    this.scene.fog = new THREE.Fog(0xf1e6d6, 22, 52);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.cameraCtrl = new CameraController(this.renderer.domElement);
    this.stationMeshes = new Map();
    this.stationHitTargets = [];
    this.particles = [];
    this.constructionAnimations = new Map();
    this.clock = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._setupLights();
    this.streetReflection=makeOutdoorReflection();
    this.streetSky=loadPhotographicSky((probe,sky)=>{
      if(this.streetReflection)this.streetReflection.dispose();
      this.streetReflection=probe;this.streetSky=sky;
      if(this.usesDetailedWorld){this.scene.environment=this._worldProbe();if(this.activeLocationId!=='cozy_cafe'||this.lightingBlend<.7)this.scene.background=sky;if(this.districtScene){this.districtScene.environment=probe;this.districtScene.background=sky;}}
    });
    this.urbanProbe=null;
    loadUrbanProbe(probe=>{this.urbanProbe=probe;if(this.usesDetailedWorld)this.scene.environment=this._worldProbe();});
    // Only the current detailed world is allocated. The old legacy builders
    // remain in source for reference but are no longer instantiated.
    this.locationGroup = null;
    this.usesDetailedWorld = true;
    this.streetStations = new Map();
    this.streetHitTargets = [];
    this.streetStationGroup = new THREE.Group();
    for (const st of STATIONS) {
      const {group, hitBox} = buildStreetStation(st, makeTakeawayCup);
      this.streetStations.set(st.id, group);
      this.streetHitTargets.push(hitBox);
      this.streetStationGroup.add(group);
    }
    this.scene.add(this.streetStationGroup);
    this.stationMeshes=this.streetStations;
    this.stationHitTargets=this.streetHitTargets;
    this.streetCar=null;
    this.ambientPedestrians = [
      {mesh:makeRealisticCharacter({shirt:0xc77851,skin:0xb67d56,hair:0x3b2416}),x:-11.4,z:4.52,direction:1},
      {mesh:makeRealisticCharacter({shirt:0x7f8cbd,skin:0xf2c6a0,hair:0x7f4f24}),x:8.6,z:4.52,direction:-1}
    ];
    for (const walker of this.ambientPedestrians) { walker.mesh.scale.setScalar(.94); this.scene.add(walker.mesh); }
    this.ownerAvatar = makeRealisticCharacter({shirt:0xf6e9d4,apron:0x437b75,hat:true,skin:0xdca57c});
    this.ownerAvatar.position.set(-3.5,.20,-.46);
    this.scene.add(this.ownerAvatar);
    this._buildVipInvestor();
    this.setQuality('medium');
    this._bindEvents();
    this.resize();
  }

  _worldProbe(){return ['street_cart','cozy_cafe'].includes(this.activeLocationId)&&this.urbanProbe?this.urbanProbe:this.streetReflection;}

  setQuality(level) {
    this.quality = GRAPHICS_PRESETS[level] ? level : 'medium';
    const preset = GRAPHICS_PRESETS[this.quality];
    const mobile=window.matchMedia?.("(pointer: coarse)").matches || this.container.clientHeight<440;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dpr, mobile && this.quality==="medium" ? 1.25 : preset.dpr));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.sunLight.castShadow = preset.shadows;
    if(this.districtSun)this.districtSun.castShadow=preset.shadows;
    const mapSize=this.quality==='ultra'?3072:this.quality==='high'?2048:1024;
    if(this.sunLight.shadow.mapSize.x!==mapSize){if(this.sunLight.shadow.map)this.sunLight.shadow.map.dispose();this.sunLight.shadow.map=null;this.sunLight.shadow.mapSize.set(mapSize,mapSize);}
    this.maxParticles = preset.maxParticles;
    this.syncWorldGraphics();
  }

  setLighting(mode){
    this.lightingMode=['day','night','auto'].includes(mode)?mode:'day';
    this.lightingBlend=this.lightingMode==='night'?1:0;
  }
  _updateCozyLighting(dt){
    if(this.activeLocationId!=='cozy_cafe'||!this.locationGroup)return;
    // Purely visual illumination: no economy or time-of-day gameplay effects.
    const target=this.lightingMode==='night'?1:this.lightingMode==='auto'?
      THREE.MathUtils.smoothstep(Math.sin(this.clock/180-1.2),.15,.94):0;
    this.lightingBlend=THREE.MathUtils.lerp(this.lightingBlend||0,target,Math.min(1,dt*1.7));
    const night=this.lightingBlend;
    this.hemi.intensity=THREE.MathUtils.lerp(.82,.40,night);
    this.hemi.color.setHex(0xd2eaff).lerp(new THREE.Color(0x526a9c),night);
    this.sunLight.intensity=THREE.MathUtils.lerp(2.25,.13,night);
    this.sunLight.color.setHex(0xfff6e6).lerp(new THREE.Color(0x9fb9ea),night);
    this.scene.environmentIntensity=THREE.MathUtils.lerp(.75,.14,night);
    this.renderer.toneMappingExposure=THREE.MathUtils.lerp(.96,1.05,night);
    this.scene.background=night>.72?new THREE.Color(0x17263c):(this.streetSky||new THREE.Color(0xa7bcc8));
    if(this.scene.fog)this.scene.fog.color.setHex(0xa7bcc8).lerp(new THREE.Color(0x27374e),night);
    const shell=this.locationGroup.getObjectByName('cozy_architecture');
    for(const material of shell?.userData.cozyWarmMaterials||[])material.emissiveIntensity=.85+night*2.5;
    for(const child of shell?.children||[])if(child.userData.cozyInteriorLight)child.intensity=.15+night*18;else if(child.userData.cozyStreetLight)child.intensity=night*12;
    const exterior=this.locationGroup.userData.cozyExterior;if(exterior)exterior.visible=this.cameraCtrl.zoom<.62;
  }

  syncWorldGraphics(){
    if(!this.locationGroup)return;
    const high=this.quality==='high'||this.quality==='ultra';
    this.locationGroup.traverse(o=>{if(o.userData.planarWater)o.visible=high;});
    const color=this.scene.fog?.color?.clone()||new THREE.Color(0xa7bcc8);
    this.scene.fog=this.cityFabric?(high?new THREE.FogExp2(color,.007):new THREE.Fog(color,48,130)):(high?new THREE.FogExp2(color,.013):new THREE.Fog(color,35,82));
  }

  resize() {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.cameraCtrl.resize(w, h);
  }

  _setupLights() {
    this.hemi = new THREE.HemisphereLight(0xfff9f0, 0xa29c87, 1.03);
    this.scene.add(this.hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff2dc, 1.55);
    this.sunLight.position.set(12, 18, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 12;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight,this.sunLight.target);
  }

  _buildEnvironment() {
    const tileTex = createTileTex('#f7ede0', '#ece0ce', 4);
    const patioTex = createTileTex('#dfd2be', '#d4c4ae', 6);

    // Base ground
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0xc9b89c, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 48), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.24;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Raised miniature cafe island platform
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.28, 10.6),
      new THREE.MeshStandardMaterial({ map: patioTex, roughness: 0.85 })
    );
    island.position.set(-0.2, -0.1, 0.6);
    island.receiveShadow = true;
    this.scene.add(island);

    // Interior warm tiled floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.08, 6.2),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.7 })
    );
    floor.position.set(-0.2, 0.06, -1.3);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Sidewalk path along front
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.1, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xd9ccb8, roughness: 0.9 })
    );
    sidewalk.position.set(0, 0.0, 4.4);
    sidewalk.receiveShadow = true;
    this.scene.add(sidewalk);

    // Back cafe wall (cream + coffee wainscoting)
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 3.2, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xfbf3e8, roughness: 0.85 })
    );
    wall.position.set(-0.2, 1.66, -4.35);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.scene.add(wall);

    const wainscot = new THREE.Mesh(
      new THREE.BoxGeometry(10.65, 1.05, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.78 })
    );
    wainscot.position.set(-0.2, 0.56, -4.33);
    this.scene.add(wainscot);

    // Striped awning
    this.awningMat = new THREE.MeshStandardMaterial({
      map: createAwningTex(0xd97248, 0xfff8ee),
      roughness: 0.65,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.14, 2.0), this.awningMat);
    awning.position.set(-0.2, 3.05, -3.45);
    awning.rotation.x = 0.25;
    awning.castShadow = true;
    this.scene.add(awning);

    // Readable sign board
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.88, 0.14),
      new THREE.MeshStandardMaterial({ map: createSignTex(), roughness: 0.55 })
    );
    sign.position.set(-0.2, 3.72, -4.1);
    sign.castShadow = true;
    this.scene.add(sign);

    // Menu chalkboard
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.25, 0.08),
      new THREE.MeshStandardMaterial({ map: createMenuTex(), roughness: 0.88 })
    );
    board.position.set(-0.2, 2.05, -4.12);
    this.scene.add(board);

    // Main front service counter
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.86, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x9c6a44, roughness: 0.7 })
    );
    counter.position.set(-0.2, 0.5, 0.6);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.scene.add(counter);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.11, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xfff9f0, roughness: 0.35 })
    );
    counterTop.position.set(-0.2, 0.96, 0.6);
    counterTop.castShadow = true;
    this.scene.add(counterTop);

    // Cash register on counter
    const reg = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.28, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x2f2926, roughness: 0.4, metalness: 0.4 })
    );
    reg.position.set(-1.6, 1.14, 0.58);
    this.scene.add(reg);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x7dffb3 })
    );
    screen.position.set(-1.6, 1.32, 0.72);
    screen.rotation.x = -0.35;
    this.scene.add(screen);

    // Tip jar
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.55 })
    );
    jar.position.set(-0.9, 1.15, 0.64);
    this.scene.add(jar);
    const coins = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xf7b731, metalness: 0.65, roughness: 0.25 })
    );
    coins.position.set(-0.9, 1.07, 0.64);
    this.scene.add(coins);

    // Coffee grinder with transparent bean hopper
    const grinderBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.19, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b3532, metalness: 0.45, roughness: 0.35 })
    );
    grinderBase.position.set(-2.45, 1.15, 0.56);
    this.scene.add(grinderBase);
    const hopper = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4e8d8, transparent: true, opacity: 0.5, roughness: 0.1 })
    );
    hopper.rotation.x = Math.PI;
    hopper.position.set(-2.45, 1.42, 0.56);
    this.scene.add(hopper);
    const beans = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x4e301e, roughness: 0.9 })
    );
    beans.position.set(-2.45, 1.36, 0.56);
    this.scene.add(beans);

    // Glass pastry display case with golden croissants
    const pastryGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.42, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xe6f4f7, transparent: true, opacity: 0.42, roughness: 0.08 })
    );
    pastryGlass.position.set(1.25, 1.22, 0.58);
    this.scene.add(pastryGlass);
    [-0.26, 0, 0.26].forEach((ox) => {
      const croissant = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.036, 6, 10, Math.PI * 1.25),
        new THREE.MeshStandardMaterial({ color: 0xe29b45, roughness: 0.72 })
      );
      croissant.position.set(1.25 + ox, 1.09, 0.58);
      croissant.rotation.x = Math.PI / 2;
      this.scene.add(croissant);
    });

    // Milk bottle duo & stacked cup dispenser
    [2.15, 2.38].forEach((mx) => {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.065, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.3 })
      );
      bottle.position.set(mx, 1.13, 0.62);
      this.scene.add(bottle);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8),
        new THREE.MeshStandardMaterial({ color: 0x78a875, roughness: 0.5 })
      );
      cap.position.set(mx, 1.27, 0.62);
      this.scene.add(cap);
    });
    const cupStack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.075, 0.38, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff4e5, roughness: 0.4 })
    );
    cupStack.position.set(2.8, 1.2, 0.58);
    this.scene.add(cupStack);

    // Asphalt road in front of the sidewalk + dashed lane line + pedestrian crosswalk
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.1, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.92 })
    );
    road.position.set(0, -0.1, 7.65);
    road.receiveShadow = true;
    this.scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfff4dc });
    for (let rx = -14; rx <= 14; rx += 2.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(rx, -0.045, 7.65);
      this.scene.add(dash);
    }
    for (let cz = 6.0; cz <= 9.2; cz += 0.65) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), dashMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(3.4, -0.042, cz);
      this.scene.add(stripe);
    }

    // Background pastel storefronts framing the miniature street block
    const buildingDefs = [
      { x: -8.6, w: 4.4, h: 5.2, color: 0xf4dfd0 },
      { x: 8.6, w: 4.8, h: 5.8, color: 0xdce7dc },
    ];
    buildingDefs.forEach((b) => {
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, 3.8),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.88 })
      );
      bMesh.position.set(b.x, b.h / 2 - 0.15, -3.2);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      this.scene.add(bMesh);

      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.25, 0.28, 4.0),
        new THREE.MeshStandardMaterial({ color: 0x503629, roughness: 0.8 })
      );
      roofTrim.position.set(b.x, b.h - 0.1, -3.2);
      this.scene.add(roofTrim);

      // Warm lit window
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 1.3),
        new THREE.MeshBasicMaterial({ color: 0xffe9b5 })
      );
      win.position.set(b.x, 1.9, -1.28);
      this.scene.add(win);
    });

    // Cute wooden street bench on sidewalk
    const benchSeat = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.12, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.78 })
    );
    benchSeat.position.set(2.4, 0.42, 4.95);
    benchSeat.castShadow = true;
    this.scene.add(benchSeat);
    const benchBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.46, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.8 })
    );
    benchBack.position.set(2.4, 0.72, 4.7);
    this.scene.add(benchBack);

    // Trash bin
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.58, 10),
      new THREE.MeshStandardMaterial({ color: 0x5f8d65, roughness: 0.7 })
    );
    bin.position.set(4.5, 0.32, 4.85);
    bin.castShadow = true;
    this.scene.add(bin);

    // Passing background mini vehicle
    this.streetCar = new THREE.Group();
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.72, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xe98456, roughness: 0.4, metalness: 0.15 })
    );
    carBody.position.y = 0.58;
    carBody.castShadow = true;
    this.streetCar.add(carBody);
    const carCabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.56, 1.02),
      new THREE.MeshStandardMaterial({ color: 0xfff4e5, roughness: 0.35 })
    );
    carCabin.position.set(-0.15, 1.12, 0);
    this.streetCar.add(carCabin);
    const wGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.2, 10);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9 });
    [[-0.6, 0.58], [0.6, 0.58], [-0.6, -0.58], [0.6, -0.58]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wGeo, wMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.24, wz);
      this.streetCar.add(wheel);
    });
    this.streetCar.position.set(-14, -0.05, 8.55);
    this.scene.add(this.streetCar);

    // Queue stanchion rope indicator
    [-2.4, -0.2, 2.0].forEach((qx) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0xd99b52, metalness: 0.5, roughness: 0.35 })
      );
      post.position.set(qx, 0.28, 2.85);
      this.scene.add(post);
    });

    // Outdoor patio tables with sage umbrellas
    this._addPatioTable(-4.0, 2.7, 0x5f8d65);
    this._addPatioTable(3.9, 2.7, 0xd97248);

    // Potted plants & trees
    this._addPlant(-5.1, -3.2, 1.1);
    this._addPlant(4.7, -3.2, 1.05);
    this._addPlant(-5.2, 0.9, 0.85);
    this._addPlant(4.9, 0.9, 0.85);

    // Streetlamp
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.08, 3.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x2c2420, metalness: 0.55, roughness: 0.4 })
    );
    pole.position.set(-5.4, 1.65, 4.1);
    pole.castShadow = true;
    this.scene.add(pole);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
    );
    globe.position.set(-5.4, 3.42, 4.1);
    this.scene.add(globe);

    // Coffee bean sack props
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xbc966a, roughness: 0.95 });
    const sack = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.26, 5, 8), sackMat);
    sack.position.set(-4.6, 0.34, -0.5);
    sack.rotation.z = 0.2;
    this.scene.add(sack);
  }

  _addPatioTable(x, z, umbrellaColor) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.68, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2619 })
    );
    leg.position.set(x, 0.34, z);
    this.scene.add(leg);

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.07, 14),
      new THREE.MeshStandardMaterial({ color: 0xfff4e6, roughness: 0.45 })
    );
    top.position.set(x, 0.7, z);
    top.castShadow = true;
    top.receiveShadow = true;
    this.scene.add(top);

    const umbPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
    );
    umbPole.position.set(x, 1.65, z);
    this.scene.add(umbPole);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.75 })
    );
    canopy.position.set(x, 2.55, z);
    canopy.castShadow = true;
    this.scene.add(canopy);
  }

  _addPlant(x, z, scale = 1) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * scale, 0.22 * scale, 0.42 * scale, 10),
      new THREE.MeshStandardMaterial({ color: 0xc97049, roughness: 0.8 })
    );
    pot.position.set(x, 0.21 * scale, z);
    pot.castShadow = true;
    this.scene.add(pot);

    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x5f8d65, roughness: 0.82 })
    );
    bush.position.set(x, 0.75 * scale, z);
    bush.castShadow = true;
    this.scene.add(bush);
  }

  _buildStations() {
    STATIONS.forEach((st) => {
      const g = new THREE.Group();
      g.position.set(st.pos.x, 0.08, st.pos.z);

      // Base cabinet
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.82, 1.0),
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.62 })
      );
      base.position.y = 0.41;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      // Top slab
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.1, 1.12),
        new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.35 })
      );
      top.position.y = 0.86;
      top.castShadow = true;
      g.add(top);

      // Unique machine silhouette
      const machine = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.54, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x3b3532, metalness: 0.45, roughness: 0.32 })
      );
      machine.position.set(0, 1.18, -0.05);
      machine.castShadow = true;
      g.add(machine);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.09, 0.56),
        new THREE.MeshStandardMaterial({ color: st.accent, metalness: 0.35, roughness: 0.35 })
      );
      trim.position.set(0, 1.46, -0.05);
      g.add(trim);

      // Gold milestone crown (visible from Lv 10+)
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.04, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.75, roughness: 0.22 })
      );
      crown.position.set(0, 1.66, -0.05);
      crown.rotation.x = Math.PI / 2;
      crown.visible = false;
      g.add(crown);

      // Status LED
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x4ade80 })
      );
      led.position.set(0, 1.24, 0.23);
      g.add(led);

      // Recognizable machine details (portafilters, gauge, blender, oven glow, matcha bowl)
      const beforeDetail = new Set(g.children);
      buildDetailedStationVisual(st, g);
      const details = g.children.filter(child => !beforeDetail.has(child));

      // Completed product cup on counter
      const readyCup = makeTakeawayCup(0xfff8f0, st.accent);
      readyCup.position.set(0.45, 1.0, 0.28);
      readyCup.visible = false;
      g.add(readyCup);

      // Locked placeholder pad
      const lockPad = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.14, 1.0),
        new THREE.MeshStandardMaterial({ color: 0xbda892, roughness: 0.9 })
      );
      lockPad.position.y = 0.07;
      lockPad.visible = false;
      g.add(lockPad);

      // Invisible hit box for easy mobile tapping
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 1.75, 1.25),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 0.85;
      hitBox.userData = { type: 'station', stationId: st.id };
      g.add(hitBox);
      this.stationHitTargets.push(hitBox);

      g.userData = { stationId: st.id, base, top, machine, trim, crown, led, readyCup, lockPad, details, bounce: 0 };
      this.scene.add(g);
      this.stationMeshes.set(st.id, g);
    });
  }

  _buildVipInvestor() {
    this.vipGroup = makeRealisticCharacter({
      shirt: 0x2d6a4f,
      apron: null,
      hat: true,
      hair: 0x1e1815,
      pants: 0x222024,
    });
    this.vipGroup.scale.setScalar(1.04);
    this.vipGroup.position.set(-4.2, 0.05, 4.3);
    this.vipGroup.visible = false;
    this.vipGroup.traverse((child) => {
      if (child.isMesh) {
        child.userData = { type: 'vip' };
      }
    });
    this.scene.add(this.vipGroup);
  }

  setVipVisible(active) {
    this.vipGroup.visible = active;
  }

  disposeWorld(root){
    if(!root)return;
    const geometries=new Set(),materials=new Set(),textures=new Set();
    root.traverse(o=>{
      o.userData.modelDisposed=true;
      if(o.isReflector||o.isInstancedMesh)o.dispose();
      if(o.geometry&&!o.geometry.userData.sharedModel)geometries.add(o.geometry);
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m||m.userData.sharedStreetAsset)continue;
        materials.add(m);
        for(const name of ['map','normalMap','roughnessMap','alphaMap','metalnessMap'])if(m[name])textures.add(m[name]);
      }
    });
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  }

  syncCityEstate(state,builtId=null) {
    if(state.cafeFocus||!this.cityFabric)return false;
    if(!this.cityEstateRoot||this.cityEstateRoot.parent!==this.cityFabric){
      this.cityEstateRoot=new THREE.Group();this.cityEstateRoot.name='owned_city_estate';
      this.cityFabric.add(this.cityEstateRoot);this.cityEstateMap=new Map();
    }
    for(const site of CITY_SITES){
      const status=citySiteState(state,site),signature=citySiteSignature(status);
      const old=this.cityEstateMap.get(site.id);
      if(old?.userData.signature===signature)continue;
      if(old){
        const development=old.getObjectByName('site_development');
        if(development)this.constructionAnimations.delete(development);
        const expansion=old.getObjectByName('branch_expansion');if(expansion)this.constructionAnimations.delete(expansion);
        this.cityEstateRoot.remove(old);this.disposeWorld(old);
      }
      const lot=makeCitySite(site,status);this.cityEstateRoot.add(lot);this.cityEstateMap.set(site.id,lot);
      lot.updateWorldMatrix(true,true);lot.userData.labelTop=new THREE.Box3().setFromObject(lot).max.y+.40;
      if(builtId===site.id&&status.owned){
        const expanded=old&&(old.userData.siteStatus.expansionStage!==(status.expansionStage||0)||!!old.userData.siteStatus.expansionJob!==!!status.expansionJob);
        const body=expanded?lot.getObjectByName('branch_expansion'):lot.getObjectByName('site_development');
        if(body)this.animateConstruction(body,new THREE.Vector3(site.x,.18,site.z),true);
      }
    }
    return true;
  }
  syncDeliveryVisual(logistics,now,follow=false){
    // The truck belongs to the home municipal map only, never a visited city.
    const root=this.cityFabric,shipment=logistics?.shipment;
    if(!root||this.districtKind==='visit')return null;
    if(this.deliveryTruck&&this.deliveryTruck.parent!==root){
      if(!this.deliveryTruck.userData.modelDisposed){this.deliveryTruck.parent?.remove(this.deliveryTruck);this.disposeWorld(this.deliveryTruck);}
      this.deliveryTruck=null;
    }
    if(shipment){
      if(!this.deliveryTruck){this.deliveryTruck=createDeliveryTruck();root.add(this.deliveryTruck);}
      const position=updateDeliveryTruck(this.deliveryTruck,shipment,now);
      if(follow){
        this.cameraCtrl.desiredTarget.set(position.x,1.55,position.z);
        this.cameraCtrl._clampTarget(this.cameraCtrl.desiredTarget);
      }
    }else if(this.deliveryTruck){
      root.remove(this.deliveryTruck);this.disposeWorld(this.deliveryTruck);this.deliveryTruck=null;
    }
    const stock=logistics?.stock||0;
    if(this.deliveryStockMesh&&(this.deliveryStockMesh.parent!==root||this.deliveryStockCount!==stock)){
      if(!this.deliveryStockMesh.userData.modelDisposed){this.deliveryStockMesh.parent?.remove(this.deliveryStockMesh);this.disposeWorld(this.deliveryStockMesh);}
      this.deliveryStockMesh=null;
    }
    if(stock>0&&!this.deliveryStockMesh){this.deliveryStockMesh=createStockCrates(stock);root.add(this.deliveryStockMesh);this.deliveryStockCount=stock;}
    return this.deliveryTruck?.position||null;
  }

  getCityMarkerProjections(state,{future=false,selected=null}={}){
    if(!this.cityFabric||!this.cityEstateMap||(this.districtScene&&this.districtKind!=='city'))return [];
    const cityMode=this.districtKind==='city'||this.cameraCtrl.zoom<.87||Math.hypot(this.cameraCtrl.target.x,this.cameraCtrl.target.z)>8;
    if(!cityMode)return [];
    const result=[];
    if(this.districtKind!=='city'){
      const pos=new THREE.Vector3(0,this.activeLocationId==='cozy_cafe'?4.65:3.85,-.50);
      const projection=this.projectToScreen(pos);
      const active=LOCATIONS.find(l=>l.id===this.activeLocationId);
      if(active)result.push({...projection,id:'active_cafe_board',kind:'cafes',owned:true,name:active.name,caption:'MY CAFE · ACTIVE',priority:100});
    }
    for(const lot of this.cityEstateMap.values()){
      const site=lot.userData.citySite,s=lot.userData.siteStatus;
      if(s.active&&this.districtKind!=='city'&&selected!==site.id)continue;
      const nextCafe=site.kind==='cafes'&&site.index===Math.max(state.locationIndex||0,state.highestLocationIndex||0)+1;
      if(!s.owned&&!future&&!nextCafe&&selected!==site.id)continue;
      const pos=new THREE.Vector3(site.x,lot.userData.labelTop||1.8,site.z);
      const projection=this.projectToScreen(pos);
      const caption=s.owned?(site.kind==='factories'?'MY FACTORY · LV '+s.level:site.kind==='properties'?'MY PROPERTY':s.expansionJob?'UNDER CONSTRUCTION':s.active?'MY CAFE · ACTIVE':s.expansionStage?'MY CAFE · EXPANDED':'MY CAFE · OPERATING'):(nextCafe?'NEXT CAFE':'FUTURE PLOT');
      result.push({...projection,id:site.id,kind:site.kind,owned:s.owned,name:site.entry.name,caption,priority:selected===site.id?120:s.active?100:s.owned?site.kind==='factories'?90:80:nextCafe?35:20});
    }
    return result;
  }
  focusCitySite(id){
    const lot=this.cityEstateMap?.get(id);
    if(!this.cityFabric||!lot)return false;
    const developing=lot.userData.siteStatus.expansionStage||lot.userData.siteStatus.expansionJob;
    const height=lot.userData.labelTop||1.8;
    this.cameraCtrl.focusOn({x:lot.position.x,y:developing?Math.max(1.8,height*.65):Math.max(3.7,height+1.8),z:lot.position.z},developing ? .78 : .72);
    return true;
  }
  citySiteHit(ray){
    if(!this.cityFabric||!this.cityEstateMap)return null;
    let nearest=null,dist=Infinity;
    for(const lot of this.cityEstateMap.values()){
      const site=lot.userData.citySite;
      const bounds=new THREE.Box3(new THREE.Vector3(site.x-4.35,0,site.z-3.65),
        new THREE.Vector3(site.x+4.35,lot.userData.siteStatus.owned?(site.kind==='cafes'&&site.index===3?8.0:site.kind==='properties'&&site.index===3?8.0:4.4):1.5,site.z+3.65));
      const hit=ray.intersectBox(bounds,new THREE.Vector3());
      if(hit&&hit.distanceToSquared(ray.origin)<dist){dist=hit.distanceToSquared(ray.origin);nearest=site;}
    }
    return nearest;
  }

  enterCityOverview(state,builtId=null){
    // Urban cafés are already in the city. Other venues retain their own
    // detailed operations and open this same municipal overview on demand.
    if(this.cityFabric){this.syncCityEstate(state,builtId);return true;}
    this.exitDistrict(false);
    const mapScene=new THREE.Scene();mapScene.background=this.streetSky||new THREE.Color(0xb8d6e8);
    mapScene.environment=this.urbanProbe||this.streetReflection;mapScene.environmentIntensity=.65;
    mapScene.fog=new THREE.Fog(0xa7bcc8,48,130);
    const hemi=new THREE.HemisphereLight(0xd1eaff,0xa7a59b,.82);mapScene.add(hemi);
    const sun=new THREE.DirectionalLight(0xfff3df,2.2);sun.position.set(-10,16,11);
    sun.castShadow=this.quality!=='low';sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});sun.shadow.normalBias=.015;mapScene.add(sun,sun.target);
    this.districtRoot=buildCityFabric({cozy:true,overview:true});
    this.cityFabric=this.districtRoot;this.cityEstateRoot=null;this.cityEstateMap=null;
    mapScene.add(this.districtRoot);this.districtScene=mapScene;this.districtSun=sun;this.districtKind='city';
    this.cameraCtrl.setStreetLayout(true,true);this.cameraCtrl.zoom=.36;this.cameraCtrl._applyFrustum();
    this.syncCityEstate(state,builtId);return true;
  }

  // Visitors render a separate, disposable municipal scene. Never replace the
  // local city estate, location group, customer simulation or saved state.
  enterWorldVisit(preview){
    this.exitDistrict(false);
    const scene=new THREE.Scene();scene.background=this.streetSky||new THREE.Color(0xb8d6e8);
    scene.environment=this.urbanProbe||this.streetReflection;scene.environmentIntensity=.65;
    scene.fog=new THREE.Fog(0xa7bcc8,48,130);
    const hemi=new THREE.HemisphereLight(0xd1eaff,0xa7a59b,.82);scene.add(hemi);
    const sun=new THREE.DirectionalLight(0xfff3df,2.2);sun.position.set(-10,16,11);
    sun.castShadow=this.quality!=='low';sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});sun.shadow.normalBias=.015;scene.add(sun,sun.target);
    const root=buildCityFabric({cozy:true,overview:true});
    const estate=new THREE.Group();estate.name='visitor_city_estate';root.add(estate);
    this.visitEstateMap=new Map();
    for(const site of CITY_SITES){
      const status=citySiteState(preview,site);
      // Static depiction of the snapshot; never create interactive station
      // hit targets or start a second simulation for the foreign businesses.
      if(site.kind==='cafes'){status.active=false;status.manageable=status.owned;}
      const lot=makeCitySite(site,status);estate.add(lot);
      lot.updateWorldMatrix(true,true);lot.userData.labelTop=new THREE.Box3().setFromObject(lot).max.y+.40;
      this.visitEstateMap.set(site.id,lot);
    }
    scene.add(root);this.districtScene=scene;this.districtRoot=root;this.districtSun=sun;this.districtKind='visit';
    this.cameraCtrl.setStreetLayout(true,true);
    const last=LOCATIONS[preview.highestLocationIndex]?.id;
    this.focusVisitSite('cafe_'+last);
    // Snap the initial visit target, avoiding the long pan across the map.
    this.cameraCtrl.target.copy(this.cameraCtrl.desiredTarget);this.cameraCtrl._updateCameraPos();
  }
  enterCafeVisit(preview){
    this.exitDistrict(false);
    const scene=new THREE.Scene();scene.background=this.streetSky||new THREE.Color(0xb8d6e8);
    scene.environment=this.urbanProbe||this.streetReflection;scene.environmentIntensity=.65;scene.fog=new THREE.Fog(0xa7bcc8,35,105);
    scene.add(new THREE.HemisphereLight(0xd1eaff,0xa7a59b,.82));
    const sun=new THREE.DirectionalLight(0xfff3df,2.2);sun.position.set(-10,16,11);sun.castShadow=this.quality!=='low';sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.015;scene.add(sun,sun.target);
    const tier=preview.locationIndex||0,style=preview.demoStyle|| (tier?'cozy_cafe':'street_cart'),next=style==='street_cart'?buildStreetCartScene():buildDetailedLocation(style,tier);
    const root=next.root;root.add(buildCityFabric({cozy:tier>0,decorative:true}));scene.add(root);
    for(const st of STATIONS){
      const lvl=preview.stations?.[st.id]||0;if(!lvl)continue;
      const {group,hitBox}=buildStreetStation(st,makeTakeawayCup);finishDetailedStation(group,style);
      hitBox.removeFromParent();hitBox.geometry?.dispose();
      group.userData.lockPad.visible=false;group.userData.readyCup.visible=false;group.userData.tier2.visible=lvl>=10;group.userData.crown.visible=lvl>=25;root.add(group);
    }
    for(const group of next.kioskMilestones||[])group.visible=(preview.stations?.espresso||0)>=group.userData.upgradeThreshold;
    for(const [type,groups] of Object.entries(next.upgradeGroups||{}))for(const group of groups)group.visible=(preview.upgrades?.[type]||0)>=group.userData.upgradeThreshold;
    this.districtScene=scene;this.districtRoot=root;this.districtSun=sun;this.districtKind='visit';this.visitEstateMap=new Map();
    this.cameraCtrl.setStreetLayout(true,true,tier>=4?.70:tier>=2?.81:tier===1?.91:1);
  }
  focusVisitSite(id){
    const lot=this.visitEstateMap?.get(id);if(this.districtKind!=='visit'||!lot||!lot.userData.siteStatus.owned)return false;
    this.cameraCtrl.focusOn({x:lot.position.x,y:Math.max(3.7,lot.userData.labelTop+1.8),z:lot.position.z},.65);
    return true;
  }
  getVisitMarkerProjections(selected=null){
    if(this.districtKind!=='visit')return [];
    return [...(this.visitEstateMap?.values()||[])].filter(lot=>lot.userData.siteStatus.owned).map(lot=>{
      const site=lot.userData.citySite,s=lot.userData.siteStatus;
      const caption=site.kind==='cafes'?'PLAYER CAFE':site.kind==='factories'?'FACTORY · LV '+s.level:'PLAYER PROPERTY';
      return {...this.projectToScreen(new THREE.Vector3(site.x,lot.userData.labelTop,site.z)),id:'visit_'+site.id,kind:site.kind,owned:true,name:site.entry.name,caption,priority:selected===site.id?120:80};
    });
  }

  enterDistrict(kind,state,builtId=null){
    this.exitDistrict(false);
    const district=new THREE.Scene();district.background=this.streetSky||new THREE.Color(0xa7bcc8);
    district.environment=this.streetReflection;district.environmentIntensity=.48;
    district.fog=new THREE.Fog(0xa7bcc8,50,95);
    const hemi=new THREE.HemisphereLight(0xc4def1,0x8d8174,.38);district.add(hemi);
    const sun=new THREE.DirectionalLight(0xffdfb7,2.25);sun.position.set(-15,25,16);
    sun.castShadow=this.quality!=='low';sun.shadow.mapSize.set(1024,1024);
    const d=23;sun.shadow.camera.left=-d;sun.shadow.camera.right=d;sun.shadow.camera.top=d;sun.shadow.camera.bottom=-d;sun.shadow.normalBias=.025;
    district.add(sun);
    this.districtRoot=buildEmpireDistrict(kind,state);district.add(this.districtRoot);
    this.districtScene=district;this.districtSun=sun;this.districtKind=kind;this.cameraCtrl.setDistrictLayout();
    const built=builtId&&this.districtRoot.getObjectByName(builtId);if(built){const base=built.scale.clone();built.scale.setScalar(.10);this.districtBuild={group:built,base,elapsed:0};}
  }
  exitDistrict(resetCamera=true){
    if(!this.districtScene)return;
    const wasCity=this.districtKind==='city',wasVisit=this.districtKind==='visit';
    this.disposeWorld(this.districtRoot);
    if(this.districtSun?.shadow.map)this.districtSun.shadow.map.dispose();
    this.districtScene=null;this.districtRoot=null;this.districtSun=null;this.districtKind=null;this.districtBuild=null;
    if(wasVisit)this.visitEstateMap=null;
    if(wasCity){this.cityFabric=null;this.cityEstateRoot=null;this.cityEstateMap=null;for(const [g,a] of this.constructionAnimations)if(g.userData.modelDisposed)this.constructionAnimations.delete(g);}
    if(resetCamera)this.cameraCtrl.setStreetLayout(true,!!this.cityFabric,this.homeCafeZoom||1);
  }

  applyLocation(loc) {
    this.exitDistrict(false);
    const visualId=loc.visualId||loc.id,focused=Number.isInteger(loc.focusTier),key=visualId+':'+(focused?loc.focusTier:'legacy')+':'+(loc.branchId||'home');
    const street=visualId==='street_cart';
    this.isStreet=street;
    this.usesDetailedWorld=true;
    if(this.activeLocationKey!==key || !this.locationGroup){
      // Finish in-flight construction and remove temporary effects before
      // disposing the old scene. Shared texture/material caches survive.
      for(const [group,a] of this.constructionAnimations){
        group.scale.copy(a.base);
        if(a.scaffold){this.scene.remove(a.scaffold);disposeCharacter(a.scaffold);}
      }
      this.constructionAnimations.clear();
      for(const p of this.particles){this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();}
      this.particles.length=0;
      if(this.locationGroup){
        this.scene.remove(this.locationGroup);
        this.disposeWorld(this.locationGroup);
      }
      const next=street?buildStreetCartScene():buildDetailedLocation(visualId,focused?loc.focusTier:1,loc.branchId!=='home'?loc.branchName:null);
      this.locationGroup=next.root;
      this.cityEstateRoot=null;this.cityEstateMap=null;
      this.cityFabric=(focused||street||visualId==='cozy_cafe')?buildCityFabric({cozy:!street,decorative:focused}):null;
      if(this.cityFabric)this.locationGroup.add(this.cityFabric);
      this.streetCar=next.car;
      this.streetUpgradeGroups=next.upgradeGroups;
      this.kioskMilestones=next.kioskMilestones;
      this.activeLocationId=visualId;this.activeLocationKey=key;this.cafeWorks=null;this.pedestrianRevision=(this.pedestrianRevision||0)+1;
      this.scene.add(next.root);
    }
    this.scene.background=this.streetSky||new THREE.Color(loc.skyColor);
    this.scene.environment=this._worldProbe();
    this.scene.environmentIntensity=visualId==='airport_lounge'?.64:.63;
    this.scene.backgroundIntensity=1;
    this.scene.fog=new THREE.Fog(visualId==='rooftop_cafe'?0xb9b5ad:0xa7bcc8,35,82);
    this.syncWorldGraphics();
    this.hemi.color.setHex(0xd1eaff);this.hemi.groundColor.setHex(0xa7a59b);this.hemi.intensity=visualId==='airport_lounge'?.64:.75;
    this.sunLight.color.setHex(visualId==='rooftop_cafe'?0xffd5ac:0xfff0d9);
    this.sunLight.intensity=visualId==='airport_lounge'?1.85:2.35;
    this.sunLight.position.set(-10,16,11);
    this.sunLight.target.position.set(0,0,0);
    Object.assign(this.sunLight.shadow.camera,{left:-12,right:12,top:12,bottom:-12});this.sunLight.shadow.camera.updateProjectionMatrix();
    this.sunLight.shadow.normalBias=.013;
    this.renderer.toneMappingExposure=visualId==='airport_lounge'?1.02:1.06;
    this.stationMeshes=this.streetStations;this.stationHitTargets=this.streetHitTargets;
    for(const g of this.stationMeshes.values())finishDetailedStation(g,visualId);
    this.homeCafeZoom=focused?(loc.focusTier>=4?.70:loc.focusTier>=2?.81:loc.focusTier===1?.91:1):1;
    this.cameraCtrl.setStreetLayout(true,!!this.cityFabric,this.homeCafeZoom);
    // The same front service lane is preserved for compatibility with saved
    // stations and the current queue simulation; no agents walk into scenery.
    for(const walker of this.ambientPedestrians)walker.mesh.visible=true;
  }


  syncCafeConstruction(job){
    if(this.cafeWorks&&(!job||this.cafeWorks.userData.target!==job.target)){this.cafeWorks.removeFromParent();this.disposeWorld(this.cafeWorks);this.cafeWorks=null;this.pedestrianRevision=(this.pedestrianRevision||0)+1;}
    if(job&&!this.cafeWorks&&this.locationGroup){this.cafeWorks=createCafeWorks(job.target);this.locationGroup.add(this.cafeWorks);this.pedestrianRevision=(this.pedestrianRevision||0)+1;}
  }
  getWalkSurface(x,z){return walkSurfaceHeight(this.activeLocationId,x,z);}
  groundCharacter(mesh){groundSkinnedGuest(mesh,this.getWalkSurface(mesh.position.x,mesh.position.z));}
  getDiningOptions(){
    const seats=[],obstacles=[{minX:-5.12,maxX:5.12,minZ:-4.8,maxZ:1.27}];
    if(this.activeLocationId==='cozy_cafe')for(const x of [-7.50,7.50])obstacles.push({minX:x-.20,maxX:x+.20,minZ:-6.10,maxZ:1.34});
    if(!this.locationGroup)return {seats,obstacles};
    this.locationGroup.updateMatrixWorld(true);
    // Exclude remote city plots from ALL pedestrian navigation. Include
    // actual planter/bench/tree footprints and physical dining table bounds.
    const visit=g=>{
      if(!g.visible||g===this.cityFabric||this.constructionAnimations.has(g))return;
      const footprint=g.userData.walkObstacle,seatReady=g.userData.seatingReady&&g.userData.seatAnchors;
      const center=(footprint||seatReady)?g.getWorldPosition(new THREE.Vector3()):null;
      if(footprint&&Math.abs(center.x)<12.8&&center.z>-5.6&&center.z<5.5){
        obstacles.push({group:g.uuid,minX:center.x-footprint.w/2-.12,maxX:center.x+footprint.w/2+.12,minZ:center.z-footprint.d/2-.12,maxZ:center.z+footprint.d/2+.12});
      }
      if(seatReady){

      const bounds=g.userData.seatBounds;
      if(bounds)obstacles.push({group:g.uuid,minX:center.x+bounds.minX-.15,maxX:center.x+bounds.maxX+.15,minZ:center.z+bounds.minZ-.15,maxZ:center.z+bounds.maxZ+.15});
      for(const [i,anchor] of g.userData.seatAnchors.entries()){
        const pos=g.localToWorld(new THREE.Vector3(anchor.x,anchor.y,anchor.z));
        const h=anchor.heading,fx=Math.sin(h),fz=Math.cos(h);
        const sideA={x:pos.x+fz*.78-fx*.15,z:pos.z-fx*.78-fz*.15};
        const sideB={x:pos.x-fz*.78-fx*.15,z:pos.z+fx*.78-fz*.15};
        const approaches=[sideA,sideB].sort((a,b)=>b.z-a.z);
        seats.push({id:g.uuid+':'+i,group:g.uuid,x:pos.x,y:pos.y,z:pos.z,heading:h,approaches});
      }}
      for(const child of g.children)visit(child);
    };visit(this.locationGroup);
    return {seats,obstacles};
  }

  syncStations(stationLevels, readyMap = {}) {
    const espressoLevel=stationLevels.espresso||0;
    if(this.kioskMilestones)for(const group of this.kioskMilestones)group.visible=espressoLevel>=group.userData.upgradeThreshold;
    STATIONS.forEach((st) => {
      const lvl = stationLevels[st.id] || 0;
      const g = this.stationMeshes.get(st.id);
      if (!g) return;
      const unlocked = lvl > 0;
      g.userData.base.visible = unlocked;
      g.userData.top.visible = unlocked;
      if(g.userData.drawer)g.userData.drawer.visible=unlocked;
      if(g.userData.handle)g.userData.handle.visible=unlocked;
      if (g.userData.details) g.userData.details.forEach(detail => detail.visible = unlocked);
      if (g.userData.tier2) g.userData.tier2.visible = unlocked && lvl >= 10;
      g.userData.machine.visible = unlocked;
      g.userData.trim.visible = unlocked && (!g.userData.street || lvl >= 5);
      g.userData.led.visible = unlocked;
      g.userData.lockPad.visible = !unlocked;
      g.userData.crown.visible = unlocked && lvl >= (g.userData.street ? 25 : 10);
      g.userData.readyCup.visible = unlocked && !!readyMap[st.id];
    });
  }

  syncUpgrades(levels, changedId = null) {
    if(changedId)this.pedestrianRevision=(this.pedestrianRevision||0)+1;
    if (!this.streetUpgradeGroups) return;
    for (const [type,groups] of Object.entries(this.streetUpgradeGroups)) {
      const level=levels[type]||0;
      let newest=null;
      for(const group of groups){
        const was=group.visible;
        group.visible=level>=group.userData.upgradeThreshold;
        if(group.visible) newest=group;
        if(this.usesDetailedWorld && changedId===type && group.visible&&!was)this.animateConstruction(group,group.position.clone().add(new THREE.Vector3(0,.45,0)),true);
      }
      if(this.usesDetailedWorld && changedId===type && newest && !this.constructionAnimations.has(newest)){
        this.animateConstruction(newest,newest.position.clone().add(new THREE.Vector3(0,.45,0)),false);
      }
    }
  }

  upgradeStation(stationId, unlocked=false, previousLevel=0, nextLevel=0) {
    if(this.usesDetailedWorld && stationId==='espresso'){
      for(const milestone of this.kioskMilestones){const threshold=milestone.userData.upgradeThreshold;if(previousLevel<threshold&&nextLevel>=threshold)this.animateConstruction(milestone,milestone.position.clone().add(new THREE.Vector3(0,.65,0)),true);}
    }
    const g=this.stationMeshes.get(stationId);
    if(!g)return;
    const target=unlocked?g:g.userData.machine;
    this.animateConstruction(target,g.position.clone().add(new THREE.Vector3(0,1.1,0)),unlocked);
  }

  animateConstruction(group,worldPos,reveal=false){
    const existing=this.constructionAnimations.get(group);
    const base=existing?.base||group.scale.clone();
    if(existing?.scaffold){this.scene.remove(existing.scaffold);disposeCharacter(existing.scaffold);}
    const animation={base,elapsed:0,reveal,scaffold:null};
    this.constructionAnimations.set(group,animation);
    if(reveal)group.scale.copy(base).multiplyScalar(.08);
    if(this.quality==='low')return;
    // A tiny temporary scaffold makes architectural upgrades feel built, not recoloured.
    if(group.name.startsWith('kiosk_expansion_') && reveal){
      const scaffold=new THREE.Group();scaffold.position.set(worldPos.x,.07,worldPos.z);
      const material=new THREE.MeshStandardMaterial({color:0xc29656,roughness:.8});
      const post=(w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);scaffold.add(m);};
      for(const x of [-.61,.61])for(const z of [-.64,.64])post(.055,1.38,.055,x,.69,z);
      for(const y of [.32,1.20])for(const z of [-.64,.64])post(1.23,.055,.055,0,y,z);
      for(const y of [.32,1.20])for(const x of [-.61,.61])post(.055,.055,1.33,x,y,0);
      this.scene.add(scaffold);animation.scaffold=scaffold;
    }
    // A short ring and warm construction dust, never a delay or another transaction.
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,32),new THREE.MeshBasicMaterial({color:0xf3d09a,transparent:true,opacity:.85}));
    ring.rotation.x=-Math.PI/2;ring.position.set(worldPos.x,.14,worldPos.z);
    this.scene.add(ring);this.particles.push({mesh:ring,vx:0,vy:0,vz:0,life:0,maxLife:.70,grow:2.1});
    for(let i=0;i<Math.min(10,this.maxParticles-this.particles.length);i++){
      const angle=i*Math.PI*2/10;
      const dust=new THREE.Mesh(new THREE.IcosahedronGeometry(.09+Math.random()*.07,0),new THREE.MeshBasicMaterial({color:0xf1dfbd,transparent:true,opacity:.77}));
      dust.position.copy(worldPos);dust.position.y-=.25;this.scene.add(dust);
      this.particles.push({mesh:dust,vx:Math.cos(angle)*1.2,vy:.6+Math.random()*.8,vz:Math.sin(angle)*1.2,life:0,maxLife:.63,grow:.75});
    }
  }
  pulseStation(stationId, withSteam = true) {
    const g = this.stationMeshes.get(stationId);
    if (!g) return;
    g.userData.bounce = 1;
    if (withSteam) {
      const p = g.position.clone();
      p.y += 1.55;
      this.spawnSteam(p, 2);
    }
  }

  setStationLed(stationId, colorHex) {
    const g = this.stationMeshes.get(stationId);
    if (g && g.userData.led) {
      g.userData.led.material.color.setHex(colorHex);
    }
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.cameraCtrl.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.container.clientWidth,
      y: (-v.y * 0.5 + 0.5) * this.container.clientHeight,
      visible: v.z < 1 && v.z > -1 && Math.abs(v.x) <= 1.02 && Math.abs(v.y) <= 1.02,
    };
  }

  spawnSteam(pos, count = 2) {
    if (this.particles.length >= this.maxParticles) return;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.11 + Math.random() * 0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xfffaf2, transparent: true, opacity: 0.6 })
      );
      m.position.copy(pos);
      m.position.x += (Math.random() - 0.5) * 0.25;
      this.scene.add(m);
      this.particles.push({ mesh: m, vx: (Math.random() - 0.5) * 0.25, vy: 0.85, vz: 0, life: 0, maxLife: 0.9, grow: 0.6 });
    }
  }

  spawnConfetti(pos, count = 18) {
    const colors = [0xffd166, 0xd97248, 0x5f8d65, 0x89c2d9, 0xf7b731];
    for (let i = 0; i < Math.min(count, this.maxParticles - this.particles.length); i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 0.04),
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 })
      );
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 4,
        vy: 2.5 + Math.random() * 2.5,
        vz: (Math.random() - 0.5) * 3,
        gravity: 7,
        life: 0,
        maxLife: 1.25,
        spin: true,
      });
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (this.cameraCtrl.dragMoved || (this.districtScene&&this.districtKind!=='city') || (e.pointerType==="mouse"&&e.button!==0)) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.cameraCtrl.camera);

      if(this.districtKind==='city'){const plot=this.citySiteHit(this.raycaster.ray);if(plot&&this.onInteract)this.onInteract({type:'city-site',id:plot.id,x:e.clientX,y:e.clientY});return;}
      if (this.vipGroup.visible) {
        const vipHits = this.raycaster.intersectObject(this.vipGroup, true);
        if (vipHits.length > 0 && this.onInteract) {
          this.onInteract({ type: 'vip', x: e.clientX, y: e.clientY });
          return;
        }
      }

      const hits = this.raycaster.intersectObjects(this.stationHitTargets, false);
      if (hits.length > 0 && this.onInteract) {
        this.onInteract({
          type: 'station',
          stationId: hits[0].object.userData.stationId,
          x: e.clientX,
          y: e.clientY,
        });
        return;
      }
      const plot=this.citySiteHit(this.raycaster.ray);
      if(plot&&this.onInteract)this.onInteract({type:'city-site',id:plot.id,x:e.clientX,y:e.clientY});
    });
  }

  update(dt) {
    this.clock += dt;
    this.cameraCtrl.update(dt);
    if(!this.districtScene)this._updateCozyLighting(dt);
    const shownCity=this.districtKind==='visit'?(this.districtRoot?.getObjectByName('continuous_city')||this.districtRoot):this.cityFabric;
    if(shownCity){
      tickCityFabric(shownCity,dt,this.cameraCtrl);
      const t=this.cameraCtrl.target;
      const citySun=['city','visit'].includes(this.districtKind)?this.districtSun:this.sunLight;
      citySun.target.position.set(t.x,0,t.z);
      citySun.position.set(t.x-10,16,t.z+11);
      const radius=THREE.MathUtils.clamp(12/this.cameraCtrl.zoom,12,33);
      const shadow=citySun.shadow.camera;
      if(Math.abs(shadow.right-radius)>.25){shadow.left=-radius;shadow.right=radius;shadow.top=radius;shadow.bottom=-radius;shadow.updateProjectionMatrix();}
    }
    if(this.quality!=='low' && this.locationGroup && this.clock-(this.lastClothTick||0)>.10){
      this.lastClothTick=this.clock;
      this.locationGroup.traverseVisible(o=>{
        if(o.userData.planarWater)o.material.uniforms.uTime.value=this.clock;
        const base=o.userData.windCloth;if(!base)return;
        const attr=o.geometry.attributes.position;
        // Small constrained fabric flutter, not an expensive cloth solver.
        for(let i=0;i<attr.count;i++){
          const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
          const radial=Math.min(1,Math.hypot(x,z)/.9);
          attr.setXYZ(i,x,y+Math.sin(this.clock*2.1+x*4+z*3)*.035*radial,z);
        }
        attr.needsUpdate=true;o.geometry.computeVertexNormals();
      });
    }

    // Station bounce animation
    this.stationMeshes.forEach((g) => {
      if (g.userData.bounce > 0) {
        g.userData.bounce = Math.max(0, g.userData.bounce - dt * 4.5);
        const s = 1 + Math.sin(g.userData.bounce * Math.PI) * 0.1;
        g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else {
        g.scale.set(1, 1, 1);
      }
    });

    for(const [group,a] of this.constructionAnimations){
      a.elapsed+=dt;const t=Math.min(1,a.elapsed/.60);
      const factor=a.reveal ? Math.min(1.12,.08+.92*(1-Math.pow(1-t,3))+Math.sin(t*Math.PI)*.12) : 1+Math.sin(t*Math.PI)*.15;
      group.scale.copy(a.base).multiplyScalar(factor);
      if(t>=1){group.scale.copy(a.base);if(a.scaffold){this.scene.remove(a.scaffold);disposeCharacter(a.scaffold);}this.constructionAnimations.delete(group);}
    }
    if (this.usesDetailedWorld) {
      this.ownerAvatar.userData.rightArm.rotation.x = Math.sin(this.clock * 2.6) * .22;
      refreshSkinnedWorkPose(this.ownerAvatar,this.ownerAvatar.userData.rightArm.rotation.x);this.groundCharacter(this.ownerAvatar);
      for (const walker of this.ambientPedestrians) {
        walker.x += dt * walker.direction * .75;
        if (walker.direction > 0 && walker.x > -7.2) walker.x = -11.6;
        if (walker.direction < 0 && walker.x < 6.25) walker.x = 8.6;
        walker.mesh.position.set(walker.x,.07,walker.z); walker.mesh.rotation.y = walker.direction * Math.PI / 2;
        animateCharacter(walker.mesh,this.clock*6,true);this.groundCharacter(walker.mesh);
      }
    }

    // Subtle VIP investor bob
    if (this.vipGroup.visible) {
      this.vipGroup.position.y = 0.05 + Math.abs(Math.sin(this.clock * 3.2)) * 0.08;
    }

    // Passing street vehicle loop
    if (this.streetCar) {
      this.streetCar.position.x += dt * 3.4;
      this.streetCar.position.y = .06 + Math.sin(this.clock * 14) * 0.015;
      const limit = 24;
      if (this.streetCar.position.x > limit) {
        this.streetCar.position.x = -limit;
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.grow) {
        const sc = 1 + p.life * p.grow;
        p.mesh.scale.set(sc, sc, sc);
      }
      if (p.spin) {
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 5;
      }
      p.mesh.material.opacity = 1 - p.life / p.maxLife;
    }

    if(this.districtBuild){const a=this.districtBuild;a.elapsed+=dt;const t=Math.min(1,a.elapsed/.8);a.group.scale.copy(a.base).multiplyScalar(.10+.90*(1-Math.pow(1-t,3)));if(t>=1)this.districtBuild=null;}
    if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);
    else this.renderer.render(this.scene, this.cameraCtrl.camera);
  }
}
