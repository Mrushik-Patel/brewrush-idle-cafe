import * as THREE from 'three';

function createSignTex(title, sub, bg, border, fg) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(title, 256, sub ? 48 : 66);
  if (sub) {
    ctx.font = '600 22px sans-serif';
    ctx.fillStyle = border;
    ctx.fillText(sub, 256, 92);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addFramedWindow(parent, x, y, z, w, h, frameColor = 0xfff8ec, glassColor = 0xffe9b8) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.65 })
  );
  g.add(frame);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      color: glassColor,
      emissive: glassColor,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  glass.position.z = 0.045;
  g.add(glass);

  // Mullion cross
  const vBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, h, 0.04),
    new THREE.MeshStandardMaterial({ color: frameColor })
  );
  vBar.position.z = 0.05;
  g.add(vBar);
  const hBar = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.05, 0.04),
    new THREE.MeshStandardMaterial({ color: frameColor })
  );
  hBar.position.z = 0.05;
  g.add(hBar);

  // Window sill
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.22, 0.08, 0.18),
    new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.7 })
  );
  sill.position.set(0, -h / 2 - 0.06, 0.06);
  g.add(sill);

  parent.add(g);
}

function addDetailedBuilding(parent, opts) {
  const {
    x,
    z,
    w = 4.2,
    h = 4.6,
    d = 3.2,
    wall = 0xf5e9da,
    trim = 0x5c3d2e,
    awning = 0xd97248,
    signText = 'CAFE',
    signSub = '',
    signBg = '#3b2619',
    signBorder = '#f4b942',
    rotY = 0,
    stories = 1,
    hasBalcony = false,
  } = opts;

  const b = new THREE.Group();
  b.position.set(x, 0, z);
  b.rotation.y = rotY;

  // Plinth / foundation step
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.28, 0.26, d + 0.28),
    new THREE.MeshStandardMaterial({ color: 0xb9aa98, roughness: 0.9 })
  );
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  b.add(plinth);

  // Main body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: wall, roughness: 0.85 })
  );
  body.position.y = h / 2 + 0.24;
  body.castShadow = true;
  body.receiveShadow = true;
  b.add(body);

  // Roof cornice & parapet
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.34, 0.28, d + 0.34),
    new THREE.MeshStandardMaterial({ color: trim, roughness: 0.72 })
  );
  cornice.position.y = h + 0.34;
  cornice.castShadow = true;
  b.add(cornice);

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.15, 0.16, d - 0.15),
    new THREE.MeshStandardMaterial({ color: 0xc2b29f, roughness: 0.9 })
  );
  roofCap.position.y = h + 0.48;
  b.add(roofCap);

  const frontZ = d / 2;

  // Entrance step + framed door + brass handle
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.14, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xd0c2b0, roughness: 0.85 })
  );
  step.position.set(-w * 0.22, 0.28, frontZ + 0.18);
  b.add(step);

  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 1.92, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.65 })
  );
  doorFrame.position.set(-w * 0.22, 1.24, frontZ + 0.02);
  b.add(doorFrame);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 1.76, 0.08),
    new THREE.MeshStandardMaterial({ color: trim, roughness: 0.6 })
  );
  door.position.set(-w * 0.22, 1.2, frontZ + 0.05);
  b.add(door);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4b942, metalness: 0.75, roughness: 0.25 })
  );
  handle.position.set(-w * 0.22 + 0.28, 1.15, frontZ + 0.12);
  b.add(handle);

  // Storefront display window
  addFramedWindow(b, w * 0.2, 1.42, frontZ + 0.01, w * 0.38, 1.25, 0xfff8ec, 0xffe8b3);

  // Awning over storefront
  const awn = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.92, 0.12, 0.95),
    new THREE.MeshStandardMaterial({ color: awning, roughness: 0.65 })
  );
  awn.position.set(0, 2.52, frontZ + 0.44);
  awn.rotation.x = 0.28;
  awn.castShadow = true;
  b.add(awn);

  // Storefront sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.8, 0.66, 0.12),
    new THREE.MeshStandardMaterial({ map: createSignTex(signText, signSub, signBg, signBorder, '#fff8ec') })
  );
  sign.position.set(0, 3.16, frontZ + 0.08);
  b.add(sign);

  // Planter box with flowers
  const planter = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.32, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.82 })
  );
  planter.position.set(w * 0.22, 0.36, frontZ + 0.26);
  b.add(planter);
  [-0.28, 0, 0.28].forEach((fx) => {
    const fl = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: fx === 0 ? 0xe98456 : 0x679462, roughness: 0.8 })
    );
    fl.position.set(w * 0.22 + fx, 0.56, frontZ + 0.26);
    b.add(fl);
  });

  // Upper floor windows for multi-story buildings
  if (stories >= 2) {
    addFramedWindow(b, -w * 0.24, 4.35, frontZ + 0.01, 0.9, 1.0, 0xfff8ec, 0xd8eef7);
    addFramedWindow(b, w * 0.24, 4.35, frontZ + 0.01, 0.9, 1.0, 0xfff8ec, 0xd8eef7);
    if (hasBalcony) {
      const balc = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.12, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xd0c2b0, roughness: 0.85 })
      );
      balc.position.set(0, 3.7, frontZ + 0.3);
      b.add(balc);
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.35, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x3f3632, metalness: 0.4, roughness: 0.5 })
      );
      rail.position.set(0, 3.92, frontZ + 0.56);
      b.add(rail);
    }
  }

  parent.add(b);
}

