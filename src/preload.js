// Puntea sigură dintre interfață și procesul principal.
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gmn', {
  captureMode: process.argv.includes('--gmn-capture'),
  getState: () => ipcRenderer.invoke('state'),
  downloadMp3: (url) => ipcRenderer.invoke('download-mp3', url),
  openFolder: (which) => ipcRenderer.invoke('open-folder', which),
  showFile: (file) => ipcRenderer.invoke('show-file', file),
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  onEngine: (fn) => ipcRenderer.on('engine', (e, s) => fn(s)),
  onJob: (fn) => ipcRenderer.on('job', (e, s) => fn(s)),
});
