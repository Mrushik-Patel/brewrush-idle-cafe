"""Production game city camera, geometry and touch regression."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def scene_route(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 assert a in s
 route.fulfill(response=r,body=s.replace(a,'this.scene.updateMatrixWorld(true);this.cameraCtrl.camera.updateMatrixWorld(true);if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(this.districtScene||this.scene,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def game_route(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);'
 assert a in s
 route.fulfill(response=r,body=s.replace(a,a+' window.__qaCustomers=customerMgr;window.__qaScene=sceneMgr;window.__qaState=()=>state;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
 p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000)
 p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
 print(name,p.evaluate('''()=>({calls:__qaScene.renderer.info.render.calls,triangles:__qaScene.renderer.info.render.triangles,target:__qaScene.cameraCtrl.target.toArray(),zoom:__qaScene.cameraCtrl.zoom})'''),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,has_touch=True)
 ctx.route('**/src/SceneManager.js',scene_route);ctx.route('**/src/GameManager.js',game_route)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed={'version':2,'cash':51000,'gems':70,'level':15,'totalServed':200,'locationIndex':0,'stations':{'espresso':15,'iced_latte':7,'croissant':5},'staff':{'barista':2},'upgrades':{'seating':4,'decor':3},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.__qaScene?.cityFabric?.userData.blockCount>20',timeout=120000)
 p.wait_for_function('window.__qaScene?.locationGroup.userData.facadeBatchReady&&window.__qaScene?.urbanProbe',timeout=120000)
 p.wait_for_function('window.__qaScene?.ambientPedestrians?.every(w=>w.mesh.userData.skinned)',timeout=120000)
 shot(p,'city-cafe')
 p.locator('#btn-city-overview').click();p.wait_for_function('__qaScene.cameraCtrl.zoom===.36');p.locator('#btn-cam-reset').click()
 p.mouse.move(650,400);p.mouse.wheel(0,1200);p.wait_for_timeout(300)
 for i in range(7):p.mouse.wheel(0,120);p.wait_for_timeout(75)
 p.wait_for_function('__qaScene.cameraCtrl.zoom<.41',timeout=20000)
 p.wait_for_timeout(500);shot(p,'city-overview')
 assert p.evaluate('''()=>__qaScene.cityFabric.children.filter(b=>b.userData.detailLevels).every(b=>b.userData.detailLevels.far.visible)''')
 # Drag over the live canvas with real mouse.
 p.mouse.move(770,380);p.mouse.down();p.mouse.move(270,380,steps=15);p.mouse.up()
 p.wait_for_function('Math.abs(__qaScene.cameraCtrl.target.x)>10',timeout=20000)
 p.wait_for_timeout(800);shot(p,'city-explore')
 assert p.evaluate('__qaScene.cameraCtrl.dragMoved')
 # Real two-finger emulation in the short landscape viewport.
 p.locator('#btn-cam-reset').click();p.set_viewport_size({'width':844,'height':288})
 p.wait_for_timeout(600)
 cdp=ctx.new_cdp_session(p);send=lambda kind,pts:cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
 send('touchStart',[(300,150),(530,150)])
 for i in range(1,7):send('touchMove',[(300+i*12,150),(530-i*12,150)])
 send('touchEnd',[]);p.wait_for_function('__qaScene.cameraCtrl.zoom<.75',timeout=20000)
 send('touchStart',[(540,160)]);send('touchMove',[(430,160)]);send('touchMove',[(330,160)]);send('touchEnd',[])
 p.wait_for_timeout(700);assert p.evaluate('Math.abs(__qaScene.cameraCtrl.target.x)>4')
 shot(p,'city-phone')
 for selector in ['#hud-top','#bottom-nav','#boost-fab-wrap']:
  r=p.locator(selector).bounding_box();assert r and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=845 and r['y']+r['height']<=289,(selector,r)
 p.locator('#btn-cam-reset').click();p.wait_for_timeout(700)
 assert p.evaluate('Math.abs(__qaScene.cameraCtrl.target.x)<.2&&__qaScene.cameraCtrl.zoom===1')
 assert not errors,errors
 print('PASS desktop wheel, drag, mobile pinch, drag, reset, HUD and city LOD',flush=True)
 b.close()
