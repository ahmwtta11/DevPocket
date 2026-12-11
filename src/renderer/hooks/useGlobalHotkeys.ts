import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUiStore } from '@/stores/ui'
import { isEditableElement } from '@/lib/utils'

export function useGlobalHotkeys(): void {
  const navigate = useNavigate()
  const openCommand = useUiStore((state) => state.openCommand)
  const closeCommand = useUiStore((state) => state.closeCommand)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      if (isEditableElement(event.target)) return

      const key = event.key.toLowerCase()

      const route = (path: string) => {
        event.preventDefault()
        closeCommand()
        navigate(path)
      }

      if (!event.shiftKey && key === 'k') {
        event.preventDefault()
        openCommand()
        return
      }
      if (!event.shiftKey && key === '1') {
        route('/')
        return
      }
      if (event.shiftKey && key === 'j') {
        route('/tools/json')
        return
      }
      if (event.shiftKey && key === 'b') {
        route('/tools/base64')
        return
      }
      if (event.shiftKey && key === 'u') {
        route('/tools/uuid')
        return
      }
      if (event.shiftKey && key === 'c') {
        route('/tools/color')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [closeCommand, navigate, openCommand])
}
