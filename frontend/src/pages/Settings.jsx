import { useEffect, useRef, useState } from 'react'
import { Heart, KeyRound, Shield, User } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/hooks'
import Avatar from '../components/Avatar'
import { Link } from 'react-router-dom'
import { Alert, Button, Card, Field, Input, PageHeader, Skeleton, Switch, Textarea } from '../components/Ui'
import { useToast } from '../lib/toast'

function ProfileForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user.name, username: user.username, email: user.email, bio: user.bio || '', avatar_url: user.avatar_url?.startsWith('/media/avatars/') ? '' : user.avatar_url || '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarError, setAvatarError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef(null)
  const save = async (e) => {
    e.preventDefault()
    setErrors({}); setBusy(true)
    try {
      const { avatar_url, ...profile } = form
      const picture = avatar_url || !user.avatar_url?.startsWith('/media/avatars/') ? { avatar_url: avatar_url || null } : {}
      const { data } = await api.put('/me', { ...profile, ...picture })
      setUser(data.user)
      toast('Profile saved.')
    } catch (err) { setErrors(fieldErrors(err)); toast(errorMessage(err), 'error') } finally { setBusy(false) }
  }
  const uploadAvatar = async () => {
    if (!avatarFile) return
    if (avatarFile.size > 2 * 1024 * 1024) {
      setAvatarError('Choose an image under 2 MB.')
      return
    }
    setAvatarError(null)
    setUploading(true)
    try {
      const body = new FormData()
      body.append('avatar', avatarFile)
      const { data } = await api.post('/me/avatar', body)
      setUser(data.user)
      setForm((current) => ({ ...current, avatar_url: '' }))
      setAvatarFile(null)
      if (fileInput.current) fileInput.current.value = ''
      toast('Profile picture updated.')
    } catch (err) {
      setAvatarError(fieldErrors(err).avatar || errorMessage(err))
    } finally { setUploading(false) }
  }
  const removeAvatar = async () => {
    setUploading(true)
    try {
      const { data } = await api.delete('/me/avatar')
      setUser(data.user)
      setForm((current) => ({ ...current, avatar_url: '' }))
      setAvatarFile(null)
      if (fileInput.current) fileInput.current.value = ''
      toast('Profile picture removed.')
    } catch (err) { toast(errorMessage(err), 'error') } finally { setUploading(false) }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <Card title="Profile" subtitle="How other members see you." id="profile" as="form" onSubmit={save}>
      <div className="form-grid">
        <Field label="Name" required error={errors.name}><Input value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} /></Field>
        <Field label="Username" required error={errors.username} hint="Letters, numbers, dashes and underscores"><Input value={form.username} onChange={set('username')} pattern="[A-Za-z0-9_\-]+" title="Use only letters, numbers, dashes and underscores." minLength={3} maxLength={30} /></Field>
        <Field label="Email" required error={errors.email}><Input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <div className="full cluster" style={{ '--gap': '16px' }}>
          <Avatar user={user} size="lg" />
          <Field label="Upload picture" optional error={avatarError} hint="JPG, PNG or WebP, up to 2 MB.">
            <Input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setAvatarFile(e.target.files?.[0] || null); setAvatarError(null) }} />
          </Field>
          <Button onClick={uploadAvatar} loading={uploading} disabled={!avatarFile || busy}>Upload picture</Button>
          {user.avatar_url && <Button onClick={removeAvatar} disabled={uploading || busy}>Remove picture</Button>}
        </div>
        <Field label="Picture link" optional error={errors.avatar_url} hint="Or use a link to an image"><Input type="url" value={form.avatar_url} onChange={set('avatar_url')} placeholder="https://" /></Field>
        <Field label="About you" optional error={errors.bio} className="full" hint={`${form.bio.length}/500`}><Textarea value={form.bio} onChange={set('bio')} maxLength={500} placeholder="Favourite directors, guilty pleasures…" /></Field>
        <div className="form-actions full"><Button type="submit" variant="primary" loading={busy} disabled={uploading}>Save profile</Button></div>
      </div>
    </Card>
  )
}

