import { beforeEach, describe, expect, it } from 'vitest'
import {
  getDefaultPreferences,
  sanitizePreferences,
  usePreferences
} from '@/stores/preferences'

const validPreferences = {
  theme: 'light',
  language: 'tr',
  favorites: ['json', 'json', 'uuid'],
  recent: [
    { id: 'json', at: 1000 },
    { id: 'uuid', at: 3000 },
    { id: 'json', at: 4000 }
  ],
  useCounts: { json: 3, uuid: 1 },
  recentColors: ['#8b7cff', '#8b7cff', '#45d6b5'],
  favoriteColors: ['#8b7cff'],
  firstLaunchDone: true
}

describe('preferences sanitization', () => {
  it('returns defaults for invalid payloads', () => {
    const defaults = getDefaultPreferences()
    expect(sanitizePreferences(null)).toEqual(defaults)
    expect(sanitizePreferences('nope')).toEqual(defaults)
  })

  it('sanitizes valid payloads', () => {
    const value = sanitizePreferences(validPreferences)
    expect(value.theme).toBe('light')
    expect(value.language).toBe('tr')
    expect(value.favorites).toEqual(['json', 'uuid'])
    expect(value.recent.map((item) => item.id)).toEqual(['json', 'uuid'])
    expect(value.recent[0]?.at).toBe(4000)
    expect(value.recentColors).toEqual(['#8b7cff', '#45d6b5'])
    expect(value.firstLaunchDone).toBe(true)
  })

  it('falls back per field when values are malformed', () => {
    const value = sanitizePreferences({
      theme: 'neon',
      language: 'de',
      favorites: 'json',
      recent: [{ id: 1 }],
      useCounts: { json: -2 },
      firstLaunchDone: 'yes'
    })
    expect(value.theme).toBe('dark')
    expect(value.language).toBe('en')
    expect(value.favorites).toEqual([])
    expect(value.recent).toEqual([])
    expect(value.useCounts).toEqual({})
    expect(value.firstLaunchDone).toBe(false)
  })

  it('caps recent and favorite collections', () => {
    const value = sanitizePreferences({
      ...validPreferences,
      favorites: Array.from({ length: 60 }, (_, index) => `tool-${index}`),
      recent: Array.from({ length: 20 }, (_, index) => ({ id: `tool-${index}`, at: index }))
    })
    expect(value.favorites).toHaveLength(50)
    expect(value.recent).toHaveLength(12)
  })
})

describe('preferences store actions', () => {
  beforeEach(() => {
    localStorage.clear()
    usePreferences.setState(getDefaultPreferences())
  })

  it('toggles favorites and reports the new state', () => {
    const store = usePreferences.getState()
    expect(store.toggleFavorite('json')).toBe(true)
    expect(usePreferences.getState().favorites).toEqual(['json'])
    expect(usePreferences.getState().toggleFavorite('json')).toBe(false)
    expect(usePreferences.getState().favorites).toEqual([])
  })

  it('records recent tools and usage counts', () => {
    usePreferences.getState().recordToolUse('json')
    usePreferences.getState().recordToolUse('uuid')
    usePreferences.getState().recordToolUse('json')
    const state = usePreferences.getState()
    expect(state.recent.map((item) => item.id)).toEqual(['json', 'uuid'])
    expect(state.useCounts.json).toBe(2)
    expect(state.useCounts.uuid).toBe(1)
  })

  it('clears recent tools and history counts', () => {
    usePreferences.getState().recordToolUse('json')
    usePreferences.getState().clearRecent()
    expect(usePreferences.getState().recent).toEqual([])
    expect(usePreferences.getState().useCounts).toEqual({})
  })

  it('manages color history and favorites', () => {
    usePreferences.getState().addRecentColor('#8b7cff')
    usePreferences.getState().addRecentColor('#45d6b5')
    usePreferences.getState().addRecentColor('#8b7cff')
    expect(usePreferences.getState().recentColors).toEqual(['#8b7cff', '#45d6b5'])

    expect(usePreferences.getState().toggleFavoriteColor('#8b7cff')).toBe(true)
    expect(usePreferences.getState().favoriteColors).toEqual(['#8b7cff'])
    expect(usePreferences.getState().toggleFavoriteColor('#8b7cff')).toBe(false)
  })

  it('resets preferences while preserving language', () => {
    usePreferences.setState({ ...getDefaultPreferences(), language: 'tr', favorites: ['json'] })
    usePreferences.getState().resetPreferences()
    const state = usePreferences.getState()
    expect(state.favorites).toEqual([])
    expect(state.language).toBe('tr')
    expect(state.firstLaunchDone).toBe(true)
  })
})
