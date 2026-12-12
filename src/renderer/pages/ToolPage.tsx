import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, LockKeyhole, Star } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useToastStore } from '@/stores/toast'
import { categories, getToolById, tools } from '@/data/tools'
import { accentStyles } from '@/types'
import { cn } from '@/lib/utils'
import { WEB_DEMO } from '@/lib/demo'
import { ShortcutKeys } from '@/components/Kbd'
import { Button } from '@/components/ui/Button'
import { toolComponents } from '@/tools'
import { NotFoundPage } from './NotFoundPage'

export function ToolPage() {
  const { toolId } = useParams()
  const { t } = useI18n()
  const tool = getToolById(toolId)
  const favorite = usePreferences((state) =>
    tool ? state.favorites.includes(tool.id) : false
  )
  const toggleFavorite = usePreferences((state) => state.toggleFavorite)
  const recordToolUse = usePreferences((state) => state.recordToolUse)
  const addToast = useToastStore((state) => state.addToast)
  const recordedTool = useRef<string | null>(null)

  useEffect(() => {
    if (!tool) return undefined
    document.title = `${t(tool.nameKey)} · DevPocket`
    if (recordedTool.current !== tool.id) {
      recordedTool.current = tool.id
      recordToolUse(tool.id)
    }
    return () => {
      document.title = 'DevPocket'
    }
  }, [recordToolUse, t, tool])

  if (!tool) return <NotFoundPage />

  const ToolComponent = toolComponents[tool.id]
  const accent = accentStyles[tool.accent] ?? accentStyles.violet
  const category = categories.find((item) => item.id === tool.category)
  const Icon = tool.icon
  const related = tools
    .filter((entry) => entry.category === tool.category && entry.id !== tool.id)
    .slice(0, 4)

  const handleFavorite = () => {
    const added = toggleFavorite(tool.id)
    addToast(t(added ? 'toast.favoriteAdded' : 'toast.favoriteRemoved'), 'success')
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={cn(
              'flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl ring-1 shadow-[0_10px_30px_rgba(0,0,0,0.1)]',
              accent.icon
            )}
          >
            <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                to="/tools"
                className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.13em] text-muted/70 transition hover:text-ink"
              >
                <ArrowLeft size={9} />
                {category ? t(category.nameKey) : t('nav.allTools')}
              </Link>
              <span className="text-muted/25">·</span>
              <span className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.1em] text-teal">
                <LockKeyhole size={8} />
                {t('common.local')}
              </span>
              {tool.shortcut && (
                <>
                  <span className="text-muted/25">·</span>
                  <ShortcutKeys
                    shortcut={tool.shortcut}
                    className="[&_kbd]:h-[16px] [&_kbd]:min-w-[16px] [&_kbd]:px-1 [&_kbd]:text-[8px]"
                  />
                </>
              )}
            </div>
            <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.04em] text-ink sm:text-[30px]">
              {t(tool.nameKey)}
            </h1>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
              {t(tool.descriptionKey)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 pl-[66px] lg:pl-0">
          <Button
            variant={favorite ? 'subtle' : 'secondary'}
            size="sm"
            onClick={handleFavorite}
            aria-pressed={favorite}
          >
            <Star
              size={13}
              fill={favorite ? 'currentColor' : 'none'}
              className={favorite ? 'text-warning' : undefined}
            />
            {t(favorite ? 'common.removeFavorite' : 'common.addFavorite')}
          </Button>
          <span className="hidden items-center gap-1.5 rounded-lg border border-line bg-card px-2 py-1.5 text-[9px] text-muted sm:flex">
            <Heart size={10} className="text-accent-strong" />
            {t('common.localOnly')}
          </span>
        </div>
      </div>

      {WEB_DEMO ? (
        <div className="dp-card flex flex-col items-center gap-3 p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-muted ring-1 ring-line">
            <LockKeyhole size={22} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">
            {t('demo.lockedTitle')}
          </h2>
          <p className="max-w-md text-[12.5px] leading-relaxed text-muted">
            {t('demo.lockedDesc')}
          </p>
          <a
            href="https://devpocket1-eta.vercel.app/#dl"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex h-9 items-center rounded-lg bg-ink px-4 text-[12.5px] font-medium text-canvas transition hover:opacity-90"
          >
            {t('demo.download')}
          </a>
        </div>
      ) : ToolComponent ? (
        <ToolComponent />
      ) : (
        <div className="dp-card p-8 text-center text-sm text-muted">{t('notFound.desc')}</div>
      )}

      {related.length > 0 && (
        <section className="mt-6 border-t border-line pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t('nav.categories')} · {category ? t(category.nameKey) : ''}
            </h2>
            <Link
              to={`/tools?category=${tool.category}`}
              className="text-[10px] font-medium text-muted transition hover:text-ink"
            >
              {t('common.viewAll')}
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {related.map((entry) => {
              const RelatedIcon = entry.icon
              return (
                <Link
                  key={entry.id}
                  to={entry.path}
                  className="group flex items-center gap-2 rounded-xl border border-line bg-card px-2.5 py-2 transition hover:-translate-y-0.5 hover:border-line-strong"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent-strong ring-1 ring-accent/15">
                    <RelatedIcon size={13} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-medium text-ink">{t(entry.nameKey)}</span>
                    <span className="block truncate text-[10px] text-muted">{t(entry.descriptionKey)}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
