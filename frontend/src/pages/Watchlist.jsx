import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Check, Eye, History, RotateCcw, Search, X } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { useApi } from '../lib/hooks'
import { fmtDate } from '../lib/format'
import MovieCard from '../components/MovieCard'
import Poster from '../components/Poster'
import { Badge, Button, EmptyState, ErrorState, PageHeader, Pagination, PosterGridSkeleton, Tabs } from '../components/Ui'
import { TimetableSkeleton } from './Schedule'
import { useToast } from '../lib/toast'

const SOURCE = { screening: 'Live screening', player: 'Streamed', manual: 'Marked by you' }

export default function Watchlist() {
  const toast = useToast()
  const [tab, setTab] = useState('to_watch')
  const [page, setPage] = useState(1)
  const list = useApi(tab !== 'history' ? '/watchlist' : null, { filter: tab })
  const history = useApi(tab === 'history' ? '/history' : null, { page })

  const toggle = async (item) => {
    try {
      const { data } = await api.post(`/watchlist/${item.movie_id}/toggle-watched`)
      toast(data.item.is_watched ? `Marked ${item.movie.title} as watched.` : 'Moved back to “To watch”.')
      list.reload()
    } catch (e) { toast(errorMessage(e), 'error') }
  }
  const remove = async (item) => {
    try {
      await api.delete(`/watchlist/${item.movie_id}`)
      toast(`Removed ${item.movie.title} from your watchlist.`)
      list.reload()
    } catch (e) { toast(errorMessage(e), 'error') }
  }

  return (
    <div className="container page">
      <PageHeader title="Watchlist" description="Films you want to see, films you’ve seen, and everything you watched here." actions={<Button to="/browse" variant="primary" icon={Search}>Find films</Button>} />
      <Tabs value={tab} onChange={setTab} label="Watchlist" items={[{ value: 'to_watch', label: 'To watch', icon: Bookmark }, { value: 'watched', label: 'Watched', icon: Eye }, { value: 'history', label: 'History', icon: History }]} />

      {tab !== 'history' && (
        <>
          {list.loading && !list.data && <PosterGridSkeleton count={5} />}
          {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
          {list.data?.length === 0 && (
            <EmptyState icon={tab === 'watched' ? Eye : Bookmark} title={tab === 'watched' ? 'Nothing watched yet' : 'Your watchlist is empty'} action={<Button to="/browse" variant="primary">Find films</Button>}>
              {tab === 'watched' ? 'Films you mark as watched appear here.' : 'Tap “Watchlist” on any film to save it for later.'}
            </EmptyState>
          )}
          <div className="movie-grid">
            {list.data?.map((item) => (
              <div key={item.id}>
                <MovieCard movie={item.movie} />
                <div className="cluster mt-2" style={{ '--gap': '4px' }}>
                  <Button size="sm" icon={item.is_watched ? RotateCcw : Check} onClick={() => toggle(item)}>{item.is_watched ? 'Unwatch' : 'Watched'}</Button>
                  <Button size="sm" variant="ghost" icon={X} onClick={() => remove(item)} aria-label={`Remove ${item.movie.title}`}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'history' && (
        <>
          {history.loading && !history.data && <TimetableSkeleton />}
          {history.error && <ErrorState error={history.error} onRetry={history.reload} />}
          {history.data?.data.length === 0 && <EmptyState icon={History} title="No history yet" action={<Button to="/schedule" variant="primary">See showtimes</Button>}>Every film you watch here, live or on demand, is added automatically.</EmptyState>}
          {history.data?.data.length > 0 && (
            <div className="card" style={{ padding: '0 20px' }}>
              {history.data.data.map((h) => (
                <div key={h.id} className="slot" style={{ gridTemplateColumns: '48px minmax(0,1fr) auto' }}>
                  <div style={{ width: 48 }}><Poster movie={h.movie} decorative /></div>
                  <div><Link to={`/movies/${h.movie.id}`} className="slot__title" style={{ color: 'inherit' }}>{h.movie.title}</Link><div className="slot__meta">{fmtDate(h.watched_at)}</div></div>
                  <Badge>{SOURCE[h.source] || 'Watched'}</Badge>
                </div>
              ))}
            </div>
          )}
          <Pagination data={history.data} onPage={setPage} center />
        </>
      )}
    </div>
  )
}
