import { plugins } from '@/data/plugins'
import { useGamification } from '@/stores/gamification'
import { PageHeader } from '@/components/PageHeader'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { Puzzle } from 'lucide-react'

export function PluginsPage() {
  const { t } = useI18n()
  const pluginStates = useGamification((s) => s.pluginStates)
  const togglePlugin = useGamification((s) => s.togglePlugin)

  return (
    <div className="space-y-6">
      <PageHeader title={t('page.plugins')} subtitle={t('page.pluginsSubtitle')} />
      <div className="grid gap-3">
        {plugins.map((pl) => {
          const enabled = !!pluginStates[pl.id]
          return (
            <div key={pl.id} className="flex items-center gap-4 rounded-2xl border border-line bg-card/60 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface ring-1 ring-line">
                <Puzzle size={18} className="text-accent-strong" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] font-semibold text-ink">{t(pl.nameKey)}</h3>
                <p className="mt-1 text-[12.5px] text-muted">{t(pl.descKey)}</p>
              </div>
              <button
                onClick={() => togglePlugin(pl.id)}
                className={cn(
                  'relative h-6 w-11 rounded-full transition-colors',
                  enabled ? 'bg-accent' : 'bg-surface ring-1 ring-line'
                )}
                aria-pressed={enabled}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform',
                    enabled ? 'translate-x-5' : 'translate-x-0.5'
                  )}
                />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
