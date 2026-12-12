import { Link } from 'react-router-dom'
import { LockKeyhole, Star } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useToastStore } from '@/stores/toast'
import { categories, type ToolDefinition } from '@/data/tools'
import { accentStyles } from '@/types'
import { cn } from '@/lib/utils'
import { WEB_DEMO } from '@/lib/demo'

interface ToolCardProps {
  tool: ToolDefinition
  compact?: boolean
  showCategory?: boolean
}

export function ToolCard({ tool, compact = false, showCategory = true }: ToolCardProps) {
  const { t } = useI18n()
  const favorite = usePreferences((state) => state.favorites.includes(tool.id))
  const toggleFavorite = usePreferences((state) => state.toggleFavorite)
  const addToast = useToastStore((state) => state.addToast)
  const accent = accentStyles[tool.accent] ?? accentStyles.violet
  const Icon = tool.icon

  const handleFavorite = () => {
    const added = toggleFavorite(tool.id)
    addToast(t(added ? 'toast.favoriteAdded' : 'toast.favoriteRemoved'), 'success')
  }

  return (
    <div
      className={cn(
        'group relative rounded-2xl border border-line bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-card-hover',
        accent.border,
        accent.glow,
        compact ? 'p-3' : 'p-4'
      )}
    >
      <Link to={tool.path} className="flex h-full min-w-0 gap-3 pr-7">
        <span
          className={cn(
            'flex shrink-0 items-center justify-center rounded-xl ring-1',
            accent.icon,
            compact ? 'h-9 w-9' : 'h-10 w-10'
          )}
        >
          <Icon size={compact ? 17 : 18} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'block truncate font-medium tracking-[-0.015em] text-ink transition-colors',
              compact ? 'text-[13px]' : 'text-sm'
            )}
          >
            {t(tool.nameKey)}
          </span>
          {!compact && showCategory && (
            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.09em] text-muted/80">
              {t(categories.find((category) => category.id === tool.category)?.nameKey ?? 'category.data')}
            </span>
          )}
          <span
            className={cn(
              'mt-1 block text-xs leading-relaxed text-muted',
              compact && 'line-clamp-1'
            )}
          >
            {t(tool.descriptionKey)}
          </span>
        </span>
      </Link>
      {WEB_DEMO ? (
        <span
          title={t('demo.lockedBadge')}
          aria-label={t('demo.lockedBadge')}
          className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-muted/50"
        >
          <LockKeyhole size={13} aria-hidden="true" />
        </span>
      ) : (
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={t(favorite ? 'common.removeFavorite' : 'common.addFavorite')}
          aria-pressed={favorite}
          title={t(favorite ? 'common.removeFavorite' : 'common.addFavorite')}
          className={cn(
            'absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg transition-all',
            favorite
              ? 'text-warning hover:bg-warning/10'
              : 'text-muted/40 hover:bg-hover hover:text-ink'
          )}
        >
          <Star size={14} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function ToolLinkRow({ tool }: { tool: ToolDefinition }) {
  const { t } = useI18n()
  const accent = accentStyles[tool.accent] ?? accentStyles.violet
  const Icon = tool.icon
  return (
    <Link
      to={tool.path}
      className="group flex items-center gap-3 rounded-xl border border-transparent px-2.5 py-2.5 transition hover:border-line hover:bg-card"
    >
      <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg ring-1', accent.icon)}>
        <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-ink">{t(tool.nameKey)}</span>
        <span className="mt-0.5 block truncate text-[11px] text-muted">{t(tool.descriptionKey)}</span>
      </span>
      {WEB_DEMO ? (
        <span
          title={t('demo.lockedBadge')}
          aria-label={t('demo.lockedBadge')}
          className="text-muted/50"
        >
          <LockKeyhole size={12} aria-hidden="true" />
        </span>
      ) : (
        <span className="text-[10px] text-muted/50 transition group-hover:text-accent-strong">↗</span>
      )}
    </Link>
  )
}
