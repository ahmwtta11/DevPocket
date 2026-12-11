import { describe, expect, it } from 'vitest'
import { csvToJson, jsonToCsv, parseCsv } from '@/lib/csv'

describe('csv', () => {
  it('parses quoted fields, escaped quotes and newlines', () => {
    const rows = parseCsv('name,note\n"Ada","says ""hi"""\n"Grace","line 1\nline 2"')
    expect(rows).toEqual([
      ['name', 'note'],
      ['Ada', 'says "hi"'],
      ['Grace', 'line 1\nline 2']
    ])
  })

  it('converts CSV with headers to JSON', () => {
    const output = csvToJson('id,name\n1,Ada\n2,Grace\n', { delimiter: ',', hasHeader: true })
    expect(JSON.parse(output)).toEqual([
      { id: '1', name: 'Ada' },
      { id: '2', name: 'Grace' }
    ])
  })

  it('converts CSV without headers to arrays', () => {
    const output = csvToJson('1,Ada\n2,Grace', { delimiter: ',', hasHeader: false })
    expect(JSON.parse(output)).toEqual([
      ['1', 'Ada'],
      ['2', 'Grace']
    ])
  })

  it('converts JSON objects to escaped CSV', () => {
    const output = jsonToCsv(
      JSON.stringify([
        { name: 'Ada', note: 'a,b', active: true },
        { name: 'Grace', note: 'say "hi"', active: false }
      ]),
      { delimiter: ',', includeHeader: true }
    )
    expect(output.split('\n')[0]).toBe('name,note,active')
    expect(output).toContain('"a,b"')
    expect(output).toContain('"say ""hi"""')
  })

  it('rejects malformed input', () => {
    expect(() => csvToJson('', { delimiter: ',', hasHeader: true })).toThrow()
    expect(() => jsonToCsv('{"a":1}', { delimiter: ',', includeHeader: true })).toThrow()
    expect(() => parseCsv('"open')).toThrow()
  })
})
