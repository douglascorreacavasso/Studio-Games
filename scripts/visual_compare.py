"""Real browser captures; no mockups. Requires pip install playwright."""
import argparse, html, json
from pathlib import Path
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument("--before",type=Path,required=True)
parser.add_argument("--after",type=Path,required=True)
parser.add_argument("--out",type=Path,default=Path("visual-report"))
parser.add_argument("--chromium",default=None)
args=parser.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
tabs=['workspace','world','env','items','components','characters','npc','rules','animation','gravity','styles','prefabs','viewer']
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,root in [('antes',args.before),('depois',args.after)]:
        for viewport,w,h in [('desktop',1440,1000),('mobile',390,844)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto((root.resolve()/'index.html').as_uri())
            page.screenshot(path=str(out/f'{label}-{viewport}-inicio.png'),full_page=True)
            page.goto((root.resolve()/'oficina.html').as_uri())
            page.locator('[data-tab="world"]').wait_for()
            available=page.locator('[data-tab]').evaluate_all('(els)=>els.map(e=>e.dataset.tab)')
            assert set(tabs)<=set(available)
            for tab in available:
                page.locator(f'[data-tab="{tab}"]').click()
                page.wait_for_timeout(150)
                title=page.locator('#title').inner_text()
                assert title.strip(),tab
                if viewport=='desktop':
                    page.locator('.inspector').evaluate('(e)=>e.scrollTop=0')
                    page.locator('main>aside').first.evaluate('(e)=>e.scrollTop=0')
                else: page.evaluate('window.scrollTo(0,0)')
                page.screenshot(path=str(out/f'{label}-{viewport}-{tab}.png'),full_page=True)
                results.append({'version':label,'viewport':viewport,'tab':tab,'title':title})
            if label=='depois':
                page.locator('#atelierSearch').fill('gravidade')
                assert page.locator('[data-tab]').count()==1
                page.locator('#atelierSearch').fill('')
                assert page.locator('[data-tab]').count()==len(available)
                page.locator('[data-tab="world"]').click()
                page.locator('#atelierHelp summary').click()
                assert page.locator('#atelierHelp').get_attribute('open') is not None
            if label=='depois' and page.locator('#focusSelection').count():
                page.locator('#focusSelection').click()
                page.wait_for_timeout(300)
                assert 'Câmera focada:' in page.locator('#log').inner_text()
                if viewport=='mobile': page.evaluate('window.scrollTo(0,0)')
                page.screenshot(path=str(out/f'{label}-{viewport}-focus.png'),full_page=True)
                page.locator('#resetCamera').click()
                page.locator('#play').click()
                page.wait_for_timeout(500)
                assert 'simulando' in page.locator('#status').inner_text()
                page.locator('#play').click()
                assert 'edição' in page.locator('#status').inner_text()
            if label=='depois' and page.locator('#moveMode').count():
                page.locator('[data-tab="world"]').click()
                page.locator('#resetCamera').click()
                page.locator('#moveMode').click()
                page.locator('#moveSnap').select_option('0.5')
                page.locator('#view').scroll_into_view_if_needed()
                page.wait_for_timeout(250)
                page.screenshot(path=str(out/f'{label}-{viewport}-xyz.png'),full_page=True)
                if viewport=='desktop':
                    axis=page.evaluate("""() => {const p=SGScenes.scene(), e=p.entities.find(e=>e.id==='citadel'), r=document.querySelector('#view').getBoundingClientRect(), w=Math.round(r.width),h=Math.round(r.height),v={yaw:.65,pitch:.55,zoom:1,solo:null};const a=SGTransform.handles(p,e,SGRenderer.camera(p,v,w,h),w,h).find(h=>h.axis===0);return {x:r.left+a.a[0]+(a.b[0]-a.a[0])*.8,y:r.top+a.a[1]+(a.b[1]-a.a[1])*.8,dx:(a.b[0]-a.a[0])*.4,dy:(a.b[1]-a.a[1])*.4};}""")
                    page.mouse.move(axis['x'],axis['y'])
                    page.mouse.down()
                    page.mouse.move(axis['x']+axis['dx'],axis['y']+axis['dy'],steps=8)
                    page.mouse.up()
                    assert 'Movimento X:' in page.locator('#log').inner_text()
                    page.locator('#undo').click()
                    page.wait_for_timeout(150)
            assert not errors,errors
            page.close()
    browser.close()
(out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
parts=['<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Studio Games — antes/depois</title><style>body{background:#101a23;color:#eee;font:16px system-ui;margin:24px}section{margin:24px 0}div{display:grid;grid-template-columns:1fr 1fr;gap:12px}img{width:100%;height:auto}a{color:#70e5db}figure{margin:0}figcaption{padding:8px}</style><h1>Studio Games — capturas reais antes/depois</h1>']
for viewport in ['desktop','mobile']:
    parts.append(f'<h2>{viewport}</h2>')
    for tab in ['inicio']+list(dict.fromkeys(x['tab'] for x in results if x['viewport']==viewport)):
        name=next((x['title'] for x in results if x['tab']==tab),'Página inicial')
        parts.append(f'<section><h3>{html.escape(name)}</h3><div>')
        for label in ['antes','depois']:
            f=f'{label}-{viewport}-{tab}.png'
            parts.append(f'<figure><figcaption>{label}</figcaption><a href="{f}"><img loading="lazy" src="{f}" alt="{label} — {html.escape(name)}"></a></figure>' if (out/f).is_file() else f'<figure><figcaption>{label} — bancada ainda inexistente</figcaption></figure>')
        parts.append('</div></section>')
parts.append('</html>')
(out/'index.html').write_text(''.join(parts),encoding='utf8')
print('Capturas reais:',len(list(out.glob('*.png'))),out)
