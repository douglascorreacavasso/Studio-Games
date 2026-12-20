'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('SGDesktopRecovery',Object.freeze({
 save:(kind,data)=>ipcRenderer.invoke('sg:recovery:save',kind,data),
 list:kind=>ipcRenderer.invoke('sg:recovery:list',kind),
 read:(kind,id)=>ipcRenderer.invoke('sg:recovery:read',kind,id)
}));
