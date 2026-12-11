import { describe, expect, it } from 'vitest'
import { MAX_UUID_COUNT, formatUUID, generateUUIDs, generateUUIDv4 } from '@/lib/uuid'

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('uuid', () => {
  it('generates RFC 4122 version 4 identifiers', () => {
    const uuid = generateUUIDv4()
    expect(uuid).toMatch(UUID_V4_PATTERN)
    expect(uuid[14]).toBe('4')
    expect(['8', '9', 'a', 'b']).toContain(uuid[19])
  })

  it('generates unique values in batches', () => {
    const values = generateUUIDs(200)
    expect(values).toHaveLength(200)
    expect(new Set(values).size).toBe(200)
    values.forEach((value) => expect(value).toMatch(UUID_V4_PATTERN))
  })

  it('rejects invalid counts', () => {
    expect(() => generateUUIDs(0)).toThrow(RangeError)
    expect(() => generateUUIDs(MAX_UUID_COUNT + 1)).toThrow(RangeError)
    expect(() => generateUUIDs(1.5)).toThrow(RangeError)
  })

  it('formats case', () => {
    const uuid = '123e4567-e89b-42d3-a456-556642440000'
    expect(formatUUID(uuid, true)).toBe(uuid.toUpperCase())
    expect(formatUUID(uuid.toUpperCase(), false)).toBe(uuid)
  })
})
