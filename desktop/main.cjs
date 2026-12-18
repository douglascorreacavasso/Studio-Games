'use strict';
const {app,BrowserWindow,Menu,dialog}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
let win=null;
const root=path.join(__dirname,'..'),file=path.join(root,'oficina.html'),models=path.join(root,'modelos.html'),icon=path.join(root,'assets','icon.png');
const prefs={contextIsolation:true,nodeIntegration:false,sandbox:true};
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
// Explicit QA mode for a clean installed executable. Test uses the same BrowserWindow paths and UI as regular startup.
async function installedSmoke(report){
 const result={version:app.getVersion(),packaged:app.isPackaged,userData:app.getPath('userData'),exe:app.getPath('exe')};
 try{
  await create();
  result.workshop=await win.webContents.executeJavaScript("Boolean(document.querySelector('#view') && document.querySelector('#tabs') && document.title)");
  const child=await createModels();
  result.models=await child.webContents.executeJavaScript("document.querySelectorAll('[data-template]').length");
  result.rpg=await child.webContents.executeJavaScript("document.querySelector('[data-template=quest]').click();document.querySelector('#rpgEnable').click();JSON.parse(document.querySelector('#json').value).rpg.maxHp===100");
  if(!result.packaged||!result.workshop||result.models!==13||!result.rpg)throw Error('Interface instalada incompleta');
  fs.mkdirSync(path.dirname(report),{recursive:true});
  fs.writeFileSync(path.join(path.dirname(report),'studio-installed.png'),(await child.webContents.capturePage()).toPNG());
  result.ok=true;
 }catch(e){result.ok=false;result.error=String(e);}
 try{fs.writeFileSync(report,JSON.stringify(result,null,2));}catch(e){console.error(e);app.exit(2);return;}
 app.exit(result.ok?0:1);
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(()=>{
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Studio Games',submenu:[{label:'Versão e atualizações',click:()=>dialog.showMessageBox({type:'info',title:'Atualizações',message:'Studio Games '+app.getVersion(),detail:'Canal de atualização automática ainda não configurado. Exporte seus projetos antes de instalar uma versão nova.'})},{role:'quit',label:'Sair'}]},{label:'Visualização',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]}]));
  const smoke=process.argv.find(a=>a.startsWith('--studio-smoke-report='));
  if(smoke){const report=smoke.slice('--studio-smoke-report='.length);if(!path.isAbsolute(report)){app.exit(2);return;}return installedSmoke(report);}return create();
 }).catch(e=>{console.error(e);app.exit(1);});
 app.on('activate',()=>{if(!win)create().catch(e=>console.error(e));});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
}
