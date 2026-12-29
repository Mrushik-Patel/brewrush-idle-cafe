import * as THREE from 'three';
import { buildStreetNeighborhood } from './StreetNeighborhood.js';

function makeSignTexture(text, bg, border, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 96);
  ctx.fillStyle = color;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCompetitorShop(group, x, z, name, wallColor, awningColor) {
  const shop = new THREE.Group();
  shop.position.set(x, 0, z);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 4.4, 3.4),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 })
  );
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  shop.add(body);

  // Roof cornice
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(4.55, 0.32, 3.7),
    new THREE.MeshStandardMaterial({ color: 0x503629, roughness: 0.78 })
  );
  roof.position.y = 4.45;
  shop.add(roof);

  // Sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.65, 0.14),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(name, '#2f241e', '#f4b942', '#fff4e5') })
  );
  sign.position.set(0, 3.65, 1.75);
  shop.add(sign);

  // Striped/solid awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.16, 1.15),
    new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 })
  );
  awning.position.set(0, 2.7, 2.1);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  shop.add(awning);

  // Door & glowing windows
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.85, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.7 })
  );
  door.position.set(-0.9, 0.92, 1.71);
  shop.add(door);

  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.2),
    new THREE.MeshBasicMaterial({ color: 0xffe9b5 })
  );
  win.position.set(0.85, 1.45, 1.72);
  shop.add(win);

  group.add(shop);
}

function addTree(group, x, z, scale = 1, foliageColor = 0x5f8d65) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.2 * scale, 1.3 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.9 })
  );
  trunk.position.set(x, 0.65 * scale, z);
  trunk.castShadow = true;
  group.add(trunk);

  const c1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75 * scale, 1),
    new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.85 })
  );
  c1.position.set(x, 1.65 * scale, z);
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.55 * scale, 1),
    new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.85 })
  );
  c2.position.set(x + 0.35 * scale, 2.05 * scale, z + 0.2 * scale);
  group.add(c2);
}

