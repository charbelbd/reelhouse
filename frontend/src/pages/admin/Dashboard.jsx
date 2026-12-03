import { Link } from 'react-router-dom'
import { Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarClock, Eye, Film, Library, MessageSquareText, Plus, Star, UserPlus, Users } from 'lucide-react'
import { useApi } from '../../lib/hooks'
import { useAuth } from '../../lib/auth'
import { timeAgo } from '../../lib/format'
import Avatar from '../../components/Avatar'
import { ActivityLine } from '../Feed'
import { Alert, Button, Card, ErrorState, PageHeader, Skeleton } from '../../components/Ui'
import { ColumnChart, HBars, SentimentBar } from './Charts'

const TYPE_NAMES = { watched: 'Watched a film', reviewed: 'Wrote a review', rated: 'Rated a film', created_list: 'Made a list', followed: 'Followed someone' }
export const TYPE_ICONS = { watched: Eye, reviewed: MessageSquareText, rated: Star, created_list: Library, followed: UserPlus }

function Trend({ t }) {
  if (!t) return null
  const diff = t.current - t.previous
  if (diff === 0) return <span>Same as last week</span>
  const up = diff > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return <span><span className={up ? 'up' : ''} style={up ? undefined : { fontWeight: 700 }}><Icon size={12} aria-hidden />{up ? '+' : ''}{diff}</span> vs last week</span>
}

