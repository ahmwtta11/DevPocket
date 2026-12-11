import { useMemo, useRef, useState } from 'react'
import {
  Boxes,
  Database,
  GitCompareArrows,
  Layers,
  Link,
  Network,
  Plus,
  ShieldCheck,
  Table,
  Trash2,
  Wrench
} from 'lucide-react'
import { format as formatSql } from 'sql-formatter'
import initSqlJs, { type SqlJsDatabase } from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { useI18n } from '@/i18n'
import { formatBytes } from '@/lib/utils'
import { parseCsv } from '@/lib/csv'
import {
  DB_TYPE_MAP,
  buildConnectionString,
  buildSqlQuery,
  convertDbType,
  generateCreateTable,
  generateInsert,
  generateSampleRows,
  parseSchemaForDiagram,
  sampleRowsToCsv,
  sampleRowsToSql,
  splitSqlStatements,
  validateSql,
  type DbKind,
  type QueryBuilderState,
  type SampleType,
  type SchemaColumn,
  type SchemaTable,
  type SqlDialect
} from '@/lib/dbTools'
import { readAsArrayBuffer } from '@/lib/fileTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import {
  bi,
  CheckRow,
  CopyField,
  FieldRow,
  FileDrop,
  NumberRow,
  Pane,
  ResultPane,
  TextPane,
  downloadText
} from '@/components/tools/Workbench'

const DIALECTS: { value: SqlDialect; label: string }[] = [
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'mssql', label: 'SQL Server' }
]

const TYPES = ['INTEGER', 'BIGINT', 'TEXT', 'VARCHAR(255)', 'BOOLEAN', 'TIMESTAMP', 'DATE', 'DECIMAL(10,2)', 'JSON', 'UUID', 'BLOB']

function newColumn(index: number): SchemaColumn {
  return { name: `column_${index}`, type: 'TEXT', primary: false, notNull: false, unique: false, defaultValue: '' }
}

