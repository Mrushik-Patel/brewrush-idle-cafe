"""Actual skinned models, photographic lighting, batched facade geometry and short mobile viewport QA."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def route_scene(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 route.fulfill(response=r,body=s.replace(a,'this.scene.updateMatrixWorld(true); this.cameraCtrl.camera.updateMatrixWorld(true); if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(this.scene,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def route_game(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);'
 assert a in s
 route.fulfill(response=r,body=s.replace(a,a+' window.__qaCustomers=customerMgr;window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true');p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000);p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1)
 ctx.route('**/src/SceneManager.js',route_scene);ctx.route('**/src/GameManager.js',route_game)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed={'version':2,'cash':51000,'gems':70,'level':15,'totalServed':200,'locationIndex':0,'stations':{'espresso':15,'iced_latte':7,'croissant':5},'staff':{'barista':2},'upgrades':{'seating':4,'decor':3},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=90000)
 p.wait_for_function('window.__qaScene?.ambientPedestrians?.every(w=>w.mesh.userData.skinned)',timeout=90000)
 p.wait_for_function('window.__qaCustomers.customers.some(c=>c.mesh.userData.skinned)',timeout=90000)
 assert p.evaluate('''()=>{const [a,b]=window.__qaScene.ambientPedestrians.map(w=>w.mesh.userData.skinned.visual.getObjectByName('pelvis'));return a!==b;}''')
 print(p.evaluate('''()=>{const w=window.__qaScene.ambientPedestrians[0].mesh;const r=w.userData.skinned;return {scale:r.visual.scale.toArray(),model:r.visual.position.toArray(),pelvis:r.visual.getObjectByName('pelvis').getWorldPosition(w.position.clone()).toArray(),chars:window.__qaCustomers.customers.length}}'''),flush=True)
 p.wait_for_function('window.__qaScene.urbanProbe!==null&&window.__qaScene.locationGroup.userData.facadeBatchReady',timeout=90000)
 p.wait_for_function('window.__qaScene?.getDiningOptions().seats.length>=8',timeout=90000)
 shot(p,'real-street-desktop')
 stats=p.evaluate('''()=>({calls:window.__qaScene.renderer.info.render.calls,triangles:window.__qaScene.renderer.info.render.triangles,instances:window.__qaScene.locationGroup.children.filter(x=>x.name==='facade_instanced').length})''');print('renderer',stats,flush=True);assert stats['instances']>0 and stats['calls']<450,stats
 p.set_viewport_size({'width':844,'height':288});p.wait_for_timeout(500);shot(p,'real-street-phone')
 print('short-phone',p.evaluate('''()=>({canvas:document.querySelector('canvas').getBoundingClientRect().toJSON(),width:innerWidth,height:innerHeight})'''),flush=True)
 for selector in ['#hud-top','#bottom-nav','#boost-fab-wrap']:
  r=p.locator(selector).bounding_box();assert r and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=845 and r['y']+r['height']<=289,(selector,r)
 p.set_viewport_size({'width':1280,'height':720});p.wait_for_timeout(500)
 p.evaluate("window.__qaScene.cameraCtrl.zoom=1.35;window.__qaScene.cameraCtrl._applyFrustum()");shot(p,'real-street-close')
 
 assert not errors,errors;print('errors',errors)
 b.close()
