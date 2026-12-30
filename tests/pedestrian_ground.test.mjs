import test from 'node:test';
import assert from 'node:assert/strict';
import {walkSurfaceHeight} from '../src/PedestrianGround.js';
import {planDiningRoute} from '../src/SeatingManager.js';
test('walking surfaces follow actual separate sidewalk, apron, café floor and cart platform',()=>{
 assert.equal(walkSurfaceHeight('cozy_cafe',0,4),.026);
 assert.equal(walkSurfaceHeight('cozy_cafe',0,2),.17);
 assert.equal(walkSurfaceHeight('cozy_cafe',0,0),.22);
 assert.equal(walkSurfaceHeight('street_cart',0,0),.2115);
 assert.equal(walkSurfaceHeight('street_cart',0,4),.0365);
});
test('pedestrian route dodges planter between sidewalk and service queue',()=>{
 const obstruction={minX:-3,maxX:-2,minZ:2.5,maxZ:3.6};
 const start={x:-4,z:3},end={x:-1,z:3};
 const route=planDiningRoute(start,end,[obstruction]);assert.ok(route?.length>1);
 let previous=start;
 for(const p of route){for(let i=0;i<=30;i++){const t=i/30,x=previous.x+(p.x-previous.x)*t,z=previous.z+(p.z-previous.z)*t;assert.ok(!(x>obstruction.minX&&x<obstruction.maxX&&z>obstruction.minZ&&z<obstruction.maxZ));}previous=p;}
});
