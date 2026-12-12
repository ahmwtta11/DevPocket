import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Eye,
  File as FileIcon,
  FilePlus,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Play,
  RefreshCw,
  Save,
  Send,
  Settings2,
  Sparkles,
  Terminal,
  X
} from 'lucide-react'
import { StudioEditor, type StudioEditorHandle } from '@/components/studio/StudioEditor'
import { cn } from '@/lib/utils'
import type { StudioEntry, StudioGitStatus } from '../../shared/ipc'

interface OpenFile {
  path: string
  name: string
  content: string
  dirty: boolean
  binary: boolean
}

type AiProvider = 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom'

interface StudioSettings {
  fontSize: number
  tabSize: number
  lineWrap: boolean
  showLineNumbers: boolean
  autoSave: boolean
  shell: 'powershell' | 'cmd' | 'bash'
  pythonPath: string
  aiProvider: AiProvider
  aiKey: string
  aiBaseUrl: string
  aiModel: string
}

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta'

const AI_PROVIDERS: { id: AiProvider; label: string; baseUrl: string; models: string[] }[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini']
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    baseUrl: GEMINI_BASE,
    models: ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-1.5-pro']
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'google/gemini-flash-1.5']
  },
  { id: 'custom', label: 'Özel (OpenAI uyumlu)', baseUrl: 'https://api.openai.com/v1', models: [] }
]

interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

const SETTINGS_KEY = 'dp-studio-settings'

const DEFAULT_SETTINGS: StudioSettings = {
  fontSize: 14,
  tabSize: 2,
  lineWrap: true,
  showLineNumbers: true,
  autoSave: false,
  shell: 'powershell',
  pythonPath: 'python',
  aiProvider: 'openai',
  aiKey: '',
  aiBaseUrl: 'https://api.openai.com/v1',
  aiModel: 'gpt-4o-mini'
}

function loadSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<StudioSettings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

