import { contextBridge, ipcRenderer } from 'electron'
import type { DevPocketApi } from '../shared/ipc'

const api: DevPocketApi = {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  pickFile: () => ipcRenderer.invoke('file:pick'),
  hashFile: (token, algorithm) => ipcRenderer.invoke('file:hash', { token, algorithm }),
  saveFile: (request) => ipcRenderer.invoke('file:save', request),
  writeClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),
  writeClipboardImage: (dataUrl) => ipcRenderer.invoke('clipboard:write-image', dataUrl),
  setTitleBarTheme: (theme) => ipcRenderer.invoke('window:titlebar-theme', theme),
  httpRequest: (payload) => ipcRenderer.invoke('http:request', payload),
  checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('app:download-update'),
  quitAndInstall: () => ipcRenderer.invoke('app:quit-and-install'),
  onUpdateStatus: (callback) => {
    const listener = (_event: unknown, payload: Record<string, unknown>) => callback(payload)
    ipcRenderer.on('update:status', listener)
    return () => ipcRenderer.removeListener('update:status', listener)
  }
}

contextBridge.exposeInMainWorld('devpocket', Object.freeze(api))
