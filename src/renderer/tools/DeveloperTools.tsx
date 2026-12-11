import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  Code,
  FileType,
  Globe,
  Plus,
  Regex,
  ShieldCheck,
  Table,
  Trash,
  UserRound
} from 'lucide-react'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n/translations'
import { cn, formatDateTime, formatNumber } from '@/lib/utils'
import { decodeUrl, encodeUrl, decodeHtmlEntities, encodeHtmlEntities, type UrlMode } from '@/lib/encoding'
import { CRON_PRESETS, validateCron } from '@/lib/cron'
import {
  HTTP_STATUSES,
  MIME_TYPES,
  REGEX_LIBRARY,
  localized,
  parseUserAgent,
  searchMime,
  type MimeKind,
  type RegexCategory
} from '@/lib/reference'
import { buildMarkdownTable, type TableAlignment } from '@/lib/markdownTable'
import { buildPermissions, parseUnixPermissions, type UnixPermissions } from '@/lib/unix'
import { TransformTool } from '@/components/tools/TransformTool'
import {
  ChoiceChips,
  ErrorNotice,
  FieldLabel,
  Stat,
  ToolPanel,
} from '@/components/tools/ToolKit'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'

const SAMPLE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function ToggleChip({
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
        'h-7 rounded-md border px-2 text-[10px] font-medium transition',
        value
          ? 'border-accent/30 bg-accent/10 text-accent-strong'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
      )}
    >
      {label}
    </button>
  )
}

export function UrlEncoderTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<UrlMode>('component')
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  return (
    <TransformTool
      key={`${mode}-${direction}`}
      inputId="url-input"
      inputLabel={direction === 'encode' ? t('escape.plain') : t('escape.encoded')}
      outputLabel={direction === 'encode' ? t('escape.encoded') : t('escape.plain')}
      sample={
        direction === 'encode'
          ? 'https://devpocket.app/search?q=hello world&lang=tr'
          : 'https%3A%2F%2Fdevpocket.app%2Fsearch%3Fq%3Dhello%20world'
      }
      placeholder={t('url.placeholder')}
      transform={(input) => {
        try {
          return {
            ok: true,
            output: direction === 'encode' ? encodeUrl(input, mode) : decodeUrl(input, mode)
          }
        } catch (error) {
          return { ok: false, message: error instanceof Error ? error.message : String(error) }
        }
      }}
      options={
        <div className="space-y-2">
          <ChoiceChips
            options={[
              { value: 'component', label: t('url.component') },
              { value: 'full', label: t('url.full') }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('url.mode')}
          />
          <ChoiceChips
            options={[
              { value: 'encode', label: t('escape.encode') },
              { value: 'decode', label: t('escape.decode') }
            ]}
            value={direction}
            onChange={setDirection}
            ariaLabel={t('escape.direction')}
          />
        </div>
      }
    />
  )
}

export function HtmlEntitiesTool() {
  const { t } = useI18n()
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  const [encodeNonAscii, setEncodeNonAscii] = useState(false)
  const [useNamedEntities, setUseNamedEntities] = useState(true)
  return (
    <TransformTool
      key={direction}
      inputId="entities-input"
      inputLabel={direction === 'encode' ? t('escape.plain') : t('escape.encoded')}
      outputLabel={direction === 'encode' ? t('escape.encoded') : t('escape.plain')}
      sample={
        direction === 'encode'
          ? '<a href="https://devpocket.app">Tom & Jerry</a>'
          : '&lt;p&gt;Tom &amp; Jerry&nbsp;&#169;&lt;/p&gt;'
      }
      placeholder={t('entities.placeholder')}
      transform={(input) => ({
        ok: true,
        output:
          direction === 'encode'
            ? encodeHtmlEntities(input, { encodeNonAscii, useNamedEntities })
            : decodeHtmlEntities(input)
      })}
      options={
        <div className="space-y-2">
          <ChoiceChips
            options={[
              { value: 'encode', label: t('escape.encode') },
              { value: 'decode', label: t('escape.decode') }
            ]}
            value={direction}
            onChange={setDirection}
            ariaLabel={t('escape.direction')}
          />
          {direction === 'encode' && (
            <div className="flex flex-wrap gap-1.5">
              <ToggleChip
                label={t('entities.named')}
                value={useNamedEntities}
                onChange={setUseNamedEntities}
              />
              <ToggleChip
                label={t('entities.nonAscii')}
                value={encodeNonAscii}
                onChange={setEncodeNonAscii}
              />
            </div>
          )}
        </div>
      }
    />
  )
}

