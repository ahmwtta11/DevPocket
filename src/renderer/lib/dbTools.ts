export type SqlDialect = 'mysql' | 'postgres' | 'sqlite' | 'mssql'

export interface SchemaColumn {
  name: string
  type: string
  primary: boolean
  notNull: boolean
  unique: boolean
  defaultValue: string
}

export interface SchemaTable {
  name: string
  columns: SchemaColumn[]
}

const QUOTES: Record<SqlDialect, [string, string]> = {
  mysql: ['`', '`'],
  postgres: ['"', '"'],
  sqlite: ['"', '"'],
  mssql: ['[', ']']
}

export function quoteIdent(name: string, dialect: SqlDialect): string {
  const [open, close] = QUOTES[dialect]
  const safe = name.trim().replace(/[^A-Za-z0-9_ ]/g, '') || 'table'
  return `${open}${safe}${close}`
}

export function generateCreateTable(table: SchemaTable, dialect: SqlDialect): string {
  const name = table.name.trim() || 'new_table'
  const columns = table.columns.filter((column) => column.name.trim())
  if (columns.length === 0) return ''
  const lines = columns.map((column) => {
    const parts = [quoteIdent(column.name, dialect), column.type || 'TEXT']
    if (column.primary) parts.push('PRIMARY KEY')
    if (column.notNull && !column.primary) parts.push('NOT NULL')
    if (column.unique) parts.push('UNIQUE')
    if (column.defaultValue.trim()) parts.push(`DEFAULT ${column.defaultValue.trim()}`)
    return `  ${parts.join(' ')}`
  })
  const tableOptions = dialect === 'mysql' ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : ''
  return `CREATE TABLE ${quoteIdent(name, dialect)} (\n${lines.join(',\n')}\n)${tableOptions};`
}

export function generateInsert(
  tableName: string,
  columns: string[],
  rows: string[][],
  dialect: SqlDialect
): string {
  const name = quoteIdent(tableName || 'table_name', dialect)
  const validColumns = columns.filter((column) => column.trim())
  if (validColumns.length === 0) return ''
  const header = `INSERT INTO ${name} (${validColumns.map((column) => quoteIdent(column, dialect)).join(', ')}) VALUES`
  const values = rows
    .filter((row) => row.some((cell) => cell.trim()))
    .map((row) => {
      const cells = validColumns.map((_, index) => {
        const value = row[index] ?? ''
        if (value === '' || /^null$/i.test(value)) return 'NULL'
        if (/^-?\d+(\.\d+)?$/.test(value)) return value
        if (/^(true|false)$/i.test(value)) return value.toUpperCase()
        return `'${value.replace(/'/g, "''")}'`
      })
      return `  (${cells.join(', ')})`
    })
  if (values.length === 0) return ''
  return `${header}\n${values.join(',\n')};`
}

export function splitSqlStatements(input: string): string[] {
  const statements: string[] = []
  let current = ''
  let quote: string | null = null
  let lineComment = false
  let blockComment = false
  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    const next = input[index + 1]
    if (lineComment) {
      if (char === '\n') lineComment = false
      current += char
      continue
    }
    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false
        current += '*/'
        index++
      } else current += char
      continue
    }
    if (quote) {
      current += char
      if (char === quote) {
        if (next === quote) {
          current += next
          index++
        } else quote = null
      }
      continue
    }
    if (char === '-' && next === '-') {
      lineComment = true
      continue
    }
    if (char === '/' && next === '*') {
      blockComment = true
      current += '/*'
      index++
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      current += char
      continue
    }
    if (char === ';') {
      if (current.trim()) statements.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) statements.push(current.trim())
  return statements
}

export interface SqlIssue {
  severity: 'error' | 'warning'
  message: string
}

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'CREATE', 'TABLE', 'ALTER', 'DROP', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON',
  'GROUP', 'ORDER', 'BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'AS', 'AND', 'OR', 'NOT'
]

