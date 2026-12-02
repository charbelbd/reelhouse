import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Calendar, CalendarPlus, Clock, Film, Plus } from 'lucide-react'
import { api, download, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useTitle } from '../lib/hooks'
import { fmtDate, fmtRuntime } from '../lib/format'
import Poster from '../components/Poster'
import { Badge, Breadcrumbs, Button, EmptyState, LoginPrompt, Skeleton } from '../components/Ui'
import { useToast } from '../lib/toast'

export default function TmdbMovie() {
  const { tmdbId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const { data: m, loading, error } = useApi(`/tmdb/movies/${tmdbId}`)
  useTitle(m?.title)

  const bring = async () => {
    setBusy(true)
    try {
      const { data } = await api.post(`/movies/tmdb/${tmdbId}`)
      navigate(`/movies/${data.id}`)
    } catch (e) {
      toast(errorMessage(e), 'error')
      setBusy(false)
    }
  }

  if (loading) return <div className="container page"><div className="backdrop"><div className="backdrop__inner"><Skeleton variant="poster" style={{ opacity: .15 }} /><Skeleton height={64} width="60%" style={{ opacity: .15 }} /></div></div></div>
  if (error) return <div className="container page"><EmptyState icon={Film} title="We couldn’t load this film" action={<Button to="/discover" variant="primary">Back to Discover</Button>}>{error}</EmptyState></div>
  const future = m.release_date && new Date(m.release_date) > new Date()

  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Discover', to: '/discover' }, { label: m.title }]} />
      <section className="backdrop">
        <div className="backdrop__bg" style={{ backgroundImage: `url(${m.backdrop_url || m.poster_url})` }} />
        <div className="backdrop__inner">
          <Poster movie={m} />
          <div>
            <Badge className="mb-4">From The Movie Database</Badge>
            <h1 className="mt-2">{m.title}</h1>
            <div className="facts">
              {m.release_date && <span><Calendar size={14} aria-hidden /><strong>{future ? 'Out' : 'Released'}</strong> {fmtDate(m.release_date)}</span>}
              {m.runtime > 0 && <span><Clock size={14} aria-hidden /><strong>Runtime</strong> {fmtRuntime(m.runtime)}</span>}
              {m.tmdb_rating > 0 && <span><strong>TMDB</strong> {m.tmdb_rating}/10</span>}
              {m.directors.length > 0 && <span><strong>Directed by</strong> {m.directors.map((d) => d.name).join(', ')}</span>}
            </div>
            <div className="chips mb-4">{m.genres.map((g) => <span key={g.tmdb_id} className="badge">{g.name}</span>)}</div>
            <p>{m.overview}</p>
            <div className="hero-actions">
              {m.local_id
                ? <Button to={`/movies/${m.local_id}`} variant="primary" size="lg" iconRight={ArrowRight}>Open on Reelhouse</Button>
                : user && <Button variant="primary" size="lg" icon={Plus} loading={busy} onClick={bring}>Rate, review or save it</Button>}
              {future && <Button variant="outline" icon={CalendarPlus} onClick={() => download(`/calendar/tmdb/${tmdbId}`, `release-${tmdbId}.ics`).catch(() => toast('We couldn’t create the calendar file.', 'error'))}>Release reminder</Button>}
            </div>
            {!user && !m.local_id && <div className="mt-4" style={{ color: '#C8D6D3' }}><LoginPrompt>to rate and save this film.</LoginPrompt></div>}
          </div>
        </div>
      </section>

      {m.trailer_key && (
        <section className="section">
          <div className="section-head"><h2>Trailer</h2></div>
          <iframe className="trailer" src={`https://www.youtube-nocookie.com/embed/${m.trailer_key}`} title={`${m.title} trailer`} allow="encrypted-media; picture-in-picture" allowFullScreen />
        </section>
      )}

      {m.cast.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Cast</h2></div>
          <div className="people">
            {m.cast.map((c) => (
              <div key={c.tmdb_id} className="person">
                <span className="person__face">{c.profile_url ? <img src={c.profile_url} alt="" /> : c.name[0]}</span>
                <span><span className="person__name">{c.name}</span><span className="person__role" style={{ display: 'block' }}>{c.character}</span></span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
