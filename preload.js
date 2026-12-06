'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('desk-info');
contextBridge.exposeInMainWorld('oholioDesktop', {
  version: info.version,
  platform: info.platform,
  downloadPage: info.downloadPage,
  store: {
    get: key => ipcRenderer.sendSync('store-get', String(key)),
    set: (key, value, now) => (now ? ipcRenderer.sendSync('store-set-sync', String(key), String(value)) : (ipcRenderer.send('store-set', String(key), String(value)), true)),
    del: key => ipcRenderer.send('store-del', String(key)),
  },
  showLibrary: () => ipcRenderer.send('show-library'),
  checkForUpdates: manual => ipcRenderer.send('check-updates', !!manual),
  installUpdate: () => ipcRenderer.send('install-update'),
  openExternal: url => ipcRenderer.send('open-external', String(url)),
  onUpdate: cb => { ipcRenderer.on('update', (e, u) => cb(u)); },
  onMenu: cb => { ipcRenderer.on('menu', (e, cmd) => cb(String(cmd))); },
  onStoreError: cb => { ipcRenderer.on('store-error', (e, msg) => cb(String(msg))); },
});
