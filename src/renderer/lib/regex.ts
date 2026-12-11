export const MAX_REGEX_TEXT = 100_000
export const MAX_REGEX_MATCHES = 1_000

export interface RegexMatch {
  index: number
  value: string
  groups: Array<string | null>
  namedGroups: Record<string, string | null>
}

export interface RegexExecutionResult {
  matches: RegexMatch[]
  truncated: boolean
}

function advanceStringIndex(value: string, index: number, unicode: boolean): number {
  if (!unicode) return index + 1
  if (index >= value.length) return index + 1
  const first = value.charCodeAt(index)
  if (first >= 0xd800 && first <= 0xdbff && index + 1 < value.length) {
    const second = value.charCodeAt(index + 1)
    if (second >= 0xdc00 && second <= 0xdfff) return index + 2
  }
  return index + 1
}

export function findRegexMatches(
  pattern: string,
  flags: string,
  text: string,
  maxMatches = MAX_REGEX_MATCHES
): RegexExecutionResult {
  if (!pattern) return { matches: [], truncated: false }

  const regex = new RegExp(pattern, flags)
  const matches: RegexMatch[] = []
  let truncated = false

  if (!regex.global) {
    const match = regex.exec(text)
    if (match) {
      matches.push(toMatch(match))
    }
    return { matches, truncated }
  }

  let guard = 0
  while (guard <= maxMatches + 1) {
    guard += 1
    const match = regex.exec(text)
    if (!match) break
    if (matches.length >= maxMatches) {
      truncated = true
      break
    }

    matches.push(toMatch(match))
    if (match[0].length === 0) {
      regex.lastIndex = advanceStringIndex(text, regex.lastIndex, regex.unicode)
    }
  }

  if (matches.length >= maxMatches) truncated = true
  return { matches, truncated }
}

function toMatch(match: RegExpExecArray): RegexMatch {
  return {
    index: match.index,
    value: match[0],
    groups: match.slice(1).map((group) => group ?? null),
    namedGroups: Object.fromEntries(
      Object.entries(match.groups ?? {}).map(([name, value]) => [name, value ?? null])
    )
  }
}

export interface HighlightSegment {
  text: string
  matchIndex: number | null
}

export function buildHighlightSegments(text: string, matches: RegexMatch[]): HighlightSegment[] {
  const segments: HighlightSegment[] = []
  let cursor = 0

  matches.forEach((match, index) => {
    if (match.value.length === 0) return
    const start = Math.max(match.index, cursor)
    const end = Math.min(match.index + match.value.length, text.length)
    if (end <= start) return
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), matchIndex: null })
    }
    segments.push({ text: text.slice(start, end), matchIndex: index })
    cursor = end
  })

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matchIndex: null })
  }

  return segments
}

export const REGEX_FLAGS = ['g', 'i', 'm', 's', 'u'] as const
export type RegexFlag = (typeof REGEX_FLAGS)[number]

export function sortFlags(flags: Iterable<RegexFlag>): string {
  const set = new Set(flags)
  return REGEX_FLAGS.filter((flag) => set.has(flag)).join('')
}
