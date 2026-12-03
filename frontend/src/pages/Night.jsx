import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarCheck, CalendarPlus, Check, Lock, MapPin, Play, Plus, RotateCcw, Trash2, Trophy, UserPlus, Video, Vote, X } from 'lucide-react'
import { api, download, errorMessage } from '../lib/api'
import { useApi } from '../lib/hooks'
import { useAuth } from '../lib/auth'
import { fmtDay, fmtTime } from '../lib/format'
import Avatar from '../components/Avatar'
import Poster from '../components/Poster'
import Chat from '../components/Chat'
import MoviePicker from '../components/MoviePicker'
import { Badge, Button, Card, EmptyState, Modal, PageHeader, PageSkeleton, useConfirm } from '../components/Ui'
import { InviteBadge, UserPicker } from './Nights'
import { useToast } from '../lib/toast'

export default function Night() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { user } = useAuth()
  const { data: n, loading, error, reload } = useApi(`/movie-nights/${id}`)
  const [adding, setAdding] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [guests, setGuests] = useState([])
  const [busy, setBusy] = useState(null)

  const act = async (key, fn, okMessage) => {
    setBusy(key)
    try {
      const res = await fn()
      toast(okMessage || res.data.message?.replace(' !', '.') || 'Done.')
      reload()
      return res
    } catch (e) { toast(errorMessage(e), 'error') } finally { setBusy(null) }
  }

  if (loading && !n) return <div className="container page"><PageSkeleton /></div>
  if (error) return <div className="container page"><EmptyState icon={Lock} title="You can’t open this movie night" action={<Button to="/nights" variant="primary">Your movie nights</Button>}>{error}</EmptyState></div>

  const over = n.is_over
  const voting = n.status === 'voting' && !over
  const canVote = n.my_status !== 'declined' && n.my_status !== 'pending'
  const startScreening = async () => {
    const res = await act('start', () => api.post(`/movie-nights/${id}/start`), 'The screening is starting.')
    if (res) navigate(`/screenings/${res.data.screening.id}`)
  }
  const destroy = async () => {
    if (!(await confirm({ title: `Delete “${n.title}”?`, message: 'Guests will lose access to the vote and the group chat. This can’t be undone.', confirmLabel: 'Delete movie night', tone: 'danger' }))) return
    try {
      await api.delete(`/movie-nights/${id}`)
      toast('Movie night deleted.')
      navigate('/nights')
    } catch (e) { toast(errorMessage(e), 'error') }
  }
  const endNight = async () => {
    if (!(await confirm({ title: `End “${n.title}”?`, message: 'Voting, invitations and the group chat will close. Everyone can still read the chat.', confirmLabel: 'End movie night', tone: 'danger' }))) return
    act('end', () => api.post(`/movie-nights/${id}/end`))
  }
  const closeVote = async () => {
    if (!(await confirm({ title: 'Close the vote?', message: 'The film with the most votes wins. You can reopen the vote later.', confirmLabel: 'Close and pick winner' }))) return
    act('close', () => api.post(`/movie-nights/${id}/close`))
  }

  return (
    <div className="container page">
      <PageHeader
        breadcrumbs={[{ label: 'Movie nights', to: '/nights' }, { label: n.title }]}
        title={n.title}
        description={`${fmtDay(n.scheduled_at)} at ${fmtTime(n.scheduled_at)} · hosted by ${n.is_host ? 'you' : n.host.name}`}
        actions={<>
          {!over && <Button size="sm" icon={CalendarPlus} onClick={() => download(`/calendar/movie-nights/${id}`, `movie-night-${id}.ics`)}>Add to calendar</Button>}
          {n.is_host && !over && <Button size="sm" icon={CalendarCheck} loading={busy === 'end'} onClick={endNight}>End night</Button>}
          {n.is_host && <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={destroy}>Delete</Button>}
        </>}
      />
      <div className="cluster" style={{ marginTop: -16 }}>
        {over
          ? <Badge icon={CalendarCheck}>Ended</Badge>
          : <Badge tone={voting ? 'info' : 'success'} icon={voting ? Vote : Trophy}>{voting ? 'Voting open' : 'Film chosen'}</Badge>}
        {n.location && <span className="text-sm muted cluster" style={{ '--gap': '4px' }}><MapPin size={14} aria-hidden />{n.location}</span>}
        {n.meeting_link && <a className="text-sm cluster" style={{ '--gap': '4px' }} href={n.meeting_link} target="_blank" rel="noreferrer"><Video size={14} aria-hidden />Join the call</a>}
      </div>
      {n.description && <p className="mt-4">{n.description}</p>}

      {n.my_status === 'pending' && !over && (
        <Card className="card--accent mt-5">
          <div className="cluster cluster--between">
            <span><strong>{n.host.name}</strong> invited you. Are you coming?</span>
            <div className="cluster">
              <Button variant="primary" icon={Check} loading={busy === 'accept'} onClick={() => act('accept', () => api.post(`/movie-nights/${id}/respond`, { status: 'accepted' }), 'See you there!')}>Accept</Button>
              <Button icon={X} loading={busy === 'decline'} onClick={() => act('decline', () => api.post(`/movie-nights/${id}/respond`, { status: 'declined' }), 'Invitation declined.')}>Decline</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="split section">
        <div>
          {n.status === 'decided' && n.winner && (
            <Card className="mb-4">
              <div style={{ display: 'grid', gridTemplateColumns: '112px minmax(0,1fr)', gap: 20 }}>
                <Poster movie={n.winner} />
                <div>
                  <Badge tone="success" icon={Trophy}>The group chose</Badge>
                  <h2 className="mt-2"><Link to={`/movies/${n.winner.id}`} style={{ color: 'inherit' }}>{n.winner.title}</Link></h2>
                  <div className="cluster mt-4">
                    {n.screening && !over && <Button to={`/screenings/${n.screening.id}`} variant="primary" icon={Play}>Join the screening</Button>}
                    {n.can_start && <Button variant={n.screening ? 'outline' : 'primary'} icon={Play} loading={busy === 'start'} onClick={startScreening}>{n.screening ? 'Restart for everyone' : 'Start watching together'}</Button>}
                    {n.is_host && !over && <Button variant="ghost" icon={RotateCcw} loading={busy === 'reopen'} onClick={() => act('reopen', () => api.post(`/movie-nights/${id}/reopen`), 'Voting is open again.')}>Reopen vote</Button>}
                  </div>
                  {!n.winner.has_video && <p className="text-sm muted mt-4">This film can’t be streamed on Reelhouse, so watch it together with your own copy or on the call.</p>}
                </div>
              </div>
            </Card>
          )}

          <div className="section-head">
            <h2>{voting ? 'Vote for the film' : 'Final votes'}</h2>
            {voting && canVote && <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>Suggest a film</Button>}
          </div>
          {n.candidates.length === 0 && <EmptyState icon={Vote} title="The ballot is empty" action={voting && canVote && <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Suggest the first film</Button>}>{over ? 'No films were suggested for this night.' : 'Add a few options so everyone can vote.'}</EmptyState>}
          <div className="ballot">
            {n.candidates.map((c) => {
              const pct = n.total_votes ? Math.round((c.votes_count / n.total_votes) * 100) : 0
              return (
                <div key={c.id} className={`card candidate ${n.my_vote === c.id ? 'candidate--voted' : ''} ${n.winner?.id === c.movie.id ? 'candidate--winner' : ''}`}>
                  <Link to={`/movies/${c.movie.id}`} tabIndex={-1} aria-hidden><Poster movie={c.movie} decorative /></Link>
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/movies/${c.movie.id}`} style={{ color: 'inherit', fontWeight: 650 }}>{c.movie.title}</Link>
                    <div className="text-xs subtle">Suggested by {c.added_by.name}</div>
                    <div className="votes"><div className="votes__track"><div className="votes__fill" style={{ width: `${pct}%` }} /></div><span className="num">{c.votes_count} vote{c.votes_count === 1 ? '' : 's'}</span></div>
                  </div>
                  <div className="cluster candidate__actions" style={{ '--gap': '4px' }}>
                    {voting && canVote && (n.my_vote === c.id
                      ? <Badge tone="success" icon={Check}>Your vote</Badge>
                      : <Button size="sm" variant="secondary" loading={busy === `vote-${c.id}`} onClick={() => act(`vote-${c.id}`, () => api.post(`/movie-nights/${id}/vote`, { candidate_id: c.id }), `You voted for ${c.movie.title}.`)}>Vote</Button>)}
                    {voting && (n.is_host || c.added_by?.id === user.id) && <Button size="sm" variant="ghost" icon={X} aria-label={`Remove ${c.movie.title}`} onClick={() => act(`rm-${c.id}`, () => api.delete(`/movie-nights/${id}/candidates/${c.id}`), `${c.movie.title} removed from the ballot.`)} />}
                  </div>
                </div>
              )
            })}
          </div>
          {voting && !canVote && n.my_status === 'pending' && <p className="text-sm muted mt-4">Accept the invitation to vote.</p>}
          {voting && n.is_host && n.candidates.length > 0 && (
            <Card className="mt-5">
              <div className="cluster cluster--between">
                <span className="text-sm">{n.total_votes} vote{n.total_votes === 1 ? '' : 's'} so far. Close the vote when everyone is done.</span>
                <Button variant="primary" icon={Trophy} loading={busy === 'close'} onClick={closeVote}>Close vote</Button>
              </div>
            </Card>
          )}
        </div>

        <div className="stack">
          <Card title={`Guests (${n.invites.length + 1})`} actions={n.is_host && !over && <Button size="sm" icon={UserPlus} onClick={() => setInviting(true)}>Invite</Button>}>
            <div className="guest"><Avatar user={n.host} size="sm" /><span className="grow">{n.host.name}</span><InviteBadge status="host" /></div>
            {n.invites.map((i) => (
              <div key={i.id} className="guest"><Avatar user={i.user} size="sm" /><Link to={`/u/${i.user.username}`} className="grow">{i.user.name}</Link><InviteBadge status={i.status} /></div>
            ))}
          </Card>
          <Chat room={n.room} title="Group chat" height="420px" readOnly={over} />
        </div>
      </div>

      {adding && <Modal title="Suggest a film" description="Pick from the Reelhouse catalog." onClose={() => setAdding(false)}>
        <MoviePicker exclude={n.candidates.map((c) => c.movie.id)} onPick={async (m) => { await act('add', () => api.post(`/movie-nights/${id}/candidates`, { movie_id: m.id }), `${m.title} added to the ballot.`); setAdding(false) }} />
      </Modal>}
      {inviting && <Modal title="Invite friends" onClose={() => setInviting(false)} footer={<><Button onClick={() => setInviting(false)}>Cancel</Button><Button variant="primary" disabled={!guests.length} loading={busy === 'invite'} onClick={async () => { await act('invite', () => api.post(`/movie-nights/${id}/invite`, { user_ids: guests.map((g) => g.id) }), `Invitation${guests.length > 1 ? 's' : ''} sent.`); setGuests([]); setInviting(false) }}>Send {guests.length || ''} invitation{guests.length === 1 ? '' : 's'}</Button></>}>
        <UserPicker selected={guests} onChange={setGuests} />
      </Modal>}
    </div>
  )
}
