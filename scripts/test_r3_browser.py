from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
root=Path(__file__).resolve().parents[1]
(root/"evidence").mkdir(exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('BROWSER_EXECUTABLE'),args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':1440,'height':1050},accept_downloads=True,offline=True)
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'modelos.html').as_uri());page.wait_for_selector('[data-template="quest"]')
 page.locator('[data-template="quest"]').click()
 page.locator('#rpgEnable').click();page.get_by_role('button',name='Adicionar inimigo',exact=True).click()
 page.locator('#varName').fill('derrotas');page.locator('#varSave').click();page.locator('#ruleEvent').select_option('defeat');page.locator('#ruleWhen').select_option('time');page.locator('#ruleAt').fill('0');page.locator('#ruleEffect').select_option('add');page.locator('#ruleTarget').select_option('derrotas');page.locator('#ruleAmount').fill('1');page.locator('#ruleMessage').fill('Inimigo derrotado');page.locator('#addRule').click()
 q=json.loads(page.locator('#json').input_value());assert q['rpg']['enemies'] and q['variables']=={'derrotas':0} and q['rules'][0]['event']=='defeat',q
 page.locator('#lightEnable').click()
 assert json.loads(page.locator('#json').input_value())['lighting']['lights'][0]['follow']=='player'
 # capture the real authoring panel and the actual live game canvas
 page.locator('#rpgEditor').screenshot(path=str(root/'evidence/r3-editor-rpg.png'))
 page.locator('#ruleEditor').screenshot(path=str(root/'evidence/r3-editor-eventos.png'))
 # Place an enemy within the attack range, without overlapping original objects.
 q=json.loads(page.locator('#json').input_value());q['rpg']['enemies']=[{'id':'slime','x':83,'y':215,'hp':20,'attack':10,'reward':20,'loot':{'gema':2}}];q['lighting']['ambient']=.6
 page.locator('#json').fill(json.dumps(q));page.locator('#applyJson').click()
 page.evaluate("()=>{window.framesSeen=[];const original=window.SGRenderGame;window.SGRenderGame=(c,s,o)=>{window.framesSeen.push({tick:s.tick,rpg:s.rpg,bonus:s.bonus,vars:s.variables,items:s.itemBag});if(window.framesSeen.length>20)window.framesSeen.shift();return original(c,s,o);};}")
 page.locator('#play').click()
 # Very quick keydown/keyup; between render ticks.
 page.keyboard.press('e');page.wait_for_timeout(100);page.keyboard.press('f');page.wait_for_timeout(150)
 s=page.evaluate('window.framesSeen.at(-1)');assert s['bonus']==20 and s['vars']['derrotas']==1 and s['items']['gema']==2,s
 page.locator('#game').screenshot(path=str(root/'evidence/r3-rpg-partida.png'))
 page.locator('#restart').click()
 with page.expect_download() as download:page.locator('#exportGame').click()
 export=root/'evidence/r3-rpg-offline.html';download.value.save_as(export)
 # HTML exported standalone; assert via canvas text (no internal state injection).
 offline=ctx.new_page();offline.on('pageerror',lambda e:errors.append(str(e)))
 offline.add_init_script("""window.drawn=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){window.drawn.push(String(t));if(window.drawn.length>100)window.drawn.shift();return f.call(this,t,...a);};""")
 offline.goto(export.as_uri());offline.locator('#play').click();offline.keyboard.press('e');offline.wait_for_timeout(100);offline.keyboard.press('f');offline.wait_for_timeout(150)
 seen=offline.evaluate('window.drawn');assert any('derrotas: 1' in x for x in seen),seen;assert 'bônus 20' in offline.locator('#score').inner_text()
 offline.locator('#game').screenshot(path=str(root/'evidence/r3-rpg-offline.png'))
 # Actual platform authoring and physics preview.
 page.locator('[data-template="platform"]').click();page.locator('#surfaceAdd').click();page.locator('#rampAdd').click();p=json.loads(page.locator('#json').input_value());assert {x['kind'] for x in p['surfaces']}=={'oneway','ramp'}
 page.locator('#surfaceEditor').screenshot(path=str(root/'evidence/r3-editor-superficies.png'))
 page.locator('#game').screenshot(path=str(root/'evidence/r3-plataformas.png'))
 assert not errors,errors
 report=json.dumps({'result':'PASS','offline':True,'browser':browser.version,'editor_kill_bonus':s['bonus'],'variable':s['vars'],'loot':s['items'],'platform_surfaces':p['surfaces'],'page_errors':errors},ensure_ascii=False,indent=2)
 (root/'evidence/r3-result.json').write_text(report,encoding='utf-8')
 print(report)
 browser.close()
