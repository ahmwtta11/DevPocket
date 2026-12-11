import { useState } from 'react'
import {
  CaseSensitive,
  Eraser,
  FileText,
  ListOrdered,
  Pilcrow,
  Repeat2,
  Sparkles,
  TextCursorInput,
  Trash,
  WholeWord
} from 'lucide-react'
import type { TranslationKey } from '@/i18n/translations'
import { useI18n } from '@/i18n'
import { cn, formatNumber } from '@/lib/utils'
import {
  convertTextCase,
  escapeText,
  generateLorem,
  lineStats,
  removeDuplicateLines,
  reverseText,
  slugify,
  sortLines,
  textStats,
  unescapeText,
  type CaseMode,
  type EscapeMode,
  type ReverseMode,
  type SortMode
} from '@/lib/text'
import { TransformTool } from '@/components/tools/TransformTool'
import { ChoiceChips, FieldLabel, Stat, ToolPanel, type ChoiceOption } from '@/components/tools/ToolKit'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Textarea } from '@/components/ui/Input'

const SAMPLE_TEXT = `DevPocket is a local-first developer toolkit.
Every tool runs on your machine.
No uploads, no accounts, no telemetry.`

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

function CounterInput({
  value,
  onChange
}: {
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useI18n()
  return (
    <ToolPanel
      icon={TextCursorInput}
      title={t('common.input')}
      actions={
        <>
          <Button variant="ghost" size="sm" onClick={() => onChange(SAMPLE_TEXT)}>
            <Sparkles size={12} />
            {t('common.example')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onChange('')} disabled={!value}>
            <Trash size={12} />
          </Button>
        </>
      }
      footer={
        <>
          <span>{t('common.localOnly')}</span>
          <span className="font-mono">{t('counter.live')}</span>
        </>
      }
    >
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('counter.placeholder')}
        className="min-h-[420px] flex-1 resize-none text-[13px] leading-relaxed"
      />
    </ToolPanel>
  )
}

export function WordCounterTool() {
  const { t, language } = useI18n()
  const [input, setInput] = useState('')
  const stats = textStats(input)
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <CounterInput value={input} onChange={setInput} />
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Stat label={t('counter.words')} value={formatNumber(stats.words, language)} accent />
          <Stat label={t('counter.characters')} value={formatNumber(stats.characters, language)} />
          <Stat label={t('counter.charactersNoSpaces')} value={formatNumber(stats.charactersNoSpaces, language)} />
          <Stat label={t('counter.sentences')} value={formatNumber(stats.sentences, language)} />
          <Stat label={t('counter.paragraphs')} value={formatNumber(stats.paragraphs, language)} />
          <Stat
            label={t('counter.readingTime')}
            value={t('common.minutes', { count: formatNumber(stats.readingMinutes, language) })}
          />
        </div>
        <ToolPanel icon={WholeWord} title={t('counter.summary')}>
          <div className="space-y-2 text-[11px] text-muted">
            <p>{t('counter.wordHint', { count: formatNumber(stats.words, language) })}</p>
            <p>{t('counter.readingHint')}</p>
            <p className="font-mono text-[10px] text-muted/60">{t('counter.utf8Hint')}</p>
          </div>
        </ToolPanel>
      </div>
    </div>
  )
}

export function CharacterCounterTool() {
  const { t, language } = useI18n()
  const [input, setInput] = useState('')
  const stats = textStats(input)
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <CounterInput value={input} onChange={setInput} />
      <div className="grid grid-cols-2 gap-2 content-start">
        <Stat label={t('counter.characters')} value={formatNumber(stats.characters, language)} accent />
        <Stat label={t('counter.charactersNoSpaces')} value={formatNumber(stats.charactersNoSpaces, language)} />
        <Stat label={t('counter.bytes')} value={formatNumber(stats.bytes, language)} hint="UTF-8" />
        <Stat label={t('counter.words')} value={formatNumber(stats.words, language)} />
        <Stat label={t('counter.lines')} value={formatNumber(stats.lines, language)} />
        <Stat label={t('counter.uniqueWords')} value={formatNumber(stats.uniqueWords, language)} />
        <div className="col-span-2">
          <ToolPanel icon={CaseSensitive} title={t('counter.characterNote')}>
            <p className="text-[11px] leading-relaxed text-muted">{t('counter.characterHint')}</p>
          </ToolPanel>
        </div>
      </div>
    </div>
  )
}

