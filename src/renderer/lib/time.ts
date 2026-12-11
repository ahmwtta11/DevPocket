import type { Language } from '@/i18n/translations'

const DAY_MS = 86_400_000

export function timeZoneList(): string[] {
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone
  let zones: string[] = []
  try {
    zones = Intl.supportedValuesOf('timeZone')
  } catch {
    zones = [
      'UTC',
      'Europe/London',
      'Europe/Berlin',
      'Europe/Istanbul',
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Asia/Kolkata',
      'Australia/Sydney'
    ]
  }
  return Array.from(new Set([local, 'UTC', ...zones])).sort()
}

interface ZonedParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

function partsInZone(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).formatToParts(date)
  const values: Record<string, number> = {}
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = Number.parseInt(part.value, 10)
  }
  return {
    year: values.year ?? 1970,
    month: values.month ?? 1,
    day: values.day ?? 1,
    hour: values.hour === 24 ? 0 : (values.hour ?? 0),
    minute: values.minute ?? 0,
    second: values.second ?? 0
  }
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const parts = partsInZone(date, timeZone)
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  )
  return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

export function zonedTimeToUtc(local: string, timeZone: string): Date {
  const match = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/)
  if (!match) throw new Error('Use a date and time in the format YYYY-MM-DDTHH:mm.')
  const [, year, month, day, hour, minute, second] = match
  const target = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second ?? 0)
  )
  if (!Number.isFinite(target)) throw new Error('The date is not valid.')

  const firstOffset = zoneOffsetMs(new Date(target), timeZone)
  let utc = target - firstOffset
  const secondOffset = zoneOffsetMs(new Date(utc), timeZone)
  if (secondOffset !== firstOffset) utc = target - secondOffset
  return new Date(utc)
}

export function formatInZone(
  date: Date,
  timeZone: string,
  language: Language,
  options: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
    timeZone,
    ...options
  }).format(date)
}

export function offsetLabel(date: Date, timeZone: string): string {
  const minutes = Math.round(zoneOffsetMs(date, timeZone) / 60_000)
  const sign = minutes >= 0 ? '+' : '-'
  const absolute = Math.abs(minutes)
  const hours = Math.floor(absolute / 60)
  const rest = absolute % 60
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function localDateTimeInput(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function localDateInput(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export interface TimezoneConversion {
  utc: Date
  sourceFormatted: string
  targetFormatted: string
  sourceOffset: string
  targetOffset: string
  iso: string
}

export function convertTimezone(
  local: string,
  fromZone: string,
  toZone: string,
  language: Language
): TimezoneConversion {
  const utc = zonedTimeToUtc(local, fromZone)
  if (Number.isNaN(utc.getTime())) throw new Error('The date is not valid.')
  return {
    utc,
    sourceFormatted: formatInZone(utc, fromZone, language, {
      dateStyle: 'full',
      timeStyle: 'long'
    }),
    targetFormatted: formatInZone(utc, toZone, language, {
      dateStyle: 'full',
      timeStyle: 'long'
    }),
    sourceOffset: offsetLabel(utc, fromZone),
    targetOffset: offsetLabel(utc, toZone),
    iso: utc.toISOString()
  }
}

function parseDateOnly(value: string): Date {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) throw new Error('Use a date in the format YYYY-MM-DD.')
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  if (Number.isNaN(date.getTime())) throw new Error('The date is not valid.')
  return date
}

export interface DateDifference {
  totalDays: number
  weeks: number
  remainingDays: number
  monthsApprox: number
  yearsApprox: number
  businessDays: number
  order: 'future' | 'past' | 'same'
}

export function dateDifference(fromInput: string, toInput: string): DateDifference {
  const from = parseDateOnly(fromInput)
  const to = parseDateOnly(toInput)
  const difference = to.getTime() - from.getTime()
  const totalDays = Math.round(difference / DAY_MS)
  const absoluteDays = Math.abs(totalDays)

  let businessDays = 0
  const cursor = new Date(Math.min(from.getTime(), to.getTime()))
  const end = new Date(Math.max(from.getTime(), to.getTime()))
  while (cursor < end) {
    const day = cursor.getUTCDay()
    if (day !== 0 && day !== 6) businessDays += 1
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  return {
    totalDays,
    weeks: Math.floor(absoluteDays / 7),
    remainingDays: absoluteDays % 7,
    monthsApprox: Math.round((absoluteDays / 30.4375) * 10) / 10,
    yearsApprox: Math.round((absoluteDays / 365.25) * 100) / 100,
    businessDays,
    order: totalDays === 0 ? 'same' : totalDays > 0 ? 'future' : 'past'
  }
}

export interface DateAddResult {
  iso: string
  formatted: string
  weekday: string
}

export function addDays(dateInput: string, days: number, language: Language): DateAddResult {
  const date = parseDateOnly(dateInput)
  if (!Number.isFinite(days)) throw new Error('Enter a number of days.')
  date.setUTCDate(date.getUTCDate() + Math.round(days))
  const locale = language === 'tr' ? 'tr-TR' : 'en-US'
  return {
    iso: date.toISOString().slice(0, 10),
    formatted: new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      dateStyle: 'full'
    }).format(date),
    weekday: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'long' }).format(date)
  }
}
