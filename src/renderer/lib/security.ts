import { compareSync, hashSync } from 'bcryptjs'
import { customAlphabet } from 'nanoid'

function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new Error('maxExclusive must be positive.')
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0]! >= limit)
  return buffer[0]! % maxExclusive
}

function randomBytes(length: number): Uint8Array {
  if (!Number.isFinite(length) || length < 1) throw new Error('Length must be at least 1.')
  if (length > 4096) throw new Error('Length cannot exceed 4096 bytes.')
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

function shuffle<T>(values: T[]): T[] {
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1)
    ;[copy[index], copy[swap]] = [copy[swap]!, copy[index]!]
  }
  return copy
}

export interface PasswordOptions {
  length: number
  count: number
  lowercase: boolean
  uppercase: boolean
  numbers: boolean
  symbols: boolean
  excludeAmbiguous: boolean
}

export type PasswordStrength = 'weak' | 'fair' | 'strong' | 'very-strong'

export interface PasswordResult {
  passwords: string[]
  poolSize: number
  entropy: number
  strength: PasswordStrength
}

const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const NUMBERS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/|~'
const AMBIGUOUS = new Set(['0', 'O', '1', 'l', 'I', '|'])

function stripAmbiguous(value: string): string {
  return Array.from(value)
    .filter((character) => !AMBIGUOUS.has(character))
    .join('')
}

export function passwordStrength(entropy: number): PasswordStrength {
  if (entropy < 40) return 'weak'
  if (entropy < 60) return 'fair'
  if (entropy < 80) return 'strong'
  return 'very-strong'
}

export function generatePasswords(options: PasswordOptions): PasswordResult {
  if (!Number.isFinite(options.length) || options.length < 4 || options.length > 256) {
    throw new Error('Password length must be between 4 and 256.')
  }
  if (!Number.isFinite(options.count) || options.count < 1 || options.count > 50) {
    throw new Error('Count must be between 1 and 50.')
  }

  const sets: string[] = []
  if (options.lowercase) sets.push(stripAmbiguous(LOWERCASE))
  if (options.uppercase) sets.push(stripAmbiguous(UPPERCASE))
  if (options.numbers) sets.push(stripAmbiguous(NUMBERS))
  if (options.symbols) sets.push(options.excludeAmbiguous ? stripAmbiguous(SYMBOLS) : SYMBOLS)
  if (sets.length === 0) throw new Error('Select at least one character set.')

  const pool = sets.join('')
  const fullPool = pool

  if (options.length < sets.length) {
    throw new Error(`Length must be at least ${sets.length} to include every selected set.`)
  }

  const passwords = Array.from({ length: Math.round(options.count) }, () => {
    const characters = sets.map((set) => set[randomInt(set.length)]!)
    while (characters.length < options.length) {
      characters.push(fullPool[randomInt(fullPool.length)]!)
    }
    return shuffle(characters).join('')
  })

  const entropy = options.length * Math.log2(fullPool.length)
  return {
    passwords,
    poolSize: fullPool.length,
    entropy,
    strength: passwordStrength(entropy)
  }
}

export type RandomFormat = 'hex' | 'base64' | 'base64url' | 'decimal' | 'binary'

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function generateSecureRandom(length: number, format: RandomFormat): string {
  const bytes = randomBytes(length)
  switch (format) {
    case 'hex':
      return Array.from(bytes)
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
    case 'base64':
      return bytesToBase64(bytes)
    case 'base64url':
      return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    case 'decimal':
      return Array.from(bytes).join(' ')
    case 'binary':
      return Array.from(bytes)
        .map((byte) => byte.toString(2).padStart(8, '0'))
        .join(' ')
  }
}

export type HmacAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
export type DigestFormat = 'hex' | 'base64'

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function computeHmac(
  message: string,
  secret: string,
  algorithm: HmacAlgorithm,
  format: DigestFormat
): Promise<string> {
  if (!secret) throw new Error('The secret key is required.')
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return format === 'hex' ? bufferToHex(signature) : bytesToBase64(new Uint8Array(signature))
}

