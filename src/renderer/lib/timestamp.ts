export type TimestampUnit = 'seconds' | 'milliseconds'

export type TimestampToDateResult =
  | { ok: true; date: Date; milliseconds: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'out-of-range' }

export interface DateToTimestampResult {
  seconds: number
  milliseconds: number
}

const NUMBER_PATTERN = /^[+-]?\d+(?:\.\d+)?$/
export const MAX_DATE_MILLISECONDS = 8_640_000_000_000_000

export function timestampToDate(input: string, unit: TimestampUnit): TimestampToDateResult {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, reason: 'empty' }
  if (!NUMBER_PATTERN.test(trimmed)) return { ok: false, reason: 'invalid' }

  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return { ok: false, reason: 'invalid' }

  const milliseconds = unit === 'seconds' ? parsed * 1000 : parsed
  if (!Number.isFinite(milliseconds) || Math.abs(milliseconds) > MAX_DATE_MILLISECONDS) {
    return { ok: false, reason: 'out-of-range' }
  }

  const date = new Date(milliseconds)
  if (Number.isNaN(date.getTime())) return { ok: false, reason: 'out-of-range' }
  return { ok: true, date, milliseconds }
}

export function dateToTimestamp(date: Date): DateToTimestampResult | null {
  const milliseconds = date.getTime()
  if (!Number.isFinite(milliseconds) || Number.isNaN(milliseconds)) return null
  return {
    seconds: Math.floor(milliseconds / 1000),
    milliseconds
  }
}

export function localDateTimeInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function parseLocalDateTimeInput(value: string): Date | null {
  if (!value) return null
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) return null
  const [, year, month, day, hour, minute, second = '0'] = match
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second)
  )
  if (Number.isNaN(date.getTime())) return null
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day) ||
    date.getHours() !== Number(hour) ||
    date.getMinutes() !== Number(minute)
  ) {
    return null
  }
  return date
}

export function utcIso(date: Date): string {
  try {
    return date.toISOString()
  } catch {
    return ''
  }
}

export function localTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  } catch {
    return 'Local'
  }
}
