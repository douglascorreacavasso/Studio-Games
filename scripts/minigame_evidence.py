"""Browser evidence from the actual Studio Games workshop, not generated illustrations."""
from pathlib import Path
import json, hashlib
from playwright.sync_api import sync_playwright
root=Path.cwd()
out=root/'mini-evidence';out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
    errors=[];results=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'oficina.html').as_uri())
    def click(name):page.get_by_role('button',name=name,exact=True).click()
    def tab(name):page.locator(f'[data-tab="{name}"]').click()
    def shot(name):
        page.wait_for_timeout(200)
        page.locator('.inspector').evaluate('(e)=>e.scrollTop=0')
        page.screenshot(path=str(out/(name+'.png')))
    def create(n):
        tab('styles');page.get_by_label('Mini-jogos de demonstração',exact=True).select_option(str(n));click('Criar mini-jogo em nova cena')
    def maps(asset):
        folder=root/'assets'/'pbr'/asset/'1024'
        paths=[str(f) for f in folder.iterdir() if f.stem in ('albedo','normal','roughness','metallic','ao')]
        page.get_by_label('Biblioteca PBR',exact=True).select_option(asset)
        page.get_by_label('Arquivos PBR',exact=True).set_input_files(paths);click('Carregar mapas PBR')
        status=page.locator('#pbrLoadStatus[data-state=ready],#pbrLoadStatus[data-state=error]')
        status.wait_for()
        assert status.get_attribute('data-state')=='ready',asset+': '+status.inner_text()
    create(1)
    tab('components')
    for i,asset in enumerate(('Bricks063','Planks011','PaintedMetal015')):
        page.locator('#tree').get_by_role('button',name='component · amostra-'+str(i),exact=True).click();maps(asset)
    catalog=page.evaluate('SGMini.catalog')
    for spec in catalog:
        n=spec['id']
        if n!=1:create(n)
        tab('styles');click('▶ Simular')
        page.wait_for_timeout(300)
        assert page.locator('#mode').inner_text()=='WebGL'
        assert 'EM JOGO' in page.locator('#miniHud').inner_text(),spec
        # Actual input is exercised; objective semantics and reachability are verified separately.
        page.locator('#view').click()
        page.keyboard.down('w');page.wait_for_timeout(180);page.keyboard.up('w')
        shot(f'game-{n:02}')
        results.append(dict(spec,canvas_sha256=hashlib.sha256(page.locator('#view').screenshot()).hexdigest(),hud=page.locator('#miniHud').inner_text()))
        click('■ Parar')
    (out/'games.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    # Capture every atelier, including new quality controls.
    for name in page.locator('[data-tab]').evaluate_all('(els)=>els.map(e=>e.dataset.tab)'):
        tab(name);shot('atelier-'+name)
    # Use a separate level for individual material demonstrations.
    tab('env');click('Abrir laboratório PBR (nova cena)');tab('components')
    page.locator('#tree').get_by_role('button',name='component · Parede lado-esq',exact=True).click()
    click('Focar seleção')
    materials=page.evaluate('SGCore.textureCatalog')
    material_status={}
    for asset,name in materials.items():
        folder=root/'assets'/'pbr'/asset/'1024'
        if not (folder/'material.json').exists():
            material_status[asset]='não instalado';continue
        try:
            maps(asset);click('Aplicar material');click('Focar seleção');shot('material-'+asset)
            material_status[asset]='capturado'
        except Exception as exc:
            material_status[asset]=str(exc);shot('erro-'+asset)
    (out/'results.json').write_text(json.dumps({'games':results,'materials':material_status,'page_errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
    assert len(results)==30 and len({r['canvas_sha256'] for r in results})==30
    assert not errors,errors
    assert all(v=='capturado' for v in material_status.values()),material_status
    b.close()
print('30 minigames captured, all ateliers and installed materials.')
