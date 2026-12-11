import { useEffect, useState } from 'react'
import {
  CircleAlert,
  Download,
  Image,
  LoaderCircle,
  QrCode,
  ShieldCheck,
  Sparkles
} from 'lucide-react'
import type { QRCodeErrorCorrectionLevel } from 'qrcode'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { copyImageToClipboard } from '@/lib/clipboard'
import { saveFile } from '@/lib/file'
import { generateQrDataUrl, QR_ERROR_LEVELS, QR_SIZE_MAX, QR_SIZE_MIN } from '@/lib/qr'
import { countCharacters, formatNumber, stripIpcError } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Input'

const SAMPLE_CONTENT = 'https://devpocket.app'
const PREVIEW_MAX = 300

export function QrTool() {
  const { t, language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [content, setContent] = useState('')
  const [size, setSize] = useState(320)
  const [level, setLevel] = useState<QRCodeErrorCorrectionLevel>('M')
  const [dataUrl, setDataUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const debouncedContent = useDebouncedValue(content, 280)

  useEffect(() => {
    if (!debouncedContent.trim()) {
      setDataUrl('')
      setError(false)
      setLoading(false)
      return undefined
    }

    let cancelled = false
    setLoading(true)
    setError(false)

    void generateQrDataUrl(debouncedContent, size, level)
      .then((url) => {
        if (cancelled) return
        setDataUrl(url)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setError(true)
        setLoading(false)
        setDataUrl('')
      })

    return () => {
      cancelled = true
    }
  }, [debouncedContent, level, size])

  const handleCopy = async () => {
    if (!dataUrl) return
    const copied = await copyImageToClipboard(dataUrl)
    addToast(copied ? t('toast.qrCopied') : t('toast.qrCopyFailed'), copied ? 'success' : 'error')
  }

  const handleDownload = async () => {
    if (!dataUrl) return
    const base64 = dataUrl.split(',')[1]
    if (!base64) return
    try {
      const result = await saveFile({
        defaultName: t('qr.fileName'),
        content: base64,
        encoding: 'base64',
        filters: [{ name: 'PNG image', extensions: ['png'] }]
      })
      if (!result.canceled && result.fileName) {
        addToast(t('toast.saved', { name: result.fileName }), 'success')
      }
    } catch (saveError) {
      addToast(stripIpcError(saveError) || t('toast.saveFailed'), 'error')
    }
  }

  const characterCount = countCharacters(content)

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="dp-card flex flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <QrCode size={13} className="text-accent-strong" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('qr.content')}
            </h2>
          </div>
          <span className="text-[9.5px] tabular-nums text-muted/60">
            {t('qr.characterCount', { count: formatNumber(characterCount, language) })}
          </span>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4">
          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value.slice(0, 4000))}
            placeholder={t('qr.placeholder')}
            aria-label={t('qr.content')}
            spellCheck={false}
            className="min-h-[170px] resize-y font-mono text-[12px]"
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="qr-size"
                className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
              >
                {t('qr.size')}
              </label>
              <span className="font-mono text-[10px] text-muted">
                {t('qr.sizeValue', { size: formatNumber(size, language) })}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="qr-size"
                type="range"
                min={QR_SIZE_MIN}
                max={QR_SIZE_MAX}
                step={32}
                value={size}
                onChange={(event) => setSize(Number(event.target.value))}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-line-strong accent-[var(--dp-accent)]"
              />
              <span className="flex h-8 min-w-[74px] items-center justify-center rounded-lg border border-line bg-surface px-2 font-mono text-[10px] text-muted">
                {formatNumber(QR_SIZE_MIN, language)}–{formatNumber(QR_SIZE_MAX, language)}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {[160, 320, 512, 1024].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSize(preset)}
                  className={
                    size === preset
                      ? 'h-7 rounded-lg border border-accent/30 bg-accent/10 font-mono text-[9.5px] text-accent-strong'
                      : 'h-7 rounded-lg border border-line bg-surface font-mono text-[9.5px] text-muted transition hover:border-line-strong hover:text-ink'
                  }
                >
                  {preset}px
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="qr-level"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
            >
              {t('qr.errorLevel')}
            </label>
            <Select
              id="qr-level"
              value={level}
              onChange={(event) => setLevel(event.target.value as QRCodeErrorCorrectionLevel)}
              className="w-full text-[12px]"
            >
              {QR_ERROR_LEVELS.map((value) => (
                <option key={value} value={value}>
                  {value} — {t(`qr.error.${value}` as 'qr.error.L')}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setContent(SAMPLE_CONTENT)}
            >
              <Sparkles size={13} />
              {t('common.example')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setContent('')
                setDataUrl('')
              }}
              disabled={!content}
            >
              {t('common.clear')}
            </Button>
            <span className="ml-auto flex items-center gap-1.5 text-[9px] text-teal">
              <ShieldCheck size={10} />
              {t('qr.neverOpens')}
            </span>
          </div>
        </div>
      </section>

      <section className="dp-card flex flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <QrCode size={13} className="text-teal" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('qr.preview')}
            </h2>
          </div>
          <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[9px] text-muted">
            {size}px
          </span>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center p-5">
          {!content.trim() ? (
            <div className="flex flex-col items-center text-center">
              <div className="flex h-40 w-40 items-center justify-center rounded-2xl border border-dashed border-line bg-surface/40">
                <QrCode size={42} className="text-muted/25" />
              </div>
              <p className="mt-4 max-w-[220px] text-[11px] leading-relaxed text-muted">
                {t('qr.empty')}
              </p>
            </div>
          ) : error ? (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/8 p-3.5"
              role="alert"
            >
              <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />
              <p className="text-[11px] leading-relaxed text-danger">{t('qr.error')}</p>
            </div>
          ) : (
            <div
              className="relative rounded-2xl border border-line bg-white p-3 shadow-[0_18px_50px_rgba(0,0,0,0.14)]"
              aria-live="polite"
            >
              {dataUrl && (
                <img
                  src={dataUrl}
                  alt={t('qr.preview')}
                  width={PREVIEW_MAX}
                  height={PREVIEW_MAX}
                  className="h-auto w-[260px] max-w-full"
                />
              )}
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/75">
                  <LoaderCircle size={22} className="animate-spin text-accent" />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-line p-4">
          <div className="flex gap-2">
            <Button
              variant="primary"
              size="md"
              className="flex-1"
              onClick={handleDownload}
              disabled={!dataUrl || loading}
            >
              <Download size={14} />
              {t('qr.download')}
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={handleCopy}
              disabled={!dataUrl || loading}
            >
              <Image size={14} />
              {t('qr.copyImage')}
            </Button>
          </div>
          <p className="text-center text-[9px] text-muted/60">{t('qr.generated')}</p>
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={10} className="text-teal" />
            {t('qr.neverOpens')}
          </span>
          <span className="font-mono">{t(`qr.error.${level}` as 'qr.error.L')}</span>
        </footer>
      </section>
    </div>
  )
}
