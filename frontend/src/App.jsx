import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAuth, PageSkeleton } from './components/Ui'
import { ErrorBoundary, Forbidden, NotFound, ServerError } from './pages/Errors'
import Schedule from './pages/Schedule'
import Screening from './pages/Screening'
import Browse from './pages/Browse'
import Discover from './pages/Discover'
import Weather from './pages/Weather'
import TmdbMovie from './pages/TmdbMovie'
import Watch from './pages/Watch'
import Person from './pages/Person'
const Cinemas = lazy(() => import('./pages/Cinemas'))
import Settings from './pages/Settings'
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail, AuthCallback } from './pages/Auth'
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))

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
        <Route path="schedule" element={<Schedule />} />
        <Route path="screenings/:id" element={<Screening />} />
        <Route path="browse" element={<Browse />} />
        <Route path="discover" element={<Discover />} />
        <Route path="weather" element={<Weather />} />
        <Route path="discover/:tmdbId" element={<TmdbMovie />} />
        <Route path="watch/:id" element={<Watch />} />
        <Route path="people/:id" element={<Person />} />
        <Route path="cinemas" element={<Cinemas />} />

        <Route path="settings" element={<RequireAuth><Settings /></RequireAuth>} />

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="auth/callback" element={<AuthCallback />} />

        <Route path="verify-email" element={<VerifyEmail />} />
        <Route path="403" element={<Forbidden />} />
        <Route path="500" element={<ServerError />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
        <Route index element={<div className="admin-page"><h1>Admin</h1><p className="muted">The dashboard is on its way.</p></div>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
