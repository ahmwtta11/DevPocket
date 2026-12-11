// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addDays,
  convertTimezone,
  dateDifference,
  offsetLabel,
  timeZoneList,
  zonedTimeToUtc
} from '@/lib/time'

describe('timezone utilities', () => {
  it('lists time zones with UTC and the local zone', () => {
    const zones = timeZoneList()
    expect(zones).toContain('UTC')
    expect(zones.length).toBeGreaterThan(5)
  })

  it('converts zoned local times to UTC including DST zones', () => {
    expect(zonedTimeToUtc('2026-01-15T12:00', 'Europe/Istanbul').toISOString()).toBe(
      '2026-01-15T09:00:00.000Z'
    )
    expect(zonedTimeToUtc('2026-01-15T12:00', 'America/New_York').toISOString()).toBe(
      '2026-01-15T17:00:00.000Z'
    )
    expect(zonedTimeToUtc('2026-07-15T12:00', 'America/New_York').toISOString()).toBe(
      '2026-07-15T16:00:00.000Z'
    )
    expect(() => zonedTimeToUtc('invalid', 'UTC')).toThrow()
  })

  it('converts between source and target zones', () => {
    const result = convertTimezone('2026-01-15T12:00', 'Europe/Istanbul', 'America/New_York', 'en')
    expect(result.targetFormatted).toContain('4:00')
    expect(result.sourceOffset).toBe('UTC+03:00')
    expect(result.targetOffset).toBe('UTC-05:00')
    expect(result.iso).toBe('2026-01-15T09:00:00.000Z')
    expect(offsetLabel(new Date('2026-01-15T09:00:00Z'), 'UTC')).toBe('UTC+00:00')
  })
})

describe('date calculator', () => {
  it('calculates day differences and business days', () => {
    const difference = dateDifference('2026-01-01', '2026-01-15')
    expect(difference.totalDays).toBe(14)
    expect(difference.weeks).toBe(2)
    expect(difference.remainingDays).toBe(0)
    expect(difference.businessDays).toBe(10)
    expect(difference.order).toBe('future')
    expect(dateDifference('2026-01-15', '2026-01-01').order).toBe('past')
    expect(dateDifference('2026-01-01', '2026-01-01').order).toBe('same')
  })

  it('adds and subtracts days and rejects invalid dates', () => {
    const result = addDays('2026-12-31', 1, 'en')
    expect(result.iso).toBe('2027-01-01')
    expect(addDays('2026-01-01', -1, 'tr').iso).toBe('2025-12-31')
    expect(() => addDays('not-a-date', 1, 'en')).toThrow()
  })
})
