import { AlertTriangle, CheckCircle2, Info, RotateCw, AlertCircle } from 'lucide-react'
import { Button } from './Button'

export const Spinner = ({ label = 'Loading' }) => <div className="spinner" role="status" aria-label={label} />

export function Skeleton({ variant = 'text', width, height, className = '', style }) {
  return <div className={`skeleton skeleton--${variant} ${className}`} style={{ width, height, ...style }} aria-hidden />
}

export function PageSkeleton({ posters = false }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton variant="title" />
      <Skeleton width="55%" style={{ marginTop: 12 }} />
      {posters ? <PosterGridSkeleton /> : (
        <div className="stack" style={{ marginTop: 32 }}>{[1, 2, 3, 4].map((i) => <Skeleton key={i} height={56} />)}</div>
      )}
    </div>
  )
}

export function PosterGridSkeleton({ count = 10 }) {
  return (
    <div className="movie-grid" style={{ marginTop: 32 }} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}><Skeleton variant="poster" /><Skeleton width="80%" style={{ marginTop: 12 }} /><Skeleton width="40%" style={{ marginTop: 8 }} /></div>
      ))}
    </div>
  )
}

export function Badge({ tone, icon: Icon, outline, children, className = '', ...rest }) {
  return <span className={`badge ${tone ? `badge--${tone}` : ''} ${outline ? 'badge--outline' : ''} ${className}`} {...rest}>{Icon && <Icon aria-hidden />}{children}</span>
}

const ALERT_ICON = { info: Info, error: AlertCircle, success: CheckCircle2, warning: AlertTriangle }
export function Alert({ tone = 'info', children, action }) {
  const Icon = ALERT_ICON[tone]
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden />
      <div className="grow">{children}</div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action, plain, compact }) {
  return (
    <div className={`state ${plain ? 'state--plain' : ''} ${compact ? 'state--compact' : ''}`}>
      {Icon && <span className="state__icon"><Icon size={24} aria-hidden /></span>}
      <h3 className="state__title">{title}</h3>
      {children && <p className="state__text">{children}</p>}
      {action && <div className="state__actions">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'This didn\'t load', error, onRetry, compact }) {
  return (
    <div className={`state state--error ${compact ? 'state--compact' : ''}`} role="alert">
      <span className="state__icon"><AlertTriangle size={24} aria-hidden /></span>
      <h3 className="state__title">{title}</h3>
      <p className="state__text">{error || 'Something went wrong. Please try again.'}</p>
      {onRetry && <div className="state__actions"><Button icon={RotateCw} onClick={onRetry}>Try again</Button></div>}
    </div>
  )
}
