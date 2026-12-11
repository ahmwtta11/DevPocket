import { useState } from 'react'
import { Braces, FolderTree, NotebookPen, Plus, Search, Trash2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '@/i18n'
import { formatNumber } from '@/lib/utils'
import {
  SHORTCUTS,
  countTreeNodes,
  filterShortcuts,
  inferJsonSchema,
  parseIndentedTree,
  renderTree,
  treeToCommands
} from '@/lib/productivityTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Textarea } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import { bi, FieldRow, Pane, ResultPane, TextPane, downloadText } from '@/components/tools/Workbench'

const APP_LABELS: Record<string, { en: string; tr: string }> = {
  vscode: { en: 'VS Code', tr: 'VS Code' },
  browser: { en: 'Browser', tr: 'Tarayıcı' },
  terminal: { en: 'Terminal', tr: 'Terminal' },
  windows: { en: 'Windows', tr: 'Windows' }
}

export function KeyboardShortcutsTool() {
  const { language } = useI18n()
  const [query, setQuery] = useState('')
  const [app, setApp] = useState('all')
  const entries = filterShortcuts(SHORTCUTS, query, app)

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <ChoiceChips
          ariaLabel="app"
          value={app}
          onChange={setApp}
          options={[
            { value: 'all', label: bi(language, 'All apps', 'Tüm uygulamalar') },
            ...Object.entries(APP_LABELS).map(([value, label]) => ({ value, label: bi(language, label.en, label.tr) }))
          ]}
        />
        <div className="relative w-full sm:max-w-[280px]">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={bi(language, 'Search shortcuts', 'Kısayol ara')} className="h-9 pl-8 text-[11.5px]" />
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <div key={entry.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[11.5px] text-ink">{bi(language, entry.en, entry.tr)}</p>
              <p className="text-[9px] uppercase tracking-[0.1em] text-muted/70">{bi(language, APP_LABELS[entry.app].en, APP_LABELS[entry.app].tr)}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {entry.keys.split('+').map((key) => (
                <kbd key={key} className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[9.5px] text-ink">{key}</kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
      {entries.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No shortcuts match.', 'Eşleşen kısayol yok.')}</p>}
    </div>
  )
}

export function MarkdownEditorTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('# DevPocket\n\nWrite **Markdown** on the left. The preview updates live.\n\n- Fast\n- Local\n- Private\n\n```ts\nconst answer = 42\n```\n\n[Open DevPocket](https://example.com)')
  const words = input.trim() ? input.trim().split(/\s+/).length : 0

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title="Markdown"
        icon={NotebookPen}
        value={input}
        onChange={setInput}
        rows={22}
        footer={<span>{formatNumber(words, language)} {bi(language, 'words', 'sözcük')}</span>}
        actions={<CopyButton value={input} showLabel={false} variant="ghost" size="sm" />}
      />
      <Pane
        title={bi(language, 'Preview', 'Önizleme')}
        icon={NotebookPen}
        actions={<Button variant="secondary" size="sm" onClick={() => downloadText('document.md', input, 'text/markdown')}>{bi(language, 'Download .md', '.md indir')}</Button>}
      >
        <article className="prose dp-markdown max-h-[560px] min-h-[420px] overflow-auto rounded-xl border border-line bg-surface/40 p-4 text-[12.5px] leading-relaxed text-ink">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{input}</ReactMarkdown>
        </article>
      </Pane>
    </div>
  )
}

export function JsonSchemaGeneratorTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('{\n  "id": 1,\n  "name": "Ada Lovelace",\n  "email": "ada@example.com",\n  "active": true,\n  "tags": ["math", "code"],\n  "profile": { "city": "Istanbul", "score": 9.5 }\n}')
  const [title, setTitle] = useState('User')
  const result = (() => {
    try {
      const parsed = JSON.parse(input)
      return { output: JSON.stringify(inferJsonSchema(parsed, title), null, 2), error: null as string | null }
    } catch (error) {
      return { output: '', error: error instanceof Error ? error.message : String(error) }
    }
  })()

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane title="JSON" icon={Braces} value={input} onChange={setInput} rows={20} />
      <Pane
        title="JSON Schema"
        icon={Braces}
        actions={<CopyButton value={result.output} showLabel={false} variant="ghost" size="sm" />}
      >
        <div className="mb-2">
          <FieldRow label={bi(language, 'Schema title', 'Şema başlığı')} value={title} onChange={setTitle} />
        </div>
        {result.error ? (
          <p className="rounded-lg bg-danger/8 p-2.5 text-[11px] text-danger">{result.error}</p>
        ) : (
          <pre className="min-h-[400px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[11px] leading-relaxed text-ink">{result.output}</pre>
        )}
      </Pane>
    </div>
  )
}

interface Note {
  id: string
  title: string
  body: string
  at: number
}

export function DeveloperNotesTool() {
  const { language } = useI18n()
  const [notes, setNotes] = useState<Note[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('devpocket-notes') ?? '[]') as Note[]
    } catch {
      return []
    }
  })
  const [activeId, setActiveId] = useState<string | null>(notes[0]?.id ?? null)
  const [query, setQuery] = useState('')
  const active = notes.find((note) => note.id === activeId) ?? null

  const persist = (next: Note[]) => {
    setNotes(next)
    try {
      localStorage.setItem('devpocket-notes', JSON.stringify(next))
    } catch {
      // Notes stay in memory if storage is full.
    }
  }

  const create = () => {
    const note: Note = { id: crypto.randomUUID(), title: bi(language, 'New note', 'Yeni not'), body: '', at: Date.now() }
    persist([note, ...notes])
    setActiveId(note.id)
  }

  const patch = (next: Partial<Note>) => {
    if (!active) return
    persist(notes.map((note) => (note.id === active.id ? { ...note, ...next, at: Date.now() } : note)))
  }

  const filtered = notes.filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)]">
      <Pane
        title={bi(language, 'Notes', 'Notlar')}
        icon={NotebookPen}
        actions={<Button variant="ghost" size="sm" onClick={create}><Plus size={13} />{bi(language, 'New', 'Yeni')}</Button>}
      >
        <div className="relative mb-2">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={bi(language, 'Search notes', 'Notlarda ara')} className="h-8 pl-8 text-[11px]" />
        </div>
        <div className="max-h-[460px] space-y-1 overflow-auto">
          {filtered.map((note) => (
            <div key={note.id} className={note.id === activeId ? 'group flex items-center gap-1 rounded-lg border border-accent/30 bg-accent/10 px-2 py-1.5' : 'group flex items-center gap-1 rounded-lg border border-line bg-surface/50 px-2 py-1.5'}>
              <button type="button" onClick={() => setActiveId(note.id)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-[11px] text-ink">{note.title || bi(language, 'Untitled', 'Adsız')}</p>
                <p className="truncate text-[9px] text-muted">{new Date(note.at).toLocaleDateString()}</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  persist(notes.filter((entry) => entry.id !== note.id))
                  if (activeId === note.id) setActiveId(null)
                }}
                aria-label="delete"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted/60 hover:text-danger"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-[10.5px] text-muted">{bi(language, 'No notes yet.', 'Henüz not yok.')}</p>}
        </div>
      </Pane>
      <Pane title={bi(language, 'Editor', 'Düzenleyici')} icon={NotebookPen}>
        {active ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <Input value={active.title} onChange={(event) => patch({ title: event.target.value })} className="h-9 text-[13px] font-medium" />
            <Textarea value={active.body} onChange={(event) => patch({ body: event.target.value })} placeholder={bi(language, 'Write in Markdown…', 'Markdown yaz…')} className="min-h-[180px] font-mono text-[11.5px]" />
            <div className="prose dp-markdown max-h-[260px] flex-1 overflow-auto rounded-xl border border-line bg-surface/40 p-3 text-[12px] leading-relaxed text-ink">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{active.body || bi(language, '*Nothing yet.*', '*Henüz bir şey yok.*')}</ReactMarkdown>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2">
            <p className="text-[11px] text-muted">{bi(language, 'Select a note or create a new one.', 'Bir not seç veya yeni oluştur.')}</p>
            <Button variant="primary" size="sm" onClick={create}><Plus size={13} />{bi(language, 'New note', 'Yeni not')}</Button>
          </div>
        )}
      </Pane>
    </div>
  )
}

