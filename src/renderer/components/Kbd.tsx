import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-line bg-surface px-1.5 font-sans text-[10px] font-medium leading-none text-muted shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]',
        className
      )}
    >
      {children}
    </kbd>
  )
}

export function ShortcutKeys({ shortcut, className }: { shortcut: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      {shortcut.split('+').map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
    </span>
  )
}