export function buildLocationEnvironment(locationId) {
  const group = new THREE.Group();
  group.name = `loc_${locationId}`;

  if (locationId === 'street_cart') {
    // Living neighborhood with neighboring competitor cafes
    addCompetitorShop(group, -8.8, -3.4, 'BEAN REPUBLIC', 0xf3dfd0, 0x457b9d);
    addCompetitorShop(group, 8.8, -3.4, 'URBAN ROAST', 0xdce7dc, 0xd97248);
    addTree(group, -6.2, 2.6, 1.0, 0x6f9e6a);
    addTree(group, 6.2, 2.6, 1.05, 0x5f8d65);
    addTree(group, -11.5, 2.8, 1.15, 0x78a875);
    addTree(group, 11.5, 2.8, 0.95, 0x5f8d65);
  } else if (locationId === 'cozy_cafe') {
    // Distinct cutaway neighborhood bakery/cafe building shell
    const sideL = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 3.6, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xf6e8d7, roughness: 0.85 })
    );
    sideL.position.set(-5.35, 1.8, -1.2);
    sideL.castShadow = true;
    group.add(sideL);

    const sideR = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 3.6, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xf6e8d7, roughness: 0.85 })
    );
    sideR.position.set(4.95, 1.8, -1.2);
    sideR.castShadow = true;
    group.add(sideR);

    // Warm wood indoor accent floor overlay
    const wood = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 0.06, 6.6),
      new THREE.MeshStandardMaterial({ color: 0xb68960, roughness: 0.72 })
    );
    wood.position.set(-0.2, 0.11, -1.1);
    wood.receiveShadow = true;
    group.add(wood);

    // Competitor storefronts further down the block
    addCompetitorShop(group, -9.8, -2.5, 'DAILY DRIP', 0xe6ddd3, 0x6d597a);
    addCompetitorShop(group, 9.6, -2.5, 'BAKERY CO', 0xefe5d2, 0xc97049);

    // Cozy sofa seating corner
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.6, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x5f8d65, roughness: 0.85 })
    );
    sofa.position.set(-3.9, 0.42, 2.2);
    sofa.castShadow = true;
    group.add(sofa);
  } else if (locationId === 'airport_lounge') {
    // Sleek terminal glass arches & distant airplane wing silhouette
    const glassWall = new THREE.Mesh(
      new THREE.BoxGeometry(16, 4.4, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xbde0fe, transparent: true, opacity: 0.35, roughness: 0.1 })
    );
    glassWall.position.set(0, 2.2, -5.6);
    group.add(glassWall);

    // Departure board
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.1, 0.2),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('FLIGHTS  •  GATE A4', '#1d2d44', '#74c69d', '#e0fbfc') })
    );
    board.position.set(-6.2, 3.2, -4.6);
    group.add(board);

    // Stylized airplane in background tarmac
    const plane = new THREE.Group();
    const fuselage = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.65, 5.2, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.35 })
    );
    fuselage.rotation.z = Math.PI / 2;
    plane.add(fuselage);
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.14, 7.2),
      new THREE.MeshStandardMaterial({ color: 0xdee2e6, roughness: 0.4 })
    );
    plane.add(wing);
    plane.position.set(5.5, 1.2, -10.5);
    plane.rotation.y = 0.25;
    group.add(plane);
  } else if (locationId === 'rooftop_cafe') {
    // Glass terrace railings + surrounding skyline skyscrapers
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd8eef7, transparent: true, opacity: 0.42, roughness: 0.1 });
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 0.12), railMat);
    backRail.position.set(-0.2, 0.65, -5.2);
    group.add(backRail);

    const towers = [
      { x: -11, z: -10, w: 3.4, h: 11, c: 0x6b707c },
      { x: -6.5, z: -12, w: 4.0, h: 14, c: 0x565c68 },
      { x: 0.5, z: -13, w: 4.4, h: 13, c: 0x7a726c },
      { x: 7.5, z: -11, w: 3.8, h: 15, c: 0x515866 },
      { x: 12, z: -9, w: 3.2, h: 10, c: 0x6a6e78 },
    ];
    towers.forEach((t) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(t.w, t.h, 3.4),
        new THREE.MeshStandardMaterial({ color: t.c, roughness: 0.75 })
      );
      m.position.set(t.x, t.h / 2 - 4, t.z);
      group.add(m);
    });
  } else if (locationId === 'beach_resort') {
    // Ocean water, sandy shore, wooden deck, and tropical palm trees
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 20),
      new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.25, metalness: 0.1 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -0.18, -12.5);
    group.add(ocean);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 0.22, 11.4),
      new THREE.MeshStandardMaterial({ color: 0xc29563, roughness: 0.8 })
    );
    deck.position.set(-0.2, -0.05, 0.5);
    deck.receiveShadow = true;
    group.add(deck);

    // Tropical palms
    [[-6.4, -2.5], [6.4, -2.2], [-6.8, 3.0], [6.6, 2.8]].forEach(([px, pz]) => {
      addTree(group, px, pz, 1.15, 0x3b8c52);
    });
  }

  return group;
}

export function buildDetailedStationVisual(station, group) {
  // Adds recognizable machine details based on station type
  const accentMat = new THREE.MeshStandardMaterial({ color: station.accent, roughness: 0.35, metalness: 0.35 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdad7cd, roughness: 0.28, metalness: 0.65 });

  if (station.id === 'espresso') {
    // Dual portafilter handles + pressure gauge
    [-0.16, 0.16].forEach((px) => {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), accentMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(px, 1.12, 0.32);
      group.add(handle);
    });
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), metalMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0, 1.4, 0.23);
    group.add(gauge);
  } else if (station.id === 'iced_latte') {
    // Clear blender pitcher + blue ice bin
    const pitcher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.65, roughness: 0.1 })
    );
    pitcher.position.set(-0.35, 1.25, 0.05);
    group.add(pitcher);
  } else if (station.id === 'croissant') {
    // Warm glowing bakery oven window
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffc86b })
    );
    glow.position.set(0, 1.16, 0.22);
    group.add(glow);
  } else if (station.id === 'matcha') {
    // Ceramic matcha bowl
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.1, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b6e4c, roughness: 0.4 })
    );
    bowl.position.set(-0.34, 1.0, 0.18);
    group.add(bowl);
  }
}
