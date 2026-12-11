import { describe, expect, it } from 'vitest'
import { describeCron, nextCronRuns, validateCron } from '@/lib/cron'

describe('cron', () => {
  it('describes and validates cron expressions', () => {
    expect(describeCron('*/5 * * * *', 'en').toLowerCase()).toContain('5 minutes')
    expect(describeCron('*/5 * * * *', 'tr').toLowerCase()).toContain('5 dakika')
    const result = validateCron('0 9 * * 1-5', 'en')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.runs).toHaveLength(5)
  })

  it('returns sorted future runs', () => {
    const from = new Date('2026-01-01T00:00:00Z')
    const runs = nextCronRuns('0 * * * *', 3, from)
    expect(runs).toHaveLength(3)
    expect(runs[0]!.getTime()).toBeGreaterThan(from.getTime())
    expect(runs[1]!.getTime()).toBeGreaterThan(runs[0]!.getTime())
  })

  it('rejects invalid expressions', () => {
    expect(validateCron('', 'en').ok).toBe(false)
    expect(validateCron('* * * *', 'en').ok).toBe(false)
    expect(validateCron('99 * * * *', 'en').ok).toBe(false)
  })
})
