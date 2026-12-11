import { useMemo, useState } from 'react'
import {
  Code2,
  Container,
  FileText,
  GitBranch,
  Mail,
  NotebookPen,
  Package,
  Plus,
  Scale,
  Search,
  Sparkles,
  Tag,
  Trash2
} from 'lucide-react'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'
import { useI18n } from '@/i18n'
import { formatBytes } from '@/lib/utils'
import {
  GITIGNORE_ORDER,
  GITIGNORE_TEMPLATES,
  buildGitCommand,
  buildPackageJson,
  bumpSemVer,
  compareSemVer,
  generateChangelog,
  generateGitignore,
  generateLicense,
  parseEnv,
  parseSemVer,
  serializeEnv,
  type GitAction,
  type LicenseId,
  type PackageJsonOptions
} from '@/lib/devTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import {
  bi,
  CheckRow,
  FieldRow,
  Pane,
  PreviewFrame,
  ResultPane,
  TextPane,
  downloadText
} from '@/components/tools/Workbench'

interface Snippet {
  id: string
  title: string
  language: string
  code: string
  at: number
}

const SNIPPET_LANGUAGES = ['TypeScript', 'JavaScript', 'Python', 'Go', 'Rust', 'SQL', 'CSS', 'HTML', 'Shell', 'Other']

export function SnippetManagerTool() {
  const { t, language } = useI18n()
  const [items, setItems] = useState<Snippet[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('devpocket-snippets') ?? '[]') as Snippet[]
    } catch {
      return []
    }
  })
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [snippetLanguage, setSnippetLanguage] = useState('TypeScript')
  const [code, setCode] = useState('')

  const persist = (next: Snippet[]) => {
    setItems(next)
    try {
      localStorage.setItem('devpocket-snippets', JSON.stringify(next))
    } catch {
      // Keep the list in memory when storage is not available.
    }
  }

  const save = () => {
    if (!code.trim()) return
    persist([
      {
        id: crypto.randomUUID(),
        title: title.trim() || bi(language, 'Untitled snippet', 'Adsız parça'),
        language: snippetLanguage,
        code,
        at: Date.now()
      },
      ...items
    ])
    setTitle('')
    setCode('')
  }

  const filtered = items.filter((item) =>
    `${item.title} ${item.language} ${item.code}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'New snippet', 'Yeni parça')} icon={Plus}>
        <div className="space-y-2">
          <FieldRow label={bi(language, 'Title', 'Başlık')} value={title} onChange={setTitle} placeholder="debounce" />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Language', 'Dil')}
            <Select value={snippetLanguage} onChange={(event) => setSnippetLanguage(event.target.value)} className="mt-1 h-8 w-full text-[11px]">
              {SNIPPET_LANGUAGES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
          </label>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Code', 'Kod')}
            <Textarea value={code} onChange={(event) => setCode(event.target.value)} spellCheck={false} className="mt-1 min-h-[220px] font-mono text-[11.5px]" />
          </label>
          <Button variant="primary" size="md" fullWidth onClick={save} disabled={!code.trim()}>
            <Plus size={14} />
            {bi(language, 'Save snippet', 'Parçayı kaydet')}
          </Button>
          <p className="text-[10px] text-muted/70">{bi(language, 'Snippets stay in this app on this computer.', 'Parçalar bu bilgisayarda, bu uygulamada kalır.')}</p>
        </div>
      </Pane>
      <Pane
        title={`${filtered.length} ${bi(language, 'snippets', 'parça')}`}
        icon={Code2}
        actions={<CopyButton value={filtered.map((item) => `// ${item.title}\n${item.code}`).join('\n\n')} showLabel={false} variant="ghost" size="sm" />}
      >
        <div className="relative mb-2">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={bi(language, 'Search snippets', 'Parçalarda ara')} className="h-8 pl-8 text-[11px]" />
        </div>
        <div className="max-h-[500px] space-y-2 overflow-auto pr-1">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-xl border border-line bg-surface/50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-ink">{item.title}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">{item.language}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={item.code} showLabel={false} variant="ghost" size="sm" />
                  <button
                    type="button"
                    onClick={() => persist(items.filter((entry) => entry.id !== item.id))}
                    aria-label={t('common.delete')}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-danger"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <pre className="mt-2 max-h-[160px] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-canvas/50 p-2 font-mono text-[10.5px] leading-relaxed text-ink/80">
                {item.code}
              </pre>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No snippets yet.', 'Henüz parça yok.')}</p>}
        </div>
      </Pane>
    </div>
  )
}

