"""Real location upgrade and short mobile viewport regression using disposable saves."""
import os,json,time
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.environ.get('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
output=os.environ.get('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(output,exist_ok=True)
throttle=os.environ.get('BREWRUSH_QA_THROTTLE_RENDER')=='1'
key='brewrush_idle_cafe_save'
def state(p):return p.evaluate('JSON.parse(localStorage.getItem("'+key+'"))')
def throttle_render(route):
    response=route.fetch();body=response.text();old='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
    assert old in body
    replacement='this.scene.updateMatrixWorld(true); this.cameraCtrl.camera.updateMatrixWorld(true); if (!this.__qaRendered || window.__qaDrawFrame) { this.__qaRendered=true; window.__qaDrawFrame=false; this.renderer.render(this.scene,this.cameraCtrl.camera); window.__qaFrameCount=(window.__qaFrameCount||0)+1; }'
    route.fulfill(response=response,body=body.replace(old,replacement))
def draw(p):
    if throttle:
        n=p.evaluate('window.__qaFrameCount||0');p.evaluate('window.__qaDrawFrame=true')
        p.wait_for_function('n=>window.__qaFrameCount>n',arg=n,timeout=120000)
    else:p.wait_for_timeout(1200)
def capture(p,name):
    draw(p);p.screenshot(path=os.path.join(output,name+'.png'),timeout=120000)
def bound(p,sel):
    rect=p.locator(sel).bounding_box();w,h=p.viewport_size.values()
    assert rect and rect['x']>=-1 and rect['y']>=-1 and rect['x']+rect['width']<=w+1 and rect['y']+rect['height']<=h+1,(sel,rect,w,h)
def next_location(p,name,index):
    before=state(p)
    p.locator('[data-tab=cities]').click()
    p.locator('#sheet-content .row-card').filter(has_text=name).locator('button').click()
    assert p.locator('#hud-loc-name').inner_text()==name
    after=state(p);assert after['locationIndex']==index
    assert after['gems']==before['gems'] and after['upgrades']==before['upgrades']
    assert len(after['locationProgress'])>=len(before['locationProgress'])
    p.locator('#sheet-close').click()
    print('PASS real city transition:',name,flush=True)
def seed_cash_and_reload(p,amount):
    # Only disposable test state, no real save. Preserve all other fields.
    p.evaluate('(amount)=>sessionStorage.setItem("brewrushQA-nextCash",String(amount))',amount)
    p.add_init_script('''(()=>{const n=sessionStorage.getItem("brewrushQA-nextCash");if(n!==null){sessionStorage.removeItem("brewrushQA-nextCash");const k="brewrush_idle_cafe_save",s=JSON.parse(localStorage.getItem(k));s.cash=Number(n);s.stations.espresso=Math.max(25,s.stations.espresso||1);s.lastSaveTs=Date.now();localStorage.setItem(k,JSON.stringify(s));}})()''')
    p.reload(wait_until='domcontentloaded',timeout=90000)
    p.wait_for_selector('#canvas-wrap canvas',timeout=60000)
    assert state(p)['cash']>=amount
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    ctx=b.new_context(viewport={'width':844,'height':288},device_scale_factor=1,has_touch=True,is_mobile=True)
    if throttle:ctx.route('**/src/SceneManager.js',throttle_render)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
    seed={'version':2,'cash':51000,'gems':70,'locationIndex':0,'level':20,'totalServed':18000,'stations':{'espresso':15},'staff':{'barista':0},'upgrades':{'seating':2,'decor':1,'beans':1,'machines':1},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
    p.add_init_script("if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(seed))+")")
    p.goto(origin,wait_until='domcontentloaded',timeout=90000);p.wait_for_selector('#canvas-wrap canvas',timeout=60000)
    p.wait_for_timeout(2000);capture(p,'01-street-phone')
    for sel in ['#hud-top','#bottom-nav','#boost-fab-wrap']:bound(p,sel)
    next_location(p,'Cozy Cafe',1)
    p.wait_for_timeout(1000);capture(p,'02-cozy-phone')
    for sel in ['#hud-top','#bottom-nav','#boost-fab-wrap']:bound(p,sel)
    # One marker per same recipe; order remains clickable and pays once.
    p.wait_for_selector('.order-bubble',timeout=120000)
    assert p.locator('.order-bubble').count()==1
    served_before=state(p)['totalServed'];p.locator('.order-bubble').first.click(force=True)
    p.wait_for_selector('.station-bar',timeout=30000)
    for _ in range(5):
        n=p.locator('.station-bar:not(.ready)').count()
        if n:p.locator('.station-bar:not(.ready)').first.click(timeout=10000)
    p.locator('.station-bar.ready').first.click(timeout=30000)
    p.wait_for_function('n=>JSON.parse(localStorage.getItem("brewrush_idle_cafe_save")).totalServed===n+1',arg=served_before,timeout=30000)
    print('PASS Cozy manual order payout',p.locator('#hud-cash').inner_text(),flush=True)
    p.set_viewport_size({'width':1280,'height':720});p.wait_for_timeout(500);capture(p,'03-cozy-wide')
    # Verify physical level-up menu and last location survives reload.
    p.locator('[data-tab=upgrades]').click();bound(p,'#bottom-sheet')
    capture(p,'04-cozy-menu');p.locator('#sheet-close').click()
    seed_cash_and_reload(p,510000);assert p.locator('#hud-loc-name').inner_text()=='Cozy Cafe'
    next_location(p,'Airport Lounge',2);p.wait_for_timeout(750);capture(p,'05-airport')
    seed_cash_and_reload(p,5100000);next_location(p,'Rooftop Cafe',3);p.wait_for_timeout(750);capture(p,'06-rooftop')
    seed_cash_and_reload(p,51000000);next_location(p,'Beach Resort',4);p.wait_for_timeout(750);capture(p,'07-beach')
    p.reload(wait_until='domcontentloaded',timeout=90000);assert state(p)['locationIndex']==4
    assert p.locator('#hud-loc-name').inner_text()=='Beach Resort'
    assert not errors,errors
    print('PASS all location transitions, preserved gems/upgrades, reload and no JS exceptions',flush=True)
    b.close()
