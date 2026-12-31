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
 route.fulfill(response=r,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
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
 p.wait_for_function('window.__qaScene?.cityEstateMap?.size===14',timeout=120000)
 return ctx,p,errors
def world(p):
 p.locator('#btn-city-overview').click();p.locator('[data-city-tab=world]').click()
 p.wait_for_timeout(1000)
 print('World UI',p.locator('#city-directory-list').inner_text(),flush=True)
 p.wait_for_function('document.getElementById("world-refresh")&&!document.getElementById("world-refresh").disabled&&document.getElementById("world-status").textContent.includes("Real player")',timeout=25000)
def mine(p):
 return p.locator('input[aria-label="Your public city code"]')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctxa,a,ae=setup(b,{'cash':1234567,'totalServed':1300,'locationIndex':1,'highestLocationIndex':1,'stations':{'espresso':55},'staff':{'barista':0},'upgrades':{'seating':4},'locationProgress':{'street_cart':{'stations':{'espresso':15},'staff':{'barista':2}}},'empire':{'facilities':{'fac_plantation':2,'fac_processing':1},'ownedProperties':['prop_street','prop_mall']}},{'width':844,'height':360})
 world(a)
 assert a.request.get(origin+'/api/world/cities').json()['cities']==[]
 a.locator('#world-share-tab').click();a.locator('#world-share').click();mine(a).wait_for(timeout=60000);ida=mine(a).input_value();print('First player shared',ida,flush=True)
 assert len(ida)==32
 public=a.request.get(origin+'/api/world/cities/'+ida).json();assert public['snapshot']['factories']['fac_plantation']==2 and public['city']['cafes']==2 and 'cash' not in public['snapshot']
 shot(a,'01-shared-city')
 # Close without unpublishing, then second player uses independent local storage.
 ctxa.close()
 ctxb,p,be=setup(b,{'cash':77,'totalServed':20,'locationIndex':0,'highestLocationIndex':0,'stations':{'espresso':3},'staff':{'barista':0},'upgrades':{'seating':0}},{'width':844,'height':360})
 world(p)
 row=p.locator('[data-world-city="'+ida+'"]');row.wait_for(timeout=60000);assert '2 cafés' in row.inner_text()
 shot(p,'02-real-directory')
 # Actual player visit reads the remote snapshot, not local state.
 before=p.evaluate('''()=>({cash:__qaState().cash,gems:__qaState().gems,location:__qaState().locationIndex,stations:JSON.stringify(__qaState().stations),estate:[...__qaScene.cityEstateMap.keys()]})''')
 row.get_by_role('button',name='Visit city').click()
 p.wait_for_function('__qaScene.districtKind==="visit"&&__qaScene.visitEstateMap?.size===14',timeout=90000)
 assert p.evaluate('''()=>__qaScene.visitEstateMap.get("fac_plantation").userData.siteStatus.level===2&&__qaScene.visitEstateMap.get("cafe_cozy_cafe").userData.siteStatus.level===55&&__qaScene.cityEstateMap.get("fac_plantation").userData.siteStatus.owned===false''')
 assert p.locator('#hud-top').is_hidden() and p.locator('#bottom-nav').is_hidden()
 shot(p,'03-visiting-city')
 p.locator('#world-visit-sites').get_by_role('button',name='Coffee Plantation').click()
 p.wait_for_function('document.getElementById("world-site-detail").textContent==="Factory level 2"',timeout=30000)
 p.wait_for_timeout(1800);shot(p,'04-visited-factory')
 p.locator('#btn-return-cafe').click()
 assert p.evaluate('''()=>__qaScene.districtScene===null&&__qaScene.visitEstateMap===null&&__qaScene.cityEstateMap.get("fac_plantation").userData.siteStatus.owned===false''')
 after=p.evaluate('''()=>({cash:__qaState().cash,gems:__qaState().gems,location:__qaState().locationIndex,stations:JSON.stringify(__qaState().stations),estate:[...__qaScene.cityEstateMap.keys()]})''')
 assert before==after,(before,after)
 # Publish this second device, get a distinct real city, then remove its share.
 world(p);p.locator('#world-share-tab').click();p.locator('#world-share').click();mine(p).wait_for(timeout=60000);idb=mine(p).input_value();assert ida!=idb
 assert len(p.request.get(origin+'/api/world/cities').json()['cities'])==2
 p.locator('#world-remove').click();p.wait_for_function('document.getElementById("world-status")?.textContent.includes("removed")',timeout=60000)
 assert p.request.get(origin+'/api/world/cities/'+idb).status==404
 assert p.request.get(origin+'/api/world/cities/'+ida).status==200
 assert not ae and not be,(ae,be)
 print('PASS independent device publish/list/real 3D visit/inspect/return/unpublish; own gameplay unchanged',flush=True)
 b.close()