function Kpi({ icon: Icon, label, value, foot, to }) {
  const body = (
    <>
      <span className="kpi__label">{label}</span>
      <span className="kpi__icon"><Icon size={20} aria-hidden /></span>
      <span className="kpi__value">{value}</span>
      <span className="kpi__foot">{foot}</span>
    </>
  )
  return to ? <Link to={to} className="card card--interactive kpi">{body}</Link> : <div className="card kpi">{body}</div>
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="kpis">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="card kpi"><Skeleton width="50%" /><Skeleton variant="circle" width={40} height={40} /><Skeleton height={36} width="40%" /></div>)}</div>
      <div className="dash-grid"><div className="card span-8"><Skeleton height={300} /></div><div className="card span-4"><Skeleton height={300} /></div></div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useApi('/admin/stats')
  const header = (
    <PageHeader
      title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}`}
      docTitle="Dashboard · Admin"
      description="Here’s what’s happening on Reelhouse."
      actions={<><Button to="/admin/screenings?new=1" icon={CalendarClock}>Schedule screening</Button><Button to="/admin/movies/new" variant="primary" icon={Plus}>Add a movie</Button></>}
    />
  )
  if (error) return <>{header}<ErrorState error={error} onRetry={reload} /></>
  if (loading || !data) return <>{header}<DashboardSkeleton /></>

  const t = data.totals
  const tr = data.trends || {}
  const days = data.activity_per_day.map((d) => {
    const date = new Date(d.day + 'T12:00:00')
    return { label: String(date.getDate()), full: date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), value: d.total }
  })
  const weekTotal = data.activity_per_day.slice(-7).reduce((a, d) => a + d.total, 0)

  return (
    <div>
      {header}
      {t.needs_review > 0 && (
        <div className="mb-4">
          <Alert tone="warning" action={<Button size="sm" to="/admin/reviews?filter=flagged" iconRight={ArrowRight}>Review them</Button>}>
            <strong>{t.needs_review} flagged review{t.needs_review === 1 ? '' : 's'}</strong> {t.needs_review === 1 ? 'is' : 'are'} visible on the site. The sentiment service thinks {t.needs_review === 1 ? 'it breaks' : 'they break'} the community rules.
          </Alert>
        </div>
      )}

      <div className="kpis">
        <Kpi icon={Users} label="Members" value={t.users} to="/admin/users" foot={<Trend t={tr.users} />} />
        <Kpi icon={Eye} label="Films watched" value={t.views} foot={<Trend t={tr.views} />} />
        <Kpi icon={MessageSquareText} label="Reviews" value={t.reviews} to="/admin/reviews" foot={<><Trend t={tr.reviews} /> · {t.hidden_reviews} hidden</>} />
        <Kpi icon={Film} label="Films in catalog" value={t.movies} to="/admin/movies" foot={`${t.movies_with_video} streamable`} />
        <Kpi icon={CalendarClock} label="Upcoming screenings" value={t.upcoming_screenings} to="/admin/screenings" foot="Public showtimes" />
        <Kpi icon={Library} label="Lists" value={t.lists} foot={<Trend t={tr.lists} />} />
      </div>

      <div className="dash-grid">
        <Card className="span-8" title="Member activity" subtitle={`${weekTotal} actions in the last 7 days · today highlighted`}>
          <ColumnChart data={days} label="Member actions per day, last 14 days" />
        </Card>
        <Card className="span-4" title="What people do" subtitle="All time">
          <HBars rows={Object.entries(data.activity_by_type).sort((a, b) => b[1] - a[1])} value={([, v]) => v} label={([k]) => TYPE_NAMES[k] || k} />
        </Card>

        <Card className="span-6" title="Most watched" actions={<Link to="/admin/movies" className="text-sm">All movies</Link>}>
          <HBars rows={data.most_watched} value={(r) => r.views} label={(r) => <Link to={`/admin/movies/${r.movie_id}`}>{r.movie?.title}</Link>} />
        </Card>
        <Card className="span-6" title="Highest rated by members" subtitle="Average stars, out of 5">
          <HBars rows={data.top_rated} max={5} value={(m) => Number(m.reviews_avg_rating)} format={(v) => v.toFixed(1)} label={(m) => <Link to={`/movies/${m.id}`}>{m.title}</Link>} color="var(--chart-accent)" />
        </Card>

        <Card className="span-4" title="Popular genres" subtitle="Views plus reviews">
          <HBars rows={data.popular_genres.filter((g) => g.score > 0)} value={(g) => g.score} label={(g) => g.name} />
        </Card>
        <Card className="span-4" title="Review sentiment" subtitle="Classified by the sentiment service">
          <SentimentBar counts={data.sentiments} />
          <h3 className="h6 mt-6 mb-4">Most active this month</h3>
          <div className="stack" style={{ '--gap': '8px' }}>
            {data.most_active_users.map((u) => (
              <Link key={u.id} to={`/u/${u.username}`} className="cluster" style={{ '--gap': '10px', color: 'inherit', textDecoration: 'none' }}>
                <Avatar user={u} size="sm" /><span className="grow text-sm" style={{ fontWeight: 600 }}>{u.name}</span><span className="text-xs subtle num">{u.activities_count} actions</span>
              </Link>
            ))}
          </div>
        </Card>
        <Card className="span-4" title="Recent activity" flush actions={<Link to="/admin/activity" className="text-sm">View log</Link>}>
          {!data.recent_activity?.length && <p className="text-sm muted" style={{ padding: 20 }}>Nothing yet.</p>}
          <ul className="activity">
            {data.recent_activity?.map((a) => {
              const Icon = TYPE_ICONS[a.type] || Activity
              return (
                <li key={a.id} style={{ padding: '10px 16px' }}>
                  <span className="activity__icon"><Icon size={14} aria-hidden /></span>
                  <span className="text-sm"><Link to={`/u/${a.user?.username}`}>{a.user?.name}</Link> <ActivityLine a={a} /></span>
                  <time dateTime={a.created_at}>{timeAgo(a.created_at)}</time>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
      {t.banned_users > 0 && <p className="text-sm muted mt-5 cluster" style={{ '--gap': '6px' }}><AlertTriangle size={14} aria-hidden />{t.banned_users} suspended account{t.banned_users === 1 ? '' : 's'}. <Link to="/admin/users?filter=banned">Manage</Link></p>}
    </div>
  )
}
