import { useCallback, useMemo, useState, type ReactNode } from 'react'
import {
  Braces,
  Database,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  KeyRound,
  ShieldAlert
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import {
  DEFAULT_FORMAT_OPTIONS,
  formatDocument,
  sqlDialects,
  type DocumentFormatOptions,
  type DocumentLanguage
} from '@/lib/format'
import { csvToJson, jsonToCsv, type CsvDelimiter } from '@/lib/csv'
import { decodeJwt } from '@/lib/jwt'
import { formatDateTime } from '@/lib/utils'
import { ChoiceChips, ErrorNotice, ToolPanel, type ChoiceOption } from '@/components/tools/ToolKit'
import { FormatterTool } from '@/components/tools/FormatterTool'
import { TransformTool } from '@/components/tools/TransformTool'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'

const SAMPLE_XML = `<catalog>
  <book id="bk-101" available="true">
    <title>Offline Tools</title>
    <author>DevPocket</author>
    <price currency="USD">0.00</price>
    <tags><tag>local</tag><tag>private</tag></tags>
  </book>
</catalog>`

const SAMPLE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DevPocket</title>
</head>
<body>
<main class="shell">
<h1>Your toolkit, in your pocket.</h1>
<p>Fast, private tools that run locally.</p>
</main>
</body>
</html>`

const SAMPLE_CSS = `:root{--accent:#8b7cff;--surface:#11151d}
.card{display:flex;align-items:center;gap:12px;padding:16px;border-radius:16px;background:var(--surface);box-shadow:0 12px 32px rgba(0,0,0,.35)}
.card:hover{transform:translateY(-2px)}
@media (max-width:640px){.card{padding:12px}}`

const SAMPLE_JS = `const tools = [
  { id: 'json', local: true },
  { id: 'hash', local: true }
];
function findTool(id) {
  return tools.find((tool) => tool.id === id);
}
export { findTool };`

const SAMPLE_SQL = `select u.id, u.name, count(o.id) as order_count
from users u
left join orders o on o.user_id = u.id
where u.created_at >= '2026-01-01' and u.active = 1
group by u.id, u.name
order by order_count desc
limit 20;`

const SAMPLE_YAML = `app:
  name: DevPocket
  version: 1.1.0
  offline: true
  categories:
    - data
    - text
    - security
  features:
    localFirst: true
    telemetry: false`

const SAMPLE_TOML = `[app]
name = "DevPocket"
version = "1.1.0"
offline = true

[app.features]
local_first = true
telemetry = false

[[tools]]
id = "json"
category = "data"`

const SAMPLE_CSV = `id,name,category,offline
1,JSON Studio,data,true
2,Text Diff,text,true
3,Password Generator,security,true`

const SAMPLE_JSON = `[
  { "id": 1, "name": "JSON Studio", "category": "data", "offline": true },
  { "id": 2, "name": "Text Diff", "category": "text", "offline": true },
  { "id": 3, "name": "Password Generator", "category": "security", "offline": true }
]`

const SAMPLE_MARKDOWN = `# DevPocket

A fast, **private** toolkit that runs entirely offline.

## Why it exists

- No uploads, no accounts, no telemetry
- 50+ focused tools in one place
- Installer and portable builds for Windows

> Your data never leaves this device.

| Tool | Category | Local |
| --- | --- | :---: |
| JSON Studio | Data | Yes |
| Password | Security | Yes |

\`\`\`bash
npm run dist
\`\`\`
`

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwicm9sZSI6ImRldmVsb3BlciIsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjo0MTAyNDQ0ODAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'

function BooleanChip({
  label,
  value,
  onChange
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={cn(
        'h-8 rounded-lg border px-2.5 text-[11px] font-medium transition',
        value
          ? 'border-accent/30 bg-accent/10 text-accent-strong'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
      )}
    >
      {label}
    </button>
  )
}

function NumberOption({
  label,
  value,
  min,
  max,
  onChange
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex items-center gap-2 text-[10px] text-muted">
      <span className="whitespace-nowrap">{label}</span>
      <Input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number.parseInt(event.target.value, 10)
          onChange(Number.isFinite(next) ? Math.min(max, Math.max(min, next)) : min)
        }}
        className="h-8 w-[66px] font-mono text-[11px]"
      />
    </label>
  )
}

