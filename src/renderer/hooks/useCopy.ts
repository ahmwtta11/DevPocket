import { useCallback } from 'react'
import { copyToClipboard } from '@/lib/clipboard'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'

export function useCopy() {
  const { t } = useI18n()
  const addToast = useToastStore((state) => state.addToast)

  return useCallback(
    async (value: string): Promise<boolean> => {
      const copied = await copyToClipboard(value)
      addToast(copied ? t('toast.copied') : t('toast.copyFailed'), copied ? 'success' : 'error')
      return copied
    },
    [addToast, t]
  )
}
