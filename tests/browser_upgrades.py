from playwright.sync_api import sync_playwright
import os,time,json
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.environ.get('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303');output=os.environ.get('BREWRUSH_QA_OUTPUT','qa-screenshots');os.makedirs(output,exist_ok=True); key='brewrush_idle_cafe_save'
def shot(p,n):p.screenshot(path=os.path.join(output,n+'.png'),timeout=60000)
def state(p):return p.evaluate("JSON.parse(localStorage.getItem('brewrush_idle_cafe_save'))")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 fixture={'version':2,'cash':5000,'gems':15,'stations':{'espresso':4},'staff':{'barista':0},'upgrades':{'beans':0,'machines':0,'seating':0,'decor':0},'tutorialDone':True,'lastSaveTs':int(time.time()*1000)}
 p.add_init_script("if(!localStorage.getItem("+json.dumps(key)+")) localStorage.setItem("+json.dumps(key)+","+json.dumps(json.dumps(fixture))+")")
 p.goto(origin,wait_until='domcontentloaded',timeout=60000);p.wait_for_selector('canvas');p.wait_for_timeout(1000)
 shot(p,'premium-before-upgrade')
 p.locator('[data-tab=upgrades]').click();p.wait_for_selector('#sheet-content .row-card')
 shot(p,'premium-upgrade-panel')
 def buy(label,field,cost):
  row=p.locator('.row-card').filter(has_text=label);row.locator('button').click()
  s=state(p);assert s['upgrades'][field]==1, s
  print('PASS',label,'cash',s['cash'],flush=True)
 buy('Patio Seating','seating',180)
 shot(p,'premium-construction')
 buy('Cozy Decor','decor',260)
 buy('Single-Origin Beans','beans',60)
 buy('Boiler Pressure','machines',120)
 p.locator('#sheet-close').click();p.wait_for_timeout(1500)
 shot(p,'premium-patio-after')
 p.locator('[data-tab=stations]').click()
 old=state(p)['cash'];p.locator('.row-card').filter(has_text='Espresso Lv 4').locator('button').click()
 assert state(p)['stations']['espresso']==5 and state(p)['cash']<old
 p.locator('#sheet-close').click();p.wait_for_timeout(1200)
 shot(p,'premium-cafe-grown')
 p.locator('[data-tab=staff]').click();p.locator('.row-card').filter(has_text='Barista').locator('button').click()
 assert state(p)['staff']['barista']==1
 p.locator('#sheet-close').click();p.wait_for_timeout(1000)
 p.reload(wait_until='domcontentloaded',timeout=60000);p.wait_for_selector('canvas')
 p.locator('[data-tab=upgrades]').click();assert 'Patio Seating (1/6)' in p.locator('#sheet-content').inner_text()
 assert state(p)['upgrades']['seating']==1 and state(p)['stations']['espresso']==5 and state(p)['staff']['barista']==1
 shot(p,'premium-persisted')
 p.locator('#sheet-close').click()
 for w,h in [(1600,720),(1920,1080),(844,390)]:
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(600);shot(p,f'premium-{w}x{h}');print('Rendered',w,h,flush=True)
 assert not errors,errors
 print('PASS: physical upgrades, staff hire, save/reload, no browser errors',flush=True)
 b.close()