function arrayBufferToPem(buffer: ArrayBuffer, label: string): string {
  const base64 = bytesToBase64(new Uint8Array(buffer))
  const lines = base64.match(/.{1,64}/g) ?? []
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

export interface RsaKeyPair {
  publicKey: string
  privateKey: string
  bits: number
  algorithm: string
}

export async function generateRsaKeyPair(bits: number): Promise<RsaKeyPair> {
  if (![2048, 3072, 4096].includes(bits)) {
    throw new Error('RSA key size must be 2048, 3072 or 4096 bits.')
  }
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: bits,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  )
  const [spki, pkcs8] = await Promise.all([
    crypto.subtle.exportKey('spki', pair.publicKey),
    crypto.subtle.exportKey('pkcs8', pair.privateKey)
  ])
  return {
    publicKey: arrayBufferToPem(spki, 'PUBLIC KEY'),
    privateKey: arrayBufferToPem(pkcs8, 'PRIVATE KEY'),
    bits,
    algorithm: 'RSASSA-PKCS1-v1_5 / SHA-256'
  }
}

export function bcryptHash(password: string, rounds: number): string {
  if (!password) throw new Error('Enter a password to hash.')
  if (password.length > 72) throw new Error('Bcrypt ignores input after 72 bytes; use a shorter password.')
  if (!Number.isInteger(rounds) || rounds < 4 || rounds > 12) {
    throw new Error('Cost must be an integer between 4 and 12.')
  }
  return hashSync(password, rounds)
}

export function bcryptVerify(password: string, hash: string): boolean {
  if (!password) throw new Error('Enter a password to verify.')
  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash.trim())) {
    throw new Error('The input is not a valid bcrypt hash.')
  }
  return compareSync(password, hash.trim())
}

export interface ApiKeyOptions {
  prefix: string
  length: number
  count: number
}

const API_KEY_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export function generateApiKeys(options: ApiKeyOptions): string[] {
  if (!Number.isFinite(options.length) || options.length < 8 || options.length > 128) {
    throw new Error('Key length must be between 8 and 128 characters.')
  }
  if (!Number.isFinite(options.count) || options.count < 1 || options.count > 50) {
    throw new Error('Count must be between 1 and 50.')
  }
  const prefix = options.prefix.trim().replace(/[^A-Za-z0-9_-]/g, '')
  const leading = prefix.length > 0 ? (prefix.endsWith('_') || prefix.endsWith('-') ? prefix : `${prefix}_`) : ''
  return Array.from({ length: Math.round(options.count) }, () => {
    const body = Array.from(
      { length: Math.round(options.length) },
      () => API_KEY_ALPHABET[randomInt(API_KEY_ALPHABET.length)]!
    ).join('')
    return `${leading}${body}`
  })
}

export function generateNanoIds(alphabet: string, size: number, count: number): string[] {
  const unique = new Set(Array.from(alphabet))
  if (unique.size < 2) throw new Error('The alphabet needs at least two unique characters.')
  if (unique.size > 128) throw new Error('The alphabet cannot contain more than 128 unique characters.')
  if (!Number.isFinite(size) || size < 1 || size > 128) {
    throw new Error('Size must be between 1 and 128.')
  }
  if (!Number.isFinite(count) || count < 1 || count > 50) {
    throw new Error('Count must be between 1 and 50.')
  }
  const generator = customAlphabet(Array.from(unique).join(''), Math.round(size))
  return Array.from({ length: Math.round(count) }, () => generator())
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function encodeTime(timestamp: number): string {
  let value = Math.max(0, Math.floor(timestamp))
  let output = ''
  for (let index = 0; index < 10; index += 1) {
    output = CROCKFORD[value % 32]! + output
    value = Math.floor(value / 32)
  }
  return output
}

export function generateUlid(timestamp = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp < 0) throw new Error('Invalid timestamp.')
  const random = Array.from({ length: 16 }, () => CROCKFORD[randomInt(32)]!).join('')
  return `${encodeTime(timestamp)}${random}`
}

export function ulidTimestamp(ulid: string): Date | null {
  const value = ulid.trim().toUpperCase()
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(value)) return null
  let timestamp = 0
  for (const character of value.slice(0, 10)) {
    timestamp = timestamp * 32 + CROCKFORD.indexOf(character)
  }
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : date
}
