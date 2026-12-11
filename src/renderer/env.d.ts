/// <reference types="vite/client" />
import type { DevPocketApi } from '../shared/ipc'

declare global {
  interface Window {
    devpocket: DevPocketApi
  }
  const __APP_VERSION__: string
}

export {}
