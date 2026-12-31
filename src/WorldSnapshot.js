// Only the visual portfolio is shared. Never send a save, money, gems, XP,
// purchase data, settings, analytics, device identifier or personal name.
import {LOCATIONS,STATIONS,STAFF_DEFS,UPGRADE_DEFS} from './config.js';
import {PROPERTIES,FACTORIES} from './empireConfig.js';
import {highestOpenedLocation} from './BusinessPortfolio.js';
import {expansionStatus} from './BranchExpansion.js';
import {cafeTier} from './CafeDevelopment.js';
export const WORLD_SCHEMA=1;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const limited=(defs,source,max=160)=>{
  const out={};for(const d of defs){
    const n=source?.[d.id];out[d.id]=Number.isFinite(n)?Math.max(0,Math.min(d.maxLevel??max,Math.floor(n))):0;
  }return out;
};
export function makeCitySnapshot(state){
  if(state.cafeFocus){const stations=limited(STATIONS,state.stations);stations.espresso=Math.max(1,stations.espresso);return validateCitySnapshot({version:2,cafe:{tier:cafeTier(state),stations,staff:limited(STAFF_DEFS,state.staff),upgrades:limited(UPGRADE_DEFS,state.upgrades)}});}
  const highest=highestOpenedLocation(state);
  return validateCitySnapshot({
    version:WORLD_SCHEMA, cafes:LOCATIONS.slice(0,highest+1).map((loc,i)=>{
      const saved=i===state.locationIndex?state:state.locationProgress?.[loc.id]||{};
      const stations=limited(STATIONS,saved.stations);stations.espresso=Math.max(1,stations.espresso);
      const expansion=expansionStatus(state,loc.id).stage;
      return {id:loc.id,stations,staff:limited(STAFF_DEFS,saved.staff),upgrades:limited(UPGRADE_DEFS,saved.upgrades),...(expansion?{expansion}:{})};
    }),
    factories:limited(FACTORIES,state.empire?.facilities,20),
    properties:PROPERTIES.filter(p=>state.empire?.ownedProperties?.includes(p.id)).map(p=>p.id)
  });
}
function strictLevels(value,defs,max){
  if(!plain(value)||Object.keys(value).length!==defs.length)throw Error('Invalid levels');
  const result={};for(const d of defs){const n=value[d.id];if(!int(n,0,d.maxLevel??max))throw Error('Invalid level');result[d.id]=n;}return result;
}
export function validateCitySnapshot(input){
  if(plain(input)&&input.version===2){
    if(Object.keys(input).sort().join(',')!=='cafe,version'||!plain(input.cafe)||Object.keys(input.cafe).sort().join(',')!=='staff,stations,tier,upgrades'||!int(input.cafe.tier,0,4))throw Error('Invalid cafe snapshot');
    const c=input.cafe,stations=strictLevels(c.stations,STATIONS,160);if(stations.espresso<1)throw Error('Missing espresso');return {version:2,cafe:{tier:c.tier,stations,staff:strictLevels(c.staff,STAFF_DEFS,0),upgrades:strictLevels(c.upgrades,UPGRADE_DEFS,0)}};
  }
  if(!plain(input)||input.version!==WORLD_SCHEMA||Object.keys(input).sort().join(',')!=='cafes,factories,properties,version')throw Error('Unsupported city snapshot');
  if(!Array.isArray(input.cafes)||!int(input.cafes.length,1,LOCATIONS.length))throw Error('Invalid cafés');
  const cafes=input.cafes.map((c,i)=>{
    if(!plain(c)||!['id,staff,stations,upgrades','expansion,id,staff,stations,upgrades'].includes(Object.keys(c).sort().join(','))||c.id!==LOCATIONS[i].id||('expansion' in c&&!int(c.expansion,1,2)))throw Error('Invalid café');
    const stations=strictLevels(c.stations,STATIONS,160);if(stations.espresso<1)throw Error('Missing espresso');
    return {id:c.id,stations,staff:strictLevels(c.staff,STAFF_DEFS,0),upgrades:strictLevels(c.upgrades,UPGRADE_DEFS,0),...(c.expansion?{expansion:c.expansion}:{})};
  });
  const factories=strictLevels(input.factories,FACTORIES,20);
  if(!Array.isArray(input.properties)||input.properties.length>PROPERTIES.length||new Set(input.properties).size!==input.properties.length||input.properties.some(p=>!PROPERTIES.some(d=>d.id===p)))throw Error('Invalid properties');
  return {version:WORLD_SCHEMA,cafes,factories,properties:PROPERTIES.filter(p=>input.properties.includes(p.id)).map(p=>p.id)};
}
export function cityPreviewState(input){
  const snapshot=validateCitySnapshot(input);
  if(snapshot.version===2){const c=snapshot.cafe;return {locationIndex:c.tier,highestLocationIndex:c.tier,stations:c.stations,staff:c.staff,upgrades:c.upgrades,cafeFocus:true};}
  const active=snapshot.cafes.at(-1);
  return {locationIndex:snapshot.cafes.length-1,highestLocationIndex:snapshot.cafes.length-1,
    stations:active.stations,staff:active.staff,upgrades:active.upgrades,
    locationProgress:Object.fromEntries(snapshot.cafes.map(c=>[c.id,{stations:c.stations,staff:c.staff,upgrades:c.upgrades}])),
    empire:{facilities:snapshot.factories,ownedProperties:snapshot.properties},expansion:{version:1,sites:Object.fromEntries(snapshot.cafes.filter(c=>c.expansion).map(c=>[c.id,{stage:c.expansion,job:null}]))}};
}
export function citySummary(snapshot){
  if(snapshot.version===2)return {cafes:1,factories:0,properties:0};
  return {cafes:snapshot.cafes.length,factories:Object.values(snapshot.factories).filter(n=>n>0).length,properties:snapshot.properties.length};
}
