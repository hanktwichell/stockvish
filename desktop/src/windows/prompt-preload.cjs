const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', { get: () => ipcRenderer.invoke('prompt:get'), answer: v => ipcRenderer.send('prompt:answer', v) });
