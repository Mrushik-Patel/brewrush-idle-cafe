"""Actual paid order -> visible seated guest -> release, using disposable saves."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.getenv('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');out=os.getenv('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(out,exist_ok=True)
def route_scene(route):
 r=route.fetch();s=r.text();a='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
 route.fulfill(response=r,body=s.replace(a,'this.scene.updateMatrixWorld(true); this.cameraCtrl.camera.updateMatrixWorld(true); if(!this.__qaDrawn||window.__qaDrawFrame){this.__qaDrawn=true;window.__qaDrawFrame=false;this.renderer.render(this.scene,this.cameraCtrl.camera);window.__qaFrameCount=(window.__qaFrameCount||0)+1;}'))
def route_game(route):
 r=route.fetch();s=r.text();a='const customerMgr = new CustomerManager(sceneMgr);'
 assert a in s
 route.fulfill(response=r,body=s.replace(a,a+' window.__qaCustomers=customerMgr;window.__qaScene=sceneMgr;window.__qaState=()=>state;window.__qaStations=stationMgr;'))
def shot(p,name):
 n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true');p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000);p.screenshot(path=os.path.join(out,name+'.png'),timeout=120000)
def serve(p):
 before=p.evaluate('window.__qaState().totalServed')
 p.wait_for_selector('.order-bubble',timeout=120000);p.locator('.order-bubble').first.click(timeout=30000)
 p.wait_for_selector('.station-bar',timeout=30000)
 for _ in range(10):
  if p.evaluate('window.__qaState().totalServed')>before:return
  status=p.evaluate("window.__qaStations.runtime.get('espresso').state")
  if status=='ready':
   p.locator('.station-bar.ready').first.click(timeout=30000);return
  assert status=='preparing',status
  p.locator('.station-bar:not(.ready)').first.click(timeout=10000)
  p.wait_for_timeout(120)
 raise AssertionError('Manual station failed to prepare')
def verify_seat(p,label):
 before=p.evaluate('window.__qaState().totalServed');occupied_before=p.evaluate('window.__qaCustomers.seats.bySeat.size');serve(p)
 p.wait_for_function('window.__qaCustomers.customers.some(c=>c.state==="seated"&&c.mesh.userData.skinned)',timeout=90000)
 seated=p.evaluate('''()=>{const c=window.__qaCustomers.customers.find(c=>c.state==="seated");const rig=c.mesh.userData.skinned; const actual=rig.visual.getObjectByName('pelvis').getWorldPosition(c.mesh.position.clone());return {id:c.id,seat:c.seat,actualHip:actual.y,hip:c.mesh.position.y+.77,position:c.mesh.position.toArray(),leg:c.mesh.userData.legs[0].rotation.x,knee:c.mesh.userData.legs[0].userData.knee.rotation.x,cup:c.mesh.userData.cup.visible,served:window.__qaState().totalServed,occupied:window.__qaCustomers.seats.bySeat.size}}''')
 print(label,'SEATED',seated,flush=True)
 assert abs(seated['actualHip']-seated['seat']['y'])<.035 and abs(seated['hip']-seated['seat']['y'])<.025 and seated['leg']<-1.5 and seated['knee']>1.5 and seated['cup']
 assert seated['served']==before+1 and seated['occupied']==occupied_before+1
 assert p.evaluate("id=>window.__qaScene.locationGroup.children.filter(o=>o.name==='cozy_indoor_dining').some(g=>g.uuid===id)",seated['seat']['group'])
 shot(p,label)
 p.wait_for_function('id=>!window.__qaCustomers.seats.byCustomer.has(id)',arg=seated['id'],timeout=90000)
 assert p.evaluate('window.__qaState().totalServed')==before+1
 print(label,'PASS seat released/no duplicate payment',flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=.75)
 ctx.route('**/src/SceneManager.js',route_scene);ctx.route('**/src/GameManager.js',route_game)
 p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 seed={'version':2,'cash':51000,'gems':70,'level':20,'totalServed':350,'locationIndex':1,'stations':{'espresso':15},'staff':{'barista':0},'upgrades':{'seating':4,'decor':1},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
 p.add_init_script('if(!localStorage.getItem("brewrush_idle_cafe_save"))localStorage.setItem("brewrush_idle_cafe_save",'+json.dumps(json.dumps(seed))+')')
 p.goto(origin,wait_until='domcontentloaded',timeout=90000);p.wait_for_selector('#canvas-wrap canvas')
 p.wait_for_function('window.__qaScene?.getDiningOptions().seats.length>=8',timeout=90000)
 p.wait_for_function("window.__qaScene.locationGroup.children.filter(g=>g.name==='cozy_indoor_dining').every(g=>g.userData.seatingReady)",timeout=120000)
 print(p.evaluate("""()=>{const g=__qaScene.locationGroup.children.filter(o=>o.name==='cozy_indoor_dining').map(o=>o.uuid);const s=__qaScene.getDiningOptions().seats;for(const seat of s.filter(s=>!g.includes(s.group)))__qaCustomers.seats.reserve([seat],'fixture_'+seat.id);return {indoor:s.filter(s=>g.includes(s.group)).length,blocked:s.filter(s=>!g.includes(s.group)).length}}"""),flush=True)
 verify_seat(p,'cozy-indoor-seated')
 assert p.evaluate("window.__qaCustomers.seats.bySeat.size>0")
 assert not errors,errors
 print('PASS true indoor chair, actual chair height, reservation release and payment once',flush=True)
 b.close()
