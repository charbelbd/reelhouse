import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, download, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useTitle } from '../lib/hooks'
import { fmtDate, fmtDay, fmtRuntime, fmtTime, timeAgo } from '../lib/format'
import Poster from '../components/Poster'
import { Shelf } from '../components/MovieCard'
import { StarInput, Stars } from '../components/Stars'
import Avatar from '../components/Avatar'
import Chat from '../components/Chat'
import AddToList from '../components/AddToList'
import { Bookmark, BookmarkCheck, CalendarPlus, Calendar, Clock, Eye, EyeOff, Film, ListPlus, MessageSquareText, Play, Star, Trash2 } from 'lucide-react'
import { Badge, Breadcrumbs, Button, Card, EmptyState, ErrorState, Field, LoginPrompt, Pagination, Skeleton, Textarea, useConfirm } from '../components/Ui'
import SentimentBadge from '../components/Sentiment'
import { useToast } from '../lib/toast'

function ReviewForm({ movie, mine, onSaved }) {
  const toast = useToast()
  const [rating, setRating] = useState(mine?.rating || 0)
  const [body, setBody] = useState(mine?.body || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => { setRating(mine?.rating || 0); setBody(mine?.body || '') }, [mine])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.post(`/movies/${movie.id}/reviews`, { rating, body: body.trim() || null })
      toast(mine ? 'Review updated.' : 'Thanks! Your review is published.')
      onSaved(data.review)
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const confirm = useConfirm()
  const remove = async () => {
    if (!(await confirm({ title: 'Delete your review?', message: 'Your rating and text will be removed. This can’t be undone.', confirmLabel: 'Delete review', tone: 'danger' }))) return
    try {
      await api.delete(`/reviews/${mine.id}`)
      toast('Review deleted.')
      onSaved(null)
    } catch (err) { toast(errorMessage(err), 'error') }
  }

  return (
    <Card title={mine ? 'Your review' : 'Rate this film'} as="form" onSubmit={save}>
      <div className="stack" style={{ '--gap': '12px' }}>
        <div><StarInput value={rating} onChange={setRating} />{!rating && <p className="help mt-2">Choose 1 to 5 stars.</p>}</div>
        <Field label="Review" optional hint={`${body.length}/3000`}>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} placeholder="What did you think?" />
        </Field>
        <div className="cluster">
          <Button type="submit" variant="primary" loading={saving} disabled={!rating}>{mine ? 'Update review' : 'Publish'}</Button>
          {mine && <Button variant="danger-ghost" icon={Trash2} onClick={remove}>Delete</Button>}
          {mine?.sentiment && <SentimentBadge value={mine.sentiment} prefix="Reads as " />}
        </div>
      </div>
    </Card>
  )
}

function Reviews({ movie, me, onMine }) {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [sentiment, setSentiment] = useState('')
  const { data, loading, error, reload } = useApi(`/movies/${movie.id}/reviews`, { page, sentiment: sentiment || undefined })

  const saved = (review) => { onMine(review); reload() }
  const max = data ? Math.max(1, ...Object.values(data.breakdown || {})) : 1

  return (
    <section className="section" id="reviews">
      <div className="section-head"><h2>Reviews</h2></div>
      <div className="split">
        <div>
          <div className="chips mb-4" role="group" aria-label="Filter reviews by tone">
            {[['', 'All'], ['positive', 'Positive'], ['neutral', 'Mixed'], ['negative', 'Negative']].map(([v, l]) => (
              <button key={v} className="chip" aria-pressed={sentiment === v} onClick={() => { setSentiment(v); setPage(1) }}>{l}{v && data?.sentiments?.[v] ? <span className="count">{data.sentiments[v]}</span> : null}</button>
            ))}
          </div>
          {loading && !data && [1, 2, 3].map((i) => <div key={i} className="review"><Skeleton width="40%" /><Skeleton width="90%" style={{ marginTop: 10 }} /></div>)}
          {error && <ErrorState error={error} onRetry={reload} compact />}
          {data?.reviews.data.length === 0 && (
            <EmptyState compact icon={MessageSquareText} title={sentiment ? 'No reviews with this tone' : 'No reviews yet'}>
              {sentiment ? 'Try another filter.' : 'Be the first to share what you thought.'}
            </EmptyState>
          )}
          {data?.reviews.data.map((r) => (
            <article key={r.id} className="review">
              <div className="review__head">
                <Link to={`/u/${r.user.username}`} aria-hidden tabIndex={-1}><Avatar user={r.user} size="sm" /></Link>
                <Link to={`/u/${r.user.username}`}>{r.user.name}</Link>
                <Stars value={r.rating} />
                <SentimentBadge value={r.sentiment} />
                <span className="text-xs subtle">{timeAgo(r.created_at)}</span>
              </div>
              {r.body ? <p>{r.body}</p> : <p className="text-sm muted">Rated without a written review.</p>}
            </article>
          ))}
          <Pagination data={data?.reviews} onPage={setPage} />
        </div>
        <div className="stack">
          {data && data.total > 0 && (
            <Card>
              <div className="score"><span className="score__value">{data.average?.toFixed(1)}</span><div><Stars value={data.average} big /><div className="text-sm muted">{data.total} rating{data.total > 1 ? 's' : ''}</div></div></div>
              <div className="rating-bars" aria-label="Ratings breakdown">
                {[5, 4, 3, 2, 1].map((n) => (
                  <div key={n} className="rating-bars__row"><span>{n}★</span><div className="rating-bars__track"><div className="rating-bars__fill" style={{ width: `${((data.breakdown[n] || 0) / max) * 100}%` }} /></div><span className="num">{data.breakdown[n] || 0}</span></div>
                ))}
              </div>
            </Card>
          )}
          {user ? <ReviewForm movie={movie} mine={me?.review} onSaved={saved} /> : <Card><LoginPrompt>to rate this film.</LoginPrompt></Card>}
        </div>
      </div>
    </section>
  )
}

