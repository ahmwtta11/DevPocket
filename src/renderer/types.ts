export type Translate = (key: string, values?: Record<string, string | number>) => string

export type AccentStyle = {
  icon: string
  glow: string
  border: string
}

const monochromeGlass: AccentStyle = {
  icon: 'bg-accent/10 text-ink ring-line-strong',
  glow: 'group-hover:shadow-[0_12px_36px_rgba(255,255,255,0.06)]',
  border: 'group-hover:border-line-strong'
}

export const accentStyles: Record<string, AccentStyle> = {
  violet: monochromeGlass,
  teal: {
    icon: 'bg-surface text-ink ring-line-strong',
    glow: 'group-hover:shadow-[0_12px_36px_rgba(255,255,255,0.06)]',
    border: 'group-hover:border-line-strong'
  },
  blue: monochromeGlass,
  amber: monochromeGlass,
  rose: monochromeGlass,
  cyan: monochromeGlass
}
