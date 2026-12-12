import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
  app,
  BrowserWindow,
  clipboard,
  ClipboardItem,
  dialog,
  ipcMain,
  nativeImage,
  net,
  type IpcMainInvokeEvent
} from 'electron'
import { z } from 'zod'
import { autoUpdater } from 'electron-updater'
import type {
  AppInfo,
  HashAlgorithm,
  HttpRequestPayload,
  HttpResponseData,
  PickedFile,
  SaveFileRequest,
  SaveFileResult,
  TitleBarTheme
} from '../shared/ipc'

const ALGORITHMS: Record<HashAlgorithm, string> = {
  sha256: 'sha256',
  sha384: 'sha384',
  sha512: 'sha512'
}

const hashRequestSchema = z.object({
  token: z.string().regex(/^[0-9a-f-]{36}$/),
  algorithm: z.enum(['sha256', 'sha384', 'sha512'])
})

const fileFilterSchema = z.object({
  name: z.string().min(1).max(50),
  extensions: z.array(z.string().regex(/^[a-zA-Z0-9._-]+$/).max(16)).min(1).max(10)
})

const saveFileSchema = z.object({
  defaultName: z
    .string()
    .min(1)
    .max(120)
    // Windows forbids control characters in file names.
    // eslint-disable-next-line no-control-regex
    .regex(/^[^<>:"/\\|?*\u0000-\u001F]+$/),
  content: z.string().max(30_000_000),
  encoding: z.enum(['utf8', 'base64']),
  filters: z.array(fileFilterSchema).max(5).optional()
})

const titleBarThemeSchema = z.enum(['dark', 'light'])

const httpRequestSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']),
  url: z.string().url().max(2048),
  headers: z
    .array(
      z.object({
        name: z.string().regex(/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/).max(120),
        value: z.string().max(4000)
      })
    )
    .max(50),
  body: z.string().max(1_000_000).optional()
})

