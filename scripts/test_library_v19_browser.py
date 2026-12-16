"""Browser proof of atomic imports, portable maps and local catalog integration."""
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('evidence');out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((Path.cwd()/'oficina.html').as_uri())
    result=page.evaluate("""async()=>{
        const L=SGMaterialLibrary,c=document.createElement('canvas');c.width=c.height=128;
        const ctx=c.getContext('2d');ctx.fillStyle='#806040';ctx.fillRect(0,0,128,128);
        const png=c.toDataURL('image/png').split(',')[1];
        const m=(id,label)=>({id,label,tileable:true,provenance:'synthetic test',maps:Object.fromEntries(L.channels.map(k=>[k,png]))});
        const file=materials=>new File([JSON.stringify({schema:'studio.games.texture-pack/1',materials})],'pack.json');
        await L.importPack(file([m('CustomPlayerProbe','Player probe')]));
        let blocked=false;
        try{await L.importPack(file([m('CustomAtomicNew','new'),m('CustomPlayerProbe','changed')]))}catch(e){blocked=true}
        if(!blocked||await L.get('CustomAtomicNew')||(await L.get('CustomPlayerProbe')).label!=='Player probe')throw Error('atomic collision');
        const exported=await L.exportPack(['CustomPlayerProbe']);
        if(exported.materials[0].maps.height!==png||exported.materials[0].maps.albedo!==png)throw Error('roundtrip');
        await L.importPack(file([m('CustomPlayerProbe','Player updated')]),{replace:true});
        const q=SGCore.blank();q.entities=[SGCore.entity('sample',{surface:{kind:'wood',scale:1,roughness:.8,metallic:0,asset:'CustomPlayerProbe',layer:{asset:'CustomMissing',amount:.5,scale:1,metallic:0}}})];
        const inv=await L.sceneInventory(q);
        if(inv.available[0]!=='CustomPlayerProbe'||inv.missing[0]!=='CustomMissing')throw Error('inventory');
        return {count:(await L.inventory()).length,blocked};
    }""")
    assert result=={'count':1,'blocked':True},result
    page.reload()
    page.locator('[data-tab="components"]').click()
    page.locator('select[aria-label="Biblioteca PBR"] option[value="CustomPlayerProbe"]').wait_for(state='attached')
    page.get_by_label('Biblioteca PBR').select_option('CustomPlayerProbe')
    page.get_by_role('button',name='Carregar da biblioteca local',exact=True).click()
    page.locator('#pbrLoadStatus[data-state="ready"]').wait_for()
    page.get_by_role('button',name='Aplicar material',exact=True).click()
    page.locator('[data-tab="quality"]').click()
    page.get_by_label('Material carregado na prévia').select_option('CustomPlayerProbe')
    page.get_by_role('button',name='Liberar material da memória gráfica',exact=True).click()
    assert page.get_by_label('Material carregado na prévia').locator('option').count()==0
    assert page.evaluate("async()=>!!await SGMaterialLibrary.get('CustomPlayerProbe')")
    page.get_by_role('button',name='Carregar materiais da cena',exact=True).click()
    page.locator('#controls pre').filter(has_text='"loaded"').wait_for()
    page.get_by_role('button',name='Atualizar materiais na prévia',exact=True).click()
    page.get_by_label('Material carregado na prévia').select_option('CustomPlayerProbe')
    page.screenshot(path=str(out/'library-v19.png'))
    assert not errors,errors
    browser.close()
