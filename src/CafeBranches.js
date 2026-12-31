import {STATIONS,STAFF_DEFS,UPGRADE_DEFS} from './config.js';
import {cafeTier,normalizeCafeBuild,finishCafeBuild} from './CafeDevelopment.js';
export const BRANCHES=[
 {id:'home',name:'Original Café',cost:0,duration:0,served:0,tier:0},
 {id:'market',name:'Market Square Café',cost:180000,duration:8*3600000,served:4000,tier:2},
 {id:'garden',name:'Garden District Café',cost:900000,duration:24*3600000,served:12000,tier:3}
];
export const activeBranch=s=>BRANCHES.find(b=>b.id===s.cafeBranches?.active)||BRANCHES[0];
const levels=(defs,source,initial)=>Object.fromEntries(defs.map(d=>[d.id,Math.max(initial&&d.id==='espresso'?1:0,Math.min(d.maxLevel??160,Math.floor(Number(source?.[d.id])||0)))]));
const record=s=>({locationIndex:cafeTier(s),stations:{...s.stations},staff:{...s.staff},upgrades:{...s.upgrades},cafeDevelopment:normalizeCafeBuild(s),fitout:normalizeFitout(s)});
const validJob=(j,b)=>j&&j.id===b.id&&Number.isSafeInteger(j.startAt)&&j.startAt>=0&&Number.isSafeInteger(j.endAt)&&j.endAt-j.startAt===b.duration;
export function branchState(s){
 const old=s.cafeBranches||{},owned={};
 for(const b of BRANCHES){const r=old.owned?.[b.id];if(b.id==='home'||r){
  owned[b.id]=r?{...r,locationIndex:cafeTier(r),stations:levels(STATIONS,r.stations,true),staff:levels(STAFF_DEFS,r.staff),upgrades:levels(UPGRADE_DEFS,r.upgrades),cafeDevelopment:normalizeCafeBuild(r),fitout:normalizeFitout(r)}:record(s);
 }}
 const active=owned[old.active]?old.active:'home';owned[active]=record(s);
 const target=BRANCHES.find(b=>b.id===old.job?.id&&b.id!=='home'&&!owned[b.id]);
 return {version:1,active,owned,job:target&&validJob(old.job,target)?{...old.job}:null};
}
export function branchRequirement(s,id){
 const n=branchState(s),b=BRANCHES.find(x=>x.id===id);
 if(!b||n.owned[id])return 'Already built';
 if(n.job)return 'Another branch is under construction';
 const prior=BRANCHES[BRANCHES.indexOf(b)-1];
 if(!n.owned[prior.id])return 'Open '+prior.name+' first';
 if(n.owned.home.locationIndex<b.tier)return 'Develop Original Café to stage '+(b.tier+1);
 if(s.totalServed<b.served)return 'Serve '+b.served.toLocaleString()+' customers';
 return s.cash<b.cost?'Save more cash':'';
}
export function startBranch(s,id,now=Date.now()){
 const b=BRANCHES.find(x=>x.id===id);if(!b||branchRequirement(s,id)||!Number.isSafeInteger(now)||now<0)return null;
 return {...s,cash:s.cash-b.cost,cafeBranches:{...branchState(s),job:{id,startAt:now,endAt:now+b.duration}}};
}
export function finishBranch(s,now=Date.now()){
 const n=branchState(s);if(!n.job||now<n.job.endAt)return null;
 n.owned[n.job.id]={locationIndex:1,stations:levels(STATIONS,null,true),staff:levels(STAFF_DEFS),upgrades:levels(UPGRADE_DEFS),cafeDevelopment:{version:1,job:null},fitout:{}};
 n.job=null;return {...s,cafeBranches:n};
}
export function switchBranch(s,id,now=Date.now()){
 const n=branchState(s);if(!n.owned[id]||id===n.active)return null;
 n.active=id;const r=n.owned[id];
 let next={...s,...r,highestLocationIndex:r.locationIndex,cafeBranches:n};
 next=finishCafeBuild(next,now)||next;next=finishFitout(next,now)||next;
 return next;
}
const minutes={beans:2,machines:5,seating:8,decor:5};
export const fitoutDuration=(id,level)=>Math.min(30,(minutes[id]||2)+level*2)*60000;
export function normalizeFitout(s){
 const result={};
 for(const d of UPGRADE_DEFS){
  const j=s.fitout?.[d.id],level=s.upgrades?.[d.id]||0;
  if(j&&level<d.maxLevel&&j.target===level+1&&Number.isSafeInteger(j.startAt)&&j.startAt>=0&&Number.isSafeInteger(j.endAt)&&j.endAt-j.startAt===fitoutDuration(d.id,level))result[d.id]={...j};
 }return result;
}
export function startFitout(s,def,economy,now=Date.now()){
 const lvl=s.upgrades[def.id]||0,jobs=normalizeFitout(s),cost=economy.getUpgradeCost(def,lvl);
 if(jobs[def.id]||lvl>=def.maxLevel||economy.getUpgradeRequirement(def,lvl,s)||s.cash<cost||!Number.isSafeInteger(now)||now<0)return null;
 return {...s,cash:s.cash-cost,fitout:{...jobs,[def.id]:{target:lvl+1,startAt:now,endAt:now+fitoutDuration(def.id,lvl)}}};
}
export function finishFitout(s,now=Date.now()){
 const jobs=normalizeFitout(s),upgrades={...s.upgrades};let changed=false;
 for(const [id,j] of Object.entries(jobs))if(now>=j.endAt){upgrades[id]=j.target;delete jobs[id];changed=true;}
 return changed?{...s,upgrades,fitout:jobs}:null;
}