function FormatOptions({
  options,
  onChange,
  showSemi = false,
  showQuotes = false
}: {
  options: DocumentFormatOptions
  onChange: (update: Partial<DocumentFormatOptions>) => void
  showSemi?: boolean
  showQuotes?: boolean
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface/40 px-3 py-2">
      <NumberOption
        label={t('option.lineWidth')}
        value={options.printWidth}
        min={40}
        max={200}
        onChange={(printWidth) => onChange({ printWidth })}
      />
      <NumberOption
        label={t('option.indentSize')}
        value={options.tabWidth}
        min={1}
        max={8}
        onChange={(tabWidth) => onChange({ tabWidth })}
      />
      <label className="flex items-center gap-2 text-[10px] text-muted">
        <span>{t('option.indentStyle')}</span>
        <Select
          value={options.useTabs ? 'tabs' : 'spaces'}
          onChange={(event) => onChange({ useTabs: event.target.value === 'tabs' })}
          className="h-8 w-[98px] text-[11px]"
        >
          <option value="spaces">{t('option.spaces')}</option>
          <option value="tabs">{t('option.tabs')}</option>
        </Select>
      </label>
      {showSemi && (
        <BooleanChip
          label={t('option.semicolons')}
          value={options.semi}
          onChange={(semi) => onChange({ semi })}
        />
      )}
      {showQuotes && (
        <BooleanChip
          label={t('option.singleQuotes')}
          value={options.singleQuote}
          onChange={(singleQuote) => onChange({ singleQuote })}
        />
      )}
    </div>
  )
}

function useDocumentFormatter(language: DocumentLanguage) {
  const [options, setOptions] = useState<DocumentFormatOptions>(DEFAULT_FORMAT_OPTIONS)
  const update = useCallback((partial: Partial<DocumentFormatOptions>) => {
    setOptions((current) => ({ ...current, ...partial }))
  }, [])
  const format = useCallback(
    (input: string) => formatDocument(input, language, options),
    [language, options]
  )
  return { options, update, format }
}

function DocumentFormatterTool({
  language,
  sample,
  inputId,
  downloadName,
  downloadExtension,
  options
}: {
  language: DocumentLanguage
  sample: string
  inputId: string
  downloadName: string
  downloadExtension: string
  options?: ReactNode
}) {
  const { t } = useI18n()
  const formatter = useDocumentFormatter(language)
  return (
    <FormatterTool
      inputId={inputId}
      sample={sample}
      format={formatter.format}
      options={options ?? <FormatOptions options={formatter.options} onChange={formatter.update} />}
      placeholder={t('common.pasteInput')}
      downloadName={downloadName}
      downloadExtension={downloadExtension}
    />
  )
}

export function XmlTool() {
  const formatter = useDocumentFormatter('xml')
  const { t } = useI18n()
  return (
    <FormatterTool
      inputId="xml-input"
      sample={SAMPLE_XML}
      format={formatter.format}
      options={<FormatOptions options={formatter.options} onChange={formatter.update} />}
      placeholder={t('common.pasteInput')}
      downloadName="devpocket-formatted.xml"
      downloadExtension="xml"
    />
  )
}

export function HtmlTool() {
  return (
    <DocumentFormatterTool
      language="html"
      sample={SAMPLE_HTML}
      inputId="html-input"
      downloadName="devpocket-formatted.html"
      downloadExtension="html"
    />
  )
}

export function CssTool() {
  return (
    <DocumentFormatterTool
      language="css"
      sample={SAMPLE_CSS}
      inputId="css-input"
      downloadName="devpocket-formatted.css"
      downloadExtension="css"
    />
  )
}

export function JavaScriptTool() {
  const formatter = useDocumentFormatter('javascript')
  const { t } = useI18n()
  return (
    <FormatterTool
      inputId="javascript-input"
      sample={SAMPLE_JS}
      format={formatter.format}
      options={
        <FormatOptions
          options={formatter.options}
          onChange={formatter.update}
          showQuotes
          showSemi
        />
      }
      placeholder={t('common.pasteInput')}
      downloadName="devpocket-formatted.js"
      downloadExtension="js"
    />
  )
}

