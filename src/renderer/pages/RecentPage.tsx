import { Link } from 'react-router-dom'
import { Clock3, Trash } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useToastStore } from '@/stores/toast'
import { tools } from '@/data/tools'
import { accentStyles } from '@/types'
import { cn, formatRelativeTime } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/components/ui/buttonStyles'

const MAX_VISIBLE_COUNT = 99

export function RecentPage() {
  const { t, language } = useI18n()
  const recent = usePreferences((state) => state.recent)
  const useCounts = usePreferences((state) => state.useCounts)
  const clearRecent = usePreferences((state) => state.clearRecent)
  const addToast = useToastStore((state) => state.addToast)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const entries = recent
    .map((item) => ({ at: item.at, tool: tools.find((tool) => tool.id === item.id) }))
    .filter((entry): entry is { at: number; tool: (typeof tools)[number] } => Boolean(entry.tool))

  const handleClear = () => {
    clearRecent()
    setConfirmOpen(false)
    addToast(t('toast.recentCleared'), 'success')
  }

  return (
    <div>
      <PageHeader
        title={t('recent.title')}
        subtitle={t('recent.subtitle')}
        actions={
          entries.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
              <Trash size={13} />
              {t('recent.clear')}
            </Button>
          ) : undefined
        }
      />

      {entries.length > 0 ? (
        <div className="dp-card overflow-hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_100px_90px] items-center gap-3 border-b border-line bg-surface/50 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.13em] text-muted/70 sm:grid-cols-[minmax(0,1fr)_140px_110px] sm:px-5">
            <span>{t('command.tools')}</span>
            <span>{t('dashboard.recentTitle')}</span>
            <span className="text-right">{t('dashboard.frequentTitle')}</span>
          </div>
          <div className="divide-y divide-line">
            {entries.map(({ tool, at }, index) => {
              const accent = accentStyles[tool.accent] ?? accentStyles.violet
              const Icon = tool.icon
              const count = useCounts[tool.id] ?? 0
              return (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="group grid grid-cols-[minmax(0,1fr)_100px_90px] items-center gap-3 px-4 py-3 transition hover:bg-hover sm:grid-cols-[minmax(0,1fr)_140px_110px] sm:px-5"
                  style={{
                    animationDelay: `${Math.min(index * 25, 200)}ms`
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1',
                        accent.icon
                      )}
                    >
                      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ink">{t(tool.nameKey)}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {t(tool.descriptionKey)}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-muted">{formatRelativeTime(at, language)}</span>
                  <span className="text-right">
                    <span className="inline-flex items-center rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] tabular-nums text-muted">
                      {Math.min(count, MAX_VISIBLE_COUNT)}
                      {count > MAX_VISIBLE_COUNT ? '+' : ''}
                    </span>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Clock3}
          title={t('recent.empty')}
          description={t('recent.emptyDesc')}
          action={
            <Link to="/tools" className={buttonStyles({ variant: 'primary', size: 'md' })}>
              {t('favorites.browse')}
            </Link>
          }
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('recent.clearTitle')}
        description={t('recent.clearDesc')}
        confirmLabel={t('recent.clear')}
        onConfirm={handleClear}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
