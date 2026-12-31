import {LOCATIONS,STATIONS,STAFF_DEFS,UPGRADE_DEFS} from './config.js';
import {highestOpenedLocation} from './BusinessPortfolio.js';
export const CAFE_TIERS=[
 {name:'Street Cart',description:'Start with a small coffee counter.',multiplier:1,cost:0,duration:0,served:0,espresso:1},
 {name:'Cozy Café',description:'Permanent café with a bakery counter and indoor dining.',multiplier:1.45,cost:18000,duration:30*60000,served:200,espresso:10},
 {name:'Terrace Café',description:'An attached covered terrace with more dining space.',multiplier:1.9,cost:110000,duration:50*60000,served:1500,espresso:15},
 {name:'Artisan Café',description:'A new bakery wing and specialty coffee studio.',multiplier:2.5,cost:550000,duration:8*3600000,served:6000,espresso:25},
 {name:'Flagship Café',description:'A premium, expanded café with a new upper-level lounge.',multiplier:3.2,cost:2200000,duration:24*3600000,served:18000,espresso:40},
];
export const cafeTier=s=>Math.max(0,Math.min(4,Number.isInteger(s.locationIndex)?s.locationIndex:0));
const validLevel=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
export function normalizeCafeBuild(state){
 const job=state.cafeDevelopment?.job,stage=cafeTier(state),plan=CAFE_TIERS[stage+1];
 return {version:1,job:plan&&job?.target===stage+1&&Number.isSafeInteger(job.startAt)&&job.startAt>=0&&Number.isSafeInteger(job.endAt)&&job.endAt-job.startAt===plan.duration?{target:job.target,startAt:job.startAt,endAt:job.endAt}:null};
}
export function activateCafeFocus(state){
 if(state.cafeFocus===true)return {...state,cafeDevelopment:normalizeCafeBuild(state)};
 // Migration takes the highest already-purchased venue and the strongest
 // purchased upgrade per category, never erasing money or gems. Full old
 // portfolio remains in the save and on the separately archived branch.
 const highest=highestOpenedLocation(state),sources=[state,...Object.values(state.locationProgress||{})];
 const levels=(defs,key,max)=>Object.fromEntries(defs.map(d=>[d.id,Math.max(...sources.map(src=>validLevel(src?.[key]?.[d.id],d.maxLevel??max)))]));
 const stations=levels(STATIONS,'stations',250);stations.espresso=Math.max(1,stations.espresso);
 const prior={locationIndex:state.locationIndex,highestLocationIndex:state.highestLocationIndex,stations:{...state.stations},staff:{...state.staff},upgrades:{...state.upgrades}};
 const queueBonus=Math.max(0,...Object.values(state.expansion?.sites||{}).map(s=>Math.max(validLevel(s?.stage,2),validLevel(s?.job?.stage,2))));
 return {...state,locationIndex:highest,highestLocationIndex:highest,stations,staff:levels(STAFF_DEFS,'staff',10),upgrades:levels(UPGRADE_DEFS,'upgrades',20),cafeFocus:true,cafeDevelopment:{version:1,job:null},legacyCafeActive:prior,legacyQueueBonus:queueBonus};
}
export function cafeBuildRequirement(state,target){
 const current=cafeTier(state),p=CAFE_TIERS[target];
 if(!p||target!==current+1)return 'Complete the previous café first';
 if(normalizeCafeBuild(state).job)return 'Construction in progress';
 if((state.totalServed||0)<p.served)return 'Serve '+p.served.toLocaleString()+' customers';
 if((state.stations?.espresso||0)<p.espresso)return 'Espresso Lv '+p.espresso;
 if(!Number.isFinite(state.cash)||state.cash<p.cost)return 'Save more cash';
 return '';
}
export function startCafeBuild(state,target,now=Date.now()){
 if(!state.cafeFocus||cafeBuildRequirement(state,target)||!Number.isSafeInteger(now)||now<0)return null;
 const p=CAFE_TIERS[target];if(!Number.isSafeInteger(now+p.duration))return null;
 return {...state,cash:state.cash-p.cost,cafeDevelopment:{version:1,job:{target,startAt:now,endAt:now+p.duration}}};
}
export function finishCafeBuild(state,now=Date.now()){
 const job=normalizeCafeBuild(state).job;
 if(!state.cafeFocus||!job||now<job.endAt)return null;
 return {...state,locationIndex:job.target,highestLocationIndex:job.target,cafeDevelopment:{version:1,job:null}};
}
export function focusedLocation(state){
 const tier=cafeTier(state),base=LOCATIONS[tier],plan=CAFE_TIERS[tier];
 return {...base,name:plan.name,desc:plan.description,multiplier:plan.multiplier,focusTier:tier,visualId:tier?'cozy_cafe':'street_cart'};
}
export function buildTimeLeft(job,now=Date.now()){return job?Math.min(job.endAt-job.startAt,Math.max(0,job.endAt-now)):0;}
