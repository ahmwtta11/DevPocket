import { describe, expect, it } from 'vitest'
import { decodeBase64, encodeBase64 } from '@/lib/base64'

describe('base64', () => {
  it('encodes ASCII', () => {
    expect(encodeBase64('hello')).toBe('aGVsbG8=')
    expect(encodeBase64('')).toBe('')
  })

  it('round-trips Turkish characters and emoji', () => {
    const value = 'Merhaba dünya! Çağrı — şğüöçı 🚀🧡'
    const encoded = encodeBase64(value)
    const decoded = decodeBase64(encoded)
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(decoded.text).toBe(value)
  })

  it('decodes Base64 with surrounding whitespace', () => {
    expect(decodeBase64(' aGVs bG8= \n')).toEqual({ ok: true, text: 'hello' })
  })

  it('decodes unpadded Base64', () => {
    expect(decodeBase64('aGVsbG8')).toEqual({ ok: true, text: 'hello' })
  })

  it('rejects characters outside the Base64 alphabet', () => {
    const result = decodeBase64('not@base64')
    expect(result).toEqual({ ok: false, error: 'invalid-base64' })
  })

  it('rejects impossible lengths', () => {
    expect(decodeBase64('abcde')).toEqual({ ok: false, error: 'invalid-base64' })
  })

  it('rejects invalid UTF-8 payloads', () => {
    expect(decodeBase64('/w==')).toEqual({ ok: false, error: 'invalid-utf8' })
  })

  it('treats empty input as an empty result', () => {
    expect(decodeBase64('   ')).toEqual({ ok: true, text: '' })
  })
})
