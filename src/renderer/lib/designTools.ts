export function optimizeSvg(input: string): { output: string; before: number; after: number } {
  const before = new Blob([input]).size
  let output = input
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/\s*(inkscape|sodipodi|sketch|adobe|illustrator):[\w-]+="[^"]*"/gi, '')
    .replace(/\s+(xmlns:inkscape|xmlns:sodipodi|xmlns:sketch)="[^"]*"/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/>\s+</g, '><')
    .replace(/\s+\/>/g, '/>')
    .trim()
  output = output.replace(/(\d+\.\d{3,})/g, (value) => String(Number(Number(value).toFixed(2))))
  const after = new Blob([output]).size
  return { output, before, after }
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export interface GradientStop {
  color: string
  position: number
}

export interface GradientPreset {
  name: string
  stops: GradientStop[]
  angle: number
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  { name: 'Aurora', angle: 135, stops: [{ color: '#8B7CFF', position: 0 }, { color: '#45D6B5', position: 100 }] },
  { name: 'Sunset', angle: 120, stops: [{ color: '#FF7A9E', position: 0 }, { color: '#F0B55A', position: 100 }] },
  { name: 'Ocean', angle: 90, stops: [{ color: '#5AA7FF', position: 0 }, { color: '#5FD6E8', position: 100 }] },
  { name: 'Grape', angle: 160, stops: [{ color: '#6557E8', position: 0 }, { color: '#FF7A9E', position: 100 }] },
  { name: 'Mint', angle: 45, stops: [{ color: '#45D6B5', position: 0 }, { color: '#5AA7FF', position: 100 }] },
  { name: 'Ember', angle: 180, stops: [{ color: '#F0B55A', position: 0 }, { color: '#FF7A9E', position: 100 }] },
  { name: 'Nightfall', angle: 135, stops: [{ color: '#11151D', position: 0 }, { color: '#3A3F63', position: 100 }] },
  { name: 'Candy', angle: 60, stops: [{ color: '#FF9AB1', position: 0 }, { color: '#B5AAFF', position: 50 }, { color: '#79DFEE', position: 100 }] },
  { name: 'Forest', angle: 140, stops: [{ color: '#0D937A', position: 0 }, { color: '#8B7CFF', position: 100 }] },
  { name: 'Steel', angle: 100, stops: [{ color: '#9299AA', position: 0 }, { color: '#F3F4F8', position: 100 }] }
]

export function buildGradientCss(type: 'linear' | 'radial', angle: number, stops: GradientStop[]): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position)
  const list = sorted.map((stop) => `${stop.color} ${stop.position}%`).join(', ')
  return type === 'linear' ? `linear-gradient(${angle}deg, ${list})` : `radial-gradient(circle at 50% 50%, ${list})`
}

export type AnimationPreset = 'fadeIn' | 'slideUp' | 'pulse' | 'bounce' | 'spin' | 'shake'

export const ANIMATION_KEYFRAMES: Record<AnimationPreset, string> = {
  fadeIn: 'from { opacity: 0; }\n  to { opacity: 1; }',
  slideUp: 'from { opacity: 0; transform: translateY(24px); }\n  to { opacity: 1; transform: translateY(0); }',
  pulse: '0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.08); }',
  bounce: '0%, 20%, 50%, 80%, 100% { transform: translateY(0); }\n  40% { transform: translateY(-18px); }\n  60% { transform: translateY(-9px); }',
  spin: 'from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }',
  shake: '0%, 100% { transform: translateX(0); }\n  25% { transform: translateX(-6px); }\n  75% { transform: translateX(6px); }'
}

export function buildAnimationCss(options: {
  name: string
  preset: AnimationPreset
  duration: number
  delay: number
  timing: string
  iteration: string
}): string {
  const name = (options.name.trim() || 'pulse').replace(/[^A-Za-z0-9_-]/g, '')
  return `.animate-${name} {\n  animation: ${name} ${options.duration}s ${options.timing} ${options.delay}s ${options.iteration} both;\n}\n\n@keyframes ${name} {\n  ${ANIMATION_KEYFRAMES[options.preset].replace(/\n/g, '\n  ')}\n}`
}

export interface FlexOptions {
  direction: string
  justify: string
  align: string
  wrap: string
  gap: number
  itemCount: number
}

export function buildFlexCss(options: FlexOptions): string {
  return `.flex-container {\n  display: flex;\n  flex-direction: ${options.direction};\n  justify-content: ${options.justify};\n  align-items: ${options.align};\n  flex-wrap: ${options.wrap};\n  gap: ${options.gap}px;\n}`
}

export interface GridOptions {
  columns: number
  rows: number
  columnGap: number
  rowGap: number
  autoFlow: string
  items: number
}

export function buildGridCss(options: GridOptions): string {
  return `.grid-container {\n  display: grid;\n  grid-template-columns: repeat(${options.columns}, minmax(0, 1fr));\n  grid-template-rows: repeat(${options.rows}, minmax(64px, auto));\n  grid-auto-flow: ${options.autoFlow};\n  column-gap: ${options.columnGap}px;\n  row-gap: ${options.rowGap}px;\n}`
}

export interface TransformOptions {
  translateX: number
  translateY: number
  rotate: number
  scale: number
  skewX: number
  skewY: number
}

export function buildTransformCss(options: TransformOptions): string {
  const values = [
    `translate(${options.translateX}px, ${options.translateY}px)`,
    `rotate(${options.rotate}deg)`,
    `scale(${options.scale})`,
    `skew(${options.skewX}deg, ${options.skewY}deg)`
  ]
  return `.transformed {\n  transform: ${values.join(' ')};\n  transform-origin: center;\n}`
}

export function invertHex(hex: string): string {
  const clean = hex.replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(clean)) return '#000000'
  const value = Number.parseInt(clean, 16)
  return `#${(0xffffff ^ value).toString(16).padStart(6, '0')}`
}

export function faviconHtml(): string {
  return [
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">'
  ].join('\n')
}

export function parseSvgSize(svg: string): { width: string; height: string; viewBox: string } {
  const openTag = svg.match(/<svg[^>]*>/i)?.[0] ?? ''
  const width = openTag.match(/\swidth\s*=\s*["']([^"']+)["']/i)?.[1] ?? ''
  const height = openTag.match(/\sheight\s*=\s*["']([^"']+)["']/i)?.[1] ?? ''
  const viewBox = openTag.match(/\sviewBox\s*=\s*["']([^"']+)["']/i)?.[1] ?? ''
  return { width, height, viewBox }
}

export function svgIsSafe(svg: string): boolean {
  return !/<script[\s>]/i.test(svg) && !/\son\w+\s*=/i.test(svg) && !/javascript:/i.test(svg)
}