export function SqlTool() {
  const formatter = useDocumentFormatter('sql')
  const { t } = useI18n()
  return (
    <FormatterTool
      inputId="sql-input"
      sample={SAMPLE_SQL}
      format={formatter.format}
      options={
        <div className="flex flex-wrap items-center gap-3">
          <FormatOptions options={formatter.options} onChange={formatter.update} />
          <label className="flex items-center gap-2 text-[10px] text-muted">
            <span>{t('option.dialect')}</span>
            <Select
              value={formatter.options.dialect}
              onChange={(event) =>
                formatter.update({ dialect: event.target.value as DocumentFormatOptions['dialect'] })
              }
              className="h-8 w-[156px] text-[11px]"
            >
              {sqlDialects().map((dialect) => (
                <option key={dialect.id} value={dialect.id}>
                  {dialect.label}
                </option>
              ))}
            </Select>
          </label>
        </div>
      }
      placeholder={t('common.pasteInput')}
      downloadName="devpocket-formatted.sql"
      downloadExtension="sql"
    />
  )
}

export function YamlTool() {
  const formatter = useDocumentFormatter('yaml')
  const { t } = useI18n()
  return (
    <FormatterTool
      inputId="yaml-input"
      sample={SAMPLE_YAML}
      format={formatter.format}
      options={
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface/40 px-3 py-2">
          <NumberOption
            label={t('option.indentSize')}
            value={formatter.options.tabWidth}
            min={1}
            max={8}
            onChange={(tabWidth) => formatter.update({ tabWidth })}
          />
        </div>
      }
      placeholder={t('common.pasteInput')}
      downloadName="devpocket-formatted.yaml"
      downloadExtension="yaml"
    />
  )
}

export function TomlTool() {
  const formatter = useDocumentFormatter('toml')
  const { t } = useI18n()
  return (
    <FormatterTool
      inputId="toml-input"
      sample={SAMPLE_TOML}
      format={formatter.format}
      placeholder={t('common.pasteInput')}
      downloadName="devpocket-formatted.toml"
      downloadExtension="toml"
    />
  )
}

const DELIMITERS: ChoiceOption<CsvDelimiter>[] = [
  { value: ',', label: 'Comma ,' },
  { value: ';', label: 'Semicolon ;' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe |' }
]

export function CsvJsonTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<'csv-to-json' | 'json-to-csv'>('csv-to-json')
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',')
  const [hasHeader, setHasHeader] = useState(true)

  const transform = useCallback(
    (input: string) => {
      try {
        return {
          ok: true as const,
          output:
            mode === 'csv-to-json'
              ? csvToJson(input, { delimiter, hasHeader })
              : jsonToCsv(input, { delimiter, includeHeader: hasHeader })
        }
      } catch (error) {
        return {
          ok: false as const,
          message: error instanceof Error ? error.message : String(error)
        }
      }
    },
    [delimiter, hasHeader, mode]
  )

  return (
    <TransformTool
      key={mode}
      inputId="csv-json-input"
      inputLabel={mode === 'csv-to-json' ? 'CSV' : 'JSON'}
      outputLabel={mode === 'csv-to-json' ? 'JSON' : 'CSV'}
      sample={mode === 'csv-to-json' ? SAMPLE_CSV : SAMPLE_JSON}
      transform={transform}
      placeholder={t('common.pasteInput')}
      downloadName={mode === 'csv-to-json' ? 'devpocket-data.json' : 'devpocket-data.csv'}
      options={
        <div className="space-y-2">
          <ChoiceChips
            options={[
              { value: 'csv-to-json', label: t('csv.tabToJson'), icon: FileJson },
              { value: 'json-to-csv', label: t('csv.tabToCsv'), icon: FileSpreadsheet }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('csv.mode')}
          />
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface/40 px-3 py-2">
            <ChoiceChips
              options={DELIMITERS}
              value={delimiter}
              onChange={setDelimiter}
              ariaLabel={t('csv.delimiter')}
            />
            <label className="flex items-center gap-2 text-[10px] text-muted">
              <span>{mode === 'csv-to-json' ? t('csv.firstRowHeader') : t('csv.includeHeader')}</span>
              <BooleanChip
                label={hasHeader ? t('common.yes') : t('common.no')}
                value={hasHeader}
                onChange={setHasHeader}
              />
            </label>
          </div>
        </div>
      }
    />
  )
}

