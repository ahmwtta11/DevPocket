import type { HashAlgorithm } from '@shared/ipc'

export const hashAlgorithms: Array<{ id: HashAlgorithm; label: string }> = [
  { id: 'sha256', label: 'SHA-256' },
  { id: 'sha384', label: 'SHA-384' },
  { id: 'sha512', label: 'SHA-512' }
]

export function hashAlgorithmLabel(algorithm: HashAlgorithm): string {
  return hashAlgorithms.find((item) => item.id === algorithm)?.label ?? algorithm
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function hashText(
  text: string,
  algorithm: HashAlgorithm,
  cryptoApi: Crypto = globalThis.crypto
): Promise<string> {
  const data = new TextEncoder().encode(text)
  const digest = await cryptoApi.subtle.digest(hashAlgorithmLabel(algorithm), data)
  return toHex(digest)
}
