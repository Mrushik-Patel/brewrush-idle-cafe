// Planning approximation: one fully served queue arrival per event. This is
// optimistic, not an Android playtest or promise of actual retention.
import {createDefaultState} from '../src/SaveManager.js';
import {activateCafeFocus,CAFE_TIERS,cafeBuildRequirement,startCafeBuild,finishCafeBuild} from '../src/CafeDevelopment.js';
import {EconomyManager} from '../src/EconomyManager.js';
import {STATIONS,STAFF_DEFS,UPGRADE_DEFS} from '../src/config.js';
const economy=new EconomyManager(),start=1800000000000;
let s=activateCafeFocus(createDefaultState()),now=start,orders=0,paid=0,builds=[];
const marks=[25*60,60*60,2*3600,24*3600,7*86400],results=[];
function purchase(){
 const target=s.locationIndex+1;
 if(target<CAFE_TIERS.length&&!cafeBuildRequirement(s,target)){s=startCafeBuild(s,target,now);builds.push({startMinutes:Math.floor((now-start)/60000),target:CAFE_TIERS[target].name});return;}
 const staff=STAFF_DEFS[0],n=s.staff.barista;
 if(n<Math.min(3,s.locationIndex+1)&&!economy.getStaffRequirement(staff,n,s)){const cost=economy.getStaffCost(staff,n);if(s.cash>=cost+30){s.cash-=cost;s.staff.barista++;return;}}
 for(const st of STATIONS){
   if(!s.stations[st.id]&&!economy.getStationUnlockRequirement(st,s)&&s.cash>=st.unlockCost*1.5){s.cash-=st.unlockCost;s.stations[st.id]=1;return;}
 }
 const targetLevel=Math.max(CAFE_TIERS[target]?.espresso||40,8+s.locationIndex*4);
 for(const st of STATIONS){
   const lvl=s.stations[st.id]||0,cap=st.id==='espresso'?targetLevel:Math.min(8+s.locationIndex*3,targetLevel);
   if(!lvl||lvl>=cap||lvl>=economy.getStationLimit(s))continue;
   const cost=economy.getSingleUpgradeCost(st,lvl);
   if(s.cash>=cost*2+50){s.cash-=cost;s.stations[st.id]++;return;}
 }
 for(const up of UPGRADE_DEFS.slice(0,2)){const n=s.upgrades[up.id]||0,cost=economy.getUpgradeCost(up,n);if(n<2+s.locationIndex&&!economy.getUpgradeRequirement(up,n,s)&&s.cash>=cost*2+50){s.cash-=cost;s.upgrades[up.id]++;return;}}
}
while(marks.length){
 now+=Math.round(economy.getCustomerArrivalInterval(s)*1000);
 const ready=finishCafeBuild(s,now);if(ready){s=ready;builds.at(-1).finishMinutes=Math.floor((now-start)/60000);}
 const unlocked=STATIONS.filter(st=>s.stations[st.id]>0);
 const st=unlocked[orders++%unlocked.length],p=economy.getStationPrice(st,s)*(1+economy.getTipChance(s)*.5);
 paid+=p;s.cash+=p;s.totalEarned+=p;s.totalServed++;purchase();
 while(marks.length&&(now-start)/1000>=marks[0]){const sec=marks.shift();results.push({minutes:Math.round(sec/60),cafe:CAFE_TIERS[s.locationIndex].name,orders:s.totalServed,grossSales:Math.round(paid),cash:Math.round(s.cash),building:s.cafeDevelopment.job?CAFE_TIERS[s.cafeDevelopment.job.target].name:null});}
}
console.log(JSON.stringify({assumptions:'continuous perfectly served arrivals; selected reinvestment; no ads, missions or daily bonuses',results,builds},null,2));
