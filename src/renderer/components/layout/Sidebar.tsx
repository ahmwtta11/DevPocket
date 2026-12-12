import { Link, NavLink } from 'react-router-dom'
import {
  ClockArrowUp,
  Code2,
  Info,
  LayoutDashboard,
  Library,
  Puzzle,
  Settings,
  ShoppingBag,
  Star,
  Target
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useAppVersion } from '@/stores/app-info'
import { usePreferences } from '@/stores/preferences'
import { categories, getToolsByCategory } from '@/data/tools'
import { Brand } from '@/components/BrandMark'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/tools', labelKey: 'nav.allTools', icon: Library, end: false },
  { to: '/studio', labelKey: 'nav.studio', icon: Code2, end: true, badgeKey: 'nav.studioNew' },
  { to: '/favorites', labelKey: 'nav.favorites', icon: Star, end: true },
  { to: '/tasks', labelKey: 'nav.tasks', icon: Target, end: true },
  { to: '/shop', labelKey: 'nav.shop', icon: ShoppingBag, end: true },
  { to: '/plugins', labelKey: 'nav.plugins', icon: Puzzle, end: true },
  { to: '/recent', labelKey: 'nav.recent', icon: ClockArrowUp, end: true },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, end: true },
  { to: '/about', labelKey: 'nav.about', icon: Info, end: true }
] as const

export function Sidebar({ className }: { className?: string }) {
  const { t } = useI18n()
  const version = useAppVersion()
  const favoriteCount = usePreferences((state) => state.favorites.length)

  return (
    <aside className={cn("flex h-full w-[232px] shrink-0 flex-col border-r border-line bg-surface/65 backdrop-blur-2xl", className)}>
      <div className="titlebar-drag flex h-12 shrink-0 items-center px-4">
        <Brand />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-3" aria-label={t('nav.workspace')}>
        <p className="mb-2 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted/70">
          {t('nav.workspace')}
        </p>
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'bg-card text-ink shadow-[0_1px_0_rgba(255,255,255,0.02)_inset] ring-1 ring-line'
                      : 'text-muted hover:bg-hover hover:text-ink'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
                    )}
                    <Icon
                      size={15}
                      strokeWidth={isActive ? 2 : 1.8}
                      className={isActive ? 'text-accent-strong' : 'text-muted group-hover:text-ink'}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                    {'badgeKey' in item && item.badgeKey && (
                      <span className="rounded-md border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-teal">
                        {t(item.badgeKey)}
                      </span>
                    )}
                    {item.to === '/favorites' && favoriteCount > 0 && (
                      <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] tabular-nums text-muted ring-1 ring-line">
                        {favoriteCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted/70">
            {t('nav.categories')}
          </p>
          <div className="space-y-0.5">
            {categories.map((category) => {
              const Icon = category.icon
              const count = getToolsByCategory(category.id).length
              return (
                <Link
                  key={category.id}
                  to={`/tools?category=${category.id}`}
                  className="group flex h-8 items-center gap-2 rounded-lg px-2.5 text-[12px] text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <Icon size={13} strokeWidth={1.8} className="shrink-0 text-muted/70 group-hover:text-accent-strong" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{t(category.nameKey)}</span>
                  <span className="font-mono text-[9.5px] tabular-nums text-muted/50">{count}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>

      <div className="shrink-0 space-y-3 border-t border-line px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-30" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal" />
          </span>
          <p className="text-[10px] leading-snug text-muted">{t('nav.privacy')}</p>
        </div>
        <div className="flex items-center justify-between text-[10px] text-muted/70">
          <span className="font-mono">{t('nav.version', { version })}</span>
          <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[9px]">WIN</span>
        </div>
      </div>
    </aside>
  )
}
