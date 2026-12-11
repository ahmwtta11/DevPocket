import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { z } from 'zod'
import type { Language } from '@/i18n/translations'

export type ThemePreference = 'dark' | 'light' | 'system'

export interface RecentTool {
  id: string
  at: number
}

export interface PreferencesData {
  theme: ThemePreference
  language: Language
  favorites: string[]
  recent: RecentTool[]
  useCounts: Record<string, number>
  recentColors: string[]
  favoriteColors: string[]
  firstLaunchDone: boolean
}

interface PreferencesActions {
  setTheme: (theme: ThemePreference) => void
  setLanguage: (language: Language) => void
  toggleFavorite: (toolId: string) => boolean
  recordToolUse: (toolId: string) => void
  clearRecent: () => void
  setFirstLaunchDone: () => void
  addRecentColor: (color: string) => void
  toggleFavoriteColor: (color: string) => boolean
  clearRecentColors: () => void
  resetPreferences: () => void
}

export type PreferencesStore = PreferencesData & PreferencesActions

const MAX_RECENT = 12
const MAX_RECENT_COLORS = 8
const MAX_FAVORITE_COLORS = 24
const MAX_FAVORITES = 50

const themeSchema = z.enum(['dark', 'light', 'system'])
const languageSchema = z.enum(['en', 'tr'])
const idSchema = z.string().min(1).max(64)
const colorSchema = z.string().min(1).max(40)

const recentSchema = z.object({
  id: idSchema,
  at: z.number().finite().nonnegative()
})

const defaultsSchema = z.object({
  theme: themeSchema.catch('dark'),
  language: languageSchema.catch('en'),
  // Parse a generous upper bound first so sanitization can trim oversized
  // histories instead of discarding them completely.
  favorites: z.array(idSchema).max(500).catch([]),
  recent: z.array(recentSchema).max(500).catch([]),
  useCounts: z.record(z.string().max(64), z.number().int().nonnegative().max(1_000_000)).catch({}),
  recentColors: z.array(colorSchema).max(MAX_RECENT_COLORS).catch([]),
  favoriteColors: z.array(colorSchema).max(MAX_FAVORITE_COLORS).catch([]),
  firstLaunchDone: z.boolean().catch(false)
})

function detectLanguage(): Language {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('tr')) {
    return 'tr'
  }
  return 'en'
}

export function getDefaultPreferences(): PreferencesData {
  return {
    theme: 'dark',
    language: detectLanguage(),
    favorites: [],
    recent: [],
    useCounts: {},
    recentColors: [],
    favoriteColors: [],
    firstLaunchDone: false
  }
}

export function sanitizePreferences(value: unknown): PreferencesData {
  const defaults = getDefaultPreferences()
  if (!value || typeof value !== 'object') return defaults
  const parsed = defaultsSchema.safeParse(value)
  if (!parsed.success) return defaults

  const recent = [...parsed.data.recent]
    .sort((a, b) => b.at - a.at)
    .filter((item, index, list) => list.findIndex((entry) => entry.id === item.id) === index)
    .slice(0, MAX_RECENT)

  return {
    theme: parsed.data.theme,
    language: parsed.data.language,
    favorites: [...new Set(parsed.data.favorites)].slice(0, MAX_FAVORITES),
    recent,
    useCounts: parsed.data.useCounts,
    recentColors: [...new Set(parsed.data.recentColors)].slice(0, MAX_RECENT_COLORS),
    favoriteColors: [...new Set(parsed.data.favoriteColors)].slice(0, MAX_FAVORITE_COLORS),
    firstLaunchDone: parsed.data.firstLaunchDone
  }
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set, get) => ({
      ...getDefaultPreferences(),

      setTheme: (theme) => set({ theme }),

      setLanguage: (language) => set({ language }),

      toggleFavorite: (toolId) => {
        const current = get().favorites
        const exists = current.includes(toolId)
        const favorites = exists
          ? current.filter((id) => id !== toolId)
          : [...current, toolId].slice(-MAX_FAVORITES)
        set({ favorites })
        return !exists
      },

      recordToolUse: (toolId) => {
        const now = Date.now()
        const recent = [
          { id: toolId, at: now },
          ...get().recent.filter((item) => item.id !== toolId)
        ].slice(0, MAX_RECENT)
        const useCounts = { ...get().useCounts }
        useCounts[toolId] = Math.min((useCounts[toolId] ?? 0) + 1, 1_000_000)
        set({ recent, useCounts })
      },

      clearRecent: () => set({ recent: [], useCounts: {} }),

      setFirstLaunchDone: () => set({ firstLaunchDone: true }),

      addRecentColor: (color) => {
        const recentColors = [color, ...get().recentColors.filter((item) => item !== color)].slice(
          0,
          MAX_RECENT_COLORS
        )
        set({ recentColors })
      },

      toggleFavoriteColor: (color) => {
        const current = get().favoriteColors
        const exists = current.includes(color)
        const favoriteColors = exists
          ? current.filter((item) => item !== color)
          : [color, ...current].slice(0, MAX_FAVORITE_COLORS)
        set({ favoriteColors })
        return !exists
      },

      clearRecentColors: () => set({ recentColors: [] }),

      resetPreferences: () => {
        set({
          ...getDefaultPreferences(),
          language: get().language,
          firstLaunchDone: true
        })
      }
    }),
    {
      name: 'devpocket-preferences',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        favorites: state.favorites,
        recent: state.recent,
        useCounts: state.useCounts,
        recentColors: state.recentColors,
        favoriteColors: state.favoriteColors,
        firstLaunchDone: state.firstLaunchDone
      }),
      merge: (persisted, current) => ({
        ...current,
        ...sanitizePreferences(persisted)
      })
    }
  )
)
