import { Link } from 'react-router-dom'
import brandMarkUrl from '@/assets/brand-mark.png'
import { cn } from '@/lib/utils'
import { useChristmas } from '@/stores/christmas'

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
  const christmas = useChristmas((s) => s.enabled)
  return (
    <Link
      to="/"
      aria-label="DevPocket dashboard"
      className={cn(
        'titlebar-no-drag relative flex min-w-0 items-center gap-2.5 rounded-lg transition-opacity hover:opacity-90',
        compact && 'justify-center'
      )}
    >
      <span className="relative inline-block">
        <BrandMark size={compact ? 32 : 36} className="ring-1 ring-line-strong shadow-[0_6px_18px_rgba(0,0,0,0.45)]" />
        {christmas && (
          <svg
            viewBox="0 0 40 24"
            className="pointer-events-none absolute -top-3 -right-2 h-5 w-8"
            aria-hidden="true"
          >
            <path d="M4 20 L20 4 L36 20 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
            <ellipse cx="20" cy="4" rx="3.5" ry="3.5" fill="#ffffff" />
            <rect x="2" y="19" width="36" height="5" rx="2.5" fill="#ffffff" />
          </svg>
        )}
      </span>
      {!compact && (
        <span className="truncate text-[17px] font-semibold tracking-[-0.035em] text-ink">
          Dev<span className="text-muted">Pocket</span>
        </span>
      )}
    </Link>
  )
}