import { describe, expect, it } from 'vitest'
import { buildMarkdownTable } from '@/lib/markdownTable'

describe('buildMarkdownTable', () => {
  it('builds aligned markdown tables with escaped cells', () => {
    const output = buildMarkdownTable({
      headers: ['Name', 'Note'],
      rows: [
        ['Ada', 'a|b'],
        ['Grace', 'line\nbreak']
      ],
      alignments: ['left', 'right']
    })
    const lines = output.split('\n')
    expect(lines[0]).toContain('| Name')
    expect(lines[1]).toContain(':---')
    expect(lines[1]).toContain('---:')
    expect(output).toContain('a\\|b')
    expect(output).toContain('line<br>break')
  })

  it('requires at least one column', () => {
    expect(() => buildMarkdownTable({ headers: [], rows: [], alignments: [] })).toThrow()
  })
})
