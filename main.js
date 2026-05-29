const { app, BrowserWindow, ipcMain, shell, Tray, Menu, clipboard, nativeImage } = require('electron')
const path = require('path')
const fs = require('fs')

let win = null
let tray = null

const DATA_FILE = path.join(app.getPath('userData'), 'folders.json')

function loadFolders() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
    }
  } catch {}
  return []
}

function saveFolders(folders) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
  fs.writeFileSync(DATA_FILE, JSON.stringify(folders, null, 2), 'utf-8')
}

// 加载托盘图标
function createTrayIcon() {
  const iconPath = path.join(__dirname, 'tray-icon.png')
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath)
  }
  // Fallback: 生成简单图标
  const size = 16
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 16 16">
    <rect x="1" y="4" width="14" height="11" rx="2" fill="#0071e3"/>
    <path d="M1 4V3a2 2 0 012-2h4l2 3H1z" fill="#409cff"/>
  </svg>`
  return nativeImage.createFromBuffer(
    Buffer.from(canvas), { width: size, height: size }
  )
}

function createWindow() {
  win = new BrowserWindow({
    width: 420,
    height: 560,
    minWidth: 360,
    minHeight: 400,
    frame: false,
    transparent: false,
    resizable: true,
    skipTaskbar: false,
    backgroundColor: '#f5f5f7',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.loadFile('index.html')
  win.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault()
      win.hide()
    }
  })
}

function createTray() {
  tray = new Tray(createTrayIcon())
  
  const contextMenu = Menu.buildFromTemplate([
    { label: '显示窗口', click: () => { win.show(); win.focus() } },
    { type: 'separator' },
    { label: '从剪贴板添加', click: () => {
      const text = clipboard.readText().trim()
      if (text) {
        win.webContents.send('add-from-clipboard', text)
      }
      win.show()
    }},
    { type: 'separator' },
    { label: '退出', click: () => {
      app.isQuitting = true
      app.quit()
    }}
  ])
  
  tray.setToolTip('文件夹跳转')
  tray.setContextMenu(contextMenu)
  tray.on('click', () => {
    win.show()
    win.focus()
  })
}

// IPC handlers
ipcMain.handle('load-folders', () => loadFolders())
ipcMain.handle('save-folders', (_, folders) => { saveFolders(folders); return true })
ipcMain.handle('open-folder', async (_, folderPath) => {
  try {
    const result = await shell.openPath(folderPath)
    return result === '' ? true : result
  } catch (err) {
    return err.message
  }
})
ipcMain.handle('get-clipboard', () => clipboard.readText().trim())
ipcMain.handle('check-exists', (_, p) => fs.existsSync(p))
ipcMain.handle('window-minimize', () => win.minimize())
ipcMain.handle('window-close', () => win.hide())

app.whenReady().then(() => {
  createWindow()
  createTray()
})

app.on('window-all-closed', (e) => {
  e.preventDefault()
})

app.on('activate', () => {
  if (win) win.show()
})

app.on('before-quit', () => {
  if (win) win.destroy()
})
