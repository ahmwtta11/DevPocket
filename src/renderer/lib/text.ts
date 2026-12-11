export interface TextStats {
  characters: number
  charactersNoSpaces: number
  bytes: number
  words: number
  uniqueWords: number
  lines: number
  nonEmptyLines: number
  sentences: number
  paragraphs: number
  readingMinutes: number
}

export function textStats(input: string): TextStats {
  const characters = Array.from(input).length
  const charactersNoSpaces = Array.from(input.replace(/\s/gu, '')).length
  const bytes = new TextEncoder().encode(input).length
  const words = input.trim() ? input.trim().split(/\s+/u).length : 0
  const uniqueWords = new Set(
    input
      .toLocaleLowerCase()
      .split(/[^\p{L}\p{N}']+/u)
      .filter(Boolean)
  ).size
  const lines = input ? input.split(/\r\n|\r|\n/u).length : 0
  const nonEmptyLines = input
    ? input.split(/\r\n|\r|\n/u).filter((line) => line.trim().length > 0).length
    : 0
  const sentenceMatches = input.match(/[^.!?…]+[.!?…]+/gu)
  const sentences = sentenceMatches ? sentenceMatches.length : words > 0 ? 1 : 0
  const paragraphs = input
    ? input.split(/\n\s*\n/u).filter((block) => block.trim().length > 0).length
    : 0
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.round(words / 200))

  return {
    characters,
    charactersNoSpaces,
    bytes,
    words,
    uniqueWords,
    lines,
    nonEmptyLines,
    sentences,
    paragraphs,
    readingMinutes
  }
}

export function lineStats(input: string) {
  const lines = input ? input.split(/\r\n|\r|\n/u) : []
  const nonEmpty = lines.filter((line) => line.trim().length > 0)
  const longest = lines.reduce(
    (best, line) => (Array.from(line).length > Array.from(best).length ? line : best),
    ''
  )
  return {
    total: lines.length,
    nonEmpty: nonEmpty.length,
    empty: lines.length - nonEmpty.length,
    unique: new Set(lines).size,
    longest,
    longestLength: Array.from(longest).length,
    averageLength:
      nonEmpty.length === 0
        ? 0
        : Math.round(nonEmpty.reduce((sum, line) => sum + Array.from(line).length, 0) / nonEmpty.length)
  }
}

export type CaseMode =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant'
  | 'alternating'
  | 'inverse'

const ASCII_FOLD: Record<string, string> = {
  ç: 'c',
  Ç: 'C',
  ğ: 'g',
  Ğ: 'G',
  ı: 'i',
  İ: 'I',
  ö: 'o',
  Ö: 'O',
  ş: 's',
  Ş: 'S',
  ü: 'u',
  Ü: 'U',
  â: 'a',
  Â: 'A',
  î: 'i',
  Î: 'I',
  û: 'u',
  Û: 'U',
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  ø: 'o',
  Ø: 'O',
  å: 'a',
  Å: 'A',
  ñ: 'n',
  Ñ: 'N',
  ć: 'c',
  Ć: 'C',
  č: 'c',
  Č: 'C',
  ž: 'z',
  Ž: 'Z',
  ł: 'l',
  Ł: 'L',
  ș: 's',
  Ș: 'S',
  ț: 't',
  Ț: 'T'
}

export function asciiFold(input: string): string {
  const mapped = Array.from(input)
    .map((character) => ASCII_FOLD[character] ?? character)
    .join('')
  return mapped.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function splitWords(input: string): string[] {
  return asciiFold(input)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

function capitalize(word: string, locale: string): string {
  if (!word) return word
  const [first, ...rest] = Array.from(word)
  return (first ?? '').toLocaleUpperCase(locale) + rest.join('').toLocaleLowerCase(locale)
}

export function convertTextCase(input: string, mode: CaseMode, locale = 'en-US'): string {
  switch (mode) {
    case 'upper':
      return input.toLocaleUpperCase(locale)
    case 'lower':
      return input.toLocaleLowerCase(locale)
    case 'title':
      return input.replace(/\S+/gu, (word) => capitalize(word, locale))
    case 'sentence':
      return input
        .toLocaleLowerCase(locale)
        .replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (_match, prefix: string, letter: string) =>
          `${prefix}${letter.toLocaleUpperCase(locale)}`
        )
    case 'camel': {
      const words = splitWords(input).map((word) => word.toLocaleLowerCase())
      return words
        .map((word, index) =>
          index === 0 ? word : word.charAt(0).toLocaleUpperCase() + word.slice(1)
        )
        .join('')
    }
    case 'pascal':
      return splitWords(input)
        .map((word) => {
          const lower = word.toLocaleLowerCase()
          return lower.charAt(0).toLocaleUpperCase() + lower.slice(1)
        })
        .join('')
    case 'snake':
      return splitWords(input)
        .map((word) => word.toLocaleLowerCase())
        .join('_')
    case 'kebab':
      return splitWords(input)
        .map((word) => word.toLocaleLowerCase())
        .join('-')
    case 'constant':
      return splitWords(input)
        .map((word) => word.toLocaleUpperCase())
        .join('_')
    case 'alternating':
      return Array.from(input)
        .map((character, index) =>
          index % 2 === 0 ? character.toLocaleLowerCase(locale) : character.toLocaleUpperCase(locale)
        )
        .join('')
    case 'inverse':
      return Array.from(input)
        .map((character) => {
          const upper = character.toLocaleUpperCase(locale)
          const lower = character.toLocaleLowerCase(locale)
          return character === upper && character !== lower ? lower : upper
        })
        .join('')
  }
}

export interface LineCleanupOptions {
  ignoreCase: boolean
  trim: boolean
  removeEmpty: boolean
  keepLast: boolean
}

export function removeDuplicateLines(input: string, options: LineCleanupOptions): string {
  const lines = input.split(/\r\n|\r|\n/u)

  if (options.keepLast) {
    const seen = new Set<string>()
    const result: string[] = []
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      const line = lines[index]!
      if (options.removeEmpty && line.trim().length === 0) continue
      const value = options.trim ? line.trim() : line
      const key = options.ignoreCase ? value.toLocaleLowerCase() : value
      if (seen.has(key)) continue
      seen.add(key)
      result.push(value)
    }
    return result.reverse().join('\n')
  }

  const result: string[] = []
  const seen = new Set<string>()

  for (const line of lines) {
    if (options.removeEmpty && line.trim().length === 0) continue
    const value = options.trim ? line.trim() : line
    const key = options.ignoreCase ? value.toLocaleLowerCase() : value
    if (seen.has(key)) continue
    seen.add(key)
    result.push(value)
  }

  return result.join('\n')
}

export type SortMode = 'text' | 'number' | 'length'

export interface SortLinesOptions {
  mode: SortMode
  direction: 'asc' | 'desc'
  ignoreCase: boolean
  removeEmpty: boolean
  trim: boolean
}

export function sortLines(input: string, options: SortLinesOptions): string {
  const lines = input.split(/\r\n|\r|\n/u)
  const filtered = options.removeEmpty ? lines.filter((line) => line.trim().length > 0) : lines
  const values = options.trim ? filtered.map((line) => line.trim()) : filtered
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: options.ignoreCase ? 'base' : 'variant' })
  const direction = options.direction === 'asc' ? 1 : -1

  const decorated = values.map((line, index) => ({ line, index }))
  decorated.sort((left, right) => {
    let comparison = 0
    if (options.mode === 'number') {
      const a = Number.parseFloat(left.line)
      const b = Number.parseFloat(right.line)
      const aValid = Number.isFinite(a)
      const bValid = Number.isFinite(b)
      if (aValid && bValid) comparison = a - b
      else if (aValid) comparison = -1
      else if (bValid) comparison = 1
      else comparison = collator.compare(left.line, right.line)
    } else if (options.mode === 'length') {
      comparison = Array.from(left.line).length - Array.from(right.line).length
    } else {
      comparison = collator.compare(left.line, right.line)
    }
    return comparison === 0 ? left.index - right.index : comparison * direction
  })

  return decorated.map((item) => item.line).join('\n')
}

