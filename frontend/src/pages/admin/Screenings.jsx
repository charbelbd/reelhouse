import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarClock, CalendarX, ExternalLink, Pencil, Plus, X } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../../lib/api'
import { useApi } from '../../lib/hooks'
import { fmtDay, fmtTime, fmtClock } from '../../lib/format'
import Poster from '../../components/Poster'
import MoviePicker from '../../components/MoviePicker'
import { Alert, Badge, Button, DataTable, EmptyState, Field, Input, Modal, PageHeader, SearchInput } from '../../components/Ui'
import { useToast } from '../../lib/toast'
import { FilterChips, bulk, useAction } from './shared'

const toLocalInput = (d) => new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16)

function ScreeningForm({ screening, initialMovieId, onClose, onSaved }) {
  const toast = useToast()
  const [movie, setMovie] = useState(screening?.movie || null)
  const [startsAt, setStartsAt] = useState(toLocalInput(screening?.starts_at || Date.now() + 3600000))
  const [title, setTitle] = useState(screening?.title || '')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState(null)
  const inPast = new Date(startsAt) < new Date(Date.now() - 60000)

  useEffect(() => {
    if (initialMovieId && !movie) api.get(`/movies/${initialMovieId}`).then((r) => setMovie(r.data)).catch(() => {})
  }, [initialMovieId, movie])

  const save = async (e) => {
    e.preventDefault()
    if (!movie) { setErrors({ movie_id: 'Choose a film to show.' }); return }
    setBusy(true); setFormError(null)
    const body = { movie_id: movie.id, starts_at: new Date(startsAt).toISOString(), title: title || null }
    try {
      screening ? await api.put(`/admin/screenings/${screening.id}`, body) : await api.post('/admin/screenings', body)
      toast(screening ? 'Screening updated.' : `${movie.title} scheduled for ${fmtDay(startsAt).toLowerCase()} at ${fmtTime(startsAt)}.`)
      onSaved()
    } catch (err) { setErrors(fieldErrors(err)); setFormError(errorMessage(err)); setBusy(false) }
  }

  return (
    <Modal
      title={screening ? 'Edit screening' : 'Schedule a screening'}
      description="Everyone who joins watches the same moment of the film, with a live chat."
      onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="screening-form" variant="primary" loading={busy}>{screening ? 'Save changes' : 'Schedule'}</Button></>}
    >
      <form id="screening-form" className="stack" onSubmit={save}>
        <div className="field">
          <span className="label">Film<span className="req" aria-hidden>*</span></span>
          {movie ? (
            <div className="cluster cluster--between card" style={{ padding: 8 }}>
              <span className="cell-main"><span className="thumb"><Poster movie={movie} decorative /></span><span className="cell-main__text"><strong>{movie.title}</strong><span>{movie.video_duration ? `${fmtClock(movie.video_duration)} video` : 'Has video'}</span></span></span>
              <Button size="sm" variant="ghost" icon={X} onClick={() => setMovie(null)}>Change</Button>
            </div>
          ) : <MoviePicker onlyWithVideo onPick={(m) => { setMovie(m); setErrors({ ...errors, movie_id: null }) }} placeholder="Search films with a video" />}
          {errors.movie_id ? <span className="field-error" role="alert">{errors.movie_id}</span> : <span className="help">Only films with an uploaded video can be scheduled.</span>}
        </div>
        <Field label="Starts at" required error={errors.starts_at} hint={inPast ? 'This time is in the past: the screening will already be playing.' : undefined}>
          <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Field>
        <div className="chips" style={{ marginTop: -8 }} aria-label="Quick times">
          {[[1, 'In 1 min'], [5, 'In 5 min'], [30, 'In 30 min'], [60 * 24, 'Tomorrow']].map(([m, l]) => <button type="button" key={m} className="chip" onClick={() => setStartsAt(toLocalInput(Date.now() + m * 60000))}>{l}</button>)}
        </div>
        <Field label="Event name" optional error={errors.title}><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="e.g. Late-night sci-fi" /></Field>
        {formError && !Object.values(errors).some(Boolean) && <Alert tone="error">{formError}</Alert>}
      </form>
    </Modal>
  )
}

const STATUS = { live: ['live', 'Live now'], upcoming: ['info', 'Upcoming'], ended: [undefined, 'Ended'] }

