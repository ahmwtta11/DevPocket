// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { DEFAULT_FORMAT_OPTIONS, formatDocument } from '@/lib/format'

describe('formatDocument', () => {
  it('formats XML and rejects malformed XML', async () => {
    const output = await formatDocument('<root><item id="1">Hi</item></root>', 'xml')
    expect(output).toContain('<item id="1">Hi</item>')
    await expect(formatDocument('<root><item></root>', 'xml')).rejects.toThrow()
  })

  it('formats HTML, CSS and JavaScript', async () => {
    await expect(formatDocument('<div><p>Hello</p></div>', 'html')).resolves.toContain('<div>')
    await expect(formatDocument('a{color:red}', 'css')).resolves.toContain('color: red;')
    const js = await formatDocument('const value={a:1};', 'javascript', {
      ...DEFAULT_FORMAT_OPTIONS,
      semi: false,
      singleQuote: true
    })
    expect(js).toContain('const value = { a: 1 }')
  })

  it('formats SQL, YAML and TOML', async () => {
    const sql = await formatDocument('select id,name from users where id=1', 'sql')
    expect(sql).toContain('SELECT')
    expect(sql).toContain('users')
    const yaml = await formatDocument('a: 1\nb:\n - x\n - y\n', 'yaml')
    expect(yaml).toContain('- x')
    const toml = await formatDocument('[server]\nport=8080\n', 'toml')
    expect(toml).toContain('port = 8080')
  })

  it('reports empty and invalid input', async () => {
    await expect(formatDocument('   ', 'css')).rejects.toThrow('Nothing to format.')
    await expect(formatDocument('const = ;', 'javascript')).rejects.toThrow()
  })
})
