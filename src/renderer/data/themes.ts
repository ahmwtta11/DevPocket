import type { ThemeId } from '@/stores/gamification'

export interface ColorTheme {
  id: ThemeId
  cost: number
  nameKey: string
  descKey: string
  swatch: string
}

export const colorThemes: ColorTheme[] = [
  { id: 'default', cost: 0, nameKey: 'shop.theme.default.name', descKey: 'shop.theme.default.desc', swatch: '#ffffff' },
  { id: 'violet', cost: 40, nameKey: 'shop.theme.violet.name', descKey: 'shop.theme.violet.desc', swatch: '#8b5cf6' },
  { id: 'emerald', cost: 40, nameKey: 'shop.theme.emerald.name', descKey: 'shop.theme.emerald.desc', swatch: '#10b981' },
  { id: 'amber', cost: 40, nameKey: 'shop.theme.amber.name', descKey: 'shop.theme.amber.desc', swatch: '#f59e0b' },
  { id: 'rose', cost: 40, nameKey: 'shop.theme.rose.name', descKey: 'shop.theme.rose.desc', swatch: '#f43f5e' }
]
