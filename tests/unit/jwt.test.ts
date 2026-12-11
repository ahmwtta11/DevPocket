import { describe, expect, it } from 'vitest'
import { decodeJwt } from '@/lib/jwt'

const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'

describe('decodeJwt', () => {
  it('decodes header and payload without verifying', () => {
    const decoded = decodeJwt(TOKEN)
    expect(decoded.algorithm).toBe('HS256')
    expect(decoded.type).toBe('JWT')
    expect(decoded.payload).toMatchObject({ sub: '1234567890', name: 'John Doe' })
    expect(decoded.headerJson).toContain('"alg": "HS256"')
    expect(decoded.signature.length).toBeGreaterThan(10)
  })

  it('decodes unicode payload claims', () => {
    const header = btoa(JSON.stringify({ alg: 'none' })).replace(/=+$/, '')
    const payload = btoa(
      String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ name: 'Ayşe Çelik' })))
    )
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
    const decoded = decodeJwt(`${header}.${payload}.`)
    expect(decoded.payload).toMatchObject({ name: 'Ayşe Çelik' })
    expect(decoded.expired).toBe(false)
  })

  it('rejects malformed tokens and parts', () => {
    expect(() => decodeJwt('a.b')).toThrow('three')
    expect(() => decodeJwt('a.b.c')).toThrow('header')
    expect(() => decodeJwt('eyJhbGciOiJIUzI1NiJ9.e30.invalid')).not.toThrow()
  })
})
