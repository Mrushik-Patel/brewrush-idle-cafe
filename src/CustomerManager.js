import { STATIONS } from './config.js';
import { SeatAllocator, isQueueState, planDiningRoute } from './SeatingManager.js';
import { makeCartoonCharacter, makeRealisticCharacter, animateCharacter, poseSeatedCharacter, disposeCharacter } from './SceneManager.js';

const SHIRTS = [0xd97248, 0x5f8d65, 0xe9c46a, 0x457b9d, 0x9c5a6c, 0xf4a261, 0x2a9d8f];
const SKINS = [0xf2c6a0, 0xdca57c, 0xb67d56, 0xf5d5bc];
const HAIRS = [0x3b2416, 0x1e1815, 0x7f4f24, 0x5c3a21];

// Customer state machine:
// walking_to_queue -> queued -> waiting -> walking_to_seat -> sitting_down -> seated -> standing_up -> leaving
export class CustomerManager {
  constructor(sceneManager) {
    this.sceneMgr = sceneManager;
    this.customers = [];
    this.spawnTimer = 1.0;
    this.nextId = 1;
    this.seats=new SeatAllocator();
  }

  clear() {
    for(const c of this.customers){ this.sceneMgr.scene.remove(c.mesh); disposeCharacter(c.mesh); }
    this.customers.length=0; this.spawnTimer=1;this.seats.clear();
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
    const active = this.customers.filter((c) => isQueueState(c.state)).length;
    if (active >= maxQueue || this.customers.length>=maxQueue+16) return;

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
    mesh.position.set(startLeft ? -8.5 : 8.5,0,4.35);this.sceneMgr.groundCharacter(mesh);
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
      if (isQueueState(c.state)) {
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

  _trySeat(customer){
    if(!this.sceneMgr.getDiningOptions)return false;
    const {seats,obstacles}=this.sceneMgr.getDiningOptions();
    const from=customer.mesh.position;
    const available=seats.filter(seat=>!this.seats.isOccupied(seat.id))
      .sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));
    for(const seat of available){
      for(const approach of seat.approaches){
        // A neighbouring table must not block the chosen side of the chair.
        if(obstacles.some(o=>o.group!==seat.group&&approach.x>o.minX&&approach.x<o.maxX&&approach.z>o.minZ&&approach.z<o.maxZ))continue;
        const path=planDiningRoute(from,approach,obstacles);
        if(!path)continue;
        if(!this.seats.reserve([seat],customer.id))continue;
        customer.seat=seat;
        customer.approach=approach;
        customer.path=path;
        customer.pathIndex=0;customer.seatRouteRevision=this.sceneMgr.pedestrianRevision||0;
        customer.state='walking_to_seat';
        customer.dwell=9+(this.nextId%4)*1.5;
        return true;
      }
    }
    return false;
  }

  completeOrder(customerId) {
    const c = this.findById(customerId);
    if (!c || !isQueueState(c.state) || c.paid) return null;
    const screen = this.sceneMgr.projectToScreen(c.mesh.position.clone().add({ x: 0, y: 1.55, z: 0 }));
    // Once-only payment right here, before visual dining. A full café still
    // fulfills and pays for takeaway orders.
    c.paid=true;
    c.mesh.userData.cup.visible = true;
    if(!this._trySeat(c)){c.state='leaving';c.path=this._exitRoute(c);c.pathIndex=0;}
    this._reindexQueue();
    return { customer: c, screen };
  }

