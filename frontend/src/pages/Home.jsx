import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CloudSun, Film, Info, LocateFixed, MessagesSquare, Play, Sparkles, Users } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useLocation, useTick, useTitle } from '../lib/hooks'
import { countdown, fmtDay, fmtTime, fmtRuntime } from '../lib/format'
import Poster from '../components/Poster'
import { Shelf } from '../components/MovieCard'
import { Accordion, Button, EmptyState, Skeleton } from '../components/Ui'
import { Timetable, useCalendarDownload } from './Schedule'
import WeatherPicks from '../components/WeatherPicks'
import GenreRows from '../components/GenreRows'

function Marquee({ screening }) {
  useTick(1000)
  const m = screening.movie
  const startsIn = new Date(screening.starts_at) - Date.now()
  const live = startsIn <= 0
  return (
    <section className={`marquee ${m.backdrop_url ? 'marquee--wallpaper' : ''}`} aria-label="Now showing">
      {m.backdrop_url && <div className="marquee__wall" style={{ backgroundImage: `url(${m.backdrop_url})` }} aria-hidden />}
      <Poster movie={m} />
      <div>
        <div className="marquee__status">
          {live ? <><span className="live-dot" />Playing now</> : <>Next screening · {fmtDay(screening.starts_at)} at {fmtTime(screening.starts_at)}</>}
        </div>
        <h1 className="display marquee__title">{m.title}</h1>
        <p className="marquee__text">{screening.title && <strong style={{ color: '#F5F7FA' }}>{screening.title}. </strong>}Everyone watches together, in sync, with a live chat.</p>
        <p className="marquee__text text-sm">{[m.genres?.map((g) => g.name).join(', '), m.runtime && fmtRuntime(m.runtime)].filter(Boolean).join(' · ')}</p>
        {!live && <div className="marquee__clock" aria-live="off">Starts in {countdown(startsIn)}</div>}
        <div className="hero-actions">
          <Button to={`/screenings/${screening.id}`} variant="primary" size="lg" icon={live ? Play : Users}>{live ? 'Join the screening' : 'Take a seat'}</Button>
          <Button to={`/movies/${m.id}`} variant="outline" size="lg" icon={Info}>About the film</Button>
        </div>
      </div>
    </section>
  )
}

function MarqueeSkeleton() {
  return (
    <section className="marquee" aria-busy="true" aria-label="Loading">
      <Skeleton variant="poster" style={{ opacity: .15 }} />
      <div className="stack"><Skeleton width="30%" style={{ opacity: .15 }} /><Skeleton height={56} width="70%" style={{ opacity: .15 }} /><Skeleton width="50%" style={{ opacity: .15 }} /></div>
    </section>
  )
}

export default function Home() {
  useTitle('')
  const { user } = useAuth()
  const calendar = useCalendarDownload()
  const schedule = useApi('/screenings')
  const recs = useApi(user ? '/recommendations' : null)
  const onDemand = useApi('/movies', { has_video: 1, per_page: 10, sort: 'newest' })
  const featured = schedule.data?.live?.[0] || schedule.data?.upcoming?.[0]
  const more = schedule.data ? [...schedule.data.live, ...schedule.data.upcoming].filter((s) => s.id !== featured?.id).slice(0, 4) : []

  return (
    <div className="container page page--hero">
      {schedule.loading && !schedule.data && <MarqueeSkeleton />}
      {featured && <Marquee screening={featured} />}
      {schedule.data && !featured && (
        <section className="marquee" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <h1 className="display marquee__title">The screen is dark tonight</h1>
            <p className="marquee__text">No live screenings are scheduled. Pick something to watch on your own.</p>
            <div className="hero-actions"><Button to="/browse?has_video=1" variant="primary" size="lg" icon={Play}>Browse films</Button></div>
          </div>
        </section>
      )}

      {!user && <section className="features" aria-label="Why Reelhouse">
        <div className="card feature"><span className="feature__icon"><MessagesSquare size={20} aria-hidden /></span><h3>Watch together</h3><p>Live screenings play in sync for everyone, with a chat and reactions beside the film.</p></div>
        <div className="card feature"><span className="feature__icon"><Film size={20} aria-hidden /></span><h3>Or watch alone</h3><p>Every film in the catalog can be started right now, on your own schedule.</p></div>
        <div className="card feature"><span className="feature__icon"><Sparkles size={20} aria-hidden /></span><h3>Picked for your mood</h3><p>Recommendations from your ratings, your friends and even the weather outside.</p></div>
      </section>}

      <WeatherPicks />

      {!user && (
        <section className="section card card--glow" style={{ padding: 32 }}>
          <div className="cluster cluster--between">
            <div>
              <h2 className="h3">Watch with people, not alone</h2>
              <p className="muted mt-2">Rate films, keep a watchlist, follow friends and plan movie nights together.</p>
            </div>
            <Button to="/register" variant="primary" size="lg" iconRight={ArrowRight}>Create a free account</Button>
          </div>
        </section>
      )}

      {user && recs.data?.results?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div><h2>Picked for you, {user.name.split(' ')[0]}</h2><p>Based on your ratings, history and favourite genres.</p></div>
            <Link to="/discover">More recommendations</Link>
          </div>
          <Shelf movies={recs.data.results} label="Recommendations" />
        </section>
      )}

      <GenreRows />

      {more.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Coming up on the big screen</h2><Link to="/schedule">Full schedule</Link></div>
          <Timetable screenings={more} onCalendar={calendar} canCalendar={!!user} />
        </section>
      )}

      {onDemand.data?.data?.length > 0 && (
        <section className="section">
          <div className="section-head"><div><h2>Watch any time</h2><p>Films you can start right now, on your own schedule.</p></div><Link to="/browse?has_video=1">All streamable films</Link></div>
          <Shelf movies={onDemand.data.data} label="Streamable films" />
        </section>
      )}

      {!user && (
        <section className="section container--reading" style={{ maxWidth: 760 }}>
          <div className="section-head"><h2>Good to know</h2></div>
          <Accordion items={[
            { title: 'How do live screenings work?', content: 'At the scheduled time the film starts for everyone at once, so you all see the same scene together. Join late and you’ll jump in at the right spot.' },
            { title: 'Do I need an account?', content: 'You can browse showtimes and films without one. A free account lets you join the chat, rate films, keep a watchlist and plan movie nights.' },
            { title: 'Can I watch on my own instead?', content: 'Yes. Films marked “Watch now” can be started whenever you like, no schedule needed.' },
          ]} />
        </section>
      )}
    </div>
  )
}