export function LineCounterTool() {
  const { t, language } = useI18n()
  const [input, setInput] = useState('')
  const stats = lineStats(input)
  const lines = input ? input.split(/\r?\n/) : []
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <CounterInput value={input} onChange={setInput} />
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Stat label={t('counter.lines')} value={formatNumber(stats.total, language)} accent />
          <Stat label={t('counter.nonEmptyLines')} value={formatNumber(stats.nonEmpty, language)} />
          <Stat label={t('counter.emptyLines')} value={formatNumber(stats.empty, language)} />
          <Stat label={t('counter.uniqueLines')} value={formatNumber(stats.unique, language)} />
          <Stat label={t('counter.averageLine')} value={formatNumber(stats.averageLength, language)} />
          <Stat label={t('counter.longestLine')} value={formatNumber(stats.longestLength, language)} />
        </div>
        <ToolPanel icon={ListOrdered} title={t('counter.linePreview')}>
          <div className="max-h-[210px] overflow-auto rounded-lg border border-line bg-surface/50 p-2 font-mono text-[10.5px] leading-relaxed">
            {lines.length > 0 ? (
              lines.map((line, index) => (
                <div key={`${index}-${line.slice(0, 8)}`} className="flex gap-2">
                  <span className="w-7 shrink-0 select-none text-right text-muted/40">{index + 1}</span>
                  <span className="whitespace-pre-wrap break-words text-ink/80">{line || ' '}</span>
                </div>
              ))
            ) : (
              <p className="p-2 text-muted/60">{t('common.outputEmpty')}</p>
            )}
          </div>
        </ToolPanel>
      </div>
    </div>
  )
}

const CASE_OPTIONS: CaseMode[] = [
  'upper',
  'lower',
  'title',
  'sentence',
  'camel',
  'pascal',
  'snake',
  'kebab',
  'constant',
  'alternating',
  'inverse'
]

const CASE_KEYS: Record<CaseMode, TranslationKey> = {
  upper: 'case.upper',
  lower: 'case.lower',
  title: 'case.title',
  sentence: 'case.sentence',
  camel: 'case.camel',
  pascal: 'case.pascal',
  snake: 'case.snake',
  kebab: 'case.kebab',
  constant: 'case.constant',
  alternating: 'case.alternating',
  inverse: 'case.inverse'
}

export function TextCaseTool() {
  const { t, locale } = useI18n()
  const [mode, setMode] = useState<CaseMode>('title')
  const options: ChoiceOption<CaseMode>[] = CASE_OPTIONS.map((value) => ({
    value,
    label: t(CASE_KEYS[value])
  }))
  return (
    <TransformTool
      inputId="text-case-input"
      inputLabel={t('common.input')}
      outputLabel={t('common.output')}
      sample="DevPocket is a local-first developer toolkit."
      placeholder={t('counter.placeholder')}
      transform={(input) => ({ ok: true, output: convertTextCase(input, mode, locale) })}
      options={
        <div className="space-y-2">
          <FieldLabel>{t('case.mode')}</FieldLabel>
          <ChoiceChips
            options={options}
            value={mode}
            onChange={setMode}
            ariaLabel={t('case.mode')}
          />
        </div>
      }
    />
  )
}

export function RemoveDuplicatesTool() {
  const { t } = useI18n()
  const [ignoreCase, setIgnoreCase] = useState(true)
  const [trim, setTrim] = useState(true)
  const [removeEmpty, setRemoveEmpty] = useState(true)
  const [keepLast, setKeepLast] = useState(false)
  return (
    <TransformTool
      inputId="dedupe-input"
      inputLabel={t('common.input')}
      outputLabel={t('common.output')}
      sample={'apple\nbanana\nApple\n  banana  \ncherry\ncherry'}
      placeholder={t('dedupe.placeholder')}
      transform={(input) => ({
        ok: true,
        output: removeDuplicateLines(input, { ignoreCase, trim, removeEmpty, keepLast })
      })}
      options={
        <div className="flex flex-wrap gap-1.5">
          <ToggleChip label={t('dedupe.ignoreCase')} value={ignoreCase} onChange={setIgnoreCase} />
          <ToggleChip label={t('dedupe.trim')} value={trim} onChange={setTrim} />
          <ToggleChip label={t('dedupe.removeEmpty')} value={removeEmpty} onChange={setRemoveEmpty} />
          <ToggleChip label={t('dedupe.keepLast')} value={keepLast} onChange={setKeepLast} />
        </div>
      }
    />
  )
}

