const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  get: () => ipcRenderer.invoke('settings:get'),
  set: change => ipcRenderer.invoke('settings:set', change),
  folder: key => ipcRenderer.invoke('settings:folder', key),
});
