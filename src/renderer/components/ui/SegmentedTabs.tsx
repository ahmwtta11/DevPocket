import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TabOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

interface SegmentedTabsProps<T extends string> {
  options: TabOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
  size?: 'sm' | 'md'
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md'
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1',
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all',
              size === 'sm' ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-xs',
              active
                ? 'bg-card text-ink shadow-sm ring-1 ring-line'
                : 'text-muted hover:bg-hover hover:text-ink'
            )}
          >
            {Icon && <Icon size={13} aria-hidden="true" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