export function CronTool() {
  const { t, language } = useI18n()
  const [expression, setExpression] = useState('*/5 * * * *')
  const result = useMemo(() => validateCron(expression, language), [expression, language])
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <ToolPanel
        icon={CalendarClock}
        title={t('cron.expression')}
        actions={<CopyButton value={expression} label={t('cron.expression')} showLabel={false} variant="ghost" size="sm" />}
        footer={
          <>
            <span>{t('cron.fiveFields')}</span>
            <span className="font-mono">minute hour day month weekday</span>
          </>
        }
      >
        <FieldLabel htmlFor="cron-expression">{t('cron.expression')}</FieldLabel>
        <Input
          id="cron-expression"
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          placeholder="*/5 * * * *"
          spellCheck={false}
          className="mt-2 font-mono text-[13px]"
        />
        {result.ok ? (
          <div className="mt-3 rounded-xl border border-teal/20 bg-teal/8 p-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-teal">{t('cron.description')}</p>
            <p className="mt-1 text-[13px] text-ink">{result.description}</p>
          </div>
        ) : (
          <div className="mt-3">
            <ErrorNotice message={t('cron.invalid')} detail={result.message} />
          </div>
        )}
        <div className="mt-4">
          <FieldLabel>{t('cron.presets')}</FieldLabel>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CRON_PRESETS.map((preset) => (
              <button
                key={preset.expression}
                type="button"
                onClick={() => setExpression(preset.expression)}
                aria-pressed={expression === preset.expression}
                className={cn(
                  'h-8 rounded-lg border px-2.5 text-[10.5px] font-medium transition',
                  expression === preset.expression
                    ? 'border-accent/30 bg-accent/10 text-accent-strong'
                    : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                )}
              >
                {preset.label[language]}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-4 text-[10px] leading-relaxed text-muted/70">{t('cron.note')}</p>
      </ToolPanel>

      <ToolPanel icon={CalendarClock} title={t('cron.nextRuns')}>
        {result.ok ? (
          <div className="space-y-1.5">
            {result.runs.map((run, index) => (
              <div
                key={run.toISOString()}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface/50 px-3 py-2"
              >
                <span className="w-5 font-mono text-[10px] text-muted/50">{index + 1}</span>
                <span className="min-w-0 flex-1 font-mono text-[11.5px] text-ink">
                  {formatDateTime(run, language, { dateStyle: 'medium', timeStyle: 'medium' })}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <CalendarClock size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('cron.noRuns')}</p>
          </div>
        )}
        <p className="mt-3 text-[10px] leading-relaxed text-muted/70">{t('cron.localTimeNote')}</p>
      </ToolPanel>
    </div>
  )
}

const REGEX_CATEGORY_KEYS: Record<RegexCategory, TranslationKey> = {
  validation: 'regexcat.validation',
  web: 'regexcat.web',
  data: 'regexcat.data',
  code: 'regexcat.code'
}

export function RegexLibraryTool() {
  const { t, language } = useI18n()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(REGEX_LIBRARY[0]!.id)
  const [test, setTest] = useState('')

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return REGEX_LIBRARY
    return REGEX_LIBRARY.filter((entry) => {
      const corpus = [
        localized(entry.name, language),
        localized(entry.description, language),
        entry.pattern,
        entry.example,
        entry.id
      ]
        .join(' ')
        .toLowerCase()
      return corpus.includes(value)
    })
  }, [language, query])

  const selected = REGEX_LIBRARY.find((entry) => entry.id === selectedId) ?? filtered[0] ?? REGEX_LIBRARY[0]!

  const matches = useMemo(() => {
    if (!test) return []
    try {
      const flags = selected.flags.includes('g') ? selected.flags : `${selected.flags}g`
      const regex = new RegExp(selected.pattern, flags)
      const results: string[] = []
      let match: RegExpExecArray | null
      while ((match = regex.exec(test)) !== null && results.length < 100) {
        results.push(match[0] || '(empty match)')
        if (match[0] === '') regex.lastIndex += 1
      }
      return results
    } catch {
      return []
    }
  }, [selected, test])

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel
        icon={Regex}
        title={t('regexlib.library')}
        footer={
          <>
            <span>{t('regexlib.count', { count: filtered.length })}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('regexlib.search')}
          aria-label={t('regexlib.search')}
          className="mb-3 h-9 text-[12px]"
        />
        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {filtered.length > 0 ? (
            filtered.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedId(entry.id)}
                aria-pressed={entry.id === selected.id}
                className={cn(
                  'w-full rounded-lg border px-3 py-2 text-left transition',
                  entry.id === selected.id
                    ? 'border-accent/25 bg-accent/10'
                    : 'border-transparent hover:border-line hover:bg-hover'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-ink">{localized(entry.name, language)}</span>
                  <span className="rounded border border-line px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-muted">
                    {t(REGEX_CATEGORY_KEYS[entry.category])}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-muted">
                  {localized(entry.description, language)}
                </p>
              </button>
            ))
          ) : (
            <p className="px-2 py-6 text-center text-[11px] text-muted">{t('regexlib.noResults')}</p>
          )}
        </div>
      </ToolPanel>

      <div className="space-y-3">
        <ToolPanel
          icon={Regex}
          title={localized(selected.name, language)}
          actions={<CopyButton value={selected.pattern} label={t('regexlib.pattern')} showLabel={false} variant="ghost" size="sm" />}
          footer={
            <>
              <span>{localized(selected.description, language)}</span>
              <span className="font-mono">{selected.flags || 'no flags'}</span>
            </>
          }
        >
          <pre className="overflow-auto rounded-xl border border-line bg-surface/60 p-3 font-mono text-[11.5px] leading-relaxed text-accent-strong">
            /{selected.pattern}/{selected.flags}
          </pre>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[10px] text-muted">{t('regexlib.example')}</span>
            <code className="rounded bg-card px-2 py-1 font-mono text-[10.5px] text-ink">{selected.example}</code>
            <Button variant="secondary" size="sm" onClick={() => setTest(selected.example)}>
              {t('regexlib.testExample')}
            </Button>
            <Link
              to="/tools/regex"
              className="ml-auto text-[10px] font-medium text-accent-strong hover:underline"
            >
              {t('regexlib.openTester')}
            </Link>
          </div>
        </ToolPanel>

        <ToolPanel icon={Code} title={t('regexlib.test')}>
          <Textarea
            value={test}
            onChange={(event) => setTest(event.target.value)}
            placeholder={t('regexlib.testPlaceholder')}
            spellCheck={false}
            className="min-h-[100px] resize-none font-mono text-[12px]"
          />
          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {t('regexlib.matches')}
              </span>
              <span className="font-mono text-[10px] text-muted">
                {formatNumber(matches.length, language)}
              </span>
            </div>
            {matches.length > 0 ? (
              <div className="max-h-[170px] overflow-auto rounded-lg border border-line bg-surface/50">
                {matches.map((match, index) => (
                  <div
                    key={`${index}-${match}`}
                    className="flex items-center gap-3 border-b border-line/60 px-3 py-1.5 last:border-b-0"
                  >
                    <span className="w-5 font-mono text-[9px] text-muted/50">{index + 1}</span>
                    <code className="min-w-0 flex-1 break-all font-mono text-[10.5px] text-teal">{match}</code>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-line bg-surface/30 px-3 py-4 text-center text-[10.5px] text-muted">
                {test ? t('regexlib.noMatches') : t('regexlib.emptyTest')}
              </p>
            )}
          </div>
        </ToolPanel>
      </div>
    </div>
  )
}

const STATUS_FAMILY_KEYS: Record<number, TranslationKey> = {
  1: 'status.info',
  2: 'status.success',
  3: 'status.redirect',
  4: 'status.client',
  5: 'status.server'
}

export function HttpStatusTool() {
  const { t, language } = useI18n()
  const [query, setQuery] = useState('')
  const [selectedCode, setSelectedCode] = useState(200)
  const filtered = HTTP_STATUSES.filter((entry) => {
    const value = query.trim().toLowerCase()
    if (!value) return true
    return (
      String(entry.code).includes(value) ||
      entry.name.toLowerCase().includes(value) ||
      entry.description.en.toLowerCase().includes(value) ||
      entry.description.tr.toLowerCase().includes(value)
    )
  })
  const selected = HTTP_STATUSES.find((entry) => entry.code === selectedCode) ?? HTTP_STATUSES[0]!

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <ToolPanel
        icon={Globe}
        title={t('http.list')}
        footer={
          <>
            <span>{t('http.count', { count: filtered.length })}</span>
            <span className="font-mono">RFC 9110</span>
          </>
        }
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('http.search')}
          aria-label={t('http.search')}
          className="mb-3 h-9 text-[12px]"
        />
        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {filtered.map((entry) => (
            <button
              key={entry.code}
              type="button"
              onClick={() => setSelectedCode(entry.code)}
              aria-pressed={entry.code === selected.code}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition',
                entry.code === selected.code
                  ? 'border-accent/25 bg-accent/10'
                  : 'border-transparent hover:border-line hover:bg-hover'
              )}
            >
              <span
                className={cn(
                  'font-mono text-[13px] font-semibold',
                  entry.code < 200
                    ? 'text-cyan'
                    : entry.code < 300
                      ? 'text-teal'
                      : entry.code < 400
                        ? 'text-warning'
                        : 'text-danger'
                )}
              >
                {entry.code}
              </span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">{entry.name}</span>
            </button>
          ))}
        </div>
      </ToolPanel>

      <ToolPanel
        icon={Globe}
        title={t('http.details')}
        actions={<CopyButton value={String(selected.code)} label={t('http.code')} showLabel={false} variant="ghost" size="sm" />}
        footer={
          <>
            <span>{t('status.family', { family: selected.code })}</span>
            <span className="font-mono">{t(STATUS_FAMILY_KEYS[Math.floor(selected.code / 100)] ?? 'status.info')}</span>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <span className="font-mono text-[42px] font-semibold leading-none tracking-[-0.04em] text-accent-strong">
            {selected.code}
          </span>
          <div className="pt-1">
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">{selected.name}</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{localized(selected.description, language)}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
            <p className="text-[9px] uppercase tracking-wide text-muted/70">{t('http.code')}</p>
            <p className="mt-0.5 font-mono text-[12px] text-ink">{selected.code}</p>
          </div>
          <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
            <p className="text-[9px] uppercase tracking-wide text-muted/70">{t('http.family')}</p>
            <p className="mt-0.5 font-mono text-[12px] text-ink">
              {t(STATUS_FAMILY_KEYS[Math.floor(selected.code / 100)] ?? 'status.info')}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[10px] leading-relaxed text-muted/70">{t('http.note')}</p>
      </ToolPanel>
    </div>
  )
}

