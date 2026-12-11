export type TableAlignment = 'none' | 'left' | 'center' | 'right'

export interface MarkdownTableInput {
  headers: string[]
  rows: string[][]
  alignments: TableAlignment[]
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>').trim()
}

function alignmentMarker(alignment: TableAlignment): string {
  if (alignment === 'left') return ':---'
  if (alignment === 'center') return ':---:'
  if (alignment === 'right') return '---:'
  return '---'
}

export function buildMarkdownTable(input: MarkdownTableInput): string {
  const headers = input.headers.map(escapeCell)
  if (headers.length === 0) throw new Error('A table needs at least one column.')

  const widths = headers.map((header, column) =>
    Math.max(
      header.length,
      ...input.rows.map((row) => escapeCell(row[column] ?? '').length),
      3
    )
  )

  const formatRow = (cells: string[]) =>
    `| ${widths.map((width, index) => (cells[index] ?? '').padEnd(width)).join(' | ')} |`
  const separator = `| ${widths
    .map((width, index) => alignmentMarker(input.alignments[index] ?? 'none').padEnd(width))
    .join(' | ')} |`

  const lines = [formatRow(headers), separator, ...input.rows.map((row) => formatRow(row.map(escapeCell)))]
  return lines.join('\n')
}
