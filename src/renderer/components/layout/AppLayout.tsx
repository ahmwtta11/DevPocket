import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { usePreferences } from '@/stores/preferences'
import { useGamification } from '@/stores/gamification'
import { useI18n } from '@/i18n'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { CommandPalette } from '@/components/CommandPalette'
import { WelcomeDialog } from '@/components/WelcomeDialog'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { ChristmasSnow } from '@/components/ChristmasSnow'
import { useGlobalHotkeys } from '@/hooks/useGlobalHotkeys'

export function AppLayout() {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const language = usePreferences((state) => state.language)
  const activePattern = useGamification((state) => state.activePattern)
  const activeTheme = useGamification((state) => state.activeTheme)
  const setStudioVisited = useGamification((state) => state.setStudioVisited)
  const { t } = useI18n()
  const isStudio = location.pathname === '/studio'
  const [updateOpen, setUpdateOpen] = useState(false)
  const [updateVersion, setUpdateVersion] = useState('')
  const [updateDownloaded, setUpdateDownloaded] = useState(false)

  useEffect(() => {
    if (!window.devpocket?.onUpdateStatus) return undefined
    const unsubscribe = window.devpocket.onUpdateStatus((payload) => {
      const state = String(payload.state ?? '')
      if (state === 'available') {
        setUpdateVersion(String(payload.version ?? ''))
        setUpdateOpen(true)
        setUpdateDownloaded(false)
      }
      if (state === 'downloaded') {
        setUpdateDownloaded(true)
      }
    })
    // Check once on startup in the packaged app.
    void window.devpocket.checkForUpdates().catch(() => undefined)
    return unsubscribe
  }, [])

  useGlobalHotkeys()

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('theme-violet', 'theme-emerald', 'theme-amber', 'theme-rose')
    if (activeTheme !== 'default') root.classList.add(`theme-${activeTheme}`)
  }, [activeTheme])

  useEffect(() => {
    if (location.pathname === '/studio') setStudioVisited()
  }, [location.pathname, setStudioVisited])

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className={`flex h-screen w-screen overflow-hidden bg-canvas text-ink pattern-${activePattern}`}>
      <Modal
        open={updateOpen}
        onClose={() => setUpdateOpen(false)}
        title="Update available"
        description={
          updateVersion
            ? `Version ${updateVersion} is ready to download.`
            : 'A new version is ready to download.'
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setUpdateOpen(false)}>
              No
            </Button>
            <Button
              onClick={async () => {
                setUpdateOpen(false)
                try {
                  await window.devpocket?.downloadUpdate()
                } catch {
                  // ignore
                }
              }}
            >
              Yes, Update
            </Button>
          </div>
        }
      >
        <p className="text-[13px] leading-relaxed text-muted">
          {updateDownloaded
            ? 'The update is downloaded. Install it now from Settings.'
            : 'Do you want to download it now?'}
        </p>
      </Modal>
      <ChristmasSnow />
      <Sidebar className="relative z-10" />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main
          ref={mainRef}
          id="main-content"
          className={cn(
            'app-backdrop relative flex-1',
            isStudio ? 'overflow-hidden' : 'overflow-y-auto'
          )}
        >
          <div
            className={cn(
              'w-full',
              isStudio ? 'h-full' : 'mx-auto min-h-full max-w-[1400px] px-6 py-7 lg:px-8 lg:py-8'
            )}
          >
            <ErrorBoundary language={language} key={location.pathname}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: isStudio ? 0 : 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: isStudio ? 0 : -3 }}
                  transition={{ duration: isStudio ? 0.1 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className={isStudio ? 'h-full' : undefined}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </ErrorBoundary>
          </div>
          {!isStudio && (
            <div className="pointer-events-none fixed bottom-0 left-[232px] right-0 h-16 bg-gradient-to-t from-canvas/60 to-transparent" />
          )}
        </main>
      </div>
      <span className="sr-only">{t('common.localOnly')}</span>
      <CommandPalette />
      <WelcomeDialog />
    </div>
  )
}
