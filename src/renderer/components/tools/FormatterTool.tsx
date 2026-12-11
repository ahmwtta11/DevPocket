import { useState, type ReactNode } from 'react'
import {
  Download,
  LoaderCircle,
  ScanText,
  Sparkles,
  TextCursorInput,
  Trash,
  WandSparkles
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { saveFile } from '@/lib/file'
import { countCharacters, formatNumber, stripIpcError } from '@/lib/utils'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Textarea } from '@/components/ui/Input'
import { ErrorNotice, ToolPanel } from './ToolKit'

interface FormatterToolProps {
  inputId: string
  sample: string
  format: (input: string) => Promise<string>
  options?: ReactNode
  placeholder?: string
  downloadName?: string
  downloadExtension?: string
  footerNote?: string
  actionLabel?: string
}

export function FormatterTool({
  inputId,
  sample,
  format,
  options,
  placeholder,
  downloadName = 'devpocket-formatted.txt',
  downloadExtension = 'txt',
  footerNote,
  actionLabel
}: FormatterToolProps) {
  const { t, language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [hasRun, setHasRun] = useState(false)

  const run = async (value: string) => {
    if (!value.trim()) {
      setError(t('common.inputRequired'))
      setHasRun(true)
      setOutput('')
      return
    }
    setLoading(true)
    setError(null)
    setHasRun(true)
    try {
      const formatted = await format(value)
      setOutput(formatted)
    } catch (formatError) {
      setOutput('')
      setError(formatError instanceof Error ? formatError.message : String(formatError))
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!output) return
    try {
      const result = await saveFile({
        defaultName: downloadName,
        content: output,
        encoding: 'utf8',
        filters: [{ name: downloadExtension.toUpperCase(), extensions: [downloadExtension] }]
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
        title={t('common.input')}
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInput(sample)
                void run(sample)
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
                setOutput('')
                setError(null)
                setHasRun(false)
              }}
              disabled={!input && !output}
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
            <span className="font-mono">{footerNote ?? t('common.localOnly')}</span>
          </>
        }
      >
        {options && <div className="mb-3">{options}</div>}
        <Textarea
          id={inputId}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          className="min-h-[300px] flex-1 resize-none font-mono text-[12px] leading-relaxed"
        />
        <div className="mt-3 flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={() => void run(input)}
            loading={loading}
            disabled={!input.trim()}
          >
            <WandSparkles size={14} />
            {actionLabel ?? t('common.format')}
          </Button>
        </div>
      </ToolPanel>

      <ToolPanel
        icon={ScanText}
        title={t('common.output')}
        actions={
          output ? (
            <>
              <CopyButton value={output} showLabel={false} variant="ghost" size="sm" />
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
                count: formatNumber(countCharacters(output), language)
              })}
            </span>
            <span className="font-mono">{footerNote ?? t('common.localOnly')}</span>
          </>
        }
      >
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <LoaderCircle size={24} className="animate-spin text-accent-strong" />
            <p className="mt-3 text-[12px] text-muted">{t('common.formatting')}</p>
          </div>
        ) : error ? (
          <ErrorNotice message={t('common.invalidInput')} detail={error} />
        ) : output ? (
          <pre className="min-h-[300px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[12px] leading-relaxed text-ink">
            {output}
          </pre>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-6 py-10 text-center">
            <ScanText size={22} className="text-muted/35" />
            <p className="mt-3 max-w-[260px] text-[12px] leading-relaxed text-muted">
              {hasRun ? t('common.outputEmpty') : t('common.formatHint')}
            </p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}