export function validateSql(input: string): SqlIssue[] {
  const issues: SqlIssue[] = []
  const text = input.trim()
  if (!text) return [{ severity: 'warning', message: 'The input is empty.' }]
  const statements = splitSqlStatements(text)
  if (statements.length === 0) issues.push({ severity: 'error', message: 'No statement was found.' })
  for (const statement of statements) {
    const upper = statement.toUpperCase()
    const first = upper.split(/\s+/)[0]
    if (!/^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|PRAGMA|EXPLAIN|BEGIN|COMMIT|REPLACE)$/.test(first)) {
      issues.push({ severity: 'warning', message: `Unknown statement start: ${first || '(empty)'}` })
    }
    let depth = 0
    let quote: string | null = null
    for (const char of statement) {
      if (quote) {
        if (char === quote) quote = null
        continue
      }
      if (char === "'" || char === '"' || char === '`') quote = char
      else if (char === '(') depth++
      else if (char === ')') depth--
      if (depth < 0) break
    }
    if (quote) issues.push({ severity: 'error', message: 'A quoted string is not closed.' })
    if (depth !== 0) issues.push({ severity: 'error', message: 'Parentheses are not balanced.' })
    if (/^SELECT/.test(upper) && !/\bFROM\b/.test(upper) && !/\b(SELECT\s+[\d'"(]|@@|CURRENT_)/.test(upper)) {
      issues.push({ severity: 'warning', message: 'SELECT has no FROM clause.' })
    }
    if (/\bDELETE\b/.test(upper) && !/\bWHERE\b/.test(upper)) {
      issues.push({ severity: 'warning', message: 'DELETE without WHERE removes every row.' })
    }
    if (/\bUPDATE\b/.test(upper) && !/\bWHERE\b/.test(upper)) {
      issues.push({ severity: 'warning', message: 'UPDATE without WHERE changes every row.' })
    }
    if (statement.includes('==')) issues.push({ severity: 'warning', message: 'Use "=" for comparison in SQL.' })
  }
  const keywords = SQL_KEYWORDS.filter((keyword) => new RegExp(`\\b${keyword}\\b`, 'i').test(text))
  if (keywords.length === 0) issues.push({ severity: 'warning', message: 'No SQL keywords were found.' })
  if (issues.length === 0) issues.push({ severity: 'warning', message: 'No obvious problems were found.' })
  return issues
}

export function formatColumns(columns: string[]): string {
  return columns.map((column) => column.trim()).filter(Boolean).join(', ')
}

export type SampleType = 'id' | 'name' | 'email' | 'city' | 'date' | 'boolean' | 'price' | 'word'

const FIRST_NAMES = ['Ada', 'Linus', 'Grace', 'Alan', 'Margaret', 'Dennis', 'Barbara', 'Guido', 'Radia', 'Ken']
const LAST_NAMES = ['Lovelace', 'Torvalds', 'Hopper', 'Turing', 'Hamilton', 'Ritchie', 'Liskov', 'Rossum', 'Perlman', 'Thompson']
const CITIES = ['Istanbul', 'Berlin', 'Tokyo', 'Lisbon', 'Toronto', 'Nairobi', 'Sydney', 'Bogota', 'Oslo', 'Seoul']
const WORDS = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'theta', 'lambda', 'sigma', 'omega']

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

export function generateSampleRows(columns: SampleType[], count: number): (string | number | boolean)[][] {
  const total = Math.min(Math.max(count, 1), 500)
  return Array.from({ length: total }, (_, index) =>
    columns.map((column, columnIndex) => {
      const random = seeded(index + 1, columnIndex + 1)
      switch (column) {
        case 'id':
          return index + 1
        case 'name':
          return `${FIRST_NAMES[Math.floor(random * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(seeded(index + 1, 99) * LAST_NAMES.length)]}`
        case 'email':
          return `user${index + 1}@example.com`
        case 'city':
          return CITIES[Math.floor(random * CITIES.length)]
        case 'date':
          return new Date(Date.UTC(2024, 0, 1) + index * 86_400_000).toISOString().slice(0, 10)
        case 'boolean':
          return random > 0.5
        case 'price':
          return Number((random * 500 + 5).toFixed(2))
        default:
          return WORDS[Math.floor(random * WORDS.length)]
      }
    })
  )
}

export function sampleRowsToSql(rows: (string | number | boolean)[][], columns: string[], table: string): string {
  return generateInsert(
    table,
    columns,
    rows.map((row) => row.map((value) => String(value))),
    'postgres'
  )
}

