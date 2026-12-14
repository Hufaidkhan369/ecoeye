import { lazy, Suspense } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Navigate, Route, Routes, useLocation, useOutlet } from 'react-router-dom'
import Shell from './components/Shell'
import PageTransition from './components/PageTransition'
import Landing from './pages/Landing'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const MapPage = lazy(() => import('./pages/MapPage'))
const Compare = lazy(() => import('./pages/Compare'))
const Alerts = lazy(() => import('./pages/Alerts'))
const Zones = lazy(() => import('./pages/Zones'))
const Reports = lazy(() => import('./pages/Reports'))
const Community = lazy(() => import('./pages/Community'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const Investigation = lazy(() => import('./pages/Investigation'))

function RouteFallback() {
  return (
    <div className="space-y-3">
      <div className="skeleton h-8 w-64" />
      <div className="grid md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-32" />)}
      </div>
    </div>
  )
}

function AnimatedOutlet() {
  const outlet = useOutlet()
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={location.pathname}>
        <Suspense fallback={<RouteFallback />}>{outlet}</Suspense>
      </PageTransition>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Shell><AnimatedOutlet /></Shell>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/zones" element={<Zones />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/community" element={<Community />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/investigation/:id" element={<Investigation />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
