import { useMemo, useState, type ReactNode } from 'react'
import { Download, ScanText, Sparkles, TextCursorInput, Trash } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { saveFile } from '@/lib/file'
import { countCharacters, formatNumber, stripIpcError } from '@/lib/utils'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Textarea } from '@/components/ui/Input'
import { ErrorNotice, ToolPanel } from './ToolKit'

export type TransformOutcome = { ok: true; output: string } | { ok: false; message?: string }

interface TransformToolProps {
  inputId: string
  inputLabel: string
  outputLabel: string
  sample: string
  transform: (input: string) => TransformOutcome
  options?: ReactNode
  placeholder?: string
  emptyHint?: string
  downloadName?: string
  inputMonospace?: boolean
  outputMonospace?: boolean
  footerNote?: string
}

export function TransformTool({
  inputId,
  inputLabel,
  outputLabel,
  sample,
  transform,
  options,
  placeholder,
  emptyHint,
  downloadName = 'devpocket-output.txt',
  inputMonospace = true,
  outputMonospace = true,
  footerNote
}: TransformToolProps) {
  const { t, language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [input, setInput] = useState('')
  const [showOutput, setShowOutput] = useState(false)

  const result = useMemo(() => (input.length > 0 ? transform(input) : null), [input, transform])
  const output = result?.ok ? result.output : ''
  const error = result && !result.ok ? (result.message ?? t('common.invalidInput')) : null
  const visibleOutput = showOutput ? output : ''
  const visibleError = showOutput ? error : null

  const handleDownload = async () => {
    if (!visibleOutput) return
    try {
      const result = await saveFile({
        defaultName: downloadName,
        content: visibleOutput,
        encoding: 'utf8',
        filters: [{ name: 'Text', extensions: ['txt'] }]
      })
      if (!result.canceled && result.fileName) {
        addToast(t('toast.saved', { name: result.fileName }), 'success')
      }
    } catch (saveError) {
      addToast(stripIpcError(saveError) || t('toast.saveFailed'), 'error')
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <ToolPanel
        icon={TextCursorInput}
        title={inputLabel}
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInput(sample)
                setShowOutput(true)
              }}
            >
              <Sparkles size={12} />
              {t('common.example')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInput('')
                setShowOutput(false)
              }}
              disabled={!input}
              aria-label={t('common.clear')}
            >
              <Trash size={12} />
            </Button>
          </>
        }
        footer={
          <>
            <span>
              {t('common.characterCount', { count: formatNumber(countCharacters(input), language) })} ·{' '}
              {t('common.lineCount', {
                count: formatNumber(input ? input.split(/\r?\n/).length : 0, language)
              })}
            </span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        {options && <div className="mb-3">{options}</div>}
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
        >
          {inputLabel}
        </label>
        <Textarea
          id={inputId}
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            setShowOutput(event.target.value.length > 0)
          }}
          placeholder={placeholder}
          spellCheck={false}
          className={
            inputMonospace
              ? 'min-h-[300px] flex-1 resize-none font-mono text-[12px] leading-relaxed'
              : 'min-h-[300px] flex-1 resize-none text-[13px] leading-relaxed'
          }
        />
      </ToolPanel>

      <ToolPanel
        icon={ScanText}
        title={outputLabel}
        actions={
          visibleOutput ? (
            <>
              <CopyButton value={visibleOutput} showLabel={false} variant="ghost" size="sm" />
              <IconButton
                label={t('common.download')}
                icon={<Download size={14} />}
                onClick={() => void handleDownload()}
                className="h-7 w-7"
              />
            </>
          ) : null
        }
        footer={
          <>
            <span>
              {t('common.characterCount', {
                count: formatNumber(countCharacters(visibleOutput), language)
              })}
            </span>
            <span className="font-mono">{footerNote ?? t('common.localOnly')}</span>
          </>
        }
      >
        {visibleError ? (
          <ErrorNotice message={t('common.invalidInput')} detail={error ?? undefined} />
        ) : visibleOutput ? (
          <pre
            className={
              outputMonospace
                ? 'min-h-[300px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[12px] leading-relaxed text-ink'
                : 'min-h-[300px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 text-[13px] leading-relaxed text-ink'
            }
          >
            {visibleOutput}
          </pre>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-6 py-10 text-center">
            <ScanText size={22} className="text-muted/35" />
            <p className="mt-3 max-w-[260px] text-[12px] leading-relaxed text-muted">
              {emptyHint ?? t('common.outputEmpty')}
            </p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}
