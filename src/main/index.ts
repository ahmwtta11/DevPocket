import { join } from 'node:path'
import { app, BrowserWindow, Menu, session, shell } from 'electron'
import { registerIpcHandlers } from './ipc'
import { registerStudioHandlers } from './studio'
import { initDiscordPresence, disposeDiscordPresence } from './discord'

const isDev = !app.isPackaged
const devServerUrl = process.env.ELECTRON_RENDERER_URL
let mainWindow: BrowserWindow | null = null
let disposeIpc: (() => void) | null = null
let disposeStudio: (() => void) | null = null

if (!app.isPackaged && process.env.DEVPOCKET_USER_DATA) {
  app.setPath('userData', process.env.DEVPOCKET_USER_DATA)
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })
}

function getIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(__dirname, '../../build/icon.png')
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    title: 'DevPocket',
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    backgroundColor: '#050506',
    autoHideMenuBar: true,
    icon: getIconPath(),
    frame: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !app.isPackaged,
      spellcheck: false
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('window:maximized', true)
  })
  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('window:maximized', false)
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:') {
        void shell.openExternal(url)
      }
    } catch {
      // Ignore invalid external URLs
    }
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const currentUrl = mainWindow?.webContents.getURL()
    if (url === currentUrl) return
    if (isDev && devServerUrl && url.startsWith(devServerUrl)) return
    if (!isDev && url.startsWith('file://')) return
    event.preventDefault()
  })
  mainWindow.webContents.on('will-attach-webview', (event) => {
    event.preventDefault()
  })

  if (isDev && devServerUrl) {
    void mainWindow.loadURL(devServerUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  disposeIpc = registerIpcHandlers(() => mainWindow)
  disposeStudio = registerStudioHandlers(() => mainWindow)
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.devpocket.app')
  Menu.setApplicationMenu(null)

  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false)
  })
  session.defaultSession.setPermissionCheckHandler(() => false)

  createWindow()
  initDiscordPresence()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  disposeDiscordPresence()
  disposeIpc?.()
  disposeIpc = null
  disposeStudio?.()
  disposeStudio = null
})
