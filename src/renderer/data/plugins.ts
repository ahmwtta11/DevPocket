export interface Plugin {
  id: string
  nameKey: string
  descKey: string
  icon: string
}

export const plugins: Plugin[] = [
  { id: 'compact-mode', nameKey: 'plugin.compact.name', descKey: 'plugin.compact.desc', icon: 'Minimize2' },
  { id: 'grid-overlay', nameKey: 'plugin.grid.name', descKey: 'plugin.grid.desc', icon: 'Grid3x3' },
  { id: 'snow-always', nameKey: 'plugin.snow.name', descKey: 'plugin.snow.desc', icon: 'Snowflake' }
]
