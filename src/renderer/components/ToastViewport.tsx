import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, CircleX, Info, X } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore, type ToastMessage } from '@/stores/toast'
import { cn } from '@/lib/utils'

const toneStyles = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-accent-strong'
}

function ToastItem({ toast }: { toast: ToastMessage }) {
  const { t } = useI18n()
  const removeToast = useToastStore((state) => state.removeToast)

  useEffect(() => {
    const timer = window.setTimeout(() => removeToast(toast.id), 3200)
    return () => window.clearTimeout(timer)
  }, [removeToast, toast.id])

  const Icon = toast.tone === 'success' ? CircleCheck : toast.tone === 'error' ? CircleX : Info

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 18, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 14, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-line bg-card px-3.5 py-3 shadow-xl"
      role={toast.tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={17} className={cn('shrink-0', toneStyles[toast.tone])} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink">{toast.message}</p>
      <button
        type="button"
        onClick={() => removeToast(toast.id)}
        aria-label={t('common.close')}
        className="rounded-md p-1 text-muted transition hover:bg-hover hover:text-ink"
      >
        <X size={13} />
      </button>
    </motion.div>
  )
}

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)

  return createPortal(
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[360px] max-w-[calc(100vw-40px)] flex-col gap-2"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>,
    document.body
  )
}
