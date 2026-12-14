// Puntea sigură dintre interfață și procesul principal.
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gmn', {
  captureMode: process.argv.includes('--gmn-capture'),
  getState: () => ipcRenderer.invoke('state'),
  download: (url, format) => ipcRenderer.invoke('download', url, format),
  setPref: (key, value) => ipcRenderer.invoke('set-pref', key, value),
  chooseFolder: (kind) => ipcRenderer.invoke('choose-folder', kind),
  openFolder: (kind) => ipcRenderer.invoke('open-folder', kind),
  showFile: (file) => ipcRenderer.invoke('show-file', file),
  playFile: (file) => ipcRenderer.invoke('play-file', file),
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  getGuide: () => ipcRenderer.invoke('guide'),
  igStatus: () => ipcRenderer.invoke('ig-status'),
  igLogin: () => ipcRenderer.invoke('ig-login'),
  igLogout: () => ipcRenderer.invoke('ig-logout'),
  igProfile: (user, platform) => ipcRenderer.invoke('ig-profile', user, platform),
  igSection: (user, which, page, platform) => ipcRenderer.invoke('ig-section', user, which, page, platform),
  ttPlay: (id) => ipcRenderer.invoke('tt-play', id),
  igDownload: (ids, format) => ipcRenderer.invoke('ig-download', ids, format),
  igRead: (url) => ipcRenderer.invoke('ig-read', url),
  onEngine: (fn) => ipcRenderer.on('engine', (e, s) => fn(s)),
  onJob: (fn) => ipcRenderer.on('job', (e, s) => fn(s)),
});
