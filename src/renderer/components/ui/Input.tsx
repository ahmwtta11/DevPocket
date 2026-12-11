import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from 'react'
import { cn } from '@/lib/utils'

export const inputStyles =
  'dp-input h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/60 transition focus:border-accent/60 focus:bg-card focus:outline-none focus:ring-[3px] focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-55'

export const textareaStyles =
  'dp-textarea w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[13px] leading-relaxed text-ink placeholder:text-muted/60 transition focus:border-accent/60 focus:bg-card focus:outline-none focus:ring-[3px] focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-55'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(inputStyles, className)} {...props} />
  }
)

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(textareaStyles, className)} {...props} />
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        'h-10 cursor-pointer appearance-none rounded-xl border border-line bg-surface pl-3 pr-8 text-sm text-ink transition hover:border-line-strong focus:border-accent/60 focus:outline-none focus:ring-[3px] focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-55',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
})
