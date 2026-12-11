import { useMemo, useState } from 'react'
import {
  Braces,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CodeXml,
  Download,
  ListTree,
  Minimize2,
  SearchCheck,
  Trash,
  WandSparkles
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { useCopy } from '@/hooks/useCopy'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { saveFile } from '@/lib/file'
import {
  MAX_JSON_LENGTH,
  SAMPLE_JSON,
  countJsonNodes,
  formatJson,
  jsonRootType,
  minifyJson,
  parseJson,
  tokenizeJson,
  type JsonError,
  type JsonValue
} from '@/lib/json'
import { cn, countCharacters, formatNumber, stripIpcError } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Select, Textarea } from '@/components/ui/Input'
import { EmptyState } from '@/components/EmptyState'

type JsonMode = 'format' | 'minify' | 'validate' | 'tree'

const tokenClasses: Record<string, string> = {
  key: 'text-[var(--dp-json-key)]',
  string: 'text-[var(--dp-json-string)]',
  number: 'text-[var(--dp-json-number)]',
  boolean: 'text-[var(--dp-json-bool)]',
  null: 'text-[var(--dp-json-null)]',
  punctuation: 'text-[var(--dp-json-punct)]',
  other: 'text-ink'
}

function HighlightedJson({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeJson(text), [text])
  return (
    <pre className="dp-code min-h-full whitespace-pre-wrap break-words p-4 text-ink">
      {tokens.map((token, index) => (
        <span key={index} className={tokenClasses[token.type] ?? 'text-ink'}>
          {token.text}
        </span>
      ))}
    </pre>
  )
}

function primitivePreview(value: JsonValue): string {
  if (typeof value === 'string') {
    const truncated = value.length > 80 ? `${value.slice(0, 80)}…` : value
    return `"${truncated}"`
  }
  if (value === null) return 'null'
  return String(value)
}

function valueClass(value: JsonValue): string {
  if (value === null) return tokenClasses.null ?? ''
  if (typeof value === 'string') return tokenClasses.string ?? ''
  if (typeof value === 'number') return tokenClasses.number ?? ''
  if (typeof value === 'boolean') return tokenClasses.boolean ?? ''
  return 'text-muted'
}

const MAX_TREE_CHILDREN = 200

