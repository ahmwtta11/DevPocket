import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ChevronDown,
  Globe,
  Maximize2,
  Minus,
  Monitor,
  Moon,
  Search,
  Settings,
  Snowflake,
  Sun,
  X
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useChristmas } from '@/stores/christmas'
import { usePreferences, type ThemePreference } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'
import { getToolById } from '@/data/tools'
import type { TranslationKey } from '@/i18n/translations'
import { Kbd } from '@/components/Kbd'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

const pageTitles: Record<string, TranslationKey> = {
  '/': 'page.dashboard',
  '/tools': 'page.allTools',
  '/favorites': 'page.favorites',
  '/recent': 'page.recent',
  '/settings': 'page.settings',
  '/about': 'page.about'
}

export function TopBar() {
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const { toolId } = useParams()
  const openCommand = useUiStore((state) => state.openCommand)
  const theme = usePreferences((state) => state.theme)
  const setTheme = usePreferences((state) => state.setTheme)
  const setLanguage = usePreferences((state) => state.setLanguage)
  const christmas = useChristmas((state) => state.enabled)
  const toggleChristmas = useChristmas((state) => state.toggle)

  const tool = getToolById(toolId)
  const pageKey = pageTitles[location.pathname]
  const pageTitle = tool ? t(tool.nameKey) : pageKey ? t(pageKey) : 'DevPocket'

  const ThemeIcon = theme === 'light' ? Sun : theme === 'system' ? Monitor : Moon

  return (
    <header className="titlebar-drag mx-3 mt-2 flex h-12 shrink-0 items-center gap-3 rounded-2xl border border-line/70 bg-surface/55 px-4 shadow-[0_8px_32px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl lg:mx-4 lg:px-5">
      <div className="hidden min-w-[150px] max-w-[210px] truncate xl:block">
        <span className="text-[12px] font-medium tracking-[-0.01em] text-muted">{pageTitle}</span>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-center">
        <button
          type="button"
          onClick={openCommand}
          aria-label={t('topbar.searchAria')}
          className="titlebar-no-drag group flex h-8 w-full max-w-[430px] items-center gap-2 rounded-lg border border-line bg-surface/85 px-2.5 text-left transition hover:border-line-strong hover:bg-card"
        >
          <Search size={13} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[11px] text-muted">
            {t('topbar.search')}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <Kbd className="h-[18px] min-w-[18px] px-1 text-[9px]">Ctrl</Kbd>
            <Kbd className="h-[18px] min-w-[18px] px-1 text-[9px]">K</Kbd>
          </span>
        </button>
      </div>

      <div className="titlebar-no-drag flex shrink-0 items-center gap-1.5">
        <div className="relative flex items-center">
          <ThemeIcon
            size={12}
            className="pointer-events-none absolute left-2 z-10 text-muted"
            aria-hidden="true"
          />
          <select
            aria-label={t('topbar.themeAria')}
            value={theme}
            onChange={(event) => setTheme(event.target.value as ThemePreference)}
            className="h-8 cursor-pointer appearance-none rounded-lg border border-transparent bg-transparent pl-7 pr-6 text-[11px] font-medium text-muted transition hover:border-line hover:bg-hover hover:text-ink focus:border-accent/50 focus:outline-none"
          >
            <option value="dark">{t('theme.dark')}</option>
            <option value="light">{t('theme.light')}</option>
            <option value="system">{t('theme.system')}</option>
          </select>
          <ChevronDown
            size={11}
            className="pointer-events-none absolute right-1.5 text-muted/70"
            aria-hidden="true"
          />
        </div>

        <div className="h-4 w-px bg-line" />

        <div className="relative flex items-center">
          <Globe
            size={12}
            className="pointer-events-none absolute left-2 z-10 text-muted"
            aria-hidden="true"
          />
          <select
            aria-label={t('topbar.languageAria')}
            value={language}
            onChange={(event) => setLanguage(event.target.value === 'tr' ? 'tr' : 'en')}
            className={cn(
              'h-8 cursor-pointer appearance-none rounded-lg border border-transparent bg-transparent pl-7 pr-6 text-[11px] font-medium text-muted transition hover:border-line hover:bg-hover hover:text-ink focus:border-accent/50 focus:outline-none'
            )}
          >
            <option value="en">EN</option>
            <option value="tr">TR</option>
          </select>
          <ChevronDown
            size={11}
            className="pointer-events-none absolute right-1.5 text-muted/70"
            aria-hidden="true"
          />
        </div>

        <div className="mx-0.5 h-4 w-px bg-line" />

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => navigate('/settings')}
          aria-label={t('topbar.settingsAria')}
          title={t('topbar.settingsAria')}
        >
          <Settings size={15} />
        </Button>

        <button
          type="button"
          onClick={toggleChristmas}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition',
            christmas ? 'bg-accent/15 text-accent-strong' : 'text-muted hover:bg-hover hover:text-ink'
          )}
          aria-label="Christmas effect"
          title="Christmas effect"
        >
          <Snowflake size={14} />
        </button>

        <div className="mx-0.5 h-4 w-px bg-line" />

        <button
          type="button"
          onClick={() => window.devpocket?.window?.minimize()}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-ink"
          aria-label="Minimize"
          title="Minimize"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={() => window.devpocket?.window?.toggleMaximize()}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-ink"
          aria-label="Maximize"
          title="Maximize"
        >
          <Maximize2 size={13} />
        </button>
        <button
          type="button"
          onClick={() => window.devpocket?.window?.close()}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-red-500/20 hover:text-red-300"
          aria-label="Close"
          title="Close"
        >
          <X size={14} />
        </button>
      </div>
    </header>
  )
}
