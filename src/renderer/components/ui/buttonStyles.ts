import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'subtle' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  fullWidth?: boolean
}

const base =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 disabled:pointer-events-none disabled:opacity-45 active:translate-y-px'

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-accent text-on-accent shadow-[0_8px_24px_rgba(139,124,255,0.18)] hover:bg-accent-strong',
  secondary:
    'border border-line bg-card text-ink hover:border-line-strong hover:bg-card-hover',
  ghost: 'border border-transparent text-muted hover:bg-hover hover:text-ink',
  subtle:
    'border border-accent/15 bg-accent/10 text-accent-strong hover:border-accent/25 hover:bg-accent/15',
  danger:
    'border border-danger/20 bg-danger/10 text-danger hover:border-danger/30 hover:bg-danger/15'
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-[13px]',
  lg: 'h-11 px-5 text-sm',
  icon: 'h-9 w-9 p-0'
}

export function buttonStyles({
  variant = 'secondary',
  size = 'md',
  className,
  fullWidth
}: ButtonStyleOptions = {}): string {
  return cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)
}
