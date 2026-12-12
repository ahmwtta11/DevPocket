import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { useTheme } from '@/hooks/useTheme'
import { useAppInfo } from '@/stores/app-info'
import { usePreferences } from '@/stores/preferences'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ToastViewport } from '@/components/ToastViewport'
import { AppLayout } from '@/components/layout/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { AllToolsPage } from '@/pages/AllToolsPage'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { RecentPage } from '@/pages/RecentPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { AboutPage } from '@/pages/AboutPage'
import { StudioPage } from '@/pages/StudioPage'
import { TasksPage } from '@/pages/TasksPage'
import { ShopPage } from '@/pages/ShopPage'
import { PluginsPage } from '@/pages/PluginsPage'
import { ToolPage } from '@/pages/ToolPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function App() {
  const language = usePreferences((state) => state.language)
  const setLanguage = usePreferences((state) => state.setLanguage)
  const loadAppInfo = useAppInfo((state) => state.load)
  useTheme()

  useEffect(() => {
    if (window.devpocket) return
    const paramLang = new URLSearchParams(window.location.search).get('lang')
    if (paramLang === 'tr' || paramLang === 'en') {
      setLanguage(paramLang)
    }
  }, [setLanguage])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    void loadAppInfo()
  }, [loadAppInfo])

  return (
    <>
      <ErrorBoundary language={language}>
        <HashRouter>
          <MotionConfig reducedMotion="user">
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="tools" element={<AllToolsPage />} />
                <Route path="tools/:toolId" element={<ToolPage />} />
                <Route path="favorites" element={<FavoritesPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="plugins" element={<PluginsPage />} />
                <Route path="recent" element={<RecentPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="studio" element={<StudioPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </MotionConfig>
        </HashRouter>
      </ErrorBoundary>
      <ToastViewport />
    </>
  )
}

export default App