export function GitignoreGeneratorTool() {
  const { language } = useI18n()
  const [selected, setSelected] = useState<string[]>(['Node', 'Environment', 'macOS', 'Windows'])
  const output = generateGitignore(selected)

  return (
    <div className="grid gap-3 xl:grid-cols-[320px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Templates', 'Şablonlar')} icon={FileText}>
        <div className="space-y-2">
          {GITIGNORE_ORDER.map((name) => (
            <CheckRow
              key={name}
              label={name.replace('_', ' ')}
              checked={selected.includes(name)}
              onChange={(checked) =>
                setSelected((current) => (checked ? [...current, name] : current.filter((item) => item !== name)))
              }
            />
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setSelected(GITIGNORE_ORDER)}>
            {bi(language, 'Select all', 'Tümünü seç')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
            {bi(language, 'Clear', 'Temizle')}
          </Button>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted/70">
          {bi(language, `${Object.keys(GITIGNORE_TEMPLATES).length} templates are included.`, `${Object.keys(GITIGNORE_TEMPLATES).length} şablon içerir.`)}
        </p>
      </Pane>
      <ResultPane
        title=".gitignore"
        icon={FileText}
        value={output}
        onDownload={() => downloadText('.gitignore', output)}
        footer={<span>{formatBytes(new Blob([output]).size, language)}</span>}
      />
    </div>
  )
}

export function ChangelogGeneratorTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('feat(api): add webhook payload generator\nfix: handle empty response body\nperf: cache parsed schema\ndocs: update README\nchore!: drop Node 18 support')
  const [version, setVersion] = useState('1.2.0')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const output = generateChangelog(input, version, date)

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title={bi(language, 'Commit messages', 'Commit mesajları')}
        icon={GitBranch}
        value={input}
        onChange={setInput}
        rows={18}
        placeholder="feat: add a new tool"
        footer={<span>{input.split('\n').filter(Boolean).length} {bi(language, 'commits', 'commit')}</span>}
      />
      <Pane title={bi(language, 'Changelog', 'Değişiklik günlüğü')} icon={NotebookPen} actions={<CopyButton value={output} showLabel={false} variant="ghost" size="sm" />}>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <FieldRow label={bi(language, 'Version', 'Sürüm')} value={version} onChange={setVersion} mono />
          <FieldRow label={bi(language, 'Date', 'Tarih')} value={date} onChange={setDate} mono />
        </div>
        <pre className="min-h-[380px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[11.5px] leading-relaxed text-ink">
          {output || bi(language, 'Add commit lines to build the changelog.', 'Değişiklik günlüğü için commit satırları ekle.')}
        </pre>
      </Pane>
    </div>
  )
}

export function DockerComposeFormatterTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('services:\n  web:\n    image: nginx:alpine\n    ports:\n      - "8080:80"\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: example')
  const parsed = useMemo(() => {
    try {
      const document = parseYaml(input)
      if (!document || typeof document !== 'object') return { error: bi(language, 'The document is empty.', 'Belge boş.'), output: '', services: [] as string[] }
      const services = Object.keys((document as Record<string, unknown>).services ?? {})
      return { error: null as string | null, output: stringifyYaml(document, { lineWidth: 0 }), services }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error), output: '', services: [] as string[] }
    }
  }, [input, language])

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title="compose.yml"
        icon={Container}
        value={input}
        onChange={setInput}
        rows={20}
        placeholder="services:\n  web:\n    image: nginx"
      />
      <ResultPane
        title={bi(language, 'Formatted YAML', 'Biçimlendirilmiş YAML')}
        icon={Container}
        value={parsed.output}
        error={parsed.error}
        onDownload={() => downloadText('docker-compose.yml', parsed.output)}
        footer={<span>{parsed.services.length} {bi(language, 'services', 'servis')}</span>}
      />
    </div>
  )
}

