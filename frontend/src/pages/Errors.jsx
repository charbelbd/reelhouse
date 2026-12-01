import { Component } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Compass, Home, LockKeyhole, RotateCw, ServerCrash } from 'lucide-react'
import { Button } from '../components/system'
import { useTitle } from '../lib/hooks'

function ErrorPage({ code, icon: Icon, title, children, primary, secondary, tone }) {
  useTitle(title)
  return (
    <div className="error-page">
      <div className="error-page__glow" aria-hidden />
      <p className="error-page__code" aria-hidden>{code}</p>
      <span className={`state__icon error-page__icon ${tone === 'danger' ? '' : ''}`}><Icon size={24} aria-hidden /></span>
      <h1 className="h2">{title}</h1>
      <p className="muted">{children}</p>
      <div className="state__actions">{primary}{secondary}</div>
    </div>
  )
}

export function NotFound() {
  const navigate = useNavigate()
  return (
    <ErrorPage code="404" icon={Compass} title="We couldn’t find that page"
      primary={<Button to="/" variant="primary" icon={Home}>Back to showtimes</Button>}
      secondary={<Button variant="outline" icon={ArrowLeft} onClick={() => navigate(-1)}>Go back</Button>}>
      The link may be broken, or the page may have moved. Check the address, or head back to something that does exist.
    </ErrorPage>
  )
}

export function Forbidden({ admin }) {
  return (
    <ErrorPage code="403" icon={LockKeyhole} title={admin ? 'This area is for the Reelhouse team' : 'You don’t have access to this page'}
      primary={<Button to="/" variant="primary" icon={Home}>Back to showtimes</Button>}
      secondary={<Button to="/settings" variant="outline">Your account</Button>}>
      {admin ? 'Your account doesn’t have admin rights. If you think it should, ask an administrator.' : 'Your account doesn’t have permission to open this page.'}
    </ErrorPage>
  )
}

export function ServerError({ onRetry }) {
  return (
    <ErrorPage code="500" icon={ServerCrash} title="Something went wrong on our side"
      primary={<Button variant="primary" icon={RotateCw} onClick={onRetry || (() => window.location.reload())}>Try again</Button>}
      secondary={<Button href="/" variant="outline" icon={Home}>Back to showtimes</Button>}>
      It isn’t anything you did. We’ve kept your place, so trying again usually works.
    </ErrorPage>
  )
}

export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err) { console.error(err) }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false }) }
  render() { return this.state.failed ? <ServerError onRetry={() => this.setState({ failed: false })} /> : this.props.children }
}