function addTree(parent, x, z, scale = 1, foliage = 0x5f8d65) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13 * scale, 0.19 * scale, 1.25 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 })
  );
  trunk.position.y = 0.62 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  [
    { x: 0, y: 1.55, z: 0, r: 0.78 },
    { x: 0.32, y: 1.9, z: 0.18, r: 0.52 },
    { x: -0.28, y: 1.82, z: -0.15, r: 0.48 },
  ].forEach((p) => {
    const ball = new THREE.Mesh(
      new THREE.DodecahedronGeometry(p.r * scale, 1),
      new THREE.MeshStandardMaterial({ color: foliage, roughness: 0.84 })
    );
    ball.position.set(p.x * scale, p.y * scale, p.z * scale);
    ball.castShadow = true;
    g.add(ball);
  });
  parent.add(g);
}

function addTrafficSignal(parent, x, z) {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.075, 2.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.5, roughness: 0.45 })
  );
  pole.position.set(x, 1.4, z);
  parent.add(pole);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.78, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.6 })
  );
  box.position.set(x, 2.65, z);
  parent.add(box);

  [[0.22, 0xff595e], [0, 0xffca3a], [-0.22, 0x4ade80]].forEach(([dy, col]) => {
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      new THREE.MeshBasicMaterial({ color: col })
    );
    light.position.set(x, 2.65 + dy, z + 0.11);
    parent.add(light);
  });
}

