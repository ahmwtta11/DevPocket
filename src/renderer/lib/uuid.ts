export const MAX_UUID_COUNT = 500

export function generateUUIDv4(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function generateUUIDs(count: number): string[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_UUID_COUNT) {
    throw new RangeError(`UUID count must be between 1 and ${MAX_UUID_COUNT}.`)
  }
  return Array.from({ length: count }, () => generateUUIDv4())
}

export function formatUUID(uuid: string, uppercase: boolean): string {
  return uppercase ? uuid.toUpperCase() : uuid.toLowerCase()
}
