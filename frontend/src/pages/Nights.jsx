import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PartyPopper, Plus, X } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { useApi } from '../lib/hooks'
import { fmtDay, fmtTime } from '../lib/format'
import Avatar from '../components/Avatar'
import Poster from '../components/Poster'
import MoviePicker from '../components/MoviePicker'
import { Badge, Button, EmptyState, ErrorState, Field, Input, Modal, PageHeader, SearchInput, Textarea } from '../components/Ui'
import { TimetableSkeleton } from './Schedule'
import { useToast } from '../lib/toast'

export const INVITE_STATUS = {
  host: { label: 'Hosting', tone: 'brass' },
  pending: { label: 'Invited', tone: 'warning' },
  accepted: { label: 'Going', tone: 'success' },
  declined: { label: 'Not going', tone: undefined },
}
export const InviteBadge = ({ status }) => {
  const s = INVITE_STATUS[status] || { label: status }
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function UserPicker({ selected, onChange }) {
  const [q, setQ] = useState('')
  const { data } = useApi('/users', { q: q || undefined })
  const ids = selected.map((u) => u.id)
  return (
    <div className="stack" style={{ '--gap': '8px' }}>
      {selected.length > 0 && (
        <div className="chips" aria-label="Invited">
          {selected.map((u) => <button type="button" key={u.id} className="chip" aria-pressed="true" onClick={() => onChange(selected.filter((x) => x.id !== u.id))} aria-label={`Remove ${u.name}`}>{u.name}<X size={14} aria-hidden /></button>)}
        </div>
      )}
      <SearchInput value={q} onChange={setQ} placeholder="Search friends to invite" label="Search people to invite" />
      <div className="chips">
        {data?.filter((u) => !ids.includes(u.id)).slice(0, 8).map((u) => (
          <button type="button" key={u.id} className="chip" onClick={() => onChange([...selected, u])}><Plus size={14} aria-hidden />{u.name}</button>
        ))}
      </div>
    </div>
  )
}

function NewNight({ onClose }) {
  const navigate = useNavigate()
  const toast = useToast()
  const tomorrow = new Date(Date.now() + 86400000)
  tomorrow.setHours(20, 30, 0, 0)
  const local = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const [form, setForm] = useState({ title: '', description: '', scheduled_at: local, location: '', meeting_link: '' })
  const [guests, setGuests] = useState([])
  const [movies, setMovies] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.post('/movie-nights', {
        ...form,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        location: form.location || null,
        meeting_link: form.meeting_link || null,
        user_ids: guests.map((g) => g.id),
        movie_ids: movies.map((m) => m.id),
      })
      toast('Movie night created. Invitations sent.')
      navigate(`/nights/${data.night.id}`)
    } catch (err) {
      setErrors(fieldErrors(err))
      if (!err.response?.data?.errors) toast(errorMessage(err), 'error')
      setSaving(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <Modal
      size="lg"
      title="Plan a movie night"
      description="Pick a time, invite friends and shortlist a few films to vote on."
      onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="night-form" variant="primary" loading={saving}>Create and send invites</Button></>}
    >
      <form id="night-form" className="form-grid" onSubmit={save}>
        <Field label="Name" required error={errors.title}><Input maxLength={120} value={form.title} onChange={set('title')} placeholder="e.g. Friday film club" autoFocus /></Field>
        <Field label="Date and time" required error={errors.scheduled_at}><Input type="datetime-local" value={form.scheduled_at} onChange={set('scheduled_at')} /></Field>
        <Field label="Where" optional hint="An address, or leave empty for an online night" error={errors.location}><Input value={form.location} onChange={set('location')} placeholder="e.g. Maya’s place" /></Field>
        <Field label="Online meeting link" optional error={errors.meeting_link}><Input type="url" value={form.meeting_link} onChange={set('meeting_link')} placeholder="https://meet…" /></Field>
        <Field label="Note for guests" optional className="full"><Textarea value={form.description} onChange={set('description')} maxLength={1000} placeholder="Bring snacks!" /></Field>
        <div className="field full"><span className="label">Invite</span><UserPicker selected={guests} onChange={setGuests} /></div>
        <div className="field full">
          <span className="label">Films to vote on <span className="opt">(guests can add more later)</span></span>
          {movies.length > 0 && <div className="chips">{movies.map((m) => <button type="button" key={m.id} className="chip" aria-pressed="true" onClick={() => setMovies(movies.filter((x) => x.id !== m.id))} aria-label={`Remove ${m.title}`}>{m.title}<X size={14} aria-hidden /></button>)}</div>}
          <MoviePicker onPick={(m) => setMovies([...movies, m])} exclude={movies.map((m) => m.id)} placeholder="Search a film to add" />
        </div>
      </form>
    </Modal>
  )
}

function NightRow({ n }) {
  return (
    <Link to={`/nights/${n.id}`} className="slot">
      <div className="slot__time">{fmtTime(n.scheduled_at)}</div>
      {n.winner ? <Poster movie={n.winner} decorative /> : <div className="poster" aria-hidden />}
      <div style={{ minWidth: 0 }}>
        <div className="slot__title">{n.title}</div>
        <div className="slot__meta">
          {fmtDay(n.scheduled_at)} · hosted by {n.is_host ? 'you' : n.host.name} ·{' '}
          {n.status === 'decided' ? `watching ${n.winner?.title}` : `${n.candidates_count} film${n.candidates_count === 1 ? '' : 's'} on the ballot`}
        </div>
      </div>
      <div className="slot__actions" style={{ alignItems: 'center' }}>
        <div className="avatar-stack" aria-hidden>{[n.host, ...n.invites.map((i) => i.user)].slice(0, 5).map((u) => <Avatar key={u.id} user={u} size="sm" />)}</div>
        <InviteBadge status={n.my_status} />
      </div>
    </Link>
  )
}

export default function Nights() {
  const { data, loading, error, reload } = useApi('/movie-nights')
  const [creating, setCreating] = useState(false)
  const upcoming = data?.filter((n) => !n.is_past) || []
  const past = data?.filter((n) => n.is_past) || []

  return (
    <div className="container page">
      <PageHeader
        title="Movie nights"
        description="Invite friends, shortlist a few films, let everyone vote."
        actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Plan a movie night</Button>}
      />
      {loading && !data && <TimetableSkeleton rows={3} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && upcoming.length === 0 && (
        <EmptyState icon={PartyPopper} title="No movie nights planned" action={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Plan your first one</Button>}>
          When someone invites you, it shows up here too.
        </EmptyState>
      )}
      {upcoming.length > 0 && <div className="timetable">{upcoming.map((n) => <NightRow key={n.id} n={n} />)}</div>}
      {past.length > 0 && (<><div className="section-head section"><h2>Past nights</h2></div><div className="timetable">{past.map((n) => <NightRow key={n.id} n={n} />)}</div></>)}
      {creating && <NewNight onClose={() => setCreating(false)} />}
    </div>
  )
}
