import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRightLeft,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  Clock3,
  Globe,
  Sparkles,
  TimerReset
} from 'lucide-react'
import { useI18n } from '@/i18n'
import {
  dateToTimestamp,
  localDateTimeInputValue,
  localTimezone,
  parseLocalDateTimeInput,
  timestampToDate,
  utcIso,
  type TimestampUnit
} from '@/lib/timestamp'
import { formatDateTime, formatNumber } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input } from '@/components/ui/Input'

function ResultRow({
  label,
  value,
  copyLabel
}: {
  label: string
  value: string
  copyLabel?: string
}) {
  return (
    <div className="group flex items-center gap-3 border-b border-line/60 px-4 py-2.5 last:border-b-0">
      <span className="w-[92px] shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted/70">
        {label}
      </span>
      <span className="min-w-0 flex-1 break-all font-mono text-[11.5px] leading-relaxed text-ink">
        {value}
      </span>
      <CopyButton
        value={value}
        label={copyLabel ?? label}
        showLabel={false}
        variant="ghost"
        size="sm"
        className="opacity-50 transition group-hover:opacity-100"
      />
    </div>
  )
}

export function TimestampTool() {
  const { t, language } = useI18n()
  const [now, setNow] = useState(() => new Date())
  const [unit, setUnit] = useState<TimestampUnit>('seconds')
  const [timestampInput, setTimestampInput] = useState(() =>
    String(Math.floor(Date.now() / 1000))
  )
  const [dateInput, setDateInput] = useState(() => localDateTimeInputValue(new Date()))

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const timestampResult = useMemo(
    () => timestampToDate(timestampInput, unit),
    [timestampInput, unit]
  )

  const parsedDate = useMemo(() => parseLocalDateTimeInput(dateInput), [dateInput])
  const dateResult = parsedDate ? dateToTimestamp(parsedDate) : null

  const timestampError =
    timestampInput.trim() && !timestampResult.ok
      ? timestampResult.reason === 'empty'
        ? null
        : timestampResult.reason === 'out-of-range'
          ? t('timestamp.outOfRange')
          : t('timestamp.invalid')
      : null

  const dateError = dateInput && !parsedDate ? t('timestamp.invalidDate') : null

  const formatDate = (date: Date) =>
    formatDateTime(date, language, { dateStyle: 'full', timeStyle: 'medium' })

  const formatUtc = (date: Date) =>
    formatDateTime(date, language, {
      timeZone: 'UTC',
      dateStyle: 'medium',
      timeStyle: 'medium'
    })

  const nowSeconds = Math.floor(now.getTime() / 1000)

  return (
    <div className="space-y-3">
      <section className="dp-card overflow-hidden">
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent/8 via-transparent to-teal/5" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/10 text-accent-strong ring-1 ring-accent/15">
              <Clock3 size={19} strokeWidth={1.8} />
            </span>
            <div>
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {t('timestamp.now')}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/20 bg-teal/10 px-1.5 py-0.5 text-[8px] text-teal">
                  <span className="relative flex h-1 w-1">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-50" />
                    <span className="relative inline-flex h-1 w-1 rounded-full bg-teal" />
                  </span>
                  {t('timestamp.live')}
                </span>
              </p>
              <p className="mt-1 font-mono text-[22px] font-semibold tracking-[-0.02em] text-ink">
                {formatNumber(nowSeconds, language)}
              </p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-line bg-surface/60 px-3 py-1.5">
              <p className="text-[8px] uppercase tracking-[0.12em] text-muted/70">
                {t('timestamp.unixMillis')}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-ink">
                {formatNumber(now.getTime(), language)}
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface/60 px-3 py-1.5">
              <p className="text-[8px] uppercase tracking-[0.12em] text-muted/70">
                {t('timestamp.local')}
              </p>
              <p className="mt-0.5 text-[11px] text-ink">
                {formatDateTime(now, language, { timeStyle: 'medium' })}
              </p>
            </div>
            <CopyButton
              value={String(nowSeconds)}
              label={t('timestamp.copyLabel', { label: t('timestamp.unixSeconds') })}
              showLabel={false}
              variant="secondary"
              size="sm"
            />
          </div>
        </div>
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2 text-[9px] text-muted/60">
          <span className="flex items-center gap-1.5">
            <Globe size={10} className="text-teal" />
            {t('timestamp.timezone', { zone: localTimezone() })}
          </span>
          <span className="font-mono">{utcIso(now)}</span>
        </div>
      </section>

      <div className="grid gap-3 xl:grid-cols-2">
        <section className="dp-card flex flex-col overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <TimerReset size={13} className="text-accent-strong" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('timestamp.convertTitle')}
              </h2>
            </div>
            <SegmentedTabs
              options={[
                { value: 'seconds', label: t('timestamp.seconds') },
                { value: 'milliseconds', label: t('timestamp.milliseconds') }
              ]}
              value={unit}
              onChange={setUnit}
              ariaLabel={t('timestamp.unit')}
              size="sm"
            />
          </header>

          <div className="p-4">
            <label
              htmlFor="timestamp-input"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
            >
              {t('timestamp.timestampLabel')}
            </label>
            <div className="flex gap-2">
              <Input
                id="timestamp-input"
                value={timestampInput}
                onChange={(event) => setTimestampInput(event.target.value)}
                placeholder={t('timestamp.timestampPlaceholder')}
                inputMode="numeric"
                spellCheck={false}
                className="dp-code flex-1 font-mono text-[12px]"
              />
              <Button
                size="md"
                variant="secondary"
                onClick={() => {
                  setUnit('seconds')
                  setTimestampInput(String(Math.floor(Date.now() / 1000)))
                }}
              >
                <Sparkles size={13} />
                {t('timestamp.useNow')}
              </Button>
            </div>
            {timestampError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-danger" role="alert">
                <CircleAlert size={11} />
                {timestampError}
              </p>
            )}
          </div>

          <div className="flex-1 border-t border-line">
            {timestampResult.ok ? (
              <div>
                <ResultRow
                  label={t('timestamp.local')}
                  value={formatDate(timestampResult.date)}
                  copyLabel={t('timestamp.copyLabel', { label: t('timestamp.local') })}
                />
                <ResultRow
                  label={t('timestamp.utc')}
                  value={formatUtc(timestampResult.date)}
                  copyLabel={t('timestamp.copyLabel', { label: t('timestamp.utc') })}
                />
                <ResultRow
                  label={t('timestamp.iso')}
                  value={timestampResult.date.toISOString()}
                  copyLabel={t('timestamp.copyLabel', { label: t('timestamp.iso') })}
                />
                <ResultRow
                  label={t('timestamp.unixMillis')}
                  value={String(timestampResult.milliseconds)}
                  copyLabel={t('timestamp.unixMillis')}
                />
              </div>
            ) : (
              <div className="flex min-h-[168px] flex-col items-center justify-center px-6 text-center">
                <CalendarClock size={20} className="text-muted/35" />
                <p className="mt-2.5 text-[11px] text-muted">{t('timestamp.validHint')}</p>
              </div>
            )}
          </div>
          <footer className="border-t border-line px-4 py-2 text-[9px] text-muted/60">
            {t('timestamp.resultDate')} · {t('common.localOnly')}
          </footer>
        </section>

        <section className="dp-card flex flex-col overflow-hidden">
          <header className="flex items-center gap-2 border-b border-line px-4 py-2.5">
            <CalendarDays size={13} className="text-teal" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('timestamp.dateTitle')}
            </h2>
          </header>

          <div className="p-4">
            <label
              htmlFor="date-input"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
            >
              {t('timestamp.dateLabel')}
            </label>
            <div className="flex gap-2">
              <Input
                id="date-input"
                type="datetime-local"
                value={dateInput}
                onChange={(event) => setDateInput(event.target.value)}
                className="dp-code flex-1 font-mono text-[11.5px]"
              />
              <Button
                size="md"
                variant="secondary"
                onClick={() => {
                  const current = new Date()
                  setDateInput(localDateTimeInputValue(current))
                }}
              >
                <Sparkles size={13} />
                {t('timestamp.useNow')}
              </Button>
            </div>
            {dateError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-danger" role="alert">
                <CircleAlert size={11} />
                {dateError}
              </p>
            )}
          </div>

          <div className="flex-1 border-t border-line">
            {dateResult ? (
              <div>
                <ResultRow
                  label={t('timestamp.unixSeconds')}
                  value={String(dateResult.seconds)}
                  copyLabel={t('timestamp.unixSeconds')}
                />
                <ResultRow
                  label={t('timestamp.unixMillis')}
                  value={String(dateResult.milliseconds)}
                  copyLabel={t('timestamp.unixMillis')}
                />
                <ResultRow
                  label={t('timestamp.iso')}
                  value={utcIso(new Date(dateResult.milliseconds))}
                  copyLabel={t('timestamp.copyLabel', { label: t('timestamp.iso') })}
                />
                <ResultRow
                  label={t('timestamp.local')}
                  value={
                    parsedDate
                      ? formatDateTime(parsedDate, language, {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })
                      : '—'
                  }
                  copyLabel={t('timestamp.copyLabel', { label: t('timestamp.local') })}
                />
              </div>
            ) : (
              <div className="flex min-h-[168px] flex-col items-center justify-center px-6 text-center">
                <ArrowRightLeft size={20} className="text-muted/35" />
                <p className="mt-2.5 text-[11px] text-muted">{t('timestamp.invalidDate')}</p>
              </div>
            )}
          </div>
          <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
            <span>{t('timestamp.timezone', { zone: localTimezone() })}</span>
            <span className="font-mono">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
          </footer>
        </section>
      </div>
    </div>
  )
}
