from playwright.sync_api import sync_playwright
import json,time,os
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.environ.get('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
output=os.environ.get('BREWRUSH_QA_OUTPUT','qa-screenshots')
os.makedirs(output,exist_ok=True)
key='brewrush_idle_cafe_save'
def shot(page,name):page.screenshot(path=os.path.join(output,name+'.png'),timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1)
 page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin,wait_until='domcontentloaded',timeout=60000);page.wait_for_selector('canvas',timeout=60000)
 page.wait_for_selector('.order-bubble',timeout=120000)
 # Pointer click the actual DOM controls; force disables Playwright's animation stability wait.
 page.locator('.order-bubble').first.click(force=True,timeout=30000)
 page.wait_for_selector('.station-bar',timeout=30000)
 for _ in range(4):page.locator('.station-bar:not(.ready)').first.click(force=True,timeout=30000)
 page.locator('.station-bar.ready').first.click(force=True,timeout=30000)
 page.wait_for_function("Number(document.querySelector('#hud-cash').textContent)>=35",timeout=30000)
 print('PASS: manual order payout',page.locator('#hud-cash').inner_text(),flush=True)
 page.get_by_role('button',name='Stations').click();page.wait_for_selector('#bottom-sheet:not(.hidden)')
 shot(page,'final-stations')
 page.get_by_role('button',name='+1 · $10',exact=True).click(timeout=30000)
 assert 'Espresso Lv 2' in page.locator('#sheet-content').inner_text()
 print('PASS: station upgrade',flush=True)
 page.reload(wait_until='domcontentloaded');page.wait_for_selector('canvas')
 page.get_by_role('button',name='Stations').click()
 assert 'Espresso Lv 2' in page.locator('#sheet-content').inner_text()
 print('PASS: reload preserved upgrade',flush=True)
 page.locator('#sheet-close').click();page.locator('#btn-settings').click();assert page.locator('#modal-settings').is_visible()
 page.locator('#btn-settings-close').click();assert not page.locator('#modal-settings').is_visible()
 print('PASS: settings open/close',flush=True)
 c2=b.new_context(viewport={'width':1600,'height':720},device_scale_factor=1)
 q=c2.new_page();q.on('pageerror',lambda e:errors.append(str(e)))
 seed={'version':1,'cash':1000,'gems':43,'stations':{'espresso':10,'iced_latte':2,'croissant':1},'staff':{'barista':2},'settings':{'graphics':'medium','music':False},'tutorialDone':True,'lastSaveTs':int(time.time()*1000)}
 q.add_init_script("if(!localStorage.getItem("+json.dumps(key)+")) localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(seed))+")")
 q.goto(origin,wait_until='domcontentloaded',timeout=60000);q.wait_for_selector('canvas');q.wait_for_timeout(2000)
 assert q.locator('#hud-gems').inner_text()=='43'
 shot(q,'final-progressed-fixture')
 q.locator('[data-tab=stations]').click();assert 'Espresso Lv 10' in q.locator('#sheet-content').inner_text()
 print('PASS: legacy save fixture preserved',flush=True)
 print('Page errors:',errors,flush=True);assert not errors,errors
 b.close()
