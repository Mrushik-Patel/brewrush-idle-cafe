import {LOCATIONS,STATIONS,STAFF_DEFS,UPGRADE_DEFS} from './config.js';

// A durable distinction between the café currently being managed and the
// furthest location actually purchased. Old saves used just locationIndex.
export function highestOpenedLocation(state){
  const clamp=v=>Number.isInteger(v)?Math.max(0,Math.min(LOCATIONS.length-1,v)):0;
  return Math.max(clamp(state.locationIndex),clamp(state.highestLocationIndex));
}
export function getSavedCafePassiveRate(state,index){
  const caps=[8,29,95,280,700],id=LOCATIONS[index]?.id;
  const old=state.locationProgress?.[id]?.passiveRate;
  return Number.isFinite(old)&&old>0?Math.min(caps[index]||0,old):0;
}
export const ownsCafe=(state,index)=>Number.isInteger(index)&&index>=0&&index<=highestOpenedLocation(state);
export function canManageCafe(state,index){
  if(!ownsCafe(state,index))return false;
  if(index===state.locationIndex)return true;
  const saved=state.locationProgress?.[LOCATIONS[index].id];
  return !!(saved?.stations&&saved?.staff);
}
const stationDefaults=()=>Object.fromEntries(STATIONS.map(s=>[s.id,s.id==='espresso'?1:0]));
const staffDefaults=()=>Object.fromEntries(STAFF_DEFS.map(s=>[s.id,0]));
const upgradeDefaults=()=>Object.fromEntries(UPGRADE_DEFS.map(s=>[s.id,0]));
export function snapshotCafe(state,economy){
  const id=LOCATIONS[state.locationIndex]?.id;if(!id)return null;
  return {...state.locationProgress?.[id],passiveRate:Math.floor(economy.getActiveAutomatedRate(state,false)*.25),stations:{...state.stations},staff:{...state.staff},upgrades:{...state.upgrades}};
}

// All ownership and purchases are validated before changing the state.
// Actual customer/order runtime is managed by the caller on successful switch.
export function switchCafe(state,economy,index,{build=false}={}){
  if(!Number.isInteger(index)||index<0||index>=LOCATIONS.length||index===state.locationIndex)return false;
  const highest=highestOpenedLocation(state),target=LOCATIONS[index];
  if(build){
    if(index!==highest+1||state.locationIndex!==highest||economy.getCityRequirement(state,index)||state.cash<target.unlockCost)return false;
  }else if(!canManageCafe(state,index))return false;
  const priorId=LOCATIONS[state.locationIndex].id;
  const previous=snapshotCafe(state,economy);
  const saved=state.locationProgress?.[target.id];
  const previousUpgrades={...upgradeDefaults(),...state.upgrades};
  state.locationProgress={...state.locationProgress,[priorId]:previous};
  state.highestLocationIndex=build?index:highest;
  state.locationIndex=index;
  if(build){
    state.cash=Math.max(50,state.cash-target.unlockCost);
    state.stations=stationDefaults();state.staff=staffDefaults();
    // Former behaviour carried purchased upgrades forward on opening a new
    // venue. Preserve that initial entitlement, but save each site thereafter.
    state.upgrades=previousUpgrades;
  }else{
    state.stations={...stationDefaults(),...saved.stations};
    state.staff={...staffDefaults(),...saved.staff};
    state.upgrades={...upgradeDefaults(),...(saved.upgrades||previousUpgrades)};
  }
  return true;
}
