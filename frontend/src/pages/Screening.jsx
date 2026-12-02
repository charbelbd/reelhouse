import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, chatApi, download, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { serverNow, syncClock } from '../lib/clock'
import { useDimmed, useTick } from '../lib/hooks'
import { countdown, fmtClock, fmtDay, fmtTime } from '../lib/format'
import Chat from '../components/Chat'
import { Armchair, CalendarPlus, Check, Info, Maximize, Play, Star, Ticket, Users, Volume2, VolumeX } from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, PageHeader, Skeleton } from '../components/Ui'
import { useToast } from '../lib/toast'

const EMOJIS = ['👏', '😂', '😮', '😢', '❤️', '🔥', '🍿', '😱']

export default function Screening() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [s, setS] = useState(null)
  const [error, setError] = useState(null)
  const [seated, setSeated] = useState(false)
  const [muted, setMuted] = useState(false)
  const [reactions, setReactions] = useState([])
  const [viewers, setViewers] = useState(null)
  const videoRef = useRef(null)
  const loggedWatch = useRef(false)
  useDimmed(true)
  useTick(500)

  useEffect(() => {
    syncClock()
    api.get(`/screenings/${id}`).then((r) => setS(r.data)).catch((e) => setError(errorMessage(e)))
  }, [id])

  const duration = s ? (s.movie.video_duration || (s.movie.runtime || 120) * 60) : 0
  const position = s ? (serverNow() - new Date(s.starts_at).getTime()) / 1000 : 0
  const state = !s ? 'loading' : position < 0 ? 'waiting' : position >= duration ? 'ended' : 'live'

  const sync = useCallback(() => {
    const v = videoRef.current
    if (!v || !s) return
    const expected = (serverNow() - new Date(s.starts_at).getTime()) / 1000
    if (expected < 0 || expected >= duration) {
      if (!v.paused) v.pause()
      return
    }
    if (Math.abs(v.currentTime - expected) > 1.5) v.currentTime = expected
    if (v.paused && seated) {
      v.play().catch(() => {
        v.muted = true
        setMuted(true)
        v.play().catch(() => {})
      })
    }
    if (user && !loggedWatch.current && expected > duration / 2) {
      loggedWatch.current = true
      api.post(`/movies/${s.movie.id}/watched`, { source: 'screening' }).catch(() => {})
    }
  }, [s, duration, seated, user])

  useEffect(() => {
    if (!seated) return
    sync()
    const id2 = setInterval(sync, 1000)
    return () => clearInterval(id2)
  }, [seated, sync])

  const onSeeked = () => sync()

  const addReaction = useCallback((e) => {
    const key = Math.random()
    setReactions((r) => [...r.slice(-20), { key, emoji: e.emoji, left: Math.random() * 40 }])
    setTimeout(() => setReactions((r) => r.filter((x) => x.key !== key)), 2700)
  }, [])

  const react = (emoji) => {
    if (!user) return toast('Log in to send reactions.', 'info')
    chatApi.post(`/rooms/screening-${id}/reactions`, { emoji }).catch((e) => toast(errorMessage(e), 'error'))
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  const fullscreen = () => videoRef.current?.parentElement?.requestFullscreen?.()

  if (error) {
    return (
      <div className="container page">
        <EmptyState icon={Ticket} title="You can’t enter this screening" action={<Button to="/schedule" variant="primary">See all showtimes</Button>}>{error}</EmptyState>
      </div>
    )
  }
  if (!s) {
    return (
      <div className="container page" aria-busy="true">
        <Skeleton width="30%" /><Skeleton variant="title" style={{ marginTop: 12, marginBottom: 24 }} />
        <div className="room"><div className="screen" /><Skeleton height={520} /></div>
      </div>
    )
  }

  const pct = Math.min(100, Math.max(0, (position / duration) * 100))

  return (
    <div className="container page">
      <PageHeader
        breadcrumbs={[{ label: 'Showtimes', to: '/schedule' }, { label: s.movie.title }]}
        title={s.movie.title}
        docTitle={`Live: ${s.movie.title}`}
        description={`${s.movie_night ? `Private screening for “${s.movie_night.title}”` : s.title || 'Live screening'} · ${fmtDay(s.starts_at)} at ${fmtTime(s.starts_at)}`}
        actions={<>
          {viewers && <Badge tone="info" icon={Users}>{viewers.count} watching</Badge>}
          {user && state === 'waiting' && <Button size="sm" icon={CalendarPlus} onClick={() => download(`/calendar/screenings/${s.id}`, `screening-${s.id}.ics`)}>Add to calendar</Button>}
          <Button size="sm" icon={Info} to={`/movies/${s.movie.id}`}>About the film</Button>
        </>}
      />

      <div className="room">
        <div>
          <div className="screen">
            <video ref={videoRef} src={s.video_url} preload="auto" playsInline onSeeked={onSeeked} onPause={() => seated && state === 'live' && setTimeout(sync, 300)} aria-label={`${s.movie.title}, live`} />
            {state === 'live' && seated && <Badge tone="live" className="screen__live"><span className="live-dot" style={{ background: '#fff' }} />Live</Badge>}
            <div className="screen__reactions" aria-hidden="true">
              {reactions.map((r) => <span key={r.key} style={{ left: r.left }}>{r.emoji}</span>)}
            </div>

            {state === 'waiting' && (
              <div className="screen__overlay">
                <p>The film starts in</p>
                <div className="screen__big" aria-live="off">{countdown(-position * 1000)}</div>
                {!seated
                  ? <Button variant="primary" size="lg" icon={Armchair} onClick={() => setSeated(true)}>Take your seat</Button>
                  : <Badge tone="success" icon={Check}>You’re seated. It starts by itself, with sound.</Badge>}
              </div>
            )}
            {state === 'live' && !seated && (
              <div className="screen__overlay">
                <p>This screening started {fmtClock(position)} ago.</p>
                <Button variant="primary" size="lg" icon={Play} onClick={() => setSeated(true)}>Join at {fmtClock(position)}</Button>
              </div>
            )}
            {state === 'ended' && (
              <div className="screen__overlay">
                <div className="screen__big">The end</div>
                <p>Thanks for watching together.</p>
                <div className="cluster" style={{ justifyContent: 'center' }}>
                  <Button to={`/movies/${s.movie.id}#reviews`} variant="primary" icon={Star}>Rate the film</Button>
                  <Button to="/schedule" variant="outline" style={{ '--btn-ink': '#fff' }}>Next showtimes</Button>
                </div>
              </div>
            )}
          </div>

          <div className="player-bar">
            <span className="text-sm num">{fmtClock(Math.min(Math.max(position, 0), duration))} / {fmtClock(duration)}</span>
            <div className="progress" role="progressbar" aria-label="Film progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${pct}%` }} /></div>
            <IconButton icon={muted ? VolumeX : Volume2} label={muted ? 'Unmute' : 'Mute'} variant="outline" onClick={toggleMute} disabled={!seated} />
            <IconButton icon={Maximize} label="Full screen" variant="outline" onClick={fullscreen} disabled={!seated} />
          </div>
          <div className="emoji-bar" role="group" aria-label="Send a reaction">
            {EMOJIS.map((e) => <button key={e} onClick={() => react(e)} aria-label={`React with ${e}`}>{e}</button>)}
          </div>
          <p className="text-sm muted mt-4">Pausing and skipping are off so everyone stays at the same moment of the film.</p>
        </div>

        <Chat room={`screening-${s.id}`} title="Live chat" onReaction={addReaction} onViewers={setViewers} height="min(620px, 75vh)" />
      </div>
    </div>
  )
}