export function sampleRowsToCsv(rows: (string | number | boolean)[][], columns: string[]): string {
  const escape = (value: string | number | boolean) => {
    const text = String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [columns.join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n')
}

export const DB_TYPE_MAP: Record<SqlDialect, Record<string, string>> = {
  mysql: {
    int: 'INT', bigint: 'BIGINT', text: 'TEXT', varchar: 'VARCHAR(255)', boolean: 'TINYINT(1)',
    timestamp: 'DATETIME', date: 'DATE', decimal: 'DECIMAL(10,2)', json: 'JSON', uuid: 'CHAR(36)', blob: 'BLOB'
  },
  postgres: {
    int: 'INTEGER', bigint: 'BIGINT', text: 'TEXT', varchar: 'VARCHAR(255)', boolean: 'BOOLEAN',
    timestamp: 'TIMESTAMPTZ', date: 'DATE', decimal: 'NUMERIC(10,2)', json: 'JSONB', uuid: 'UUID', blob: 'BYTEA'
  },
  sqlite: {
    int: 'INTEGER', bigint: 'INTEGER', text: 'TEXT', varchar: 'TEXT', boolean: 'INTEGER',
    timestamp: 'TEXT', date: 'TEXT', decimal: 'REAL', json: 'TEXT', uuid: 'TEXT', blob: 'BLOB'
  },
  mssql: {
    int: 'INT', bigint: 'BIGINT', text: 'NVARCHAR(MAX)', varchar: 'NVARCHAR(255)', boolean: 'BIT',
    timestamp: 'DATETIME2', date: 'DATE', decimal: 'DECIMAL(10,2)', json: 'NVARCHAR(MAX)', uuid: 'UNIQUEIDENTIFIER', blob: 'VARBINARY(MAX)'
  }
}

export function convertDbType(type: string, from: SqlDialect, to: SqlDialect): string {
  const normalized = type.trim().toLowerCase()
  const base = Object.keys(DB_TYPE_MAP[from]).find((key) => normalized.startsWith(key))
  if (!base) return type
  return DB_TYPE_MAP[to][base]
}

export type DbKind = 'postgres' | 'mysql' | 'mongodb' | 'redis' | 'sqlserver'

export interface ConnectionFields {
  host: string
  port: string
  database: string
  user: string
  password: string
  ssl: boolean
}

export function buildConnectionString(kind: DbKind, fields: ConnectionFields): string {
  const encode = (value: string) => encodeURIComponent(value)
  const auth = fields.user ? `${encode(fields.user)}${fields.password ? `:${encode(fields.password)}` : ''}@` : ''
  const host = fields.host.trim() || 'localhost'
  if (kind === 'mongodb') {
    const options = fields.ssl ? '?tls=true' : ''
    return `mongodb://${auth}${host}${fields.port ? `:${fields.port}` : ''}/${fields.database || 'test'}${options}`
  }
  if (kind === 'redis') {
    return `${fields.ssl ? 'rediss' : 'redis'}://${auth}${host}${fields.port ? `:${fields.port}` : ''}/${fields.database || '0'}`
  }
  if (kind === 'sqlserver') {
    return `Server=${host}${fields.port ? `,${fields.port}` : ''};Database=${fields.database || 'master'};User Id=${fields.user || 'sa'};Password=${fields.password};${fields.ssl ? 'Encrypt=True;' : ''}`
  }
  const scheme = kind === 'mysql' ? 'mysql' : 'postgresql'
  const port = fields.port || (kind === 'mysql' ? '3306' : '5432')
  const ssl = fields.ssl ? '?sslmode=require' : ''
  return `${scheme}://${auth}${host}:${port}/${fields.database || 'postgres'}${ssl}`
}

export interface DiagramRelation {
  from: string
  to: string
}

export interface DiagramTable {
  name: string
  columns: { name: string; type: string }[]
}

export function parseSchemaForDiagram(sql: string): { tables: DiagramTable[]; relations: DiagramRelation[] } {
  const tables: DiagramTable[] = []
  const relations: DiagramRelation[] = []
  const regex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`[]?([\w.]+)["`\]]?\s*\(([\s\S]*?)\)\s*(?:ENGINE[^;]*)?;/gi
  for (const match of sql.matchAll(regex)) {
    const name = match[1]
    const body = match[2]
    const columns: { name: string; type: string }[] = []
    const lines = body.split(/,(?![^()]*\))/)
    for (const line of lines) {
      const trimmed = line.trim()
      if (/^(PRIMARY|UNIQUE|KEY|CONSTRAINT|FOREIGN|CHECK)\b/i.test(trimmed)) {
        const reference = trimmed.match(/REFERENCES\s+["`[]?([\w.]+)["`\]]?/i)
        if (reference) relations.push({ from: name, to: reference[1] })
        continue
      }
      const column = trimmed.match(/^["`[]?([\w]+)["`\]]?\s+([\w()]+)/)
      if (column) columns.push({ name: column[1], type: column[2] })
      const inlineReference = trimmed.match(/REFERENCES\s+["`[]?([\w.]+)["`\]]?/i)
      if (inlineReference) relations.push({ from: name, to: inlineReference[1] })
    }
    tables.push({ name, columns })
  }
  return { tables, relations }
}

export interface QueryBuilderState {
  action: 'select' | 'insert' | 'update' | 'delete'
  table: string
  columns: string
  values: string
  where: string
  orderBy: string
  limit: string
}

export function buildSqlQuery(state: QueryBuilderState): string {
  const table = state.table.trim() || 'table_name'
  if (state.action === 'select') {
    const columns = state.columns.trim() || '*'
    let sql = `SELECT ${columns}\nFROM ${table}`
    if (state.where.trim()) sql += `\nWHERE ${state.where.trim()}`
    if (state.orderBy.trim()) sql += `\nORDER BY ${state.orderBy.trim()}`
    if (state.limit.trim()) sql += `\nLIMIT ${state.limit.trim()}`
    return `${sql};`
  }
  if (state.action === 'delete') {
    return `DELETE FROM ${table}${state.where.trim() ? `\nWHERE ${state.where.trim()}` : ''};`
  }
  if (state.action === 'update') {
    return `UPDATE ${table}\nSET ${state.values.trim() || 'column = value'}${state.where.trim() ? `\nWHERE ${state.where.trim()}` : ''};`
  }
  return `INSERT INTO ${table} (${state.columns.trim() || 'columns'})\nVALUES (${state.values.trim() || 'values'});`
}
