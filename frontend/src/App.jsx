import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { RequireAuth, PageSkeleton } from './components/Ui'
import { ErrorBoundary, Forbidden, NotFound, ServerError } from './pages/Errors'
import Settings from './pages/Settings'
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail, AuthCallback } from './pages/Auth'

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

    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
