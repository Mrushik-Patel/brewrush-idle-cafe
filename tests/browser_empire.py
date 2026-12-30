"""Actual property/factory transactions and physical districts, with disposable saves."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'; out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
def route_scene(route):
 r=route.fetch();s=r.text()
 a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 assert a in s
 replacement='const active=this.districtScene||this.scene;active.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(active,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'
 route.fulfill(response=r,body=s.replace(a,replacement))
def route_game(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);';route.fulfill(response=r,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def setup(b,seed):
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=.75);c.route('**/src/SceneManager.js',route_scene);c.route('**/src/GameManager.js',route_game)
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 seed.update({'version':2,'gems':155,'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)})
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=90000);p.wait_for_selector('#canvas-wrap canvas',timeout=60000)
 return c,p,errors
def tab(p,name):
 p.locator('[data-etab='+name+']').click()
def shot(p,name):
 p.wait_for_timeout(700)
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
 p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000)
 p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 c,p,errors=setup(b,{'cash':6000000,'totalServed':0,'locationIndex':0,'stations':{'espresso':1}})
 p.locator('[data-tab=stations]').click()
 assert p.locator('.row-card').filter(has_text='Iced Latte').locator('button').is_disabled()
 assert 'Serve 10 customers' in p.locator('.row-card').filter(has_text='Iced Latte').inner_text()
 p.locator('#sheet-close').click();p.locator('[data-tab=cities]').click()
 assert p.locator('.row-card').filter(has_text='Cozy Cafe').locator('button').is_disabled()
 p.locator('#sheet-close').click();p.locator('[data-tab=staff]').click()
 assert p.locator('.row-card').filter(has_text='Manager').locator('button').is_disabled()
 p.locator('#sheet-close').click();p.locator('#btn-empire').click();tab(p,'properties')
 assert p.locator('.row-card').filter(has_text='Street Corner Lot').locator('button').is_disabled()
 tab(p,'investors');assert p.locator('.row-card').filter(has_text='Roaster Ventures').locator('button').is_disabled()
 tab(p,'factories');assert p.locator('.row-card').filter(has_text='Coffee Plantation').locator('button').filter(has_text='Locked').is_disabled()
 print('PASS 6M cash cannot bypass early gates',flush=True);assert not errors,errors;c.close()
 c,p,errors=setup(b,{'cash':10000000,'totalServed':6500,'level':30,'locationIndex':4,'stations':{'espresso':32},'staff':{'barista':0},'upgrades':{'seating':4},'empire':{'ownedProperties':['prop_street','prop_mall','prop_airport'],'facilities':{'fac_plantation':9,'fac_processing':2,'fac_roastery':1}}})
 p.locator('#btn-empire').click();tab(p,'properties')
 p.locator('.row-card').filter(has_text='Downtown Building').locator('button').click()
 p.wait_for_function('__qaScene.districtKind==="city"&&__qaState().empire.ownedProperties.includes("prop_downtown")')
 assert p.evaluate('window.__qaState().empire.ownedProperties.includes("prop_downtown")')
 assert p.evaluate('window.__qaScene.cityEstateMap.get("prop_downtown").userData.siteStatus.owned')
 shot(p,'01-property-district');p.locator('#btn-return-cafe').click()
 assert p.evaluate('window.__qaScene.districtScene===null')
 p.locator('#btn-empire').click();tab(p,'factories')
 p.locator('.row-card').filter(has_text='Packaging Plant').locator('button').filter(has_text='Build').click()
 p.wait_for_function('__qaScene.districtKind==="city"&&__qaState().empire.facilities.fac_packaging===1')
 assert p.evaluate('window.__qaState().empire.facilities.fac_packaging')==1
 assert p.evaluate('window.__qaScene.cityEstateMap.get("fac_packaging").userData.siteStatus.level===1')
 shot(p,'02-production-district');p.locator('#btn-return-cafe').click()
 p.reload(wait_until='domcontentloaded',timeout=90000)
 assert p.evaluate('window.__qaState().empire.facilities.fac_plantation')==9
 assert p.evaluate('window.__qaState().empire.facilities.fac_packaging')==1
 assert p.evaluate('window.__qaState().empire.ownedProperties.length')==4
 assert not errors,errors
 print('PASS connected municipal empire, existing possessions, actual purchase, return and reload',flush=True)
 b.close()
