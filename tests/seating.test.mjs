import test from 'node:test';
import assert from 'node:assert/strict';
import { SeatAllocator,isQueueState,planDiningRoute } from '../src/SeatingManager.js';
test('chair is exclusively reserved until released; repeat claims do not allocate another chair',()=>{
  const a=new SeatAllocator(),slots=[{id:'a'},{id:'b'}];
  assert.equal(a.reserve(slots,'c1').id,'a');
  assert.equal(a.reserve(slots,'c1'),null);
  assert.equal(a.reserve(slots,'c2').id,'b');
  assert.equal(a.reserve(slots,'c3'),null);
  assert.equal(a.release('c1'),true);assert.equal(a.release('c1'),false);
  assert.equal(a.reserve(slots,'c3').id,'a');a.clear();
  assert.equal(a.bySeat.size,0);assert.equal(a.byCustomer.size,0);
});
test('seated, served and departing guests do not consume queue capacity',()=>{
  for(const s of ['walking_to_queue','queued','waiting'])assert.ok(isQueueState(s));
  for(const s of ['walking_to_seat','sitting_down','seated','standing_up','leaving'])assert.equal(isQueueState(s),false);
});
test('shortest dining route bends around the counter instead of crossing it',()=>{
  const wall={minX:-1,maxX:1,minZ:-.5,maxZ:2.5};
  const start={x:-2,z:1},end={x:2,z:1};
  const route=planDiningRoute(start,end,[wall]);
  assert.ok(route?.length>2);
  assert.deepEqual(route.at(-1),end);
  let prev=start;
  for(const p of route){
    for(let i=0;i<=20;i++){const t=i/20,x=prev.x+(p.x-prev.x)*t,z=prev.z+(p.z-prev.z)*t;assert.ok(!(x>wall.minX&&x<wall.maxX&&z>wall.minZ&&z<wall.maxZ));}
    prev=p;
  }
});