function JsonNode({
  label,
  value,
  depth,
  path
}: {
  label: string
  value: JsonValue
  depth: number
  path: string
}) {
  const [expanded, setExpanded] = useState(depth < 2)
  const isArray = Array.isArray(value)
  const isObject = value !== null && typeof value === 'object' && !isArray
  const expandable = isArray || isObject
  const entries: Array<[string, JsonValue]> = isArray
    ? (value as JsonValue[]).map((item, index) => [String(index), item])
    : isObject
      ? Object.entries(value as Record<string, JsonValue>)
      : []
  const visibleEntries = entries.slice(0, MAX_TREE_CHILDREN)
  const hiddenCount = entries.length - visibleEntries.length

  return (
    <div className={cn(depth > 0 && 'ml-3 border-l border-line/70 pl-2')}>
      <button
        type="button"
        onClick={() => expandable && setExpanded((current) => !current)}
        className={cn(
          'group flex w-full items-center gap-1.5 rounded-md py-[3px] pr-1 text-left transition hover:bg-hover',
          !expandable && 'cursor-default'
        )}
        aria-expanded={expandable ? expanded : undefined}
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center text-muted/60">
          {expandable ? (
            <ChevronRight
              size={12}
              className={cn('transition-transform duration-150', expanded && 'rotate-90')}
              aria-hidden="true"
            />
          ) : (
            <span className="h-[3px] w-[3px] rounded-full bg-muted/50" />
          )}
        </span>
        <span
          className={cn(
            'shrink-0 truncate font-mono text-[11.5px]',
            /^\d+$/.test(label) ? 'text-muted/70' : tokenClasses.key
          )}
        >
          {/^\d+$/.test(label) ? `[${label}]` : label}
        </span>
        <span className="text-[11px] text-muted/40">:</span>
        {expandable ? (
          <>
            <span className="rounded border border-line bg-surface px-1 py-px text-[9px] font-medium uppercase tracking-wide text-muted">
              {isArray ? `array[${entries.length}]` : `{${entries.length}}`}
            </span>
            {!expanded && (
              <span className="min-w-0 truncate font-mono text-[10px] text-muted/45">
                {isArray ? '[…]' : '{…}'}
              </span>
            )}
          </>
        ) : (
          <span className={cn('min-w-0 truncate font-mono text-[11.5px]', valueClass(value))}>
            {primitivePreview(value)}
          </span>
        )}
      </button>
      {expandable && expanded && (
        <div>
          {visibleEntries.map(([key, child]) => (
            <JsonNode
              key={`${path}.${key}`}
              label={key}
              value={child}
              depth={depth + 1}
              path={`${path}.${key}`}
            />
          ))}
          {hiddenCount > 0 && (
            <p className="py-1 pl-6 text-[10px] italic text-muted/60">
              +{hiddenCount} more…
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function ErrorPanel({ error }: { error: JsonError }) {
  const { t } = useI18n()
  return (
    <div className="rounded-xl border border-danger/20 bg-danger/8 p-3.5" role="alert">
      <div className="flex items-start gap-2.5">
        <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-danger">{t('json.errorTitle')}</p>
          <p className="mt-1 break-words font-mono text-[10.5px] leading-relaxed text-danger/80">
            {error.message}
          </p>
          <p className="mt-1.5 text-[10px] text-muted">
            {t('json.errorAt', { line: error.line, column: error.column })}
          </p>
        </div>
      </div>
    </div>
  )
}

export function JsonTool() {
  const { t, language } = useI18n()
  const copy = useCopy()
  const addToast = useToastStore((state) => state.addToast)
  const [mode, setMode] = useState<JsonMode>('format')
  const [indent, setIndent] = useState('2')
  const [input, setInput] = useState('')
  const debouncedInput = useDebouncedValue(input, 240)

  const tooLarge = input.length > MAX_JSON_LENGTH
  const activeInput = tooLarge ? '' : debouncedInput
  const parsed = useMemo(
    () => (activeInput.trim() ? parseJson(activeInput) : null),
    [activeInput]
  )
  const error = parsed && !parsed.ok ? parsed.error : null
  const value = parsed?.ok ? parsed.value : null
  const nodeCount = parsed?.ok ? countJsonNodes(parsed.value) : 0
  const rootType = parsed?.ok ? jsonRootType(parsed.value) : '—'

  const output = useMemo(() => {
    if (!activeInput.trim() || mode === 'tree' || mode === 'validate') return ''
    const result =
      mode === 'format'
        ? formatJson(activeInput, indent === 'tab' ? '\t' : Number(indent))
        : minifyJson(activeInput)
    return result.ok ? result.text : ''
  }, [activeInput, indent, mode])

  const lineCount = input ? input.split('\n').length : 0
  const charCount = countCharacters(input)
  const isEmpty = !input.trim()

  const modeOptions = [
    { value: 'format' as const, label: t('json.tab.format'), icon: Braces },
    { value: 'minify' as const, label: t('json.tab.minify'), icon: Minimize2 },
    { value: 'validate' as const, label: t('json.tab.validate'), icon: SearchCheck },
    { value: 'tree' as const, label: t('json.tab.tree'), icon: ListTree }
  ]

  const handleSave = async () => {
    if (!output) return
    try {
      const result = await saveFile({
        defaultName: mode === 'minify' ? 'devpocket-minified.json' : 'devpocket-formatted.json',
        content: output,
        encoding: 'utf8',
        filters: [{ name: 'JSON', extensions: ['json'] }]
      })
      if (!result.canceled && result.fileName) {
        addToast(t('toast.saved', { name: result.fileName }), 'success')
      }
    } catch (saveError) {
      addToast(stripIpcError(saveError) || t('toast.saveFailed'), 'error')
    }
  }

  const outputTitle =
    mode === 'format'
      ? t('json.formatted')
      : mode === 'minify'
        ? t('json.minifiedShort')
        : mode === 'validate'
          ? t('json.status')
          : t('json.tab.tree')

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          options={modeOptions}
          value={mode}
          onChange={setMode}
          ariaLabel={t('tool.json.name')}
        />
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'format' && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium text-muted">{t('json.indent')}</span>
              <Select
                value={indent}
                onChange={(event) => setIndent(event.target.value)}
                className="h-8 w-[118px] text-[11px]"
                aria-label={t('json.indent')}
              >
                <option value="2">{t('json.indent2')}</option>
                <option value="4">{t('json.indent4')}</option>
                <option value="tab">{t('json.indentTab')}</option>
              </Select>
            </div>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setInput(SAMPLE_JSON)}
            disabled={input.length > MAX_JSON_LENGTH}
          >
            <WandSparkles size={13} />
            {t('json.loadSample')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setInput('')}
            disabled={isEmpty}
            aria-label={t('common.clear')}
          >
            <Trash size={13} />
            {t('common.clear')}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <section className="dp-card flex min-h-[500px] flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <CodeXml size={13} className="text-accent-strong" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('json.input')}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted/70">
              <span>{formatNumber(charCount, language)}</span>
              <span className="text-muted/30">·</span>
              <span>{formatNumber(lineCount, language)} L</span>
            </div>
          </header>

          <div className="relative flex-1 p-3">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t('json.placeholder')}
              aria-label={t('json.input')}
              spellCheck={false}
              className="dp-code h-full min-h-[390px] resize-none border-0 bg-transparent px-1 py-1 text-[12px] leading-[1.75] focus:bg-transparent focus:ring-0"
            />
          </div>

          <footer className="border-t border-line px-4 py-2.5" aria-live="polite">
            {tooLarge ? (
              <p className="flex items-center gap-2 text-[10.5px] text-warning">
                <CircleAlert size={12} /> {t('json.tooLarge')}
              </p>
            ) : isEmpty ? (
              <p className="text-[10.5px] text-muted">{t('json.empty')}</p>
            ) : error ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px]">
                <span className="flex items-center gap-1.5 font-medium text-danger">
                  <CircleAlert size={12} /> {t('json.invalid')}
                </span>
                <span className="text-muted">
                  {t('json.lineColumn', { line: error.line, column: error.column })}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]">
                <span className="flex items-center gap-1.5 font-medium text-success">
                  <CircleCheck size={12} /> {t('json.valid')}
                </span>
                <span className="text-muted">
                  {t('json.root')}: <span className="font-mono text-ink">{rootType}</span>
                </span>
                <span className="text-muted">
                  {t('json.nodes', { count: formatNumber(nodeCount, language) })}
                </span>
              </div>
            )}
          </footer>
        </section>

        <section className="dp-card flex min-h-[500px] flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Braces size={13} className="text-teal" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {outputTitle}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {output && (
                <>
                  <CopyButton value={output} showLabel={false} variant="ghost" size="sm" />
                  <IconButton
                    label={t('json.download')}
                    icon={<Download size={14} />}
                    onClick={handleSave}
                    className="h-7 w-7"
                  />
                </>
              )}
            </div>
          </header>

          <div className="min-h-[420px] flex-1 overflow-auto">
            {tooLarge ? (
              <div className="p-4">
                <EmptyState
                  icon={CircleAlert}
                  title={t('json.tooLarge')}
                  description={t('json.emptyDesc')}
                  compact
                />
              </div>
            ) : isEmpty ? (
              <div className="p-4">
                <EmptyState
                  icon={Braces}
                  title={t('json.empty')}
                  description={t('json.emptyDesc')}
                  compact
                />
              </div>
            ) : error ? (
              <div className="space-y-3 p-4">
                <ErrorPanel error={error} />
                <p className="text-[10.5px] text-muted">{t('json.validationFailed')}</p>
              </div>
            ) : mode === 'tree' ? (
              <div className="p-3">
                {value !== null || parsed?.ok ? (
                  <>
                    <div className="mb-2 flex items-center justify-between rounded-lg border border-line bg-surface/50 px-2.5 py-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-wide text-muted">
                        {t('json.root')} · {rootType}
                      </span>
                      <span className="text-[10px] text-muted">
                        {t('json.nodes', { count: formatNumber(nodeCount, language) })}
                      </span>
                    </div>
                    <JsonNode label="$" value={value as JsonValue} depth={0} path="$" />
                  </>
                ) : null}
              </div>
            ) : mode === 'validate' ? (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-success/20 bg-success/10 text-success">
                  <Check size={22} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <p className="mt-4 text-sm font-medium text-ink">{t('json.validationPassed')}</p>
                <p className="mt-1 text-xs text-muted">
                  {t('json.validDesc', { type: rootType })}
                </p>
                <div className="mt-5 grid w-full max-w-xs grid-cols-2 gap-2">
                  <div className="rounded-lg border border-line bg-surface/60 px-3 py-2 text-left">
                    <p className="text-[9px] uppercase tracking-wide text-muted/70">
                      {t('json.root')}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink">{rootType}</p>
                  </div>
                  <div className="rounded-lg border border-line bg-surface/60 px-3 py-2 text-left">
                    <p className="text-[9px] uppercase tracking-wide text-muted/70">
                      {t('json.nodes', { count: '' }).trim()}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink">
                      {formatNumber(nodeCount, language)}
                    </p>
                  </div>
                </div>
              </div>
            ) : output ? (
              <HighlightedJson text={output} />
            ) : (
              <div className="p-4">
                <EmptyState
                  icon={Braces}
                  title={t('json.noOutputYet')}
                  description={t('json.emptyDesc')}
                  compact
                />
              </div>
            )}
          </div>

          {mode === 'tree' && parsed?.ok && (
            <footer className="border-t border-line px-4 py-2 text-[10px] text-muted">
              {t('json.treeHint')}
            </footer>
          )}
        </section>
      </div>

      <p className="flex items-center gap-2 px-1 text-[10px] text-muted/70">
        <CircleCheck size={11} className="text-teal" aria-hidden="true" />
        {t('json.emptyDesc')}
        {output && (
          <button
            type="button"
            onClick={() => void copy(output)}
            className="ml-auto text-accent-strong hover:underline"
          >
            {t('common.copy')}
          </button>
        )}
      </p>
    </div>
  )
}
