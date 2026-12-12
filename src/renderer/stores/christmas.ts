import { create } from 'zustand'

const KEY = 'dp-christmas'

function read(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return true
    return raw === '1'
  } catch {
    return true
  }
}

interface ChristmasState {
  enabled: boolean
  toggle: () => void
  set: (value: boolean) => void
}

export const useChristmas = create<ChristmasState>((set, get) => ({
  enabled: read(),
  toggle: () => {
    const next = !get().enabled
    try { localStorage.setItem(KEY, next ? '1' : '0') } catch { /* ignore */ }
    set({ enabled: next })
  },
  set: (value) => {
    try { localStorage.setItem(KEY, value ? '1' : '0') } catch { /* ignore */ }
    set({ enabled: value })
  }
}))