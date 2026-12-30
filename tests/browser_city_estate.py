"""Owned city sites, same-map purchases and independently saved cafe branches."""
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
 route.fulfill(response=r,body=s.replace(a,a+'window.__qaScene=sceneMgr;window.__qaState=()=>state;window.__qaRates=()=>({cafe:economy.getPreviousPassiveRate(state),empire:empireMgr.getPassiveEmpireRate(state)});'))
def shot(p,name):
 p.wait_for_timeout(800);n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
 p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000);p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
 print(name,p.evaluate('''()=>({calls:__qaScene.renderer.info.render.calls,triangles:__qaScene.renderer.info.render.triangles,target:__qaScene.cameraCtrl.target.toArray()})'''),flush=True)
def setup(b,seed):
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=.75)
 ctx.route('**/src/SceneManager.js',route_scene);ctx.route('**/src/GameManager.js',route_game)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed.update({'version':2,'gems':70,'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)})
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.__qaScene?.activeLocationId',timeout=120000);return ctx,p,errors
def cities(p):p.locator('[data-tab=cities]').click()
def empire(p,tab):p.locator('#btn-empire').click();p.locator('[data-etab='+tab+']').click()
def assert_site(p,id,level):
 assert p.evaluate('''([id,lvl])=>{const g=__qaScene.cityEstateMap.get(id);return g.userData.siteStatus.owned&&g.userData.siteStatus.level===lvl&&g.parent===__qaScene.cityEstateRoot}''',[id,level])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx,p,errors=setup(b,{'cash':2000000,'totalServed':1050,'locationIndex':0,'stations':{'espresso':15},'staff':{'barista':2},'upgrades':{'seating':3}})
 # Build the second operational café from the Cities tab.
 cities(p);p.locator('.row-card').filter(has=p.locator('h4',has_text='Cozy Cafe')).locator('[data-cafe-action]').click()
 p.wait_for_function('__qaState().locationIndex===1&&__qaScene.cityEstateMap?.size===14',timeout=120000)
 assert p.evaluate('__qaState().highestLocationIndex===1&&__qaState().locationProgress.street_cart.stations.espresso===15&&__qaState().locationProgress.street_cart.staff.barista===2')
 assert_site(p,'cafe_street_cart',15)
 # Purchase a real factory, auto-pan in identical world; no standalone district.
 empire(p,'factories');row=p.locator('.row-card').filter(has_text='Coffee Plantation');row.locator('button').filter(has_text='Build').click()
 print('after factory click',p.evaluate('''()=>({kind:__qaScene.districtKind,hasDistrict:!!__qaScene.districtScene,facilities:__qaState().empire.facilities,highest:__qaState().highestLocationIndex,active:__qaState().locationIndex,served:__qaState().totalServed,cash:__qaState().cash,card:document.getElementById('city-site-name').textContent,toast:document.getElementById('toast').textContent})'''),flush=True)
 p.wait_for_function('__qaState().empire.facilities.fac_plantation===1',timeout=20000)
 assert p.evaluate('!__qaScene.districtScene')
 assert_site(p,'fac_plantation',1)
 p.wait_for_function('Math.abs(__qaScene.cameraCtrl.target.x)>30',timeout=20000);shot(p,'01-built-plantation-in-city')
 # Upgrade directly from the selected physical lot.
 p.locator('#city-site-action').click();p.wait_for_function('__qaState().empire.facilities.fac_plantation===2',timeout=20000);assert_site(p,'fac_plantation',2)
 assert p.evaluate('__qaState().empire.facilities.fac_plantation===2')
 shot(p,'02-upgraded-plantation')
 # A user can directly tap the visible physical plot, not only the menu.
 p.locator('#city-site-close').click()
 xy=p.evaluate('''()=>__qaScene.projectToScreen(__qaScene.cityEstateMap.get("fac_plantation").position.clone().add({x:0,y:.5,z:0}))''')
 assert xy['visible'];p.mouse.click(xy['x'],xy['y'])
 p.wait_for_function('!document.getElementById("city-site-card").classList.contains("hidden")&&document.getElementById("city-site-name").textContent==="Coffee Plantation"',timeout=20000)
 # Buy land, actual same city registration, visible persistent model.
 p.locator('#city-site-close').click();empire(p,'properties')
 p.locator('.row-card').filter(has_text='Street Corner Lot').locator('button').click()
 p.wait_for_function('__qaState().empire.ownedProperties.includes("prop_street")',timeout=20000)
 assert p.evaluate('!__qaScene.districtScene')
 assert_site(p,'prop_street',0);shot(p,'03-owned-property')
 # Locate archived branch; map proves it still exists, then manage it from plot.
 p.locator('#city-site-close').click();cities(p)
 p.locator('.row-card').filter(has_text='Street Cart').get_by_role('button',name='Locate').click()
 p.wait_for_function('document.getElementById("city-site-name").textContent==="Street Cart"',timeout=20000)
 shot(p,'04-first-cafe-still-operating')
 p.locator('#city-site-action').click();p.wait_for_function('__qaState().locationIndex===0&&__qaScene.cityEstateMap?.size===14',timeout=120000)
 assert p.evaluate('__qaState().stations.espresso===15&&__qaState().staff.barista===2&&__qaState().highestLocationIndex===1')
 assert_site(p,'cafe_cozy_cafe',1);assert_site(p,'fac_plantation',2)
 # Return to second branch without re-purchasing, then reload.
 cities(p);p.locator('.row-card').filter(has=p.locator('h4',has_text='Cozy Cafe')).locator('[data-cafe-action]').click()
 p.wait_for_function('__qaState().locationIndex===1&&__qaScene.cityEstateMap?.size===14',timeout=120000)
 assert p.evaluate('__qaState().stations.espresso===1&&__qaState().locationProgress.street_cart.staff.barista===2')
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('__qaScene.cityEstateMap?.size===14',timeout=120000)
 assert_site(p,'fac_plantation',2);assert_site(p,'prop_street',0);assert_site(p,'cafe_street_cart',15)
 assert not errors,errors;print('PASS connected city purchases, factory upgrade, prior branch, return and reload',flush=True)
 ctx.close()
 # Later venue opens the same business city, while the local venue remains active.
 ctx,p,errors=setup(b,{'cash':3000000,'totalServed':3500,'locationIndex':2,'stations':{'espresso':20},'staff':{'barista':2},'upgrades':{'seating':3},'empire':{'facilities':{'fac_plantation':2,'fac_processing':1},'ownedProperties':['prop_street']}})
 p.locator('#btn-city-overview').click();p.wait_for_function('__qaScene.districtKind==="city"&&__qaScene.cityEstateMap?.size===14',timeout=120000)
 assert_site(p,'fac_plantation',2)
 p.evaluate('__qaScene.focusCitySite("fac_processing")');p.wait_for_timeout(800);shot(p,'05-later-venue-same-city')
 p.locator('#btn-return-cafe').click();assert p.evaluate('__qaScene.districtScene===null&&__qaState().locationIndex===2&&__qaState().stations.espresso===20')
 assert not errors,errors;print('PASS later venue municipal map, return with operation intact',flush=True)
 ctx.close();b.close()
