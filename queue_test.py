from test_setup import complete_setup
from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--use-file-for-fake-audio-capture='+os.path.abspath('test.wav')+'%noloop','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(permissions=['microphone'])
 p.on('pageerror',lambda e:print(str(e).encode()))
 p.goto(sys.argv[1],wait_until='networkidle')
 complete_setup(p)
 p.get_by_text('Pair another reception device').click()
 link=p.get_by_label('Pairing link').input_value()
 r=b.new_page(permissions=['microphone'],viewport={'width':390,'height':844})
 r.set_default_timeout(20000)
 r.on('pageerror',lambda e:print(str(e).encode()))
 r.on('response',lambda v:print(v.status,v.url.split('/')[-1]) if '/api/' in v.url else None)
 r.goto(link,wait_until='networkidle')
 complete_setup(r,True)
 assert r.evaluate('document.body.scrollWidth')<=390
 r.screenshot(path='intake.png',full_page=True)
 if len(sys.argv)>2:
  r.get_by_text('Record answers').click()
  r.wait_for_timeout(14200)
  r.get_by_text('Stop recording').click()
  r.get_by_text('Check the details').wait_for(timeout=42000)
  print('Voice',r.locator('textarea').input_value())
  assert 'cough' in r.locator('textarea').input_value().lower()
 r.get_by_label('Full name').fill('Test Guest')
 r.get_by_label('Age in years').fill('38')
 r.get_by_label('Gender').select_option('Female')
 r.locator('textarea').fill('Fictional dry cough')
 r.get_by_text('Join doctor').click()
 r.get_by_text('checked in').wait_for()
 p.bring_to_front()
 p.locator('.waiting button').first.wait_for(timeout=22000)
 p.locator('.waiting button').first.click()
 p.wait_for_function("document.querySelector('.patient input').value==='Test Guest'")
 assert p.locator('textarea').first.input_value()=='Fictional dry cough'
 p.reload(wait_until='networkidle')
 assert p.locator('.waiting button').count()==0
 assert p.locator('.patient input').first.input_value()=='Test Guest'
 print('Queue passed')
 b.close()
