import { useEffect } from 'react'
import { usePreferences } from '@/stores/preferences'

function resolveTheme(theme: 'dark' | 'light' | 'system'): 'dark' | 'light' {
  if (theme !== 'system') return theme
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function useTheme(): void {
  const theme = usePreferences((state) => state.theme)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const apply = () => {
      const resolved = resolveTheme(theme)
      const root = document.documentElement
      root.classList.toggle('light', resolved === 'light')
      root.dataset.theme = resolved
      root.style.colorScheme = resolved
      void window.devpocket?.setTitleBarTheme(resolved).catch(() => undefined)
    }

    apply()
    if (theme !== 'system') return undefined

    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}
