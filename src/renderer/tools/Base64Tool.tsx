import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  Binary,
  CircleAlert,
  CodeXml,
  Download,
  Sparkles,
  Trash,
  Type
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { saveFile } from '@/lib/file'
import { decodeBase64, encodeBase64 } from '@/lib/base64'
import { countCharacters, formatNumber, stripIpcError } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Textarea } from '@/components/ui/Input'

type Base64Mode = 'encode' | 'decode'

const SAMPLE_TEXT = 'Merhaba dünya! DevPocket — %100 yerel, gizli ve hızlı. 🚀'

export function Base64Tool() {
  const { t, language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [mode, setMode] = useState<Base64Mode>('encode')
  const [input, setInput] = useState('')
  const debouncedInput = useDebouncedValue(input, 180)

  const result = useMemo(() => {
    if (!debouncedInput) return { ok: true as const, text: '' }
    if (mode === 'encode') return { ok: true as const, text: encodeBase64(debouncedInput) }
    return decodeBase64(debouncedInput)
  }, [debouncedInput, mode])

  const output = result.ok ? result.text : ''
  const hasError = !result.ok
  const inputChars = countCharacters(input)
  const outputChars = countCharacters(output)

  const swap = () => {
    if (!output) return
    setInput(output)
    setMode(mode === 'encode' ? 'decode' : 'encode')
  }

  const handleSave = async () => {
    if (!output) return
    try {
      const saveResult = await saveFile({
        defaultName: mode === 'encode' ? 'devpocket-base64.txt' : 'devpocket-decoded.txt',
        content: output,
        encoding: 'utf8',
        filters: [{ name: 'Text', extensions: ['txt'] }]
      })
      if (!saveResult.canceled && saveResult.fileName) {
        addToast(t('toast.saved', { name: saveResult.fileName }), 'success')
      }
    } catch (error) {
      addToast(stripIpcError(error) || t('toast.saveFailed'), 'error')
    }
  }

  const isEncode = mode === 'encode'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          options={[
            { value: 'encode', label: t('base64.tab.encode'), icon: Binary },
            { value: 'decode', label: t('base64.tab.decode'), icon: Type }
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel={t('tool.base64.name')}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={swap} disabled={!output}>
            <ArrowLeftRight size={13} />
            {t('base64.swap')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setInput(isEncode ? SAMPLE_TEXT : encodeBase64(SAMPLE_TEXT))}
            title={t('base64.unicodeHint')}
          >
            <Sparkles size={13} />
            {t('common.example')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setInput('')} disabled={!input}>
            <Trash size={13} />
            {t('common.clear')}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <section className="dp-card flex min-h-[440px] flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <CodeXml size={13} className="text-accent-strong" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {isEncode ? t('base64.inputPlain') : t('base64.inputBase64')}
              </h2>
            </div>
            <span className="text-[10px] tabular-nums text-muted/70">
              {t('common.characterCount', { count: formatNumber(inputChars, language) })}
            </span>
          </header>
          <div className="flex-1 p-3">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                isEncode ? t('base64.placeholderPlain') : t('base64.placeholderBase64')
              }
              aria-label={isEncode ? t('base64.inputPlain') : t('base64.inputBase64')}
              spellCheck={false}
              className={
                isEncode
                  ? 'h-full min-h-[340px] resize-none border-0 bg-transparent px-1 py-1 text-[12.5px] focus:bg-transparent focus:ring-0'
                  : 'dp-code h-full min-h-[340px] resize-none border-0 bg-transparent px-1 py-1 text-[12px] focus:bg-transparent focus:ring-0'
              }
            />
          </div>
          <footer className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[10px] text-muted/70">
            <Sparkles size={11} className="text-teal" />
            {t('base64.liveHint')}
          </footer>
        </section>

        <section className="dp-card flex min-h-[440px] flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Binary size={13} className="text-teal" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {isEncode ? t('base64.outputBase64') : t('base64.outputPlain')}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {output && (
                <>
                  <span className="mr-1 text-[10px] tabular-nums text-muted/60">
                    {formatNumber(outputChars, language)} chars
                  </span>
                  <CopyButton value={output} showLabel={false} variant="ghost" size="sm" />
                  <IconButton
                    label={t('common.download')}
                    icon={<Download size={14} />}
                    onClick={handleSave}
                    className="h-7 w-7"
                  />
                </>
              )}
            </div>
          </header>
          <div className="flex-1 p-3">
            {hasError ? (
              <div
                className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/8 p-3.5"
                role="alert"
              >
                <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />
                <div>
                  <p className="text-[12px] font-medium text-danger">{t('base64.invalid')}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">
                    {t('base64.unicodeHint')}
                  </p>
                </div>
              </div>
            ) : output ? (
              <Textarea
                readOnly
                value={output}
                aria-label={isEncode ? t('base64.outputBase64') : t('base64.outputPlain')}
                spellCheck={false}
                className={
                  isEncode
                    ? 'dp-code h-full min-h-[340px] resize-none border-0 bg-transparent px-1 py-1 text-[12px] focus:bg-transparent focus:ring-0'
                    : 'h-full min-h-[340px] resize-none border-0 bg-transparent px-1 py-1 text-[12.5px] focus:bg-transparent focus:ring-0'
                }
              />
            ) : (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-muted">
                  <Binary size={18} />
                </span>
                <p className="mt-3 text-[12px] text-muted">{t('base64.empty')}</p>
              </div>
            )}
          </div>
          <footer className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[10px] text-muted/70">
            <CircleAlert size={11} className="text-accent-strong" />
            {t('base64.unicodeHint')}
          </footer>
        </section>
      </div>
    </div>
  )
}
