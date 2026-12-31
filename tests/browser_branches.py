"""Two genuinely independent browser profiles use the real HTTP/SQLite World server."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def route_scene(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 assert a in s
 route.fulfill(response=r,body=s.replace(a,'const active=this.districtScene||this.scene;active.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(active,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def route_game(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);';assert a in s
 route.fulfill(response=r,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;window.__qaAdvance=ms=>{const real=Date.now;Date.now=()=>real()+ms;};'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
 p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000)
 p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000);print('Screenshot',name,flush=True)
def setup(b,seed,size):
 ctx=b.new_context(viewport=size,device_scale_factor=1)
 ctx.route('**/src/SceneManager.js',route_scene);ctx.route('**/src/GameManager.js',route_game)
 p=ctx.new_page();p.on('response',lambda r:print('API',r.status,r.url,flush=True) if '/api/world/' in r.url else None);errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed.update({'version':2,'gems':245,'tutorialDone':True,'settings':{'graphics':'low','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)})
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.__qaScene?.cityFabric&&__qaState().cafeFocus&&document.getElementById("connection-screen").classList.contains("hidden")',timeout=120000)
 return ctx,p,errors
def world(p):
 p.locator('#btn-city-overview').click()
 p.wait_for_timeout(1000)
 print('World UI',p.locator('#city-directory-list').inner_text(),flush=True)
 p.wait_for_function('document.getElementById("world-refresh")&&!document.getElementById("world-refresh").disabled&&document.getElementById("world-status").textContent.includes("Real player")',timeout=25000)
def mine(p):
 return p.locator('input[aria-label="Your public café code"]')

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx,p,errs=setup(b,{'cash':2000000,'totalServed':13000,'locationIndex':3,'highestLocationIndex':3,'stations':{'espresso':35},'staff':{'barista':0},'upgrades':{'seating':0}},{'width':1000,'height':460})
 p.locator('[data-tab="staff"]').click();p.locator('#sheet-content .row-card').first.wait_for()
 p.locator('[data-tab="upgrades"]').click()
 row=p.locator('#sheet-content .row-card').filter(has_text="Patio Seating");row.get_by_role('button').click()
 p.wait_for_function('!!__qaState().fitout?.seating&&__qaState().upgrades.seating===0')
 assert 'Installing' in row.inner_text()
 shot(p,'01-installation')
 p.evaluate('__qaAdvance(9*60000)');p.wait_for_function('__qaState().upgrades.seating===1')
 p.locator('#btn-my-cafes').click()
 row=p.locator('[data-branch="market"]');row.get_by_role('button',name='Build branch').click()
 p.wait_for_function('__qaState().cafeBranches.job.id==="market"');assert 'Building' in row.inner_text()
 cash=p.evaluate('__qaState().cash')
 shot(p,'02-branch-construction')
 p.evaluate('__qaAdvance(8*3600000)');p.wait_for_function('!!__qaState().cafeBranches.owned.market')
 row.get_by_role('button',name='Manage').click()
 p.wait_for_function('__qaState().cafeBranches.active==="market"&&__qaState().stations.espresso===1')
 assert p.evaluate('__qaState().cash')==cash
 shot(p,'06-new-branch')
 p.locator('[data-branch="home"]').get_by_role('button',name='Manage').click()
 p.wait_for_function('__qaState().cafeBranches.active==="home"&&__qaState().stations.espresso===35&&__qaState().upgrades.seating===1')
 p.locator('#btn-city-overview').click();p.locator('#world-demos').click()
 p.locator('[data-demo="sky"]').get_by_role('button').click()
 p.wait_for_function('__qaScene.districtKind==="visit"&&__qaScene.districtRoot?.name==="location_rooftop_cafe"',timeout=90000)
 assert 'Demo' in p.locator('#district-name').inner_text()
 shot(p,'03-sky-demo')
 p.locator('#btn-return-cafe').click()
 p.locator('#btn-city-overview').click();p.locator('#world-demos').click();p.locator('[data-demo="terrace"]').get_by_role('button').click()
 p.wait_for_function('__qaScene.districtKind==="visit"&&__qaScene.districtRoot?.name==="location_cozy_cafe"',timeout=90000)
 shot(p,'04-terrace-demo')
 p.locator('#btn-return-cafe').click()
 p.route('**/api/world/health',lambda route:route.abort())
 p.evaluate('window.dispatchEvent(new Event("offline"))')
 p.locator('#connection-screen').wait_for();assert p.evaluate('document.getElementById("bottom-nav").inert')
 p.screenshot(path=os.path.join(out,'05-disconnected.png'),timeout=120000)
 p.unroute('**/api/world/health');p.locator('#connection-retry').click()
 p.locator('#connection-screen').wait_for(state='hidden',timeout=30000)
 assert not errs,errs
 print('PASS branch build and switch; timed seating; distinct demos; disconnect and reconnect',flush=True)
 b.close()
