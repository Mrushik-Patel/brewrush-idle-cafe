import * as THREE from 'three';
import { STATIONS } from './config.js';

function createTileTexture(colorA, colorB, lines = 4) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const step = c.width / lines;
  for (let y = 0; y < lines; y++) {
    for (let x = 0; x < lines; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * step, y * step, step, step);
      ctx.strokeStyle = 'rgba(40,25,15,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step, y * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a47148';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,38,18,0.12)' : 'rgba(255,220,180,0.08)';
    ctx.fillRect(0, i * 6.4, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAwningTexture(hexA, hexB) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const colA = '#' + hexA.toString(16).padStart(6, '0');
  const colB = '#' + hexB.toString(16).padStart(6, '0');
  const stripes = 8;
  const w = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(i * w, 0, w, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMenuTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#222d29';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = 'rgba(255,244,220,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 168);

  ctx.fillStyle = '#ffe5a3';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('☕  BREW MENU  ☕', 256, 52);

  ctx.fillStyle = '#f5efe2';
  ctx.font = '600 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('• Espresso ............ $5', 44, 96);
  ctx.fillText('• Iced Latte .......... $22', 44, 130);
  ctx.fillText('• Croissant ........... $95', 44, 162);

  ctx.textAlign = 'left';
  ctx.fillText('• Matcha ............ $420', 284, 96);
  ctx.fillText('• Express Box ... $1.8K', 284, 130);
  ctx.fillStyle = '#7dffb3';
  ctx.fillText('★ Fresh Daily!', 284, 162);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = '#f5c16c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 96);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BREWRUSH CAFE', 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTakeawayCup() {
  const cupGroup = new THREE.Group();
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.06, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.35 })
  );
  cupGroup.add(cupBody);
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.072, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0xb07d56, roughness: 0.85 })
  );
  sleeve.position.y = -0.01;
  cupGroup.add(sleeve);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.032, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b2619, roughness: 0.4 })
  );
  lid.position.y = 0.11;
  cupGroup.add(lid);
  return cupGroup;
}

function makeCharacter(shirtColor, apronColor = null, skinColor = 0xf2c6a0, hairColor = 0x3b2416) {
  const g = new THREE.Group();

  // Shoes & legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3d3530, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x241d19, roughness: 0.7 });
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.28, 8), legMat);
    leg.position.set(lx, 0.2, 0);
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.2), shoeMat);
    shoe.position.set(lx, 0.05, 0.035);
    shoe.castShadow = true;
    g.add(shoe);
  });

  // Torso
  const bodyMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.34, 6, 12), bodyMat);
  body.position.y = 0.62;
  body.castShadow = true;
  g.add(body);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.22, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.31, 0.62, 0);
  leftArm.rotation.z = 0.18;
  leftArm.castShadow = true;
  g.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.31, 0.62, 0);
  rightArm.rotation.z = -0.18;
  rightArm.castShadow = true;
  g.add(rightArm);

  // Apron + pocket + neck strap for baristas
  if (apronColor !== null) {
    const apronMat = new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.85 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.1), apronMat);
    apron.position.set(0, 0.54, 0.22);
    g.add(apron);

    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.8 })
    );
    pocket.position.set(0, 0.45, 0.28);
    g.add(pocket);
  }

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 16, 14),
    new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 })
  );
  head.position.y = 1.12;
  head.castShadow = true;
  g.add(head);

  // Eyes & rosy cheeks
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1612 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf4a493, transparent: true, opacity: 0.55 });
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(ex, 1.14, 0.225);
    g.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(ex * 1.45, 1.09, 0.21);
    g.add(cheek);
  });

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 })
  );
  hair.position.set(0, 1.15, -0.02);
  g.add(hair);

  // Barista visor cap
  if (apronColor !== null) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.265, 0.1, 14),
      new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.75 })
    );
    cap.position.set(0, 1.31, 0);
    g.add(cap);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.03, 0.2),
      new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.75 })
    );
    brim.position.set(0, 1.27, 0.21);
    g.add(brim);
  }

  // Detailed takeaway cup held when leaving
  const cup = makeTakeawayCup();
  cup.position.set(0.32, 0.66, 0.24);
  cup.visible = false;
  g.add(cup);

  g.userData.cup = cup;
  g.userData.leftArm = leftArm;
  g.userData.rightArm = rightArm;
  return g;
}

