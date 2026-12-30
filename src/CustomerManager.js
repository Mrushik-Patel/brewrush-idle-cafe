import { STATIONS } from './config.js';
import { makeCartoonCharacter, makeRealisticCharacter, animateCharacter, disposeCharacter } from './SceneManager.js';

const SHIRTS = [0xd97248, 0x5f8d65, 0xe9c46a, 0x457b9d, 0x9c5a6c, 0xf4a261, 0x2a9d8f];
const SKINS = [0xf2c6a0, 0xdca57c, 0xb67d56, 0xf5d5bc];
const HAIRS = [0x3b2416, 0x1e1815, 0x7f4f24, 0x5c3a21];

// Customer state machine:
// walking_to_queue -> queued -> waiting -> leaving
export class CustomerManager {
  constructor(sceneManager) {
    this.sceneMgr = sceneManager;
    this.customers = [];
    this.spawnTimer = 1.0;
    this.nextId = 1;
  }

  clear() {
    for(const c of this.customers){ this.sceneMgr.scene.remove(c.mesh); disposeCharacter(c.mesh); }
    this.customers.length=0; this.spawnTimer=1;
  }

  _queueSlot(index) {
    const cols = this.sceneMgr.usesDetailedWorld ? 6 : 5;
    const col = index % cols;
    const row = Math.floor(index / cols);
    return this.sceneMgr.usesDetailedWorld ? {x:-2.9+col*1.16,z:1.83+row*.94} : { x: -2.4 + col * 1.15, z: 1.9 + row * 1.05 };
  }

  _pickUnlockedStation(gameState) {
    const unlocked = STATIONS.filter((st) => (gameState.stations[st.id] || 0) > 0);
    return unlocked[Math.floor(Math.random() * unlocked.length)] || STATIONS[0];
  }

  _spawn(gameState, maxQueue) {
    const active = this.customers.filter((c) => c.state !== 'leaving').length;
    if (active >= maxQueue) return;

    const i = this.nextId++;
    const make = this.sceneMgr.usesDetailedWorld ? makeRealisticCharacter : makeCartoonCharacter;
    const mesh = make({
      shirt: SHIRTS[i % SHIRTS.length],
      skin: SKINS[i % SKINS.length],
      hair: HAIRS[i % HAIRS.length],
      apron: null,
      hat: i % 4 === 0,
    });
    const startLeft = i % 2 === 0;
    mesh.position.set(startLeft ? -8.5 : 8.5, 0.05, 4.35);
    this.sceneMgr.scene.add(mesh);

    const orderStation = this._pickUnlockedStation(gameState);
    this.customers.push({
      id: `c_${i}`,
      mesh,
      state: 'walking_to_queue',
      queueIndex: active,
      orderStationId: orderStation.id,
      orderEmoji: orderStation.emoji,
      orderName: orderStation.name,
      patience: 1.0,
      phase: Math.random() * Math.PI * 2,
      assigned: false,
      readyToServe: false,
    });
  }

  _reindexQueue() {
    let idx = 0;
    for (const c of this.customers) {
      if (c.state !== 'leaving') {
        c.queueIndex = idx++;
      }
    }
  }

  getWaitingForStation(stationId) {
    return this.customers.find(
      (c) => (c.state === 'queued' || c.state === 'waiting') && c.orderStationId === stationId && !c.assigned
    );
  }

  findById(id) {
    return this.customers.find((c) => c.id === id);
  }

  completeOrder(customerId) {
    const c = this.findById(customerId);
    if (!c || c.state === 'leaving') return null;
    const screen = this.sceneMgr.projectToScreen(c.mesh.position.clone().add({ x: 0, y: 1.55, z: 0 }));
    c.state = 'leaving';
    c.mesh.userData.cup.visible = true;
    this._reindexQueue();
    return { customer: c, screen };
  }

  update(dt, gameState, maxQueue, speedMult, stationMgr, onCustomerServed) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawn(gameState, maxQueue);
      this.spawnTimer = Math.max(1.2, 3.1 / Math.min(2.2, speedMult));
    }

    const moveSpeed = 2.6 * Math.min(2.0, speedMult);

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.phase += dt * 5.2;
      animateCharacter(c.mesh,c.phase,c.state === 'walking_to_queue' || c.state === 'leaving');

      if (c.state === 'walking_to_queue') {
        const slot = this._queueSlot(c.queueIndex);
        const dx = slot.x - c.mesh.position.x;
        const dz = slot.z - c.mesh.position.z;
        if (Math.abs(dx) > 0.14) {
          c.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
          c.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else if (Math.abs(dz) > 0.14) {
          c.mesh.position.z += Math.sign(dz) * Math.min(Math.abs(dz), moveSpeed * dt);
          c.mesh.rotation.y = dz > 0 ? 0 : Math.PI;
        } else {
          c.state = 'queued';
          c.mesh.rotation.y = Math.PI;
        }
        c.mesh.position.y = 0.05 + Math.abs(Math.sin(c.phase)) * 0.06;
      } else if (c.state === 'queued' || c.state === 'waiting') {
        const slot = this._queueSlot(c.queueIndex);
        c.mesh.position.x = Math.abs(slot.x-c.mesh.position.x)<.025 ? slot.x : c.mesh.position.x+(slot.x-c.mesh.position.x)*Math.min(1,dt*6);
        c.mesh.position.z = Math.abs(slot.z-c.mesh.position.z)<.025 ? slot.z : c.mesh.position.z+(slot.z-c.mesh.position.z)*Math.min(1,dt*6);
        c.mesh.position.y = 0.05 + Math.sin(c.phase * 0.5) * 0.025;

        // If baristas are hired, automatically start idle station for queued customer
        if (c.state === 'queued' && !c.assigned && (gameState.staff.barista || 0) > 0) {
          if (stationMgr.startOrder(c.orderStationId, c.id, gameState)) {
            c.assigned = true;
            c.state = 'waiting';
          }
        }
      } else if (c.state === 'leaving') {
        if (c.mesh.position.z < 4.25) {
          c.mesh.position.z += moveSpeed * dt;
          c.mesh.rotation.y = 0;
        } else {
          c.mesh.position.x += moveSpeed * 1.15 * dt;
          c.mesh.rotation.y = Math.PI / 2;
        }
        c.mesh.position.y = 0.05 + Math.abs(Math.sin(c.phase)) * 0.06;
        if (c.mesh.position.x > 9.2) {
          this.sceneMgr.scene.remove(c.mesh);
          disposeCharacter(c.mesh);
          this.customers.splice(i, 1);
        }
      }
    }
  }

  getOrderBubbles() {
    const out = [];
    for (const c of this.customers) {
      if (c.state === 'queued' || c.state === 'waiting') {
        const pos = c.mesh.position.clone();
        // Hold interaction bubbles steady while characters bounce in place.
        pos.y = this.sceneMgr.usesDetailedWorld ? 1.94 : 1.70;
        const screen = this.sceneMgr.projectToScreen(pos);
        if (screen.visible) {
          out.push({
            id: c.id,
            stationId: c.orderStationId,
            emoji: c.orderEmoji,
            waiting: c.state === 'waiting',
            x: screen.x,
            y: screen.y,
          });
        }
      }
    }
    return out;
  }
}
