import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,existsSync,statSync,createReadStream,mkdirSync} from 'node:fs';
import {dirname,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {handleWorldRequest,pruneWorld} from './world-api.mjs';
import {worldStore} from './world-store.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.PORT||8303),host=process.env.HOST||'0.0.0.0';
const file=process.env.WORLD_DB||resolve(root,'.world-local','world.sqlite');if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
const db=new DatabaseSync(file);db.exec(readFileSync(new URL('./migrations/0001_world.sql',import.meta.url),'utf8'));
const store=worldStore({first:(sql,...a)=>db.prepare(sql).get(...a),all:(sql,...a)=>db.prepare(sql).all(...a),run:(sql,...a)=>db.prepare(sql).run(...a)});
await pruneWorld(store);
setInterval(()=>pruneWorld(store).catch(console.error),3600000).unref();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://'+(req.headers.host||'localhost'));
  if(url.pathname.startsWith('/api/world/')){
    if(Number(req.headers['content-length'])>8192){res.writeHead(413,{'Content-Type':'application/json'}).end('{"error":"Snapshot too large."}');return;}
    const request=new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    const reply=await handleWorldRequest(request,store);
    res.writeHead(reply.status,Object.fromEntries(reply.headers));if(reply.body)Readable.fromWeb(reply.body).pipe(res);else res.end();return;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  const path=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  if(!/^\/(?:index\.html|interface\.css|styles\.css|game\.js|scene3d\.js|config\.js|audio\.js|world-config\.js|(?:src|assets|vendor)\/[A-Za-z0-9._/-]+)$/.test(path)||path.split('/').some(s=>s==='..'||s.startsWith('.'))){res.writeHead(404).end('Not found');return;}
  const target=resolve(root,'.'+path);
  if(!target.startsWith(root+sep)||!existsSync(target)||!statSync(target).isFile()){res.writeHead(404).end('Not found');return;}
  res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream','Content-Length':statSync(target).size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD')res.end();else createReadStream(target).pipe(res);
 }catch{if(!res.headersSent)res.writeHead(500);res.end();}
});
server.listen(port,host,()=>console.log('BrewRush world test server: http://localhost:'+port+' (LAN only; do not expose to public internet)'));
