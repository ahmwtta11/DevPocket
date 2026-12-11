export type Base64Result =
  | { ok: true; text: string }
  | { ok: false; error: 'invalid-base64' | 'invalid-utf8' }

function bytesToBinary(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize))
  }
  return binary
}

export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return btoa(bytesToBinary(bytes))
}

export function decodeBase64(input: string): Base64Result {
  const cleaned = input.replace(/\s+/g, '')
  if (!cleaned) return { ok: true, text: '' }

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    return { ok: false, error: 'invalid-base64' }
  }

  const paddingIndex = cleaned.indexOf('=')
  const dataPart = paddingIndex === -1 ? cleaned : cleaned.slice(0, paddingIndex)
  if (dataPart.length % 4 === 1) return { ok: false, error: 'invalid-base64' }
  if (paddingIndex !== -1 && cleaned.length % 4 !== 0) {
    return { ok: false, error: 'invalid-base64' }
  }

  const padded = cleaned + '='.repeat((4 - (cleaned.length % 4)) % 4)

  try {
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index)
    }
    try {
      return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
    } catch {
      return { ok: false, error: 'invalid-utf8' }
    }
  } catch {
    return { ok: false, error: 'invalid-base64' }
  }
}
