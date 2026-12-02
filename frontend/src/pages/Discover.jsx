import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clock, Flame, Library, Search, SearchX, Unplug } from 'lucide-react'
import { useApi } from '../lib/hooks'
import { useAuth } from '../lib/auth'
import MovieCard from '../components/MovieCard'
import { Button, EmptyState, ErrorState, Input, PageHeader, PosterGridSkeleton, Tabs } from '../components/Ui'

export default function Discover() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'popular'
  const [q, setQ] = useState(params.get('q') || '')
  const [page, setPage] = useState(1)
  const status = useApi('/tmdb/status')

  const url = tab === 'search' ? (params.get('q') ? '/tmdb/search' : null) : `/tmdb/${tab}`
  const { data, loading, error, reload } = useApi(status.data?.configured ? url : null, { q: params.get('q') || undefined, page })

  useEffect(() => setPage(1), [tab, params])

  const search = (e) => {
    e.preventDefault()
    setParams({ tab: 'search', q })
  }

  return (
    <div className="container page">
      <PageHeader
        title="Discover"
        description="Every film on The Movie Database. Open one to read about it, rate it or save it for later."
        actions={<Button to="/browse" icon={Library}>Reelhouse catalog</Button>}
      />

      {status.loading && <PosterGridSkeleton />}
      {status.data && !status.data.configured && (
        <EmptyState icon={Unplug} title="Discover is offline for now" action={<Button to="/browse" variant="primary">Browse the Reelhouse catalog</Button>}>
          {user?.is_admin
            ? 'Add a TMDB_API_KEY to the project’s .env file and restart Docker to switch it on.'
            : 'We can’t reach the global film database at the moment. Our own catalog is still here.'}
        </EmptyState>
      )}

      {status.data?.configured && (
        <>
          <Tabs
            label="Discover sections"
            value={tab}
            onChange={(v) => setParams(v === 'search' ? { tab: v, q } : { tab: v })}
            items={[{ value: 'popular', label: 'Popular', icon: Flame }, { value: 'upcoming', label: 'Coming soon', icon: Clock }, { value: 'search', label: 'Search', icon: Search }]}
          />
          {tab === 'search' && (
            <form onSubmit={search} className="cluster mb-4" role="search">
              <Input style={{ maxWidth: 420 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any film" aria-label="Search TMDB" type="search" />
              <Button type="submit" variant="secondary" icon={Search}>Search</Button>
            </form>
          )}
          {error && <ErrorState error={error} onRetry={reload} />}
          {loading && <PosterGridSkeleton />}
          {tab === 'search' && !params.get('q') && <EmptyState icon={Search} title="Search millions of films" plain>Type a title above to look it up.</EmptyState>}
          {!loading && data && data.results.length === 0 && <EmptyState icon={SearchX} title="No results">Check the spelling or try another title.</EmptyState>}
          {!loading && data && (
            <div className="movie-grid">
              {data.results.map((m) => (
                <MovieCard key={m.tmdb_id} movie={m} to={`/discover/${m.tmdb_id}`} reason={m.local_id ? 'On Reelhouse' : tab === 'upcoming' && m.release_date ? `Out ${m.release_date}` : null} />
              ))}
            </div>
          )}
          {data && data.total_pages > 1 && (
            <nav className="pagination pagination--center" aria-label="Pagination">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-sm muted">Page {page} of {Math.min(data.total_pages, 500)}</span>
              <Button variant="ghost" size="sm" disabled={page >= data.total_pages} onClick={() => setPage(page + 1)}>Next</Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
