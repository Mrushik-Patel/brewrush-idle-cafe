import {WORLD_API_BASE} from '../world-config.js';
import {makeCitySnapshot,validateCitySnapshot} from './WorldSnapshot.js';
const idPattern=/^[0-9a-f]{32}$/;
const tokenPattern=/^[0-9a-f]{64}$/;
export function validCityId(id){return typeof id==='string'&&idPattern.test(id);}
export function checkedPublicCity(city){
  if(!city||!validCityId(city.id)||!Number.isInteger(city.updatedAt)||city.updatedAt<0||!Number.isInteger(city.cafes)||city.cafes<1||city.cafes>5||!Number.isInteger(city.factories)||city.factories<0||city.factories>4||!Number.isInteger(city.properties)||city.properties<0||city.properties>5)throw Error('Invalid city response.');
  return {id:city.id,name:'BrewRush Café '+city.id.slice(0,8).toUpperCase(),cafes:city.cafes,factories:city.factories,properties:city.properties,updatedAt:city.updatedAt};
}
export class WorldClient {
  constructor({base=WORLD_API_BASE,storage=globalThis.localStorage,fetcher=globalThis.fetch.bind(globalThis)}={}){
    if(base&&(!/^https:\/\/[^/?#]+\/?$/.test(base)))throw Error('World API requires HTTPS.');
    this.base=base.replace(/\/$/,'')+'/api/world';this.storage=storage;this.fetcher=fetcher;
    this.key='brewrush_world_key_v1:'+this.base;
  }
  token(create=false){
    let key;try{key=this.storage.getItem(this.key);}catch{throw Error('Browser storage is unavailable.');}
    if(tokenPattern.test(key||''))return key;
    if(!create)return null;
    const bytes=crypto.getRandomValues(new Uint8Array(32));key=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    try{this.storage.setItem(this.key,key);if(this.storage.getItem(this.key)!==key)throw Error();}catch{throw Error('Cannot save your private city key. Sharing was not started.');}
    return key;
  }
  async request(path,{method='GET',body,token}={}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
    try{
      const res=await this.fetcher(this.base+path,{method,signal:controller.signal,credentials:'omit',cache:'no-store',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
      if(!res.headers.get('content-type')?.includes('application/json'))throw Error('World server is offline or not configured.');
      const data=await res.json();
      if(!res.ok)throw Error(typeof data.error==='string'?data.error.slice(0,160):'World request failed.');
      return data;
    }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('World server unavailable. Check your connection.');throw e;}
    finally{clearTimeout(timer);}
  }
  async health(){const r=await this.request('/health');if(r.ok!==true||r.version!==1)throw Error('Server unavailable.');return true;}
  async demos(){const r=await this.request('/demos');if(!Array.isArray(r.demos)||r.demos.length>8)throw Error('Demo directory unavailable.');return r.demos.filter(d=>['sunrise','terrace','sky'].includes(d.id));}
  async demo(id){if(!['sunrise','terrace','sky'].includes(id))throw Error('Unknown demo.');const r=await this.request('/demos/'+id);if(r.city?.id!==id||r.city.demo!==true||!['street_cart','cozy_cafe','rooftop_cafe'].includes(r.city.style))throw Error('Invalid demo.');return {city:r.city,snapshot:validateCitySnapshot(r.snapshot)};}
  friends(){try{return JSON.parse(this.storage.getItem(this.key+':friends')||'[]').filter(validCityId).slice(0,30);}catch{return [];}}
  toggleFriend(id){if(!validCityId(id))return;const friends=this.friends();this.storage.setItem(this.key+':friends',JSON.stringify(friends.includes(id)?friends.filter(x=>x!==id):[...friends,id].slice(-30)));}
  async list(cursor=null){
    const result=await this.request('/cities'+(cursor?'?cursor='+encodeURIComponent(cursor):''));
    if(!Array.isArray(result.cities)||result.cities.length>20)throw Error('Invalid city directory.');
    return {cities:result.cities.map(checkedPublicCity),nextCursor:typeof result.nextCursor==='string'?result.nextCursor:null};
  }
  async mine(){const token=this.token();if(!token)return null;const {city}=await this.request('/me',{token});return city?checkedPublicCity(city):null;}
  async publish(state){const snapshot=makeCitySnapshot(state),token=this.token(true);const {city}=await this.request('/me',{method:'PUT',body:snapshot,token});return checkedPublicCity(city);}
  async remove(){const token=this.token();if(!token)return;await this.request('/me',{method:'DELETE',token});this.storage.removeItem(this.key);}
  async visit(id){if(!validCityId(id))throw Error('Enter the full city code.');const result=await this.request('/cities/'+id);const city=checkedPublicCity(result.city);if(city.id!==id)throw Error('Wrong city response.');return {city,snapshot:validateCitySnapshot(result.snapshot)};}
}
