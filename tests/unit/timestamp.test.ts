import { describe, expect, it } from 'vitest'
import {
  MAX_DATE_MILLISECONDS,
  dateToTimestamp,
  localDateTimeInputValue,
  localTimezone,
  parseLocalDateTimeInput,
  timestampToDate,
  utcIso
} from '@/lib/timestamp'

describe('timestamp conversion', () => {
  it('converts seconds and milliseconds', () => {
    const seconds = timestampToDate('1700000000', 'seconds')
    expect(seconds.ok).toBe(true)
    if (seconds.ok) {
      expect(seconds.milliseconds).toBe(1_700_000_000_000)
      expect(seconds.date.toISOString()).toBe('2023-11-14T22:13:20.000Z')
    }

    const milliseconds = timestampToDate('1700000000000', 'milliseconds')
    expect(milliseconds.ok).toBe(true)
    if (milliseconds.ok) expect(milliseconds.date.getTime()).toBe(1_700_000_000_000)
  })

  it('accepts zero and negative timestamps', () => {
    const zero = timestampToDate('0', 'seconds')
    expect(zero.ok).toBe(true)
    if (zero.ok) expect(zero.date.getTime()).toBe(0)

    const negative = timestampToDate('-1000', 'seconds')
    expect(negative.ok).toBe(true)
    if (negative.ok) expect(negative.milliseconds).toBe(-1_000_000)
  })

  it('reports empty, invalid and out-of-range input', () => {
    expect(timestampToDate('', 'seconds')).toEqual({ ok: false, reason: 'empty' })
    expect(timestampToDate('abc', 'seconds')).toEqual({ ok: false, reason: 'invalid' })
    expect(timestampToDate('1e999', 'seconds')).toEqual({ ok: false, reason: 'invalid' })
    const outOfRange = timestampToDate(String(MAX_DATE_MILLISECONDS + 1), 'milliseconds')
    expect(outOfRange).toEqual({ ok: false, reason: 'out-of-range' })
  })

  it('converts dates back to timestamps', () => {
    const date = new Date(1_700_000_000_000)
    expect(dateToTimestamp(date)).toEqual({ seconds: 1_700_000_000, milliseconds: 1_700_000_000_000 })
    expect(dateToTimestamp(new Date(Number.NaN))).toBeNull()
  })

  it('converts local datetime inputs', () => {
    const date = new Date(2026, 4, 3, 14, 25, 0, 0)
    const value = localDateTimeInputValue(date)
    expect(value).toBe('2026-05-03T14:25')
    const parsed = parseLocalDateTimeInput(value)
    expect(parsed).not.toBeNull()
    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getMonth()).toBe(4)
    expect(parsed?.getDate()).toBe(3)
    expect(parsed?.getHours()).toBe(14)
    expect(parsed?.getMinutes()).toBe(25)
  })

  it('rejects invalid or rolled-over dates', () => {
    expect(parseLocalDateTimeInput('')).toBeNull()
    expect(parseLocalDateTimeInput('not-a-date')).toBeNull()
    expect(parseLocalDateTimeInput('2026-02-30T10:00')).toBeNull()
    expect(parseLocalDateTimeInput('2026-13-01T10:00')).toBeNull()
  })

  it('produces ISO and timezone values', () => {
    expect(utcIso(new Date(0))).toBe('1970-01-01T00:00:00.000Z')
    expect(localTimezone().length).toBeGreaterThan(0)
  })
})