function PasswordForm() {
  const { user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const mismatch = form.password_confirmation && form.password !== form.password_confirmation
  const save = async (e) => {
    e.preventDefault()
    if (mismatch) return
    setErrors({}); setBusy(true)
    try {
      await api.put('/me/password', form)
      setForm({ current_password: '', password: '', password_confirmation: '' })
      toast('Password changed. Your other devices were logged out.')
    } catch (err) { setErrors(fieldErrors(err)); toast(errorMessage(err), 'error') } finally { setBusy(false) }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <Card title={user.has_password ? 'Password' : 'Set a password'} subtitle={user.has_password ? 'Changing it logs you out everywhere else.' : `You signed in with ${user.provider}. Set a password to also log in with your email.`} id="password" as="form" onSubmit={save}>
      <div className="form-grid">
        {user.has_password && <Field label="Current password" required error={errors.current_password} className="full"><Input type="password" autoComplete="current-password" value={form.current_password} onChange={set('current_password')} /></Field>}
        <Field label="New password" required error={errors.password} hint="At least 8 characters, with letters and numbers"><Input type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={set('password')} /></Field>
        <Field label="Repeat new password" required error={mismatch ? 'The two passwords don’t match.' : null}><Input type="password" autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} /></Field>
        <div className="form-actions full"><Button type="submit" variant="secondary" loading={busy}>{user.has_password ? 'Change password' : 'Set password'}</Button></div>
      </div>
    </Card>
  )
}

const PRIVACY = [
  ['show_reviews', 'My reviews', 'Your written reviews on your profile and in friends’ feeds.'],
  ['show_ratings', 'My star ratings', 'Ratings without text in friends’ feeds.'],
  ['show_lists', 'My public lists', 'Lists marked public on your profile and in Lists.'],
  ['show_watch_activity', 'What I watch', 'Films you watched, on your profile and in feeds.'],
  ['show_follows', 'Who I follow', 'Your followers and following lists.'],
]

function PrivacyForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState(Object.fromEntries(PRIVACY.map(([k]) => [k, user[k]])))
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try { const { data } = await api.put('/me/privacy', form); setUser(data.user); toast('Privacy settings saved.') } catch (err) { toast(errorMessage(err), 'error') } finally { setBusy(false) }
  }
  return (
    <Card title="Privacy" subtitle="Choose what other members can see." id="privacy" as="form" onSubmit={save}>
      {PRIVACY.map(([k, label, hint]) => (
        <Switch key={k} label={label} description={hint} checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
      ))}
      <div className="form-actions mt-4"><Button type="submit" variant="secondary" loading={busy}>Save privacy settings</Button></div>
    </Card>
  )
}

function GenresForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const { data: genres } = useApi('/genres')
  const [selected, setSelected] = useState(new Set())
  const [busy, setBusy] = useState(false)
  useEffect(() => setSelected(new Set(user.favorite_genres.map((g) => g.id))), [user])
  const toggle = (id) => { const s = new Set(selected); s.has(id) ? s.delete(id) : s.add(id); setSelected(s) }
  const save = async () => {
    setBusy(true)
    try { const { data } = await api.put('/me/genres', { genre_ids: [...selected] }); setUser(data.user); toast('Favourite genres saved. Your picks are updated.') } catch (err) { toast(errorMessage(err), 'error') } finally { setBusy(false) }
  }
  return (
    <Card title="Favourite genres" subtitle="We use these to recommend films to you." id="genres">
      <div className="chips" role="group" aria-label="Favourite genres">
        {!genres && [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} width={90} height={36} style={{ borderRadius: 999 }} />)}
        {genres?.map((g) => <button type="button" key={g.id} className="chip" aria-pressed={selected.has(g.id)} onClick={() => toggle(g.id)}>{g.name}</button>)}
      </div>
      <div className="form-actions mt-4"><Button variant="secondary" onClick={save} loading={busy}>Save genres</Button><span className="text-sm muted">{selected.size} selected</span></div>
    </Card>
  )
}

const NAV = [['profile', 'Profile', User], ['genres', 'Genres', Heart], ['privacy', 'Privacy', Shield], ['password', 'Password', KeyRound]]

export default function Settings() {
  const { user } = useAuth()
  return (
    <div className="container page">
      <PageHeader title="Settings" description="Your profile, preferences and account security." />
      {!user.email_verified_at && <div className="mb-4"><Alert tone="warning" action={<Button size="sm" to="/verify-email">Confirm email</Button>}><strong>Confirm your email address.</strong> It helps you recover your account if you forget your password.</Alert></div>}
      <div className="settings">
        <nav className="settings__nav" aria-label="Settings sections">
          {NAV.map(([id, label, Icon]) => <a key={id} href={`#${id}`}><Icon size={16} aria-hidden />{label}</a>)}
        </nav>
        <div className="stack" style={{ '--gap': '24px', maxWidth: 820 }}>
          <ProfileForm />
          <GenresForm />
          <PrivacyForm />
          <PasswordForm />
        </div>
      </div>
    </div>
  )
}
