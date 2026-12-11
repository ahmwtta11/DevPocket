import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ToolPanel({
  title,
  icon: Icon,
  actions,
  children,
  footer,
  className,
  bodyClassName
}: {
  title: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('dp-card flex min-h-[460px] flex-col overflow-hidden', className)}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {Icon && <Icon size={13} className="shrink-0 text-accent-strong" aria-hidden="true" />}
          <h2 className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            {title}
          </h2>
        </div>
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </header>
      <div className={cn('flex flex-1 flex-col p-4', bodyClassName)}>{children}</div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
          {footer}
        </footer>
      )}
    </section>
  )
}

export function Stat({
  label,
  value,
  hint,
  accent = false
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-xl border px-3.5 py-3',
        accent ? 'border-accent/20 bg-accent/8' : 'border-line bg-surface/50'
      )}
    >
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">{label}</p>
      <p className="mt-1 font-mono text-[19px] font-semibold leading-tight tracking-[-0.02em] text-ink">
        {value}
      </p>
      {hint && <p className="mt-1 text-[10px] leading-relaxed text-muted/70">{hint}</p>}
    </div>
  )
}

export function ErrorNotice({ message, detail }: { message: string; detail?: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/8 p-3.5"
      role="alert"
    >
      <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />
      <div className="min-w-0">
        <p className="text-[11px] leading-relaxed text-danger">{message}</p>
        {detail && (
          <p className="mt-1 break-words font-mono text-[10px] leading-relaxed text-danger/70">
            {detail}
          </p>
        )}
      </div>
    </div>
  )
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
    >
      {children}
    </label>
  )
}

export interface ChoiceOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className
}: {
  options: ChoiceOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)} role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const Icon = option.icon
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition',
              active
                ? 'border-accent/30 bg-accent/10 text-accent-strong'
                : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
            )}
          >
            {Icon && <Icon size={12} aria-hidden="true" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
