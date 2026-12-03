import { Link } from 'react-router-dom'
import { CalendarPlus, CalendarX, Film } from 'lucide-react'
import { download } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useTick } from '../lib/hooks'
import { fmtDay, fmtTime, fmtRuntime, countdown } from '../lib/format'
import Poster from '../components/Poster'
import { Button, IconButton, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/Ui'
import { useToast } from '../lib/toast'

export function TimetableSkeleton({ rows = 4 }) {
  return (
    <div className="timetable" aria-busy="true" aria-label="Loading showtimes">
      <Skeleton width={160} height={22} style={{ margin: '24px 0 8px' }} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="slot"><Skeleton height={24} /><Skeleton variant="poster" /><div><Skeleton width="50%" height={18} /><Skeleton width="70%" style={{ marginTop: 8 }} /></div><Skeleton width={90} height={32} /></div>
      ))}
    </div>
  )
}

export function Timetable({ screenings, onCalendar, canCalendar }) {
  useTick(1000)
  const days = []
  screenings.forEach((s) => {
    const day = fmtDay(s.starts_at)
    if (!days.length || days[days.length - 1].day !== day) days.push({ day, items: [] })
    days[days.length - 1].items.push(s)
  })

  return (
    <div className="timetable">
      {days.map((d) => (
        <section key={d.day} aria-label={d.day}>
          <h3 className="timetable__day">{d.day}</h3>
          {d.items.map((s) => {
            const left = new Date(s.starts_at) - Date.now()
            const live = left <= 0
            return (
              <div key={s.id} className="slot">
                <div className="slot__time">{live ? <span className="live-text"><span className="live-dot" />Live</span> : fmtTime(s.starts_at)}</div>
                <Link to={`/movies/${s.movie.id}`} tabIndex={-1} aria-hidden><Poster movie={s.movie} decorative /></Link>
                <div style={{ minWidth: 0 }}>
                  <Link to={`/screenings/${s.id}`} className="slot__title" style={{ color: 'inherit', textDecoration: 'none' }}>{s.movie.title}</Link>
                  <div className="slot__meta">
                    {[s.title, s.movie.genres?.map((g) => g.name).join(', '), s.movie.runtime && fmtRuntime(s.movie.runtime)].filter(Boolean).join(' · ')}
                    {!live && left < 3600000 && <> · <strong>starts in {countdown(left)}</strong></>}
                  </div>
                </div>
                <div className="slot__actions">
                  {canCalendar && !live && <IconButton icon={CalendarPlus} label="Add to calendar" variant="ghost" size="sm" onClick={() => onCalendar(s)} />}
                  <Button to={`/screenings/${s.id}`} size="sm" variant={live ? 'primary' : 'outline'}>{live ? 'Join now' : 'Details'}</Button>
                </div>
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}

export function useCalendarDownload() {
  const toast = useToast()
  return async (s) => {
    try {
      await download(`/calendar/screenings/${s.id}`, `screening-${s.id}.ics`)
      toast('Calendar file downloaded. Open it to add the screening.')
    } catch { toast('We couldn’t create the calendar file. Please try again.', 'error') }
  }
}

export default function Schedule() {
  const { user } = useAuth()
  const calendar = useCalendarDownload()
  const { data, loading, error, reload } = useApi('/screenings', { days: 14 })
  const all = data ? [...data.live, ...data.upcoming] : []

  return (
    <div className="container page">
      <PageHeader
        title="Showtimes"
        description="Live screenings start at the same second for everyone. Join late and you land exactly where the film is."
        actions={<Button to="/browse?has_video=1" icon={Film}>Watch on demand</Button>}
      />
      {loading && !data && <TimetableSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && all.length === 0 && (
        <EmptyState icon={CalendarX} title="Nothing scheduled yet" action={<Button to="/browse?has_video=1" variant="primary">Browse films to stream</Button>}>
          The next two weeks are empty. Check back soon, or start a film on your own.
        </EmptyState>
      )}
      {all.length > 0 && <Timetable screenings={all} onCalendar={calendar} canCalendar={!!user} />}
    </div>
  )
}