export default function Movie() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const { data: movie, setData, loading, error } = useApi(`/movies/${id}`)
  const similar = useApi(`/movies/${id}/similar`)
  const [listOpen, setListOpen] = useState(false)
  useTitle(movie?.title)

  useEffect(() => { if (window.location.hash === '#reviews' && movie) document.getElementById('reviews')?.scrollIntoView() }, [movie])

  if (loading && !movie) {
    return (
      <div className="container page" aria-busy="true">
        <div className="backdrop"><div className="backdrop__inner"><Skeleton variant="poster" style={{ opacity: .15 }} /><div className="stack"><Skeleton height={64} width="60%" style={{ opacity: .15 }} /><Skeleton width="80%" style={{ opacity: .15 }} /><Skeleton width="70%" style={{ opacity: .15 }} /></div></div></div>
      </div>
    )
  }
  if (error) return <div className="container page"><EmptyState icon={Film} title="We couldn’t find this film" action={<Button to="/browse" variant="primary">Browse films</Button>}>{error}</EmptyState></div>
  const me = movie.me
  const setMe = (patch) => setData({ ...movie, me: { ...me, ...patch } })

  const toggleWatchlist = async () => {
    try {
      if (me.in_watchlist) { await api.delete(`/watchlist/${movie.id}`); setMe({ in_watchlist: false }); toast('Removed from your watchlist.') }
      else { await api.post(`/watchlist/${movie.id}`); setMe({ in_watchlist: true }); toast('Added to your watchlist.') }
    } catch (e) { toast(errorMessage(e), 'error') }
  }

  const toggleWatched = async () => {
    try {
      const { data } = await api.post(`/watchlist/${movie.id}/toggle-watched`)
      setMe({ in_watchlist: true, is_watched: data.item.is_watched })
      toast(data.item.is_watched ? 'Marked as watched.' : 'Marked as not watched.')
    } catch (e) { toast(errorMessage(e), 'error') }
  }

  const future = movie.release_date && new Date(movie.release_date) > new Date()
  const directors = movie.directors || []

  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Browse', to: '/browse' }, { label: movie.title }]} />
      <section className={`backdrop ${movie.backdrop_url ? 'backdrop--wallpaper' : ''}`}>
        <div className="backdrop__bg" style={{ backgroundImage: `url(${movie.backdrop_url || movie.poster_url})` }} />
        <div className="backdrop__inner">
          <Poster movie={movie} />
          <div>
            <h1>{movie.title}</h1>
            <div className="facts">
              {movie.release_date && <span><Calendar size={14} aria-hidden /><strong>{future ? 'Out' : 'Released'}</strong> {fmtDate(movie.release_date)}</span>}
              {movie.runtime > 0 && <span><Clock size={14} aria-hidden /><strong>Runtime</strong> {fmtRuntime(movie.runtime)}</span>}
              {movie.reviews_avg_rating && <span><Star size={14} aria-hidden /><strong>Members</strong> {Number(movie.reviews_avg_rating).toFixed(1)} ({movie.reviews_count})</span>}
              {movie.tmdb_rating > 0 && <span><strong>TMDB</strong> {movie.tmdb_rating}/10</span>}
              {directors.length > 0 && <span><strong>Directed by</strong> {directors.map((d, i) => <span key={d.id}>{i > 0 && ', '}<Link to={`/people/${d.id}`}>{d.name}</Link></span>)}</span>}
            </div>
            <div className="chips mb-4">
              {movie.genres.map((g) => <Link key={g.id} to={`/browse?genre=${g.slug}`} className="badge">{g.name}</Link>)}
            </div>
            {movie.overview && <p>{movie.overview}</p>}
            <div className="hero-actions">
              {movie.has_video && <Button to={`/watch/${movie.id}`} variant="primary" size="lg" icon={Play}>Watch now</Button>}
              {user && <Button variant="outline" icon={me.in_watchlist ? BookmarkCheck : Bookmark} onClick={toggleWatchlist} aria-pressed={me.in_watchlist}>{me.in_watchlist ? 'In watchlist' : 'Watchlist'}</Button>}
              {user && <Button variant="outline" icon={me.is_watched ? Eye : EyeOff} onClick={toggleWatched} aria-pressed={me.is_watched}>{me.is_watched ? 'Watched' : 'Mark watched'}</Button>}
              {user && <Button variant="outline" icon={ListPlus} onClick={() => setListOpen(true)}>{me.list_ids.length ? `In ${me.list_ids.length} list${me.list_ids.length > 1 ? 's' : ''}` : 'Add to list'}</Button>}
              {future && <Button variant="outline" icon={CalendarPlus} onClick={() => download(`/calendar/movies/${movie.id}`, 'release.ics')}>Release reminder</Button>}
            </div>
            {!user && <div className="mt-4" style={{ color: '#C8D6D3' }}><LoginPrompt>to save and rate this film.</LoginPrompt></div>}
          </div>
        </div>
      </section>

      {movie.screenings?.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>On the big screen</h2><Link to="/schedule">All showtimes</Link></div>
          <div className="stack" style={{ '--gap': '8px' }}>
            {movie.screenings.map((s) => (
              <div key={s.id} className="card" style={{ padding: '12px 20px' }}>
                <div className="cluster cluster--between">
                  <span>{s.status === 'live' ? <><span className="live-text"><span className="live-dot" />Playing now</span> · started at {fmtTime(s.starts_at)}</> : <><strong>{fmtDay(s.starts_at)}</strong> at {fmtTime(s.starts_at)}</>}{s.title ? ` · ${s.title}` : ''}</span>
                  <Button to={`/screenings/${s.id}`} size="sm" variant={s.status === 'live' ? 'primary' : 'outline'}>{s.status === 'live' ? 'Join now' : 'Take a seat'}</Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {movie.trailer_key && (
        <section className="section">
          <div className="section-head"><h2>Trailer</h2></div>
          <iframe className="trailer" src={`https://www.youtube-nocookie.com/embed/${movie.trailer_key}`} title={`${movie.title} trailer`} allow="encrypted-media; picture-in-picture" allowFullScreen />
        </section>
      )}

      {movie.cast?.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Cast</h2></div>
          <div className="people">
            {movie.cast.map((c) => (
              <Link key={c.id} to={`/people/${c.id}`} className="person">
                <span className="person__face">{c.profile_url ? <img src={c.profile_url} alt="" /> : c.name[0]}</span>
                <span><span className="person__name">{c.name}</span>{c.pivot?.character && <span className="person__role" style={{ display: 'block' }}>{c.pivot.character}</span>}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Reviews movie={movie} me={me} onMine={(review) => setMe({ review })} />

      <section className="section">
        <div className="split">
          <div>
            <div className="section-head"><h2>If you liked this</h2></div>
            {similar.data?.length ? <Shelf movies={similar.data} label="Similar films" /> : <p className="muted">No similar films yet.</p>}
          </div>
          <Chat room={`movie-${movie.id}`} title="Discussion" height="420px" />
        </div>
      </section>

      {listOpen && <AddToList movie={movie} inLists={me.list_ids} onClose={() => setListOpen(false)} onChange={(ids) => setMe({ list_ids: ids })} />}
    </div>
  )
}
