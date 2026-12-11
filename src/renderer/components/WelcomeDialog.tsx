import { ArrowRight, Command, LockKeyhole, Sparkles, X } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'
import { Button } from './ui/Button'
import { Modal } from './ui/Modal'

export function WelcomeDialog() {
  const { t, language } = useI18n()
  const firstLaunchDone = usePreferences((state) => state.firstLaunchDone)
  const setFirstLaunchDone = usePreferences((state) => state.setFirstLaunchDone)
  const setLanguage = usePreferences((state) => state.setLanguage)
  const isWebDemo =
    typeof window !== 'undefined' &&
    !window.devpocket &&
    new URLSearchParams(window.location.search).get('demo') === '1'

  if (isWebDemo) return null

  const features = [
    { icon: LockKeyhole, title: t('welcome.localTitle'), desc: t('welcome.localDesc') },
    { icon: Command, title: t('welcome.fastTitle'), desc: t('welcome.fastDesc') },
    { icon: Sparkles, title: t('welcome.focusedTitle'), desc: t('welcome.focusedDesc') }
  ]

  return (
    <Modal
      open={!firstLaunchDone}
      onClose={setFirstLaunchDone}
      ariaLabel={t('welcome.title')}
      hideHeader
      hideClose
      className="max-w-[720px]"
    >
      <div className="relative overflow-hidden">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BrandMark size={42} />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
                  {t('welcome.badge')}
                </p>
                <p className="text-[13px] font-semibold tracking-[-0.02em] text-ink">DevPocket</p>
              </div>
            </div>
            <button
              type="button"
              onClick={setFirstLaunchDone}
              aria-label={t('common.close')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>

          <h1 className="mt-8 max-w-lg text-[30px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[36px]">
            {t('welcome.title')}
          </h1>
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted sm:text-sm">
            {t('welcome.subtitle')}
          </p>

          <div className="mt-7 grid gap-2.5 sm:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="animate-fade-up rounded-xl border border-line bg-card/70 p-3.5 backdrop-blur-sm"
                  style={{ animationDelay: `${80 + index * 60}ms` }}
                >
                  <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent-strong">
                    <Icon size={15} aria-hidden="true" />
                  </div>
                  <p className="text-[12px] font-medium text-ink">{feature.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{feature.desc}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-7 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {t('welcome.language')}
              </p>
              <div className="inline-flex rounded-lg border border-line bg-surface p-1">
                {(['en', 'tr'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={cn(
                      'h-7 rounded-md px-3 text-[11px] font-medium transition',
                      language === code
                        ? 'bg-card text-ink shadow-sm ring-1 ring-line'
                        : 'text-muted hover:text-ink'
                    )}
                  >
                    {code === 'en' ? 'English' : 'Türkçe'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <Button size="lg" variant="primary" onClick={setFirstLaunchDone}>
                {t('welcome.start')}
                <ArrowRight size={15} />
              </Button>
              <p className="text-[10px] text-muted">{t('welcome.shortcutHint')}</p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
