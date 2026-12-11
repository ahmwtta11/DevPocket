import { describe, expect, it } from 'vitest'
import {
  MAX_REGEX_MATCHES,
  buildHighlightSegments,
  findRegexMatches,
  sortFlags
} from '@/lib/regex'

describe('regex utilities', () => {
  it('finds all global matches', () => {
    const result = findRegexMatches(
      '[\\w.+-]+@[\\w-]+\\.[\\w.]+',
      'g',
      'a@example.com b@devpocket.app'
    )
    expect(result.truncated).toBe(false)
    expect(result.matches.map((match) => match.value)).toEqual([
      'a@example.com',
      'b@devpocket.app'
    ])
    expect(result.matches[0]?.index).toBe(0)
  })

  it('only returns the first match without the global flag', () => {
    const result = findRegexMatches('\\d+', 'i', '1 2 3')
    expect(result.matches).toHaveLength(1)
    expect(result.matches[0]?.value).toBe('1')
  })

  it('captures numbered and named groups', () => {
    const result = findRegexMatches(
      '(?<user>\\w+)@(?<domain>\\w+\\.\\w+)',
      'g',
      'hello@example.com'
    )
    const match = result.matches[0]
    expect(match?.groups).toEqual(['hello', 'example.com'])
    expect(match?.namedGroups).toEqual({ user: 'hello', domain: 'example.com' })
  })

  it('advances correctly over zero-length matches', () => {
    const result = findRegexMatches('(?=a)', 'g', 'aaa')
    expect(result.matches).toHaveLength(3)
    expect(result.matches.map((match) => match.index)).toEqual([0, 1, 2])
  })

  it('truncates at the configured maximum', () => {
    const result = findRegexMatches('\\d', 'g', '12345', 2)
    expect(result.matches).toHaveLength(2)
    expect(result.truncated).toBe(true)
  })

  it('uses the production match cap by default', () => {
    expect(MAX_REGEX_MATCHES).toBe(1000)
  })

  it('throws on invalid patterns', () => {
    expect(() => findRegexMatches('(', 'g', 'text')).toThrow()
  })

  it('builds highlight segments', () => {
    const matches = findRegexMatches('cat', 'g', 'a cat and a cat')
    const segments = buildHighlightSegments('a cat and a cat', matches.matches)
    expect(segments.filter((segment) => segment.matchIndex !== null)).toHaveLength(2)
    expect(segments.map((segment) => segment.text).join('')).toBe('a cat and a cat')
  })

  it('sorts flags in canonical order and removes duplicates', () => {
    expect(sortFlags(['u', 'g', 'i', 'g'])).toBe('giu')
    expect(sortFlags([])).toBe('')
  })
})
