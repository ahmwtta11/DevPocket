export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

export const MAX_JSON_LENGTH = 2_000_000
export const MAX_HIGHLIGHT_LENGTH = 250_000

export interface JsonError {
  message: string
  line: number
  column: number
  position: number | null
}

export type JsonParseResult =
  | { ok: true; value: JsonValue }
  | { ok: false; error: JsonError }

export type JsonTransformResult =
  | { ok: true; value: JsonValue; text: string }
  | { ok: false; error: JsonError }

function positionToLineColumn(input: string, position: number): { line: number; column: number } {
  const safePosition = Math.max(0, Math.min(position, input.length))
  let line = 1
  let column = 1
  for (let index = 0; index < safePosition; index += 1) {
    if (input[index] === '\n') {
      line += 1
      column = 1
    } else {
      column += 1
    }
  }
  return { line, column }
}

export function describeJsonError(input: string, thrown: unknown): JsonError {
  const message = thrown instanceof Error ? thrown.message : 'Invalid JSON'
  const lineColumnMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i)
  const positionMatch = message.match(/position\s+(\d+)/i)
  const position = positionMatch ? Number(positionMatch[1]) : null
  const fromPosition = position !== null ? positionToLineColumn(input, position) : null

  return {
    message,
    line: lineColumnMatch ? Number(lineColumnMatch[1]) : (fromPosition?.line ?? 1),
    column: lineColumnMatch ? Number(lineColumnMatch[2]) : (fromPosition?.column ?? 1),
    position
  }
}

export function parseJson(input: string): JsonParseResult {
  if (!input.trim()) {
    return {
      ok: false,
      error: { message: 'Empty input', line: 1, column: 1, position: 0 }
    }
  }

  try {
    return { ok: true, value: JSON.parse(input) as JsonValue }
  } catch (error) {
    return { ok: false, error: describeJsonError(input, error) }
  }
}

export function formatJson(input: string, indentation: number | string): JsonTransformResult {
  const parsed = parseJson(input)
  if (!parsed.ok) return parsed

  try {
    return {
      ok: true,
      value: parsed.value,
      text: JSON.stringify(parsed.value, null, indentation)
    }
  } catch (error) {
    return { ok: false, error: describeJsonError(input, error) }
  }
}

export function minifyJson(input: string): JsonTransformResult {
  const parsed = parseJson(input)
  if (!parsed.ok) return parsed

  try {
    return { ok: true, value: parsed.value, text: JSON.stringify(parsed.value) }
  } catch (error) {
    return { ok: false, error: describeJsonError(input, error) }
  }
}

export function countJsonNodes(value: JsonValue): number {
  let count = 0
  const stack: JsonValue[] = [value]

  while (stack.length > 0) {
    const current = stack.pop()
    count += 1
    if (Array.isArray(current)) {
      for (const item of current) stack.push(item)
    } else if (current !== null && typeof current === 'object') {
      for (const item of Object.values(current)) stack.push(item)
    }
  }

  return count
}

export function jsonRootType(value: JsonValue): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

export type JsonTokenType =
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'punctuation'
  | 'whitespace'
  | 'other'

export interface JsonToken {
  type: JsonTokenType
  text: string
}

export function tokenizeJson(input: string): JsonToken[] {
  if (input.length > MAX_HIGHLIGHT_LENGTH) {
    return [{ type: 'other', text: input }]
  }

  const pattern =
    /("(?:\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})|[^"\\])*"(?=\s*:))|("(?:\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})|[^"\\])*")|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],:])|(\s+)|([\s\S])/g
  const tokens: JsonToken[] = []
  let match: RegExpExecArray | null

  while ((match = pattern.exec(input)) !== null) {
    let type: JsonTokenType = 'other'
    if (match[1] !== undefined) type = 'key'
    else if (match[2] !== undefined) type = 'string'
    else if (match[3] !== undefined) type = 'number'
    else if (match[4] !== undefined) type = match[4] === 'null' ? 'null' : 'boolean'
    else if (match[5] !== undefined) type = 'punctuation'
    else if (match[6] !== undefined) type = 'whitespace'

    const previous = tokens[tokens.length - 1]
    if (previous && previous.type === type) previous.text += match[0]
    else tokens.push({ type, text: match[0] })
  }

  return tokens
}

export function formatJsonErrorLocation(error: JsonError): { line: number; column: number } {
  return { line: error.line, column: error.column }
}

export const SAMPLE_JSON = JSON.stringify(
  {
    project: 'DevPocket',
    version: '1.0.0',
    private: true,
    platforms: ['Windows 10', 'Windows 11'],
    features: {
      offline: true,
      telemetry: false,
      tools: 9
    },
    contributors: ['you']
  },
  null,
  2
)
