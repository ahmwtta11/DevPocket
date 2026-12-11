import { describe, expect, it } from 'vitest'
import {
  GRADIENT_PRESETS,
  buildAnimationCss,
  buildFlexCss,
  buildGradientCss,
  buildGridCss,
  buildTransformCss,
  optimizeSvg,
  parseSvgSize,
  svgDataUri,
  svgIsSafe
} from '@/lib/designTools'

describe('SVG tools', () => {
  it('removes comments, metadata and editor attributes', () => {
    const input =
      '<?xml version="1.0"?>\n<svg xmlns:inkscape="x" inkscape:version="1" width="10.123456"><!-- hi --><metadata>m</metadata><rect width="10"/></svg>'
    const result = optimizeSvg(input)
    expect(result.output).not.toContain('<!--')
    expect(result.output).not.toContain('inkscape')
    expect(result.output).not.toContain('metadata')
    expect(result.after).toBeLessThan(result.before)
  })

  it('reads svg size and blocks unsafe markup', () => {
    expect(parseSvgSize('<svg width="24" height="12" viewBox="0 0 24 12">')).toEqual({
      width: '24',
      height: '12',
      viewBox: '0 0 24 12'
    })
    expect(svgIsSafe('<svg onclick="alert(1)"></svg>')).toBe(false)
    expect(svgIsSafe('<svg><rect /></svg>')).toBe(true)
    expect(svgDataUri('<svg/>')).toContain('data:image/svg+xml')
  })
})

describe('gradients', () => {
  it('sorts stops and writes both gradient types', () => {
    const css = buildGradientCss('linear', 90, [
      { color: '#fff', position: 100 },
      { color: '#000', position: 0 }
    ])
    expect(css).toBe('linear-gradient(90deg, #000 0%, #fff 100%)')
    expect(buildGradientCss('radial', 0, GRADIENT_PRESETS[0].stops)).toContain('radial-gradient')
  })
})

describe('CSS generators', () => {
  it('builds animation CSS with sanitized names', () => {
    const css = buildAnimationCss({
      name: 'my fade!',
      preset: 'fadeIn',
      duration: 1,
      delay: 0,
      timing: 'ease-out',
      iteration: 'infinite'
    })
    expect(css).toContain('.animate-myfade')
    expect(css).toContain('@keyframes myfade')
    expect(css).toContain('animation: myfade 1s ease-out 0s infinite both')
  })

  it('builds flex, grid and transform rules', () => {
    expect(buildFlexCss({ direction: 'column', justify: 'center', align: 'center', wrap: 'wrap', gap: 8, itemCount: 2 })).toContain('flex-direction: column')
    expect(buildGridCss({ columns: 3, rows: 2, columnGap: 8, rowGap: 4, autoFlow: 'row', items: 6 })).toContain('repeat(3, minmax(0, 1fr))')
    expect(buildTransformCss({ translateX: 10, translateY: 5, rotate: 45, scale: 2, skewX: 0, skewY: 0 })).toContain('translate(10px, 5px) rotate(45deg) scale(2)')
  })
})
