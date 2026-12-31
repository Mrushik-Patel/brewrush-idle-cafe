import {highestOpenedLocation} from './BusinessPortfolio.js';
import {normalizeLogistics} from './Logistics.js';

// Fictional local wholesale buyers, never presented as real players.
// A limited daily board prevents stock-to-cash farming or runaway rewards.
export const CONTRACTS=[
 {id:'morning',name:'Morning bakery',detail:'Supply the neighborhood bakery',crates:8,cash:1800},
 {id:'market',name:'Market roaster',detail:'Supply a specialty market stall',crates:16,cash:4200},
 {id:'hotel',name:'Hotel coffee service',detail:'Supply a larger hospitality order',crates:28,cash:7800},
];
const DAY=86400000;
const dayOf=now=>Math.max(0,Math.floor(now/DAY));
export function normalizeContracts(input){
 const day=Number.isSafeInteger(input?.day)&&input.day>=0?input.day:0;
 const claimed=CONTRACTS.filter(c=>Array.isArray(input?.claimed)&&input.claimed.includes(c.id)).map(c=>c.id);
 return {version:1,day,claimed,completed:Number.isSafeInteger(input?.completed)&&input.completed>=0?input.completed:0};
}
export function contractBoard(state,now=Date.now()){
 const current=normalizeContracts(state.contracts),day=dayOf(now);
 return day>current.day?{...current,day,claimed:[]}:current;
}
export function contractRequirement(state,id,now=Date.now()){
 const def=CONTRACTS.find(c=>c.id===id);if(!def)return 'Unknown contract';
 if(highestOpenedLocation(state)<1)return 'Open Cozy Cafe first';
 if(!(state.empire?.facilities?.fac_plantation>0))return 'Build Coffee Plantation first';
 const board=contractBoard(state,now);
 if(dayOf(now)<board.day)return 'Device date is earlier than the last contract day';
 if(board.claimed.includes(id))return 'Completed today';
 const stock=normalizeLogistics(state.logistics).stock;
 if(stock<def.crates)return 'Need '+(def.crates-stock)+' more crates';
 return '';
}
export function fulfillContract(state,id,now=Date.now()){
 if(contractRequirement(state,id,now))return null;
 const def=CONTRACTS.find(c=>c.id===id),logistics=normalizeLogistics(state.logistics),board=contractBoard(state,now);
 if(!Number.isFinite(state.cash)||state.cash<0||!Number.isFinite(state.cash+def.cash))return null;
 const earned=Number.isFinite(state.totalEarned)&&state.totalEarned>=0?state.totalEarned:0;
 return {...state,cash:state.cash+def.cash,totalEarned:Math.min(Number.MAX_SAFE_INTEGER,earned+def.cash),logistics:{...logistics,stock:logistics.stock-def.crates},contracts:{...board,claimed:[...board.claimed,id],completed:Math.min(Number.MAX_SAFE_INTEGER,board.completed+1)}};
}
export const nextContractReset=now=>(dayOf(now)+1)*DAY;
