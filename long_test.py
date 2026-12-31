from test_setup import complete_setup
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(permissions=['microphone'])
 p.set_default_timeout(16000)
 p.on('pageerror',lambda e:print(str(e).encode()))
 p.goto(sys.argv[1],wait_until='networkidle')
 complete_setup(p)
 assert '5 minutes' in p.locator('.hint').inner_text()
 p.route('**/test-input.wav',lambda r:r.fulfill(path='five.wav',content_type='audio/wav'))
 p.evaluate("""async()=>{
 const data=await (await fetch('/test-input.wav')).blob()
 const original=performance.now.bind(performance)
 window.skip=0
 performance.now=()=>original()+window.skip
 window.MediaRecorder=class {
 start(){this.state="recording"}
 stop(){this.state="inactive";this.ondataavailable({data});this.onstop()}
 }
 }""")
 p.locator('.start').click()
 p.get_by_text('Stop consultation').wait_for()
 p.wait_for_timeout(500)
 p.evaluate('window.skip=145000')
 p.wait_for_timeout(600)
 assert 'Stop' in p.locator('.start').inner_text()
 with p.expect_response(lambda r:r.url.endswith('/api/scribe') and r.request.method=='POST',timeout=140000) as info:
  p.evaluate('window.skip=300000')
  p.locator('audio').wait_for()
  p.wait_for_function("document.querySelector('audio').duration>=299")
  print('Seconds',p.locator('audio').evaluate('a=>a.duration'))
 response=info.value
 print('status',response.status,'upload',response.request.headers.get('content-type'),response.request.headers.get('content-length'))
 note=response.json()
 print(str(note.get('meds',note.get('message'))).encode())
 assert response.ok
 assert all('tab' in m['frequency'].lower() for m in note['meds'])
 p.locator('.entry').first.wait_for()
 assert p.locator('.entry').count()==2
 assert not p.locator('.entry').last.locator('[aria-label=drug]').input_value()
 assert p.locator('.entry').last.locator('[aria-label=duration]').input_value()
 assert p.locator('.confirm input').last.is_disabled()
 print('Passed')
 b.close()