export function MarkdownPreviewTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const preview = input.trim() ? input : t('markdown.empty')
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <ToolPanel
        icon={FileText}
        title={t('common.input')}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLE_MARKDOWN)}>
              {t('common.example')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setInput('')} disabled={!input}>
              {t('common.clear')}
            </Button>
          </>
        }
        footer={
          <>
            <span>{t('markdown.rawHtmlNote')}</span>
            <CopyButton value={input} label={t('common.input')} showLabel={false} variant="ghost" size="sm" />
          </>
        }
      >
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t('markdown.placeholder')}
          spellCheck={false}
          className="min-h-[420px] flex-1 resize-none font-mono text-[12px] leading-relaxed"
        />
      </ToolPanel>
      <ToolPanel
        icon={Eye}
        title={t('markdown.preview')}
        footer={
          <>
            <span>{t('markdown.previewHint')}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        <div className="dp-markdown min-h-[420px] flex-1 overflow-auto rounded-xl border border-line bg-surface/40 p-4 text-[13px] leading-relaxed text-ink">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => <h1 className="mb-3 mt-1 text-[22px] font-semibold tracking-[-0.03em]">{children}</h1>,
              h2: ({ children }) => <h2 className="mb-2 mt-5 text-[17px] font-semibold tracking-[-0.02em]">{children}</h2>,
              h3: ({ children }) => <h3 className="mb-2 mt-4 text-[14px] font-semibold">{children}</h3>,
              p: ({ children }) => <p className="mb-3 text-muted">{children}</p>,
              ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 text-muted">{children}</ul>,
              ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5 text-muted">{children}</ol>,
              li: ({ children }) => <li>{children}</li>,
              blockquote: ({ children }) => (
                <blockquote className="mb-3 border-l-2 border-accent/40 pl-3 text-muted italic">{children}</blockquote>
              ),
              code: ({ children, className }) => (
                <code className={cn('rounded bg-card px-1 py-0.5 font-mono text-[11px] text-accent-strong', className)}>
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="mb-3 overflow-auto rounded-xl border border-line bg-card p-3 font-mono text-[11px] leading-relaxed">
                  {children}
                </pre>
              ),
              table: ({ children }) => (
                <div className="mb-3 overflow-auto">
                  <table className="w-full border-collapse text-[11px]">{children}</table>
                </div>
              ),
              th: ({ children }) => <th className="border border-line bg-card px-2 py-1 text-left">{children}</th>,
              td: ({ children }) => <td className="border border-line px-2 py-1 text-muted">{children}</td>,
              a: ({ children, href }) => (
                <span className="text-accent-strong" title={href}>
                  {children}
                </span>
              ),
              img: ({ alt }) => <span className="text-muted">[{alt ?? 'image'}]</span>,
              hr: () => <hr className="my-4 border-line" />
            }}
          >
            {preview}
          </ReactMarkdown>
        </div>
      </ToolPanel>
    </div>
  )
}

function ClaimRow({
  label,
  value,
  copyLabel
}: {
  label: string
  value: string
  copyLabel?: string
}) {
  return (
    <div className="flex items-center gap-3 border-b border-line/60 px-1 py-2 last:border-b-0">
      <span className="w-[92px] shrink-0 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted/70">
        {label}
      </span>
      <span className="min-w-0 flex-1 break-all font-mono text-[11px] text-ink">{value}</span>
      <CopyButton value={value} label={copyLabel ?? label} showLabel={false} variant="ghost" size="sm" />
    </div>
  )
}

