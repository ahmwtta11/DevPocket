import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useCopy } from '@/hooks/useCopy'
import { cn } from '@/lib/utils'
import { Button } from './Button'
import type { ButtonSize, ButtonVariant } from './buttonStyles'

interface CopyButtonProps {
  value: string
  label?: string
  showLabel?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  disabled?: boolean
}

export function CopyButton({
  value,
  label,
  showLabel = true,
  variant = 'secondary',
  size = 'sm',
  className,
  disabled = false
}: CopyButtonProps) {
  const { t } = useI18n()
  const copy = useCopy()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    []
  )

  const handleCopy = async () => {
    const ok = await copy(value)
    if (!ok) return
    setCopied(true)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1600)
  }

  const accessibleLabel = label ? t('common.copyValue', { label }) : t('common.copy')

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      disabled={disabled || !value}
      className={cn(className)}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      {copied ? (
        <Check size={14} className="text-success" aria-hidden="true" />
      ) : (
        <Copy size={14} aria-hidden="true" />
      )}
      {showLabel && <span>{copied ? t('common.copied') : t('common.copy')}</span>}
      <span className="sr-only" aria-live="polite">
        {copied ? t('common.copied') : ''}
      </span>
    </Button>
  )
}