export function SortLinesTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<SortMode>('text')
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc')
  const [ignoreCase, setIgnoreCase] = useState(true)
  const [removeEmpty, setRemoveEmpty] = useState(true)
  const [trim, setTrim] = useState(true)
  return (
    <TransformTool
      inputId="sort-lines-input"
      inputLabel={t('common.input')}
      outputLabel={t('common.output')}
      sample={'banana\nApple\ncherry\n10\n2\n1'}
      placeholder={t('dedupe.placeholder')}
      transform={(input) => ({
        ok: true,
        output: sortLines(input, { mode, direction, ignoreCase, removeEmpty, trim })
      })}
      options={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <ChoiceChips
              options={[
                { value: 'text', label: t('sort.text') },
                { value: 'number', label: t('sort.number') },
                { value: 'length', label: t('sort.length') }
              ]}
              value={mode}
              onChange={setMode}
              ariaLabel={t('sort.mode')}
            />
            <ChoiceChips
              options={[
                { value: 'asc', label: t('sort.ascending') },
                { value: 'desc', label: t('sort.descending') }
              ]}
              value={direction}
              onChange={setDirection}
              ariaLabel={t('sort.direction')}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <ToggleChip label={t('dedupe.ignoreCase')} value={ignoreCase} onChange={setIgnoreCase} />
            <ToggleChip label={t('dedupe.removeEmpty')} value={removeEmpty} onChange={setRemoveEmpty} />
            <ToggleChip label={t('dedupe.trim')} value={trim} onChange={setTrim} />
          </div>
        </div>
      }
    />
  )
}

export function ReverseTextTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<ReverseMode>('characters')
  return (
    <TransformTool
      inputId="reverse-input"
      inputLabel={t('common.input')}
      outputLabel={t('common.output')}
      sample="DevPocket runs locally."
      placeholder={t('counter.placeholder')}
      transform={(input) => ({ ok: true, output: reverseText(input, mode) })}
      options={
        <div className="space-y-2">
          <FieldLabel>{t('reverse.mode')}</FieldLabel>
          <ChoiceChips
            options={[
              { value: 'characters', label: t('reverse.characters') },
              { value: 'words', label: t('reverse.words') },
              { value: 'lines', label: t('reverse.lines') }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('reverse.mode')}
          />
        </div>
      }
    />
  )
}

export function SlugTool() {
  const { t } = useI18n()
  const [separator, setSeparator] = useState<'-' | '_'>('-')
  const [lowercase, setLowercase] = useState(true)
  const [maxLength, setMaxLength] = useState(0)
  return (
    <TransformTool
      inputId="slug-input"
      inputLabel={t('common.input')}
      outputLabel={t('common.output')}
      sample="İstanbul'da Güzel Günler — DevPocket"
      placeholder={t('slug.placeholder')}
      transform={(input) => ({ ok: true, output: slugify(input, { separator, lowercase, maxLength }) })}
      options={
        <div className="flex flex-wrap items-center gap-3">
          <ChoiceChips
            options={[
              { value: '-', label: t('slug.hyphen') },
              { value: '_', label: t('slug.underscore') }
            ]}
            value={separator}
            onChange={setSeparator}
            ariaLabel={t('slug.separator')}
          />
          <ToggleChip label={t('slug.lowercase')} value={lowercase} onChange={setLowercase} />
          <label className="flex items-center gap-2 text-[10px] text-muted">
            <span>{t('slug.maxLength')}</span>
            <Input
              type="number"
              min={0}
              max={200}
              value={maxLength}
              onChange={(event) => {
                const value = Number.parseInt(event.target.value, 10)
                setMaxLength(Number.isFinite(value) ? Math.min(200, Math.max(0, value)) : 0)
              }}
              className="h-8 w-[72px] font-mono text-[11px]"
            />
          </label>
        </div>
      }
    />
  )
}