export function registerIpcHandlers(getMainWindow: () => BrowserWindow | null): () => void {
  const fileTokens = new Map<string, { path: string; name: string }>()

  if (app.isPackaged) {
    autoUpdater.autoDownload = false
    const sendStatus = (payload: Record<string, unknown>) => {
      const window = getMainWindow()
      if (window && !window.isDestroyed()) window.webContents.send('update:status', payload)
    }
    autoUpdater.on('checking-for-update', () => sendStatus({ state: 'checking' }))
    autoUpdater.on('update-available', (info) => sendStatus({ state: 'available', version: info.version }))
    autoUpdater.on('update-not-available', () => sendStatus({ state: 'not-available' }))
    autoUpdater.on('download-progress', (progress) =>
      sendStatus({ state: 'downloading', percent: Math.round(progress.percent) })
    )
    autoUpdater.on('update-downloaded', () => sendStatus({ state: 'downloaded' }))
    autoUpdater.on('error', (error) => sendStatus({ state: 'error', message: error.message }))
  }

  function assertTrustedSender(event: IpcMainInvokeEvent): void {
    const window = getMainWindow()
    if (!window || window.isDestroyed() || event.sender !== window.webContents) {
      throw new Error('Unauthorized IPC sender')
    }
  }

  ipcMain.handle('app:info', (event): AppInfo => {
    assertTrustedSender(event)
    return {
      version: app.getVersion(),
      electronVersion: process.versions.electron,
      platform: process.platform,
      arch: process.arch,
      isPackaged: app.isPackaged,
      appLocale: app.getLocale()
    }
  })

  ipcMain.handle('file:pick', async (event): Promise<PickedFile | null> => {
    assertTrustedSender(event)
    const window = getMainWindow()
    if (!window) return null

    const result = await dialog.showOpenDialog(window, {
      title: 'Select a file to hash',
      properties: ['openFile']
    })

    if (result.canceled || result.filePaths.length === 0) return null
    const filePath = result.filePaths[0]
    if (!filePath) return null

    const fileStat = await stat(filePath)
    if (!fileStat.isFile()) throw new Error('The selected item is not a file.')

    if (fileTokens.size >= 20) {
      const oldest = fileTokens.keys().next().value
      if (oldest) fileTokens.delete(oldest)
    }

    const token = randomUUID()
    const name = basename(filePath)
    fileTokens.set(token, { path: filePath, name })
    return { token, name, size: fileStat.size }
  })

  ipcMain.handle(
    'file:hash',
    async (event, payload: unknown): Promise<string> => {
      assertTrustedSender(event)
      const { token, algorithm } = hashRequestSchema.parse(payload)
      const file = fileTokens.get(token)
      if (!file) throw new Error('The selected file has expired. Select it again.')
      const nodeAlgorithm = ALGORITHMS[algorithm]

      return await new Promise<string>((resolve, reject) => {
        const hash = createHash(nodeAlgorithm)
        const stream = createReadStream(file.path)
        stream.on('error', (error) => reject(error))
        stream.on('data', (chunk) => hash.update(chunk))
        stream.on('end', () => resolve(hash.digest('hex')))
      })
    }
  )

  ipcMain.handle(
    'file:save',
    async (event, payload: unknown): Promise<SaveFileResult> => {
      assertTrustedSender(event)
      const request: SaveFileRequest = saveFileSchema.parse(payload)
      const window = getMainWindow()
      if (!window) throw new Error('The application window is unavailable.')

      const result = await dialog.showSaveDialog(window, {
        title: 'Save file',
        defaultPath: join(app.getPath('downloads'), request.defaultName),
        filters: request.filters
      })

      if (result.canceled || !result.filePath) return { canceled: true }

      if (request.encoding === 'base64') {
        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(request.content)) {
          throw new Error('The file payload is not valid Base64 data.')
        }
        await writeFile(result.filePath, Buffer.from(request.content, 'base64'))
      } else {
        await writeFile(result.filePath, request.content, 'utf8')
      }

      return { canceled: false, fileName: basename(result.filePath) }
    }
  )

  ipcMain.handle('clipboard:write', async (event, text: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const value = z.string().max(1_000_000).parse(text)
    await clipboard.writeText(value)
    return true
  })

  ipcMain.handle('clipboard:write-image', async (event, dataUrl: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const value = z
      .string()
      .max(20_000_000)
      .regex(/^data:image\/png;base64,[A-Za-z0-9+/]*={0,2}$/)
      .parse(dataUrl)
    const image = nativeImage.createFromDataURL(value)
    if (image.isEmpty()) throw new Error('The QR image could not be read.')
    const png = image.toPNG()
    const blob = new Blob([new Uint8Array(png)], { type: 'image/png' })
    await clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  })

  ipcMain.handle('http:request', async (event, payload: unknown): Promise<HttpResponseData> => {
    assertTrustedSender(event)
    const request: HttpRequestPayload = httpRequestSchema.parse(payload)
    const url = new URL(request.url)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Only http and https URLs are supported.')
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20_000)
    const started = Date.now()
    try {
      const headers = new Headers()
      for (const header of request.headers) {
        if (header.name.trim()) headers.set(header.name, header.value)
      }
      const response = await net.fetch(url.toString(), {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        signal: controller.signal,
        redirect: 'follow'
      })
      const buffer = await response.arrayBuffer()
      const body = new TextDecoder().decode(buffer.slice(0, 2_000_000))
      const responseHeaders: { name: string; value: string }[] = []
      response.headers.forEach((value, name) => responseHeaders.push({ name, value }))
      return {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body,
        timeMs: Date.now() - started,
        size: buffer.byteLength,
        contentType: response.headers.get('content-type') ?? ''
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('The request timed out after 20 seconds.')
      }
      throw error
    } finally {
      clearTimeout(timer)
    }
  })

  ipcMain.handle('app:check-for-updates', async (event): Promise<boolean> => {
    assertTrustedSender(event)
    if (!app.isPackaged) throw new Error('Updates are available only in the packaged app.')
    await autoUpdater.checkForUpdates()
    return true
  })

  ipcMain.handle('app:download-update', async (event): Promise<boolean> => {
    assertTrustedSender(event)
    if (!app.isPackaged) throw new Error('Updates are available only in the packaged app.')
    await autoUpdater.downloadUpdate()
    return true
  })

  ipcMain.handle('app:quit-and-install', (event): boolean => {
    assertTrustedSender(event)
    if (!app.isPackaged) throw new Error('Updates are available only in the packaged app.')
    autoUpdater.quitAndInstall()
    return true
  })

  ipcMain.handle('window:titlebar-theme', (event, theme: unknown): boolean => {
    assertTrustedSender(event)
    const value: TitleBarTheme = titleBarThemeSchema.parse(theme)
    const window = getMainWindow()
    if (!window || window.isDestroyed()) return false
    window.setTitleBarOverlay({
      color: value === 'dark' ? '#050506' : '#F4F4F6',
      symbolColor: value === 'dark' ? '#FFFFFF' : '#09090B',
      height: 48
    })
    return true
  })

  ipcMain.handle('window:minimize', (event): void => {
    assertTrustedSender(event)
    getMainWindow()?.minimize()
  })
  ipcMain.handle('window:toggle-maximize', (event): void => {
    assertTrustedSender(event)
    const window = getMainWindow()
    if (!window) return
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
  })
  ipcMain.handle('window:close', (event): void => {
    assertTrustedSender(event)
    getMainWindow()?.close()
  })
  ipcMain.handle('window:is-maximized', (event): boolean => {
    assertTrustedSender(event)
    return getMainWindow()?.isMaximized() ?? false
  })

  return () => {
    const channels = [
      'app:info',
      'file:pick',
      'file:hash',
      'file:save',
      'clipboard:write',
      'clipboard:write-image',
      'window:titlebar-theme',
      'window:minimize',
      'window:toggle-maximize',
      'window:close',
      'window:is-maximized',
      'http:request',
      'app:check-for-updates',
      'app:download-update',
      'app:quit-and-install'
    ]
    for (const channel of channels) ipcMain.removeHandler(channel)
    fileTokens.clear()
  }
}
