export type CsvDelimiter = ',' | ';' | '\t' | '|'

export interface CsvParseOptions {
  delimiter: CsvDelimiter
  hasHeader: boolean
}

export type CsvValue = string | number | boolean | null
export type CsvRow = Record<string, CsvValue>

export function delimiterLabel(delimiter: CsvDelimiter): string {
  if (delimiter === '\t') return 'Tab'
  if (delimiter === ',') return 'Comma (,)'
  if (delimiter === ';') return 'Semicolon (;)'
  return 'Pipe (|)'
}

export function parseCsv(input: string, delimiter: CsvDelimiter = ','): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let index = 0

  const pushField = () => {
    row.push(field)
    field = ''
  }

  const pushRow = () => {
    pushField()
    rows.push(row)
    row = []
  }

  while (index < input.length) {
    const character = input[index]!

    if (quoted) {
      if (character === '"') {
        if (input[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        quoted = false
        index += 1
        continue
      }
      field += character
      index += 1
      continue
    }

    if (character === '"' && field.length === 0) {
      quoted = true
      index += 1
      continue
    }

    if (character === delimiter) {
      pushField()
      index += 1
      continue
    }

    if (character === '\r' || character === '\n') {
      if (character === '\r' && input[index + 1] === '\n') index += 1
      pushRow()
      index += 1
      continue
    }

    field += character
    index += 1
  }

  if (quoted) throw new Error('Unterminated quoted field.')

  if (field.length > 0 || row.length > 0) pushRow()

  while (rows.length > 0 && rows[rows.length - 1]!.length === 1 && rows[rows.length - 1]![0] === '') {
    rows.pop()
  }

  return rows
}

function normalizeHeaders(rows: string[][]): string[] {
  if (rows.length === 0) return []
  const headers = rows[0]!.map((header, index) => {
    const trimmed = header.trim()
    return trimmed || `column_${index + 1}`
  })
  const seen = new Map<string, number>()
  return headers.map((header) => {
    const count = seen.get(header) ?? 0
    seen.set(header, count + 1)
    return count === 0 ? header : `${header}_${count + 1}`
  })
}

export function csvToJson(input: string, options: CsvParseOptions): string {
  const rows = parseCsv(input, options.delimiter)
  if (rows.length === 0) throw new Error('The CSV input is empty.')
  if (options.hasHeader) {
    const headers = normalizeHeaders(rows)
    const data = rows.slice(1).map((row) => {
      const record: CsvRow = {}
      headers.forEach((header, index) => {
        record[header] = row[index] ?? ''
      })
      return record
    })
    return JSON.stringify(data, null, 2)
  }
  return JSON.stringify(rows, null, 2)
}

function escapeCsvValue(value: CsvValue, delimiter: CsvDelimiter): string {
  const text =
    value === null || value === undefined
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)
  const needsQuotes =
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r') ||
    text.includes(delimiter) ||
    /^\s|\s$/.test(text)
  return needsQuotes ? `"${text.replace(/"/g, '""')}"` : text
}

export function jsonToCsv(
  input: string,
  options: { delimiter: CsvDelimiter; includeHeader: boolean }
): string {
  let data: unknown
  try {
    data = JSON.parse(input)
  } catch {
    throw new Error('The input is not valid JSON.')
  }
  if (!Array.isArray(data)) throw new Error('JSON must be an array of objects.')

  const records = data.map((item, index) => {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      return { value: item as CsvValue, _note: `Row ${index + 1} was not an object.` }
    }
    return item as Record<string, CsvValue>
  })

  const headers: string[] = []
  const seen = new Set<string>()
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!seen.has(key)) {
        seen.add(key)
        headers.push(key)
      }
    }
  }
  if (headers.length === 0) return ''

  const lines: string[] = []
  if (options.includeHeader) {
    lines.push(headers.map((header) => escapeCsvValue(header, options.delimiter)).join(options.delimiter))
  }
  for (const record of records) {
    lines.push(
      headers.map((header) => escapeCsvValue(record[header] ?? '', options.delimiter)).join(options.delimiter)
    )
  }
  return lines.join('\n')
}
