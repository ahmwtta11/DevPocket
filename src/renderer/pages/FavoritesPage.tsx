import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { tools } from '@/data/tools'
import { PageHeader } from '@/components/PageHeader'
import { ToolCard } from '@/components/ToolCard'
import { EmptyState } from '@/components/EmptyState'
import { buttonStyles } from '@/components/ui/buttonStyles'

export function FavoritesPage() {
  const { t } = useI18n()
  const favorites = usePreferences((state) => state.favorites)
  const favoriteTools = favorites
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is (typeof tools)[number] => Boolean(tool))

  return (
    <div>
      <PageHeader
        title={t('favorites.title')}
        subtitle={t('favorites.subtitle')}
        eyebrow={`${favoriteTools.length} ${t('common.tools')} · ${t('common.localOnly')}`}
      />

      {favoriteTools.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {favoriteTools.map((tool, index) => (
            <div
              key={tool.id}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 30}ms` }}
            >
              <ToolCard tool={tool} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Star}
          title={t('favorites.empty')}
          description={t('favorites.emptyDesc')}
          action={
            <Link to="/tools" className={buttonStyles({ variant: 'primary', size: 'md' })}>
              {t('favorites.browse')}
            </Link>
          }
        />
      )}
    </div>
  )
}
