import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Check,
  CircleAlert,
  CircleCheck,
  Columns2,
  Copy,
  GitCompareArrows,
  List,
  Sparkles,
  Trash
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useCopy } from '@/hooks/useCopy'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  DiffLimitError,
  createDiff,
  type DiffResult,
  type DiffRow
} from '@/lib/diff'
import { cn, countCharacters, formatNumber } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'

type DiffView = 'side' | 'unified'

const SAMPLE_ORIGINAL = `function greet(name) {
  console.log("Hello, " + name)
  return true
}

const users = ["Ada", "Grace"]
users.forEach((user) => greet(user))
`

const SAMPLE_MODIFIED = `function greet(name, punctuation = "!") {
  const message = \`Hello, \${name}\${punctuation}\`
  console.log(message)
  return message
}

const users = ["Ada", "Grace", "Linus"]
users.forEach((user) => greet(user))
`

function rowTone(kind: DiffRow['kind'], side: 'left' | 'right'): string {
  switch (kind) {
    case 'removed':
      return 'bg-danger/10'
    case 'added':
      return 'bg-success/10'
    case 'changed':
      return side === 'left' ? 'bg-danger/10' : 'bg-success/10'
    default:
      return ''
  }
}

function lineTone(kind: DiffRow['kind']): string {
  if (kind === 'removed') return 'text-danger'
  if (kind === 'added') return 'text-success'
  if (kind === 'changed') return 'text-warning'
  return 'text-muted/45'
}

function DiffSideCell({
  side,
  value,
  tone,
  kind
}: {
  side: number | null
  value: string | null
  tone: string
  kind: DiffRow['kind']
}) {
  return (
    <div className={cn('flex min-w-0 border-r border-line/60 last:border-r-0', tone)}>
      <span
        className={cn(
          'w-9 shrink-0 select-none border-r border-line/50 py-[3px] pr-2 text-right font-mono text-[9.5px] leading-[1.7]',
          lineTone(kind)
        )}
      >
        {side ?? ''}
      </span>
      <span className="min-w-0 flex-1 whitespace-pre px-2.5 py-[3px] font-mono text-[11px] leading-[1.7] text-ink">
        {value ?? ''}
      </span>
    </div>
  )
}