export function EnvEditorTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('# Local development\nAPI_URL=https://api.example.com\nAPI_KEY=secret-value\nDEBUG=true')
  const [mask, setMask] = useState(true)
  const entries = parseEnv(input)
  const output = serializeEnv(entries, mask)

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title=".env"
        icon={FileText}
        value={input}
        onChange={setInput}
        rows={18}
        placeholder="API_URL=https://example.com"
        footer={<span>{entries.length} {bi(language, 'keys', 'anahtar')}</span>}
      />
      <Pane title={bi(language, 'Values', 'Değerler')} icon={Sparkles} actions={<CopyButton value={output} showLabel={false} variant="ghost" size="sm" />}>
        <CheckRow label={bi(language, 'Mask secret values', 'Gizli değerleri maskele')} checked={mask} onChange={setMask} />
        <div className="mt-2 max-h-[300px] space-y-1 overflow-auto">
          {entries.map((entry) => (
            <div key={entry.key} className="rounded-lg border border-line bg-surface/50 px-2.5 py-1.5">
              {entry.comment && <p className="text-[9px] text-muted/60"># {entry.comment}</p>}
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-accent-strong">{entry.key}</span>
                <span className="max-w-[55%] truncate font-mono text-[11px] text-ink">{mask && /secret|token|pass|key/i.test(entry.key) ? '••••••' : entry.value}</span>
              </div>
            </div>
          ))}
          {entries.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No keys found.', 'Anahtar bulunamadı.')}</p>}
        </div>
        <pre className="mt-2 max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[10.5px] leading-relaxed text-ink/80">
          {output}
        </pre>
      </Pane>
    </div>
  )
}

const GIT_ACTIONS: GitAction[] = ['init', 'clone', 'status', 'add', 'commit', 'branch', 'checkout', 'merge', 'rebase', 'push', 'pull', 'log', 'stash', 'tag']

export function GitCommandGeneratorTool() {
  const { language } = useI18n()
  const [action, setAction] = useState<GitAction>('commit')
  const [target, setTarget] = useState('')
  const [message, setMessage] = useState('Add HTTP request builder')
  const command = buildGitCommand(action, target, message)

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Command options', 'Komut seçenekleri')} icon={GitBranch}>
        <div className="space-y-3">
          <div>
            <FieldLabel>{bi(language, 'Action', 'İşlem')}</FieldLabel>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {GIT_ACTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setAction(item)}
                  className={
                    item === action
                      ? 'rounded-md border border-accent/30 bg-accent/10 px-2 py-1 font-mono text-[10px] text-accent-strong'
                      : 'rounded-md border border-line bg-surface px-2 py-1 font-mono text-[10px] text-muted hover:text-ink'
                  }
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <FieldRow label={bi(language, 'Branch, path or URL', 'Dal, yol veya URL')} value={target} onChange={setTarget} placeholder="main" mono />
          <FieldRow label={bi(language, 'Message', 'Mesaj')} value={message} onChange={setMessage} placeholder="Describe the change" />
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(language, 'The command is shown for learning and copying. DevPocket never runs git.', 'Komut öğrenme ve kopyalama için gösterilir. DevPocket git komutu çalıştırmaz.')}
          </p>
        </div>
      </Pane>
      <ResultPane title={bi(language, 'Command', 'Komut')} icon={GitBranch} value={command} />
    </div>
  )
}

