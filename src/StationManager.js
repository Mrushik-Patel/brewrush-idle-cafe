import { STATIONS } from './config.js';

// Station state machine: locked | idle | preparing | ready
export class StationManager {
  constructor(sceneManager, economy) {
    this.sceneMgr = sceneManager;
    this.economy = economy;
    this.runtime = new Map();

    STATIONS.forEach((st) => {
      this.runtime.set(st.id, {
        state: 'locked',
        elapsed: 0,
        duration: st.basePrepTime,
        orderCustomerId: null,
      });
    });
  }

  resetRuntime() {
    for (const rt of this.runtime.values()) { rt.state = 'locked'; rt.elapsed = 0; rt.orderCustomerId = null; }
  }

  syncWithState(gameState) {
    const readyMap = {};
    STATIONS.forEach((st) => {
      const r = this.runtime.get(st.id);
      const lvl = gameState.stations[st.id] || 0;
      if (lvl <= 0) {
        r.state = 'locked';
        r.elapsed = 0;
        r.orderCustomerId = null;
        this.sceneMgr.setStationLed(st.id, 0x9ca3af);
      } else {
        if (r.state === 'locked') r.state = 'idle';
        r.duration = this.economy.getStationPrepTime(st, gameState);
        if (r.state === 'ready') {
          readyMap[st.id] = true;
          this.sceneMgr.setStationLed(st.id, 0xfbbf24);
        } else if (r.state === 'preparing') {
          this.sceneMgr.setStationLed(st.id, 0x38bdf8);
        } else {
          this.sceneMgr.setStationLed(st.id, 0x4ade80);
        }
      }
    });
    this.sceneMgr.syncStations(gameState.stations, readyMap);
  }

  canAutoStart(state){return [...this.runtime.values()].filter(r=>r.state==='preparing').length < Math.min(10,state.staff.barista||0);}

  startOrder(stationId, customerId, gameState) {
    const st = STATIONS.find((s) => s.id === stationId);
    const r = this.runtime.get(stationId);
    if (!st || !r || r.state !== 'idle') return false;
    r.state = 'preparing';
    r.elapsed = 0;
    r.duration = this.economy.getStationPrepTime(st, gameState);
    r.orderCustomerId = customerId;
    this.sceneMgr.setStationLed(stationId, 0x38bdf8);
    this.sceneMgr.pulseStation(stationId, true);
    return true;
  }

  boostManual(stationId, amount = 0.85) {
    const r = this.runtime.get(stationId);
    if (!r || r.state !== 'preparing') return false;
    r.elapsed += amount;
    this.sceneMgr.pulseStation(stationId, true);
    return true;
  }

  claimReady(stationId) {
    const r = this.runtime.get(stationId);
    if (!r || r.state !== 'ready') return null;
    const customerId = r.orderCustomerId;
    r.state = 'idle';
    r.elapsed = 0;
    r.orderCustomerId = null;
    this.sceneMgr.setStationLed(stationId, 0x4ade80);
    return customerId;
  }

  update(dt, gameState, autoBrewActive, onOrderReady) {
    const speedMult = autoBrewActive ? 1 + Math.min(10,gameState.staff.barista || 0) * .035 : 0;

    STATIONS.forEach((st) => {
      const r = this.runtime.get(st.id);
      if (r.state !== 'preparing') return;

      if (autoBrewActive) {
        r.elapsed += dt * speedMult;
      }
      if (r.elapsed >= r.duration) {
        r.elapsed = r.duration;
        r.state = 'ready';
        this.sceneMgr.setStationLed(st.id, 0xfbbf24);
        this.sceneMgr.pulseStation(st.id, true);
        if (onOrderReady) onOrderReady(st, r.orderCustomerId);
      }
    });
  }

  getActiveOverlays(gameState) {
    const out = [];
    STATIONS.forEach((st) => {
      const r = this.runtime.get(st.id);
      if ((gameState.stations[st.id] || 0) <= 0) return;
      if (r.state !== 'preparing' && r.state !== 'ready') return;
      const g = this.sceneMgr.stationMeshes.get(st.id);
      if (!g) return;
      const pos = g.position.clone();
      pos.y += 1.95;
      const screen = this.sceneMgr.projectToScreen(pos);
      if (screen.visible) {
        out.push({
          id: st.id,
          emoji: st.emoji,
          state: r.state,
          progress: Math.min(1, r.elapsed / Math.max(0.1, r.duration)),
          x: screen.x,
          y: screen.y,
        });
      }
    });
    return out;
  }
}
