import { create } from 'zustand'
import type { AppInfo } from '@shared/ipc'

interface AppInfoState {
  info: AppInfo | null
  loading: boolean
  load: () => Promise<void>
}

const fallbackInfo: AppInfo = {
  version: __APP_VERSION__,
  electronVersion: '—',
  platform: 'win32',
  arch: 'x64',
  isPackaged: false,
  appLocale: typeof navigator !== 'undefined' ? navigator.language : 'en'
}

let loadStarted = false

export const useAppInfo = create<AppInfoState>((set) => ({
  info: null,
  loading: false,
  load: async () => {
    if (loadStarted) return
    loadStarted = true
    if (!window.devpocket?.getAppInfo) {
      set({ info: fallbackInfo, loading: false })
      return
    }
    set({ loading: true })
    try {
      const info = await window.devpocket.getAppInfo()
      set({ info, loading: false })
    } catch {
      set({ info: fallbackInfo, loading: false })
    }
  }
}))

export function useAppVersion(): string {
  return useAppInfo((state) => state.info?.version ?? __APP_VERSION__)
}
