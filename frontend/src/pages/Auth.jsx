import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LogIn, MailCheck, MailWarning } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useTitle } from '../lib/hooks'
import { Logo } from '../components/Layout'
import { Alert, Button, Field, Input, Spinner } from '../components/Ui'

const PROVIDER_NAMES = { google: 'Google', github: 'GitHub', facebook: 'Facebook' }

function AuthShell({ children }) {
  return (
    <div className="auth auth--single">
      <div className="auth-card">
        <Link to="/" className="brand" aria-label="Reelhouse home" style={{ marginBottom: 24 }}><Logo /><span className="brand__text">Reelhouse</span></Link>
        {children}
      </div>
    </div>
  )
}

function PasswordInput(props) {
  const [show, setShow] = useState(false)
  return (
    <div className="input-group">
      <Input {...props} type={show ? 'text' : 'password'} style={{ paddingRight: 48 }} />
      <span className="input-group__end">
        <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </div>
  )
}
const Pwd = ({ id, ...rest }) => <PasswordInput id={id} {...rest} />

function SocialButtons() {
  const { data: providers } = useApi('/auth/providers')
  if (!providers?.length) return null
  return (
    <>
      <div className="stack" style={{ '--gap': '8px' }}>
        {providers.map((p) => <Button key={p} href={`/api/auth/${p}/redirect`} block>Continue with {PROVIDER_NAMES[p]}</Button>)}
      </div>
      <div className="divider">or with your email</div>
    </>
  )
}

export function Login() {
  useTitle('Log in')
  const { loginWithToken } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ email: '', password: '' })
  const social = params.get('error')
  const [error, setError] = useState(social ? (social.length > 12 ? social : 'We couldn’t log you in with that account. Please try again.') : null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { data } = await api.post('/login', form)
      await loginWithToken(data.token)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.response?.status === 422 ? 'That email and password don’t match. Check them and try again.' : errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <h1 className="h2">Welcome back</h1>
      <p className="muted mb-4">Log in to your Reelhouse account.</p>
      {params.get('reset') && <div className="mb-4"><Alert tone="success">Password changed. Log in with your new password.</Alert></div>}
      <SocialButtons />
      <form className="stack" onSubmit={submit} noValidate={false}>
        <Field label="Email" required><Input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoFocus /></Field>
        <Field label="Password" required><Pwd autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <div style={{ textAlign: 'right', marginTop: -8 }}><Link to="/forgot-password" className="text-sm">Forgot your password?</Link></div>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" variant="primary" size="lg" block loading={busy} icon={LogIn}>Log in</Button>
        <p className="text-sm" style={{ textAlign: 'center' }}>New here? <Link to="/register">Create a free account</Link></p>
      </form>
      <div className="demo-hint"><strong>Demo accounts</strong><br />Member: maya@reelhouse.test · Password1<br />Admin: admin@reelhouse.test · Admin1234</div>
    </AuthShell>
  )
}

export function Register() {
  useTitle('Create account')
  const { loginWithToken } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const mismatch = form.password_confirmation && form.password !== form.password_confirmation

  const submit = async (e) => {
    e.preventDefault()
    if (mismatch) return
    setBusy(true)
    setErrors({})
    setError(null)
    try {
      const { data } = await api.post('/register', form)
      await loginWithToken(data.token)
      navigate('/settings', { replace: true })
    } catch (err) {
      setErrors(fieldErrors(err))
      if (!err.response?.data?.errors) setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <h1 className="h2">Create your account</h1>
      <p className="muted mb-4">It’s free and takes a minute.</p>
      <SocialButtons />
      <form className="form-grid" onSubmit={submit}>
        <Field label="Name" required error={errors.name}><Input value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} placeholder="Maya Haddad" /></Field>
        <Field label="Username" required error={errors.username} hint="Letters, numbers, - and _"><Input value={form.username} onChange={set('username')} autoComplete="username" pattern="[A-Za-z0-9_\-]+" title="Use only letters, numbers, dashes and underscores." minLength={3} maxLength={30} placeholder="maya" /></Field>
        <Field label="Email" required error={errors.email} className="full"><Input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password" required error={errors.password} hint="8+ characters, letters and numbers"><Pwd value={form.password} onChange={set('password')} autoComplete="new-password" minLength={8} /></Field>
        <Field label="Repeat password" required error={mismatch ? 'The two passwords don’t match.' : null}><Pwd value={form.password_confirmation} onChange={set('password_confirmation')} autoComplete="new-password" /></Field>
        {error && <div className="full"><Alert tone="error">{error}</Alert></div>}
        <div className="full stack" style={{ '--gap': '12px' }}>
          <Button type="submit" variant="primary" size="lg" block loading={busy}>Create account</Button>
          <p className="text-sm" style={{ textAlign: 'center' }}>Already a member? <Link to="/login">Log in</Link></p>
        </div>
      </form>
    </AuthShell>
  )
}

