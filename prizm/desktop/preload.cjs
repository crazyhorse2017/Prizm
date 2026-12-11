// Prizm desktop - preload. The only bridge between the page and the main process: no Node, no paths.
const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, cb) {
  const listener = (_event, value) => cb(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('prizmDesktop', {
  platform: process.platform,
  saveProject: (bytes, options) => ipcRenderer.invoke('project:save', bytes, { saveAs: options?.saveAs === true }),
  takePendingProject: () => ipcRenderer.invoke('project:pending'),
  onMenuCommand: (cb) => subscribe('menu:command', cb),
  onProjectOpened: (cb) => subscribe('project:opened', cb),
});
