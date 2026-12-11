export type UrlMode = 'component' | 'full'

export function encodeUrl(input: string, mode: UrlMode): string {
  return mode === 'component' ? encodeURIComponent(input) : encodeURI(input)
}

export function decodeUrl(input: string, mode: UrlMode): string {
  try {
    return mode === 'component' ? decodeURIComponent(input) : decodeURI(input)
  } catch {
    throw new Error('The input contains an invalid percent-encoded sequence.')
  }
}

export interface HtmlEncodeOptions {
  encodeNonAscii: boolean
  useNamedEntities: boolean
}

const BASIC_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

export function encodeHtmlEntities(input: string, options: HtmlEncodeOptions): string {
  return Array.from(input)
    .map((character) => {
      const basic = BASIC_ENTITIES[character]
      if (options.useNamedEntities && basic) return basic
      const code = character.codePointAt(0) ?? 0
      if (code === 38) return options.useNamedEntities ? '&amp;' : '&#38;'
      if (code === 60) return options.useNamedEntities ? '&lt;' : '&#60;'
      if (code === 62) return options.useNamedEntities ? '&gt;' : '&#62;'
      if (code === 34) return options.useNamedEntities ? '&quot;' : '&#34;'
      if (code === 39) return options.useNamedEntities ? '&#39;' : '&#39;'
      if (options.encodeNonAscii && code > 127) return `&#x${code.toString(16).toUpperCase()};`
      return character
    })
    .join('')
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  times: '×',
  divide: '÷',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  sect: '§',
  deg: '°',
  plusmn: '±',
  micro: 'µ',
  para: '¶',
  middot: '·',
  bull: '•',
  dagger: '†',
  Dagger: '‡',
  permil: '‰',
  prime: '′',
  Prime: '″',
  larr: '←',
  rarr: '→',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  sbquo: '‚',
  bdquo: '„',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  sup2: '²',
  sup3: '³',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  pi: 'π',
  sigma: 'σ',
  omega: 'ω',
  infin: '∞',
  ne: '≠',
  le: '≤',
  ge: '≥',
  asymp: '≈',
  radic: '√',
  sum: '∑',
  prod: '∏',
  loz: '◊',
  spades: '♠',
  clubs: '♣',
  hearts: '♥',
  diams: '♦'
}

export function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = Number.parseInt(body.slice(2), 16)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    return NAMED_ENTITIES[body] ?? match
  })
}

export const HTML_ENTITY_NAMES = Object.keys(NAMED_ENTITIES)
