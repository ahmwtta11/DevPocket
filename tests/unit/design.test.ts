import { describe, expect, it } from 'vitest'
import {
  buildBorderRadius,
  buildBoxShadow,
  buildGradient,
  generatePalette,
  paletteToCss
} from '@/lib/design'

describe('design utilities', () => {
  it('builds linear and radial gradients', () => {
    expect(
      buildGradient({
        type: 'linear',
        angle: 135,
        stops: [
          { color: '#8B7CFF', position: 0 },
          { color: '#45D6B5', position: 100 }
        ]
      })
    ).toBe('linear-gradient(135deg, #8B7CFF 0%, #45D6B5 100%)')
    expect(
      buildGradient({
        type: 'radial',
        angle: 0,
        stops: [
          { color: '#fff', position: 0 },
          { color: '#000', position: 100 }
        ]
      })
    ).toContain('radial-gradient')
    expect(() =>
      buildGradient({ type: 'linear', angle: 0, stops: [{ color: '#fff', position: 0 }] })
    ).toThrow()
  })

  it('builds box shadows and border radii', () => {
    expect(
      buildBoxShadow({ x: 0, y: 8, blur: 24, spread: -4, color: '#000000', inset: false })
    ).toBe('0px 8px 24px -4px #000000')
    expect(
      buildBoxShadow({ x: 1, y: 2, blur: 3, spread: 4, color: '#8B7CFF', inset: true })
    ).toBe('inset 1px 2px 3px 4px #8B7CFF')
    expect(
      buildBorderRadius({ topLeft: 12, topRight: 12, bottomRight: 4, bottomLeft: 4, unit: 'px' })
    ).toBe('12px 12px 4px 4px')
    expect(() =>
      buildBorderRadius({ topLeft: -1, topRight: 0, bottomRight: 0, bottomLeft: 0, unit: 'px' })
    ).toThrow()
  })

  it('generates shade, complementary, analogous and triadic palettes', () => {
    const shades = generatePalette('#8B7CFF', 'shades')
    expect(shades).toHaveLength(11)
    expect(shades[0]!.name).toBe('50')
    expect(shades[5]!.hex).toBe('#8B7CFF')
    expect(generatePalette('#8B7CFF', 'complementary')).toHaveLength(6)
    expect(generatePalette('#8B7CFF', 'analogous')).toHaveLength(5)
    expect(generatePalette('#8B7CFF', 'triadic')).toHaveLength(3)
    expect(paletteToCss(shades, 'shades')).toContain('--color-50:')
    expect(() => generatePalette('not-a-color', 'shades')).toThrow()
  })
})
