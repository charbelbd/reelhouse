import { Link, Navigate, useLocation } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { PageSkeleton } from './system'
import { Forbidden } from '../pages/Errors'

export * from './system'

export function RequireAuth({ children, admin }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <div className="container page"><PageSkeleton /></div>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (admin && !user.is_admin) return <Forbidden admin />
  return children
}

export function LoginPrompt({ children = 'to join in.' }) {
  const location = useLocation()
  return (
    <p className="text-sm muted" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Lock size={14} aria-hidden />
      <span><Link to="/login" state={{ from: location.pathname }}>Log in</Link> or <Link to="/register">create a free account</Link> {children}</span>
    </p>
  )
}
