from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
out=root/'evidence';out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=b.new_context(offline=True,viewport={'width':1440,'height':1050})
    page=context.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    page.goto((root/'modelos.html').as_uri())
    page.locator('[data-template="quest"]').click()
    page.locator('#rpgEnable').click()
    page.locator('#name').fill('RPG persistente QA')
    page.locator('#apply').click()
    page.wait_for_function("document.querySelector('#recoveryStatus').textContent.includes('Cópia local salva')",timeout=15000)
    page.reload()
    page.locator('#recoveryOpen').click()
    page.get_by_role('button',name='Restaurar RPG persistente QA',exact=False).first.click()
    page.wait_for_function("document.querySelector('#recoveryStatus').textContent.includes('Cópia restaurada')",timeout=15000)
    q=json.loads(page.locator('#json').input_value())
    assert q['name']=='RPG persistente QA' and q['rpg']['maxHp']==100
    page.locator('#recoveryPanel').screenshot(path=str(out/'r4-recuperacao-2d.png'))
    page.goto((root/'oficina.html').as_uri())
    page.locator('[data-tab="workspace"]').click()
    page.get_by_label('Nome do projeto',exact=True).fill('Mundo persistente QA')
    page.get_by_role('button',name='Renomear projeto',exact=True).click()
    page.wait_for_function("document.querySelector('#recoveryStatus').textContent.includes('Cópia local salva')",timeout=15000)
    page.reload()
    page.locator('#recoveryOpen').click()
    page.get_by_role('button',name='Restaurar Mundo persistente QA',exact=False).first.click()
    page.locator('#projectName').filter(has_text='Mundo persistente QA').wait_for(timeout=15000)
    page.locator('#recoveryStatus').filter(has_text='Cópia restaurada').wait_for(timeout=15000)
    page.screenshot(path=str(out/'r4-recuperacao-3d.png'))
    assert not errors,errors
    result={'result':'PASS','2d_restored':q['name'],'3d_restored':page.locator('#projectName').inner_text(),'page_errors':errors,'storage':'IndexedDB','browser':b.version}
    (out/'r4-recovery-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(result)
    b.close()
