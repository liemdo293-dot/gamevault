import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { Spinner } from './components/ui/Card'
import { Toaster } from './components/ui/Toaster'
import { msUntilLocalMidnight } from './lib/date'
import { refreshDaily } from './lib/progress'
import { useSettings } from './lib/settings'
import Dashboard from './pages/Dashboard'
import Library from './pages/Library'

const GameDetail = lazy(() => import('./pages/GameDetail'))
const Play = lazy(() => import('./pages/Play'))
const Profile = lazy(() => import('./pages/Profile'))
const Stats = lazy(() => import('./pages/Stats'))
const Achievements = lazy(() => import('./pages/Achievements'))
const Settings = lazy(() => import('./pages/Settings'))
const NotFound = lazy(() => import('./pages/NotFound'))

function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner />
    </div>
  )
}

function useDailyRollover() {
  useEffect(() => {
    // Refresh challenges at local midnight and whenever the app becomes visible again.
    let t: ReturnType<typeof setTimeout>
    const schedule = () => {
      t = setTimeout(() => {
        refreshDaily()
        schedule()
      }, msUntilLocalMidnight() + 1000)
    }
    schedule()
    const onVis = () => document.visibilityState === 'visible' && refreshDaily()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
}

export default function App() {
  const settings = useSettings()
  useDailyRollover()
  return (
    <MotionConfig reducedMotion={settings.animations ? 'user' : 'always'}>
      <HashRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/play/:id" element={<Play />} />
            <Route
              path="*"
              element={
                <Layout>
                  <Suspense fallback={<Loading />}>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/library" element={<Library />} />
                      <Route path="/game/:id" element={<GameDetail />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/stats" element={<Stats />} />
                      <Route path="/achievements" element={<Achievements />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </Layout>
              }
            />
          </Routes>
        </Suspense>
      </HashRouter>
      <Toaster />
    </MotionConfig>
  )
}