  _walkDiningPath(c,dt,speed){
    const target=c.path?.[c.pathIndex];
    if(!target)return true;
    const p=c.mesh.position,dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz);
    if(dist<.06){p.x=target.x;p.z=target.z;c.pathIndex++;return c.pathIndex>=c.path.length;}
    const d=Math.min(dist,speed*dt);p.x+=dx/dist*d;p.z+=dz/dist*d;
    c.mesh.rotation.y=Math.atan2(dx,dz);
    return false;
  }

  _setSeated(c,t,sip=0){
    const pos=c.mesh.position,seat=c.seat,approach=c.approach;
    const eased=t*t*(3-2*t);
    pos.x=approach.x+(seat.x-approach.x)*eased;
    pos.z=approach.z+(seat.z-approach.z)*eased;
    // Articulated hips are at .77 world metres above the character root.
    // Move the hips to the actual physical seat surface; knees bend to floor.
    const standingFloor=this.sceneMgr.getWalkSurface(approach.x,approach.z);
    pos.y=standingFloor+(seat.y-.77-standingFloor)*eased;
    c.mesh.rotation.y=seat.heading;
    poseSeatedCharacter(c.mesh,eased,sip);
  }

  _exitRoute(c){
    const from=c.mesh.position,obstacles=this.sceneMgr.getDiningOptions().obstacles;
    // Both exits use the actual sidewalk; route around visible furniture.
    const exits=[{x:10.7,z:4.35},{x:-10.7,z:4.35}].sort((a,b)=>Math.abs(a.x-from.x)-Math.abs(b.x-from.x));
    for(const exit of exits){const route=planDiningRoute(from,exit,obstacles);if(route)return route;}
    return null;
  }
  _animateGrounded(c,x,z){
    const moving=Math.hypot(c.mesh.position.x-x,c.mesh.position.z-z)>.004;
    animateCharacter(c.mesh,c.phase,moving);this.sceneMgr.groundCharacter(c.mesh);
  }
  update(dt, gameState, maxQueue, speedMult, stationMgr, onCustomerServed) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawn(gameState, maxQueue);
      this.spawnTimer = stationMgr.economy.getCustomerArrivalInterval(gameState);
    }

    const moveSpeed = 2.6 * Math.min(2.0, speedMult);

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.phase += dt * 5.2;
      const oldX=c.mesh.position.x,oldZ=c.mesh.position.z;

      if (c.state === 'walking_to_queue') {
        const slot = this._queueSlot(c.queueIndex);
        const revision=this.sceneMgr.pedestrianRevision||0;
        const key=c.queueIndex+':'+revision;
        c.queueRetry=Math.max(0,(c.queueRetry||0)-dt);
        if(c.queueRouteKey!==key||(!c.path&&c.queueRetry===0)){
          c.queueRouteKey=key;c.queueRetry=.8;c.path=planDiningRoute(c.mesh.position,slot,this.sceneMgr.getDiningOptions().obstacles);c.pathIndex=0;
        }
        if(c.path&&this._walkDiningPath(c,dt,moveSpeed)){
          c.state='queued';c.path=null;c.mesh.rotation.y=Math.PI;
        }
      } else if (c.state === 'queued' || c.state === 'waiting') {
        const slot = this._queueSlot(c.queueIndex);
        c.mesh.position.x = Math.abs(slot.x-c.mesh.position.x)<.025 ? slot.x : c.mesh.position.x+(slot.x-c.mesh.position.x)*Math.min(1,dt*6);
        c.mesh.position.z = Math.abs(slot.z-c.mesh.position.z)<.025 ? slot.z : c.mesh.position.z+(slot.z-c.mesh.position.z)*Math.min(1,dt*6);


        // If baristas are hired, automatically start idle station for queued customer
        if (c.state === 'queued' && !c.assigned && (gameState.staff.barista || 0) > 0) {
          if (stationMgr.canAutoStart(gameState) && stationMgr.startOrder(c.orderStationId, c.id, gameState)) {
            c.assigned = true;
            c.state = 'waiting';
          }
        }
      } else if(c.state==='walking_to_seat'){
        const revision=this.sceneMgr.pedestrianRevision||0;
        if(c.seatRouteRevision!==revision){
          const path=planDiningRoute(c.mesh.position,c.approach,this.sceneMgr.getDiningOptions().obstacles);
          c.seatRouteRevision=revision;
          if(path){c.path=path;c.pathIndex=0;}
          else{this.seats.release(c.id);c.seat=null;c.state='leaving';c.path=this._exitRoute(c);c.pathIndex=0;this._animateGrounded(c,oldX,oldZ);continue;}
        }
        if(this._walkDiningPath(c,dt,moveSpeed*.82)){
          c.state='sitting_down';c.poseTime=0;
        }
      } else if(c.state==='sitting_down'){
        c.poseTime=Math.min(1,c.poseTime+dt/.65);this._setSeated(c,c.poseTime);
        if(c.poseTime>=1){c.state='seated';c.diningTime=0;}
      } else if(c.state==='seated'){
        c.diningTime+=dt;
        // Repeated small sips, driven by the simulation clock, not revenue.
        const wave=(c.diningTime%3.3)/3.3;
        const sip=wave<.32?Math.sin(wave/.32*Math.PI):0;
        this._setSeated(c,1,sip);
        if(c.diningTime>=c.dwell){c.state='standing_up';c.poseTime=0;}
      } else if(c.state==='standing_up'){
        c.poseTime=Math.min(1,c.poseTime+dt/.65);this._setSeated(c,1-c.poseTime);
        if(c.poseTime>=1){
          this.seats.release(c.id);
          c.path=this._exitRoute(c);
          c.pathIndex=0;c.state='leaving';c.seat=null;
        }
      } else if (c.state === 'leaving') {
        if(c.path){
          if(this._walkDiningPath(c,dt,moveSpeed)){
            this.seats.release(c.id);
            this.sceneMgr.scene.remove(c.mesh);disposeCharacter(c.mesh);this.customers.splice(i,1);
          }else this._animateGrounded(c,oldX,oldZ);
          continue;
        }
        if (c.mesh.position.z < 4.25) {
          c.mesh.position.z += moveSpeed * dt;
          c.mesh.rotation.y = 0;
        } else {
          c.mesh.position.x += moveSpeed * 1.15 * dt;
          c.mesh.rotation.y = Math.PI / 2;
        }
        if (c.mesh.position.x > 9.2) {
          this.seats.release(c.id);
          this.sceneMgr.scene.remove(c.mesh);
          disposeCharacter(c.mesh);
          this.customers.splice(i, 1);continue;
        }
      }
      if(!['sitting_down','seated','standing_up'].includes(c.state))this._animateGrounded(c,oldX,oldZ);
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
