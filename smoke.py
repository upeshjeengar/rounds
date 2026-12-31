from test_setup import complete_setup
from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=(['--use-file-for-fake-audio-capture='+os.path.abspath(sys.argv[2])+'%noloop'] if len(sys.argv)>2 else [])+['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':1360,'height':980},permissions=['clipboard-read','clipboard-write','microphone'])
 p.set_default_timeout(7000)
 p.on('response',lambda r: print(r.status) if '/api/scribe' in r.url else None)
 p.on('pageerror',lambda e:print(str(e).encode('ascii','replace')))
 p.goto(sys.argv[1],wait_until='networkidle')
 complete_setup(p)
 print(p.title(),p.locator('.hint').inner_text().encode())
 p.screenshot(path='screen.png',full_page=True)
 click=lambda s:p.get_by_text(s,exact=False).first.click()
 click('Viral fever')
 assert p.locator('.patient input').first.input_value()=='Aarav Shah'
 p.locator('.confirm input').check()
 click('Copy for WhatsApp')
 assert 'Paracetamol' in p.evaluate('navigator.clipboard.readText()')
 p.keyboard.press('Escape')
 p.locator('.choices button').last.click()
 assert not p.locator('.confirm input').is_checked()
 p.reload(wait_until='networkidle')
 assert p.get_by_label('duration',exact=True).input_value()=='3 days'
 click('New visit')
 click('Cough & cold')
 assert p.locator('.confirm input').is_disabled()
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate('document.body.scrollWidth')<=390
 click('New visit')
 if len(sys.argv)>2:
  click('Start consultation')
  p.wait_for_timeout(14500)
  click('Stop consultation')
  p.locator('audio').wait_for()
  print('recorded',p.locator('audio').evaluate('a=>a.duration'))
  p.locator('aside section h2').filter(has_text='Transcript').wait_for(timeout=30000)
  print(p.locator('.rec').inner_text().encode())
  assert 'cough' in p.locator('.block textarea').first.input_value().lower()
 print('passed')
 b.close()





