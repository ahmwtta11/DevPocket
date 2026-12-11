import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Sparkles, X } from 'lucide-react'
import { useI18n } from '@/i18n'
import { categories, getToolSearchFields, getToolsByCategory, tools, type ToolCategory } from '@/data/tools'
import { searchItems } from '@/lib/search'
import { PageHeader } from '@/components/PageHeader'
import { ToolCard } from '@/components/ToolCard'
import { EmptyState } from '@/components/EmptyState'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import { Kbd } from '@/components/Kbd'

export function AllToolsPage() {
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')

  const rawCategory = searchParams.get('category')
  const activeCategory = categories.some((category) => category.id === rawCategory)
    ? (rawCategory as ToolCategory)
    : 'all'

  const filtered = useMemo(() => {
    const byCategory =
      activeCategory === 'all'
        ? tools
        : tools.filter((tool) => tool.category === activeCategory)
    if (!query.trim()) return byCategory
    return searchItems(byCategory, query, (tool) => getToolSearchFields(tool, t))
  }, [activeCategory, query, t])

  const selectCategory = (category: ToolCategory | 'all') => {
    if (category === 'all') setSearchParams({})
    else setSearchParams({ category })
  }

  return (
    <div>
      <PageHeader
        title={t('allTools.title')}
        subtitle={t('allTools.subtitle')}
        eyebrow={`${tools.length} ${t('common.tools')} · ${t('common.localOnly')}`}
        actions={
          <div className="hidden items-center gap-2 text-[10px] text-muted lg:flex">
            <span>{t('shortcut.openSearch')}</span>
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </div>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className={cn(
              'h-8 rounded-lg border px-3 text-[11px] font-medium transition',
              activeCategory === 'all'
                ? 'border-accent/25 bg-accent/10 text-accent-strong'
                : 'border-line bg-card text-muted hover:border-line-strong hover:text-ink'
            )}
          >
            {t('allTools.allCategories')}
          </button>
          {categories.map((category) => {
            const active = activeCategory === category.id
            const Icon = category.icon
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => selectCategory(category.id)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition',
                  active
                    ? 'border-accent/25 bg-accent/10 text-accent-strong'
                    : 'border-line bg-card text-muted hover:border-line-strong hover:text-ink'
                )}
              >
                <Icon size={12} aria-hidden="true" />
                {t(category.nameKey)}
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:max-w-[280px]">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('allTools.searchPlaceholder')}
            aria-label={t('allTools.searchPlaceholder')}
            className="h-9 pl-9 pr-8 text-[12px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('common.clear')}
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-muted transition hover:bg-hover hover:text-ink"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted/70">
          {t('allTools.resultCount', { count: filtered.length })}
        </p>
        <span className="text-[10px] text-muted/60">{t('dashboard.offline')}</span>
      </div>

      {filtered.length > 0 ? (
        activeCategory === 'all' && !query.trim() ? (
          <div className="space-y-7">
            {categories.map((category) => {
              const items = getToolsByCategory(category.id)
              if (items.length === 0) return null
              const Icon = category.icon
              return (
                <section key={category.id}>
                  <div className="mb-2.5 flex items-end justify-between gap-3 border-b border-line pb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10 text-accent-strong ring-1 ring-accent/15">
                        <Icon size={13} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[13px] font-semibold text-ink">{t(category.nameKey)}</h2>
                        <p className="truncate text-[10.5px] text-muted">{t(category.descriptionKey)}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted/60">{items.length}</span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {items.map((tool) => (
                      <ToolCard key={tool.id} tool={tool} compact />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((tool, index) => (
              <div
                key={tool.id}
                className="animate-fade-up"
                style={{ animationDelay: `${Math.min(index * 25, 200)}ms` }}
              >
                <ToolCard tool={tool} />
              </div>
            ))}
          </div>
        )
      ) : (
        <EmptyState
          icon={Search}
          title={t('allTools.noResults')}
          description={t('allTools.noResultsDesc')}
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('')
                selectCategory('all')
              }}
              className="text-xs font-medium text-accent-strong hover:underline"
            >
              {t('allTools.allCategories')}
            </button>
          }
        />
      )}

      <div className="mt-8 flex items-center justify-center gap-2 rounded-xl border border-dashed border-line py-4 text-[10px] text-muted/60">
        <Sparkles size={12} />
        {t('allTools.more')}
      </div>
    </div>
  )
}