export function ProjectStructureTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('src\n  main\n    index.ts\n    ipc.ts\n  renderer\n    components\n    pages\n  shared\n    ipc.ts\ntests\n  unit\n  e2e\npackage.json\nREADME.md')
  const roots = parseIndentedTree(input)
  const counts = countTreeNodes(roots)
  const tree = renderTree(roots)
  const commands = treeToCommands(roots)

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <TextPane
        title={bi(language, 'Indented list', 'Girintili liste')}
        icon={FolderTree}
        value={input}
        onChange={setInput}
        rows={20}
        placeholder={'src\n  main.ts\n  tools\n    json.ts'}
        footer={<span>{bi(language, 'Folders', 'Klasör')}: {counts.folders} · {bi(language, 'Files', 'Dosya')}: {counts.files}</span>}
      />
      <Pane title={bi(language, 'Tree', 'Ağaç')} icon={FolderTree} actions={<CopyButton value={tree} showLabel={false} variant="ghost" size="sm" />}>
        <ResultPane title="" icon={FolderTree} value={tree} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label={bi(language, 'Folders', 'Klasör')} value={counts.folders} accent />
          <Stat label={bi(language, 'Files', 'Dosya')} value={counts.files} />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <FieldLabel>{bi(language, 'Shell commands', 'Kabuk komutları')}</FieldLabel>
          <CopyButton value={commands} showLabel={false} variant="ghost" size="sm" />
        </div>
        <pre className="mt-1 max-h-[180px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[10px] leading-relaxed text-ink/80">{commands}</pre>
      </Pane>
    </div>
  )
}
