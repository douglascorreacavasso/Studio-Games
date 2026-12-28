'use strict';
const {app,BrowserWindow,Menu,dialog,ipcMain,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
let win=null;
const root=path.join(__dirname,'..'),file=path.join(root,'oficina.html'),models=path.join(root,'modelos.html'),icon=path.join(root,'assets','icon.png');
const prefs={contextIsolation:true,nodeIntegration:false,sandbox:true,preload:path.join(__dirname,'preload.cjs')};
function setupRecovery(){const r=require('./recovery.cjs').recovery(path.join(app.getPath('userData'),'recovery-v1'));for(const name of ['save','list','read'])ipcMain.handle('sg:recovery:'+name,(event,kind,...args)=>{const expected=kind==='workspace'?file:kind==='template'?models:null;if(!expected||!event.senderFrame||event.senderFrame.parent||event.senderFrame.url!==pathToFileURL(expected).href)throw Error('Origem de recuperação inválida');return r[name](kind,...args);});}
function setupNeural(){const svc=require('./creative-neural.cjs').service(path.join(app.getPath('userData'),'cain-r24-neural-v2'));ipcMain.handle('sg:cain:observe',(event,scope,brief)=>{if(!event.senderFrame||event.senderFrame.parent||event.senderFrame.url!==pathToFileURL(file).href)throw Error('Origem invalida');return svc.observe(scope,brief);});}
async function createModels(){
 const child=new BrowserWindow({width:1180,height:850,parent:win,icon,webPreferences:prefs});
 child.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 child.webContents.on('will-navigate',(event,target)=>{event.preventDefault();if(target===pathToFileURL(file).href){child.close();win.focus();}});
 await child.loadFile(models);return child;
}
async function create(){
 win=new BrowserWindow({width:1440,height:900,minWidth:720,minHeight:560,title:'Studio Games',backgroundColor:'#101a23',icon,webPreferences:prefs});
 win.webContents.setWindowOpenHandler(({url})=>{if(url===pathToFileURL(models).href)createModels().catch(e=>console.error(e));return {action:'deny'};});
 win.webContents.on('will-navigate',(event,url)=>{if(url!==win.webContents.getURL())event.preventDefault();});
 win.on('closed',()=>win=null);
 await win.loadFile(file);
}
let checking=false;
async function checkUpdate(manual=false){if(process.platform!=='win32'||process.arch!=='x64'){if(manual)dialog.showMessageBox({message:'Instalador de atualização disponível apenas para Windows x64.'});return;}if(checking)return;checking=true;try{const U=require('./updater.cjs'),o=await U.checkLatest(app.getVersion());if(!o){if(manual)await dialog.showMessageBox({message:'Você está usando a versão atual.',detail:'Studio Games '+app.getVersion()});return;}const choice=await dialog.showMessageBox({type:'info',message:'Studio Games '+o.version+' disponível',detail:'Instalador '+Math.round(o.size/1e6)+' MB. Será baixado e verificado por SHA-256. Como ainda não é assinado, a execução precisa ser manual.',buttons:['Baixar e verificar','Agora não'],defaultId:1,cancelId:1});if(choice.response!==0)return;const result=await U.verifiedDownload(o,path.join(app.getPath('userData'),'updates'));await dialog.showMessageBox({type:'info',message:'Atualização baixada e verificada',detail:'Feche o Studio Games e execute o instalador na pasta que será aberta. Cópias de recuperação e projetos exportados são preservados. SHA-256: '+result.sha256});shell.showItemInFolder(result.path);}catch(e){if(manual)await dialog.showMessageBox({type:'warning',message:'Não foi possível verificar a atualização',detail:e.message});}finally{checking=false;}}
// Explicit QA mode for a clean installed executable. Test uses the same BrowserWindow paths and UI as regular startup.
async function installedSmoke(report){
 const result={version:app.getVersion(),packaged:app.isPackaged,userData:app.getPath('userData'),exe:app.getPath('exe')};
 try{
  await create();
  result.workshop=await win.webContents.executeJavaScript("Boolean(document.querySelector('#view') && document.querySelector('#tabs') && document.title)");
  result.creative=await win.webContents.executeJavaScript(`(async()=>{const name=document.querySelector('#projectName').textContent;document.querySelector('[data-tab=creative]').click();document.querySelector('#sgcRun').click();for(let i=0;i<200;i++){if(document.querySelector('#sgcResults')?.querySelectorAll('.sgc-card').length===3)return document.querySelector('#projectName').textContent===name&&document.querySelector('#sgcPlanner').value==='baseline';await new Promise(r=>setTimeout(r,50));}return false;})()`);
  let child=await createModels();
  result.models=await child.webContents.executeJavaScript("document.querySelectorAll('[data-template]').length");
  result.rpg=await child.webContents.executeJavaScript("document.querySelector('[data-template=quest]').click();document.querySelector('#rpgEnable').click();JSON.parse(document.querySelector('#json').value).rpg.maxHp===100");
  const draft='Recuperação QA '+Date.now();
  const backup=await child.webContents.executeJavaScript(`(async()=>{document.querySelector('#name').value=${JSON.stringify(draft)};document.querySelector('#apply').click();for(let i=0;i<150;i++){const a=await SGDesktopRecovery.list('template'),hit=a.find(v=>v.valid&&v.name===${JSON.stringify(draft)});if(hit)return hit;await new Promise(r=>setTimeout(r,50));}throw Error('Cópia de recuperação não apareceu');})()`);
  child.close();child=await createModels();
  result.recovery=await child.webContents.executeJavaScript(`(async()=>{document.querySelector('#recoveryOpen').click();window.confirm=()=>true;let b;for(let i=0;i<150;i++){b=document.querySelector('[data-snapshot="'+${JSON.stringify(backup.id)}+'"]');if(b)break;await new Promise(r=>setTimeout(r,50));}if(!b)throw Error('Cópia não apareceu após reabrir');b.click();for(let i=0;i<150;i++){const p=JSON.parse(document.querySelector('#json').value);if(p.name===${JSON.stringify(draft)}){const a=await SGDesktopRecovery.read('template',${JSON.stringify(backup.id)});return a.sha256===${JSON.stringify(backup.sha256)}&&p.rpg.maxHp===100;}await new Promise(r=>setTimeout(r,50));}return false;})()`);
  result.recoveryId=backup.id;result.recoverySha256=backup.sha256;
  if(!result.packaged||!result.workshop||!result.creative||result.models!==13||!result.rpg||!result.recovery)throw Error('Interface instalada incompleta');
  fs.mkdirSync(path.dirname(report),{recursive:true});
  fs.writeFileSync(path.join(path.dirname(report),'studio-installed.png'),(await child.webContents.capturePage()).toPNG());
  result.ok=true;
 }catch(e){result.ok=false;result.error=String(e);}
 try{fs.writeFileSync(report,JSON.stringify(result,null,2));}catch(e){console.error(e);app.exit(2);return;}
 app.exit(result.ok?0:1);
}
async function neuralSmoke(report){
 const out={ok:false,version:app.getVersion(),packaged:app.isPackaged,userData:app.getPath("userData")};
 const w=new BrowserWindow({show:false,width:1000,height:800,webPreferences:{...prefs,backgroundThrottling:false}});
 try{
  await w.loadFile(file);
  out.ui=await w.webContents.executeJavaScript(`(async()=>{const sleep=()=>new Promise(r=>setTimeout(r,25));document.querySelector('[data-tab=creative]').click();
   const set=(id,v)=>{const e=document.querySelector('#'+id);e.value=v;e.dispatchEvent(new Event('change'))};
   const run=async()=>{document.querySelector('#sgcRun').click();for(let i=0;i<300;i++){await sleep();if(!document.querySelector('#sgcRun').disabled)return document.querySelector('#sgcStatus').textContent}throw Error('time out')};
   set('sgcTheme','archive');set('sgcSeed','1');set('sgcDifficulty','short');set('sgcBudget','1500');set('sgcTime','60');
   const base=await run();if(!base.includes('alternativas verificadas')||base.includes('CAIN MLP:'))throw Error('baseline');
   set('sgcPlanner','adaptive');const good=await run();if(!good.includes('CAIN MLP:'))throw Error('missing native MLP receipt');
   set('sgcTime','3');const bad=await run();if(!bad.includes('CAIN MLP:'))throw Error('missing native abstention');
   return{base,good,bad};})()`);
  const dir=path.join(app.getPath("userData"),"cain-r24-neural-v2");
  const files=fs.readdirSync(dir).filter(x=>x.endsWith(".json"));if(files.length!==1)throw Error("isolated state count");
  const state=JSON.parse(fs.readFileSync(path.join(dir,files[0])));
  if(state.ledger.length!==2||state.snapshot.state.functionalGuard!==null)throw Error("cold-start invalid");
  out.samples=state.ledger.length;out.classes=[state.ledger.filter(r=>r.event.y===0).length,state.ledger.filter(r=>r.event.y===1).length];out.weights=state.snapshot.initial_sha;out.snapshot=state.snapshot.sha;
  if(out.classes[0]!==1||out.classes[1]!==1)throw Error("both native outcomes required");
  out.ok=true;
 }catch(e){out.error=String(e)}finally{fs.writeFileSync(report,JSON.stringify(out,null,2));app.exit(out.ok?0:1);}
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(async()=>{
  setupRecovery();setupNeural();
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Studio Games',submenu:[{label:'Verificar atualizações',click:()=>checkUpdate(true)},{role:'quit',label:'Sair'}]},{label:'Visualização',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]}]));
  const neural=process.argv.find(a=>a.startsWith('--studio-neural-report='));
  if(neural){const report=neural.slice('--studio-neural-report='.length);if(!path.isAbsolute(report)||!process.argv.some(a=>a.startsWith('--user-data-dir='))){app.exit(2);return;}return neuralSmoke(report);}
  const smoke=process.argv.find(a=>a.startsWith('--studio-smoke-report='));
  if(smoke){const report=smoke.slice('--studio-smoke-report='.length);if(!path.isAbsolute(report)){app.exit(2);return;}return installedSmoke(report);}await create();setTimeout(()=>checkUpdate(false),3000);
 }).catch(e=>{console.error(e);app.exit(1);});
 app.on('activate',()=>{if(!win)create().catch(e=>console.error(e));});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
}