export function SqlSchemaGeneratorTool() {
  const { language } = useI18n()
  const [tableName, setTableName] = useState('users')
  const [dialect, setDialect] = useState<SqlDialect>('postgres')
  const [columns, setColumns] = useState<SchemaColumn[]>([
    { name: 'id', type: 'UUID', primary: true, notNull: true, unique: false, defaultValue: '' },
    { name: 'email', type: 'VARCHAR(255)', primary: false, notNull: true, unique: true, defaultValue: '' },
    { name: 'created_at', type: 'TIMESTAMP', primary: false, notNull: true, unique: false, defaultValue: 'NOW()' }
  ])
  const table: SchemaTable = { name: tableName, columns }
  const output = generateCreateTable(table, dialect)

  const patch = (index: number, next: Partial<SchemaColumn>) => {
    const updated = [...columns]
    updated[index] = { ...updated[index], ...next }
    setColumns(updated)
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Pane title={bi(language, 'Table design', 'Tablo tasarımı')} icon={Database}>
        <div className="grid grid-cols-2 gap-2">
          <FieldRow label={bi(language, 'Table name', 'Tablo adı')} value={tableName} onChange={setTableName} mono />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Dialect', 'Diyalekt')}
            <Select value={dialect} onChange={(event) => setDialect(event.target.value as SqlDialect)} className="mt-1 h-8 w-full text-[11px]">
              {DIALECTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="mt-3 space-y-2">
          {columns.map((column, index) => (
            <div key={index} className="space-y-1.5 rounded-xl border border-line bg-surface/50 p-2.5">
              <div className="flex gap-1.5">
                <Input value={column.name} onChange={(event) => patch(index, { name: event.target.value })} placeholder="column" className="h-8 flex-1 font-mono text-[11px]" />
                <Select value={column.type} onChange={(event) => patch(index, { type: event.target.value })} className="h-8 w-[135px] font-mono text-[10.5px]">
                  {TYPES.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </Select>
                <button type="button" onClick={() => setColumns(columns.filter((_, position) => position !== index))} className="flex h-8 w-7 items-center justify-center rounded-lg text-muted hover:text-danger" aria-label="remove">
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <CheckRow label="PK" checked={column.primary} onChange={(value) => patch(index, { primary: value })} />
                <CheckRow label="NOT NULL" checked={column.notNull} onChange={(value) => patch(index, { notNull: value })} />
                <CheckRow label="UNIQUE" checked={column.unique} onChange={(value) => patch(index, { unique: value })} />
                <Input value={column.defaultValue} onChange={(event) => patch(index, { defaultValue: event.target.value })} placeholder="DEFAULT" className="h-7 w-[120px] font-mono text-[10px]" />
              </div>
            </div>
          ))}
          <Button variant="ghost" size="sm" fullWidth onClick={() => setColumns([...columns, newColumn(columns.length + 1)])}>
            <Plus size={12} />
            {bi(language, 'Add column', 'Sütun ekle')}
          </Button>
        </div>
      </Pane>
      <ResultPane
        title="CREATE TABLE"
        icon={Database}
        value={output}
        onDownload={() => downloadText('schema.sql', output)}
        footer={<span>{columns.length} {bi(language, 'columns', 'sütun')}</span>}
      />
    </div>
  )
}

export function SqlInsertGeneratorTool() {
  const { language } = useI18n()
  const [table, setTable] = useState('users')
  const [dialect, setDialect] = useState<SqlDialect>('postgres')
  const [columnsText, setColumnsText] = useState('id, name, email')
  const [rowsText, setRowsText] = useState('1, Ada Lovelace, ada@example.com\n2, Alan Turing, alan@example.com\n3, Grace Hopper, grace@example.com')
  const columns = columnsText.split(',').map((column) => column.trim()).filter(Boolean)
  const rows = rowsText.split(/\r?\n/).map((line) => line.split(',').map((cell) => cell.trim()))
  const output = generateInsert(table, columns, rows, dialect)

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Values', 'Değerler')} icon={Table}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label={bi(language, 'Table', 'Tablo')} value={table} onChange={setTable} mono />
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              {bi(language, 'Dialect', 'Diyalekt')}
              <Select value={dialect} onChange={(event) => setDialect(event.target.value as SqlDialect)} className="mt-1 h-8 w-full text-[11px]">
                {DIALECTS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </label>
          </div>
          <FieldRow label={bi(language, 'Columns (comma separated)', 'Sütunlar (virgülle)')} value={columnsText} onChange={setColumnsText} mono />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Rows (one per line, comma separated)', 'Satırlar (her satır bir, virgülle)')}
            <Textarea value={rowsText} onChange={(event) => setRowsText(event.target.value)} className="mt-1 min-h-[200px] font-mono text-[11px]" />
          </label>
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(language, 'Numbers and booleans are written as typed. Empty cells become NULL.', 'Sayılar ve mantık değerleri yazıldığı gibi yazılır. Boş hücreler NULL olur.')}
          </p>
        </div>
      </Pane>
      <ResultPane
        title="INSERT"
        icon={Table}
        value={output}
        onDownload={() => downloadText('insert.sql', output)}
        footer={<span>{rows.length} {bi(language, 'rows', 'satır')}</span>}
      />
    </div>
  )
}

export function SqliteViewerTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [tables, setTables] = useState<{ name: string; rows: number }[]>([])
  const [active, setActive] = useState('')
  const [result, setResult] = useState<{ columns: string[]; values: (string | number | Uint8Array | null)[][] } | null>(null)
  const [query, setQuery] = useState('SELECT * FROM __table__ LIMIT 50')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const database = useRef<SqlJsDatabase | null>(null)

  const open = async (files: File[]) => {
    const next = files[0]
    if (!next) return
    setLoading(true)
    setError(null)
    try {
      const SQL = await initSqlJs({ locateFile: () => wasmUrl })
      const db = new SQL.Database(new Uint8Array(await readAsArrayBuffer(next)))
      database.current = db
      setFile(next)
      const list = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      const names = list[0]?.values.map((row) => String(row[0])) ?? []
      const withCounts = names.map((name) => {
        let rows = 0
        try {
          rows = Number(db.exec(`SELECT COUNT(*) FROM "${name.replace(/"/g, '""')}"`)[0]?.values[0]?.[0] ?? 0)
        } catch {
          rows = 0
        }
        return { name, rows }
      })
      setTables(withCounts)
      const first = names[0] ?? ''
      setActive(first)
      if (first) {
        setQuery(`SELECT * FROM "${first}" LIMIT 50`)
        setResult(db.exec(`SELECT * FROM "${first}" LIMIT 50`)[0] ?? null)
      } else {
        setResult(null)
      }
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : String(openError))
      setTables([])
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const runQuery = () => {
    if (!database.current) return
    setError(null)
    if (!/^\s*(select|pragma|explain|with)\b/i.test(query)) {
      setError(bi(language, 'Only read queries are allowed in this viewer.', 'Bu görüntüleyicide yalnızca okuma sorgularına izin verilir.'))
      return
    }
    try {
      const statement = query.trim().replace(/;+\s*$/, '')
      if (statement.includes(';')) throw new Error(bi(language, 'Run one statement at a time.', 'Her seferde tek ifade çalıştır.'))
      setResult(database.current.exec(statement)[0] ?? null)
    } catch (queryError) {
      setError(queryError instanceof Error ? queryError.message : String(queryError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Database file', 'Veritabanı dosyası')} icon={Database} footer={<span>{loading ? '…' : file ? formatBytes(file.size, language) : '—'}</span>}>
        <FileDrop accept=".sqlite,.db,.sqlite3,application/vnd.sqlite3" files={file ? [file] : []} onFile={(files) => void open(files)} onClear={() => { setFile(null); setTables([]); setResult(null) }} />
        <div className="mt-3 space-y-1">
          {tables.map((table) => (
            <button
              key={table.name}
              type="button"
              onClick={() => {
                setActive(table.name)
                setQuery(`SELECT * FROM "${table.name}" LIMIT 50`)
                if (database.current) setResult(database.current.exec(`SELECT * FROM "${table.name}" LIMIT 50`)[0] ?? null)
              }}
              className={table.name === active ? 'flex w-full items-center justify-between rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent-strong' : 'flex w-full items-center justify-between rounded-lg border border-line bg-surface/50 px-2.5 py-1.5 text-[11px] text-muted hover:text-ink'}
            >
              <span className="truncate font-mono">{table.name}</span>
              <span className="font-mono text-[9px] text-muted">{table.rows}</span>
            </button>
          ))}
          {tables.length === 0 && !loading && <p className="text-[10.5px] text-muted">{bi(language, 'No tables loaded.', 'Tablo yüklenmedi.')}</p>}
        </div>
      </Pane>
      <Pane
        title={bi(language, 'Query', 'Sorgu')}
        icon={Table}
        actions={
          <Button variant="primary" size="sm" onClick={runQuery} disabled={!database.current}>
            {bi(language, 'Run', 'Çalıştır')}
          </Button>
        }
      >
        <Textarea value={query} onChange={(event) => setQuery(event.target.value)} spellCheck={false} className="min-h-[86px] font-mono text-[11.5px]" />
        {error && <p className="mt-2 rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">{error}</p>}
        <div className="mt-2 min-h-[280px] flex-1 overflow-auto rounded-xl border border-line">
          {result ? (
            <table className="w-full border-collapse text-left font-mono text-[10.5px]">
              <thead className="sticky top-0 bg-card">
                <tr>
                  {result.columns.map((column) => (
                    <th key={column} className="whitespace-nowrap border-b border-line px-2 py-1.5 text-accent-strong">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.values.map((row, index) => (
                  <tr key={index} className="odd:bg-surface/30">
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="max-w-[260px] truncate border-b border-line/60 px-2 py-1 text-ink/85">
                        {cell instanceof Uint8Array ? `<blob ${cell.length} B>` : cell === null ? 'NULL' : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-[11px] text-muted">{file ? bi(language, 'Run a query to see rows.', 'Satırları görmek için sorgu çalıştır.') : bi(language, 'Open a SQLite file to begin.', 'Başlamak için SQLite dosyası aç.')}</p>
          )}
        </div>
        {result && <p className="mt-1 text-[9.5px] text-muted">{result.values.length} {bi(language, 'rows', 'satır')} · {result.columns.length} {bi(language, 'columns', 'sütun')}</p>}
      </Pane>
    </div>
  )
}

export function CsvExplorerTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('name,city,score\nAda,Istanbul,92\nLinus,Helsinki,88\nGrace,New York,95\nAlan,London,74')
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<{ column: number; direction: 1 | -1 } | null>(null)

  const parsed = useMemo(() => {
    try {
      const rows = parseCsv(input)
      if (rows.length === 0) return { headers: [], rows: [], error: null as string | null }
      const headers = rows[0]
      return { headers, rows: rows.slice(1), error: null as string | null }
    } catch (error) {
      return { headers: [], rows: [], error: error instanceof Error ? error.message : String(error) }
    }
  }, [input])

  const visible = useMemo(() => {
    let rows = parsed.rows
    if (filter.trim()) rows = rows.filter((row) => row.join(' ').toLowerCase().includes(filter.toLowerCase()))
    if (sort) {
      rows = [...rows].sort((a, b) => {
        const left = a[sort.column] ?? ''
        const right = b[sort.column] ?? ''
        const numeric = Number(left) - Number(right)
        if (!Number.isNaN(numeric) && left !== '' && right !== '' && /^-?\d/.test(left) && /^-?\d/.test(right)) return numeric * sort.direction
        return left.localeCompare(right) * sort.direction
      })
    }
    return rows
  }, [parsed.rows, filter, sort])

  return (
    <div className="space-y-3">
      <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Pane title="CSV" icon={Table}>
          <FileDrop accept=".csv,text/csv" onFile={(files) => { const file = files[0]; if (file) void file.text().then(setInput) }} />
          <Textarea value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} className="mt-2 min-h-[170px] font-mono text-[10.5px]" />
        </Pane>
        <Pane
          title={bi(language, 'Data table', 'Veri tablosu')}
          icon={Table}
          actions={
            <>
              <span className="mr-1 text-[9.5px] text-muted">{visible.length} {bi(language, 'rows', 'satır')}</span>
              <CopyButton value={JSON.stringify(parsed.rows, null, 2)} showLabel={false} variant="ghost" size="sm" />
            </>
          }
        >
          <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={bi(language, 'Filter rows', 'Satırları filtrele')} className="mb-2 h-8 text-[11px]" />
          {parsed.error ? (
            <p className="rounded-lg bg-danger/8 p-2.5 text-[11px] text-danger">{parsed.error}</p>
          ) : (
            <div className="max-h-[420px] overflow-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-[10.5px]">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    {parsed.headers.map((header, index) => (
                      <th key={index} className="whitespace-nowrap border-b border-line px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => setSort((current) => (current?.column === index ? { column: index, direction: current.direction === 1 ? -1 : 1 } : { column: index, direction: 1 }))}
                          className="font-mono text-accent-strong"
                        >
                          {header} {sort?.column === index ? (sort.direction === 1 ? '↑' : '↓') : ''}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row, rowIndex) => (
                    <tr key={rowIndex} className="odd:bg-surface/30">
                      {parsed.headers.map((_, cellIndex) => (
                        <td key={cellIndex} className="max-w-[240px] truncate border-b border-line/60 px-2 py-1 text-ink/85">{row[cellIndex] ?? ''}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat label={bi(language, 'Rows', 'Satır')} value={parsed.rows.length} accent />
            <Stat label={bi(language, 'Columns', 'Sütun')} value={parsed.headers.length} />
            <Stat label={bi(language, 'Visible', 'Görünen')} value={visible.length} />
          </div>
        </Pane>
      </div>
    </div>
  )
}

const DB_KINDS: { value: DbKind; label: string }[] = [
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'mongodb', label: 'MongoDB' },
  { value: 'redis', label: 'Redis' },
  { value: 'sqlserver', label: 'SQL Server' }
]

export function ConnectionStringTool() {
  const { language } = useI18n()
  const [kind, setKind] = useState<DbKind>('postgres')
  const [fields, setFields] = useState({ host: 'localhost', port: '5432', database: 'app', user: 'postgres', password: '', ssl: false })
  const output = buildConnectionString(kind, fields)
  const patch = (next: Partial<typeof fields>) => setFields((current) => ({ ...current, ...next }))

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Connection', 'Bağlantı')} icon={Link}>
        <div className="space-y-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Database', 'Veritabanı')}
            <Select
              value={kind}
              onChange={(event) => {
                const value = event.target.value as DbKind
                setKind(value)
                patch({ port: value === 'mysql' ? '3306' : value === 'mongodb' ? '27017' : value === 'redis' ? '6379' : value === 'sqlserver' ? '1433' : '5432' })
              }}
              className="mt-1 h-8 w-full text-[11px]"
            >
              {DB_KINDS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </label>
          <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-2">
            <FieldRow label={bi(language, 'Host', 'Sunucu')} value={fields.host} onChange={(value) => patch({ host: value })} mono />
            <FieldRow label="Port" value={fields.port} onChange={(value) => patch({ port: value })} mono />
          </div>
          <FieldRow label={bi(language, 'Database', 'Veritabanı')} value={fields.database} onChange={(value) => patch({ database: value })} mono />
          <FieldRow label={bi(language, 'User', 'Kullanıcı')} value={fields.user} onChange={(value) => patch({ user: value })} mono />
          <FieldRow label={bi(language, 'Password', 'Parola')} value={fields.password} onChange={(value) => patch({ password: value })} type="password" />
          <CheckRow label={bi(language, 'Use TLS / SSL', 'TLS / SSL kullan')} checked={fields.ssl} onChange={(value) => patch({ ssl: value })} />
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(language, 'Values are not sent anywhere. Clear the password before you share the string.', 'Değerler hiçbir yere gönderilmez. Dizeyi paylaşmadan önce parolayı temizle.')}
          </p>
        </div>
      </Pane>
      <ResultPane title={bi(language, 'Connection string', 'Bağlantı dizesi')} icon={Link} value={output} />
    </div>
  )
}

export function DbDiagramTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(
    'CREATE TABLE users (\n  id INTEGER PRIMARY KEY,\n  email VARCHAR(255) NOT NULL\n);\n\nCREATE TABLE posts (\n  id INTEGER PRIMARY KEY,\n  user_id INTEGER NOT NULL REFERENCES users(id),\n  title TEXT\n);'
  )
  const { tables, relations } = parseSchemaForDiagram(input)
  const width = 920
  const boxWidth = 200
  const columnsCount = 3
  const positions = new Map<string, { x: number; y: number; height: number }>()
  tables.forEach((table, index) => {
    positions.set(table.name, {
      x: 30 + (index % columnsCount) * 290,
      y: 24 + Math.floor(index / columnsCount) * 190,
      height: 44 + Math.min(table.columns.length, 6) * 17
    })
  })

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'SQL schema', 'SQL şeması')} icon={Database}>
        <Textarea value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} className="min-h-[360px] font-mono text-[11px]" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label={bi(language, 'Tables', 'Tablo')} value={tables.length} accent />
          <Stat label={bi(language, 'Relations', 'İlişki')} value={relations.length} />
        </div>
      </Pane>
      <Pane title={bi(language, 'Diagram', 'Diyagram')} icon={Network}>
        {tables.length === 0 ? (
          <p className="text-[11px] text-muted">{bi(language, 'Add CREATE TABLE statements to draw the diagram.', 'Diyagram için CREATE TABLE ifadeleri ekle.')}</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-line bg-surface/30 p-2">
            <svg viewBox={`0 0 ${width} ${Math.max(200, 24 + Math.ceil(tables.length / columnsCount) * 190)}`} className="w-full">
              {relations.map((relation, index) => {
                const from = positions.get(relation.from)
                const to = positions.get(relation.to)
                if (!from || !to) return null
                const x1 = from.x + boxWidth
                const y1 = from.y + 28
                const x2 = to.x
                const y2 = to.y + 28
                return (
                  <path
                    key={index}
                    d={`M ${x1} ${y1} C ${x1 + 40} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}`}
                    stroke="var(--dp-teal)"
                    strokeWidth="1.4"
                    fill="none"
                    markerEnd="url(#arrow)"
                  />
                )
              })}
              <defs>
                <marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <path d="M0,0 L7,3.5 L0,7 z" fill="var(--dp-teal)" />
                </marker>
              </defs>
              {tables.map((table) => {
                const position = positions.get(table.name)!
                return (
                  <g key={table.name}>
                    <rect x={position.x} y={position.y} width={boxWidth} height={position.height} rx="8" fill="var(--dp-card)" stroke="var(--dp-line-strong)" />
                    <text x={position.x + 10} y={position.y + 18} fontSize="11" fontWeight="600" fill="var(--dp-text)" fontFamily="monospace">{table.name}</text>
                    {table.columns.slice(0, 6).map((column, index) => (
                      <text key={index} x={position.x + 12} y={position.y + 36 + index * 17} fontSize="9" fill="var(--dp-muted)" fontFamily="monospace">
                        {column.name}: {column.type}
                      </text>
                    ))}
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </Pane>
    </div>
  )
}

export function SqlQueryBuilderTool() {
  const { language } = useI18n()
  const [state, setState] = useState<QueryBuilderState>({
    action: 'select',
    table: 'users',
    columns: 'id, email',
    values: '',
    where: "active = true",
    orderBy: 'created_at DESC',
    limit: '20'
  })
  const output = buildSqlQuery(state)
  const patch = (next: Partial<QueryBuilderState>) => setState((current) => ({ ...current, ...next }))

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Query options', 'Sorgu seçenekleri')} icon={Wrench}>
        <div className="space-y-2">
          <ChoiceChips
            ariaLabel="action"
            value={state.action}
            onChange={(action) => patch({ action })}
            options={[
              { value: 'select', label: 'SELECT' },
              { value: 'insert', label: 'INSERT' },
              { value: 'update', label: 'UPDATE' },
              { value: 'delete', label: 'DELETE' }
            ]}
          />
          <FieldRow label={bi(language, 'Table', 'Tablo')} value={state.table} onChange={(value) => patch({ table: value })} mono />
          <FieldRow label={bi(language, 'Columns', 'Sütunlar')} value={state.columns} onChange={(value) => patch({ columns: value })} mono />
          {state.action !== 'select' && state.action !== 'delete' && (
            <FieldRow
              label={state.action === 'insert' ? bi(language, 'Values', 'Değerler') : 'SET'}
              value={state.values}
              onChange={(value) => patch({ values: value })}
              mono
            />
          )}
          <FieldRow label={bi(language, 'Where (optional)', 'Koşul (isteğe bağlı)')} value={state.where} onChange={(value) => patch({ where: value })} mono />
          {state.action === 'select' && (
            <>
              <FieldRow label={bi(language, 'Order by (optional)', 'Sıralama (isteğe bağlı)')} value={state.orderBy} onChange={(value) => patch({ orderBy: value })} mono />
              <FieldRow label={bi(language, 'Limit (optional)', 'Sınır (isteğe bağlı)')} value={state.limit} onChange={(value) => patch({ limit: value })} mono />
            </>
          )}
        </div>
      </Pane>
      <ResultPane title={bi(language, 'SQL', 'SQL')} icon={Wrench} value={output} onDownload={() => downloadText('query.sql', output)} />
    </div>
  )
}

export function SqlValidatorTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('SELECT id, email\nFROM users\nWHERE active = true\nORDER BY created_at DESC;')
  const issues = validateSql(input)
  const formatted = useMemo(() => {
    try {
      return formatSql(input, { language: 'sql', keywordCase: 'upper' })
    } catch {
      return ''
    }
  }, [input])
  const errors = issues.filter((issue) => issue.severity === 'error').length
  const statements = splitSqlStatements(input)

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane title={bi(language, 'SQL input', 'SQL girdisi')} icon={ShieldCheck} value={input} onChange={setInput} rows={18} footer={<span>{statements.length} {bi(language, 'statements', 'ifade')}</span>} />
      <Pane title={bi(language, 'Checks', 'Denetimler')} icon={ShieldCheck}>
        <div className="grid grid-cols-2 gap-2">
          <Stat label={bi(language, 'Statements', 'İfade')} value={statements.length} accent />
          <Stat label={bi(language, 'Errors', 'Hata')} value={errors} hint={`${issues.length - errors} ${bi(language, 'warnings', 'uyarı')}`} />
        </div>
        <div className="mt-2 space-y-1.5">
          {issues.map((issue, index) => (
            <div key={index} className={issue.severity === 'error' ? 'rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger' : 'rounded-lg bg-warning/8 px-2.5 py-2 text-[10.5px] text-warning'}>
              {issue.message}
            </div>
          ))}
        </div>
        {formatted && (
          <>
            <div className="mt-3 flex items-center justify-between">
              <FieldLabel>{bi(language, 'Formatted', 'Biçimlendirilmiş')}</FieldLabel>
              <CopyButton value={formatted} showLabel={false} variant="ghost" size="sm" />
            </div>
            <pre className="mt-1 max-h-[220px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[10.5px] leading-relaxed text-ink/85">{formatted}</pre>
          </>
        )}
      </Pane>
    </div>
  )
}

const SAMPLE_TYPES: { value: SampleType; label: string }[] = [
  { value: 'id', label: 'ID' },
  { value: 'name', label: 'Name' },
  { value: 'email', label: 'Email' },
  { value: 'city', label: 'City' },
  { value: 'date', label: 'Date' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'price', label: 'Price' },
  { value: 'word', label: 'Word' }
]

export function SampleDataTool() {
  const { language } = useI18n()
  const [count, setCount] = useState(10)
  const [table, setTable] = useState('users')
  const [format, setFormat] = useState<'sql' | 'csv' | 'json'>('json')
  const [columns, setColumns] = useState<{ name: string; type: SampleType }[]>([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'name' },
    { name: 'email', type: 'email' },
    { name: 'city', type: 'city' }
  ])
  const rows = generateSampleRows(columns.map((column) => column.type), count)
  const names = columns.map((column) => column.name)
  const output =
    format === 'sql'
      ? sampleRowsToSql(rows, names, table)
      : format === 'csv'
        ? sampleRowsToCsv(rows, names)
        : JSON.stringify(rows.map((row) => Object.fromEntries(row.map((value, index) => [names[index], value]))), null, 2)

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Generator', 'Oluşturucu')} icon={Boxes}>
        <div className="grid grid-cols-2 gap-2">
          <NumberRow label={bi(language, 'Row count', 'Satır sayısı')} value={count} min={1} max={500} onChange={setCount} />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Format', 'Biçim')}
            <Select value={format} onChange={(event) => setFormat(event.target.value as 'sql' | 'csv' | 'json')} className="mt-1 h-8 w-full text-[11px]">
              <option value="json">JSON</option>
              <option value="sql">SQL</option>
              <option value="csv">CSV</option>
            </Select>
          </label>
        </div>
        <div className="mt-2">
          <FieldRow label={bi(language, 'Table name', 'Tablo adı')} value={table} onChange={setTable} mono />
        </div>
        <div className="mt-2 space-y-1.5">
          {columns.map((column, index) => (
            <div key={index} className="flex gap-1.5">
              <Input value={column.name} onChange={(event) => {
                const next = [...columns]
                next[index] = { ...column, name: event.target.value }
                setColumns(next)
              }} className="h-8 flex-1 font-mono text-[11px]" />
              <Select value={column.type} onChange={(event) => {
                const next = [...columns]
                next[index] = { ...column, type: event.target.value as SampleType }
                setColumns(next)
              }} className="h-8 w-[110px] text-[10.5px]">
                {SAMPLE_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </Select>
              <button type="button" onClick={() => setColumns(columns.filter((_, position) => position !== index))} className="flex h-8 w-7 items-center justify-center text-muted hover:text-danger" aria-label="remove">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          <Button variant="ghost" size="sm" fullWidth onClick={() => setColumns([...columns, { name: `column_${columns.length + 1}`, type: 'word' }])}>
            <Plus size={12} />
            {bi(language, 'Add column', 'Sütun ekle')}
          </Button>
        </div>
      </Pane>
      <ResultPane title={format.toUpperCase()} icon={Boxes} value={output} onDownload={() => downloadText('sample-data.' + (format === 'sql' ? 'sql' : format), output)} footer={<span>{count} {bi(language, 'rows', 'satır')}</span>} />
    </div>
  )
}

export function DbTypeConverterTool() {
  const { language } = useI18n()
  const [type, setType] = useState('VARCHAR(255)')
  const [from, setFrom] = useState<SqlDialect>('postgres')
  const [to, setTo] = useState<SqlDialect>('mysql')
  const result = convertDbType(type, from, to)

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Pane title={bi(language, 'Type', 'Tür')} icon={GitCompareArrows}>
        <FieldRow label={bi(language, 'Column type', 'Sütun türü')} value={type} onChange={setType} mono />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            From
            <Select value={from} onChange={(event) => setFrom(event.target.value as SqlDialect)} className="mt-1 h-8 w-full text-[11px]">
              {DIALECTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </label>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            To
            <Select value={to} onChange={(event) => setTo(event.target.value as SqlDialect)} className="mt-1 h-8 w-full text-[11px]">
              {DIALECTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </label>
        </div>
        <div className="mt-3 rounded-xl border border-accent/20 bg-accent/8 px-3 py-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{bi(language, 'Converted type', 'Dönüştürülen tür')}</p>
          <p className="mt-1 font-mono text-[15px] font-semibold text-accent-strong">{result}</p>
        </div>
        <CopyField label={bi(language, 'Copy value', 'Değeri kopyala')} value={result} />
      </Pane>
      <Pane title={bi(language, 'Type map', 'Tür haritası')} icon={Layers}>
        <div className="max-h-[420px] overflow-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left font-mono text-[10.5px]">
            <thead className="sticky top-0 bg-card">
              <tr>
                <th className="border-b border-line px-2 py-1.5 text-muted">logical</th>
                <th className="border-b border-line px-2 py-1.5 text-accent-strong">{from}</th>
                <th className="border-b border-line px-2 py-1.5 text-teal">{to}</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(DB_TYPE_MAP[from]).map((key) => (
                <tr key={key} className="odd:bg-surface/30">
                  <td className="border-b border-line/60 px-2 py-1 text-muted">{key}</td>
                  <td className="border-b border-line/60 px-2 py-1 text-ink/80">{DB_TYPE_MAP[from][key]}</td>
                  <td className="border-b border-line/60 px-2 py-1 text-teal">{DB_TYPE_MAP[to][key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-muted/70">
          {bi(language, 'Mapping is a starting point. Check defaults, indexes and constraints.', 'Eşleme bir başlangıçtır. Varsayılanları, dizinleri ve kısıtları kontrol et.')}
        </p>
      </Pane>
    </div>
  )
}
