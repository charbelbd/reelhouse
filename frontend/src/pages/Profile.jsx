import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EyeOff, Pencil, UserX } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useApi, useTitle } from '../lib/hooks'
import { fmtDate, timeAgo } from '../lib/format'
import Avatar from '../components/Avatar'
import Poster from '../components/Poster'
import { Stars } from '../components/Stars'
import { Badge, Button, Card, EmptyState, Modal, PageSkeleton, Skeleton } from '../components/Ui'
import { ActivityLine, FollowButton } from './Feed'
import { ListCard } from './Lists'

function PeopleModal({ title, url, onClose }) {
  const { data, error } = useApi(url)
  return (
    <Modal size="sm" title={title} onClose={onClose}>
      {!data && !error && [1, 2, 3].map((i) => <Skeleton key={i} height={32} style={{ marginBottom: 8 }} />)}
      {error && <p className="muted">{error}</p>}
      {data?.length === 0 && <p className="muted">Nobody yet.</p>}
      <div className="stack" style={{ '--gap': '4px' }}>
        {data?.map((p) => <Link key={p.id} to={`/u/${p.username}`} onClick={onClose} className="menu__item"><Avatar user={p} size="sm" />{p.name}<span className="subtle text-xs">@{p.username}</span></Link>)}
      </div>
    </Modal>
  )
}

const Hidden = ({ what }) => <p className="muted text-sm" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><EyeOff size={14} aria-hidden />{what} are private.</p>

export default function Profile() {
  const { username } = useParams()
  const { user } = useAuth()
  const { data: p, loading, error, reload } = useApi(`/users/${username}`)
  const [modal, setModal] = useState(null)
  useTitle(p?.name)

  if (loading && !p) return <div className="container page"><PageSkeleton /></div>
  if (error) return <div className="container page"><EmptyState icon={UserX} title="We couldn’t find this member" action={<Button to="/feed" variant="primary">Find people</Button>}>{error}</EmptyState></div>

  return (
    <div className="container page">
      <div className="profile-head">
        <Avatar user={p} size="xl" />
        <div>
          <h1>{p.name}</h1>
          <div className="profile-head__sub">@{p.username} · member since {fmtDate(p.joined_at, { month: 'long', year: 'numeric' })} {p.role === 'admin' && <Badge tone="brass">Reelhouse team</Badge>}</div>
          {p.bio && <p className="mt-2">{p.bio}</p>}
          <div className="stat-row">
            <div className="stat"><strong className="num">{p.stats.watched ?? 'Private'}</strong><span>films watched</span></div>
            <div className="stat"><strong className="num">{p.stats.reviews ?? 'Private'}</strong><span>reviews</span></div>
            <button className="stat" onClick={() => setModal('followers')}><strong className="num">{p.followers_count}</strong><span>followers</span></button>
            <button className="stat" onClick={() => setModal('following')}><strong className="num">{p.following_count}</strong><span>following</span></button>
          </div>
        </div>
        <div className="profile-head__action">
          {p.is_me ? <Button to="/settings" icon={Pencil}>Edit profile</Button> : user && <FollowButton user={p} onChange={reload} size="md" />}
        </div>
      </div>

      {p.favorite_genres.length > 0 && (
        <div className="chips mt-6" aria-label="Favourite genres">
          {p.favorite_genres.map((g) => <Link key={g.id} to={`/browse?genre=${g.slug}`} className="badge badge--outline">{g.name}</Link>)}
        </div>
      )}

      <div className="split section">
        <div>
          <div className="section-head"><h2>Reviews</h2></div>
          {p.reviews === null && <Hidden what="Reviews" />}
          {p.reviews?.length === 0 && <p className="muted">No reviews yet.</p>}
          {p.reviews?.map((r) => (
            <article key={r.id} className="feed-item" style={{ gridTemplateColumns: '56px minmax(0,1fr)' }}>
              <Link to={`/movies/${r.movie.id}`} tabIndex={-1} aria-hidden><Poster movie={r.movie} decorative /></Link>
              <div>
                <div className="feed-item__line"><Link to={`/movies/${r.movie.id}`}>{r.movie.title}</Link> {r.rating != null && <Stars value={r.rating} />}</div>
                {r.body && <p className="text-sm mt-2">{r.body}</p>}
              </div>
            </article>
          ))}

          <div className="section-head section"><h2>Lists</h2></div>
          {p.lists === null && <Hidden what="Lists" />}
          {p.lists?.length === 0 && <p className="muted">No lists yet.</p>}
          <div className="list-grid">{p.lists?.map((l) => <ListCard key={l.id} list={l} showOwner={false} />)}</div>
        </div>

        <div className="stack">
          <Card title="Recently watched">
            {p.recently_watched === null && <Hidden what="Watched films" />}
            {p.recently_watched?.length === 0 && <p className="text-sm muted">Nothing yet.</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {p.recently_watched?.slice(0, 8).map((h) => <Link key={h.id} to={`/movies/${h.movie.id}`} data-tip={h.movie.title}><Poster movie={h.movie} /></Link>)}
            </div>
          </Card>
          <Card title="Activity" flush>
            {p.activity.length === 0 && <p className="text-sm muted" style={{ padding: 20 }}>No public activity.</p>}
            <ul className="activity">
              {p.activity.map((a) => (
                <li key={a.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                  <span><ActivityLine a={a} /></span><time dateTime={a.created_at}>{timeAgo(a.created_at)}</time>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {modal && <PeopleModal title={modal === 'followers' ? 'Followers' : 'Following'} url={`/users/${p.id}/${modal}`} onClose={() => setModal(null)} />}
    </div>
  )
}
