import {STATIONS,STAFF_DEFS,UPGRADE_DEFS} from './config.js';
const levels=(defs,values,max=160)=>Object.fromEntries(defs.map((d,i)=>[d.id,Math.min(d.maxLevel??max,values[i]||0)]));
const demo=(id,name,style,tier,stations,staff,upgrades)=>({id,name,style,snapshot:{version:2,cafe:{tier,stations:levels(STATIONS,stations),staff:levels(STAFF_DEFS,staff),upgrades:levels(UPGRADE_DEFS,upgrades)}}});
export const DEMO_CAFES=[
 demo('sunrise','Sunrise Coffee Cart','street_cart',0,[8,2,0,0,0,0],[1,0,0,0],[1,1,1,2]),
 demo('terrace','The Glasshouse Terrace','cozy_cafe',2,[28,18,15,11,4,0],[4,3,2,1],[6,4,5,5]),
 demo('sky','Sky Garden Coffee','rooftop_cafe',3,[48,35,26,19,14,10],[6,4,3,2],[10,8,6,8])
];