const ANSI_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-9;?]*[A-Za-z]`, 'g')
const stripAnsi = (value: string) => value.replace(ANSI_PATTERN, '').replace(/\r/g, '')
const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path
const dirName = (path: string) => path.split(/[\\/]/).slice(0, -1).join('\\')
const isHtml = (path: string) => /\.(html?|svg)$/i.test(path)
const isRunnable = (path: string) => /\.(py|js|mjs|cjs|ps1|sh)$/i.test(path)

type SidePanel = 'git' | 'ai' | 'settings' | null

export function StudioPage() {
  const api = window.devpocket.studio
  const [root, setRoot] = useState<string | null>(null)
  const [children, setChildren] = useState<Record<string, StudioEntry[]>>({})
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [files, setFiles] = useState<OpenFile[]>([])
  const [activePath, setActivePath] = useState<string | null>(null)
  const [settings, setSettings] = useState<StudioSettings>(loadSettings)
  const [side, setSide] = useState<SidePanel>(null)
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [terminalOutput, setTerminalOutput] = useState('')
  const [runOutput, setRunOutput] = useState('')
  const [outputTab, setOutputTab] = useState<'terminal' | 'output'>('terminal')
  const [terminalInput, setTerminalInput] = useState('')
  const [terminalCwd, setTerminalCwd] = useState('')
  const [git, setGit] = useState<StudioGitStatus | null>(null)
  const [commitMessage, setCommitMessage] = useState('')
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [aiInput, setAiInput] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [recentFiles, setRecentFiles] = useState<string[]>([])
  const [terminalHeight, setTerminalHeight] = useState(220)
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')
  const [allFiles, setAllFiles] = useState<string[]>([])
  const [menu, setMenu] = useState<{ x: number; y: number; entry: StudioEntry } | null>(null)

  const editorRef = useRef<StudioEditorHandle | null>(null)
  const terminalRef = useRef<number | null>(null)
  const runRef = useRef<number | null>(null)
  const terminalEndRef = useRef<HTMLPreElement | null>(null)
  const outputEndRef = useRef<HTMLPreElement | null>(null)
  const activeFile = useMemo(() => files.find((file) => file.path === activePath) ?? null, [files, activePath])
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const flash = useCallback((message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }, [])

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    const offData = api.onTerminalData((payload) => {
      if (payload.id !== terminalRef.current || !payload.data) return
      setTerminalOutput((prev) => prev + stripAnsi(payload.data ?? '').replace(/__DP_CWD_\d+__[^\n]*/g, ''))
    })
    const offExit = api.onTerminalExit((payload) => {
      if (payload.id !== terminalRef.current) return
      setTerminalOutput((prev) => `${prev}\n[terminal kapandı · kod ${payload.code ?? 0}]\n`)
      terminalRef.current = null
    })
    const offRunData = api.onRunData((payload) => {
      if (payload.id !== runRef.current || !payload.data) return
      setRunOutput((prev) => prev + stripAnsi(payload.data ?? ''))
    })
    const offRunDone = api.onRunDone((payload) => {
      if (payload.id !== runRef.current) return
      setRunOutput((prev) => `${prev}\n[çıkış kodu ${payload.code ?? 0}]\n`)
      runRef.current = null
    })
    return () => {
      offData()
      offExit()
      offRunData()
      offRunDone()
    }
  }, [api])

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ block: 'end' })
  }, [terminalOutput])

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ block: 'end' })
  }, [runOutput])

  useEffect(() => {
    return () => {
      if (terminalRef.current) void api.terminalKill(terminalRef.current)
    }
  }, [api])

  const refreshGit = useCallback(
    async (dir: string | null) => {
      if (!dir) {
        setGit(null)
        return
      }
      try {
        setGit(await api.gitStatus(dir))
      } catch {
        setGit(null)
      }
    },
    [api]
  )

  const loadDir = useCallback(
    async (dir: string) => {
      try {
        const entries = await api.readDir(dir)
        setChildren((prev) => ({ ...prev, [dir]: entries }))
        return entries
      } catch {
        flash('Klasör okunamadı')
        return []
      }
    },
    [api, flash]
  )

  const openFolder = useCallback(async () => {
    const folder = await api.openFolder()
    if (!folder) return
    setRoot(folder)
    setChildren({})
    setExpanded(new Set([folder]))
    await loadDir(folder)
    void refreshGit(folder)
    setTerminalCwd(folder)
    flash('Klasör açıldı')
  }, [api, loadDir, refreshGit, flash])

  const toggleFolder = useCallback(
    async (path: string) => {
      setExpanded((prev) => {
        const next = new Set(prev)
        if (next.has(path)) next.delete(path)
        else next.add(path)
        return next
      })
      if (!children[path]) await loadDir(path)
    },
    [children, loadDir]
  )

  const openFile = useCallback(
    async (path: string) => {
      setRecentFiles((prev) => [path, ...prev.filter((item) => item !== path)].slice(0, 8))
      const open = files.find((file) => file.path === path)
      if (open) {
        setActivePath(path)
        return
      }
      try {
        const result = await api.readFile(path)
        const file: OpenFile = {
          path,
          name: baseName(path),
          content: result.text ?? '',
          dirty: false,
          binary: Boolean(result.binary)
        }
        setFiles((prev) => [...prev, file])
        setActivePath(path)
        window.setTimeout(() => editorRef.current?.setDoc(file.content), 0)
      } catch {
        flash('Dosya açılamadı')
      }
    },
    [api, files, flash]
  )

  const saveFile = useCallback(
    async (file: OpenFile) => {
      await api.writeFile(file.path, file.content)
      setFiles((prev) => prev.map((item) => (item.path === file.path ? { ...item, dirty: false } : item)))
      void refreshGit(root)
    },
    [api, refreshGit, root]
  )

  const saveActive = useCallback(async () => {
    if (!activeFile) {
      flash('Kaydedilecek dosya yok')
      return
    }
    await saveFile(activeFile)
    flash(`${activeFile.name} kaydedildi`)
  }, [activeFile, saveFile, flash])

  const closeAllTabs = useCallback(() => {
    setFiles([])
    setActivePath(null)
  }, [])

  const reloadActive = useCallback(async () => {
    if (!activeFile) return flash('Açık dosya yok')
    try {
      const result = await api.readFile(activeFile.path)
      setFiles((prev) => prev.map((file) => (file.path === activeFile.path ? { ...file, content: result.text ?? '', dirty: false } : file)))
      editorRef.current?.setDoc(result.text ?? '')
      flash('Dosya yeniden yüklendi')
    } catch {
      flash('Dosya okunamadı')
    }
  }, [activeFile, api, flash])

  const closeTab = useCallback((path: string) => {
    setFiles((prev) => {
      const index = prev.findIndex((file) => file.path === path)
      const next = prev.filter((file) => file.path !== path)
      setActivePath((current) => {
        if (current !== path) return current
        const fallback = next[Math.max(0, index - 1)]
        return fallback ? fallback.path : null
      })
      return next
    })
  }, [])

  const handleChange = useCallback(
    (value: string) => {
      if (!activePath) return
      setFiles((prev) => prev.map((file) => (file.path === activePath ? { ...file, content: value, dirty: true } : file)))
      if (settingsRef.current.autoSave) {
        const file = files.find((item) => item.path === activePath)
        if (file) void api.writeFile(activePath, value)
      }
    },
    [activePath, api, files]
  )

  const runActive = useCallback(async () => {
    if (!activeFile) {
      flash('Açık dosya yok')
      return
    }
    if (isHtml(activeFile.path)) {
      await api.openPreview(activeFile.path)
      return
    }
    if (!isRunnable(activeFile.path)) {
      flash('Bu dosya türü çalıştırılamaz')
      return
    }
    if (activeFile.dirty) await saveFile(activeFile)
    setTerminalOpen(true)
    setOutputTab('output')
    setRunOutput((prev) => `${prev}\n$ ${baseName(activeFile.path)}\n`)
    const result = await api.runFile({
      filePath: activeFile.path,
      cwd: root ?? dirName(activeFile.path),
      pythonPath: settings.pythonPath
    })
    if (result.error) {
      setRunOutput((prev) => `${prev}[devstudio] ${result.error}\n`)
      flash(result.error)
      return
    }
    runRef.current = result.id ?? null
  }, [activeFile, api, root, saveFile, settings.pythonPath, flash])

  const ensureTerminal = useCallback(async () => {
    if (terminalRef.current) return terminalRef.current
    const info = await api.terminalStart({ cwd: root ?? undefined, shell: settings.shell })
    terminalRef.current = info.id
    setTerminalCwd(info.cwd)
    return info.id
  }, [api, root, settings.shell])

  const sendCommand = useCallback(async () => {
    const command = terminalInput.trim()
    if (!command) return
    const id = await ensureTerminal()
    setTerminalOutput((prev) => `${prev}${terminalCwd}> ${command}\n`)
    setTerminalInput('')
    await api.terminalInput(id, `${command}\r\n`)
    if (settings.shell === 'powershell') {
      window.setTimeout(async () => {
        const cwd = await api.terminalCwd(id)
        if (cwd) setTerminalCwd(cwd)
      }, 400)
    }
  }, [api, ensureTerminal, settings.shell, terminalCwd, terminalInput])

  const createEntry = useCallback(
    async (isDir: boolean) => {
      const target = root ?? (await api.openFolder())
      if (!target) return
      const name = window.prompt(isDir ? 'Klasör adı:' : 'Dosya adı:', isDir ? 'yeni-klasor' : 'yeni-dosya.txt')
      if (!name) return
      const path = `${target}\\${name}`
      await api.createEntry(path, isDir)
      await loadDir(target)
      setExpanded((prev) => new Set(prev).add(target))
      if (!isDir) await openFile(path)
      flash(`${name} oluşturuldu`)
    },
    [api, loadDir, openFile, root, flash]
  )

  const askAi = useCallback(
    async (kind: 'chat' | 'explain' | 'fix') => {
      const prompt =
        kind === 'chat'
          ? aiInput.trim()
          : kind === 'explain'
            ? 'Aşağıdaki kodu kısa maddelerle açıkla.'
            : 'Aşağıdaki koddaki hataları bul ve düzeltilmiş kodu ver.'
      if (!prompt) return
      if (!settings.aiKey) {
        flash('AI anahtarı yok. Ayarlar bölümüne gir.')
        setSide('settings')
        return
      }
      const selection = editorRef.current?.getSelection() ?? ''
      const context = activeFile
        ? `Dosya: ${activeFile.name}\n\n${(selection || activeFile.content).slice(0, 8000)}`
        : ''
      setChat((prev) => [...prev, { role: 'user', text: prompt }])
      setAiInput('')
      setAiBusy(true)
      const reply = await api.aiChat({
        messages: [
          {
            role: 'system',
            content: 'DevStudio içinde çalışan kod asistanısın. Kısa ve uygulanabilir cevap ver.'
          },
          { role: 'user', content: context ? `${prompt}\n\n${context}` : prompt }
        ],
        apiKey: settings.aiKey,
        baseUrl: settings.aiBaseUrl,
        model: settings.aiModel,
        provider: settings.aiProvider
      })
      setAiBusy(false)
      setChat((prev) => [
        ...prev,
        { role: 'assistant', text: reply.text ?? reply.message ?? 'AI cevap vermedi.' }
      ])
    },
    [activeFile, aiInput, api, settings.aiBaseUrl, settings.aiKey, settings.aiModel, settings.aiProvider, flash]
  )

  const walkFiles = useCallback(
    async (dir: string, out: string[] = [], depth = 0): Promise<string[]> => {
      if (depth > 6 || out.length > 1200) return out
      let entries: StudioEntry[] = []
      try {
        entries = await api.readDir(dir)
      } catch {
        return out
      }
      for (const entry of entries) {
        if (['node_modules', '.git', 'dist', 'out', 'release', '.next'].includes(entry.name)) continue
        if (entry.isDir) await walkFiles(entry.path, out, depth + 1)
        else out.push(entry.path)
      }
      return out
    },
    [api]
  )

  const saveAll = useCallback(async () => {
    const dirty = files.filter((file) => file.dirty)
    for (const file of dirty) await api.writeFile(file.path, file.content)
    setFiles((prev) => prev.map((file) => ({ ...file, dirty: false })))
    flash(dirty.length > 0 ? `${dirty.length} dosya kaydedildi` : 'Kaydedilecek değişiklik yok')
    void refreshGit(root)
  }, [api, files, flash, refreshGit, root])

  const formatJson = useCallback(() => {
    if (!activeFile) return flash('Açık dosya yok')
    try {
      const formatted = JSON.stringify(JSON.parse(activeFile.content), null, settings.tabSize)
      setFiles((prev) => prev.map((file) => (file.path === activeFile.path ? { ...file, content: formatted, dirty: true } : file)))
      editorRef.current?.setDoc(formatted)
      flash('JSON biçimlendirildi')
    } catch (error) {
      flash(`JSON geçersiz: ${(error as Error).message}`)
    }
  }, [activeFile, flash, settings.tabSize])

  const renameFile = useCallback(
    async (entry: StudioEntry) => {
      const name = window.prompt('Yeni ad:', entry.name)
      if (!name || name === entry.name) return
      const parent = dirName(entry.path)
      const target = `${parent}\\${name}`
      await api.renameEntry(entry.path, target)
      await loadDir(parent)
      setFiles((prev) =>
        prev.map((file) => (file.path === entry.path ? { ...file, path: target, name } : file))
      )
      setActivePath((current) => (current === entry.path ? target : current))
      flash('Yeniden adlandırıldı')
    },
    [api, loadDir, flash]
  )

  const deleteFile = useCallback(
    async (entry: StudioEntry) => {
      if (!window.confirm(`"${entry.name}" silinsin mi?`)) return
      await api.removeEntry(entry.path)
      setFiles((prev) => prev.filter((file) => file.path !== entry.path))
      setActivePath((current) => (current === entry.path ? null : current))
      await loadDir(dirName(entry.path))
      flash('Silindi')
    },
    [api, loadDir, flash]
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey
      if (mod && event.key.toLowerCase() === 'p' && !event.shiftKey) {
        event.preventDefault()
        setQuickOpen(true)
        setQuickQuery('')
        if (root) void walkFiles(root).then(setAllFiles)
      }
      if (mod && event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveAll()
      }
      if (mod && !event.shiftKey && event.key.toLowerCase() === 'w') {
        event.preventDefault()
        if (activePath) closeTab(activePath)
      }
      if (mod && event.key === '`') {
        event.preventDefault()
        setTerminalOpen((prev) => !prev)
        void ensureTerminal()
      }
      if (mod && event.key.toLowerCase() === 'g' && !event.shiftKey) {
        event.preventDefault()
        const line = window.prompt('Satıra git:', String(cursor.line))
        if (line) editorRef.current?.goToLine(Number(line))
      }
      if (event.key === 'Escape') {
        setQuickOpen(false)
        setMenu(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [root, saveAll, walkFiles])

  useEffect(() => {
    if (!root) {
      setAllFiles([])
      return
    }
    void walkFiles(root).then(setAllFiles)
  }, [root, walkFiles])

  const commit = useCallback(async () => {
    if (!root) return
    const result = await api.gitCommit(root, commitMessage)
    flash(result.message)
    if (result.ok) setCommitMessage('')
    void refreshGit(root)
  }, [api, commitMessage, flash, refreshGit, root])

  const renderTree = (dir: string, depth: number): React.ReactNode =>
    (children[dir] ?? []).map((entry) => {
      const open = expanded.has(entry.path)
      const isActive = entry.path === activePath
      return (
        <div key={entry.path}>
          <button
            type="button"
            onClick={() => (entry.isDir ? void toggleFolder(entry.path) : void openFile(entry.path))}
            onContextMenu={(event) => {
              event.preventDefault()
              setMenu({ x: event.clientX, y: event.clientY, entry })
            }}
            className={cn(
              'group flex h-7 w-full items-center gap-1.5 rounded-md pr-2 text-left text-[12px] transition-colors',
              isActive ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
            style={{ paddingLeft: 6 + depth * 12 }}
          >
            {entry.isDir ? (
              open ? (
                <ChevronDown size={11} className="shrink-0 text-muted/70" />
              ) : (
                <ChevronRight size={11} className="shrink-0 text-muted/70" />
              )
            ) : (
              <span className="w-[11px]" />
            )}
            <FileIcon size={12} className={cn('shrink-0', entry.isDir ? 'text-amber-200/60' : 'text-muted/60')} />
            <span className="truncate">{entry.name}</span>
            {files.find((file) => file.path === entry.path)?.dirty && (
              <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
            )}
          </button>
          {entry.isDir && open && <div>{renderTree(entry.path, depth + 1)}</div>}
        </div>
      )
    })

  return (
    <div className="relative flex h-full min-h-0 overflow-hidden">
      {/* Explorer */}
      <aside className="flex w-52 shrink-0 flex-col border-r border-line bg-surface/40">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted/70">Gezgin</span>
          <div className="flex items-center gap-0.5">
            <button type="button" onClick={() => void openFolder()} title="Klasör aç" className="rounded-md p-1 text-muted hover:bg-hover hover:text-ink">
              <FolderOpen size={13} />
            </button>
            <button type="button" onClick={() => void createEntry(false)} title="Yeni dosya" className="rounded-md p-1 text-muted hover:bg-hover hover:text-ink">
              <FilePlus size={13} />
            </button>
            <button type="button" onClick={() => void createEntry(true)} title="Yeni klasör" className="rounded-md p-1 text-muted hover:bg-hover hover:text-ink">
              <FolderPlus size={13} />
            </button>
            <button
              type="button"
              onClick={() => root && void loadDir(root)}
              title="Yenile"
              className="rounded-md p-1 text-muted hover:bg-hover hover:text-ink"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {root ? (
            <div>
              <div className="mb-1 truncate px-1 text-[10px] uppercase tracking-wide text-muted/60">{baseName(root)}</div>
              {renderTree(root, 0)}
            </div>
          ) : (
            <p className="px-2 py-3 text-[11.5px] leading-relaxed text-muted/70">
              Klasör aç ya da yeni dosya oluştur.
            </p>
          )}
          {recentFiles.length > 0 && (
            <div className="border-t border-line p-2">
              <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted/60">Son dosyalar</p>
              <div className="flex flex-col gap-0.5">
                {recentFiles.map((path) => (
                  <button
                    key={path}
                    type="button"
                    onClick={() => void openFile(path)}
                    className="truncate rounded-md px-1.5 py-1 text-left text-[10.5px] text-muted hover:bg-hover hover:text-ink"
                    title={path}
                  >
                    {baseName(path)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Editor column */}
      <div className="flex min-w-0 flex-1 flex-col bg-canvas">
        <div className="flex h-9 items-center gap-1 overflow-x-auto border-b border-line px-1.5">
          {files.length === 0 && <span className="px-2 text-[11.5px] text-muted/60">Dosya yok</span>}
          {files.map((file) => (
            <div
              key={file.path}
              className={cn(
                'group flex h-7 shrink-0 items-center gap-1.5 rounded-md pl-2 pr-1 text-[11.5px]',
                file.path === activePath ? 'bg-hover text-ink' : 'text-muted hover:bg-hover/70'
              )}
            >
              <button type="button" onClick={() => void openFile(file.path)} className="max-w-[140px] truncate">
                {file.name}
              </button>
              {file.dirty && <span className="h-1.5 w-1.5 rounded-full bg-ink" />}
              <button
                type="button"
                onClick={() => closeTab(file.path)}
                className="rounded p-0.5 text-muted/60 hover:bg-hover hover:text-ink"
                aria-label={`${file.name} kapat`}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex h-9 shrink-0 items-center gap-1 border-b border-line px-1.5">
          <button type="button" onClick={() => void saveActive()} title="Kaydet (Ctrl+S)" className="rounded-md p-1.5 text-muted hover:bg-hover hover:text-ink">
            <Save size={13} />
          </button>
          <button
            type="button"
            onClick={() => void saveAll()}
            title="Tümünü kaydet (Ctrl+Shift+S)"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Tümü
          </button>
          <button
            type="button"
            onClick={formatJson}
            title="JSON biçimlendir"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={() => void reloadActive()}
            title="Dosyayı diskten yeniden yükle"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Yenile
          </button>
          <button
            type="button"
            onClick={closeAllTabs}
            title="Tüm sekmeleri kapat"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Tümünü kapat
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickOpen(true)
              setQuickQuery('')
            }}
            title="Hızlı aç (Ctrl+P)"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Ara
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.openSearch()}
            title="Bul (Ctrl+F)"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Bul
          </button>
          <button
            type="button"
            onClick={() => {
              const line = window.prompt('Satıra git:', String(cursor.line))
              if (line) editorRef.current?.goToLine(Number(line))
            }}
            title="Satıra git (Ctrl+G)"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Satır
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.toggleLineComment()}
            title="Yorum satırı (Ctrl+/)"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            //
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.duplicateLine()}
            title="Satırı çoğalt"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Kopyala+
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.moveLineUp()}
            title="Satırı yukarı taşı"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.moveLineDown()}
            title="Satırı aşağı taşı"
            className="rounded-md px-1.5 py-1 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => void runActive()}
            title="Çalıştır (Ctrl+Enter)"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] text-muted hover:bg-hover hover:text-ink"
          >
            <Play size={13} /> Çalıştır
          </button>
          <button
            type="button"
            onClick={() => activeFile && isHtml(activeFile.path) && void api.openPreview(activeFile.path)}
            disabled={!activeFile || !isHtml(activeFile.path)}
            title="HTML önizleme"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] text-muted hover:bg-hover hover:text-ink disabled:opacity-40"
          >
            <Eye size={13} /> Önizleme
          </button>
          <button
            type="button"
            onClick={() => setSide(side === 'ai' ? null : 'ai')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px]',
              side === 'ai' ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
          >
            <Sparkles size={13} /> AI
          </button>
          <button
            type="button"
            onClick={() => setSide(side === 'git' ? null : 'git')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px]',
              side === 'git' ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
          >
            <GitBranch size={13} /> Git
          </button>
          <button
            type="button"
            onClick={() => setSettings((prev) => ({ ...prev, lineWrap: !prev.lineWrap }))}
            title="Kelime kaydırma"
            className={cn(
              'rounded-md px-1.5 py-1 text-[10.5px]',
              settings.lineWrap ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
          >
            Kaydır
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => {
              setTerminalOpen((prev) => !prev)
              void ensureTerminal()
            }}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px]',
              terminalOpen ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
            title="Terminal"
          >
                            <Terminal size={13} /> Terminal
          </button>
          <button
            type="button"
            onClick={() => setTerminalHeight((value) => (value === 220 ? 420 : value === 420 ? 620 : 220))}
            title="Terminal yüksekliğini değiştir"
            className="rounded px-1.5 py-0.5 text-[10px] text-muted hover:bg-hover hover:text-ink"
          >
            ⇕
          </button>
          <button
            type="button"
            onClick={() => setSide(side === 'settings' ? null : 'settings')}
            className={cn(
              'rounded-md p-1.5',
              side === 'settings' ? 'bg-hover text-ink' : 'text-muted hover:bg-hover hover:text-ink'
            )}
            title="Studio ayarları"
          >
            <Settings2 size={13} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {activeFile && !activeFile.binary ? (
            <StudioEditor
              ref={editorRef}
              fileName={activeFile.path}
              onChange={handleChange}
              onSave={() => void saveActive()}
              onRun={() => void runActive()}
              onCursorChange={(line, column) => setCursor({ line, column })}
              fontSize={settings.fontSize}
              tabSize={settings.tabSize}
              lineWrap={settings.lineWrap}
              showLineNumbers={settings.showLineNumbers}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-card text-muted">
                <Terminal size={20} />
              </div>
              <p className="text-[12.5px] text-muted">
                {activeFile?.binary ? 'Bu dosya ikili (binary). Düzenlenemez.' : 'Klasör aç ve bir dosya seç.'}
              </p>
            </div>
          )}
        </div>

        <div className="flex h-6 shrink-0 items-center justify-between gap-3 border-t border-line px-2 text-[10px] text-muted/60">
          <span className="truncate">{activeFile ? activeFile.path : 'Dosya seçilmedi'}</span>
          <span className="flex shrink-0 items-center gap-3">
            <span>
              {(activeFile?.content.trim() ? activeFile.content.trim().split(/\s+/).length : 0).toLocaleString('tr-TR')} kelime
            </span>
            <span>{(activeFile?.content.length ?? 0).toLocaleString('tr-TR')} karakter</span>
            <span>
              Satır {cursor.line}, Sütun {cursor.column}
            </span>
            <span className="uppercase tracking-wide">{settings.aiProvider}</span>
          </span>
        </div>

        {terminalOpen && (
          <div className="shrink-0 border-t border-line bg-[#08080a]" style={{ height: terminalHeight }}>
            <div className="flex h-7 items-center gap-1 border-b border-line px-2">
              <button
                type="button"
                onClick={() => setOutputTab('terminal')}
                className={cn(
                  'rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  outputTab === 'terminal' ? 'bg-hover text-ink' : 'text-muted/70 hover:text-ink'
                )}
              >
                Terminal
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('output')}
                className={cn(
                  'rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  outputTab === 'output' ? 'bg-hover text-ink' : 'text-muted/70 hover:text-ink'
                )}
              >
                Çıktı
              </button>
              <div className="flex-1" />
              <button
                type="button"
                onClick={() => {
                  setTerminalOutput('')
                  setRunOutput('')
                }}
                className="rounded px-1.5 py-0.5 text-[10.5px] text-muted hover:bg-hover hover:text-ink"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={() => setTerminalOpen(false)}
                className="rounded p-0.5 text-muted hover:bg-hover hover:text-ink"
                aria-label="Terminali kapat"
              >
                <X size={12} />
              </button>
            </div>
            {outputTab === 'terminal' ? (
              <>
                <pre className="h-[calc(100%-52px)] overflow-auto whitespace-pre-wrap break-words px-3 py-1.5 font-mono text-[11px] leading-relaxed text-[#cdcdd4]">
                  {terminalOutput || 'Terminal hazır. Komut yaz ve Enter’a bas.'}
                  <span ref={terminalEndRef} />
                </pre>
                <div className="flex h-8 items-center gap-2 border-t border-line px-3">
                  <span className="shrink-0 font-mono text-[10.5px] text-[#8fc7ff]">{terminalCwd ? `${terminalCwd}>` : 'PS>'}</span>
                  <input
                    value={terminalInput}
                    onChange={(event) => setTerminalInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void sendCommand()
                    }}
                    className="h-full flex-1 bg-transparent font-mono text-[11px] text-ink outline-none"
                    placeholder="Komut yaz…"
                  />
                </div>
              </>
            ) : (
              <pre className="h-[calc(100%-28px)] overflow-auto whitespace-pre-wrap break-words px-3 py-1.5 font-mono text-[11px] leading-relaxed text-[#cdcdd4]">
                {runOutput || 'Çıktı yok. Bir dosya çalıştır.'}
                <span ref={outputEndRef} />
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Side panel (overlay, keeps the editor wide) */}
      {side && (
        <aside className="absolute bottom-2 right-2 top-2 z-20 flex w-80 flex-col rounded-xl border border-line bg-card/95 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted/70">
              {side === 'git' ? 'Kaynak Denetimi' : side === 'ai' ? 'AI' : 'Ayarlar'}
            </span>
            <button type="button" onClick={() => setSide(null)} className="rounded p-0.5 text-muted hover:bg-hover hover:text-ink" aria-label="Paneli kapat">
              <X size={12} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2.5 text-[11.5px]">
            {side === 'git' && (
              <div className="flex flex-col gap-2">
                {!root && <p className="text-muted/70">Önce bir klasör aç.</p>}
                {root && git && !git.repo && (
                  <>
                    <p className="text-muted/70">Bu klasör bir Git deposu değil.</p>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.gitInit(root)
                        await refreshGit(root)
                      }}
                      className="rounded-md bg-ink px-2.5 py-1.5 text-[11.5px] font-medium text-canvas"
                    >
                      Git başlat
                    </button>
                  </>
                )}
                {root && git?.repo && (
                  <>
                    <div className="flex items-center gap-1.5 text-muted">
                      <GitBranch size={12} />
                      <span>{git.branch}</span>
                      <span className="text-muted/50">· {git.changes.length} değişiklik</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {git.changes.map((change) => (
                        <button
                          key={change.path}
                          type="button"
                          onClick={async () => {
                            if (change.staged) await api.gitUnstage(root, [change.path])
                            else await api.gitStage(root, [change.path])
                            await refreshGit(root)
                          }}
                          className={cn(
                            'flex items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-hover',
                            change.staged ? 'text-teal' : 'text-muted'
                          )}
                          title={change.staged ? 'Sahneden çıkar' : 'Sahneye ekle'}
                        >
                          <span className="w-4 shrink-0 font-mono text-[9.5px]">{change.code}</span>
                          <span className="truncate">{change.path}</span>
                        </button>
                      ))}
                      {git.changes.length === 0 && <p className="text-muted/60">Değişiklik yok.</p>}
                    </div>
                    <input
                      value={commitMessage}
                      onChange={(event) => setCommitMessage(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void commit()
                      }}
                      placeholder="Commit mesajı"
                      className="mt-1 h-8 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void commit()}
                      className="rounded-md bg-ink px-2.5 py-1.5 text-[11.5px] font-medium text-canvas"
                    >
                      Commit
                    </button>
                    <div className="mt-2 flex flex-col gap-0.5 border-t border-line pt-2 font-mono text-[10px] text-muted/60">
                      {git.commits.map((item) => (
                        <span key={item.hash} className="truncate">
                          {item.hash} {item.subject}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {side === 'ai' && (
              <div className="flex h-full flex-col gap-2">
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => void askAi('explain')} className="rounded-md border border-line px-2 py-1 text-[10.5px] hover:bg-hover">
                    Açıkla
                  </button>
                  <button type="button" onClick={() => void askAi('fix')} className="rounded-md border border-line px-2 py-1 text-[10.5px] hover:bg-hover">
                    Düzelt
                  </button>
                </div>
                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
                  {chat.map((message, index) => (
                    <div
                      key={index}
                      className={cn(
                        'whitespace-pre-wrap rounded-lg px-2 py-1.5 text-[11px] leading-relaxed',
                        message.role === 'user' ? 'bg-hover text-ink' : 'border border-line bg-surface text-muted'
                      )}
                    >
                      {message.text}
                      {message.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => editorRef.current?.replaceSelection(message.text)}
                          className="mt-1.5 block rounded border border-line px-1.5 py-0.5 text-[10px] hover:bg-hover"
                        >
                          Editöre ekle
                        </button>
                      )}
                    </div>
                  ))}
                  {aiBusy && <p className="text-[11px] text-muted/60">Düşünüyor…</p>}
                </div>
                <div className="flex gap-1">
                  <input
                    value={aiInput}
                    onChange={(event) => setAiInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void askAi('chat')
                    }}
                    placeholder="AI'a sor…"
                    className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void askAi('chat')}
                    className="rounded-md bg-ink px-2 text-canvas"
                    aria-label="Gönder"
                  >
                    <Send size={12} />
                  </button>
                </div>
              </div>
            )}

            {side === 'settings' && (
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center justify-between gap-2">
                  <span className="text-muted">Yazı boyutu</span>
                  <input
                    type="number"
                    min={10}
                    max={24}
                    value={settings.fontSize}
                    onChange={(event) => setSettings((prev) => ({ ...prev, fontSize: Number(event.target.value) || 13 }))}
                    className="h-7 w-16 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                  />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-muted">Sekme genişliği</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={settings.tabSize}
                    onChange={(event) => setSettings((prev) => ({ ...prev, tabSize: Number(event.target.value) || 2 }))}
                    className="h-7 w-16 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                  />
                </label>
                {[
                  ['lineWrap', 'Kelime kaydırma'],
                  ['showLineNumbers', 'Satır numaraları'],
                  ['autoSave', 'Otomatik kaydet']
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[key as keyof StudioSettings])}
                      onChange={(event) => setSettings((prev) => ({ ...prev, [key]: event.target.checked }))}
                      className="h-3.5 w-3.5 accent-white"
                    />
                  </label>
                ))}
                <label className="flex flex-col gap-1">
                  <span className="text-muted">Python komutu</span>
                  <input
                    value={settings.pythonPath}
                    onChange={(event) => setSettings((prev) => ({ ...prev, pythonPath: event.target.value }))}
                    className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-muted">Kabuk</span>
                  <select
                    value={settings.shell}
                    onChange={(event) => {
                      setSettings((prev) => ({ ...prev, shell: event.target.value as StudioSettings['shell'] }))
                      if (terminalRef.current) {
                        void api.terminalKill(terminalRef.current)
                        terminalRef.current = null
                        setTerminalOutput('')
                      }
                    }}
                    className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                  >
                    <option value="powershell">PowerShell</option>
                    <option value="cmd">CMD</option>
                    <option value="bash">Bash</option>
                  </select>
                </label>
                <div className="mt-1 border-t border-line pt-2">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/60">AI</p>
                  <label className="flex flex-col gap-1">
                    <span className="text-muted">AI sağlayıcı</span>
                    <select
                      value={settings.aiProvider}
                      onChange={(event) => {
                        const provider = event.target.value as AiProvider
                        const preset = AI_PROVIDERS.find((item) => item.id === provider)
                        setSettings((prev) => ({
                          ...prev,
                          aiProvider: provider,
                          aiBaseUrl: preset ? preset.baseUrl : prev.aiBaseUrl,
                          aiModel: preset && preset.models.length > 0 ? preset.models[0] : prev.aiModel
                        }))
                      }}
                      className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    >
                      {AI_PROVIDERS.map((provider) => (
                        <option key={provider.id} value={provider.id}>
                          {provider.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="mt-2 flex flex-col gap-1">
                    <span className="text-muted">API anahtarı</span>
                    <input
                      type="password"
                      value={settings.aiKey}
                      onChange={(event) => setSettings((prev) => ({ ...prev, aiKey: event.target.value }))}
                      placeholder="Anahtarı yapıştır…"
                      className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    />
                  </label>
                  <label className="mt-2 flex flex-col gap-1">
                    <span className="text-muted">Model</span>
                    <select
                      value={settings.aiModel}
                      onChange={(event) => setSettings((prev) => ({ ...prev, aiModel: event.target.value }))}
                      className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    >
                      {(AI_PROVIDERS.find((item) => item.id === settings.aiProvider)?.models ?? []).map(
                        (model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        )
                      )}
                      {settings.aiModel &&
                        !(AI_PROVIDERS.find((item) => item.id === settings.aiProvider)?.models ?? []).includes(
                          settings.aiModel
                        ) && <option value={settings.aiModel}>{settings.aiModel}</option>}
                    </select>
                  </label>
                  <label className="mt-2 flex flex-col gap-1">
                    <span className="text-muted">Model adı (elle)</span>
                    <input
                      value={settings.aiModel}
                      onChange={(event) => setSettings((prev) => ({ ...prev, aiModel: event.target.value }))}
                      className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    />
                  </label>
                  <label className="mt-2 flex flex-col gap-1">
                    <span className="text-muted">API adresi</span>
                    <input
                      value={settings.aiBaseUrl}
                      onChange={(event) => setSettings((prev) => ({ ...prev, aiBaseUrl: event.target.value }))}
                      className="h-7 rounded-md border border-line bg-surface px-2 text-[11.5px] outline-none"
                    />
                  </label>
                  <p className="mt-2 text-[10.5px] leading-relaxed text-muted/50">
                    Anahtar yalnızca bu bilgisayarda saklanır. Gemini seçilirse Google adresi kullanılır.
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {menu && (
        <div
          className="fixed z-50 w-44 overflow-hidden rounded-lg border border-line-strong bg-[#16161a] py-1 shadow-xl"
          style={{ top: menu.y, left: menu.x }}
        >
          <button
            type="button"
            onClick={() => {
              setMenu(null)
              void renameFile(menu.entry)
            }}
            className="block w-full px-3 py-1.5 text-left text-[11.5px] text-muted hover:bg-hover hover:text-ink"
          >
            Yeniden adlandır
          </button>
          <button
            type="button"
            onClick={() => {
              setMenu(null)
              void deleteFile(menu.entry)
            }}
            className="block w-full px-3 py-1.5 text-left text-[11.5px] text-red-300 hover:bg-hover"
          >
            Sil
          </button>
        </div>
      )}

      {quickOpen && (
        <div className="absolute inset-0 z-40 flex items-start justify-center bg-black/50 pt-20 backdrop-blur-sm" onClick={() => setQuickOpen(false)}>
          <div
            className="w-[520px] overflow-hidden rounded-xl border border-line-strong bg-[#101013] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <input
              autoFocus
              value={quickQuery}
              onChange={(event) => setQuickQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  const first = allFiles.find((path) =>
                    path.toLowerCase().includes(quickQuery.toLowerCase())
                  )
                  if (first) {
                    void openFile(first)
                    setQuickOpen(false)
                  }
                }
              }}
              placeholder="Dosya adı ara…"
              className="h-11 w-full border-b border-line bg-transparent px-3 text-[13px] text-ink outline-none"
            />
            <div className="max-h-72 overflow-y-auto p-1.5">
              {allFiles
                .filter((path) => path.toLowerCase().includes(quickQuery.toLowerCase()))
                .slice(0, 60)
                .map((path) => (
                  <button
                    key={path}
                    type="button"
                    onClick={() => {
                      void openFile(path)
                      setQuickOpen(false)
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-[11.5px] text-muted hover:bg-hover hover:text-ink"
                  >
                    <span className="truncate">{baseName(path)}</span>
                    <span className="shrink-0 truncate text-[10px] text-muted/50">
                      {root ? dirName(path).replace(root, '') : dirName(path)}
                    </span>
                  </button>
                ))}
              {allFiles.length === 0 && (
                <p className="px-2 py-3 text-[11.5px] text-muted/60">Klasör açık değil ya da dosya yok.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg border border-line-strong bg-[#16161a] px-3 py-1.5 text-[11.5px] text-ink shadow-lg">
          {notice}
        </div>
      )}
    </div>
  )
}
