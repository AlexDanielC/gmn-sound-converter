// Puntea sigură dintre interfață și procesul principal.
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gmn', {
  captureMode: process.argv.includes('--gmn-capture'),
  isMac: process.platform === 'darwin',
  openRelease: () => ipcRenderer.invoke('open-release'),
  onNewVersion: (fn) => ipcRenderer.on('new-version', (e, v) => fn(v)),
  getState: () => ipcRenderer.invoke('state'),
  queueState: () => ipcRenderer.invoke('queue-state'),
  queueAdd: (url, format) => ipcRenderer.invoke('queue-add', url, format),
  queueItems: (ids, format) => ipcRenderer.invoke('queue-items', ids, format),
  ytPlaylist: (url) => ipcRenderer.invoke('yt-playlist', url),
  queuePlaylist: (listId, ids, format) => ipcRenderer.invoke('queue-playlist', listId, ids, format),
  ytChannel: (text, tab, page) => ipcRenderer.invoke('yt-channel', text, tab, page),
  queueChannel: (text, ids, format) => ipcRenderer.invoke('queue-channel', text, ids, format),
  queueCancel: (id) => ipcRenderer.invoke('queue-cancel', id),
  queueCancelAll: () => ipcRenderer.invoke('queue-cancel-all'),
  historyClear: () => ipcRenderer.invoke('history-clear'),
  setPref: (key, value) => ipcRenderer.invoke('set-pref', key, value),
  chooseFolder: (kind) => ipcRenderer.invoke('choose-folder', kind),
  openFolder: (kind) => ipcRenderer.invoke('open-folder', kind),
  showFile: (file) => ipcRenderer.invoke('show-file', file),
  playFile: (file) => ipcRenderer.invoke('play-file', file),
  filesExist: (files) => ipcRenderer.invoke('files-exist', files),
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  getGuide: () => ipcRenderer.invoke('guide'),
  igStatus: () => ipcRenderer.invoke('ig-status'),
  igLogin: () => ipcRenderer.invoke('ig-login'),
  igLogout: () => ipcRenderer.invoke('ig-logout'),
  igProfile: (user, platform) => ipcRenderer.invoke('ig-profile', user, platform),
  igSection: (user, which, page, platform) => ipcRenderer.invoke('ig-section', user, which, page, platform),
  ttPlay: (id) => ipcRenderer.invoke('tt-play', id),
  igRead: (url) => ipcRenderer.invoke('ig-read', url),
  onEngine: (fn) => ipcRenderer.on('engine', (e, s) => fn(s)),
  onQueue: (fn) => ipcRenderer.on('queue', (e, j) => fn(j)),
});
