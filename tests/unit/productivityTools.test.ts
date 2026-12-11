import { describe, expect, it } from 'vitest'
import {
  SHORTCUTS,
  countTreeNodes,
  filterShortcuts,
  inferJsonSchema,
  parseIndentedTree,
  renderTree,
  treeToCommands
} from '@/lib/productivityTools'

describe('JSON Schema inference', () => {
  it('infers objects, arrays, formats and required fields', () => {
    const schema = inferJsonSchema(
      { id: 1, email: 'a@b.co', active: true, tags: ['x'], profile: { city: 'Istanbul' } },
      'User'
    ) as any
    expect(schema.$schema).toContain('draft-07')
    expect(schema.title).toBe('User')
    expect(schema.properties.id.type).toBe('integer')
    expect(schema.properties.email.format).toBe('email')
    expect(schema.properties.active.type).toBe('boolean')
    expect(schema.properties.tags.type).toBe('array')
    expect(schema.properties.tags.items.type).toBe('string')
    expect(schema.required).toContain('profile')
  })

  it('handles null values', () => {
    const schema = inferJsonSchema({ value: null }) as any
    expect(schema.properties.value.type).toBe('null')
  })
})

describe('project structure', () => {
  it('builds a tree from indentation and counts nodes', () => {
    const roots = parseIndentedTree('src\n  main.ts\n  tools\n    json.ts\nREADME.md')
    expect(roots).toHaveLength(2)
    expect(roots[0].children).toHaveLength(2)
    expect(countTreeNodes(roots)).toEqual({ folders: 2, files: 3 })
    expect(renderTree(roots)).toContain('├── main.ts')
  })

  it('writes mkdir and touch commands', () => {
    const commands = treeToCommands(parseIndentedTree('src\n  main.ts'))
    expect(commands.split('\n')).toEqual(['mkdir -p "src"', 'touch "src/main.ts"'])
  })
})

describe('shortcut reference', () => {
  it('filters by app and query in both languages', () => {
    expect(filterShortcuts(SHORTCUTS, 'palette', 'vscode')).toHaveLength(1)
    expect(filterShortcuts(SHORTCUTS, 'terminal', 'all').length).toBeGreaterThan(1)
    expect(filterShortcuts(SHORTCUTS, 'yok', 'all')).toHaveLength(0)
  })
})
