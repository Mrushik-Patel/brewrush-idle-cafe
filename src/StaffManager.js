import * as THREE from 'three';
import { refreshSkinnedWorkPose } from './SkinnedGuest.js';
import { STATIONS, STAFF_DEFS } from './config.js';
import { makeCartoonCharacter, makeRealisticCharacter, animateCharacter, disposeCharacter } from './SceneManager.js';

export class StaffManager {
  constructor(sceneManager) {
    this.sceneMgr = sceneManager;
    this.workers = [];
  }

  syncWithState(gameState, changedRole=null) {
    if(this.sceneMgr.ownerAvatar)this.sceneMgr.ownerAvatar.visible=(gameState.staff.barista||0)===0;
    const desired=[];
    for(const def of STAFF_DEFS){
      const level=gameState.staff[def.id]||0;
      const visualCount=Math.min(level,def.id==='barista'?3:1);
      for(let i=0;i<visualCount;i++)desired.push({key:def.id+':'+i,role:def.id,color:def.color,index:i,level});
    }
    const old=new Map(this.workers.map(w=>[w.key,w]));
    const next=[];
    for(const d of desired){
      let w=old.get(d.key); const fresh=!w;
      if(w)old.delete(d.key);
      else{
        const make=this.sceneMgr.usesDetailedWorld?makeRealisticCharacter:makeCartoonCharacter;const mesh=make({shirt:0xf7efe4,apron:d.color,hat:true,hair:0x3b2416});
        mesh.position.set(-2.6+(next.length%4)*1.6,.20,-.45);
        this.sceneMgr.scene.add(mesh);
        const badge=new THREE.Mesh(new THREE.BoxGeometry(.14,.055,.025),new THREE.MeshStandardMaterial({color:0xe4b765,metalness:.4,roughness:.35}));
        badge.position.set(.10,this.sceneMgr.usesDetailedWorld?1.02:.66,this.sceneMgr.usesDetailedWorld?.14:.27);mesh.add(badge);badge.visible=false;
        w={key:d.key,role:d.role,mesh,rankBadge:badge,targetX:mesh.position.x,phase:Math.random()*Math.PI*2};
      }
      w.rankBadge.visible=d.level>=3;w.rankBadge.scale.x=d.level>=6?1.4:1;
      next.push(w);
      if(changedRole===d.role && (fresh || d.index===0)){
        const pos=w.mesh.position.clone().add(new THREE.Vector3(0,.5,0));
        this.sceneMgr.animateConstruction(w.mesh,pos,fresh);
      }
    }
    for(const w of old.values()){this.sceneMgr.scene.remove(w.mesh);disposeCharacter(w.mesh);}
    this.workers=next;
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
      animateCharacter(w.mesh,w.phase,Math.abs(dx) > .08);
      if(Math.abs(dx)<=.08){w.mesh.userData.rightArm.rotation.x = -.3+Math.sin(w.phase)*.22;refreshSkinnedWorkPose(w.mesh,w.mesh.userData.rightArm.rotation.x);}
      w.mesh.position.y = (this.sceneMgr.usesDetailedWorld ? .20 : .08) + Math.abs(Math.sin(w.phase)) * 0.05;
    }
  }
}
