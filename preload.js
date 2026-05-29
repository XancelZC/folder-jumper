const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  loadFolders: () => ipcRenderer.invoke('load-folders'),
  saveFolders: (folders) => ipcRenderer.invoke('save-folders', folders),
  openFolder: (p) => ipcRenderer.invoke('open-folder', p),
  getClipboard: () => ipcRenderer.invoke('get-clipboard'),
  checkExists: (p) => ipcRenderer.invoke('check-exists', p),
  minimize: () => ipcRenderer.invoke('window-minimize'),
  close: () => ipcRenderer.invoke('window-close'),
  onAddFromClipboard: (cb) => ipcRenderer.on('add-from-clipboard', (_, text) => cb(text))
})
