import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { usePreferences } from '@/stores/preferences'
import { useI18n } from '@/i18n'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { CommandPalette } from '@/components/CommandPalette'
import { WelcomeDialog } from '@/components/WelcomeDialog'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { useGlobalHotkeys } from '@/hooks/useGlobalHotkeys'

export function AppLayout() {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const language = usePreferences((state) => state.language)
  const { t } = useI18n()
  const isStudio = location.pathname === '/studio'
  useGlobalHotkeys()

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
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
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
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