export function ForgotPassword() {
  useTitle('Forgot password')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setError(null); setBusy(true)
    try { await api.post('/forgot-password', { email }); setSent(true) } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  return (
    <AuthShell>
      <h1 className="h2">Reset your password</h1>
      {sent ? (
        <div className="stack mt-4">
          <Alert tone="success"><strong>Check your inbox.</strong> If an account exists for {email}, a reset link is on its way.</Alert>
          <p className="text-sm muted cluster" style={{ '--gap': '6px' }}><MailCheck size={16} aria-hidden />Running locally? Open Mailpit at <a href="http://localhost:8025" target="_blank" rel="noreferrer">localhost:8025</a>.</p>
          <Button to="/login" icon={ArrowLeft}>Back to log in</Button>
        </div>
      ) : (
        <form className="stack mt-4" onSubmit={submit}>
          <Field label="Email" required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" autoFocus /></Field>
          {error && <Alert tone="error">{error}</Alert>}
          <Button type="submit" variant="primary" size="lg" block loading={busy}>Send reset link</Button>
          <Link to="/login" className="text-sm" style={{ textAlign: 'center' }}>Back to log in</Link>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPassword() {
  useTitle('Choose a new password')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ password: '', password_confirmation: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const mismatch = form.password_confirmation && form.password !== form.password_confirmation
  const submit = async (e) => {
    e.preventDefault()
    if (mismatch) return
    setError(null); setBusy(true)
    try {
      await api.post('/reset-password', { ...form, token: params.get('token'), email: params.get('email') })
      navigate('/login?reset=1')
    } catch (err) { setError(errorMessage(err)); setBusy(false) }
  }
  return (
    <AuthShell>
      <h1 className="h2">New password</h1>
      <form className="stack mt-4" onSubmit={submit}>
        <Field label="New password" required hint="8+ characters, letters and numbers"><Pwd value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" minLength={8} autoFocus /></Field>
        <Field label="Repeat password" required error={mismatch ? 'The two passwords don’t match.' : null}><Pwd value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} autoComplete="new-password" /></Field>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" variant="primary" size="lg" block loading={busy}>Save new password</Button>
      </form>
    </AuthShell>
  )
}

export function AuthCallback() {
  const { loginWithToken } = useAuth()
  const navigate = useNavigate()
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token')
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    if (!token) { navigate('/login?error=1', { replace: true }); return }
    loginWithToken(token)
      .then((user) => navigate(user ? '/' : '/login?error=1', { replace: true }))
      .catch(() => navigate('/login?error=1', { replace: true }))
  }, [loginWithToken, navigate])
  return <div className="container page state state--plain" aria-live="polite"><Spinner /><p className="muted">Logging you in…</p></div>
}

export function VerifyEmail() {
  useTitle('Confirm your email')
  const [params] = useSearchParams()
  const { user, refresh } = useAuth()
  const token = params.get('token')
  const [state, setState] = useState(token ? 'checking' : 'waiting')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!token) return
    api.post('/email/verify', { token })
      .then(() => { setState('done'); refresh?.() })
      .catch((e) => { setState(e.response?.data?.status === 'expired' ? 'expired' : 'invalid'); setMessage(e.response?.data?.message || '') })
  }, [token])

  const resend = async () => {
    setSending(true)
    try { await api.post('/email/verification-notification'); setSent(true) } catch (err) { setMessage(errorMessage(err)) } finally { setSending(false) }
  }

  return (
    <AuthShell>
      {state === 'checking' && <div className="stack" role="status"><Spinner /><h1 className="h2">Confirming your email…</h1></div>}
      {state === 'done' && (
        <div className="stack">
          <span className="auth-card__icon" style={{ color: 'var(--success)', background: 'var(--success-bg)' }}><CheckCircle2 size={24} aria-hidden /></span>
          <h1 className="h2">Email confirmed</h1>
          <p className="muted">Thanks, your address is verified. You’re all set.</p>
          <Button to="/" variant="primary" size="lg" block>Go to showtimes</Button>
        </div>
      )}
      {(state === 'expired' || state === 'invalid') && (
        <div className="stack">
          <span className="auth-card__icon" style={{ color: 'var(--warning)', background: 'var(--warning-bg)' }}><MailWarning size={24} aria-hidden /></span>
          <h1 className="h2">{state === 'expired' ? 'This link has expired' : 'This link doesn’t work'}</h1>
          <p className="muted">{state === 'expired' ? 'Confirmation links last 24 hours.' : 'It may have been copied incompletely.'} {user ? 'We can send you a fresh one.' : 'Log in and we can send you a fresh one.'}</p>
          {sent && <Alert tone="success">A new link is on its way to {user?.email}.</Alert>}
          {message && !sent && <Alert tone="error">{message}</Alert>}
          {user ? <Button variant="primary" size="lg" block loading={sending} onClick={resend}>Send a new link</Button> : <Button to="/login" variant="primary" size="lg" block>Log in</Button>}
        </div>
      )}
      {state === 'waiting' && (
        <div className="stack">
          <span className="auth-card__icon"><MailCheck size={24} aria-hidden /></span>
          <h1 className="h2">Check your inbox</h1>
          <p className="muted">{user ? <>We’ll send a confirmation link to <strong>{user.email}</strong>.</> : 'Log in to confirm your email address.'}</p>
          {sent && <Alert tone="success">Link sent. It works for 24 hours.</Alert>}
          {message && !sent && <Alert tone="error">{message}</Alert>}
          {user ? <Button variant="primary" size="lg" block loading={sending} onClick={resend}>{sent ? 'Send it again' : 'Send the link'}</Button> : <Button to="/login" variant="primary" size="lg" block>Log in</Button>}
          <p className="text-xs subtle">Running locally? Open Mailpit at <a href="http://localhost:8025" target="_blank" rel="noreferrer">localhost:8025</a>.</p>
        </div>
      )}
    </AuthShell>
  )
}
