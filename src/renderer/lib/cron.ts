import { Cron } from 'croner'
import cronstrue from 'cronstrue/i18n'
import type { Language } from '@/i18n/translations'

export interface CronPreset {
  expression: string
  label: { en: string; tr: string }
}

export const CRON_PRESETS: CronPreset[] = [
  { expression: '* * * * *', label: { en: 'Every minute', tr: 'Her dakika' } },
  { expression: '*/5 * * * *', label: { en: 'Every 5 minutes', tr: 'Her 5 dakikada bir' } },
  { expression: '0 * * * *', label: { en: 'Every hour', tr: 'Her saat' } },
  { expression: '0 0 * * *', label: { en: 'Every day at midnight', tr: 'Her gün gece yarısı' } },
  { expression: '30 9 * * 1-5', label: { en: 'Weekdays at 09:30', tr: 'Hafta içi 09:30' } },
  { expression: '0 12 * * 1', label: { en: 'Mondays at noon', tr: 'Pazartesileri öğlen' } },
  { expression: '0 0 1 * *', label: { en: 'First day of every month', tr: 'Her ayın ilk günü' } },
  { expression: '0 0 1 1 *', label: { en: 'Every new year', tr: 'Her yeni yıl' } }
]

export function describeCron(expression: string, language: Language): string {
  return cronstrue.toString(expression, {
    locale: language === 'tr' ? 'tr' : 'en',
    use24HourTimeFormat: true,
    throwExceptionOnParseError: true
  })
}

export function nextCronRuns(expression: string, count = 5, from = new Date()): Date[] {
  const job = new Cron(expression, { paused: true })
  try {
    return job.nextRuns(Math.max(1, Math.min(20, count)), from)
  } finally {
    job.stop()
  }
}

export type CronValidation =
  | { ok: true; description: string; runs: Date[] }
  | { ok: false; message: string }

export function validateCron(expression: string, language: Language): CronValidation {
  const value = expression.trim()
  if (!value) return { ok: false, message: 'Cron expression is empty.' }
  const fields = value.split(/\s+/)
  if (fields.length !== 5) {
    return { ok: false, message: 'A cron expression needs exactly five fields.' }
  }
  try {
    const description = describeCron(value, language)
    const runs = nextCronRuns(value, 5)
    return { ok: true, description, runs }
  } catch {
    return { ok: false, message: 'The cron expression is not valid.' }
  }
}
