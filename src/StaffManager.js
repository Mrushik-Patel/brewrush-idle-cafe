import { STATIONS, STAFF_DEFS } from './config.js';
import { makeCartoonCharacter } from './SceneManager.js';

export class StaffManager {
  constructor(sceneManager) {
    this.sceneMgr = sceneManager;
    this.workers = [];
  }

  syncWithState(gameState) {
    const desired = [];
    STAFF_DEFS.forEach((def) => {
      const lvl = gameState.staff[def.id] || 0;
      const visualCount = Math.min(lvl, def.id === 'barista' ? 3 : 1);
      for (let i = 0; i < visualCount; i++) {
        desired.push({ role: def.id, color: def.color, index: i });
      }
    });

    while (this.workers.length < desired.length) {
      const d = desired[this.workers.length];
      const mesh = makeCartoonCharacter({
        shirt: 0xf7efe4,
        apron: d.color,
        hat: true,
        hair: 0x3b2416,
      });
      mesh.position.set(-2.6 + (this.workers.length % 4) * 1.6, 0.08, -0.45);
      this.sceneMgr.scene.add(mesh);
      this.workers.push({
        role: d.role,
        mesh,
        targetX: mesh.position.x,
        phase: Math.random() * Math.PI * 2,
      });
    }

    while (this.workers.length > desired.length) {
      const w = this.workers.pop();
      this.sceneMgr.scene.remove(w.mesh);
    }
  }

  update(dt, gameState, speedMult) {
    const unlocked = STATIONS.filter((st) => (gameState.stations[st.id] || 0) > 0);
    for (const w of this.workers) {
      w.phase += dt * 4.6 * Math.min(2, speedMult);
      if (unlocked.length > 0 && Math.random() < dt * 0.45) {
        const st = unlocked[Math.floor(Math.random() * unlocked.length)];
        w.targetX = st.pos.x;
      }
      const dx = w.targetX - w.mesh.position.x;
      if (Math.abs(dx) > 0.08) {
        w.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 2.0 * speedMult);
        w.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        w.mesh.rotation.y = 0;
      }
      w.mesh.position.y = 0.08 + Math.abs(Math.sin(w.phase)) * 0.05;
    }
  }
}
