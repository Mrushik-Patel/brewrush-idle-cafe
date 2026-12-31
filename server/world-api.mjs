import {DEMO_CAFES} from '../src/DemoCafes.js';
import {validateCitySnapshot,citySummary} from '../src/WorldSnapshot.js';
const PREFIX='/api/world', MAX_BYTES=8192, RETENTION=90*86400000, MIN_UPDATE=3000;
const publicId=/^[0-9a-f]{32}$/;
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const secretDigest=async token=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
const randomId=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
const publicRow=row=>({id:row.id,name:'BrewRush City '+row.id.slice(0,8).toUpperCase(),cafes:row.cafe_count,factories:row.factory_count,properties:row.property_count,updatedAt:row.updated_at});
function error(status,message){return Object.assign(Error(message),{status});}
async function limitedJson(request){
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw error(415,'JSON required.');
  if(Number(request.headers.get('content-length'))>MAX_BYTES)throw error(413,'Snapshot too large.');
  const reader=request.body?.getReader();if(!reader)throw error(400,'Missing snapshot.');
  const chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw error(413,'Snapshot too large.');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const data=new Uint8Array(size);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.byteLength;}
  try{return JSON.parse(new TextDecoder().decode(data));}catch{throw error(400,'Invalid JSON.');}
}
export async function handleWorldRequest(request,store,{origins=[],now=Date.now(),rateLimit=null}={}){
  const url=new URL(request.url),origin=request.headers.get('origin');
  const accepted=!origin||origin===url.origin||origins.includes(origin);
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(origin&&accepted)Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'});
  const reply=(status,data)=>new Response(status===204?null:JSON.stringify(data),{status,headers});
  if(!accepted)return reply(403,{error:'Origin not permitted.'});
  if(request.method==='OPTIONS')return reply(204);
  const cutoff=now-RETENTION;
  try{
    if(rateLimit&&request.method!=='OPTIONS'&&!await rateLimit(request))throw error(429,'World service is busy. Try again shortly.');
    if(url.pathname===PREFIX+'/health'&&request.method==='GET')return reply(200,{ok:true,version:1});
    if(url.pathname===PREFIX+'/demos'&&request.method==='GET')return reply(200,{demos:DEMO_CAFES.map(({id,name,style,snapshot})=>({id,name,style,tier:snapshot.cafe.tier}))});
    if(url.pathname.startsWith(PREFIX+'/demos/')&&request.method==='GET'){
      const demo=DEMO_CAFES.find(d=>d.id===url.pathname.split('/').at(-1));if(!demo)throw error(404,'Demo café not found.');
      return reply(200,{city:{id:demo.id,name:demo.name,demo:true,style:demo.style},snapshot:validateCitySnapshot(demo.snapshot)});
    }
    if(url.pathname===PREFIX+'/cities'&&request.method==='GET'){
      const cursor=url.searchParams.get('cursor');let before=Number.MAX_SAFE_INTEGER,afterId='~';
      if(cursor){const match=/^(\d{1,16}):([0-9a-f]{32})$/.exec(cursor);if(!match||!Number.isSafeInteger(+match[1]))throw error(400,'Invalid cursor.');before=+match[1];afterId=match[2];}
      const rows=await store.list(cutoff,before,afterId),page=rows.slice(0,20),last=page.at(-1);
      return reply(200,{cities:page.map(publicRow),nextCursor:rows.length>20&&last?last.updated_at+':'+last.id:null});
    }
    if(url.pathname.startsWith(PREFIX+'/cities/')&&request.method==='GET'){
      const id=url.pathname.slice((PREFIX+'/cities/').length);if(!publicId.test(id))throw error(404,'City not found.');
      const row=await store.visit(id,cutoff);if(!row)throw error(404,'City is not shared or no longer available.');
      return reply(200,{city:publicRow(row),snapshot:validateCitySnapshot(JSON.parse(row.snapshot))});
    }
    if(url.pathname===PREFIX+'/me'){
      const match=/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization')||'');if(!match)throw error(401,'City ownership key required.');
      const hash=await secretDigest(match[1]);
      if(request.method==='GET'){const row=await store.own(hash,cutoff);return reply(200,{city:row?publicRow(row):null});}
      if(request.method==='DELETE'){await store.remove(hash);return reply(200,{removed:true});}
      if(request.method==='PUT'){
        const raw=await limitedJson(request);let snapshot;
        try{snapshot=validateCitySnapshot(raw);}catch{throw error(400,'Invalid city snapshot.');}
        const row=await store.publish({id:randomId(),hash,snapshot,summary:citySummary(snapshot),now,minUpdate:now-MIN_UPDATE,cutoff});
        if(!row)throw error(429,'Wait a few seconds before updating your city.');
        return reply(200,{city:publicRow(row)});
      }
    }
    return reply(404,{error:'Unknown world endpoint.'});
  }catch(e){return reply(e.status||500,{error:e.status?e.message:'World service unavailable. Try again later.'});}
}
export const pruneWorld=(store,now=Date.now())=>store.prune(now-RETENTION);
