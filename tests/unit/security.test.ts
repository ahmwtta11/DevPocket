// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  bcryptHash,
  bcryptVerify,
  computeHmac,
  generateApiKeys,
  generateNanoIds,
  generatePasswords,
  generateRsaKeyPair,
  generateSecureRandom,
  generateUlid,
  ulidTimestamp
} from '@/lib/security'

describe('password generation', () => {
  it('uses every selected character set and the requested length', () => {
    const result = generatePasswords({
      length: 24,
      count: 3,
      lowercase: true,
      uppercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false
    })
    expect(result.passwords).toHaveLength(3)
    for (const password of result.passwords) {
      expect(password).toHaveLength(24)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/[A-Z]/)
      expect(password).toMatch(/\d/)
      expect(password).toMatch(/[^A-Za-z0-9]/)
    }
    expect(result.entropy).toBeGreaterThan(100)
    expect(result.strength).toBe('very-strong')
  })

  it('excludes ambiguous characters and validates options', () => {
    const result = generatePasswords({
      length: 32,
      count: 2,
      lowercase: true,
      uppercase: true,
      numbers: true,
      symbols: false,
      excludeAmbiguous: true
    })
    for (const password of result.passwords) {
      expect(password).not.toMatch(/[0O1lI|]/)
    }
    expect(() =>
      generatePasswords({
        length: 3,
        count: 1,
        lowercase: false,
        uppercase: false,
        numbers: false,
        symbols: false,
        excludeAmbiguous: false
      })
    ).toThrow()
    expect(() =>
      generatePasswords({
        length: 3,
        count: 1,
        lowercase: true,
        uppercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: false
      })
    ).toThrow()
  })
})

describe('secure random', () => {
  it('formats random bytes as hex, base64 and decimal', () => {
    const hex = generateSecureRandom(16, 'hex')
    expect(hex).toMatch(/^[0-9a-f]{32}$/)
    const base64 = generateSecureRandom(16, 'base64')
    expect(Buffer.from(base64, 'base64')).toHaveLength(16)
    const decimal = generateSecureRandom(4, 'decimal').split(' ').map(Number)
    expect(decimal).toHaveLength(4)
    expect(decimal.every((value) => value >= 0 && value <= 255)).toBe(true)
    expect(generateSecureRandom(4, 'binary').split(' ')).toHaveLength(4)
    expect(() => generateSecureRandom(0, 'hex')).toThrow()
  })
})

describe('HMAC', () => {
  it('matches the RFC 4231 SHA-256 test vector', async () => {
    const digest = await computeHmac('what do ya want for nothing?', 'Jefe', 'SHA-256', 'hex')
    expect(digest).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')
  })

  it('supports base64 output and rejects an empty key', async () => {
    const digest = await computeHmac('hello', 'secret', 'SHA-512', 'base64')
    expect(digest.length).toBeGreaterThan(60)
    await expect(computeHmac('hello', '', 'SHA-256', 'hex')).rejects.toThrow()
  })
})

describe('RSA', () => {
  it('generates an exportable PEM key pair', async () => {
    const pair = await generateRsaKeyPair(2048)
    expect(pair.publicKey).toContain('BEGIN PUBLIC KEY')
    expect(pair.privateKey).toContain('BEGIN PRIVATE KEY')
    expect(pair.publicKey).not.toBe(pair.privateKey)
    expect(pair.bits).toBe(2048)
  }, 20_000)

  it('rejects unsupported sizes', async () => {
    await expect(generateRsaKeyPair(1024)).rejects.toThrow()
  })
})

describe('bcrypt', () => {
  it('hashes and verifies passwords', () => {
    const hash = bcryptHash('correct horse', 4)
    expect(hash).toMatch(/^\$2[aby]\$04\$/)
    expect(bcryptVerify('correct horse', hash)).toBe(true)
    expect(bcryptVerify('wrong', hash)).toBe(false)
    expect(() => bcryptVerify('x', 'not-a-hash')).toThrow()
    expect(() => bcryptHash('', 4)).toThrow()
  })
})

describe('API keys and IDs', () => {
  it('generates prefixed API keys', () => {
    const keys = generateApiKeys({ prefix: 'dp', length: 24, count: 3 })
    expect(keys).toHaveLength(3)
    for (const key of keys) {
      expect(key).toMatch(/^dp_[A-Za-z0-9]{24}$/)
    }
    expect(() => generateApiKeys({ prefix: 'dp', length: 2, count: 1 })).toThrow()
  })

  it('generates NanoIDs with a custom alphabet and size', () => {
    const ids = generateNanoIds('0123456789ABCDEF', 12, 4)
    expect(ids).toHaveLength(4)
    for (const id of ids) expect(id).toMatch(/^[0-9A-F]{12}$/)
    expect(() => generateNanoIds('a', 12, 1)).toThrow()
  })

  it('generates sortable ULIDs and decodes their timestamp', () => {
    const timestamp = Date.UTC(2026, 0, 2, 3, 4, 5)
    const first = generateUlid(timestamp)
    const second = generateUlid(timestamp + 1000)
    expect(first).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/)
    expect(first.slice(0, 10) <= second.slice(0, 10)).toBe(true)
    expect(ulidTimestamp(first)?.getTime()).toBe(timestamp)
    expect(ulidTimestamp('invalid')).toBeNull()
  })
})
