import { describe, expect, it } from 'vitest'
import { normalizeSearch, searchItems, textMatchScore } from '@/lib/search'

describe('search', () => {
  it('normalizes Turkish characters and diacritics', () => {
    expect(normalizeSearch('İSTANBUL')).toBe('istanbul')
    expect(normalizeSearch('şğüöçı')).toBe('sguoci')
    expect(normalizeSearch('  Çağrı  ')).toBe('cagri')
  })

  it('scores exact, prefix, word and substring matches', () => {
    expect(textMatchScore('json', ['json'])).toBe(100)
    expect(textMatchScore('jso', ['JSON Studio'])).toBe(60)
    expect(textMatchScore('studio', ['JSON Studio'])).toBe(40)
    expect(textMatchScore('form', ['JSON formatter'])).toBe(40)
    expect(textMatchScore('nope', ['JSON Studio'])).toBe(0)
  })

  it('returns items unsorted for an empty query', () => {
    const items = ['a', 'b']
    expect(searchItems(items, '  ', (item) => [item])).toEqual(items)
  })

  it('filters and ranks items', () => {
    const items = [
      { name: 'JSON Studio', keywords: ['json', 'format'] },
      { name: 'Base64 Toolkit', keywords: ['base64', 'encode'] },
      { name: 'JSON Validator', keywords: ['validate'] }
    ]
    const result = searchItems(items, 'json', (item) => [item.name, ...item.keywords])
    expect(result.map((item) => item.name)).toEqual(['JSON Studio', 'JSON Validator'])
  })

  it('matches Turkish keywords without accents', () => {
    const items = ['Zaman Damgası', 'Renk Dönüştürücü', 'JSON Studio']
    const result = searchItems(items, 'zaman', (item) => [item])
    expect(result).toEqual(['Zaman Damgası'])
    const turkish = searchItems(items, 'donusturucu', (item) => [item])
    expect(turkish).toEqual(['Renk Dönüştürücü'])
  })
})