export class CafeScene3D {
  constructor(container, onTapWorld) {
    this.container = container;
    this.onTapWorld = onTapWorld;
    this.swayEnabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe8d5bf);
    this.scene.fog = new THREE.Fog(0xe8d5bf, 18, 42);

    this.camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      80
    );
    this.baseCamPos = new THREE.Vector3(0.4, 10.6, 15.2);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0.4, 0.8, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.stationMeshes = new Map();
    this.baristas = [];
    this.customers = [];
    this.particles = [];
    this.clockTime = 0;
    this.cameraShake = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._setupLights();
    this._buildEnvironment();
    this._buildStations();
    this._buildVipVan();
    this._bindEvents();
    this._updateCameraForAspect();
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfff7ea, 0x8b6f52, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff2dd, 1.35);
    this.sunLight.position.set(10, 16, 11);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 38;
    const d = 11;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0xffe1b5, 0.35);
    rim.position.set(-10, 8, -9);
    this.scene.add(rim);
  }

  _buildEnvironment() {
    const woodTex = createWoodTexture();
    const tileTex = createTileTexture('#f6ead9', '#ecdac2', 4);

    // Ground base
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0xc9b393, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 40), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.22;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Cafe raised terrace floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 0.28, 7.6),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.72 })
    );
    floor.position.set(0.6, -0.08, -0.3);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Sidewalk path for customers
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.14, 2.5),
      new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.9 })
    );
    sidewalk.position.set(0.6, -0.14, 4.75);
    sidewalk.receiveShadow = true;
    this.scene.add(sidewalk);

    // Back cafe wall
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 3.3, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xf7ebdb, roughness: 0.85 })
    );
    wall.position.set(0.6, 1.65, -3.9);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.scene.add(wall);

    // Wood wainscoting
    const wainscot = new THREE.Mesh(
      new THREE.BoxGeometry(12.85, 1.2, 0.46),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 })
    );
    wainscot.position.set(0.6, 0.6, -3.88);
    this.scene.add(wainscot);

    // Striped awning
    this.awningMat = new THREE.MeshStandardMaterial({
      map: createAwningTexture(0xd95d39, 0xfff5e4),
      roughness: 0.6,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.16, 2.2), this.awningMat);
    awning.position.set(0.6, 3.1, -2.9);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    this.scene.add(awning);

    // Hanging warm pendant lights
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
    for (let x = -3.2; x <= 4.4; x += 2.5) {
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x2b1d14 })
      );
      cord.position.set(x, 2.75, -1.6);
      this.scene.add(cord);

      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.22, 10, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x3b2619, side: THREE.DoubleSide })
      );
      shade.position.set(x, 2.32, -1.6);
      this.scene.add(shade);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bulbMat);
      bulb.position.set(x, 2.24, -1.6);
      this.scene.add(bulb);
    }

    // Menu chalkboard on back wall with painted chalk menu
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.7, 1.45, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 })
    );
    boardFrame.position.set(0.6, 2.15, -3.66);
    this.scene.add(boardFrame);

    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 1.24),
      new THREE.MeshStandardMaterial({ map: createMenuTexture(), roughness: 0.88 })
    );
    boardFace.position.set(0.6, 2.15, -3.61);
    this.scene.add(boardFace);

    // Rooftop wooden cafe sign ("BREWRUSH CAFE")
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.92, 0.16),
      new THREE.MeshStandardMaterial({ map: createSignTexture(), roughness: 0.55 })
    );
    signBoard.position.set(0.6, 3.85, -3.55);
    signBoard.castShadow = true;
    this.scene.add(signBoard);

    // Cash register on front counter
    const regBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.28, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x2f2926, roughness: 0.35, metalness: 0.45 })
    );
    regBase.position.set(-1.9, 1.15, 0.88);
    regBase.castShadow = true;
    this.scene.add(regBase);
    const regScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e292b, roughness: 0.25 })
    );
    regScreen.position.set(-1.9, 1.4, 0.78);
    regScreen.rotation.x = -0.25;
    this.scene.add(regScreen);
    const regGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x7dffb3 })
    );
    regGlow.position.set(-1.9, 1.4, 0.815);
    regGlow.rotation.x = -0.25;
    this.scene.add(regGlow);

    // Glass Tip Jar with golden coins inside
    const tipJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    tipJar.position.set(-1.25, 1.18, 0.92);
    this.scene.add(tipJar);
    const tipCoins = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf7b731, metalness: 0.7, roughness: 0.25 })
    );
    tipCoins.position.set(-1.25, 1.09, 0.92);
    this.scene.add(tipCoins);

    // Napkin holder + small display cup on counter
    const napkin = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.2, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.9 })
    );
    napkin.position.set(2.8, 1.12, 0.95);
    this.scene.add(napkin);
    const displayCup = makeTakeawayCup();
    displayCup.position.set(3.25, 1.12, 0.92);
    this.scene.add(displayCup);

    // Warm sidewalk streetlamp
    const lampPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x262220, metalness: 0.6, roughness: 0.4 })
    );
    lampPole.position.set(-6.0, 1.65, 4.1);
    lampPole.castShadow = true;
    this.scene.add(lampPole);
    const lampGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
    );
    lampGlobe.position.set(-6.0, 3.55, 4.1);
    this.scene.add(lampGlobe);

    // Main front counter
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.92, 1.05),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 })
    );
    counter.position.set(0.6, 0.46, 0.9);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.scene.add(counter);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(10.85, 0.12, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.35 })
    );
    counterTop.position.set(0.6, 0.96, 0.9);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    this.scene.add(counterTop);

    // Potted trees & cafe seating
    this._addPlant(-5.1, -2.5);
    this._addPlant(6.3, -2.5);
    this._addPlant(-5.2, 2.8);
    this._addPlant(6.4, 2.8);
    this._addTable(-3.4, 2.6);
    this._addTable(4.4, 2.6);
  }

  _addPlant(x, z) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.24, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: 0xc97049, roughness: 0.8 })
    );
    pot.position.set(x, 0.24, z);
    pot.castShadow = true;
    this.scene.add(pot);

    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48, 1),
      new THREE.MeshStandardMaterial({ color: 0x4f8a5b, roughness: 0.82 })
    );
    bush.position.set(x, 0.84, z);
    bush.castShadow = true;
    this.scene.add(bush);
  }

  _addTable(x, z) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.68, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2619 })
    );
    leg.position.set(x, 0.34, z);
    this.scene.add(leg);

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xf7e7d3, roughness: 0.45 })
    );
    top.position.set(x, 0.7, z);
    top.castShadow = true;
    top.receiveShadow = true;
    this.scene.add(top);

    [-0.9, 0.9].forEach((dx) => {
      const chair = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: 0xb07d56, roughness: 0.7 })
      );
      chair.position.set(x + dx, 0.21, z);
      chair.castShadow = true;
      this.scene.add(chair);
    });
  }

  _buildStations() {
    STATIONS.forEach((st) => {
      const group = new THREE.Group();
      group.position.set(st.pos.x, 0, st.pos.z);

      // Base cabinet
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.92, 1.15),
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.6 })
      );
      base.position.y = 0.46;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      // Countertop slab
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.12, 1.28),
        new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.35 })
      );
      top.position.y = 0.96;
      top.castShadow = true;
      group.add(top);

      // Machine block
      const machine = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.58, 0.56),
        new THREE.MeshStandardMaterial({ color: 0x383230, metalness: 0.45, roughness: 0.32 })
      );
      machine.position.set(0, 1.3, -0.08);
      machine.castShadow = true;
      group.add(machine);

      // Accent trim
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.79, 0.08, 0.6),
        new THREE.MeshStandardMaterial({ color: st.color, metalness: 0.25, roughness: 0.4 })
      );
      trim.position.set(0, 1.58, -0.08);
      group.add(trim);

      // Glowing status indicator
      const indicator = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x4ade80 })
      );
      indicator.position.set(0, 1.38, 0.22);
      group.add(indicator);

      // Lock pad cover (shown while station is locked)
      const lockPad = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.18, 1.15),
        new THREE.MeshStandardMaterial({ color: 0xbda892, roughness: 0.9 })
      );
      lockPad.position.y = 0.1;
      lockPad.visible = false;
      group.add(lockPad);

      group.userData = {
        stationId: st.id,
        machine,
        indicator,
        lockPad,
        base,
        top,
        trim,
        bounce: 0,
      };
      this.scene.add(group);
      this.stationMeshes.set(st.id, group);
    });
  }

  _buildVipVan() {
    const van = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.05, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x2d8a5b, roughness: 0.4, metalness: 0.15 })
    );
    body.position.y = 0.72;
    body.castShadow = true;
    van.add(body);

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.72, 0.96),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.45 })
    );
    cab.position.set(1.2, 0.56, 0);
    cab.castShadow = true;
    van.add(cab);

    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.22, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.9 });
    [[-0.65, 0.54], [0.85, 0.54], [-0.65, -0.54], [0.85, -0.54]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.24, wz);
      van.add(w);
    });

    van.position.set(-16, 0, 5.1);
    van.visible = false;
    this.vipVan = van;
    this.scene.add(van);
  }

  applyCityTheme(city) {
    this.scene.background.setHex(city.skyColor);
    this.scene.fog.color.setHex(city.fogColor);
    this.groundMat.color.setHex(city.groundColor);
    this.sunLight.intensity = city.lightIntensity || 1.35;
    this.awningMat.map = createAwningTexture(city.awningA, city.awningB);
    this.awningMat.needsUpdate = true;
  }

  syncStations(stationLevels) {
    STATIONS.forEach((st) => {
      const lvl = stationLevels[st.id] || 0;
      const group = this.stationMeshes.get(st.id);
      if (!group) return;
      const unlocked = lvl > 0;
      group.userData.base.visible = unlocked;
      group.userData.top.visible = unlocked;
      group.userData.machine.visible = unlocked;
      group.userData.trim.visible = unlocked;
      group.userData.indicator.visible = unlocked;
      group.userData.lockPad.visible = !unlocked;
    });
  }

  pulseStation(stationId) {
    const group = this.stationMeshes.get(stationId);
    if (!group) return;
    group.userData.bounce = 1;
    const worldPos = new THREE.Vector3();
    group.getWorldPosition(worldPos);
    worldPos.y += 1.65;
    this.spawnSteam(worldPos, 3);
  }

  syncBaristas(count) {
    const apronColors = [0x2d6a4f, 0x3b2619, 0xd95d39, 0x2b5073, 0x6b4f3a, 0x8d4b32];
    while (this.baristas.length < count) {
      const idx = this.baristas.length;
      const mesh = makeCharacter(0xf4efe6, apronColors[idx % apronColors.length]);
      mesh.position.set(-2.5 + idx * 1.4, 0, -0.35);
      this.scene.add(mesh);
      this.baristas.push({
        mesh,
        targetX: -2.5 + idx * 1.4,
        phase: idx * 1.7,
        speed: 1.8,
      });
    }
    while (this.baristas.length > count) {
      const b = this.baristas.pop();
      this.scene.remove(b.mesh);
    }
  }

  syncCustomers(targetCount) {
    const shirts = [0xe76f51, 0x2a9d8f, 0xe9c46a, 0x457b9d, 0xf4a261, 0x6d597a, 0x52b788];
    while (this.customers.length < targetCount) {
      const idx = this.customers.length;
      const color = shirts[(idx + Math.floor(Math.random() * shirts.length)) % shirts.length];
      const mesh = makeCharacter(color, null);
      const slotX = -3.4 + (idx % 7) * 1.25;
      const side = Math.random() > 0.5 ? -13 : 14;
      mesh.position.set(side, 0, 4.7);
      this.scene.add(mesh);
      this.customers.push({
        id: `cust_${Date.now()}_${idx}_${Math.floor(Math.random() * 999)}`,
        mesh,
        slotX,
        state: 'entering',
        waitTimer: 0,
        order: null,
        brewElapsed: 0,
        brewTotal: 3,
        phase: Math.random() * Math.PI * 2,
      });
    }
    while (this.customers.length > targetCount) {
      const c = this.customers.pop();
      this.scene.remove(c.mesh);
    }
  }

  spawnSteam(pos, count = 2) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0.65 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11 + Math.random() * 0.08, 6, 6), mat);
      mesh.position.copy(pos);
      mesh.position.x += (Math.random() - 0.5) * 0.35;
      mesh.position.z += (Math.random() - 0.5) * 0.25;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.3,
        vy: 0.9 + Math.random() * 0.45,
        vz: (Math.random() - 0.5) * 0.2,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.35,
        grow: 0.7,
      });
    }
  }

  spawnConfetti(count = 26) {
    const colors = [0xffd166, 0xef476f, 0x06d6a0, 0x118ab2, 0xf59e0b];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), mat);
      mesh.position.set(0.6 + (Math.random() - 0.5) * 5, 3.6, (Math.random() - 0.5) * 2.5);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 2.8 + Math.random() * 2.8,
        vz: (Math.random() - 0.5) * 3.2,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.6,
        gravity: 7.5,
        spin: true,
      });
    }
  }

  triggerTapFeedback() {
    this.cameraShake = 0.09;
  }

  setVipVisible(active) {
    this.vipVan.visible = active;
    if (active && this.vipVan.position.x < -12) {
      this.vipVan.position.x = -14;
    }
  }

  projectToScreen(pos) {
    const v = pos.clone().project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1,
    };
  }

  getActiveCustomerOverlays() {
    const overlays = [];
    for (const c of this.customers) {
      if ((c.state === 'waiting' || c.state === 'brewing') && c.order) {
        const worldPos = c.mesh.position.clone();
        worldPos.y += 1.65;
        const screen = this.projectToScreen(worldPos);
        if (screen.visible) {
          overlays.push({
            id: c.id,
            x: screen.x,
            y: screen.y,
            emoji: c.order.emoji,
            progress: Math.min(1, c.brewElapsed / Math.max(0.1, c.brewTotal)),
            timeLeft: Math.max(0, c.brewTotal - c.brewElapsed),
          });
        }
      }
    }
    return overlays;
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._updateCameraForAspect());
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      if (this.onTapWorld) {
        this.onTapWorld(e.clientX, e.clientY);
      }
      this.triggerTapFeedback();
    });
  }

  _updateCameraForAspect() {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);

    // Pull camera back gracefully on narrow portrait phones
    if (aspect < 0.78) {
      this.baseCamPos.set(0.5, 13.8, 21.5);
    } else if (aspect < 1.15) {
      this.baseCamPos.set(0.5, 11.8, 18.0);
    } else {
      this.baseCamPos.set(0.4, 10.2, 14.8);
    }
  }

  update(dt, speedMult = 1, activeStationIds = []) {
    this.clockTime += dt;

    // Gentle camera sway + micro tap shake
    const swayX = this.swayEnabled ? Math.sin(this.clockTime * 0.28) * 0.45 : 0;
    const swayY = this.swayEnabled ? Math.cos(this.clockTime * 0.22) * 0.16 : 0;
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 0.6);

    this.camera.position.set(
      this.baseCamPos.x + swayX + shakeX,
      this.baseCamPos.y + swayY + shakeY,
      this.baseCamPos.z
    );
    this.camera.lookAt(0.6, 0.75, -0.2);

    // Station bounce & idle steam
    this.stationMeshes.forEach((group) => {
      if (group.userData.bounce > 0) {
        group.userData.bounce = Math.max(0, group.userData.bounce - dt * 4.2);
        const s = 1 + Math.sin(group.userData.bounce * Math.PI) * 0.11;
        group.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      } else {
        group.scale.set(1, 1, 1);
      }
    });

    // Barista movement & brewing bob
    this.baristas.forEach((b, i) => {
      b.phase += dt * 4.5 * speedMult;
      if (activeStationIds.length > 0 && Math.random() < dt * 0.45) {
        const sid = activeStationIds[Math.floor(Math.random() * activeStationIds.length)];
        const st = STATIONS.find((s) => s.id === sid);
        if (st) b.targetX = st.pos.x;
      }
      const dx = b.targetX - b.mesh.position.x;
      if (Math.abs(dx) > 0.08) {
        b.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * b.speed * speedMult);
        b.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        b.mesh.rotation.y = 0;
      }
      b.mesh.position.y = Math.abs(Math.sin(b.phase)) * 0.06;
    });

    // Customer queue loop
    this.customers.forEach((c) => {
      c.phase += dt * 5;
      const moveSpeed = 2.6 * Math.min(2, speedMult);
      if (c.state === 'entering') {
        const dx = c.slotX - c.mesh.position.x;
        const dz = 2.35 - c.mesh.position.z;
        if (Math.abs(dx) > 0.15) {
          c.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
          c.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else if (Math.abs(dz) > 0.15) {
          c.mesh.position.z += Math.sign(dz) * Math.min(Math.abs(dz), moveSpeed * dt);
          c.mesh.rotation.y = dz > 0 ? 0 : Math.PI;
        } else {
          c.state = 'waiting';
          c.mesh.rotation.y = Math.PI;
          if (this.pickOrder) {
            const ord = this.pickOrder();
            c.order = ord;
            c.brewElapsed = 0;
            c.brewTotal = ord.brewTime || 4;
          } else {
            c.waitTimer = 3.0;
          }
        }
        c.mesh.position.y = Math.abs(Math.sin(c.phase)) * 0.07;
      } else if (c.state === 'waiting') {
        c.mesh.position.y = Math.sin(c.phase * 0.6) * 0.03;
        if (c.order) {
          // Manual brewing by default; hired extra baristas (count > 1) add gentle auto-brew
          const autoRate = this.baristas.length > 1 ? (this.baristas.length - 1) * 0.35 * speedMult : 0;
          if (autoRate > 0) {
            c.brewElapsed += dt * autoRate;
          }
          if (c.brewElapsed >= c.brewTotal) {
            const servedOrder = c.order;
            const pos = c.mesh.position.clone();
            pos.y += 1.5;
            const screen = this.projectToScreen(pos);
            c.order = null;
            c.state = 'leaving';
            c.mesh.userData.cup.visible = true;
            this.pulseStation(servedOrder.id);
            if (this.onServe) this.onServe(servedOrder, screen);
          }
        } else {
          c.waitTimer -= dt * speedMult;
          if (c.waitTimer <= 0) {
            c.state = 'leaving';
            c.mesh.userData.cup.visible = true;
          }
        }
      } else {
        c.mesh.position.z += moveSpeed * 0.9 * dt;
        if (c.mesh.position.z > 4.6) {
          c.mesh.position.x += moveSpeed * 1.15 * dt;
          c.mesh.rotation.y = Math.PI / 2;
        } else {
          c.mesh.rotation.y = 0;
        }
        c.mesh.position.y = Math.abs(Math.sin(c.phase)) * 0.07;
        if (c.mesh.position.x > 13.5) {
          c.mesh.userData.cup.visible = false;
          c.mesh.position.set(-13.5, 0, 4.7);
          c.state = 'entering';
        }
      }
    });

    // VIP Van glide
    if (this.vipVan.visible) {
      if (this.vipVan.position.x < 0.6) {
        this.vipVan.position.x += dt * 4.2;
      } else {
        this.vipVan.position.y = Math.sin(this.clockTime * 3) * 0.04;
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        p.mesh.geometry.dispose();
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

    this.renderer.render(this.scene, this.camera);
  }
}
