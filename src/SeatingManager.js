// Runtime-only chair reservations. A paid order never becomes a second sale
// while its customer is dining; seats are released on departure/scene reset.
export class SeatAllocator {
  constructor(){this.bySeat=new Map();this.byCustomer=new Map();}
  reserve(slots,customerId){
    if(this.byCustomer.has(customerId))return null;
    for(const slot of slots){
      if(this.bySeat.has(slot.id))continue;
      this.bySeat.set(slot.id,customerId);this.byCustomer.set(customerId,slot.id);return slot;
    }
    return null;
  }
  release(customerId){
    const id=this.byCustomer.get(customerId);if(id===undefined)return false;
    this.byCustomer.delete(customerId);this.bySeat.delete(id);return true;
  }
  clear(){this.bySeat.clear();this.byCustomer.clear();}
  isOccupied(id){return this.bySeat.has(id);}
}
export const isQueueState=state=>state==='walking_to_queue'||state==='queued'||state==='waiting';

// Ground-grid route for dining guests. Uses only world X/Z, keeps navigation
// around the central counter and other physical tables. A* works on the
// small terrace, does not require a new dependency or save format.
export function planDiningRoute(from,to,obstacles=[]){
  const step=.32,minX=-11.8,maxX=11.8,minZ=-4.6,maxZ=5.2;
  const nx=Math.round((maxX-minX)/step)+1,nz=Math.round((maxZ-minZ)/step)+1;
  const point=(ix,iz)=>({x:minX+ix*step,z:minZ+iz*step});
  const coord=p=>[Math.max(0,Math.min(nx-1,Math.round((p.x-minX)/step))),Math.max(0,Math.min(nz-1,Math.round((p.z-minZ)/step)))];
  const inside=p=>obstacles.some(o=>p.x>o.minX&&p.x<o.maxX&&p.z>o.minZ&&p.z<o.maxZ);
  const [sx,sz]=coord(from),[tx,tz]=coord(to),key=(x,z)=>z*nx+x,source=key(sx,sz),target=key(tx,tz);
  const open=[{x:sx,z:sz,g:0,f:Math.abs(sx-tx)+Math.abs(sz-tz)}],cost=new Map([[source,0]]),prev=new Map();
  while(open.length){
    open.sort((a,b)=>a.f-b.f);const n=open.shift(),id=key(n.x,n.z);
    if(n.g!==cost.get(id))continue;
    if(id===target){
      const cells=[];let cur=id;
      while(cur!==source){const x=cur%nx,z=Math.floor(cur/nx);cells.push(point(x,z));cur=prev.get(cur);}
      const out=cells.reverse();
      // Preserve turns only. The exact destination is the final approach.
      const neat=[];let last=from;
      for(let i=0;i<out.length;i++){
        const p=out[i],next=out[i+1];
        if(!next||Math.abs((p.x-last.x)*(next.z-p.z)-(p.z-last.z)*(next.x-p.x))>.001)neat.push(p);
        last=p;
      }
      neat.push({x:to.x,z:to.z});return neat;
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=n.x+dx,z=n.z+dz;if(x<0||x>=nx||z<0||z>=nz)continue;
      const nid=key(x,z),p=point(x,z);if(nid!==target&&inside(p))continue;
      const g=n.g+1;if(g>=(cost.get(nid)??Infinity))continue;
      cost.set(nid,g);prev.set(nid,id);open.push({x,z,g,f:g+Math.abs(x-tx)+Math.abs(z-tz)});
    }
  }
  return null;
}
