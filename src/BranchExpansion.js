import {LOCATIONS} from './config.js';
import {highestOpenedLocation} from './BusinessPortfolio.js';

const costs=[[3000,12000],[24000,95000],[180000,720000],[1600000,6500000],[15000000,60000000]];
const gates=[[65,150],[400,950],[2400,4500],[9000,14000],[25000,40000]];
const levels=[[6,15],[12,25],[16,35],[25,55],[35,75]];
const times=[120000,300000];
export const EXPANSION_NAMES=['Original plot','Covered terrace','Service annex'];
export function expansionPlan(index,stage){
 if(!LOCATIONS[index]||![1,2].includes(stage))return null;
 return {stage,name:EXPANSION_NAMES[stage],cost:costs[index][stage-1],served:gates[index][stage-1],espresso:levels[index][stage-1],duration:times[stage-1]};
}
export function normalizeExpansion(input){
 const sites={};
 for(let i=0;i<LOCATIONS.length;i++){
  const id=LOCATIONS[i].id,raw=input?.sites?.[id];
  if(!raw)continue;
  const stage=Number.isInteger(raw.stage)?Math.max(0,Math.min(2,raw.stage)):0;
  const j=raw.job,plan=expansionPlan(i,stage+1);
  const job=plan&&j?.stage===stage+1&&Number.isSafeInteger(j.startAt)&&j.startAt>=0&&Number.isSafeInteger(j.endAt)&&j.endAt-j.startAt===plan.duration?{stage:j.stage,startAt:j.startAt,endAt:j.endAt}:null;
  if(stage||job)sites[id]={stage,job};
 }
 return {version:1,sites};
}
export function expansionStatus(state,id){
 const raw=state.expansion?.sites?.[id];
 return normalizeExpansion({sites:{[id]:raw}}).sites[id]||{stage:0,job:null};
}
export function expansionRequirement(state,index,now=Date.now()){
 const loc=LOCATIONS[index];if(!loc||index>highestOpenedLocation(state))return 'Build this café first';
 const current=expansionStatus(state,loc.id);
 if(current.job)return 'Construction underway';
 const plan=expansionPlan(index,current.stage+1);if(!plan)return 'Fully developed';
 if(Object.values(normalizeExpansion(state.expansion).sites).some(s=>s.job))return 'Another building project is underway';
 const saved=state.locationIndex===index?state:state.locationProgress?.[loc.id];
 if(!saved?.stations)return 'Manage this café before expanding';
 if((state.totalServed||0)<plan.served)return 'Serve '+plan.served.toLocaleString()+' customers';
 if((saved.stations.espresso||0)<plan.espresso)return 'Espresso Lv '+plan.espresso;
 if(!Number.isFinite(state.cash)||state.cash<plan.cost)return 'Need more cash';
 return '';
}
export function startExpansion(state,index,now=Date.now()){
 if(expansionRequirement(state,index,now))return null;
 const id=LOCATIONS[index].id,current=expansionStatus(state,id),plan=expansionPlan(index,current.stage+1);
 const expansion=normalizeExpansion(state.expansion);
 expansion.sites[id]={stage:current.stage,job:{stage:plan.stage,startAt:now,endAt:now+plan.duration}};
 return {...state,cash:state.cash-plan.cost,expansion};
}
export function finishExpansion(state,now=Date.now()){
 const expansion=normalizeExpansion(state.expansion),finished=[];
 for(const [id,s] of Object.entries(expansion.sites)){
  if(s.job&&now>=s.job.endAt){expansion.sites[id]={stage:s.job.stage,job:null};finished.push(id);}
 }
 return finished.length?{state:{...state,expansion},finished}:null;
}
