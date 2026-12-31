from playwright.sync_api import sync_playwright
from urllib.parse import unquote
base="https://rounds-opd-scribe.vercel.app"
def setup(p,doc):
 p.goto(base,wait_until="networkidle")
 p.get_by_label("Doctor or clinic name").fill("Sunrise Family Clinic")
 p.get_by_text("Continue",exact=True).click()
 p.locator(".roleChoice").nth(0 if doc else 1).click()
 p.get_by_label("Doctor or clinic email").fill("test@example.com")
 assert p.locator('input[type=email]').count()==(2 if doc else 1)
 p.locator('.setupButtons .primary').click()
 p.get_by_text('10 free calls left').wait_for()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(permissions=['clipboard-read','clipboard-write'])
 p.set_default_timeout(13000)
 p.on('pageerror',lambda e:print(str(e).encode()))
 setup(p,True)
 p.reload(wait_until="networkidle")
 p.locator('.identity').wait_for()
 p.locator('.gold').first.click()
 assert p.locator('.payBox input').input_value()=='50'
 assert '500' in p.locator('.priceLine').inner_text()
 p.locator('.payBox input').fill('17')
 link=unquote(p.locator('.buy a').first.get_attribute('href'))
 assert link.startswith('https://wa.me/916367158437?') and '17 prescriptions' in link and '170' in link
 p.keyboard.press("Escape")
 p.get_by_text("Viral fever").first.click()
 p.locator(".sendRx").click()
 p.locator('.payBox').wait_for()
 p.keyboard.press("Escape")
 p.locator('.confirm input').check()
 p.pdf(path="clinic-check.pdf",format="A4",print_background=True)
 p.locator('.actions button').last.click()
 p.get_by_text("Copied for WhatsApp").wait_for()
 text=p.evaluate("navigator.clipboard.readText()")
 assert text.startswith('*Sunrise Family Clinic*') and 'upeshjeengar@gmail.com' in text and base in text
 assert not any(t in text.lower() for t in ['demo','fictional','signature'])
 assert p.request.get(base+'/examples/rounds-opd-sample.pdf').body()==open('public/examples/rounds-opd-sample.pdf','rb').read()
 r=b.new_page(viewport={'width':375,'height':820})
 setup(r,False)
 r.wait_for_url('**/reception')
 assert r.evaluate('document.body.scrollWidth')<=375
 r.goto(base+'/support')
 assert r.locator('a[href^="mailto:"]').count()==1
 print("Passed")
 b.close()

