export interface DecodedJwt {
  header: unknown
  payload: unknown
  signature: string
  headerJson: string
  payloadJson: string
  algorithm: string
  type: string
  expiresAt: Date | null
  issuedAt: Date | null
  notBefore: Date | null
  expired: boolean
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function parsePart(value: string, name: string): unknown {
  if (!value) throw new Error(`The ${name} is empty.`)
  let parsed: unknown
  try {
    parsed = JSON.parse(decodeBase64Url(value))
  } catch {
    throw new Error(`The ${name} is not valid Base64URL-encoded JSON.`)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`The ${name} must be a JSON object.`)
  }
  return parsed
}

function claimDate(payload: Record<string, unknown>, claim: string): Date | null {
  const value = payload[claim]
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const date = new Date(value * 1000)
  return Number.isNaN(date.getTime()) ? null : date
}

export function decodeJwt(token: string): DecodedJwt {
  const parts = token.trim().split('.')
  if (parts.length !== 3) {
    throw new Error('A JWT must contain exactly three dot-separated parts.')
  }
  const [headerPart, payloadPart, signaturePart] = parts
  const header = parsePart(headerPart!, 'header') as Record<string, unknown>
  const payload = parsePart(payloadPart!, 'payload') as Record<string, unknown>
  const signature = signaturePart ?? ''
  const expiresAt = claimDate(payload, 'exp')
  const issuedAt = claimDate(payload, 'iat')
  const notBefore = claimDate(payload, 'nbf')

  return {
    header,
    payload,
    signature,
    headerJson: JSON.stringify(header, null, 2),
    payloadJson: JSON.stringify(payload, null, 2),
    algorithm: typeof header.alg === 'string' ? header.alg : 'unknown',
    type: typeof header.typ === 'string' ? header.typ : 'JWT',
    expiresAt,
    issuedAt,
    notBefore,
    expired: expiresAt ? expiresAt.getTime() < Date.now() : false
  }
}

export const JWT_WARNING =
  'This tool only decodes the token. The signature is not verified and the token should not be trusted until your server verifies it.'
