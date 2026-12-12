import { usePreferences } from '@/stores/preferences'
import { useGamification } from '@/stores/gamification'

export interface Task {
  id: string
  reward: number
  titleKey: string
  descKey: string
}

export const tasks: Task[] = [
  {
    id: 'first-tool',
    reward: 10,
    titleKey: 'task.firstTool.title',
    descKey: 'task.firstTool.desc'
  },
  {
    id: 'five-tools',
    reward: 30,
    titleKey: 'task.fiveTools.title',
    descKey: 'task.fiveTools.desc'
  },
  {
    id: 'three-favorites',
    reward: 20,
    titleKey: 'task.threeFavorites.title',
    descKey: 'task.threeFavorites.desc'
  },
  {
    id: 'color-user',
    reward: 15,
    titleKey: 'task.colorUser.title',
    descKey: 'task.colorUser.desc'
  },
  {
    id: 'json-formatter',
    reward: 25,
    titleKey: 'task.jsonFormatter.title',
    descKey: 'task.jsonFormatter.desc'
  },
  {
    id: 'studio-visitor',
    reward: 15,
    titleKey: 'task.studioVisitor.title',
    descKey: 'task.studioVisitor.desc'
  },
  {
    id: 'ten-uses',
    reward: 40,
    titleKey: 'task.tenUses.title',
    descKey: 'task.tenUses.desc'
  },
  {
    id: 'qr-maker',
    reward: 15,
    titleKey: 'task.qrMaker.title',
    descKey: 'task.qrMaker.desc'
  }
]

export function isTaskComplete(id: string): boolean {
  const prefs = usePreferences.getState()
  const gam = useGamification.getState()
  const useCounts = prefs.useCounts || {}
  const distinctTools = Object.keys(useCounts).length
  const totalUses = Object.values(useCounts).reduce((a, b) => a + b, 0)

  switch (id) {
    case 'first-tool':
      return totalUses >= 1
    case 'five-tools':
      return distinctTools >= 5
    case 'three-favorites':
      return (prefs.favorites || []).length >= 3
    case 'color-user':
      return (useCounts['color'] || 0) >= 1
    case 'json-formatter':
      return (useCounts['json'] || 0) >= 3
    case 'studio-visitor':
      return gam.studioVisited
    case 'ten-uses':
      return totalUses >= 10
    case 'qr-maker':
      return (useCounts['qr'] || 0) >= 1
    default:
      return false
  }
}
