export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

export type ColorFormat = 'hex' | 'rgb' | 'rgba' | 'hsl' | 'hsla'

export type ColorParseResult = { ok: true; rgba: Rgba } | { ok: false }

const FORMAT_NAMES: Record<ColorFormat, string> = {
  hex: 'HEX',
  rgb: 'RGB',
  rgba: 'RGBA',
  hsl: 'HSL',
  hsla: 'HSLA'
}

export function colorFormatName(format: ColorFormat): string {
  return FORMAT_NAMES[format]
}

function clampChannel(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)))
}

function clampAlpha(value: number): number {
  return Math.min(1, Math.max(0, Math.round(value * 1000) / 1000))
}

function parseHex(value: string): Rgba | null {
  const match = value.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (!match) return null
  let hex = match[1]
  if (!hex) return null
  if (hex.length === 3 || hex.length === 4) {
    hex = hex
      .split('')
      .map((character) => character + character)
      .join('')
  }

  const r = Number.parseInt(hex.slice(0, 2), 16)
  const g = Number.parseInt(hex.slice(2, 4), 16)
  const b = Number.parseInt(hex.slice(4, 6), 16)
  const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1
  if ([r, g, b, a].some((component) => !Number.isFinite(component))) return null
  return { r, g, b, a: clampAlpha(a) }
}

function parseAlpha(value: string | undefined): number | null {
  if (value === undefined) return 1
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.endsWith('%')) {
    const alpha = Number.parseFloat(trimmed.slice(0, -1))
    if (!Number.isFinite(alpha) || alpha < 0 || alpha > 100) return null
    return alpha / 100
  }
  const alpha = Number.parseFloat(trimmed)
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) return null
  return alpha
}

function splitAlpha(body: string): { body: string; alpha: string | undefined } {
  if (body.includes('/')) {
    const [main = '', alpha = ''] = body.split('/')
    return { body: main, alpha: alpha.trim() }
  }
  const commaParts = body.split(',').map((part) => part.trim())
  if (commaParts.length === 4) {
    return { body: commaParts.slice(0, 3).join(' '), alpha: commaParts[3] }
  }
  return { body, alpha: undefined }
}

function parseRgbColor(value: string): Rgba | null {
  const functionMatch = value.match(/^rgba?\((.*)\)$/i)
  if (!functionMatch) return null
  const { body, alpha } = splitAlpha(functionMatch[1] ?? '')
  const parts = body
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
  if (parts.length !== 3) return null

  const channels = parts.map((part) => {
    const percent = part.endsWith('%')
    const number = Number.parseFloat(percent ? part.slice(0, -1) : part)
    if (!Number.isFinite(number)) return Number.NaN
    if (percent) {
      if (number < 0 || number > 100) return Number.NaN
      return (number / 100) * 255
    }
    if (number < 0 || number > 255) return Number.NaN
    return number
  })

  const parsedAlpha = parseAlpha(alpha)
  if (channels.some((channel) => !Number.isFinite(channel)) || parsedAlpha === null) return null

  return {
    r: clampChannel(channels[0]!),
    g: clampChannel(channels[1]!),
    b: clampChannel(channels[2]!),
    a: clampAlpha(parsedAlpha)
  }
}

function hueToRgb(p: number, q: number, t: number): number {
  let normalized = t
  if (normalized < 0) normalized += 1
  if (normalized > 1) normalized -= 1
  if (normalized < 1 / 6) return p + (q - p) * 6 * normalized
  if (normalized < 1 / 2) return q
  if (normalized < 2 / 3) return p + (q - p) * (2 / 3 - normalized) * 6
  return p
}

function hslToRgba(h: number, s: number, l: number, a: number): Rgba {
  const hue = ((h % 360) + 360) % 360 / 360
  const saturation = Math.min(1, Math.max(0, s / 100))
  const lightness = Math.min(1, Math.max(0, l / 100))

  if (saturation === 0) {
    const channel = clampChannel(lightness * 255)
    return { r: channel, g: channel, b: channel, a: clampAlpha(a) }
  }

  const q =
    lightness < 0.5
      ? lightness * (1 + saturation)
      : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q

  return {
    r: clampChannel(hueToRgb(p, q, hue + 1 / 3) * 255),
    g: clampChannel(hueToRgb(p, q, hue) * 255),
    b: clampChannel(hueToRgb(p, q, hue - 1 / 3) * 255),
    a: clampAlpha(a)
  }
}

