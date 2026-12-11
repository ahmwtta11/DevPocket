import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  ChevronRight,
  Database,
  Globe,
  Info,
  LockKeyhole,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  type LucideIcon
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences, type ThemePreference } from '@/stores/preferences'
import { useToastStore } from '@/stores/toast'
import { useAppInfo } from '@/stores/app-info'
import { cn } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/Button'

const themes: Array<{
  value: ThemePreference
  icon: LucideIcon
  titleKey: 'theme.dark' | 'theme.light' | 'theme.system'
  descriptionKey:
    | 'settings.appearance.darkDesc'
    | 'settings.appearance.lightDesc'
    | 'settings.appearance.systemDesc'
}> = [
  {
    value: 'dark',
    icon: Moon,
    titleKey: 'theme.dark',
    descriptionKey: 'settings.appearance.darkDesc'
  },
  {
    value: 'light',
    icon: Sun,
    titleKey: 'theme.light',
    descriptionKey: 'settings.appearance.lightDesc'
  },
  {
    value: 'system',
    icon: Monitor,
    titleKey: 'theme.system',
    descriptionKey: 'settings.appearance.systemDesc'
  }
]

function SectionCard({
  title,
  description,
  children,
  icon: Icon
}: {
  title: string
  description?: string
  children: ReactNode
  icon: LucideIcon
}) {
  return (
    <section className="dp-card p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent-strong ring-1 ring-accent/15">
          <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
          {description && (
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-muted">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

export function SettingsPage() {
  const { t, language } = useI18n()
  const theme = usePreferences((state) => state.theme)
  const setTheme = usePreferences((state) => state.setTheme)
  const setLanguage = usePreferences((state) => state.setLanguage)
  const resetPreferences = usePreferences((state) => state.resetPreferences)
  const addToast = useToastStore((state) => state.addToast)
  const info = useAppInfo((state) => state.info)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [updateState, setUpdateState] = useState<string>('idle')
  const [updateVersion, setUpdateVersion] = useState<string>('')
  const [updatePercent, setUpdatePercent] = useState<number>(0)
  const [updateMessage, setUpdateMessage] = useState<string>('')

  useEffect(() => {
    if (!window.devpocket?.onUpdateStatus) return undefined
    const unsubscribe = window.devpocket.onUpdateStatus((payload) => {
      const state = String(payload.state ?? 'idle')
      setUpdateState(state)
      if (payload.version) setUpdateVersion(String(payload.version))
      if (typeof payload.percent === 'number') setUpdatePercent(payload.percent)
      if (payload.message) setUpdateMessage(String(payload.message))
    })
    return unsubscribe
  }, [])

  const handleCheckUpdates = async () => {
    if (!info?.isPackaged) {
      addToast(t('settings.updates.dev'), 'info')
      return
    }
    setUpdateState('checking')
    setUpdateMessage('')
    try {
      await window.devpocket.checkForUpdates()
    } catch (error) {
      setUpdateState('error')
      setUpdateMessage(error instanceof Error ? error.message : String(error))
    }
  }

  const handleDownloadUpdate = async () => {
    try {
      await window.devpocket.downloadUpdate()
    } catch (error) {
      setUpdateState('error')
      setUpdateMessage(error instanceof Error ? error.message : String(error))
    }
  }

  const handleInstallUpdate = async () => {
    try {
      await window.devpocket.quitAndInstall()
    } catch (error) {
      setUpdateState('error')
      setUpdateMessage(error instanceof Error ? error.message : String(error))
    }
  }

  const handleReset = () => {
    resetPreferences()
    setConfirmOpen(false)
    addToast(t('toast.settingsReset'), 'success')
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="space-y-4">
        <SectionCard
          title={t('settings.appearance.title')}
          description={t('settings.appearance.desc')}
          icon={Moon}
        >
          <div className="grid gap-2.5 sm:grid-cols-3">
            {themes.map((option) => {
              const Icon = option.icon
              const active = theme === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  aria-pressed={active}
                  className={cn(
                    'group relative rounded-xl border p-3 text-left transition',
                    active
                      ? 'border-accent/45 bg-accent/7 ring-1 ring-accent/20'
                      : 'border-line bg-surface/60 hover:border-line-strong hover:bg-card-hover'
                  )}
                >
                  <div
                    className={cn(
                      'relative mb-3 h-[72px] overflow-hidden rounded-lg border p-2',
                      option.value === 'light'
                        ? 'light border-[#e1e4ec]'
                        : option.value === 'system'
                          ? 'border-line'
                          : 'border-line'
                    )}
                  >
                    {option.value === 'system' ? (
                      <>
                        <div className="light absolute inset-y-0 left-0 w-1/2 border-r border-line bg-canvas" />
                        <div className="absolute inset-y-0 right-0 w-1/2 bg-canvas" />
                      </>
                    ) : (
                      <div className="absolute inset-0 bg-canvas" />
                    )}
                    <div className="relative flex h-full gap-1.5">
                      <div className="h-full w-[18%] rounded bg-surface/90 ring-1 ring-line" />
                      <div className="flex flex-1 flex-col gap-1.5">
                        <div className="h-2.5 w-1/2 rounded-sm bg-card ring-1 ring-line" />
                        <div className="flex-1 rounded bg-card ring-1 ring-line">
                          <div className="m-1.5 h-1.5 w-2/3 rounded-sm bg-accent/35" />
                          <div className="mx-1.5 h-1.5 w-1/2 rounded-sm bg-line-strong" />
                          <div className="mx-1.5 mt-1 h-1.5 w-3/5 rounded-sm bg-line-strong" />
                        </div>
                      </div>
                    </div>
                    {option.value === 'system' && (
                      <Monitor
                        size={16}
                        className="absolute bottom-1.5 right-1.5 text-muted/60"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon
                      size={14}
                      className={active ? 'text-accent-strong' : 'text-muted'}
                      aria-hidden="true"
                    />
                    <span className="text-[12px] font-medium text-ink">{t(option.titleKey)}</span>
                    {active && (
                      <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-accent text-on-accent">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">
                    {t(option.descriptionKey)}
                  </p>
                </button>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard
          title={t('settings.language.title')}
          description={t('settings.language.desc')}
          icon={Globe}
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                { code: 'en' as const, label: 'English', sub: 'English (US)' },
                { code: 'tr' as const, label: 'Türkçe', sub: 'Türkçe (TR)' }
              ]
            ).map((option) => {
              const active = language === option.code
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => setLanguage(option.code)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition',
                    active
                      ? 'border-accent/45 bg-accent/7 ring-1 ring-accent/20'
                      : 'border-line bg-surface/60 hover:border-line-strong hover:bg-card-hover'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-lg font-mono text-[11px] font-semibold uppercase ring-1',
                      active
                        ? 'bg-accent/15 text-accent-strong ring-accent/20'
                        : 'bg-card text-muted ring-line'
                    )}
                  >
                    {option.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-ink">{option.label}</span>
                    <span className="mt-0.5 block text-[10px] text-muted">{option.sub}</span>
                  </span>
                  {active && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-on-accent">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard
          title={t('settings.privacy.title')}
          description={t('settings.privacy.desc')}
          icon={ShieldCheck}
        >
          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              { icon: LockKeyhole, label: t('settings.privacy.local') },
              { icon: ShieldCheck, label: t('settings.privacy.telemetry') },
              { icon: Database, label: t('settings.privacy.accounts') }
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/50 px-3 py-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal/10 text-teal ring-1 ring-teal/15">
                    <Icon size={13} aria-hidden="true" />
                  </span>
                  <p className="text-[11px] font-medium leading-snug text-ink">{item.label}</p>
                </div>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard
          title={t('settings.data.title')}
          description={t('settings.data.desc')}
          icon={Database}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-danger/10 text-danger ring-1 ring-danger/15">
                <RotateCcw size={14} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[12px] font-medium text-ink">{t('settings.reset')}</p>
                <p className="mt-0.5 text-[10px] text-muted">{t('settings.data.desc')}</p>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
              {t('settings.reset')}
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          title={t('settings.updates.title')}
          description={t('settings.updates.desc')}
          icon={Monitor}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent-strong ring-1 ring-accent/15">
                <Monitor size={14} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[12px] font-medium text-ink">
                  {updateState === 'checking' && t('settings.updates.checking')}
                  {updateState === 'available' && t('settings.updates.available', { version: updateVersion })}
                  {updateState === 'not-available' && t('settings.updates.notAvailable')}
                  {updateState === 'downloading' && t('settings.updates.downloading', { percent: updatePercent })}
                  {updateState === 'downloaded' && t('settings.updates.ready')}
                  {updateState === 'error' && (updateMessage || t('settings.updates.error'))}
                  {(updateState === 'idle' || updateState === '') && t('settings.updates.desc')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {updateState === 'available' && (
                <Button variant="secondary" size="sm" onClick={() => void handleDownloadUpdate()}>
                  {t('common.download')}
                </Button>
              )}
              {updateState === 'downloaded' && (
                <Button variant="primary" size="sm" onClick={() => void handleInstallUpdate()}>
                  {t('settings.updates.install')}
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleCheckUpdates()}
                disabled={updateState === 'checking' || updateState === 'downloading'}
              >
                {t('settings.updates.check')}
              </Button>
            </div>
          </div>
        </SectionCard>

        <Link
          to="/about"
          className="group flex items-center gap-3 rounded-2xl border border-line bg-card p-4 transition hover:border-line-strong hover:bg-card-hover"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent-strong ring-1 ring-accent/15">
            <Info size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-ink">{t('settings.aboutApp')}</p>
            <p className="mt-0.5 text-[10px] text-muted">
              {t('settings.version', { version: info?.version ?? '1.0.0' })}
              {info?.electronVersion && info.electronVersion !== '—'
                ? ` · ${t('settings.runtime', { version: info.electronVersion })}`
                : ''}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-ink"
          />
        </Link>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('settings.resetTitle')}
        description={t('settings.resetDesc')}
        confirmLabel={t('settings.resetConfirm')}
        onConfirm={handleReset}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
