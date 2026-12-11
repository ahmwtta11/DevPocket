import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clamp,
  countCharacters,
  formatBytes,
  formatNumber,
  formatRelativeTime,
  isEditableElement,
  stripIpcError
} from '@/lib/utils'

afterEach(() => {
  vi.useRealTimers()
})

describe('utils', () => {
  it('clamps numbers', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(11, 0, 10)).toBe(10)
  })

  it('counts Unicode code points', () => {
    expect(countCharacters('hello')).toBe(5)
    expect(countCharacters('🚀🧡')).toBe(2)
    expect(countCharacters('şğü')).toBe(3)
  })

  it('formats bytes', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1024 * 1024)).toBe('1 MB')
    expect(formatBytes(-1)).toBe('—')
  })

  it('formats numbers', () => {
    expect(formatNumber(1234567, 'en')).toBe('1,234,567')
    expect(formatNumber(1234567, 'tr')).toContain('1.234.567')
  })

  it('formats relative time', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00Z'))
    expect(formatRelativeTime(Date.now() - 60_000, 'en')).toBe('1 minute ago')
    expect(formatRelativeTime(Date.now() - 3_600_000, 'en')).toBe('1 hour ago')
  })

  it('strips Electron IPC error prefixes', () => {
    expect(
      stripIpcError(
        new Error("Error invoking remote method 'file:save': Error: The file could not be saved.")
      )
    ).toBe('The file could not be saved.')
  })

  it('detects editable targets', () => {
    const input = document.createElement('input')
    const textarea = document.createElement('textarea')
    const select = document.createElement('select')
    const div = document.createElement('div')
    div.setAttribute('contenteditable', 'true')
    const plain = document.createElement('button')
    expect(isEditableElement(input)).toBe(true)
    expect(isEditableElement(textarea)).toBe(true)
    expect(isEditableElement(select)).toBe(true)
    expect(isEditableElement(div)).toBe(true)
    expect(isEditableElement(plain)).toBe(false)
    expect(isEditableElement(null)).toBe(false)
  })
})
