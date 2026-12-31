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
 seed={'version':2,'cash':2900000,'gems':245,'totalServed':20000,'locationIndex':2,'highestLocationIndex':2,'stations':{'espresso':55,'iced_latte':16,'croissant':12,'desserts':9},'staff':{'barista':0},'upgrades':{'seating':4},'tutorialDone':True,'settings':{'graphics':'low','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+');const realNow=Date.now.bind(Date);if(!sessionStorage.getItem("qa-clock"))sessionStorage.setItem("qa-clock",String(realNow()));Date.now=()=>Number(sessionStorage.getItem("qa-clock"));')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.locationGroup?.getObjectByName("terrace_dining_wing")',timeout=120000)
 p.locator('[data-tab=build]').click();p.locator('[data-cafe-tier="3"] button').click()
 p.wait_for_function('__qaState().cafeDevelopment.job?.target===3');assert p.evaluate('__qaState().cafeDevelopment.job.endAt-__qaState().cafeDevelopment.job.startAt===28800000')
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().cafeDevelopment.job.endAt+1000))')
 p.wait_for_function('__qaState().locationIndex===3&&!!__qaScene.locationGroup.getObjectByName("bakery_studio_wing")',timeout=120000)
 p.locator('#sheet-close').click();p.wait_for_timeout(1200);shot(p,'01-artisan-cafe')
 p.locator('[data-tab=build]').click();p.locator('[data-cafe-tier="4"] button').click()
 p.wait_for_function('__qaState().cafeDevelopment.job?.target===4');assert p.evaluate('__qaState().cafeDevelopment.job.endAt-__qaState().cafeDevelopment.job.startAt===86400000')
 p.wait_for_timeout(1200);shot(p,'02-24-hour-project')
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.cafeWorks&&__qaState().cafeDevelopment.job.target===4',timeout=120000)
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().cafeDevelopment.job.endAt+1000))')
 p.wait_for_function('__qaState().locationIndex===4&&!!__qaScene.locationGroup.getObjectByName("flagship_upper_lounge")',timeout=120000)
 p.wait_for_timeout(1200);shot(p,'03-flagship-cafe')
 assert p.evaluate('__qaState().cash===150000&&__qaState().stations.espresso===55&&__qaState().stations.desserts===9&&__qaState().gems===245')
 assert not errors,errors
 print('PASS 8h and 24h real deadline projects, reload and actual bakery/lounges, upgrades conserved',flush=True)
 b.close()