export function JwtTool() {
  const { t, language } = useI18n()
  const [token, setToken] = useState('')
  const decoded = useMemo(() => {
    if (!token.trim()) return null
    try {
      return { ok: true as const, value: decodeJwt(token) }
    } catch (error) {
      return { ok: false as const, message: error instanceof Error ? error.message : String(error) }
    }
  }, [token])

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_460px]">
      <ToolPanel
        icon={KeyRound}
        title={t('common.input')}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setToken(SAMPLE_JWT)}>
              {t('common.example')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setToken('')} disabled={!token}>
              {t('common.clear')}
            </Button>
          </>
        }
        footer={
          <>
            <span>{t('jwt.notVerifiedShort')}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        <Textarea
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder={t('jwt.placeholder')}
          spellCheck={false}
          className="min-h-[260px] flex-1 resize-none break-all font-mono text-[12px] leading-relaxed"
        />
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning/8 p-3">
          <ShieldAlert size={15} className="mt-0.5 shrink-0 text-warning" />
          <p className="text-[10.5px] leading-relaxed text-warning">{t('jwt.warning')}</p>
        </div>
      </ToolPanel>

      <div className="space-y-3">
        {decoded && !decoded.ok ? (
          <ToolPanel icon={KeyRound} title={t('common.output')}>
            <ErrorNotice message={t('jwt.invalid')} detail={decoded.message} />
          </ToolPanel>
        ) : decoded && decoded.ok ? (
          <>
            <ToolPanel
              icon={KeyRound}
              title={t('jwt.header')}
              actions={<CopyButton value={decoded.value.headerJson} label={t('jwt.header')} showLabel={false} variant="ghost" size="sm" />}
            >
              <pre className="max-h-[190px] overflow-auto rounded-xl border border-line bg-surface/50 p-3 font-mono text-[11px] leading-relaxed text-ink">
                {decoded.value.headerJson}
              </pre>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-muted/70">{t('jwt.algorithm')}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink">{decoded.value.algorithm}</p>
                </div>
                <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-muted/70">{t('jwt.type')}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink">{decoded.value.type}</p>
                </div>
              </div>
            </ToolPanel>

            <ToolPanel
              icon={Braces}
              title={t('jwt.payload')}
              actions={<CopyButton value={decoded.value.payloadJson} label={t('jwt.payload')} showLabel={false} variant="ghost" size="sm" />}
            >
              <pre className="max-h-[260px] overflow-auto rounded-xl border border-line bg-surface/50 p-3 font-mono text-[11px] leading-relaxed text-ink">
                {decoded.value.payloadJson}
              </pre>
            </ToolPanel>

            <ToolPanel icon={Database} title={t('jwt.claims')}>
              <div>
                {decoded.value.expiresAt && (
                  <ClaimRow
                    label={t('jwt.expires')}
                    value={formatDateTime(decoded.value.expiresAt, language, {
                      dateStyle: 'medium',
                      timeStyle: 'medium'
                    })}
                  />
                )}
                {decoded.value.issuedAt && (
                  <ClaimRow
                    label={t('jwt.issued')}
                    value={formatDateTime(decoded.value.issuedAt, language, {
                      dateStyle: 'medium',
                      timeStyle: 'medium'
                    })}
                  />
                )}
                {decoded.value.notBefore && (
                  <ClaimRow
                    label={t('jwt.notBefore')}
                    value={formatDateTime(decoded.value.notBefore, language, {
                      dateStyle: 'medium',
                      timeStyle: 'medium'
                    })}
                  />
                )}
                <ClaimRow
                  label={t('jwt.signature')}
                  value={decoded.value.signature || '—'}
                  copyLabel={t('jwt.signature')}
                />
                <ClaimRow
                  label={t('jwt.expired')}
                  value={decoded.value.expiresAt ? (decoded.value.expired ? t('common.yes') : t('common.no')) : '—'}
                />
              </div>
            </ToolPanel>
          </>
        ) : (
          <ToolPanel icon={KeyRound} title={t('common.output')}>
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <KeyRound size={22} className="text-muted/35" />
              <p className="mt-3 max-w-[260px] text-[12px] leading-relaxed text-muted">
                {t('jwt.empty')}
              </p>
            </div>
          </ToolPanel>
        )}
      </div>
    </div>
  )
}
