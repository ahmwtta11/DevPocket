import { useState } from 'react'
import { useGamification } from '@/stores/gamification'
import { patterns } from '@/data/patterns'
import { colorThemes } from '@/data/themes'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { Coins, Lock, Check } from 'lucide-react'

export function ShopPage() {
  const { t } = useI18n()
  const [tab, setTab] = useState<'patterns' | 'themes'>('patterns')
  const points = useGamification((s) => s.points)
  const ownedPatterns = useGamification((s) => s.ownedPatterns)
  const activePattern = useGamification((s) => s.activePattern)
  const buyPattern = useGamification((s) => s.buyPattern)
  const setActivePattern = useGamification((s) => s.setActivePattern)
  const ownedThemes = useGamification((s) => s.ownedThemes)
  const activeTheme = useGamification((s) => s.activeTheme)
  const buyTheme = useGamification((s) => s.buyTheme)
  const setActiveTheme = useGamification((s) => s.setActiveTheme)

  return (
    <div className="space-y-6">
      <PageHeader title={t('page.shop')} subtitle={t('page.shopSubtitle')} />

      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card/60 px-4 py-3">
        <Coins size={18} className="text-accent-strong" />
        <span className="text-[13px] text-muted">{t('tasks.points')}</span>
        <span className="ml-auto font-mono text-[18px] font-semibold tabular-nums text-ink">{points}</span>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('patterns')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
            tab === 'patterns' ? 'bg-card text-ink ring-1 ring-line' : 'text-muted hover:text-ink'
          )}
        >
          {t('shop.tabPatterns')}
        </button>
        <button
          onClick={() => setTab('themes')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
            tab === 'themes' ? 'bg-card text-ink ring-1 ring-line' : 'text-muted hover:text-ink'
          )}
        >
          {t('shop.tabThemes')}
        </button>
      </div>

      {tab === 'patterns' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {patterns.map((p) => {
            const owned = ownedPatterns.includes(p.id)
            const active = activePattern === p.id
            return (
              <div key={p.id} className="rounded-2xl border border-line bg-card/60 p-4">
                <div className={cn('mb-3 h-20 rounded-xl border border-line', p.previewClass)} />
                <h3 className="text-[14px] font-semibold text-ink">{t(p.nameKey)}</h3>
                <p className="mt-1 text-[12px] text-muted">{t(p.descKey)}</p>
                <div className="mt-3 flex items-center gap-2">
                  {!owned && (
                    <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                      <Lock size={12} /> {p.cost}
                    </span>
                  )}
                  {owned ? (
                    active ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-success">
                        <Check size={12} /> {t('shop.active')}
                      </span>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => setActivePattern(p.id)}>
                        {t('shop.activate')}
                      </Button>
                    )
                  ) : (
                    <Button
                      size="sm"
                      disabled={points < p.cost}
                      onClick={() => buyPattern(p.id, p.cost)}
                    >
                      {t('shop.buy')} · {p.cost}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'themes' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colorThemes.map((th) => {
            const owned = ownedThemes.includes(th.id)
            const active = activeTheme === th.id
            return (
              <div key={th.id} className="rounded-2xl border border-line bg-card/60 p-4">
                <div className="mb-3 h-20 rounded-xl border border-line" style={{ background: th.swatch }} />
                <h3 className="text-[14px] font-semibold text-ink">{t(th.nameKey)}</h3>
                <p className="mt-1 text-[12px] text-muted">{t(th.descKey)}</p>
                <div className="mt-3 flex items-center gap-2">
                  {!owned && (
                    <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                      <Lock size={12} /> {th.cost}
                    </span>
                  )}
                  {owned ? (
                    active ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-success">
                        <Check size={12} /> {t('shop.active')}
                      </span>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => setActiveTheme(th.id)}>
                        {t('shop.activate')}
                      </Button>
                    )
                  ) : (
                    <Button
                      size="sm"
                      disabled={points < th.cost}
                      onClick={() => buyTheme(th.id, th.cost)}
                    >
                      {t('shop.buy')} · {th.cost}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
