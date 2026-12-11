import { describe, expect, it } from 'vitest'
import {
  buildConnectionString,
  buildSqlQuery,
  convertDbType,
  generateCreateTable,
  generateInsert,
  generateSampleRows,
  parseSchemaForDiagram,
  sampleRowsToCsv,
  splitSqlStatements,
  validateSql
} from '@/lib/dbTools'

describe('schema generator', () => {
  it('writes columns, keys and defaults per dialect', () => {
    const output = generateCreateTable(
      {
        name: 'users',
        columns: [
          { name: 'id', type: 'INTEGER', primary: true, notNull: true, unique: false, defaultValue: '' },
          { name: 'email', type: 'TEXT', primary: false, notNull: true, unique: true, defaultValue: '' }
        ]
      },
      'postgres'
    )
    expect(output).toContain('CREATE TABLE "users"')
    expect(output).toContain('"id" INTEGER PRIMARY KEY')
    expect(output).toContain('"email" TEXT NOT NULL UNIQUE')
  })

  it('returns an empty string when there are no columns', () => {
    expect(generateCreateTable({ name: 'x', columns: [] }, 'mysql')).toBe('')
  })
})

describe('insert generator', () => {
  it('quotes strings, keeps numbers and nulls', () => {
    const output = generateInsert('users', ['id', 'name', 'note'], [['1', "O'Brien", '']], 'mysql')
    expect(output).toContain('INSERT INTO `users` (`id`, `name`, `note`) VALUES')
    expect(output).toContain("(1, 'O''Brien', NULL)")
  })
})

describe('sql splitter and validator', () => {
  it('splits statements while ignoring semicolons in strings', () => {
    const statements = splitSqlStatements("SELECT ';' AS x; DELETE FROM t;")
    expect(statements).toEqual(["SELECT ';' AS x", 'DELETE FROM t'])
  })

  it('reports unbalanced parentheses and risky statements', () => {
    const issues = validateSql('DELETE FROM users')
    expect(issues.some((issue) => issue.message.includes('WHERE'))).toBe(true)
    const unbalanced = validateSql('SELECT (1, 2')
    expect(unbalanced.some((issue) => issue.severity === 'error')).toBe(true)
  })

  it('passes a clean select', () => {
    expect(validateSql('SELECT id FROM users WHERE id = 1;')[0].message).toMatch(/No obvious problems/)
  })
})

describe('sample data', () => {
  it('is deterministic for the same input', () => {
    const first = generateSampleRows(['id', 'name', 'email'], 3)
    const second = generateSampleRows(['id', 'name', 'email'], 3)
    expect(first).toEqual(second)
    expect(first).toHaveLength(3)
    expect(String(first[0][1])).toContain(' ')
  })

  it('exports CSV with quoting', () => {
    expect(sampleRowsToCsv([['a,b', 1]], ['name', 'count'])).toBe('name,count\n"a,b",1')
  })
})

describe('connections and types', () => {
  it('builds connection strings', () => {
    const fields = { host: 'db.local', port: '5432', database: 'app', user: 'ada', password: 'p@ss', ssl: true }
    expect(buildConnectionString('postgres', fields)).toBe('postgresql://ada:p%40ss@db.local:5432/app?sslmode=require')
    expect(buildConnectionString('mongodb', fields)).toContain('mongodb://')
  })

  it('maps types between databases', () => {
    expect(convertDbType('VARCHAR(255)', 'mysql', 'postgres')).toBe('VARCHAR(255)')
    expect(convertDbType('uuid', 'postgres', 'sqlite')).toBe('TEXT')
    expect(convertDbType('weird', 'postgres', 'mysql')).toBe('weird')
  })

  it('builds a query from a state object', () => {
    const sql = buildSqlQuery({
      action: 'select',
      table: 'users',
      columns: 'id',
      values: '',
      where: 'active = true',
      orderBy: 'id DESC',
      limit: '5'
    })
    expect(sql).toBe('SELECT id\nFROM users\nWHERE active = true\nORDER BY id DESC\nLIMIT 5;')
  })
})

describe('diagram parser', () => {
  it('finds tables, columns and foreign keys', () => {
    const { tables, relations } = parseSchemaForDiagram(
      'CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT);\nCREATE TABLE posts (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id));'
    )
    expect(tables.map((table) => table.name)).toEqual(['users', 'posts'])
    expect(tables[1].columns).toHaveLength(2)
    expect(relations).toEqual([{ from: 'posts', to: 'users' }])
  })
})
