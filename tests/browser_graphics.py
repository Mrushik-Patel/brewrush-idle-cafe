"""Actual high quality beach planar reflection and construction stages."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def route_scene(route):
 res=route.fetch();s=res.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 assert a in s
 route.fulfill(response=res,body=s.replace(a,'const active=this.districtScene||this.scene;active.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(active,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def route_game(route):
 res=route.fetch();s=res.text();a='const customerMgr = new CustomerManager(sceneMgr);'
 route.fulfill(response=res,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true');p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000);p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
def open_game(b,seed):
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=.60)
 c.route('**/src/SceneManager.js',route_scene);c.route('**/src/GameManager.js',route_game)
 p=c.new_page();errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'GL_INVALID' in m.text) else None)
 seed.update({'version':2,'cash':10000,'gems':15,'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)})
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=90000);p.wait_for_selector('#canvas-wrap canvas',timeout=60000);p.wait_for_timeout(700)
 return c,p,errors
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 c,p,errors=open_game(b,{'locationIndex':0,'stations':{'espresso':1},'totalServed':0})
 assert p.evaluate('window.__qaScene.stationMeshes.get("iced_latte").userData.base.visible')==False
 p.locator('[data-tab=stations]').click();p.locator('.row-card').filter(has_text='Espresso Lv 1').locator('button').click()
 assert p.evaluate('window.__qaState().stations.espresso')==2
 p.locator('#sheet-close').click();p.wait_for_timeout(800)
 assert p.evaluate('window.__qaScene.kioskMilestones.find(x=>x.userData.upgradeThreshold===2).visible')
 shot(p,'01-first-construction');assert not errors,errors;c.close()
 c,p,errors=open_game(b,{'locationIndex':4,'stations':{'espresso':40,'iced_latte':12,'croissant':9},'totalServed':20000,'upgrades':{'seating':4,'decor':3}})
 p.locator('#btn-settings').click();p.locator('[data-gfx=high]').click();p.locator('#btn-settings-close').click()
 assert p.evaluate('(()=>{let ok=false;window.__qaScene.locationGroup.traverse(o=>{if(o.userData.planarWater)ok=o.visible&&o.isReflector;});return ok})()')
 shot(p,'02-high-reflective-water')
 p.locator('#btn-settings').click();p.locator('[data-gfx=medium]').click();p.locator('#btn-settings-close').click()
 assert p.evaluate('(()=>{let off=false;window.__qaScene.locationGroup.traverse(o=>{if(o.userData.planarWater)off=!o.visible;});return off})()')
 assert not errors,errors
 print('PASS empty locked stations, physical construction, high-only real planar reflection and medium fallback',flush=True)
 b.close()
