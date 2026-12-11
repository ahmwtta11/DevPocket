import { describe, expect, it } from 'vitest'
import {
  SAMPLE_JSON,
  countJsonNodes,
  formatJson,
  jsonRootType,
  minifyJson,
  parseJson,
  tokenizeJson
} from '@/lib/json'

describe('parseJson', () => {
  it('parses valid JSON values', () => {
    const result = parseJson('{"hello":"world","items":[1,true,null]}')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value).toEqual({ hello: 'world', items: [1, true, null] })
    }
  })

  it('rejects empty input', () => {
    const result = parseJson('   ')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.message).toBe('Empty input')
      expect(result.error.line).toBe(1)
      expect(result.error.column).toBe(1)
    }
  })

  it('reports line and column for syntax errors', () => {
    const result = parseJson('{\n  "a": 1,\n  "b": 2,\n}')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.line).toBeGreaterThan(1)
      expect(result.error.position).not.toBeNull()
    }
  })
})

describe('transformJson', () => {
  it('formats with spaces and tabs', () => {
    const spaced = formatJson('{"a":1}', 2)
    expect(spaced.ok).toBe(true)
    if (spaced.ok) expect(spaced.text).toBe('{\n  "a": 1\n}')

    const tabbed = formatJson('{"a":1}', '\t')
    expect(tabbed.ok).toBe(true)
    if (tabbed.ok) expect(tabbed.text).toBe('{\n\t"a": 1\n}')
  })

  it('minifies JSON', () => {
    const result = minifyJson('{\n  "a": 1,\n  "b": [true, null]\n}')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.text).toBe('{"a":1,"b":[true,null]}')
  })

  it('propagates parse errors', () => {
    const result = formatJson('{broken', 2)
    expect(result.ok).toBe(false)
  })

  it('ships a valid sample document', () => {
    const result = parseJson(SAMPLE_JSON)
    expect(result.ok).toBe(true)
  })
})

describe('JSON helpers', () => {
  it('counts nodes recursively', () => {
    expect(countJsonNodes({ a: [1, 2], b: { c: true } })).toBe(6)
    expect(countJsonNodes(null)).toBe(1)
  })

  it('describes root types', () => {
    expect(jsonRootType(null)).toBe('null')
    expect(jsonRootType([])).toBe('array')
    expect(jsonRootType({})).toBe('object')
    expect(jsonRootType(1)).toBe('number')
    expect(jsonRootType('x')).toBe('string')
    expect(jsonRootType(true)).toBe('boolean')
  })

  it('tokenizes keys, strings, numbers and punctuation', () => {
    const tokens = tokenizeJson('{"a": 1, "b": "hi", "c": true}')
    const types = new Set(tokens.map((token) => token.type))
    expect(types.has('key')).toBe(true)
    expect(types.has('string')).toBe(true)
    expect(types.has('number')).toBe(true)
    expect(types.has('boolean')).toBe(true)
    const keyTokens = tokens.filter((token) => token.type === 'key')
    expect(keyTokens.map((token) => token.text)).toEqual(['"a"', '"b"', '"c"'])
  })

  it('skips highlighting for very large input', () => {
    const tokens = tokenizeJson('a'.repeat(250_001))
    expect(tokens).toHaveLength(1)
    expect(tokens[0]?.type).toBe('other')
  })
})
