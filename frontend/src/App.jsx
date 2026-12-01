import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAuth, PageSkeleton } from './components/Ui'
import { ErrorBoundary, Forbidden, NotFound, ServerError } from './pages/Errors'

function Welcome() {
  return (
    <div className="container page">
      <h1>Reelhouse</h1>
      <p className="muted">Movies, live screenings and friends. The home page is on its way.</p>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname}>
    <Suspense fallback={<div className="container page"><PageSkeleton /></div>}>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Welcome />} />

        <Route path="403" element={<Forbidden />} />
        <Route path="500" element={<ServerError />} />
        <Route path="*" element={<NotFound />} />
      </Route>

    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
