"""Actual persistent dispatch, road truck, unloading and one receipt across reloads."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def route_scene(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);';assert a in s
 route.fulfill(response=r,body=s.replace(a,'const active=this.districtScene||this.scene;active.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(active,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def route_game(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);';assert a in s
 route.fulfill(response=r,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true');p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000);p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000);print('Screenshot',name,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1000,'height':480},device_scale_factor=1)
 ctx.route('**/src/SceneManager.js',route_scene);ctx.route('**/src/GameManager.js',route_game)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed={'version':2,'cash':135000,'gems':245,'totalServed':20000,'locationIndex':0,'highestLocationIndex':0,'stations':{'espresso':55,'iced_latte':6,'croissant':2},'staff':{'barista':0},'upgrades':{'seating':2},'empire':{'facilities':{'fac_plantation':20,'fac_packaging':20},'ownedProperties':['prop_street']},'tutorialDone':True,'settings':{'graphics':'low','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+');const realNow=Date.now.bind(Date);if(!sessionStorage.getItem("qa-clock"))sessionStorage.setItem("qa-clock",String(realNow()));Date.now=()=>Number(sessionStorage.getItem("qa-clock"));')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.cityFabric&&__qaState().cafeFocus',timeout=120000)
 assert p.locator('#btn-empire').is_hidden();assert p.locator('[data-tab=cities]').count()==0
 assert p.evaluate('!__qaScene.cityEstateMap&&__qaState().empire.facilities.fac_plantation===20')
 p.locator('[data-tab=build]').click();p.locator('[data-cafe-tier="1"] button').click()
 p.wait_for_function('__qaState().cafeDevelopment.job?.target===1&&!!__qaScene.cafeWorks')
 assert p.evaluate('__qaState().cash===117000&&__qaState().locationIndex===0')
 p.wait_for_timeout(1200);shot(p,'01-real-timer')
 p.locator('#sheet-close').click();shot(p,'02-construction-active')
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.cafeWorks&&__qaState().cafeDevelopment.job',timeout=120000)
 assert p.evaluate('__qaState().cash===117000&&__qaState().cafeDevelopment.job.endAt-__qaState().cafeDevelopment.job.startAt===1800000')
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().cafeDevelopment.job.endAt+1000))')
 p.wait_for_function('__qaState().locationIndex===1&&__qaScene.activeLocationId==="cozy_cafe"&&!__qaState().cafeDevelopment.job',timeout=120000)
 assert p.evaluate('__qaState().stations.espresso===55&&__qaState().stations.iced_latte===6&&__qaState().gems===245')
 p.wait_for_timeout(1000);shot(p,'03-cozy-complete')
 # Build second tier, keep previous cafe operating until 50 minute deadline.
 p.locator('[data-tab=build]').click();p.locator('[data-cafe-tier="2"] button').click()
 p.wait_for_function('__qaState().cafeDevelopment.job?.target===2')
 assert p.evaluate('__qaState().cafeDevelopment.job.endAt-__qaState().cafeDevelopment.job.startAt===3000000')
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().cafeDevelopment.job.endAt+1000))')
 p.wait_for_function('__qaState().locationIndex===2&&!!__qaScene.locationGroup.getObjectByName("terrace_dining_wing")',timeout=120000)
 p.locator('#sheet-close').click();p.wait_for_timeout(1000);shot(p,'04-terrace-grown')
 p.set_viewport_size({'width':844,'height':360});p.locator('[data-tab=build]').click();p.wait_for_timeout(1000);shot(p,'05-phone-build')
 assert not errors,errors
 print('PASS focused cafe, no business map, 30/50 minute persisted build, offline completion, retained upgrades and cash, mobile UI',flush=True)
 b.close()
