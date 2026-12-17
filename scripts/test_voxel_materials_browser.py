from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('evidence');out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1440,'height':1000})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((Path.cwd()/'oficina.html').as_uri())
    page.locator('[data-tab="quality"]').click()
    page.get_by_label('Receita voxel sólida').select_option('minecraft:bricks')
    page.get_by_label('Nível procedural voxel').fill('5')
    page.get_by_role('button',name='Gerar seis mapas voxel',exact=True).click()
    page.get_by_text('CustomVoxelBricksN5S0 · 128 px',exact=False).wait_for()
    page.get_by_role('button',name='Guardar material voxel na biblioteca',exact=True).click()
    page.get_by_text('1 material voxel guardado',exact=False).wait_for()
    with page.expect_download() as d:
        page.get_by_role('button',name='Exportar pacote voxel PBR',exact=True).click()
    (out/'voxel-pack.json').write_bytes(Path(d.value.path()).read_bytes())
    page.get_by_label('Canal procedural voxel').select_option('normal')
    page.get_by_label('Canal procedural voxel').screenshot(path=str(out/'voxel-channel.png'))
    page.reload()
    page.locator('[data-tab="components"]').click()
    page.get_by_label('Biblioteca PBR').select_option('CustomVoxelBricksN5S0')
    page.get_by_role('button',name='Carregar da biblioteca local',exact=True).click()
    page.locator('#pbrLoadStatus[data-state="ready"]').wait_for()
    page.get_by_role('button',name='Aplicar material',exact=True).click()
    page.screenshot(path=str(out/'voxel-applied.png'))
    assert not errors,errors
    b.close()