export function DiffTool() {
  const { t, language } = useI18n()
  const copy = useCopy()
  const [original, setOriginal] = useState('')
  const [modified, setModified] = useState('')
  const [view, setView] = useState<DiffView>('side')
  const [result, setResult] = useState<DiffResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [compared, setCompared] = useState(false)

  const debouncedOriginal = useDebouncedValue(original, 320)
  const debouncedModified = useDebouncedValue(modified, 320)

  const runDiff = (left: string, right: string) => {
    try {
      setResult(createDiff(left, right))
      setError(null)
      setCompared(true)
    } catch (diffError) {
      setResult(null)
      setCompared(true)
      setError(diffError instanceof DiffLimitError ? t('diff.tooLarge') : t('diff.tooLarge'))
    }
  }

  useEffect(() => {
    if (!compared) return
    if (!debouncedOriginal && !debouncedModified) {
      setResult(null)
      setError(null)
      return
    }
    try {
      setResult(createDiff(debouncedOriginal, debouncedModified))
      setError(null)
    } catch {
      setResult(null)
      setError(t('diff.tooLarge'))
    }
  }, [compared, debouncedModified, debouncedOriginal, t])

  const canCompare = original.length > 0 || modified.length > 0

  const handleCompare = () => {
    if (!canCompare) return
    runDiff(original, modified)
  }

  const clearAll = () => {
    setOriginal('')
    setModified('')
    setResult(null)
    setError(null)
    setCompared(false)
  }

  const loadSample = () => {
    setOriginal(SAMPLE_ORIGINAL)
    setModified(SAMPLE_MODIFIED)
    setCompared(false)
    setResult(null)
    setError(null)
  }

  const copyUnified = () => {
    if (!result) return
    const text = result.ops
      .map((op) => `${op.type === 'add' ? '+' : op.type === 'remove' ? '-' : ' '}${op.value}`)
      .join('\n')
    void copy(text)
  }

  const stats = result?.stats
  const isEmpty = !original && !modified

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          options={[
            { value: 'side', label: t('diff.sideBySide'), icon: Columns2 },
            { value: 'unified', label: t('diff.unified'), icon: List }
          ]}
          value={view}
          onChange={setView}
          ariaLabel={t('diff.result')}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={loadSample}
            title={t('common.example')}
          >
            <Sparkles size={13} />
            {t('common.example')}
          </Button>
          <Button size="sm" variant="ghost" onClick={clearAll} disabled={isEmpty}>
            <Trash size={13} />
            {t('diff.clearBoth')}
          </Button>
          <Button size="sm" variant="primary" onClick={handleCompare} disabled={!canCompare}>
            <GitCompareArrows size={13} />
            {t('diff.compare')}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        {[
          {
            key: 'original' as const,
            label: t('diff.original'),
            placeholder: t('diff.placeholderOriginal'),
            value: original,
            onChange: setOriginal,
            tone: 'text-danger'
          },
          {
            key: 'modified' as const,
            label: t('diff.modified'),
            placeholder: t('diff.placeholderModified'),
            value: modified,
            onChange: setModified,
            tone: 'text-success'
          }
        ].map((panel) => (
          <section key={panel.key} className="dp-card flex flex-col overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className={cn('h-1.5 w-1.5 rounded-full bg-current', panel.tone)} />
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {panel.label}
                </h2>
              </div>
              <span className="text-[10px] tabular-nums text-muted/60">
                {formatNumber(countCharacters(panel.value), language)} chars
              </span>
            </header>
            <div className="p-3">
              <Textarea
                value={panel.value}
                onChange={(event) => panel.onChange(event.target.value)}
                placeholder={panel.placeholder}
                aria-label={panel.label}
                spellCheck={false}
                className="dp-code min-h-[210px] resize-y border-0 bg-transparent px-1 py-1 text-[11.5px] leading-[1.75] focus:bg-transparent focus:ring-0"
              />
            </div>
          </section>
        ))}
      </div>

      <section className="dp-card overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ArrowLeftRight size={13} className="text-accent-strong" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('diff.result')}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {stats && (
              <>
                <span className="inline-flex items-center gap-1 rounded-md border border-success/20 bg-success/10 px-1.5 py-0.5 text-[9px] font-medium text-success">
                  +{stats.added}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-danger/20 bg-danger/10 px-1.5 py-0.5 text-[9px] font-medium text-danger">
                  −{stats.removed}
                </span>
                <span className="mx-1 h-3 w-px bg-line" />
              </>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={copyUnified}
              disabled={!result}
              title={t('diff.copyResult')}
            >
              <Copy size={12} />
              {t('diff.copyResult')}
            </Button>
          </div>
        </header>

        {error ? (
          <div className="flex items-start gap-2.5 m-4 rounded-xl border border-warning/25 bg-warning/8 p-3.5" role="alert">
            <CircleAlert size={15} className="mt-0.5 shrink-0 text-warning" />
            <p className="text-[11px] leading-relaxed text-warning">{error}</p>
          </div>
        ) : !compared || !result ? (
          <div className="flex min-h-[190px] flex-col items-center justify-center px-6 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-muted">
              <GitCompareArrows size={19} />
            </span>
            <p className="mt-3 text-[12px] text-muted">{t('diff.empty')}</p>
          </div>
        ) : result.identical ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center px-6 py-8 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-success/20 bg-success/10 text-success">
              <Check size={18} />
            </span>
            <p className="mt-3 text-[12px] font-medium text-ink">{t('diff.noChanges')}</p>
            <p className="mt-1 text-[10px] text-muted">{t('diff.identical')}</p>
          </div>
        ) : view === 'side' ? (
          <div className="max-h-[480px] overflow-auto">
            <div className="sticky top-0 z-10 grid grid-cols-2 border-b border-line bg-surface/95 backdrop-blur">
              <div className="border-r border-line px-4 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                {t('diff.original')}
              </div>
              <div className="px-4 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                {t('diff.modified')}
              </div>
            </div>
            <div>
              {result.rows.map((row, index) => (
                <div key={index} className="grid grid-cols-2 border-b border-line/40 last:border-b-0">
                  <DiffSideCell
                    side={row.left?.number ?? null}
                    value={row.left?.value ?? null}
                    tone={rowTone(row.kind, 'left')}
                    kind={row.kind}
                  />
                  <DiffSideCell
                    side={row.right?.number ?? null}
                    value={row.right?.value ?? null}
                    tone={rowTone(row.kind, 'right')}
                    kind={row.kind}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-h-[480px] overflow-auto">
            <div className="sticky top-0 z-10 flex border-b border-line bg-surface/95 backdrop-blur">
              <span className="w-16 shrink-0 border-r border-line px-2 py-1.5 text-right text-[9px] font-semibold uppercase tracking-[0.1em] text-muted/60">
                {t('diff.line')}
              </span>
              <span className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/60">
                {t('diff.unified')}
              </span>
            </div>
            <div>
              {result.ops.map((op, index) => {
                const tone =
                  op.type === 'add'
                    ? 'bg-success/10'
                    : op.type === 'remove'
                      ? 'bg-danger/10'
                      : ''
                const marker = op.type === 'add' ? '+' : op.type === 'remove' ? '−' : ' '
                const markerTone =
                  op.type === 'add'
                    ? 'text-success'
                    : op.type === 'remove'
                      ? 'text-danger'
                      : 'text-muted/30'
                return (
                  <div key={index} className={cn('flex border-b border-line/30 last:border-b-0', tone)}>
                    <span className="w-16 shrink-0 select-none border-r border-line/40 px-2 py-[3px] text-right font-mono text-[9.5px] leading-[1.7] text-muted/40">
                      {op.oldLine ?? op.newLine ?? ''}
                    </span>
                    <span
                      className={cn(
                        'w-4 shrink-0 select-none text-center font-mono text-[11px] leading-[1.7]',
                        markerTone
                      )}
                    >
                      {marker}
                    </span>
                    <span className="min-w-0 flex-1 whitespace-pre px-2 py-[3px] font-mono text-[11px] leading-[1.7] text-ink">
                      {op.value}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
          <span className="flex items-center gap-1.5">
            <CircleCheck size={10} className="text-success" />+ {stats?.added ?? 0}
            <span className="mx-1 text-muted/25">·</span>
            <span className="text-danger">− {stats?.removed ?? 0}</span>
          </span>
          <span className="flex items-center gap-2">
            <span>{t('diff.legend')}</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              {t('diff.added')}
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-danger" />
              {t('diff.removed')}
            </span>
          </span>
        </footer>
      </section>
    </div>
  )
}
