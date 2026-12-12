import type { PatternId } from '@/stores/gamification'

export interface Pattern {
  id: PatternId
  cost: number
  nameKey: string
  descKey: string
  previewClass: string
}

export const patterns: Pattern[] = [
  {
    id: 'none',
    cost: 0,
    nameKey: 'shop.pattern.none.name',
    descKey: 'shop.pattern.none.desc',
    previewClass: 'pattern-preview-none'
  },
  {
    id: 'dots',
    cost: 20,
    nameKey: 'shop.pattern.dots.name',
    descKey: 'shop.pattern.dots.desc',
    previewClass: 'pattern-preview-dots'
  },
  {
    id: 'stripes',
    cost: 30,
    nameKey: 'shop.pattern.stripes.name',
    descKey: 'shop.pattern.stripes.desc',
    previewClass: 'pattern-preview-stripes'
  },
  {
    id: 'grid',
    cost: 40,
    nameKey: 'shop.pattern.grid.name',
    descKey: 'shop.pattern.grid.desc',
    previewClass: 'pattern-preview-grid'
  },
  {
    id: 'waves',
    cost: 50,
    nameKey: 'shop.pattern.waves.name',
    descKey: 'shop.pattern.waves.desc',
    previewClass: 'pattern-preview-waves'
  },
  {
    id: 'stars',
    cost: 60,
    nameKey: 'shop.pattern.stars.name',
    descKey: 'shop.pattern.stars.desc',
    previewClass: 'pattern-preview-stars'
  },
  {
    id: 'hex',
    cost: 70,
    nameKey: 'shop.pattern.hex.name',
    descKey: 'shop.pattern.hex.desc',
    previewClass: 'pattern-preview-hex'
  }
]