const MIME_KIND_KEYS: Record<MimeKind, TranslationKey> = {
  text: 'mime.kind.text',
  image: 'mime.kind.image',
  audio: 'mime.kind.audio',
  video: 'mime.kind.video',
  application: 'mime.kind.application',
  font: 'mime.kind.font',
  archive: 'mime.kind.archive'
}

export function MimeTool() {
  const { t, language } = useI18n()
  const [query, setQuery] = useState('')
  const filtered = searchMime(MIME_TYPES, query)
  return (
    <ToolPanel
      icon={FileType}
      title={t('mime.lookup')}
      footer={
        <>
          <span>{t('mime.count', { count: formatNumber(filtered.length, language) })}</span>
          <span className="font-mono">{t('common.localOnly')}</span>
        </>
      }
    >
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('mime.search')}
        aria-label={t('mime.search')}
        className="mb-3 h-9 text-[12px]"
      />
      <div className="flex-1 overflow-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-card">
            <tr className="text-[9px] uppercase tracking-[0.1em] text-muted/70">
              <th className="border-b border-line px-3 py-2 font-semibold">{t('mime.type')}</th>
              <th className="border-b border-line px-3 py-2 font-semibold">{t('mime.extensions')}</th>
              <th className="border-b border-line px-3 py-2 font-semibold">{t('mime.kind')}</th>
              <th className="border-b border-line px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => (
              <tr key={`${entry.mime}-${entry.extensions.join('-')}`} className="border-b border-line/60 last:border-b-0">
                <td className="px-3 py-2 font-mono text-[11px] text-ink">{entry.mime}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {entry.extensions.map((extension) => (
                      <span key={extension} className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[9px] text-muted">
                        .{extension}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 text-[10px] text-muted">{t(MIME_KIND_KEYS[entry.kind])}</td>
                <td className="px-2 py-2">
                  <CopyButton value={entry.mime} label={entry.mime} showLabel={false} variant="ghost" size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ToolPanel>
  )
}

export function UserAgentTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const parsed = useMemo(() => {
    if (!input.trim()) return null
    try {
      return { ok: true as const, value: parseUserAgent(input) }
    } catch (error) {
      return { ok: false as const, message: error instanceof Error ? error.message : String(error) }
    }
  }, [input])

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <ToolPanel
        icon={UserRound}
        title={t('common.input')}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLE_UA)}>
              {t('common.example')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setInput('')} disabled={!input}>
              <Trash size={12} />
            </Button>
          </>
        }
        footer={
          <>
            <span>{t('ua.note')}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t('ua.placeholder')}
          spellCheck={false}
          className="min-h-[360px] flex-1 resize-none break-all font-mono text-[11.5px] leading-relaxed"
        />
      </ToolPanel>
      <ToolPanel icon={UserRound} title={t('ua.parsed')}>
        {parsed && !parsed.ok ? (
          <ErrorNotice message={t('ua.invalid')} detail={parsed.message} />
        ) : parsed && parsed.ok ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Stat label={t('ua.browser')} value={parsed.value.browser} />
              <Stat label={t('ua.engine')} value={parsed.value.engine} />
              <Stat label={t('ua.os')} value={parsed.value.os} />
              <Stat label={t('ua.device')} value={parsed.value.deviceType} />
              <Stat label={t('ua.vendor')} value={parsed.value.deviceVendor} />
              <Stat label={t('ua.cpu')} value={parsed.value.cpu} />
            </div>
            <div className="rounded-xl border border-line bg-surface/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                  {t('ua.raw')}
                </span>
                <CopyButton
                  value={JSON.stringify(parsed.value.raw, null, 2)}
                  label={t('ua.raw')}
                  showLabel={false}
                  variant="ghost"
                  size="sm"
                />
              </div>
              <pre className="max-h-[180px] overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-relaxed text-muted">
                {JSON.stringify(parsed.value.raw, null, 2)}
              </pre>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-6 py-12 text-center">
            <UserRound size={22} className="text-muted/35" />
            <p className="mt-3 max-w-[260px] text-[12px] leading-relaxed text-muted">{t('ua.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

const ALIGNMENT_KEYS: Record<TableAlignment, TranslationKey> = {
  none: 'table.align.none',
  left: 'table.align.left',
  center: 'table.align.center',
  right: 'table.align.right'
}

interface TableState {
  headers: string[]
  rows: string[][]
  alignments: TableAlignment[]
}

const INITIAL_TABLE: TableState = {
  headers: ['Tool', 'Category', 'Offline'],
  rows: [
    ['JSON Studio', 'Data', 'Yes'],
    ['Password Generator', 'Security', 'Yes']
  ],
  alignments: ['left', 'left', 'center']
}

export function MarkdownTableTool() {
  const { t } = useI18n()
  const [table, setTable] = useState<TableState>(INITIAL_TABLE)

  const output = useMemo(() => {
    try {
      return { ok: true as const, value: buildMarkdownTable(table) }
    } catch (error) {
      return { ok: false as const, message: error instanceof Error ? error.message : String(error) }
    }
  }, [table])

  const addColumn = () => {
    setTable((current) => ({
      headers: [...current.headers, `Column ${current.headers.length + 1}`],
      rows: current.rows.map((row) => [...row, '']),
      alignments: [...current.alignments, 'none']
    }))
  }

  const removeColumn = (index: number) => {
    if (table.headers.length <= 1) return
    setTable((current) => ({
      headers: current.headers.filter((_, column) => column !== index),
      rows: current.rows.map((row) => row.filter((_, column) => column !== index)),
      alignments: current.alignments.filter((_, column) => column !== index)
    }))
  }

  const addRow = () => {
    setTable((current) => ({
      ...current,
      rows: [...current.rows, current.headers.map(() => '')]
    }))
  }

  const removeRow = (index: number) => {
    setTable((current) => ({
      ...current,
      rows: current.rows.filter((_, row) => row !== index)
    }))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <ToolPanel
        icon={Table}
        title={t('table.editor')}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={addColumn}>
              <Plus size={12} />
              {t('table.column')}
            </Button>
            <Button variant="ghost" size="sm" onClick={addRow}>
              <Plus size={12} />
              {t('table.row')}
            </Button>
          </>
        }
        footer={
          <>
            <span>{t('table.hint')}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        <div className="flex-1 overflow-auto rounded-xl border border-line">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {table.headers.map((header, column) => (
                  <th key={column} className="border-b border-line bg-surface/60 p-2 align-top">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1">
                        <Input
                          value={header}
                          onChange={(event) =>
                            setTable((current) => ({
                              ...current,
                              headers: current.headers.map((value, index) =>
                                index === column ? event.target.value : value
                              )
                            }))
                          }
                          aria-label={t('table.header', { count: column + 1 })}
                          className="h-8 min-w-[110px] text-[11px] font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => removeColumn(column)}
                          disabled={table.headers.length <= 1}
                          aria-label={t('table.removeColumn')}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-danger/10 hover:text-danger disabled:opacity-30"
                        >
                          <Trash size={11} />
                        </button>
                      </div>
                      <Select
                        value={table.alignments[column] ?? 'none'}
                        onChange={(event) =>
                          setTable((current) => ({
                            ...current,
                            alignments: current.alignments.map((value, index) =>
                              index === column ? (event.target.value as TableAlignment) : value
                            )
                          }))
                        }
                        aria-label={t('table.alignment')}
                        className="h-7 text-[9px]"
                      >
                        {(['none', 'left', 'center', 'right'] as TableAlignment[]).map((alignment) => (
                          <option key={alignment} value={alignment}>
                            {t(ALIGNMENT_KEYS[alignment])}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </th>
                ))}
                <th className="w-8 border-b border-line bg-surface/60" />
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-line/60 last:border-b-0">
                  {table.headers.map((_, column) => (
                    <td key={column} className="p-2">
                      <Input
                        value={row[column] ?? ''}
                        onChange={(event) =>
                          setTable((current) => ({
                            ...current,
                            rows: current.rows.map((value, index) =>
                              index === rowIndex
                                ? value.map((cell, cellIndex) =>
                                    cellIndex === column ? event.target.value : cell
                                  )
                                : value
                            )
                          }))
                        }
                        aria-label={t('table.cell', { row: rowIndex + 1, column: column + 1 })}
                        className="h-8 min-w-[110px] text-[11px]"
                      />
                    </td>
                  ))}
                  <td className="px-1">
                    <button
                      type="button"
                      onClick={() => removeRow(rowIndex)}
                      aria-label={t('table.removeRow')}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash size={11} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ToolPanel>

      <ToolPanel
        icon={Code}
        title={t('common.output')}
        actions={
          output.ok ? (
            <CopyButton value={output.value} label={t('common.output')} showLabel={false} variant="ghost" size="sm" />
          ) : null
        }
        footer={
          <>
            <span>{t('table.outputHint')}</span>
            <span className="font-mono">GFM</span>
          </>
        }
      >
        {output.ok ? (
          <pre className="min-h-[360px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[11px] leading-relaxed text-ink">
            {output.value}
          </pre>
        ) : (
          <ErrorNotice message={t('table.invalid')} detail={output.message} />
        )}
      </ToolPanel>
    </div>
  )
}

function PermissionBits({
  label,
  value,
  onChange
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  const { t } = useI18n()
  const toggle = (bit: number) => onChange(value ^ bit)
  return (
    <div className="rounded-xl border border-line bg-surface/50 p-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        <ToggleChip label={t('perm.read')} value={(value & 4) !== 0} onChange={() => toggle(4)} />
        <ToggleChip label={t('perm.write')} value={(value & 2) !== 0} onChange={() => toggle(2)} />
        <ToggleChip label={t('perm.execute')} value={(value & 1) !== 0} onChange={() => toggle(1)} />
      </div>
      <p className="mt-2 font-mono text-[10px] text-muted/60">0{value.toString(8)}</p>
    </div>
  )
}

export function UnixPermissionsTool() {
  const { t } = useI18n()
  const [input, setInput] = useState('755')
  const [parsed, setParsed] = useState<UnixPermissions | null>(() => {
    try {
      return parseUnixPermissions('755')
    } catch {
      return null
    }
  })
  const [error, setError] = useState<string | null>(null)

  const apply = (value: UnixPermissions) => {
    setParsed(value)
    setInput(value.octal)
    setError(null)
  }

  const handleInput = (value: string) => {
    setInput(value)
    try {
      setParsed(parseUnixPermissions(value))
      setError(null)
    } catch (parseError) {
      setParsed(null)
      setError(parseError instanceof Error ? parseError.message : String(parseError))
    }
  }

  const updateBits = (special: number, owner: number, group: number, other: number, type = parsed?.type ?? 'file') => {
    apply(buildPermissions(special, owner, group, other, type))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <ToolPanel
        icon={ShieldCheck}
        title={t('perm.input')}
        footer={
          <>
            <span>{t('perm.inputHint')}</span>
            <span className="font-mono">chmod</span>
          </>
        }
      >
        <FieldLabel htmlFor="permissions-input">{t('perm.mode')}</FieldLabel>
        <Input
          id="permissions-input"
          value={input}
          onChange={(event) => handleInput(event.target.value)}
          placeholder="755 or rwxr-xr-x"
          spellCheck={false}
          className="mt-2 font-mono text-[13px]"
        />
        {error && (
          <div className="mt-3">
            <ErrorNotice message={t('perm.invalid')} detail={error} />
          </div>
        )}
        {parsed && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-[10px] text-muted">
                <span>{t('perm.type')}</span>
                <Select
                  value={parsed.type}
                  onChange={(event) =>
                    updateBits(
                      parsed.special,
                      parsed.owner,
                      parsed.group,
                      parsed.other,
                      event.target.value as UnixPermissions['type']
                    )
                  }
                  className="h-8 w-[120px] text-[11px]"
                >
                  <option value="file">{t('perm.file')}</option>
                  <option value="directory">{t('perm.directory')}</option>
                  <option value="symlink">{t('perm.symlink')}</option>
                </Select>
              </label>
              <span className="text-[10px] text-muted">{t('perm.specialHint')}</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <PermissionBits
                label={t('perm.owner')}
                value={parsed.owner}
                onChange={(owner) => updateBits(parsed.special, owner, parsed.group, parsed.other)}
              />
              <PermissionBits
                label={t('perm.group')}
                value={parsed.group}
                onChange={(group) => updateBits(parsed.special, parsed.owner, group, parsed.other)}
              />
              <PermissionBits
                label={t('perm.other')}
                value={parsed.other}
                onChange={(other) => updateBits(parsed.special, parsed.owner, parsed.group, other)}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ToggleChip
                label={t('perm.setuid')}
                value={(parsed.special & 4) !== 0}
                onChange={() => updateBits(parsed.special ^ 4, parsed.owner, parsed.group, parsed.other)}
              />
              <ToggleChip
                label={t('perm.setgid')}
                value={(parsed.special & 2) !== 0}
                onChange={() => updateBits(parsed.special ^ 2, parsed.owner, parsed.group, parsed.other)}
              />
              <ToggleChip
                label={t('perm.sticky')}
                value={(parsed.special & 1) !== 0}
                onChange={() => updateBits(parsed.special ^ 1, parsed.owner, parsed.group, parsed.other)}
              />
            </div>
          </>
        )}
      </ToolPanel>

      <ToolPanel icon={ShieldCheck} title={t('common.output')}>
        {parsed ? (
          <div className="space-y-1">
            {[
              { label: t('perm.octal'), value: parsed.octal },
              { label: t('perm.symbolic'), value: parsed.symbolic },
              { label: t('perm.chmod'), value: parsed.chmod },
              { label: t('perm.type'), value: t(parsed.type === 'directory' ? 'perm.directory' : parsed.type === 'symlink' ? 'perm.symlink' : 'perm.file') },
              { label: t('perm.special'), value: parsed.special ? String(parsed.special) : '0' }
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface/50 px-3 py-2.5"
              >
                <span className="w-[90px] shrink-0 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted/70">
                  {row.label}
                </span>
                <span className="min-w-0 flex-1 break-all font-mono text-[12px] text-ink">{row.value}</span>
                <CopyButton value={row.value} label={row.label} showLabel={false} variant="ghost" size="sm" />
              </div>
            ))}
            <div className="mt-3 rounded-xl border border-line bg-surface/40 p-3">
              <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                {t('perm.visual')}
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: t('perm.owner'), bits: parsed.owner },
                  { label: t('perm.group'), bits: parsed.group },
                  { label: t('perm.other'), bits: parsed.other }
                ].map((entry) => (
                  <div key={entry.label} className="flex items-center gap-2 rounded-lg border border-line bg-card px-2.5 py-1.5">
                    <span className="text-[9px] uppercase tracking-wide text-muted/60">{entry.label}</span>
                    <span className="font-mono text-[11px] text-teal">
                      {entry.bits & 4 ? 'r' : '-'}
                      {entry.bits & 2 ? 'w' : '-'}
                      {entry.bits & 1 ? 'x' : '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted/70">{t('perm.note')}</p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-6 py-12 text-center">
            <ShieldCheck size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('perm.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}
