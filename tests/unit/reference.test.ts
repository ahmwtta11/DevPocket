import { describe, expect, it } from 'vitest'
import {
  HTTP_STATUSES,
  MIME_TYPES,
  REGEX_LIBRARY,
  parseUserAgent,
  searchMime
} from '@/lib/reference'

describe('reference data', () => {
  it('contains valid HTTP statuses', () => {
    expect(HTTP_STATUSES.find((entry) => entry.code === 404)?.name).toBe('Not Found')
    expect(HTTP_STATUSES.find((entry) => entry.code === 200)?.description.tr).toContain('başarılı')
    expect(new Set(HTTP_STATUSES.map((entry) => entry.code)).size).toBe(HTTP_STATUSES.length)
  })

  it('searches MIME types by extension or type', () => {
    expect(searchMime(MIME_TYPES, 'json').some((entry) => entry.mime === 'application/json')).toBe(
      true
    )
    expect(searchMime(MIME_TYPES, '.svg')[0]?.mime).toBe('image/svg+xml')
    expect(searchMime(MIME_TYPES, '')).toHaveLength(MIME_TYPES.length)
  })

  it('compiles every regex library pattern', () => {
    for (const entry of REGEX_LIBRARY) {
      const regex = new RegExp(entry.pattern, entry.flags)
      expect(regex).toBeInstanceOf(RegExp)
      expect(entry.example.length).toBeGreaterThan(0)
    }
    const email = REGEX_LIBRARY.find((entry) => entry.id === 'email')!
    expect(new RegExp(email.pattern, email.flags).test('hello@devpocket.app')).toBe(true)
    expect(new RegExp(email.pattern, email.flags).test('not-an-email')).toBe(false)
  })

  it('parses user agent strings', () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    const parsed = parseUserAgent(ua)
    expect(parsed.browser).toContain('Chrome')
    expect(parsed.os).toContain('Windows')
    expect(parsed.deviceType).toBe('desktop')
    expect(() => parseUserAgent(' ')).toThrow()
  })
})
