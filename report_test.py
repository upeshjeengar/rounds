from test_setup import complete_setup
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page()
 p.goto(sys.argv[1],wait_until='networkidle')
 complete_setup(p)
 p.get_by_text('Viral fever').first.click()
 p.locator('.confirm input').check()
 p.pdf(path=sys.argv[2]+'.pdf',format='A4',print_background=True)
 b.close()
