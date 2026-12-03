import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UserCheck, UserPlus, Users } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { useApi } from '../lib/hooks'
import { timeAgo } from '../lib/format'
import Avatar from '../components/Avatar'
import Poster from '../components/Poster'
import { Stars } from '../components/Stars'
import { Button, Card, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton } from '../components/Ui'
import { useToast } from '../lib/toast'

export function ActivityLine({ a }) {
  const movie = a.movie && <Link to={`/movies/${a.movie.id}`}>{a.movie.title}</Link>
  switch (a.type) {
    case 'reviewed': return <>reviewed {movie}</>
    case 'rated': return <>rated {movie} {a.meta?.rating != null && <Stars value={a.meta.rating} />}</>
    case 'watched': return <>watched {movie}</>
    case 'created_list': return <>made a list: {a.movie_list ? <Link to={`/lists/${a.movie_list.id}`}>{a.movie_list.title}</Link> : 'a list'}</>
    case 'followed': return <>started following {a.target_user ? <Link to={`/u/${a.target_user.username}`}>{a.target_user.name}</Link> : 'someone'}</>
    default: return a.type
  }
}

export function FollowButton({ user, onChange, size = 'sm' }) {
  const toast = useToast()
  const [following, setFollowing] = useState(user.is_following)
  const [busy, setBusy] = useState(false)
  useEffect(() => setFollowing(user.is_following), [user.is_following])
  const toggle = async () => {
    setBusy(true)
    try {
      if (following) await api.delete(`/users/${user.id}/follow`)
      else await api.post(`/users/${user.id}/follow`)
      setFollowing(!following)
      toast(following ? `Unfollowed ${user.name}.` : `You’re now following ${user.name}.`)
      onChange?.(!following)
    } catch (e) { toast(errorMessage(e), 'error') } finally { setBusy(false) }
  }
  return (
    <Button size={size} variant={following ? 'outline' : 'secondary'} icon={following ? UserCheck : UserPlus} loading={busy} onClick={toggle} aria-pressed={following} aria-label={`${following ? 'Unfollow' : 'Follow'} ${user.name}`}>
      {following ? 'Following' : 'Follow'}
    </Button>
  )
}

function PersonRow({ p, follow }) {
  return (
    <div className="cluster cluster--between">
      <Link to={`/u/${p.username}`} className="cluster" style={{ '--gap': '10px', color: 'inherit', textDecoration: 'none' }}>
        <Avatar user={p} size="sm" />
        <span className="text-sm"><strong>{p.name}</strong><br /><span className="subtle">@{p.username}</span></span>
      </Link>
      <FollowButton user={follow} />
    </div>
  )
}

function FindPeople() {
  const [q, setQ] = useState('')
  const [people, setPeople] = useState(null)
  useEffect(() => {
    const id = setTimeout(() => api.get('/users', { params: { q: q || undefined } }).then((r) => setPeople(r.data)).catch(() => setPeople([])), 250)
    return () => clearTimeout(id)
  }, [q])
  return (
    <Card title="Find people">
      <div className="stack" style={{ '--gap': '12px' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Name or username" label="Search people" />
        {people === null && [1, 2, 3].map((i) => <Skeleton key={i} height={36} />)}
        {people?.length === 0 && <p className="text-sm muted">Nobody matches “{q}”.</p>}
        {people?.slice(0, 8).map((p) => <PersonRow key={p.id} p={p} follow={p} />)}
      </div>
    </Card>
  )
}

export default function Feed() {
  const { data, loading, error, reload } = useApi('/feed')

  return (
    <div className="container page">
      <PageHeader title="Friends" description="What the people you follow are watching, rating and listing." />
      <div className="split">
        <div>
          {loading && !data && [1, 2, 3, 4].map((i) => <div key={i} className="feed-item"><Skeleton variant="circle" width={36} height={36} /><div><Skeleton width="60%" /><Skeleton width="30%" style={{ marginTop: 8 }} /></div><Skeleton variant="poster" /></div>)}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data?.activities.length === 0 && (
            <EmptyState icon={Users} title="Your feed is quiet">Follow a few people and their reviews, ratings and lists will show up here.</EmptyState>
          )}
          {data?.activities.map((a) => (
            <article key={a.id} className="feed-item">
              <Link to={`/u/${a.user.username}`} tabIndex={-1} aria-hidden><Avatar user={a.user} /></Link>
              <div>
                <div className="feed-item__line"><Link to={`/u/${a.user.username}`}>{a.user.name}</Link> <ActivityLine a={a} /></div>
                <div className="text-xs subtle">{timeAgo(a.created_at)}</div>
                {a.review?.body && <blockquote>{a.review.body} {a.review.rating != null && <Stars value={a.review.rating} />}</blockquote>}
              </div>
              {a.movie ? <Link to={`/movies/${a.movie.id}`} tabIndex={-1} aria-hidden><Poster movie={a.movie} decorative /></Link> : <span />}
            </article>
          ))}
        </div>
        <div className="stack">
          <FindPeople />
          {data?.suggestions?.length > 0 && (
            <Card title="Active members" subtitle="People with lots of recent activity">
              <div className="stack" style={{ '--gap': '12px' }}>
                {data.suggestions.map((p) => <PersonRow key={p.id} p={p} follow={{ ...p, is_following: false }} />)}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
