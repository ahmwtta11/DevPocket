import { Link } from 'react-router-dom'
import brandMarkUrl from '@/assets/logo1.png'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  size?: number
  className?: string
}

export function BrandMark({ size = 34, className }: BrandMarkProps) {
  return (
    <img
      src={brandMarkUrl}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('shrink-0 rounded-[23%] object-cover', className)}
    />
  )
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="DevPocket dashboard"
      className={cn(
        'titlebar-no-drag flex min-w-0 items-center gap-2.5 rounded-lg transition-opacity hover:opacity-90',
        compact && 'justify-center'
      )}
    >
      <span className="relative inline-block">
        <BrandMark size={compact ? 32 : 36} className="ring-1 ring-line-strong shadow-[0_6px_18px_rgba(0,0,0,0.45)]" />
      </span>
      {!compact && (
        <span className="truncate text-[17px] font-semibold tracking-[-0.035em] text-ink">
          Dev<span className="text-muted">Pocket</span>
        </span>
      )}
    </Link>
  )
}