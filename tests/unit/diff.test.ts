import { describe, expect, it } from 'vitest'
import {
  DiffLimitError,
  buildPatch,
  createDiff,
  unifiedLines,
  validateDiffInput
} from '@/lib/diff'

describe('diff', () => {
  it('detects replacements with side-by-side rows', () => {
    const result = createDiff('alpha\nbeta\ngamma', 'alpha\nBETA\ngamma')
    expect(result.identical).toBe(false)
    expect(result.stats).toEqual({ added: 1, removed: 1 })
    expect(result.rows).toHaveLength(3)
    expect(result.rows[1]?.kind).toBe('changed')
    expect(result.rows[1]?.left?.value).toBe('beta')
    expect(result.rows[1]?.right?.value).toBe('BETA')
  })

  it('detects insertions and deletions', () => {
    const inserted = createDiff('a\nb', 'a\nx\nb')
    expect(inserted.stats).toEqual({ added: 1, removed: 0 })
    expect(inserted.rows.some((row) => row.kind === 'added')).toBe(true)

    const removed = createDiff('a\nb\nc', 'a\nc')
    expect(removed.stats).toEqual({ added: 0, removed: 1 })
    expect(removed.rows.some((row) => row.kind === 'removed')).toBe(true)
  })

  it('marks identical text', () => {
    const result = createDiff('same\ntext', 'same\ntext')
    expect(result.identical).toBe(true)
    expect(result.stats).toEqual({ added: 0, removed: 0 })
    expect(result.rows.every((row) => row.kind === 'equal')).toBe(true)
  })

  it('handles empty documents', () => {
    const result = createDiff('', '')
    expect(result.identical).toBe(true)
    expect(result.rows).toHaveLength(0)
    expect(result.patch).toBe('')
  })

  it('normalizes Windows line endings', () => {
    const result = createDiff('a\r\nb\r\n', 'a\nb\n')
    expect(result.identical).toBe(true)
  })

  it('builds a unified patch', () => {
    const result = createDiff('one\ntwo', 'one\nthree')
    expect(result.patch.startsWith('--- original\n+++ modified\n')).toBe(true)
    expect(result.patch).toContain('-two')
    expect(result.patch).toContain('+three')
  })

  it('exposes unified operations', () => {
    const result = createDiff('x', 'y')
    const lines = unifiedLines(result.ops)
    expect(lines.map((line) => line.op)).toEqual(['remove', 'add'])
  })

  it('enforces character and line limits', () => {
    expect(validateDiffInput('a', 'b')).toBe(true)
    expect(() => createDiff('a'.repeat(500_001), 'b')).toThrow(DiffLimitError)

    const tooManyLines = Array.from({ length: 4001 }, () => 'line').join('\n')
    expect(() => createDiff(tooManyLines, 'line')).toThrow(DiffLimitError)
  })

  it('builds patches for empty operations', () => {
    expect(buildPatch([])).toBe('')
  })
})
