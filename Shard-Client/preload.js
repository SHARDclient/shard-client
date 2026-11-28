const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('api', {
  state: () => r.invoke('state'),
  save: p => r.invoke('save', p),
  login: () => r.invoke('login'),
  logout: () => r.invoke('logout'),
  play: () => r.invoke('play'),
  open: () => r.invoke('open'),
  logs: () => r.invoke('logs'),
  clearLogs: () => r.invoke('clearLogs'),
  on: f => r.on('ev', (_, c, d) => f(c, d))
});
