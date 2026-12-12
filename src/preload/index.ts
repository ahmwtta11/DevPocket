import { contextBridge, ipcRenderer } from 'electron'
import type { DevPocketApi, StudioStreamPayload } from '../shared/ipc'

const api: DevPocketApi = {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  pickFile: () => ipcRenderer.invoke('file:pick'),
  hashFile: (token, algorithm) => ipcRenderer.invoke('file:hash', { token, algorithm }),
  saveFile: (request) => ipcRenderer.invoke('file:save', request),
  writeClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),
  writeClipboardImage: (dataUrl) => ipcRenderer.invoke('clipboard:write-image', dataUrl),
  setTitleBarTheme: (theme) => ipcRenderer.invoke('window:titlebar-theme', theme),
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
    onMaximizedChange: (callback) => {
      const listener = (_event: unknown, value: boolean) => callback(value)
      ipcRenderer.on('window:maximized', listener)
      return () => ipcRenderer.removeListener('window:maximized', listener)
    }
  },
  httpRequest: (payload) => ipcRenderer.invoke('http:request', payload),
  checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('app:download-update'),
  quitAndInstall: () => ipcRenderer.invoke('app:quit-and-install'),
  onUpdateStatus: (callback) => {
    const listener = (_event: unknown, payload: Record<string, unknown>) => callback(payload)
    ipcRenderer.on('update:status', listener)
    return () => ipcRenderer.removeListener('update:status', listener)
  },
  studio: {
    openFolder: () => ipcRenderer.invoke('studio:open-folder'),
    readDir: (path) => ipcRenderer.invoke('studio:read-dir', path),
    readFile: (path) => ipcRenderer.invoke('studio:read-file', path),
    writeFile: (path, content) => ipcRenderer.invoke('studio:write-file', path, content),
    createEntry: (path, isDir) => ipcRenderer.invoke('studio:create', path, isDir),
    renameEntry: (from, to) => ipcRenderer.invoke('studio:rename', from, to),
    removeEntry: (path) => ipcRenderer.invoke('studio:remove', path),
    openPreview: (path) => ipcRenderer.invoke('studio:preview', path),
    terminalStart: (options) => ipcRenderer.invoke('studio:terminal-start', options),
    terminalInput: (id, data) => ipcRenderer.invoke('studio:terminal-input', id, data),
    terminalCwd: (id) => ipcRenderer.invoke('studio:terminal-cwd', id),
    terminalKill: (id) => ipcRenderer.invoke('studio:terminal-kill', id),
    onTerminalData: (callback) => {
      const listener = (_event: unknown, payload: StudioStreamPayload) => callback(payload)
      ipcRenderer.on('studio:terminal-data', listener)
      return () => ipcRenderer.removeListener('studio:terminal-data', listener)
    },
    onTerminalExit: (callback) => {
      const listener = (_event: unknown, payload: StudioStreamPayload) => callback(payload)
      ipcRenderer.on('studio:terminal-exit', listener)
      return () => ipcRenderer.removeListener('studio:terminal-exit', listener)
    },
    runFile: (request) => ipcRenderer.invoke('studio:run', request),
    runStop: (id) => ipcRenderer.invoke('studio:run-stop', id),
    onRunData: (callback) => {
      const listener = (_event: unknown, payload: StudioStreamPayload) => callback(payload)
      ipcRenderer.on('studio:run-data', listener)
      return () => ipcRenderer.removeListener('studio:run-data', listener)
    },
    onRunDone: (callback) => {
      const listener = (_event: unknown, payload: StudioStreamPayload) => callback(payload)
      ipcRenderer.on('studio:run-done', listener)
      return () => ipcRenderer.removeListener('studio:run-done', listener)
    },
    gitStatus: (cwd) => ipcRenderer.invoke('studio:git-status', cwd),
    gitInit: (cwd) => ipcRenderer.invoke('studio:git-init', cwd),
    gitStage: (cwd, files) => ipcRenderer.invoke('studio:git-stage', cwd, files),
    gitUnstage: (cwd, files) => ipcRenderer.invoke('studio:git-unstage', cwd, files),
    gitCommit: (cwd, message) => ipcRenderer.invoke('studio:git-commit', cwd, message),
    aiChat: (request) => ipcRenderer.invoke('studio:ai-chat', request)
  }
}

contextBridge.exposeInMainWorld('devpocket', Object.freeze(api))
