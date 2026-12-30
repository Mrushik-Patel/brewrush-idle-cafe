from playwright.sync_api import sync_playwright
import json,time,os
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
origin=os.environ.get('BREWRUSH_QA_ORIGIN','http://127.0.0.1:8303')
output=os.environ.get('BREWRUSH_QA_OUTPUT','qa-screenshots')
os.makedirs(output,exist_ok=True)
key='brewrush_idle_cafe_save'
def shot(page,name):
 page.screenshot(path=os.path.join(output,name+'.png'),timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1)
 page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Same default medium preset as baseline, fonts served/fallback as browser permits.
 page.goto(origin,wait_until='domcontentloaded',timeout=60000);page.wait_for_selector('canvas',timeout=60000)
 page.wait_for_selector('.order-bubble',timeout=120000)
 print('Fresh game, customer queued',page.locator('#hud-cash').inner_text(),flush=True)
 shot(page,'final-1280x720')
 for w,h in [(1600,720),(1920,1080)]:
  page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(1000);shot(page,f'final-{w}x{h}');print('Rendered',w,h,flush=True)
 assert not errors,errors
 print('Page errors:',errors)
 b.close()
