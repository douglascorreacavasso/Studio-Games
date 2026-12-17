"""Use the real library in Chromium to import the generated 2K pack, reopen and export."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(sys.argv[1]).resolve()
repo=Path(__file__).resolve().parents[1]
report=json.loads((root/'report.json').read_text(encoding='utf-8'))
assert len(report)==1 and report[0]['status']=='generated'
folder=root/report[0]['block']
pack=folder/'N10.json'
original=json.loads(pack.read_text(encoding='utf-8'))['materials'][0]
material_id=original['id']
# Serve the actual offline application file origin, not a mock database.
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((repo/'oficina.html').as_uri())
    page.locator('[data-tab="quality"]').click()
    page.get_by_label('Pacote de texturas de referência').set_input_files(pack)
    page.get_by_role('button',name='Importar pacote de texturas V15',exact=True).click()
    page.locator('#controls').get_by_text('1 materiais importados e persistidos',exact=False).wait_for(timeout=90000)
    page.reload()
    page.locator('[data-tab="quality"]').click()
    page.locator('#controls').get_by_text('1 materiais armazenados neste perfil.',exact=True).wait_for(timeout=90000)
    result=page.evaluate("""async id=>{
      const record=await SGMaterialLibrary.get(id);
      const pack=await SGMaterialLibrary.exportPack([id]);
      return {size:record.size,material:pack.materials[0]};
    }""",material_id)
    assert result['size']==2048
    assert result['material']==original,'export differs from imported material'
    page.locator('[data-tab="components"]').click()
    page.get_by_label('Biblioteca PBR').select_option(material_id)
    page.get_by_role('button',name='Carregar da biblioteca local',exact=True).click()
    page.locator('#pbrLoadStatus[data-state="ready"]').wait_for(timeout=90000)
    page.get_by_role('button',name='Aplicar material',exact=True).click()
    expect(page.get_by_label('Biblioteca PBR')).to_have_value(material_id,timeout=10000)
    with page.expect_download() as d:
        page.locator('#save').click()
    authored=json.loads(Path(d.value.path()).read_text(encoding='utf-8'))
    def has_applied(obj):
        if isinstance(obj,dict):
            if isinstance(obj.get('surface'),dict) and obj['surface'].get('asset')==material_id: return True
            return any(has_applied(v) for v in obj.values())
        if isinstance(obj,list): return any(has_applied(v) for v in obj)
        return False
    assert has_applied(authored),'material missing from exported project'
    page.screenshot(path=str(folder/'N10-applied-WebGL.png'))
    assert not errors,errors
    browser.close()
(folder/'browser-proof.json').write_text(json.dumps({'material':material_id,'source_resolution':2048,'imported':True,'reopened':True,'round_trip_exact':True,'applied':True,'page_errors':0},indent=2))
