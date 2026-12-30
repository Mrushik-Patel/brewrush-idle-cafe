"""Disposable browser UI checks. Render throttle is optional for software GPU QA only."""
import json, os, time
from playwright.sync_api import sync_playwright

os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.environ.get('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
output=os.environ.get('BREWRUSH_QA_OUTPUT','qa-screenshots')
os.makedirs(output,exist_ok=True)
throttle=os.environ.get('BREWRUSH_QA_THROTTLE_RENDER')=='1'
dpr=float(os.environ.get('BREWRUSH_QA_DPR','1'))
key='brewrush_idle_cafe_save'
def shot(page,name):
    page.screenshot(path=os.path.join(output,name+'.png'),timeout=120000)
def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('brewrush_idle_cafe_save'))")
def fits(page, selector):
    box=page.locator(selector).bounding_box()
    assert box is not None, selector
    w,h=page.viewport_size.values()
    assert box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(selector,box,w,h)
def throttle_render(route):
    response=route.fetch()
    body=response.text()
    old='if(this.districtScene)this.renderer.render(this.districtScene,this.cameraCtrl.camera);\n    else this.renderer.render(this.scene, this.cameraCtrl.camera);'
    assert old in body
    # All game logic and transforms remain unchanged; render a fresh frame
    # on demand so software WebGL does not delay pointer interaction testing.
    replacement='this.scene.updateMatrixWorld(true); this.cameraCtrl.camera.updateMatrixWorld(true); if (!this.__qaRendered || window.__qaDrawFrame) { this.__qaRendered = true; window.__qaDrawFrame = false; this.renderer.render(this.scene,this.cameraCtrl.camera); window.__qaFrameCount=(window.__qaFrameCount||0)+1; }'
    route.fulfill(response=response,body=body.replace(old,replacement))
def draw(page):
    if throttle:
        n=page.evaluate('window.__qaFrameCount||0')
        page.evaluate('window.__qaDrawFrame=true')
        page.wait_for_function('n => window.__qaFrameCount > n',arg=n,timeout=120000)
    else:
        page.wait_for_timeout(800)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=dpr)
    if throttle:ctx.route('**/src/SceneManager.js',throttle_render)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    seed={'version':2,'totalServed':100,'cash':5000,'gems':43,'stations':{'espresso':4},'staff':{'barista':0},'upgrades':{'beans':1,'machines':1,'seating':2,'decor':1},'tutorialDone':True,'settings':{'graphics':'medium','music':False,'sfx':False},'lastSaveTs':int(time.time()*1000)}
    page.add_init_script("if(!localStorage.getItem("+json.dumps(key)+"))localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(seed))+")")
    page.goto(origin,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_selector('#canvas-wrap canvas',timeout=60000)
    # All sprite links must point to symbols in the local original artwork.
    response=page.request.get(origin+'/assets/ui/icons.svg');assert response.ok
    symbols=response.text()
    refs=page.locator('svg use').evaluate_all('(els)=>els.map(x=>x.getAttribute("href"))')
    assert len(refs)>=10 and all(('id="'+r.split('#')[1]+'"') in symbols for r in refs),refs
    page.wait_for_timeout(1200)
    draw(page);shot(page,'01-hud')
    for tab in ['stations','staff','upgrades','cities','shop']:
        btn=page.locator(f'[data-tab="{tab}"]')
        btn.click();assert btn.get_attribute('aria-expanded')=='true'
        assert page.locator('#sheet-title').inner_text().lower()==tab
        assert page.locator('#sheet-content .row-card').count()>0
        fits(page,'#bottom-sheet');fits(page,'#bottom-nav')
        if tab in ['stations','upgrades','cities']:
            draw(page);shot(page,'02-'+tab)
        print('PASS menu',tab,flush=True)
    page.locator('#sheet-close').click()
    assert page.locator('#bottom-sheet').is_hidden()
    page.locator('[data-tab=stations]').click()
    row=page.locator('#sheet-content .row-card').filter(has_text='Espresso Lv 4')
    before=state(page)['cash'];row.locator('button').click()
    assert state(page)['stations']['espresso']==5 and state(page)['cash']<before
    page.locator('#sheet-close').click()
    page.locator('[data-tab=upgrades]').click()
    page.locator('#sheet-content .row-card').filter(has_text='Patio Seating').locator('button').click()
    assert state(page)['upgrades']['seating']==3
    page.locator('#sheet-close').click()
    page.locator('#btn-settings').click();assert page.locator('#modal-settings').is_visible()
    fits(page,'#modal-settings .modal-card');shot(page,'03-settings')
    page.locator('#btn-settings-close').click()
    page.locator('#btn-empire').click();assert page.locator('#modal-empire').is_visible()
    for tab in ['properties','investors','factories','intel']:
        page.locator(f'[data-etab="{tab}"]').click()
        assert page.locator('#empire-content').inner_text().strip()
    shot(page,'04-empire');page.locator('#btn-empire-close').click()
    page.locator('#btn-boost-fab').click();assert page.locator('#boost-popover').is_visible();fits(page,'#boost-popover');page.locator('#btn-boost-fab').click()
    # Compact phone landscape; all controls remain visible and drawer scrolls.
    page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(400)
    for sel in ['#hud-top','#bottom-nav','#boost-fab-wrap']:fits(page,sel)
    page.locator('[data-tab=upgrades]').click();fits(page,'#bottom-sheet')
    assert page.locator('#sheet-content').evaluate('(e)=>e.scrollHeight>e.clientHeight')
    draw(page);shot(page,'05-phone-upgrades')
    page.locator('#sheet-close').click();draw(page);shot(page,'06-phone-hud')
    page.reload(wait_until='domcontentloaded',timeout=90000)
    assert state(page)['stations']['espresso']==5 and state(page)['upgrades']['seating']==3
    assert not errors,errors
    print('PASS purchases, settings, Empire tabs, boost popover, phone layout, reload, no JS exceptions',flush=True)
    b.close()