export type ReverseMode = 'characters' | 'words' | 'lines'

export function reverseText(input: string, mode: ReverseMode): string {
  if (mode === 'characters') return Array.from(input).reverse().join('')
  if (mode === 'words') {
    return input
      .split(/(\s+)/u)
      .reverse()
      .join('')
  }
  return input.split(/\r\n|\r|\n/u).reverse().join('\n')
}

export interface SlugOptions {
  separator: '-' | '_'
  lowercase: boolean
  maxLength: number
}

export function slugify(input: string, options: SlugOptions): string {
  const separator = options.separator
  let value = asciiFold(input).replace(/['’‘]/g, '')
  if (options.lowercase) value = value.toLowerCase()
  value = value
    .replace(/[^a-zA-Z0-9]+/g, separator)
    .replace(new RegExp(`\\${separator}{2,}`, 'g'), separator)
    .replace(new RegExp(`^\\${separator}+|\\${separator}+$`, 'g'), '')

  if (options.maxLength > 0 && value.length > options.maxLength) {
    value = value.slice(0, options.maxLength)
    const lastSeparator = value.lastIndexOf(separator)
    if (lastSeparator > 0) value = value.slice(0, lastSeparator)
    value = value.replace(new RegExp(`\\${separator}+$`), '')
  }
  return value
}

const LOREM_WORDS = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore ' +
  'et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ' +
  'ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla ' +
  'pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim ' +
  'id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio vestibulum eleifend'
).split(' ')

export interface LoremOptions {
  unit: 'paragraphs' | 'sentences' | 'words'
  count: number
  startWithLorem: boolean
}

function randomInt(max: number): number {
  return Math.floor(Math.random() * max)
}

function loremWords(count: number): string[] {
  return Array.from({ length: count }, () => LOREM_WORDS[randomInt(LOREM_WORDS.length)]!)
}

function loremSentence(): string {
  const words = loremWords(8 + randomInt(9))
  return `${capitalize(words[0] ?? 'lorem', 'en-US')} ${words.slice(1).join(' ')}.`
}

function loremParagraph(): string {
  return Array.from({ length: 4 + randomInt(3) }, loremSentence).join(' ')
}

export function generateLorem(options: LoremOptions): string {
  const count = Math.max(1, Math.min(200, Math.round(options.count)))
  let output: string

  if (options.unit === 'words') {
    output = loremWords(count).join(' ')
  } else if (options.unit === 'sentences') {
    output = Array.from({ length: count }, loremSentence).join(' ')
  } else {
    output = Array.from({ length: count }, loremParagraph).join('\n\n')
  }

  if (options.startWithLorem && output) {
    const prefix = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'
    output = output.startsWith('Lorem ipsum') ? output : `${prefix} ${output}`
  }
  return output
}

export type EscapeMode = 'json' | 'javascript' | 'sql'

export function escapeText(input: string, mode: EscapeMode): string {
  if (mode === 'json') return JSON.stringify(input).slice(1, -1)
  if (mode === 'sql') return input.replace(/'/g, "''")
  const map: Record<string, string> = {
    '\\': '\\\\',
    "'": "\\'",
    '"': '\\"',
    '\n': '\\n',
    '\r': '\\r',
    '\t': '\\t',
    '\b': '\\b',
    '\f': '\\f',
    '\v': '\\v',
    '\0': '\\0',
    '\u2028': '\\u2028',
    '\u2029': '\\u2029'
  }
  return Array.from(input)
    .map((character) => {
      const mapped = map[character]
      if (mapped !== undefined) return mapped
      const code = character.codePointAt(0) ?? 0
      return code < 32 ? `\\x${code.toString(16).padStart(2, '0')}` : character
    })
    .join('')
}

export function unescapeText(input: string, mode: EscapeMode): string {
  if (mode === 'json') {
    let parsed: unknown
    try {
      parsed = JSON.parse(`"${input}"`)
    } catch {
      throw new Error('The input contains an invalid JSON escape sequence.')
    }
    if (typeof parsed !== 'string') throw new Error('The input is not a JSON string.')
    return parsed
  }

  if (mode === 'sql') return input.replace(/''/g, "'")

  return input.replace(
    /\\(u\{([0-9a-fA-F]{1,6})\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/g,
    (match, _token: string, codePoint?: string, unicode?: string, hex?: string, character?: string) => {
      if (codePoint) {
        const value = Number.parseInt(codePoint, 16)
        return Number.isFinite(value) && value <= 0x10ffff ? String.fromCodePoint(value) : match
      }
      if (unicode) return String.fromCodePoint(Number.parseInt(unicode, 16))
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16))
      const escapes: Record<string, string> = {
        n: '\n',
        r: '\r',
        t: '\t',
        b: '\b',
        f: '\f',
        v: '\v',
        '0': '\0',
        '\\': '\\',
        "'": "'",
        '"': '"'
      }
      return escapes[character ?? ''] ?? (character ?? match)
    }
  )
}
