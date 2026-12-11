import { useEffect, useMemo, useState } from 'react'
import {
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  Regex,
  ShieldCheck,
  Sparkles,
  Trash,
  WholeWord
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  buildHighlightSegments,
  MAX_REGEX_MATCHES,
  MAX_REGEX_TEXT,
  REGEX_FLAGS,
  sortFlags,
  type RegexFlag,
  type RegexMatch
} from '@/lib/regex'
import { cn, countCharacters, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Textarea } from '@/components/ui/Input'

interface Example {
  key: 'regex.email' | 'regex.url' | 'regex.phone' | 'regex.date' | 'regex.hex' | 'regex.ipv4'
  pattern: string
  flags: string
  sample: string
}

const EXAMPLES: Example[] = [
  {
    key: 'regex.email',
    pattern: String.raw`[\w.+-]+@[\w-]+\.[\w.]+`,
    flags: 'g',
    sample:
      'Contact hello@devpocket.app or support@devpocket.app.\nDocs: https://devpocket.app/docs\nVersion 1.0.0 · 2026-12-11'
  },
  {
    key: 'regex.url',
    pattern: String.raw`https?:\/\/[^\s"']+`,
    flags: 'g',
    sample:
      'Docs live at https://devpocket.app/docs and the repo at https://github.com/devpocket/app.\nNo automatic URL opening.'
  },
  {
    key: 'regex.phone',
    pattern: String.raw`(?:\+90|0)?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}`,
    flags: 'g',
    sample: 'Support: +90 532 123 45 67\nSales: 0555 987 65 43\nInternational: +1 415 555 0100'
  },
  {
    key: 'regex.date',
    pattern: String.raw`\b\d{4}-\d{2}-\d{2}\b`,
    flags: 'g',
    sample: 'Release window: 2026-12-11\ndeadline: 2027-01-05\nNot a date: 11/12/2026'
  },
  {
    key: 'regex.hex',
    pattern: String.raw`#[0-9a-fA-F]{6}\b`,
    flags: 'g',
    sample: 'Brand: #8B7CFF\nAccent: #45D6B5\nBackground: #0B0D12\nShort: #FFF'
  },
  {
    key: 'regex.ipv4',
    pattern: String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`,
    flags: 'g',
    sample: 'Local: 127.0.0.1\nGateway: 192.168.1.1\nDNS: 1.1.1.1'
  }
]

const DEFAULT_PATTERN = EXAMPLES[0]?.pattern ?? ''
const DEFAULT_SAMPLE = EXAMPLES[0]?.sample ?? ''

function MatchCard({ match, index }: { match: RegexMatch; index: number }) {
  const { t } = useI18n()
  const namedEntries = Object.entries(match.namedGroups)

  return (
    <div className="rounded-xl border border-line bg-surface/45 p-3">
      <div className="flex items-center gap-2">
        <span className="rounded border border-accent/20 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-accent-strong">
          #{index + 1}
        </span>
        <span className="font-mono text-[9px] text-muted/60">
          {t('regex.matchIndex', { index: match.index })}
        </span>
        <CopyButton
          value={match.value}
          showLabel={false}
          variant="ghost"
          size="sm"
          className="ml-auto h-6 w-6"
          disabled={!match.value}
        />
      </div>
      <div className="mt-2 rounded-lg border border-line bg-code px-2.5 py-2">
        <code className="break-all font-mono text-[11.5px] text-ink">
          {match.value || <span className="text-muted/60">∅</span>}
        </code>
      </div>
      {(match.groups.length > 0 || namedEntries.length > 0) && (
        <div className="mt-2.5 space-y-1 border-t border-line pt-2">
          {match.groups.map((group, groupIndex) => (
            <div
              key={`g-${groupIndex}`}
              className="flex items-start justify-between gap-2 text-[10px]"
            >
              <span className="shrink-0 font-mono text-muted/70">
                {t('regex.group', { index: groupIndex + 1 })}
              </span>
              <span
                className={cn(
                  'min-w-0 break-all text-right font-mono',
                  group === null ? 'text-muted/40' : 'text-ink'
                )}
              >
                {group === null ? 'null' : group || '∅'}
              </span>
            </div>
          ))}
          {namedEntries.map(([name, value]) => (
            <div key={name} className="flex items-start justify-between gap-2 text-[10px]">
              <span className="shrink-0 font-mono text-teal">{name}</span>
              <span
                className={cn(
                  'min-w-0 break-all text-right font-mono',
                  value === null ? 'text-muted/40' : 'text-ink'
                )}
              >
                {value === null ? 'null' : value || '∅'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function RegexTool() {
  const { t, language } = useI18n()
  const [pattern, setPattern] = useState(DEFAULT_PATTERN)
  const [flags, setFlags] = useState('g')
  const [testText, setTestText] = useState(DEFAULT_SAMPLE)
  const [matches, setMatches] = useState<RegexMatch[]>([])
  const [error, setError] = useState<string | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [running, setRunning] = useState(false)
  const [truncated, setTruncated] = useState(false)

  const debouncedPattern = useDebouncedValue(pattern, 180)
  const debouncedText = useDebouncedValue(testText, 220)

  useEffect(() => {
    setError(null)
    setTimedOut(false)
    setTruncated(false)
    if (!debouncedPattern || !debouncedText || debouncedText.length > MAX_REGEX_TEXT) {
      setMatches([])
      setRunning(false)
      return undefined
    }

    let cancelled = false
    let timer: number | null = null
    setRunning(true)
    setMatches([])

    const worker = new Worker(new URL('../workers/regex.worker.ts', import.meta.url), {
      type: 'module'
    })

    timer = window.setTimeout(() => {
      worker.terminate()
      if (cancelled) return
      setRunning(false)
      setTimedOut(true)
      setMatches([])
    }, 1500)

    worker.onmessage = (
      event: MessageEvent<
        | { ok: true; matches: RegexMatch[]; truncated: boolean }
        | { ok: false; message: string }
      >
    ) => {
      if (timer) window.clearTimeout(timer)
      worker.terminate()
      if (cancelled) return
      setRunning(false)
      if (event.data.ok) {
        setMatches(event.data.matches)
        setTruncated(event.data.truncated)
      } else {
        setError(event.data.message)
        setMatches([])
      }
    }

    worker.onerror = () => {
      if (timer) window.clearTimeout(timer)
      worker.terminate()
      if (cancelled) return
      setRunning(false)
      setError(t('regex.error'))
      setMatches([])
    }

    worker.postMessage({
      pattern: debouncedPattern,
      flags,
      text: debouncedText,
      maxMatches: MAX_REGEX_MATCHES
    })

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
      worker.terminate()
    }
  }, [debouncedPattern, debouncedText, flags, t])

  const segments = useMemo(() => buildHighlightSegments(testText, matches), [matches, testText])

  const toggleFlag = (flag: RegexFlag) => {
    const next = new Set(flags.split(''))
    if (next.has(flag)) next.delete(flag)
    else next.add(flag)
    setFlags(sortFlags(next as Set<RegexFlag>))
  }

  const clearTest = () => {
    setTestText('')
    setMatches([])
    setError(null)
  }

  const loadExample = (example: Example) => {
    setPattern(example.pattern)
    setFlags(example.flags)
    setTestText(example.sample)
    setError(null)
  }

  const hasPattern = pattern.length > 0
  const hasText = testText.length > 0

  return (
    <div className="space-y-3">
      <section className="dp-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Regex size={13} className="text-accent-strong" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('regex.pattern')}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[9px] font-medium uppercase tracking-[0.1em] text-muted/60">
              {t('regex.flags')}
            </span>
            {REGEX_FLAGS.map((flag) => {
              const active = flags.includes(flag)
              return (
                <button
                  key={flag}
                  type="button"
                  onClick={() => toggleFlag(flag)}
                  aria-pressed={active}
                  aria-label={`${t('regex.flagsLabel')}: ${flag}`}
                  className={cn(
                    'h-6 w-6 rounded-md border font-mono text-[11px] font-medium transition',
                    active
                      ? 'border-accent/35 bg-accent/12 text-accent-strong'
                      : 'border-line bg-surface text-muted/60 hover:border-line-strong hover:text-ink'
                  )}
                >
                  {flag}
                </button>
              )
            })}
          </div>
        </div>
        <div className="p-3">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[12px] text-muted/50">
              /
            </span>
            <Input
              value={pattern}
              onChange={(event) => setPattern(event.target.value)}
              placeholder={t('regex.patternPlaceholder')}
              aria-label={t('regex.pattern')}
              spellCheck={false}
              className="dp-code h-10 pl-6 pr-16 text-[12px]"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-muted/50">
              /{flags}
            </span>
          </div>

          {error && (
            <div
              className="mt-2 flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/8 px-3 py-2"
              role="alert"
            >
              <CircleAlert size={13} className="mt-px shrink-0 text-danger" />
              <div className="min-w-0">
                <p className="text-[10.5px] font-medium text-danger">{t('regex.error')}</p>
                <p className="mt-0.5 break-all font-mono text-[9.5px] text-danger/75">{error}</p>
              </div>
            </div>
          )}
          {timedOut && (
            <div
              className="mt-2 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/8 px-3 py-2"
              role="alert"
            >
              <CircleAlert size={13} className="mt-px shrink-0 text-warning" />
              <p className="text-[10.5px] leading-relaxed text-warning">{t('regex.timeout')}</p>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.1em] text-muted/60">
              <Sparkles size={10} />
              {t('regex.examples')}
            </span>
            {EXAMPLES.map((example) => (
              <button
                key={example.key}
                type="button"
                onClick={() => loadExample(example)}
                className={cn(
                  'rounded-md border px-1.5 py-0.5 text-[9.5px] transition',
                  pattern === example.pattern
                    ? 'border-accent/30 bg-accent/10 text-accent-strong'
                    : 'border-line bg-surface/70 text-muted hover:border-line-strong hover:text-ink'
                )}
              >
                {t(example.key)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="dp-card flex min-h-[460px] flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <WholeWord size={13} className="text-teal" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('regex.testText')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] tabular-nums text-muted/60">
                {formatNumber(countCharacters(testText), language)} /{' '}
                {formatNumber(MAX_REGEX_TEXT, language)}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={clearTest}
                disabled={!hasText}
                className="h-7 px-2"
              >
                <Trash size={12} />
                {t('common.clear')}
              </Button>
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-3 p-3">
            <Textarea
              value={testText}
              onChange={(event) => setTestText(event.target.value.slice(0, MAX_REGEX_TEXT))}
              placeholder={t('regex.testPlaceholder')}
              aria-label={t('regex.testText')}
              spellCheck={false}
              className="dp-code min-h-[140px] resize-y border-0 bg-transparent px-1 py-1 text-[11.5px] leading-[1.8] focus:bg-transparent focus:ring-0"
            />
            <div className="min-h-[210px] flex-1 overflow-auto rounded-xl border border-line bg-code p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/60">
                  <Sparkles size={10} className="text-accent-strong" />
                  {t('regex.highlight')}
                </span>
                {running && <LoaderCircle size={11} className="animate-spin text-accent-strong" />}
              </div>
              {hasText ? (
                <p className="dp-code whitespace-pre-wrap break-words text-[11.5px] leading-[1.85] text-muted">
                  {segments.map((segment, index) =>
                    segment.matchIndex === null ? (
                      <span key={index}>{segment.text}</span>
                    ) : (
                      <mark key={index} className="regex-mark">
                        {segment.text}
                      </mark>
                    )
                  )}
                </p>
              ) : (
                <p className="py-12 text-center text-[11px] text-muted/50">{t('regex.empty')}</p>
              )}
            </div>
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={10} className="text-teal" />
              {t('regex.workerNote')}
            </span>
            {testText.length >= MAX_REGEX_TEXT && (
              <span className="text-warning">{t('regex.tooLarge')}</span>
            )}
          </footer>
        </section>

        <section className="dp-card flex min-h-[460px] flex-col overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Regex size={13} className="text-accent-strong" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('regex.matches')}
              </h2>
            </div>
            <div className="flex items-center gap-2" aria-live="polite">
              {running ? (
                <span className="flex items-center gap-1.5 text-[10px] text-muted">
                  <LoaderCircle size={10} className="animate-spin" />
                  {t('common.loading')}
                </span>
              ) : (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-medium',
                    matches.length > 0
                      ? 'border-success/20 bg-success/10 text-success'
                      : 'border-line bg-surface text-muted'
                  )}
                >
                  {matches.length > 0 && <CircleCheck size={9} />}
                  {t('regex.matchCount', { count: formatNumber(matches.length, language) })}
                </span>
              )}
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-3">
            {!hasPattern || !hasText ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-4 text-center">
                <Regex size={22} className="text-muted/35" />
                <p className="mt-3 max-w-[220px] text-[11px] leading-relaxed text-muted">
                  {t('regex.empty')}
                </p>
              </div>
            ) : running && matches.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center">
                <LoaderCircle size={22} className="animate-spin text-accent-strong" />
              </div>
            ) : error || timedOut ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-5 text-center">
                <CircleAlert size={20} className="text-warning" />
                <p className="mt-2.5 text-[11px] leading-relaxed text-warning">
                  {timedOut ? t('regex.timeout') : t('regex.error')}
                </p>
                {error && (
                  <p className="mt-1.5 break-all font-mono text-[9px] text-muted">{error}</p>
                )}
              </div>
            ) : matches.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-4 text-center">
                <CircleAlert size={20} className="text-muted/40" />
                <p className="mt-2.5 text-[11px] text-muted">{t('regex.noMatches')}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {matches.map((match, index) => (
                  <MatchCard key={`${match.index}-${index}`} match={match} index={index} />
                ))}
                {truncated && (
                  <p className="rounded-lg border border-warning/20 bg-warning/8 px-2.5 py-2 text-[9.5px] text-warning">
                    {t('regex.truncated', {
                      count: formatNumber(MAX_REGEX_MATCHES, language)
                    })}
                  </p>
                )}
              </div>
            )}
          </div>

          <footer className="border-t border-line px-4 py-2 text-[9px] text-muted/60">
            {t('common.localOnly')}
          </footer>
        </section>
      </div>
    </div>
  )
}
