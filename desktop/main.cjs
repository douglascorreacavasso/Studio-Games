'use strict';
const {app,BrowserWindow,Menu,dialog,ipcMain,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
let win=null;
const root=path.join(__dirname,'..'),file=path.join(root,'oficina.html'),models=path.join(root,'modelos.html'),icon=path.join(root,'assets','icon.png');
const prefs={contextIsolation:true,nodeIntegration:false,sandbox:true,preload:path.join(__dirname,'preload.cjs')};
function setupRecovery(){const r=require('./recovery.cjs').recovery(path.join(app.getPath('userData'),'recovery-v1'));for(const name of ['save','list','read'])ipcMain.handle('sg:recovery:'+name,(event,kind,...args)=>{const expected=kind==='workspace'?file:kind==='template'?models:null;if(!expected||!event.senderFrame||event.senderFrame.parent||event.senderFrame.url!==pathToFileURL(expected).href)throw Error('Origem de recuperação inválida');return r[name](kind,...args);});}
async function createModels(){
 const child=new BrowserWindow({width:1180,height:850,parent:win,icon,webPreferences:prefs});
 child.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 child.webContents.on('will-navigate',(event,target)=>{event.preventDefault();if(target===pathToFileURL(file).href){child.close();win.focus();}});
 await child.loadFile(models);return child;
}
async function create(){
 win=comTopoDesktop({width:1440,height:900,minWidth:720,minHeight:560,title:'Studio Games',backgroundColor:'#101a23',icon,webPreferences:prefs});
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
  let child=await createModels();
  result.models=await child.webContents.executeJavaScript("document.querySelectorAll('[data-template]').length");
  result.rpg=await child.webContents.executeJavaScript("document.querySelector('[data-template=quest]').click();document.querySelector('#rpgEnable').click();JSON.parse(document.querySelector('#json').value).rpg.maxHp===100");
  const draft='Recuperação QA '+Date.now();
  const backup=await child.webContents.executeJavaScript(`(async()=>{document.querySelector('#name').value=${JSON.stringify(draft)};document.querySelector('#apply').click();for(let i=0;i<150;i++){const a=await SGDesktopRecovery.list('template'),hit=a.find(v=>v.valid&&v.name===${JSON.stringify(draft)});if(hit)return hit;await new Promise(r=>setTimeout(r,50));}throw Error('Cópia de recuperação não apareceu');})()`);
  child.close();child=await createModels();
  result.recovery=await child.webContents.executeJavaScript(`(async()=>{document.querySelector('#recoveryOpen').click();window.confirm=()=>true;let b;for(let i=0;i<150;i++){b=document.querySelector('[data-snapshot="'+${JSON.stringify(backup.id)}+'"]');if(b)break;await new Promise(r=>setTimeout(r,50));}if(!b)throw Error('Cópia não apareceu após reabrir');b.click();for(let i=0;i<150;i++){const p=JSON.parse(document.querySelector('#json').value);if(p.name===${JSON.stringify(draft)}){const a=await SGDesktopRecovery.read('template',${JSON.stringify(backup.id)});return a.sha256===${JSON.stringify(backup.sha256)}&&p.rpg.maxHp===100;}await new Promise(r=>setTimeout(r,50));}return false;})()`);
  result.recoveryId=backup.id;result.recoverySha256=backup.sha256;
  if(!result.packaged||!result.workshop||result.models!==13||!result.rpg||!result.recovery)throw Error('Interface instalada incompleta');
  fs.mkdirSync(path.dirname(report),{recursive:true});
  fs.writeFileSync(path.join(path.dirname(report),'studio-installed.png'),(await child.webContents.capturePage()).toPNG());
  result.ok=true;
 }catch(e){result.ok=false;result.error=String(e);}
 try{fs.writeFileSync(report,JSON.stringify(result,null,2));}catch(e){console.error(e);app.exit(2);return;}
 app.exit(result.ok?0:1);
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(async()=>{
  setupRecovery();
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Studio Games',submenu:[{label:'Verificar atualizações',click:()=>checkUpdate(true)},{role:'quit',label:'Sair'}]},{label:'Visualização',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]}]));
  const smoke=process.argv.find(a=>a.startsWith('--studio-smoke-report='));
  if(smoke){const report=smoke.slice('--studio-smoke-report='.length);if(!path.isAbsolute(report)){app.exit(2);return;}return installedSmoke(report);}await create();setTimeout(()=>checkUpdate(false),3000);
 }).catch(e=>{console.error(e);app.exit(1);});
 app.on('activate',()=>{if(!win)create().catch(e=>console.error(e));});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
}

// Controles nativos do Electron no Windows. O restante do cliente é do projeto.
function comTopoDesktop(options) {
  if (process.platform !== 'win32') return new BrowserWindow(options);
  const w = new BrowserWindow({...options,titleBarStyle:'hidden',
    titleBarOverlay:{color:'#00000000',symbolColor:'#f1f5fb',height:32}});
  const shape = () => {
    if (w.isDestroyed() || typeof w.setShape !== 'function' || w.isMinimized()) return;
    if (w.isMaximized() || w.isFullScreen()) { w.setShape([]); return; }
    const [width,height] = w.getSize();
    const radius = Math.min(14,Math.floor(width/2),Math.floor(height/2));
    const rows = [];
    for (let y=0; y<radius; ++y) {
      const x = Math.round(radius-Math.sqrt(radius*radius-(radius-y-.5)**2));
      rows.push({x,y,width:width-2*x,height:1});
    }
    rows.push({x:0,y:radius,width,height:height-radius});
    w.setShape(rows);
  };
  for (const event of ['resize','maximize','unmaximize','restore','enter-full-screen','leave-full-screen','ready-to-show']) w.on(event,shape);
  shape();
  w.webContents.on('dom-ready', () => {
    if (w.isDestroyed()) return;
    w.webContents.insertCSS(`
      @media screen {
        header {box-sizing:border-box!important;padding-right:max(148px,calc(100vw - env(titlebar-area-width, 100vw) - env(titlebar-area-x, 0px)))!important;
          -webkit-app-region:drag;app-region:drag;flex-wrap:wrap}
        header :is(button,a,input,select,textarea,label,nav,[onclick],[role=button],[tabindex],[contenteditable],canvas) {
          -webkit-app-region:no-drag;app-region:no-drag}
        html:fullscreen header {padding-right:initial!important}
      }`).catch(e=>console.warn('Topo da janela',e.message));
  });
  return w;
}
