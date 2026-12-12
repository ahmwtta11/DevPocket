import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type PatternId = 'none' | 'dots' | 'stripes' | 'grid' | 'waves' | 'stars' | 'hex'
export type ThemeId = 'default' | 'violet' | 'emerald' | 'amber' | 'rose'

export interface GamificationData {
  points: number
  claimedTasks: string[]
  ownedPatterns: PatternId[]
  activePattern: PatternId
  ownedThemes: ThemeId[]
  activeTheme: ThemeId
  studioVisited: boolean
  pluginStates: Record<string, boolean>
}

interface GamificationActions {
  addPoints: (amount: number) => void
  claimTask: (taskId: string, reward: number) => void
  buyPattern: (id: PatternId, cost: number) => boolean
  setActivePattern: (id: PatternId) => void
  buyTheme: (id: ThemeId, cost: number) => boolean
  setActiveTheme: (id: ThemeId) => void
  setStudioVisited: () => void
  togglePlugin: (id: string) => void
  resetGamification: () => void
}

export type GamificationStore = GamificationData & GamificationActions

const defaults: GamificationData = {
  points: 0,
  claimedTasks: [],
  ownedPatterns: ['none'],
  activePattern: 'none',
  ownedThemes: ['default'],
  activeTheme: 'default',
  studioVisited: false,
  pluginStates: {}
}

export const useGamification = create<GamificationStore>()(
  persist(
    (set, get) => ({
      ...defaults,

      addPoints: (amount) => set((state) => ({ points: state.points + amount })),

      claimTask: (taskId, reward) => {
        if (get().claimedTasks.includes(taskId)) return
        set((state) => ({
          claimedTasks: [...state.claimedTasks, taskId],
          points: state.points + reward
        }))
      },

      buyPattern: (id, cost) => {
        const state = get()
        if (state.ownedPatterns.includes(id)) return true
        if (state.points < cost) return false
        set({
          points: state.points - cost,
          ownedPatterns: [...state.ownedPatterns, id]
        })
        return true
      },

      setActivePattern: (id) => {
        if (!get().ownedPatterns.includes(id)) return
        set({ activePattern: id })
      },

      buyTheme: (id, cost) => {
        const state = get()
        if (state.ownedThemes.includes(id)) return true
        if (state.points < cost) return false
        set({
          points: state.points - cost,
          ownedThemes: [...state.ownedThemes, id]
        })
        return true
      },

      setActiveTheme: (id) => {
        if (!get().ownedThemes.includes(id)) return
        set({ activeTheme: id })
      },

      setStudioVisited: () => set({ studioVisited: true }),

      togglePlugin: (id) =>
        set((state) => ({
          pluginStates: { ...state.pluginStates, [id]: !state.pluginStates[id] }
        })),

      resetGamification: () => set({ ...defaults })
    }),
    {
      name: 'devpocket-gamification',
      version: 1,
      storage: createJSONStorage(() => localStorage)
    }
  )
)
