// The few things the window may ask the program for: recent projects and the ASIO engine. GPL-3.0-only.
const { contextBridge, ipcRenderer, webUtils } = require('electron');
ipcRenderer.on('engine-port', (e) => window.postMessage('drizzle-port', '*', e.ports));
contextBridge.exposeInMainWorld('DrizzlePC', {
  recent: () => ipcRenderer.invoke('recent:list'), read: (p) => ipcRenderer.invoke('recent:read', p), opened: (file) => ipcRenderer.invoke('recent:add', webUtils.getPathForFile(file)),
  drivers: () => ipcRenderer.invoke('audio:list'), stat: () => ipcRenderer.invoke('audio:stat'), engine: (v) => ipcRenderer.invoke('audio:open', v), gone: (f) => { ipcRenderer.on('engine-gone', () => f()); }
});
