import {
  CodeXml,
  FileText,
  Globe,
  Keyboard,
  LockKeyhole,
  ShieldCheck,
  Sparkles
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useAppInfo } from '@/stores/app-info'
import { tools } from '@/data/tools'
import { BrandMark } from '@/components/BrandMark'
import brandBannerUrl from '@/assets/brand-banner.png'
import { Kbd } from '@/components/Kbd'
import { cn } from '@/lib/utils'

const shortcuts = [
  { keys: 'Ctrl+K', labelKey: 'shortcut.openSearch' },
  { keys: 'Ctrl+1', labelKey: 'shortcut.dashboard' },
  { keys: 'Ctrl+Shift+J', labelKey: 'shortcut.json' },
  { keys: 'Ctrl+Shift+B', labelKey: 'shortcut.base64' },
  { keys: 'Ctrl+Shift+U', labelKey: 'shortcut.uuid' },
  { keys: 'Ctrl+Shift+C', labelKey: 'shortcut.color' },
  { keys: 'Esc', labelKey: 'shortcut.dialog' }
] as const

export function AboutPage() {
  const { t } = useI18n()
  const info = useAppInfo((state) => state.info)
  const version = info?.version ?? __APP_VERSION__
  const platform = info
    ? `${info.platform === 'win32' ? 'Windows' : info.platform} · ${info.arch}`
    : 'Windows · x64'
  const electron = info?.electronVersion ?? '—'

  return (
    <div className="mx-auto max-w-4xl">
      <section className="dp-card relative overflow-hidden p-6 sm:p-8">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="shrink-0">
            <BrandMark size={84} className="ring-1 ring-line-strong shadow-[0_16px_32px_rgba(0,0,0,0.45)]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/8 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.15em] text-accent-strong">
                <Sparkles size={10} />
                DevPocket
              </span>
              <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
                v{version}
              </span>
            </div>
            <h1 className="mt-2.5 text-[30px] font-semibold tracking-[-0.045em] text-ink sm:text-[36px]">
              {t('about.title')}
            </h1>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
              {t('about.subtitle')}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {[
                `${tools.length} ${t('common.tools')}`,
                t('common.localOnly'),
                'MIT',
                'Windows 10 / 11'
              ].map((chip) => (
                <span
                  key={chip}
                  className="rounded-md border border-line bg-surface/70 px-2 py-1 text-[10px] text-muted"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t('about.versionLabel'), value: `v${version}`, mono: true },
          { label: t('about.licenseLabel'), value: 'MIT', mono: false },
          { label: t('about.platformLabel'), value: platform, mono: false },
          { label: t('about.runtimeLabel'), value: `Electron ${electron}`, mono: false }
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-line bg-card px-3.5 py-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted/70">
              {item.label}
            </p>
            <p
              className={cn(
                'mt-1.5 truncate text-[12px] font-medium text-ink',
                item.mono && 'font-mono'
              )}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: t('about.offlineTitle'),
            text: t('about.offlineText')
          },
          {
            icon: CodeXml,
            title: t('about.builtWithTitle'),
            text: t('about.builtWithText')
          },
          {
            icon: FileText,
            title: t('about.creditsTitle'),
            text: t('about.creditsText')
          }
        ].map((section) => {
          const Icon = section.icon
          return (
            <section key={section.title} className="dp-card p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent-strong ring-1 ring-accent/15">
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-[13px] font-semibold text-ink">{section.title}</h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{section.text}</p>
            </section>
          )
        })}
      </div>

      <section className="dp-card mt-4 p-5 sm:p-6">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal ring-1 ring-teal/15">
            <Keyboard size={16} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold text-ink">{t('about.shortcutsTitle')}</h2>
            <p className="mt-1 text-[11px] text-muted">{t('dashboard.shortcutsSubtitle')}</p>
          </div>
        </div>
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition hover:bg-hover"
            >
              <span className="text-[11px] text-muted">{t(shortcut.labelKey)}</span>
              <span className="flex shrink-0 items-center gap-1">
                {shortcut.keys.split('+').map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-[10px] leading-relaxed text-muted">
          <LockKeyhole size={11} className="text-teal" aria-hidden="true" />
          {t('about.offlineText')}
        </p>
      </section>

      <div className="dp-card mt-4 flex flex-col items-center justify-between gap-4 p-5 sm:flex-row">
        <div className="flex items-center gap-4">
          <img
            src={brandBannerUrl}
            alt="DevPocket"
            className="h-12 w-auto rounded-lg object-contain mix-blend-lighten"
          />
          <div>
            <p className="text-[12px] font-semibold text-ink">
              {t('about.title')} · devpocket1-eta.vercel.app
            </p>
            <p className="mt-0.5 text-[11px] text-muted">{t('about.subtitle')}</p>
          </div>
        </div>
        <a
          href="https://devpocket1-eta.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-transparent bg-accent px-4 py-2 text-[12px] font-semibold text-on-accent transition hover:bg-accent-strong"
        >
          <Globe size={14} aria-hidden="true" />
          https://devpocket1-eta.vercel.app
        </a>
      </div>

      <footer className="flex flex-col items-center gap-1 py-8 text-center">
        <p className="text-[10px] text-muted">{t('about.copyright')}</p>
        <p className="text-[9px] text-muted/60">{t('about.legal')}</p>
      </footer>
    </div>
  )
}
