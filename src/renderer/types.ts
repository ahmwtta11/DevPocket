
export type Translate = (key: string, values?: Record<string, string | number>) => string

export type AccentStyle = {
  icon: string
  glow: string
  border: string
}

export const accentStyles: Record<string, AccentStyle> = {
  violet: {
    icon: 'bg-accent/10 text-accent-strong ring-accent/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(139,124,255,0.10)]',
    border: 'group-hover:border-accent/25'
  },
  teal: {
    icon: 'bg-teal/10 text-teal ring-teal/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(69,214,181,0.08)]',
    border: 'group-hover:border-teal/25'
  },
  blue: {
    icon: 'bg-[#5AA7FF]/10 text-[#72B4FF] ring-[#5AA7FF]/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(90,167,255,0.08)]',
    border: 'group-hover:border-[#5AA7FF]/25'
  },
  amber: {
    icon: 'bg-[#F0B55A]/10 text-[#F4C574] ring-[#F0B55A]/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(240,181,90,0.08)]',
    border: 'group-hover:border-[#F0B55A]/25'
  },
  rose: {
    icon: 'bg-[#FF7A9E]/10 text-[#FF92AF] ring-[#FF7A9E]/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(255,122,158,0.08)]',
    border: 'group-hover:border-[#FF7A9E]/25'
  },
  cyan: {
    icon: 'bg-[#5FD6E8]/10 text-[#79DFEE] ring-[#5FD6E8]/15',
    glow: 'group-hover:shadow-[0_0_32px_rgba(95,214,232,0.08)]',
    border: 'group-hover:border-[#5FD6E8]/25'
  }
}