export function buildStreetNeighborhood() {
  const root = new THREE.Group();
  root.name = 'street_cart_neighborhood';

  // --- Urban grass/sidewalk base so zero empty beige void appears ---
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 42),
    new THREE.MeshStandardMaterial({ color: 0x9bb58d, roughness: 0.94 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.18, 2);
  lawn.receiveShadow = true;
  root.add(lawn);

  // --- Cross Road Intersection (main horizontal + cross vertical street) ---
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x4d5159, roughness: 0.92 });
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(44, 0.1, 4.4), roadMat);
  mainRoad.position.set(0, -0.11, 7.6);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.1, 32), roadMat);
  crossRoad.position.set(10.8, -0.11, 4.0);
  crossRoad.receiveShadow = true;
  root.add(crossRoad);

  // Lane markings & 4-way crosswalks
  const markMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0 });
  for (let x = -18; x <= 6.5; x += 2.6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), markMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, -0.052, 7.6);
    root.add(dash);
  }
  // West crosswalk
  for (let cz = 5.9; cz <= 9.3; cz += 0.65) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.34), markMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(7.6, -0.05, cz);
    root.add(stripe);
  }
  // North crosswalk
  for (let cx = 9.4; cx <= 12.2; cx += 0.65) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.4), markMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(cx, -0.05, 4.8);
    root.add(stripe);
  }

  // --- Sidewalk aprons around neighboring block ---
  const swMat = new THREE.MeshStandardMaterial({ color: 0xe3d8c6, roughness: 0.88 });
  const northSidewalk = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 2.2), swMat);
  northSidewalk.position.set(-4.2, -0.09, -6.5);
  root.add(northSidewalk);

  // --- Detailed Neighborhood Buildings ---
  // Competitor Cafe 1: BEAN REPUBLIC (soft blue & cream)
  addDetailedBuilding(root, {
    x: -8.6,
    z: -3.1,
    w: 4.3,
    h: 4.8,
    d: 3.3,
    wall: 0xf4ede1,
    trim: 0x3f6482,
    awning: 0x5c8ab0,
    signText: 'BEAN REPUBLIC',
    signSub: 'ESPRESSO BAR',
    signBg: '#2b475e',
    signBorder: '#f4d58d',
    stories: 2,
  });

  // Competitor Cafe 2: URBAN ROAST (muted brick red & wood)
  addDetailedBuilding(root, {
    x: 7.4,
    z: -3.1,
    w: 4.1,
    h: 4.5,
    d: 3.2,
    wall: 0xc97b63,
    trim: 0x4a2f24,
    awning: 0x5f8d65,
    signText: 'URBAN ROAST',
    signSub: 'COFFEE HOUSE',
    signBg: '#3b2419',
    signBorder: '#f4b942',
    stories: 1,
  });

  // Sunrise Bakery (far left)
  addDetailedBuilding(root, {
    x: -13.6,
    z: -3.1,
    w: 4.2,
    h: 4.2,
    d: 3.2,
    wall: 0xf8e7c9,
    trim: 0xb86d3b,
    awning: 0xe98456,
    signText: 'SUNRISE BAKERY',
    signSub: 'FRESH BREAD',
    signBg: '#6e3b1f',
    signBorder: '#ffe29a',
    stories: 1,
  });

  // Convenience Store across cross-street (right side)
  addDetailedBuilding(root, {
    x: 15.8,
    z: -2.4,
    w: 4.6,
    h: 3.8,
    d: 3.4,
    wall: 0xf2f4ef,
    trim: 0x446e48,
    awning: 0x78a875,
    signText: 'FRESH MART',
    signSub: 'OPEN 24/7',
    signBg: '#2f5a33',
    signBorder: '#ffd166',
    stories: 1,
  });

  // Two-Story Residential Townhouse with balcony (behind right)
  addDetailedBuilding(root, {
    x: 15.8,
    z: 3.0,
    w: 4.4,
    h: 5.8,
    d: 3.2,
    wall: 0xf5dc9d,
    trim: 0x7f5539,
    awning: 0x5c8ab0,
    signText: 'SUNNY HOMES',
    signSub: 'RESIDENCES',
    signBg: '#5c3d2e',
    signBorder: '#fff4e5',
    stories: 2,
    hasBalcony: true,
    rotY: -Math.PI / 2,
  });

  // --- Landscaped Public Park (Opposite Side of Road — Zero Empty Plane!) ---
  const parkPad = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.08, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x7ca66d, roughness: 0.92 })
  );
  parkPad.position.set(-1.5, -0.09, 13.0);
  parkPad.receiveShadow = true;
  root.add(parkPad);

  // Stone walking path across park
  const parkPath = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.09, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xe6dac6, roughness: 0.88 })
  );
  parkPath.position.set(-1.5, -0.08, 12.8);
  root.add(parkPath);

  // Park Fountain centerpiece
  const fountainRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.55, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.78 })
  );
  fountainRim.position.set(-1.5, 0.14, 12.8);
  root.add(fountainRim);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.22, 0.36, 16),
    new THREE.MeshStandardMaterial({ color: 0x62b6cb, roughness: 0.18, metalness: 0.1 })
  );
  water.position.set(-1.5, 0.2, 12.8);
  root.add(water);
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xe5ddd0, roughness: 0.65 })
  );
  spout.position.set(-1.5, 0.55, 12.8);
  root.add(spout);

  // Park benches & trees
  [-5.8, 2.8].forEach((bx) => {
    const bSeat = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.12, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x8d5b36, roughness: 0.8 })
    );
    bSeat.position.set(bx, 0.36, 11.4);
    bSeat.castShadow = true;
    root.add(bSeat);
  });

  [
    [-9.5, 12.2, 1.15, 0x5c9159],
    [-6.2, 14.4, 1.0, 0x73a668],
    [1.8, 14.5, 1.1, 0x568a54],
    [6.2, 12.0, 1.2, 0x6c9c60],
    [-6.2, 2.6, 0.95, 0x6f9e6a],
    [5.8, 2.6, 1.0, 0x5f8d65],
  ].forEach(([tx, tz, sc, col]) => addTree(root, tx, tz, sc, col));

  // Delivery Pickup Scooter parked near curb
  const scooter = new THREE.Group();
  scooter.position.set(5.4, 0.02, 5.2);
  const sBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.42, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xe98456, roughness: 0.45 })
  );
  sBody.position.y = 0.42;
  scooter.add(sBody);
  const sBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.46, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x78a875, roughness: 0.5 })
  );
  sBox.position.set(0, 0.8, -0.35);
  scooter.add(sBox);
  root.add(scooter);

  // Traffic signals at intersection corners
  addTrafficSignal(root, 8.6, 5.3);
  addTrafficSignal(root, 12.9, 9.8);

  return root;
}
