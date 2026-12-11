import { describe, expect, it } from 'vitest'
import {
  canonicalColor,
  colorFormatName,
  colorFormats,
  colorInputHex,
  colorWithAlpha,
  cssColor,
  formatColor,
  formatHex,
  formatHsl,
  formatHsla,
  formatRgb,
  formatRgba,
  parseColor,
  rgbToHsl
} from '@/lib/color'

describe('parseColor', () => {
  it('parses three, six and eight digit HEX values', () => {
    expect(parseColor('#abc')).toEqual({ ok: true, rgba: { r: 170, g: 187, b: 204, a: 1 } })
    expect(parseColor('#8B7CFF')).toEqual({
      ok: true,
      rgba: { r: 139, g: 124, b: 255, a: 1 }
    })
    const withAlpha = parseColor('#11223380')
    expect(withAlpha.ok).toBe(true)
    if (withAlpha.ok) {
      expect(withAlpha.rgba.a).toBeCloseTo(128 / 255, 2)
    }
  })

  it('parses rgb and rgba functions', () => {
    expect(parseColor('rgb(255, 0, 0)')).toEqual({
      ok: true,
      rgba: { r: 255, g: 0, b: 0, a: 1 }
    })
    const result = parseColor('rgba(0, 128, 255, 0.5)')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.rgba).toEqual({ r: 0, g: 128, b: 255, a: 0.5 })
  })

  it('parses modern percentage channels and slash alpha', () => {
    const result = parseColor('rgb(100% 0% 0% / 25%)')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.rgba).toEqual({ r: 255, g: 0, b: 0, a: 0.25 })
  })

  it('parses HSL colors', () => {
    expect(parseColor('hsl(0, 100%, 50%)')).toEqual({
      ok: true,
      rgba: { r: 255, g: 0, b: 0, a: 1 }
    })
    expect(parseColor('hsla(120deg, 100%, 25%, 0.8)').ok).toBe(true)
  })

  it('rejects invalid or out-of-range values', () => {
    expect(parseColor('')).toEqual({ ok: false })
    expect(parseColor('red')).toEqual({ ok: false })
    expect(parseColor('#12')).toEqual({ ok: false })
    expect(parseColor('rgb(256, 0, 0)')).toEqual({ ok: false })
    expect(parseColor('hsl(0, 120%, 50%)')).toEqual({ ok: false })
    expect(parseColor('rgba(0, 0, 0, 2)')).toEqual({ ok: false })
  })
})

describe('color formatting', () => {
  const rgba = { r: 139, g: 124, b: 255, a: 1 }

  it('formats colors across all formats', () => {
    expect(formatHex(rgba)).toBe('#8B7CFF')
    expect(formatRgb(rgba)).toBe('rgb(139, 124, 255)')
    expect(formatRgba(rgba)).toBe('rgba(139, 124, 255, 1)')
    expect(formatHsl({ r: 255, g: 0, b: 0, a: 1 })).toBe('hsl(0, 100%, 50%)')
    expect(formatHsla({ r: 0, g: 0, b: 255, a: 0.5 })).toBe('hsla(240, 100%, 50%, 0.5)')
    expect(formatColor('hex', rgba)).toBe('#8B7CFF')
  })

  it('preserves alpha in HEX output', () => {
    expect(formatHex({ r: 255, g: 255, b: 255, a: 0.5 }, true)).toBe('#FFFFFF80')
    expect(formatHex({ r: 255, g: 255, b: 255, a: 0.5 }, false)).toBe('#FFFFFF')
  })

  it('converts RGB to HSL', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0, a: 1 })).toEqual({ h: 0, s: 100, l: 50 })
    expect(rgbToHsl({ r: 255, g: 255, b: 255, a: 1 })).toEqual({ h: 0, s: 0, l: 100 })
    expect(rgbToHsl({ r: 0, g: 0, b: 0, a: 1 })).toEqual({ h: 0, s: 0, l: 0 })
    expect(rgbToHsl({ r: 0, g: 255, b: 0, a: 1 })).toEqual({ h: 120, s: 100, l: 50 })
  })

  it('provides all conversion rows', () => {
    const formats = colorFormats(rgba)
    expect(formats.map((entry) => entry.format)).toEqual(['hex', 'rgb', 'rgba', 'hsl', 'hsla'])
    expect(colorFormatName('rgba')).toBe('RGBA')
  })

  it('exports canonical and CSS-friendly values', () => {
    expect(canonicalColor({ r: 255, g: 255, b: 255, a: 1 })).toBe('#ffffff')
    expect(colorInputHex({ r: 139, g: 124, b: 255, a: 0.5 })).toBe('#8b7cff')
    expect(cssColor(rgba)).toBe('rgba(139, 124, 255, 1)')
    expect(colorWithAlpha(rgba, 2).a).toBe(1)
    expect(colorWithAlpha(rgba, -1).a).toBe(0)
  })
})
