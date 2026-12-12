import { execFile, spawn, type ChildProcess, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron'
import type {
  StudioAiReply,
  StudioAiRequest,
  StudioEntry,
  StudioFileContent,
  StudioGitStatus,
  StudioRunRequest,
  StudioRunResult,
  StudioTerminalInfo,
  StudioTerminalStart
} from '../shared/ipc'

const MAX_FILE_SIZE = 8 * 1024 * 1024

export function registerStudioHandlers(getMainWindow: () => BrowserWindow | null): () => void {
  const terminals = new Map<number, ChildProcessWithoutNullStreams>()
  const runners = new Map<number, ChildProcess>()
  let sequence = 0
  let previewWindow: BrowserWindow | null = null

  function assertTrustedSender(event: IpcMainInvokeEvent): void {
    const window = getMainWindow()
    if (!window || window.isDestroyed() || event.sender !== window.webContents) {
      throw new Error('Unauthorized IPC sender')
    }
  }

  function send(channel: string, payload: unknown): void {
    const window = getMainWindow()
    if (window && !window.isDestroyed()) window.webContents.send(channel, payload)
  }

  function runGit(cwd: string, args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
    return new Promise((resolve) => {
      execFile('git', args, { cwd, windowsHide: true, maxBuffer: 8 * 1024 * 1024 }, (error, stdout, stderr) => {
        const code = error ? (typeof error.code === 'number' ? error.code : 1) : 0
        resolve({ code, stdout: stdout ?? '', stderr: stderr ?? (error ? error.message : '') })
      })
    })
  }

  ipcMain.handle('studio:open-folder', async (event): Promise<string | null> => {
    assertTrustedSender(event)
    const window = getMainWindow()
    if (!window) return null
    const result = await dialog.showOpenDialog(window, {
      title: 'Klasör aç',
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0] ?? null
  })

  ipcMain.handle('studio:read-dir', async (event, dirPath: unknown): Promise<StudioEntry[]> => {
    assertTrustedSender(event)
    const target = String(dirPath)
    const entries = await readdir(target, { withFileTypes: true })
    return entries
      .filter((entry) => !entry.name.startsWith('.') || entry.name === '.gitignore')
      .map((entry) => ({
        name: entry.name,
        path: join(target, entry.name),
        isDir: entry.isDirectory()
      }))
      .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1))
  })

  ipcMain.handle('studio:read-file', async (event, filePath: unknown): Promise<StudioFileContent> => {
    assertTrustedSender(event)
    const buffer = await readFile(String(filePath))
    if (buffer.byteLength > MAX_FILE_SIZE) throw new Error('Dosya çok büyük.')
    if (buffer.includes(0)) return { binary: true, size: buffer.byteLength }
    return { text: buffer.toString('utf8'), size: buffer.byteLength }
  })

  ipcMain.handle('studio:write-file', async (event, filePath: unknown, content: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    await writeFile(String(filePath), String(content ?? ''), 'utf8')
    return true
  })

  ipcMain.handle('studio:create', async (event, targetPath: unknown, isDir: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const target = String(targetPath)
    if (isDir) await mkdir(target, { recursive: true })
    else {
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, '', { flag: 'wx' })
    }
    return true
  })

  ipcMain.handle('studio:rename', async (event, from: unknown, to: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    await rename(String(from), String(to))
    return true
  })

  ipcMain.handle('studio:remove', async (event, targetPath: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    await rm(String(targetPath), { recursive: true, force: true })
    return true
  })

  ipcMain.handle('studio:preview', async (event, filePath: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const path = String(filePath)
    if (!/\.(html?|svg)$/i.test(path)) throw new Error('Yalnızca HTML ve SVG önizlenebilir.')
    if (previewWindow && !previewWindow.isDestroyed()) previewWindow.close()
    previewWindow = new BrowserWindow({
      title: basename(path),
      width: 960,
      height: 760,
      backgroundColor: '#ffffff',
      autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
    })
    previewWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        void shell.openExternal(url)
      }
      return { action: 'deny' }
    })
    await previewWindow.loadFile(path)
    return true
  })

  ipcMain.handle('studio:terminal-start', async (event, options: unknown): Promise<StudioTerminalInfo> => {
    assertTrustedSender(event)
    const input = (options ?? {}) as StudioTerminalStart
    const id = ++sequence
    const cwd = input.cwd && input.cwd.length > 0 ? input.cwd : app.getPath('home')
    const shell = input.shell ?? 'powershell'
    const command = shell === 'cmd' ? 'cmd.exe' : shell === 'bash' ? 'bash.exe' : 'powershell.exe'
    const args = shell === 'cmd' ? [] : shell === 'bash' ? ['-i'] : ['-NoLogo', '-NoProfile', '-Command', '-']

    const child = spawn(command, args, { cwd, env: process.env, windowsHide: true })
    terminals.set(id, child)
    child.stdout.on('data', (chunk: Buffer) => send('studio:terminal-data', { id, data: chunk.toString() }))
    child.stderr.on('data', (chunk: Buffer) => send('studio:terminal-data', { id, data: chunk.toString() }))
    child.on('exit', (code) => {
      terminals.delete(id)
      send('studio:terminal-exit', { id, code: code ?? 0 })
    })
    child.on('error', (error) => send('studio:terminal-data', { id, data: `\r\n[terminal] ${error.message}\r\n` }))

    return { id, cwd, shell }
  })

  ipcMain.handle('studio:terminal-input', async (event, id: unknown, data: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const child = terminals.get(Number(id))
    if (!child) return false
    child.stdin.write(String(data))
    return true
  })

  ipcMain.handle('studio:terminal-cwd', async (event, id: unknown): Promise<string | null> => {
    assertTrustedSender(event)
    const child = terminals.get(Number(id))
    if (!child) return null
    return await new Promise<string | null>((resolve) => {
      const marker = `__DP_CWD_${Date.now()}__`
      const handler = (chunk: Buffer) => {
        const index = chunk.toString().indexOf(marker)
        if (index === -1) return
        child.stdout.off('data', handler)
        resolve(chunk.toString().slice(index + marker.length).split(/\r?\n/)[0]?.trim() || null)
      }
      child.stdout.on('data', handler)
      child.stdin.write(`Write-Output "${marker}$((Get-Location).Path)"\r\n`)
      setTimeout(() => {
        child.stdout.off('data', handler)
        resolve(null)
      }, 1200)
    })
  })

  ipcMain.handle('studio:terminal-kill', async (event, id: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const child = terminals.get(Number(id))
    if (!child) return false
    child.kill()
    terminals.delete(Number(id))
    return true
  })

  ipcMain.handle('studio:run', async (event, request: unknown): Promise<StudioRunResult> => {
    assertTrustedSender(event)
    const { filePath, cwd, pythonPath } = (request ?? {}) as StudioRunRequest
    if (!filePath) return { error: 'Dosya yolu yok.' }
    const ext = extname(filePath).toLowerCase()
    let command: string
    let args: string[] = []

    if (ext === '.py') {
      command = pythonPath && pythonPath.trim() ? pythonPath.trim() : 'python'
      args = [filePath]
    } else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      command = 'node'
      args = [filePath]
    } else if (ext === '.ps1') {
      command = 'powershell.exe'
      args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', filePath]
    } else if (ext === '.sh') {
      command = 'bash'
      args = [filePath]
    } else {
      return { error: 'Bu dosya türü çalıştırılamaz.' }
    }

    const id = ++sequence
    const child = spawn(command, args, { cwd: cwd || dirname(filePath), windowsHide: true })
    runners.set(id, child)
    child.stdout?.on('data', (chunk: Buffer) => send('studio:run-data', { id, data: chunk.toString() }))
    child.stderr?.on('data', (chunk: Buffer) => send('studio:run-data', { id, data: chunk.toString() }))
    child.on('error', (error) => send('studio:run-data', { id, data: `[hata] ${error.message}\r\n` }))
    child.on('exit', (code) => {
      runners.delete(id)
      send('studio:run-done', { id, code: code ?? 0 })
    })

    return { id, command: `${command} ${basename(filePath)}` }
  })

  ipcMain.handle('studio:run-stop', async (event, id: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const child = runners.get(Number(id))
    if (!child) return false
    child.kill()
    runners.delete(Number(id))
    return true
  })

  ipcMain.handle('studio:git-status', async (event, cwd: unknown): Promise<StudioGitStatus> => {
    assertTrustedSender(event)
    const dir = String(cwd ?? '')
    if (!dir) return { repo: false, branch: '', changes: [], commits: [], error: 'Klasör açık değil.' }

    const inside = await runGit(dir, ['rev-parse', '--is-inside-work-tree'])
    if (inside.code !== 0) return { repo: false, branch: '', changes: [], commits: [] }

    const branch = await runGit(dir, ['rev-parse', '--abbrev-ref', 'HEAD'])
    const status = await runGit(dir, ['status', '--porcelain=v1'])
    const log = await runGit(dir, ['log', '-5', '--pretty=%h|%s'])

    return {
      repo: true,
      branch: branch.stdout.trim() || 'HEAD',
      changes: status.stdout
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const code = line.slice(0, 2)
          return {
            code: code.trim() || '??',
            staged: code[0] !== ' ' && code[0] !== '?',
            path: line.slice(3).trim()
          }
        }),
      commits: log.stdout
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [hash = '', subject = ''] = line.split('|')
          return { hash, subject }
        })
    }
  })

  ipcMain.handle('studio:git-init', async (event, cwd: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const result = await runGit(String(cwd), ['init'])
    return result.code === 0
  })

  ipcMain.handle('studio:git-stage', async (event, cwd: unknown, files: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const list = Array.isArray(files) && files.length > 0 ? files.map(String) : ['.']
    const result = await runGit(String(cwd), ['add', '--', ...list])
    return result.code === 0
  })

  ipcMain.handle('studio:git-unstage', async (event, cwd: unknown, files: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    const list = Array.isArray(files) && files.length > 0 ? files.map(String) : ['.']
    const result = await runGit(String(cwd), ['reset', 'HEAD', '--', ...list])
    return result.code === 0
  })

  ipcMain.handle('studio:git-commit', async (event, cwd: unknown, message: unknown): Promise<{ ok: boolean; message: string }> => {
    assertTrustedSender(event)
    const text = String(message ?? '').trim().slice(0, 500)
    if (!text) return { ok: false, message: 'Commit mesajı gir.' }
    const result = await runGit(String(cwd), ['commit', '-m', text])
    return { ok: result.code === 0, message: result.code === 0 ? 'Commit oluşturuldu.' : result.stderr || 'Commit başarısız.' }
  })

  ipcMain.handle('studio:ai-chat', async (event, request: unknown): Promise<StudioAiReply> => {
    assertTrustedSender(event)
    const payload = (request ?? {}) as StudioAiRequest
    if (!payload.apiKey) return { error: 'no_key', message: 'AI anahtarı yok. Studio ayarlarına bir anahtar gir.' }
    const provider = payload.provider ?? 'openai'
    const baseUrl = (payload.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '')
    const model = payload.model || (provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini')

    if (provider === 'gemini') {
      const system = payload.messages.find((message) => message.role === 'system')?.content ?? ''
      const user = payload.messages
        .filter((message) => message.role === 'user')
        .map((message) => message.content)
        .join('\n\n')
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': payload.apiKey },
            body: JSON.stringify({
              systemInstruction: system ? { parts: [{ text: system }] } : undefined,
              contents: [{ role: 'user', parts: [{ text: user }] }]
            })
          }
        )
        const data = (await response.json().catch(() => ({}))) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[]
          error?: { message?: string }
        }
        if (!response.ok) {
          return { error: 'request_failed', message: data.error?.message ?? `HTTP ${response.status}` }
        }
        const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? ''
        return { text }
      } catch (error) {
        return { error: 'network', message: error instanceof Error ? error.message : 'Ağ hatası.' }
      }
    }

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${payload.apiKey}` },
        body: JSON.stringify({ model, messages: payload.messages.slice(-20), temperature: 0.2 })
      })
      const data = (await response.json().catch(() => ({}))) as {
        choices?: { message?: { content?: string } }[]
        error?: { message?: string }
      }
      if (!response.ok) {
        return { error: 'request_failed', message: data.error?.message ?? `HTTP ${response.status}` }
      }
      return { text: data.choices?.[0]?.message?.content ?? '' }
    } catch (error) {
      return { error: 'network', message: error instanceof Error ? error.message : 'Ağ hatası.' }
    }
  })

  return () => {
    const channels = [
      'studio:open-folder',
      'studio:read-dir',
      'studio:read-file',
      'studio:write-file',
      'studio:create',
      'studio:rename',
      'studio:remove',
      'studio:preview',
      'studio:terminal-start',
      'studio:terminal-input',
      'studio:terminal-cwd',
      'studio:terminal-kill',
      'studio:run',
      'studio:run-stop',
      'studio:git-status',
      'studio:git-init',
      'studio:git-stage',
      'studio:git-unstage',
      'studio:git-commit',
      'studio:ai-chat'
    ]
    for (const channel of channels) ipcMain.removeHandler(channel)
    terminals.forEach((child) => child.kill())
    terminals.clear()
    runners.forEach((child) => child.kill())
    runners.clear()
    if (previewWindow && !previewWindow.isDestroyed()) previewWindow.close()
  }
}
