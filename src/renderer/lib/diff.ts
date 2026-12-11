export const MAX_DIFF_CHARS = 500_000
export const MAX_DIFF_LINES = 4_000

export type DiffOpType = 'equal' | 'add' | 'remove'

export interface DiffOp {
  type: DiffOpType
  value: string
  oldLine: number | null
  newLine: number | null
}

export type DiffRowKind = 'equal' | 'added' | 'removed' | 'changed'

export interface DiffSide {
  number: number
  value: string
}

export interface DiffRow {
  kind: DiffRowKind
  left: DiffSide | null
  right: DiffSide | null
}

export interface DiffStats {
  added: number
  removed: number
}

export interface DiffResult {
  ops: DiffOp[]
  rows: DiffRow[]
  stats: DiffStats
  identical: boolean
  patch: string
}

export class DiffLimitError extends Error {
  constructor(message = 'The text is too large to compare safely.') {
    super(message)
    this.name = 'DiffLimitError'
  }
}

export function validateDiffInput(original: string, modified: string): boolean {
  return (
    original.length <= MAX_DIFF_CHARS &&
    modified.length <= MAX_DIFF_CHARS &&
    countLines(original) <= MAX_DIFF_LINES &&
    countLines(modified) <= MAX_DIFF_LINES
  )
}

function countLines(value: string): number {
  if (!value) return 0
  let lines = 1
  for (const character of value) {
    if (character === '\n') lines += 1
  }
  return lines
}

function toLines(value: string): string[] {
  if (!value) return []
  return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
}

export function createDiff(original: string, modified: string): DiffResult {
  if (!validateDiffInput(original, modified)) {
    throw new DiffLimitError()
  }

  const oldLines = toLines(original)
  const newLines = toLines(modified)
  const oldCount = oldLines.length
  const newCount = newLines.length
  const width = newCount + 1
  const matrix = new Uint32Array((oldCount + 1) * width)

  for (let oldIndex = oldCount - 1; oldIndex >= 0; oldIndex -= 1) {
    for (let newIndex = newCount - 1; newIndex >= 0; newIndex -= 1) {
      const cell = oldIndex * width + newIndex
      if (oldLines[oldIndex] === newLines[newIndex]) {
        matrix[cell] = (matrix[(oldIndex + 1) * width + newIndex + 1] ?? 0) + 1
      } else {
        matrix[cell] = Math.max(
          matrix[(oldIndex + 1) * width + newIndex] ?? 0,
          matrix[oldIndex * width + newIndex + 1] ?? 0
        )
      }
    }
  }

  const ops: DiffOp[] = []
  let oldIndex = 0
  let newIndex = 0
  let oldLine = 1
  let newLine = 1

  while (oldIndex < oldCount && newIndex < newCount) {
    if (oldLines[oldIndex] === newLines[newIndex]) {
      ops.push({
        type: 'equal',
        value: oldLines[oldIndex] ?? '',
        oldLine,
        newLine
      })
      oldIndex += 1
      newIndex += 1
      oldLine += 1
      newLine += 1
    } else if (
      (matrix[(oldIndex + 1) * width + newIndex] ?? 0) >=
      (matrix[oldIndex * width + newIndex + 1] ?? 0)
    ) {
      ops.push({ type: 'remove', value: oldLines[oldIndex] ?? '', oldLine, newLine: null })
      oldIndex += 1
      oldLine += 1
    } else {
      ops.push({ type: 'add', value: newLines[newIndex] ?? '', oldLine: null, newLine })
      newIndex += 1
      newLine += 1
    }
  }

  while (oldIndex < oldCount) {
    ops.push({ type: 'remove', value: oldLines[oldIndex] ?? '', oldLine, newLine: null })
    oldIndex += 1
    oldLine += 1
  }

  while (newIndex < newCount) {
    ops.push({ type: 'add', value: newLines[newIndex] ?? '', oldLine: null, newLine })
    newIndex += 1
    newLine += 1
  }

  const added = ops.filter((op) => op.type === 'add').length
  const removed = ops.filter((op) => op.type === 'remove').length
  const rows = buildSideBySideRows(ops)
  const patch = buildPatch(ops)

  return {
    ops,
    rows,
    stats: { added, removed },
    identical: added === 0 && removed === 0,
    patch
  }
}

export function buildSideBySideRows(ops: DiffOp[]): DiffRow[] {
  const rows: DiffRow[] = []
  let index = 0

  while (index < ops.length) {
    const op = ops[index]
    if (!op) break

    if (op.type === 'equal') {
      if (op.oldLine !== null && op.newLine !== null) {
        rows.push({
          kind: 'equal',
          left: { number: op.oldLine, value: op.value },
          right: { number: op.newLine, value: op.value }
        })
      }
      index += 1
      continue
    }

    const removals: DiffOp[] = []
    const additions: DiffOp[] = []
    while (index < ops.length) {
      const next = ops[index]
      if (!next || next.type === 'equal') break
      if (next.type === 'remove') removals.push(next)
      else additions.push(next)
      index += 1
    }

    const length = Math.max(removals.length, additions.length)
    for (let offset = 0; offset < length; offset += 1) {
      const removed = removals[offset]
      const added = additions[offset]
      const kind: DiffRowKind =
        removed && added ? 'changed' : removed ? 'removed' : 'added'
      rows.push({
        kind,
        left:
          removed && removed.oldLine !== null
            ? { number: removed.oldLine, value: removed.value }
            : null,
        right:
          added && added.newLine !== null ? { number: added.newLine, value: added.value } : null
      })
    }
  }

  return rows
}

export function buildPatch(ops: DiffOp[]): string {
  if (ops.length === 0) return ''
  const body = ops
    .map((op) => {
      const prefix = op.type === 'add' ? '+' : op.type === 'remove' ? '-' : ' '
      return `${prefix}${op.value}`
    })
    .join('\n')
  return `--- original\n+++ modified\n${body}`
}

export function unifiedLines(ops: DiffOp[]): Array<{
  op: DiffOpType
  content: string
  oldLine: number | null
  newLine: number | null
}> {
  return ops.map((op) => ({
    op: op.type,
    content: op.value,
    oldLine: op.oldLine,
    newLine: op.newLine
  }))
}
