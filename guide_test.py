from test_setup import complete_setup
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':1330,'height':900})
 p.set_default_timeout(12000)
 p.goto('https://rounds-opd-scribe.vercel.app/documentation',wait_until='networkidle')
 print(p.title(),p.locator('.speech').count())
 assert p.locator('.speech').count()==12
 assert p.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
 p.screenshot(path='guide.png')
 with p.expect_download() as event:
  p.get_by_text("Download PDF").click()
 assert Path(event.value.path()).read_bytes()==Path('public/examples/rounds-opd-sample.pdf').read_bytes()
 for w in (320,390,768,1024):
  p.set_viewport_size({'width':w,'height':830})
  assert p.evaluate('document.body.scrollWidth')<=w,w
 p.set_viewport_size({'width':390,'height':830})
 p.get_by_text('Try a sample visit').first.click()
 p.wait_for_url('**/#samples')
 p.wait_for_load_state('networkidle')
 complete_setup(p)
 print(p.url)
 assert p.locator('#samples').is_visible()
 p.get_by_label('Documentation').click()
 p.wait_for_url('**/documentation')
 print('Passed')
 b.close()