export function PackageJsonGeneratorTool() {
  const { language } = useI18n()
  const [options, setOptions] = useState<PackageJsonOptions>({
    name: 'my-project',
    version: '1.0.0',
    description: 'A small project',
    author: '',
    license: 'MIT',
    main: 'index.js',
    type: 'module',
    scripts: [
      { name: 'dev', command: 'vite' },
      { name: 'build', command: 'tsc && vite build' }
    ],
    keywords: [],
    private: true
  })
  const [keywordText, setKeywordText] = useState('')
  const output = useMemo(
    () => buildPackageJson({ ...options, keywords: keywordText.split(',').map((word) => word.trim()).filter(Boolean) }),
    [options, keywordText]
  )
  const patch = (next: Partial<PackageJsonOptions>) => setOptions((current) => ({ ...current, ...next }))

  return (
    <div className="grid gap-3 xl:grid-cols-[400px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Project details', 'Proje bilgileri')} icon={Package}>
        <div className="grid grid-cols-2 gap-2">
          <FieldRow label="name" value={options.name} onChange={(value) => patch({ name: value })} mono />
          <FieldRow label="version" value={options.version} onChange={(value) => patch({ version: value })} mono />
        </div>
        <div className="mt-2 space-y-2">
          <FieldRow label="description" value={options.description} onChange={(value) => patch({ description: value })} />
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label="author" value={options.author} onChange={(value) => patch({ author: value })} />
            <FieldRow label="license" value={options.license} onChange={(value) => patch({ license: value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label="main" value={options.main} onChange={(value) => patch({ main: value })} mono />
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              type
              <Select value={options.type} onChange={(event) => patch({ type: event.target.value as 'module' | 'commonjs' })} className="mt-1 h-8 w-full font-mono text-[11px]">
                <option value="module">module</option>
                <option value="commonjs">commonjs</option>
              </Select>
            </label>
          </div>
          <FieldRow label={bi(language, 'Keywords (comma separated)', 'Anahtar kelimeler (virgülle)')} value={keywordText} onChange={setKeywordText} />
          <CheckRow label={bi(language, 'Private package', 'Özel paket')} checked={options.private} onChange={(value) => patch({ private: value })} />
          <FieldLabel>scripts</FieldLabel>
          {options.scripts.map((script, index) => (
            <div key={index} className="flex gap-1.5">
              <Input
                value={script.name}
                onChange={(event) => {
                  const scripts = [...options.scripts]
                  scripts[index] = { ...script, name: event.target.value }
                  patch({ scripts })
                }}
                className="h-8 w-[100px] font-mono text-[11px]"
              />
              <Input
                value={script.command}
                onChange={(event) => {
                  const scripts = [...options.scripts]
                  scripts[index] = { ...script, command: event.target.value }
                  patch({ scripts })
                }}
                className="h-8 flex-1 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => patch({ scripts: options.scripts.filter((_, position) => position !== index) })}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-danger"
                aria-label="remove"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => patch({ scripts: [...options.scripts, { name: '', command: '' }] })}>
            <Plus size={12} />
            {bi(language, 'Add script', 'Betik ekle')}
          </Button>
        </div>
      </Pane>
      <ResultPane
        title="package.json"
        icon={Package}
        value={output}
        onDownload={() => downloadText('package.json', output, 'application/json')}
      />
    </div>
  )
}

export function SemverCalculatorTool() {
  const { language } = useI18n()
  const [version, setVersion] = useState('1.2.3')
  const [other, setOther] = useState('1.1.9')
  const parsed = parseSemVer(version)
  const comparison = compareSemVer(version, other)
  const bumps = ['major', 'minor', 'patch', 'premajor', 'preminor', 'prepatch', 'prerelease'] as const

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Pane title={bi(language, 'Version', 'Sürüm')} icon={Tag}>
        <div className="space-y-3">
          <FieldRow label="semver" value={version} onChange={setVersion} placeholder="1.2.3-beta.1" mono />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="major" value={parsed?.major ?? '—'} />
            <Stat label="minor" value={parsed?.minor ?? '—'} />
            <Stat label="patch" value={parsed?.patch ?? '—'} />
          </div>
          <Stat label={bi(language, 'Prerelease', 'Ön sürüm')} value={parsed?.prerelease || '—'} />
          <FieldRow label={bi(language, 'Compare with', 'Şununla karşılaştır')} value={other} onChange={setOther} mono />
          <div className={`rounded-xl border px-3 py-2 text-[12px] ${comparison === 0 ? 'border-line bg-surface/50 text-muted' : 'border-accent/20 bg-accent/8 text-accent-strong'}`}>
            {!parsed
              ? bi(language, 'The version is not valid.', 'Sürüm geçerli değil.')
              : comparison === 0
                ? bi(language, 'Both versions are equal.', 'İki sürüm eşit.')
                : comparison > 0
                  ? bi(language, `${version} is newer.`, `${version} daha yeni.`)
                  : bi(language, `${version} is older.`, `${version} daha eski.`)}
          </div>
        </div>
      </Pane>
      <Pane title={bi(language, 'Next versions', 'Sonraki sürümler')} icon={Sparkles}>
        <div className="space-y-1.5">
          {bumps.map((bump) => {
            const value = bumpSemVer(version, bump)
            return (
              <div key={bump} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface/50 px-2.5 py-1.5">
                <span className="font-mono text-[10px] text-muted">{bump}</span>
                <span className="font-mono text-[11px] text-ink">{value || '—'}</span>
                {value && <CopyButton value={value} showLabel={false} variant="ghost" size="sm" className="h-6 w-6" />}
              </div>
            )
          })}
        </div>
      </Pane>
    </div>
  )
}

const LICENSES: LicenseId[] = ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'GPL-3.0']

export function LicenseGeneratorTool() {
  const { language } = useI18n()
  const [license, setLicense] = useState<LicenseId>('MIT')
  const [author, setAuthor] = useState('DevPocket Open Source')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const output = generateLicense(license, author, year)

  return (
    <div className="grid gap-3 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Pane title={bi(language, 'License options', 'Lisans seçenekleri')} icon={Scale}>
        <div className="space-y-2">
          <ChoiceChips
            ariaLabel="license"
            value={license}
            onChange={setLicense}
            options={LICENSES.map((item) => ({ value: item, label: item }))}
          />
          <FieldRow label={bi(language, 'Author or organization', 'Yazar veya kuruluş')} value={author} onChange={setAuthor} />
          <FieldRow label={bi(language, 'Year', 'Yıl')} value={year} onChange={setYear} mono />
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(language, 'This text is a short reference. Check the official license before release.', 'Bu metin kısa bir başvurudur. Yayından önce resmi lisansı kontrol et.')}
          </p>
        </div>
      </Pane>
      <ResultPane title="LICENSE" icon={Scale} value={output} onDownload={() => downloadText('LICENSE', output)} />
    </div>
  )
}

export function HtmlEmailPreviewTool() {
  const { language } = useI18n()
  const [html, setHtml] = useState(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;background:#f4f5f9;padding:24px">\n  <tr><td align="center">\n    <table width="600" style="background:#ffffff;border-radius:12px;padding:28px">\n      <tr><td><h1 style="margin:0 0 12px;color:#151823">Hello from DevPocket</h1>\n      <p style="margin:0;color:#636b7c;line-height:1.6">This email renders inside a safe frame. Scripts are blocked.</p></td></tr>\n    </table>\n  </td></tr>\n</table>'
  )
  const [width, setWidth] = useState('600')

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane title={bi(language, 'Email HTML', 'E-posta HTML')} icon={Mail} value={html} onChange={setHtml} rows={20} />
      <Pane
        title={bi(language, 'Preview', 'Önizleme')}
        icon={Mail}
        actions={
          <Select value={width} onChange={(event) => setWidth(event.target.value)} className="h-7 w-[110px] text-[10px]">
            <option value="360">360 px</option>
            <option value="480">480 px</option>
            <option value="600">600 px</option>
            <option value="720">720 px</option>
          </Select>
        }
      >
        <div className="flex flex-1 justify-center overflow-auto rounded-xl bg-canvas/40 p-2" style={{ maxWidth: '100%' }}>
          <div style={{ width: `${width}px`, maxWidth: '100%' }}>
            <PreviewFrame html={html} title="Email preview" className="min-h-[440px]" />
          </div>
        </div>
      </Pane>
    </div>
  )
}
