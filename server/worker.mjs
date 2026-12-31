import {handleWorldRequest,pruneWorld} from './world-api.mjs';
import {worldStore} from './world-store.mjs';
export function d1Store(DB){
  const statement=(sql,args)=>DB.prepare(sql).bind(...args);
  return worldStore({
    first:(sql,...args)=>statement(sql,args).first(),
    all:async(sql,...args)=>(await statement(sql,args).all()).results,
    run:(sql,...args)=>statement(sql,args).run()
  });
}
export default {
  async fetch(request,env){return handleWorldRequest(request,d1Store(env.DB),{origins:(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean),rateLimit:async req=>{
    // Fail closed when the production abuse guard is not configured. Cloudflare
    // provides the request address; do not log or persist it to the city database.
    if(!env.WORLD_LIMITER)return false;
    const ip=req.headers.get('CF-Connecting-IP')||'unknown';
    return (await env.WORLD_LIMITER.limit({key:ip,delta:req.method==='PUT'?5:1})).success;
  }});},
  async scheduled(_event,env,ctx){ctx.waitUntil(pruneWorld(d1Store(env.DB)));}
};
