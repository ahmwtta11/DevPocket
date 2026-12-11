import {
  formatHex,
  parseColor,
  rgbToHsl,
  type Rgba
} from './color'

function requireColor(input: string): Rgba {
  const parsed = parseColor(input)
  if (!parsed.ok) throw new Error(`Invalid color: ${input}`)
  return parsed.rgba
}

export interface GradientStop {
  color: string
  position: number
}

export interface GradientOptions {
  type: 'linear' | 'radial'
  angle: number
  stops: GradientStop[]
}

export function buildGradient(options: GradientOptions): string {
  if (options.stops.length < 2) throw new Error('A gradient needs at least two color stops.')
  const stops = options.stops
    .map((stop) => {
      if (!Number.isFinite(stop.position)) throw new Error('Stop positions must be numbers.')
      const color = formatHex(requireColor(stop.color), true)
      return `${color} ${Math.round(Math.min(100, Math.max(0, stop.position)))}%`
    })
    .join(', ')
  if (options.type === 'radial') return `radial-gradient(circle at center, ${stops})`
  const angle = ((options.angle % 360) + 360) % 360
  return `linear-gradient(${angle}deg, ${stops})`
}

export interface BoxShadowOptions {
  x: number
  y: number
  blur: number
  spread: number
  color: string
  inset: boolean
}

export function buildBoxShadow(options: BoxShadowOptions): string {
  const color = formatHex(requireColor(options.color), true)
  const values = [options.x, options.y, options.blur, options.spread]
    .map((value) => (Number.isFinite(value) ? Math.round(value) : 0))
    .map((value) => `${value}px`)
    .join(' ')
  return `${options.inset ? 'inset ' : ''}${values} ${color}`
}

export type RadiusUnit = 'px' | '%'

export interface BorderRadiusOptions {
  topLeft: number
  topRight: number
  bottomRight: number
  bottomLeft: number
  unit: RadiusUnit
}

export function buildBorderRadius(options: BorderRadiusOptions): string {
  const values = [options.topLeft, options.topRight, options.bottomRight, options.bottomLeft].map(
    (value) => {
      if (!Number.isFinite(value) || value < 0) throw new Error('Radius values must be zero or greater.')
      return `${Math.round(value)}${options.unit}`
    }
  )
  return values.join(' ')
}

export type PaletteScheme = 'shades' | 'complementary' | 'analogous' | 'triadic'

export interface PaletteColor {
  name: string
  hex: string
  rgb: string
}

function rotateHue(base: Rgba, degrees: number): Rgba {
  const hsl = rgbToHsl(base)
  const parsed = parseColor(`hsl(${(hsl.h + degrees + 360) % 360}, ${hsl.s}%, ${hsl.l}%)`)
  return parsed.ok ? parsed.rgba : base
}

function mix(base: Rgba, target: Rgba, amount: number): Rgba {
  const ratio = Math.min(1, Math.max(0, amount))
  return {
    r: Math.round(base.r + (target.r - base.r) * ratio),
    g: Math.round(base.g + (target.g - base.g) * ratio),
    b: Math.round(base.b + (target.b - base.b) * ratio),
    a: 1
  }
}

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 }
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 }

const SHADE_STEPS: Array<{ name: string; amount: number; target: Rgba }> = [
  { name: '50', amount: 0.95, target: WHITE },
  { name: '100', amount: 0.88, target: WHITE },
  { name: '200', amount: 0.74, target: WHITE },
  { name: '300', amount: 0.56, target: WHITE },
  { name: '400', amount: 0.3, target: WHITE },
  { name: '500', amount: 0, target: WHITE },
  { name: '600', amount: 0.13, target: BLACK },
  { name: '700', amount: 0.28, target: BLACK },
  { name: '800', amount: 0.42, target: BLACK },
  { name: '900', amount: 0.58, target: BLACK },
  { name: '950', amount: 0.72, target: BLACK }
]

export function generatePalette(input: string, scheme: PaletteScheme): PaletteColor[] {
  const base = requireColor(input)
  const toColor = (name: string, rgba: Rgba): PaletteColor => ({
    name,
    hex: formatHex(rgba, false),
    rgb: `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`
  })

  if (scheme === 'shades') {
    return SHADE_STEPS.map((step) =>
      toColor(step.name, step.amount === 0 ? base : mix(base, step.target, step.amount))
    )
  }

  if (scheme === 'complementary') {
    const complement = rotateHue(base, 180)
    return [
      toColor('base', base),
      toColor('light', mix(base, WHITE, 0.35)),
      toColor('dark', mix(base, BLACK, 0.3)),
      toColor('complement', complement),
      toColor('complement-light', mix(complement, WHITE, 0.35)),
      toColor('complement-dark', mix(complement, BLACK, 0.3))
    ]
  }

  if (scheme === 'analogous') {
    return [-60, -30, 0, 30, 60].map((offset) =>
      toColor(offset === 0 ? 'base' : `${offset > 0 ? '+' : ''}${offset}°`, rotateHue(base, offset))
    )
  }

  return [0, 120, 240].map((offset) =>
    toColor(offset === 0 ? 'base' : `${offset}°`, rotateHue(base, offset))
  )
}

export function paletteToCss(colors: PaletteColor[], scheme: PaletteScheme): string {
  const prefix = scheme === 'shades' ? 'color' : 'palette'
  return `:root {\n${colors
    .map((color) => `  --${prefix}-${color.name.replace('+', 'plus').replace('°', '')}: ${color.hex};`)
    .join('\n')}\n}`
}
