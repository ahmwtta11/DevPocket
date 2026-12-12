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

      <div className="dp-card mt-4 flex flex-col items-center justify-between gap-4 p-5 sm:flex-row">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5865F2]/15 text-[#5865F2] ring-1 ring-[#5865F2]/25">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
          </span>
          <div>
            <p className="text-[12px] font-semibold text-ink">Discord</p>
            <p className="mt-0.5 text-[11px] text-muted">https://discord.gg/RKAS8WeAH8</p>
          </div>
        </div>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-[12px] font-semibold text-muted"
          style={{ cursor: 'not-allowed', opacity: 0.6 }}
        >
          <LockKeyhole size={14} aria-hidden="true" />
          Kilitli
        </button>
      </div>

      <footer className="flex flex-col items-center gap-1 py-8 text-center">
        <p className="text-[10px] text-muted">{t('about.copyright')}</p>
        <p className="text-[9px] text-muted/60">{t('about.legal')}</p>
      </footer>
    </div>
  )
}