export default function Screenings() {
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState('upcoming')
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState([])
  const [editing, setEditing] = useState(params.get('new') ? 'new' : null)
  const run = useAction()
  useEffect(() => { const id = setTimeout(() => setQ(search), 300); return () => clearTimeout(id) }, [search])
  const { data, loading, error, reload } = useApi('/admin/screenings', { filter, q: q || undefined, dir: filter === 'past' ? 'desc' : 'asc' })
  useEffect(() => setSelected([]), [filter, q])

  const closeForm = () => { setEditing(null); if (params.get('new')) setParams({}) }
  const cancel = (s) => run({
    request: () => api.delete(`/admin/screenings/${s.id}`),
    confirm: { title: `Cancel the screening of ${s.movie.title}?`, message: `It was planned for ${fmtDay(s.starts_at).toLowerCase()} at ${fmtTime(s.starts_at)}. It will disappear from the showtimes.`, confirmLabel: 'Cancel screening', cancelLabel: 'Keep it', tone: 'danger' },
    success: 'Screening cancelled.', after: reload,
  })

  return (
    <div>
      <PageHeader
        title="Screenings"
        docTitle="Screenings · Admin"
        description="Live, synced showings that fill the public showtimes page."
        actions={<Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Schedule a screening</Button>}
      />
      <DataTable
        caption="Screenings"
        toolbar={<SearchInput value={search} onChange={setSearch} placeholder="Search film or event" label="Search screenings" />}
        filters={<FilterChips value={filter} onChange={setFilter} options={[['upcoming', 'Upcoming'], ['past', 'Past'], ['all', 'All']]} />}
        columns={[
          { key: 'movie', label: 'Film', main: true, render: (s) => (
            <span className="cell-main"><span className="thumb"><Poster movie={s.movie} decorative /></span><span className="cell-main__text"><strong>{s.movie.title}</strong><span>{s.title || 'Public screening'}</span></span></span>
          ) },
          { key: 'starts_at', label: 'When', render: (s) => <span className="nowrap text-sm"><strong>{fmtDay(s.starts_at)}</strong> · {fmtTime(s.starts_at)}</span> },
          { key: 'status', label: 'Status', render: (s) => { const [tone, label] = STATUS[s.status] || [undefined, s.status]; return <Badge tone={tone}>{s.status === 'live' && <span className="live-dot" style={{ background: '#fff', width: 6, height: 6 }} />}{label}</Badge> } },
          { key: 'length', label: 'Length', num: true, render: (s) => <span className="text-sm">{s.movie.video_duration ? fmtClock(s.movie.video_duration) : '—'}</span> },
        ]}
        rows={data}
        loading={loading}
        error={error}
        onRetry={reload}
        selectable
        isSelectable={(s) => s.status !== 'ended'}
        selected={selected}
        onSelect={setSelected}
        bulk={(ids) => <Button size="sm" variant="danger" icon={CalendarX} onClick={() => run({ request: bulk('/admin/screenings/bulk', ids, 'cancel'), confirm: { title: `Cancel ${ids.length} screening${ids.length > 1 ? 's' : ''}?`, message: 'They will disappear from the showtimes.', confirmLabel: 'Cancel screenings', cancelLabel: 'Keep them', tone: 'danger' }, after: () => { setSelected([]); reload() } })}>Cancel selected</Button>}
        rowActions={(s) => [
          { label: 'Open screening room', icon: ExternalLink, to: `/screenings/${s.id}` },
          s.status !== 'ended' && { label: 'Edit', icon: Pencil, onClick: () => setEditing(s) },
          'sep',
          { label: 'Cancel screening', icon: CalendarX, danger: true, onClick: () => cancel(s) },
        ]}
        empty={<EmptyState plain icon={CalendarClock} title={filter === 'past' ? 'No past screenings' : 'Nothing scheduled'} action={filter !== 'past' && <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Schedule a screening</Button>}>{filter === 'past' ? 'Screenings that have ended show up here.' : 'Schedule one to fill the showtimes page.'}</EmptyState>}
      />
      {editing && <ScreeningForm screening={editing === 'new' ? null : editing} initialMovieId={params.get('movie')} onClose={closeForm} onSaved={() => { closeForm(); reload() }} />}
    </div>
  )
}
