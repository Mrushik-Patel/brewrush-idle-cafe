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
 seed={'version':2,'cash':1460000,'gems':245,'totalServed':1290,'locationIndex':1,'highestLocationIndex':1,'stations':{'espresso':55},'staff':{'barista':0},'upgrades':{'seating':4},'empire':{'facilities':{'fac_plantation':2}},'tutorialDone':True,'settings':{'graphics':'low','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+');const realNow=Date.now.bind(Date);if(!sessionStorage.getItem("qa-clock"))sessionStorage.setItem("qa-clock",String(realNow()));Date.now=()=>Number(sessionStorage.getItem("qa-clock"));')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.cityEstateMap?.size===14',timeout=120000)
 p.locator('#btn-city-overview').click();p.locator('[data-city-tab=factories]').click();p.locator('[data-city-site=fac_plantation]').get_by_role('button',name='Locate').click()
 p.locator('#city-site-dispatch').wait_for(timeout=30000);assert '0 / 180' in p.locator('#city-site-stock').inner_text()
 p.locator('#city-site-dispatch').click();p.wait_for_function('__qaState().logistics.shipment?.amount===10&&!!__qaScene.deliveryTruck',timeout=30000)
 assert p.evaluate('__qaState().logistics.stock===0')
 p.wait_for_timeout(1500);shot(p,'01-loading-truck')
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().logistics.shipment.startAt+16000))')
 p.wait_for_function('__qaScene.deliveryTruck.position.x>-38&&__qaScene.deliveryTruck.position.z<-22',timeout=30000)
 p.wait_for_timeout(1500);shot(p,'02-road-trip')
 # Reload while moving: same job ID and amount; no premature stock credit.
 job=p.evaluate('__qaState().logistics.shipment.id')
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.deliveryTruck&&__qaState().logistics.shipment',timeout=120000)
 assert p.evaluate('__qaState().logistics.shipment.id')==job and p.evaluate('__qaState().logistics.stock')==0
 p.locator('#delivery-track-button').click()
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().logistics.shipment.startAt+39000))')
 p.wait_for_function('__qaScene.deliveryTruck?.position.x<-26&&__qaScene.deliveryTruck?.position.z>-12',timeout=30000)
 p.wait_for_timeout(1500);shot(p,'03-unloading')
 p.evaluate('sessionStorage.setItem("qa-clock",String(__qaState().logistics.shipment.startAt+52000))')
 p.wait_for_function('__qaState().logistics.stock===10&&!__qaState().logistics.shipment',timeout=30000)
 assert p.evaluate('__qaState().logistics.lastReceipt.id')==job
 p.locator('#delivery-track-button').click();p.wait_for_function('document.getElementById("city-site-stock")?.textContent.includes("10 / 180")',timeout=30000)
 shot(p,'04-stock-receipt')
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene?.cityEstateMap?.size===14',timeout=120000)
 assert p.evaluate('__qaState().logistics.stock===10&&__qaState().logistics.received===10&&!__qaState().logistics.shipment&&__qaState().stations.espresso===55&&__qaState().gems===245')
 assert not errors,errors
 print('PASS real truck, persisted trip, one receipt after reload, own progress retained',flush=True)
 b.close()
