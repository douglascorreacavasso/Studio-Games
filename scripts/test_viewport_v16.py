"""Actual WebGL smoke proof; images are from a synthetic scene, not source-photo fidelity."""
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('evidence-v16');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':1440,'height':1000})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((Path.cwd()/'oficina.html').as_uri())
 page.locator('#mode').get_by_text('CONSTRUÇÃO',exact=False).wait_for() if False else page.wait_for_function("document.getElementById('mode').textContent.includes('CONSTRUÇÃO')")
 assert 'WebGL' in page.locator('#mode').inner_text()
 page.locator('#albedoView').click()
 assert page.locator('#albedoView').get_attribute('aria-pressed')=='true'
 page.wait_for_timeout(350);page.screenshot(path=str(out/'construction-albedo.png'))
 page.locator('#albedoView').click()
 page.wait_for_timeout(350);page.screenshot(path=str(out/'construction-lit.png'))
 page.locator('#play').click()
 page.wait_for_function("document.getElementById('mode').textContent.includes('TESTE')")
 assert page.locator('#albedoView').is_disabled()
 assert page.locator('[data-tab="components"]').is_disabled()
 page.get_by_role('button',name='Inverter luz direcional no teste',exact=True).click()
 page.screenshot(path=str(out/'test-mode.png'))
 page.locator('#play').click()
 page.wait_for_function("document.getElementById('mode').textContent.includes('CONSTRUÇÃO')")
 assert not page.locator('[data-tab="components"]').is_disabled()
 assert not errors,errors
 browser.close()