function parseHslColor(value: string): Rgba | null {
  const functionMatch = value.match(/^hsla?\((.*)\)$/i)
  if (!functionMatch) return null
  const { body, alpha } = splitAlpha(functionMatch[1] ?? '')
  const parts = body
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
  if (parts.length !== 3) return null

  const hueText = (parts[0] ?? '').replace(/deg$/i, '')
  const hue = Number.parseFloat(hueText)
  const saturation = Number.parseFloat((parts[1] ?? '').replace('%', ''))
  const lightness = Number.parseFloat((parts[2] ?? '').replace('%', ''))
  const parsedAlpha = parseAlpha(alpha)

  if (
    !Number.isFinite(hue) ||
    !Number.isFinite(saturation) ||
    !Number.isFinite(lightness) ||
    saturation < 0 ||
    saturation > 100 ||
    lightness < 0 ||
    lightness > 100 ||
    parsedAlpha === null
  ) {
    return null
  }

  return hslToRgba(hue, saturation, lightness, parsedAlpha)
}

export function parseColor(input: string): ColorParseResult {
  const value = input.trim()
  if (!value) return { ok: false }

  const rgba = value.startsWith('#')
    ? parseHex(value)
    : /^rgba?\(/i.test(value)
      ? parseRgbColor(value)
      : /^hsla?\(/i.test(value)
        ? parseHslColor(value)
        : null

  return rgba ? { ok: true, rgba } : { ok: false }
}

export function rgbToHsl(rgba: Rgba): { h: number; s: number; l: number } {
  const r = rgba.r / 255
  const g = rgba.g / 255
  const b = rgba.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === r) h = 60 * (((g - b) / delta) % 6)
    else if (max === g) h = 60 * ((b - r) / delta + 2)
    else h = 60 * ((r - g) / delta + 4)
  }

  if (h < 0) h += 360
  return {
    h: Math.round(h),
    s: Math.round(Math.min(100, Math.max(0, s * 100))),
    l: Math.round(l * 100)
  }
}

function formatAlpha(alpha: number): string {
  return String(Number(clampAlpha(alpha).toFixed(3)))
}

export function formatHex(rgba: Rgba, includeAlpha = true): string {
  const channels = [rgba.r, rgba.g, rgba.b].map((channel) =>
    clampChannel(channel).toString(16).padStart(2, '0')
  )
  const alpha =
    includeAlpha && rgba.a < 1
      ? clampChannel(rgba.a * 255)
          .toString(16)
          .padStart(2, '0')
      : ''
  return `#${channels.join('')}${alpha}`.toUpperCase()
}

export function formatRgb(rgba: Rgba): string {
  return `rgb(${clampChannel(rgba.r)}, ${clampChannel(rgba.g)}, ${clampChannel(rgba.b)})`
}

export function formatRgba(rgba: Rgba): string {
  return `rgba(${clampChannel(rgba.r)}, ${clampChannel(rgba.g)}, ${clampChannel(rgba.b)}, ${formatAlpha(rgba.a)})`
}

export function formatHsl(rgba: Rgba): string {
  const { h, s, l } = rgbToHsl(rgba)
  return `hsl(${h}, ${s}%, ${l}%)`
}

export function formatHsla(rgba: Rgba): string {
  const { h, s, l } = rgbToHsl(rgba)
  return `hsla(${h}, ${s}%, ${l}%, ${formatAlpha(rgba.a)})`
}

export function formatColor(format: ColorFormat, rgba: Rgba): string {
  switch (format) {
    case 'hex':
      return formatHex(rgba)
    case 'rgb':
      return formatRgb(rgba)
    case 'rgba':
      return formatRgba(rgba)
    case 'hsl':
      return formatHsl(rgba)
    case 'hsla':
      return formatHsla(rgba)
  }
}

export function colorFormats(rgba: Rgba): Array<{ format: ColorFormat; value: string }> {
  return (['hex', 'rgb', 'rgba', 'hsl', 'hsla'] as ColorFormat[]).map((format) => ({
    format,
    value: formatColor(format, rgba)
  }))
}

export function canonicalColor(rgba: Rgba): string {
  return formatHex(rgba, true).toLowerCase()
}

export function colorWithAlpha(rgba: Rgba, alpha: number): Rgba {
  return { ...rgba, a: clampAlpha(alpha) }
}

export function colorInputHex(rgba: Rgba): string {
  return formatHex({ ...rgba, a: 1 }, false).toLowerCase()
}

export function cssColor(rgba: Rgba): string {
  return formatRgba(rgba)
}

export const DEFAULT_COLOR: Rgba = { r: 139, g: 124, b: 255, a: 1 }