export function LoremIpsumTool() {
  const { t, language } = useI18n()
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs')
  const [count, setCount] = useState(3)
  const [startWithLorem, setStartWithLorem] = useState(true)
  const [output, setOutput] = useState(() =>
    generateLorem({ unit: 'paragraphs', count: 3, startWithLorem: true })
  )

  const generate = () => {
    setOutput(generateLorem({ unit, count, startWithLorem }))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <ToolPanel icon={Pilcrow} title={t('lorem.settings')}>
        <div className="space-y-4">
          <div>
            <FieldLabel>{t('lorem.unit')}</FieldLabel>
            <ChoiceChips
              className="mt-2"
              options={[
                { value: 'paragraphs', label: t('lorem.paragraphs') },
                { value: 'sentences', label: t('lorem.sentences') },
                { value: 'words', label: t('lorem.words') }
              ]}
              value={unit}
              onChange={setUnit}
              ariaLabel={t('lorem.unit')}
            />
          </div>
          <label className="block">
            <FieldLabel>{t('lorem.count')}</FieldLabel>
            <Input
              type="number"
              min={1}
              max={200}
              value={count}
              onChange={(event) => {
                const value = Number.parseInt(event.target.value, 10)
                setCount(Number.isFinite(value) ? Math.min(200, Math.max(1, value)) : 1)
              }}
              className="mt-2 h-9 w-[110px] font-mono text-[11px]"
            />
          </label>
          <ToggleChip
            label={t('lorem.startWithLorem')}
            value={startWithLorem}
            onChange={setStartWithLorem}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="md" onClick={generate}>
              <Repeat2 size={14} />
              {t('lorem.generate')}
            </Button>
            <Button variant="ghost" size="md" onClick={() => setOutput('')} disabled={!output}>
              <Eraser size={13} />
              {t('common.clear')}
            </Button>
          </div>
          <p className="text-[10px] leading-relaxed text-muted/70">{t('lorem.note')}</p>
        </div>
      </ToolPanel>
      <ToolPanel
        icon={FileText}
        title={t('common.output')}
        actions={
          <CopyButton value={output} label={t('common.output')} showLabel={false} variant="ghost" size="sm" />
        }
        footer={
          <>
            <span>{t('common.characterCount', { count: formatNumber(Array.from(output).length, language) })}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        {output ? (
          <pre className="min-h-[420px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-4 text-[13px] leading-relaxed text-ink">
            {output}
          </pre>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-6 py-12 text-center">
            <Pilcrow size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('common.outputEmpty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

const ESCAPED_SAMPLES: Record<EscapeMode, string> = {
  json: 'Line 1\\n"quoted" \\\\ path\\ttab',
  javascript: 'Line 1\\n"quoted" \\\\ path\\ttab',
  sql: "O''Brien"
}

export function EscapeTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<EscapeMode>('json')
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  return (
    <TransformTool
      key={`${mode}-${direction}`}
      inputId="escape-input"
      inputLabel={direction === 'encode' ? t('escape.plain') : t('escape.escaped')}
      outputLabel={direction === 'encode' ? t('escape.escaped') : t('escape.plain')}
      sample={direction === 'encode' ? 'Line 1\n"quoted" \\ path\ttab' : ESCAPED_SAMPLES[mode]}
      placeholder={t('escape.placeholder')}
      transform={(input) => {
        try {
          return {
            ok: true,
            output: direction === 'encode' ? escapeText(input, mode) : unescapeText(input, mode)
          }
        } catch (error) {
          return { ok: false, message: error instanceof Error ? error.message : String(error) }
        }
      }}
      options={
        <div className="space-y-2">
          <ChoiceChips
            options={[
              { value: 'json', label: 'JSON' },
              { value: 'javascript', label: 'JavaScript' },
              { value: 'sql', label: 'SQL' }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('escape.mode')}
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
