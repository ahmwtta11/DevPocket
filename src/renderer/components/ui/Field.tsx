import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FieldProps {
  label?: string
  hint?: string
  htmlFor?: string
  error?: string
  children: ReactNode
  className?: string
  labelExtra?: ReactNode
}

export function Field({ label, hint, htmlFor, error, children, className, labelExtra }: FieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {(label || labelExtra) && (
        <div className="flex items-center justify-between gap-3">
          {label && (
            <label
              htmlFor={htmlFor}
              className="text-[11px] font-semibold uppercase tracking-[0.105em] text-muted"
            >
              {label}
            </label>
          )}
          {labelExtra}
        </div>
      )}
      {children}
      {error ? (
        <p className="text-xs leading-relaxed text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  )
}
