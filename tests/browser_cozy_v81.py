"""Actual Cozy V8.1 management, close and exterior render regression."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def scene_route(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 route.fulfill(response=r,body=s.replace(a,'this.scene.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(this.districtScene||this.scene,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def game_route(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);'
 route.fulfill(response=r,body=s.replace(a,a+' window.__qaCustomers=customerMgr;window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
 p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000)
 p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
 print(name,p.evaluate('''()=>({calls:__qaScene.renderer.info.render.calls,triangles:__qaScene.renderer.info.render.triangles,zoom:__qaScene.cameraCtrl.zoom,night:__qaScene.lightingBlend})'''),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,has_touch=True)
 ctx.route('**/src/SceneManager.js',scene_route);ctx.route('**/src/GameManager.js',game_route)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed={'version':2,'cash':51000,'gems':70,'level':20,'totalServed':350,'locationIndex':1,'stations':{'espresso':15,'iced_latte':7,'croissant':5,'matcha':3},'staff':{'barista':2,'waiter':1},'upgrades':{'seating':4,'decor':3},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False,'lighting':'day'},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.__qaScene?.activeLocationId==="cozy_cafe"&&window.__qaScene?.locationGroup?.getObjectByName("cozy_architecture")',timeout=120000)
 p.wait_for_function('''()=>{let mounts=[];__qaScene.locationGroup.traverse(o=>{if(o.name==='cozy_indoor_dining')mounts.push(o)});return mounts.length===2&&mounts.every(m=>m.userData.modelReady&&m.userData.seatAnchors.length===2)&&__qaScene.locationGroup.getObjectByName('scanned_cake').userData.modelReady&&__qaScene.locationGroup.getObjectByName('real_steel_storage').userData.modelReady&&__qaScene.urbanProbe}''',timeout=120000)
 p.wait_for_function('__qaScene.ambientPedestrians.every(w=>w.mesh.userData.skinned)',timeout=120000)
 print('indoor seats',p.evaluate('''()=>{let seats=[];__qaScene.locationGroup.traverse(o=>{if(o.name==='cozy_indoor_dining')seats.push(o.userData.seatAnchors)});return seats}'''),flush=True)
 assert p.evaluate('__qaScene.getDiningOptions().seats.length>=12')
 assert p.evaluate('''()=>{let ok=true;__qaScene.locationGroup.traverse(o=>{if(o.name==='cozy_indoor_dining')ok=ok&&o.userData.seatAnchors.every(a=>a.y>=.36&&a.y<=.535)});return ok}''')
 shot(p,'cozy-day')
 p.evaluate('''()=>{const c=__qaScene.cameraCtrl;c.focusOn({x:-2.4,z:-2.1},1.80);}''');p.wait_for_timeout(1200);shot(p,'cozy-close')
 p.locator('#btn-city-overview').click();p.wait_for_function('__qaScene.locationGroup.userData.cozyExterior.visible');p.wait_for_timeout(900);shot(p,'cozy-exterior')
 p.locator('#btn-cam-reset').click();p.wait_for_function('!__qaScene.locationGroup.userData.cozyExterior.visible')
 p.locator('#btn-settings').click();p.locator('[data-lighting=night]').click();p.locator('#btn-settings-close').click();p.wait_for_function('__qaScene.lightingBlend>.98');p.wait_for_timeout(600);shot(p,'cozy-night')
 p.locator('#btn-settings').click();p.locator('[data-lighting=day]').click();p.locator('[data-gfx=ultra]').click();p.locator('#btn-settings-close').click();p.wait_for_function('__qaScene.quality==="ultra"&&__qaScene.lightingBlend<.02')
 p.set_viewport_size({'width':844,'height':288});p.wait_for_timeout(800)
 p.locator('#btn-settings').click();p.locator('[data-gfx=medium]').click();p.locator('#btn-settings-close').click();p.wait_for_timeout(400);shot(p,'cozy-short-phone')
 for selector in ['#hud-top','#bottom-nav','#boost-fab-wrap']:
  r=p.locator(selector).bounding_box();assert r and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=845 and r['y']+r['height']<=289
 assert p.evaluate('__qaState().settings.graphics==="medium"&&__qaState().settings.lighting==="day"')
 assert p.evaluate('__qaState().stations.espresso===15&&__qaState().upgrades.seating===4')
 assert not errors,errors
 print('PASS cozy assets, four indoor seats, exterior cutaway, day/night settings and Ultra',flush=True)
 b.close()
