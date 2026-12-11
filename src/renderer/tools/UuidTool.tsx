import { useMemo, useState } from 'react'
import {
  CaseSensitive,
  Copy,
  Download,
  FingerprintPattern,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { useCopy } from '@/hooks/useCopy'
import { saveFile } from '@/lib/file'
import { MAX_UUID_COUNT, formatUUID, generateUUIDs } from '@/lib/uuid'
import { formatNumber, stripIpcError } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'

type CaseMode = 'lowercase' | 'uppercase'

export function UuidTool() {
  const { t, language } = useI18n()
  const copy = useCopy()
  const addToast = useToastStore((state) => state.addToast)
  const [count, setCount] = useState(5)
  const [caseMode, setCaseMode] = useState<CaseMode>('lowercase')
  const [uuids, setUuids] = useState<string[]>(() => generateUUIDs(5))

  const visible = useMemo(
    () => uuids.map((uuid) => formatUUID(uuid, caseMode === 'uppercase')),
    [caseMode, uuids]
  )

  const updateCount = (value: number) => {
    if (!Number.isFinite(value)) return
    setCount(Math.min(MAX_UUID_COUNT, Math.max(1, Math.round(value))))
  }

  const generate = () => {
    setUuids(generateUUIDs(count))
  }

  const handleExport = async () => {
    try {
      const result = await saveFile({
        defaultName: 'devpocket-uuids.txt',
        content: visible.join('\n'),
        encoding: 'utf8',
        filters: [{ name: 'Text', extensions: ['txt'] }]
      })
      if (!result.canceled && result.fileName) {
        addToast(t('toast.saved', { name: result.fileName }), 'success')
      }
    } catch (error) {
      addToast(stripIpcError(error) || t('toast.saveFailed'), 'error')
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[330px_minmax(0,1fr)]">
      <section className="dp-card h-fit p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal/10 text-teal ring-1 ring-teal/15">
            <FingerprintPattern size={17} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[13px] font-semibold text-ink">{t('uuid.amount')}</h2>
            <p className="mt-0.5 text-[10px] text-muted">{t('uuid.amountHint')}</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="uuid-count"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
            >
              {t('uuid.amount')}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateCount(count - 1)}
                disabled={count <= 1}
                aria-label="-1"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-40"
              >
                <Minus size={13} />
              </button>
              <input
                id="uuid-count"
                type="number"
                min={1}
                max={MAX_UUID_COUNT}
                value={count}
                onChange={(event) => updateCount(Number(event.target.value))}
                className="dp-input h-9 min-w-0 flex-1 text-center font-mono text-[13px] tabular-nums"
              />
              <button
                type="button"
                onClick={() => updateCount(count + 1)}
                disabled={count >= MAX_UUID_COUNT}
                aria-label="+1"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-40"
              >
                <Plus size={13} />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {[1, 5, 10, 25, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCount(preset)}
                  className="rounded-md border border-line bg-surface/60 px-1.5 py-0.5 text-[9px] tabular-nums text-muted transition hover:border-line-strong hover:text-ink"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t('uuid.case')}
            </p>
            <SegmentedTabs
              options={[
                { value: 'lowercase', label: t('uuid.lowercase'), icon: CaseSensitive },
                { value: 'uppercase', label: t('uuid.uppercase'), icon: Sparkles }
              ]}
              value={caseMode}
              onChange={setCaseMode}
              ariaLabel={t('uuid.case')}
              className="w-full [&>button]:flex-1"
              size="sm"
            />
          </div>

          <Button variant="primary" fullWidth size="lg" onClick={generate}>
            <RefreshCw size={15} />
            {t('uuid.generate')}
          </Button>
        </div>

        <div className="mt-5 space-y-2.5 border-t border-line pt-4">
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted">
            <ShieldCheck size={13} className="mt-px shrink-0 text-teal" aria-hidden="true" />
            {t('uuid.secure')}
          </p>
          <div className="flex items-center justify-between text-[9px]">
            <span className="rounded border border-line px-1.5 py-0.5 font-mono uppercase tracking-wide text-muted">
              {t('uuid.rfc')}
            </span>
            <span className="text-muted/60">crypto.getRandomValues</span>
          </div>
        </div>
      </section>

      <section className="dp-card flex min-h-[500px] flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <FingerprintPattern size={13} className="text-accent-strong" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('uuid.generated', { count: formatNumber(visible.length, language) })}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void copy(visible.join('\n'))}
              disabled={visible.length === 0}
            >
              <Copy size={13} />
              {t('uuid.copyAll')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleExport}
              disabled={visible.length === 0}
            >
              <Download size={13} />
              {t('uuid.export')}
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-2">
          {visible.length === 0 ? (
            <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
              <FingerprintPattern size={28} className="text-muted/40" />
              <p className="mt-3 text-[12px] text-muted">{t('uuid.empty')}</p>
            </div>
          ) : (
            <ol className="space-y-0.5">
              {visible.map((uuid, index) => (
                <li
                  key={uuid}
                  className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-hover"
                >
                  <span className="w-7 shrink-0 text-right font-mono text-[9px] tabular-nums text-muted/40">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[12px] tracking-[0.015em] text-ink">
                    {uuid}
                  </span>
                  <CopyButton
                    value={uuid}
                    label={t('uuid.copyLabel')}
                    showLabel={false}
                    variant="ghost"
                    size="sm"
                    className="opacity-50 transition group-hover:opacity-100"
                  />
                </li>
              ))}
            </ol>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[10px] text-muted/70">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={11} className="text-teal" />
            {t('uuid.unique')}
          </span>
          <span className="font-mono uppercase tracking-wide">{t('uuid.rfc')}</span>
        </footer>
      </section>
    </div>
  )
}
