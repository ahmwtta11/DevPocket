import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Command,
  Keyboard,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  Star
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'
import { categories, getToolsByCategory, tools } from '@/data/tools'
import { accentStyles } from '@/types'
import { cn, formatNumber, formatRelativeTime, getGreetingKey } from '@/lib/utils'
import { Kbd } from '@/components/Kbd'
import { ToolCard, ToolLinkRow } from '@/components/ToolCard'
import { EmptyState } from '@/components/EmptyState'

const categoryAccents = ['violet', 'rose', 'teal', 'amber', 'blue', 'cyan', 'violet', 'teal', 'blue', 'amber', 'rose'] as const

const shortcuts = [
  { keys: 'Ctrl+K', labelKey: 'shortcut.openSearch' },
  { keys: 'Ctrl+1', labelKey: 'shortcut.dashboard' },
  { keys: 'Ctrl+Shift+J', labelKey: 'shortcut.json' },
  { keys: 'Ctrl+Shift+B', labelKey: 'shortcut.base64' },
  { keys: 'Ctrl+Shift+U', labelKey: 'shortcut.uuid' },
  { keys: 'Ctrl+Shift+C', labelKey: 'shortcut.color' },
  { keys: 'Esc', labelKey: 'shortcut.dialog' }
] as const

export function DashboardPage() {
  const { t, language } = useI18n()
  const openCommand = useUiStore((state) => state.openCommand)
  const recent = usePreferences((state) => state.recent)
  const favorites = usePreferences((state) => state.favorites)
  const useCounts = usePreferences((state) => state.useCounts)

  const frequentTools = useMemo(() => {
    const ranked = [...tools]
      .filter((tool) => (useCounts[tool.id] ?? 0) > 0)
      .sort((a, b) => (useCounts[b.id] ?? 0) - (useCounts[a.id] ?? 0))
    if (ranked.length > 0) return ranked.slice(0, 8)
    const recentIds = recent.map((item) => item.id)
    return tools.filter((tool) => recentIds.includes(tool.id)).slice(0, 8)
  }, [recent, useCounts])

  const recentTools = useMemo(
    () =>
      recent
        .map((item) => ({ tool: tools.find((tool) => tool.id === item.id), at: item.at }))
        .filter(
          (entry): entry is { tool: (typeof tools)[number]; at: number } => Boolean(entry.tool)
        )
        .slice(0, 5),
    [recent]
  )

  const favoriteTools = useMemo(
    () => favorites.map((id) => tools.find((tool) => tool.id === id)).filter(Boolean).slice(0, 5),
    [favorites]
  )

  const totalUses = Object.values(useCounts).reduce((sum, count) => sum + count, 0)

  return (
    <div className="space-y-7">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-line bg-card shadow-[0_20px_70px_rgba(0,0,0,0.12)]"
      >
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -left-24 -top-40 h-[420px] w-[420px] rounded-full bg-accent/12 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-48 right-0 h-[380px] w-[420px] rounded-full bg-teal/8 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid gap-8 p-6 sm:p-8 xl:grid-cols-[minmax(0,1fr)_310px] xl:p-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/8 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.15em] text-accent-strong">
                <Sparkles size={10} aria-hidden="true" />
                {t('dashboard.eyebrow')}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] text-muted">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-40" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal" />
                </span>
                {t('common.localOnly')}
              </span>
            </div>

            <p className="mt-6 text-[12px] font-medium text-muted">
              {t(getGreetingKey())} ·{' '}
              {new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
                weekday: 'long',
                day: 'numeric',
                month: 'long'
              }).format(new Date())}
            </p>

            <h1 className="mt-2 max-w-2xl text-[34px] font-semibold leading-[1.04] tracking-[-0.05em] text-ink sm:text-[44px]">
              {t('dashboard.heroTitle')}
              <br />
              <span className="bg-gradient-to-r from-accent-strong via-[#B7AEFF] to-teal bg-clip-text text-transparent">
                {t('dashboard.heroAccent')}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-muted sm:text-sm">
              {t('dashboard.heroSubtitle')}
            </p>

            <button
              type="button"
              onClick={openCommand}
              className="group mt-7 flex h-12 w-full max-w-xl items-center gap-3 rounded-xl border border-line-strong bg-surface/80 px-3.5 text-left shadow-[0_10px_30px_rgba(0,0,0,0.08)] transition hover:border-accent/35 hover:bg-card"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent-strong">
                <Search size={14} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] text-muted">
                {t('dashboard.searchPlaceholder')}
              </span>
              <span className="hidden items-center gap-1.5 text-[10px] text-muted sm:flex">
                {t('dashboard.searchHint')}
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
              <ArrowRight
                size={15}
                className="shrink-0 text-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong"
                aria-hidden="true"
              />
            </button>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              {tools.slice(0, 5).map((tool) => (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="rounded-lg border border-line bg-surface/60 px-2.5 py-1.5 text-[10px] font-medium text-muted transition hover:border-line-strong hover:bg-card hover:text-ink"
                >
                  {t(tool.nameKey)}
                </Link>
              ))}
              <Link
                to="/tools"
                className="inline-flex items-center gap-1 px-1 text-[10px] font-medium text-accent-strong hover:underline"
              >
                {t('dashboard.viewAll')}
                <ChevronRight size={11} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 self-end xl:grid-cols-1 xl:self-center">
            {[
              { value: String(tools.length), label: t('dashboard.stat.tools'), icon: Command },
              {
                value: t('dashboard.stat.localValue'),
                label: t('dashboard.stat.local'),
                icon: ShieldCheck
              },
              {
                value: t('dashboard.stat.accountsValue'),
                label: t('dashboard.stat.accounts'),
                icon: LockKeyhole
              }
            ].map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="rounded-xl border border-line bg-surface/55 px-3.5 py-3 backdrop-blur-sm xl:flex xl:items-center xl:gap-3 xl:px-4 xl:py-3.5"
                >
                  <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-card text-accent-strong ring-1 ring-line xl:mb-0">
                    <Icon size={13} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-none tracking-[-0.03em] text-ink xl:text-xl">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[9px] font-medium uppercase leading-tight tracking-[0.08em] text-muted">
                      {stat.label}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/35 px-6 py-3 sm:px-8 xl:px-10">
          <p className="flex items-center gap-2 text-[10px] text-muted">
            <LockKeyhole size={11} className="text-teal" aria-hidden="true" />
            {t('dashboard.offline')}
          </p>
          <p className="flex items-center gap-2 text-[10px] text-muted">
            {totalUses > 0
              ? t('dashboard.frequentSubtitle')
              : t('dashboard.shortcutHint')}
            <Kbd className="h-[18px] px-1 text-[9px]">Esc</Kbd>
          </p>
        </div>
      </motion.section>

      <section>
        <div className="mb-3.5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.025em] text-ink">
              {frequentTools.length > 0
                ? t('dashboard.frequentTitle')
                : t('dashboard.quickTools')}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {frequentTools.length > 0
                ? t('dashboard.frequentSubtitle')
                : t('dashboard.discover')}
            </p>
          </div>
          <Link
            to="/tools"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted transition hover:text-ink"
          >
            {t('dashboard.viewAll')}
            <ArrowRight size={12} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 2xl:grid-cols-4">
          {(frequentTools.length > 0 ? frequentTools : tools.slice(0, 8)).map((tool) => (
            <ToolCard key={tool.id} tool={tool} compact />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3.5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.025em] text-ink">
              {t('dashboard.categoriesTitle')}
            </h2>
            <p className="mt-1 text-xs text-muted">{t('dashboard.categoriesSubtitle')}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category, index) => {
            const Icon = category.icon
            const accent = accentStyles[categoryAccents[index] ?? 'violet'] ?? accentStyles.violet
            const count = getToolsByCategory(category.id).length
            return (
              <Link
                key={category.id}
                to={`/tools?category=${category.id}`}
                className={cn(
                  'group rounded-2xl border border-line bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-card-hover',
                  accent.border,
                  accent.glow
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl ring-1',
                      accent.icon
                    )}
                  >
                    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted">
                    {count} {t('common.tools')}
                    <ChevronRight
                      size={11}
                      className="text-muted/40 transition group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </span>
                </div>
                <p className="mt-3.5 text-[13px] font-medium text-ink">{t(category.nameKey)}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  {t(category.descriptionKey)}
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="dp-card p-4 sm:p-5 xl:col-span-1">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <Clock3 size={14} className="text-accent-strong" aria-hidden="true" />
                {t('dashboard.recentTitle')}
              </h2>
              <p className="mt-1 text-[11px] text-muted">{t('dashboard.recentSubtitle')}</p>
            </div>
            <Link
              to="/recent"
              className="text-[10px] font-medium text-muted transition hover:text-ink"
            >
              {t('dashboard.viewAll')}
            </Link>
          </div>
          {recentTools.length > 0 ? (
            <div className="space-y-0.5">
              {recentTools.map(({ tool, at }) => (
                <div key={tool.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <ToolLinkRow tool={tool} />
                  </div>
                  <span className="shrink-0 pr-1 text-[9px] text-muted/70">
                    {formatRelativeTime(at, language)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Clock3}
              title={t('dashboard.recentEmpty')}
              description={t('dashboard.recentEmptyDesc')}
              compact
            />
          )}
        </section>

        <section className="dp-card p-4 sm:p-5 xl:col-span-1">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <Star size={14} className="text-warning" aria-hidden="true" />
                {t('dashboard.favoritesTitle')}
              </h2>
              <p className="mt-1 text-[11px] text-muted">{t('dashboard.favoritesSubtitle')}</p>
            </div>
            <Link
              to="/favorites"
              className="text-[10px] font-medium text-muted transition hover:text-ink"
            >
              {t('dashboard.viewAll')}
            </Link>
          </div>
          {favoriteTools.length > 0 ? (
            <div className="space-y-0.5">
              {favoriteTools.map((tool) =>
                tool ? <ToolLinkRow key={tool.id} tool={tool} /> : null
              )}
            </div>
          ) : (
            <EmptyState
              icon={Star}
              title={t('dashboard.favoritesEmpty')}
              description={t('dashboard.favoritesEmptyDesc')}
              compact
            />
          )}
        </section>

        <section className="dp-card p-4 sm:p-5 xl:col-span-1">
          <div className="mb-3">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Keyboard size={14} className="text-teal" aria-hidden="true" />
              {t('dashboard.shortcutsTitle')}
            </h2>
            <p className="mt-1 text-[11px] text-muted">{t('dashboard.shortcutsSubtitle')}</p>
          </div>
          <ul className="space-y-2">
            {shortcuts.slice(0, 6).map((shortcut) => (
              <li key={shortcut.keys} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-[11px] text-muted">
                  {t(shortcut.labelKey)}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.split('+').map((key) => (
                    <Kbd key={key} className="h-[19px] min-w-[19px] px-1 text-[9px]">
                      {key}
                    </Kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-line pt-3 text-[9px] leading-relaxed text-muted/70">
            {t('shortcut.dialog')} · {t('shortcut.navigate')}
          </p>
        </section>
      </div>

      <p className="flex items-center justify-center gap-2 pb-2 pt-1 text-[10px] text-muted/60">
        <Command size={11} aria-hidden="true" />
        {t('dashboard.shortcutHint')} · {formatNumber(tools.length, language)} {t('common.tools')}
      </p>
    </div>
  )
}
