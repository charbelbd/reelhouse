import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, Download, ExternalLink, Film, Pencil, Plus, Search, Trash2, Video, VideoOff } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useApi } from '../../lib/hooks'
import { fmtClock } from '../../lib/format'
import Poster from '../../components/Poster'
import { Alert, Badge, Button, DataTable, EmptyState, Input, Modal, PageHeader, SearchInput, Select, Skeleton } from '../../components/Ui'
import { useToast } from '../../lib/toast'
import { FilterChips, bulk, useAction, useTable } from './shared'

function TmdbImport({ onClose, onDone }) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [searching, setSearching] = useState(false)
  const search = async (e) => {
    e.preventDefault()
    setError(null); setSearching(true)
    try { const { data } = await api.get('/tmdb/search', { params: { q } }); setResults(data.results) } catch (err) { setError(errorMessage(err)) } finally { setSearching(false) }
  }
  const importMovie = async (m) => {
    setBusy(m.tmdb_id)
    try { await api.post(`/admin/movies/import/${m.tmdb_id}`); toast(`${m.title} imported. Upload a video to stream it.`); onDone() } catch (err) { toast(errorMessage(err), 'error'); setBusy(null) }
  }
  return (
    <Modal title="Import from TMDB" description="Copy a film’s details, poster and cast from The Movie Database." onClose={onClose}>
      <form className="cluster mb-4" onSubmit={search} role="search">
        <Input className="input grow" style={{ flex: 1 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Film title" required aria-label="Film title" autoFocus />
        <Button type="submit" variant="secondary" icon={Search} loading={searching}>Search</Button>
      </form>
      {error && <Alert tone="error">{error}</Alert>}
      {searching && [1, 2, 3].map((i) => <Skeleton key={i} height={56} style={{ marginBottom: 8 }} />)}
      {results?.length === 0 && <p className="muted text-sm">No films match “{q}”.</p>}
      <div className="stack" style={{ '--gap': '4px' }}>
        {!searching && results?.map((m) => (
          <div key={m.tmdb_id} className="cluster cluster--between" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
            <span className="cell-main"><span className="thumb"><Poster movie={m} decorative /></span><span className="cell-main__text"><strong>{m.title}</strong><span>{m.release_date?.slice(0, 4) || 'Unknown year'}</span></span></span>
            {m.local_id ? <Badge>Already in catalog</Badge> : <Button size="sm" icon={Download} loading={busy === m.tmdb_id} onClick={() => importMovie(m)}>Import</Button>}
          </div>
        ))}
      </div>
    </Modal>
  )
}

export default function Movies() {
  const navigate = useNavigate()
  const [genre, setGenre] = useState('')
  const tbl = useTable('/admin/movies', { extra: { genre: genre || undefined } })
  const genres = useApi('/genres')
  const run = useAction()
  const [importing, setImporting] = useState(false)

  const destroy = (m) => run({
    request: () => api.delete(`/admin/movies/${m.id}`),
    confirm: { title: `Delete “${m.title}”?`, message: 'Its video, reviews, screenings and list entries are deleted too. This can’t be undone.', confirmLabel: 'Delete film', tone: 'danger' },
    success: `${m.title} was deleted.`, after: tbl.reload,
  })

  return (
    <div>
      <PageHeader
        title="Movies"
        docTitle="Movies · Admin"
        description={tbl.data ? `${tbl.data.total} film${tbl.data.total === 1 ? '' : 's'} in the catalog.` : 'Your film catalog.'}
        actions={<><Button icon={Download} onClick={() => setImporting(true)}>Import from TMDB</Button><Button to="/admin/movies/new" variant="primary" icon={Plus}>Add a movie</Button></>}
      />
      <DataTable
        caption="Movies"
        toolbar={<SearchInput value={tbl.search} onChange={tbl.setSearch} placeholder="Search by title" label="Search movies" />}
        filters={<>
          <Select className="select--auto" value={genre} onChange={(e) => { setGenre(e.target.value); tbl.setPage(1) }} aria-label="Filter by genre" style={{ minHeight: 36 }}>
            <option value="">All genres</option>
            {genres.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
          <FilterChips value={tbl.filter} onChange={tbl.setFilter} options={[['', 'All'], ['video', 'Streamable'], ['no_video', 'No video']]} />
        </>}
        columns={[
          { key: 'title', label: 'Film', sortable: true, main: true, render: (m) => (
            <Link to={`/admin/movies/${m.id}`} className="cell-main" style={{ textDecoration: 'none' }}>
              <span className="thumb"><Poster movie={m} decorative /></span>
              <span className="cell-main__text"><strong>{m.title}</strong><span>{[m.release_year, m.genres.slice(0, 2).map((g) => g.name).join(', ')].filter(Boolean).join(' · ')}</span></span>
            </Link>
          ) },
          { key: 'video', label: 'Video', render: (m) => m.has_video ? <Badge tone="success" icon={Video}>{fmtClock(m.video_duration || 0)}</Badge> : <Badge icon={VideoOff}>None</Badge> },
          { key: 'watch_histories_count', label: 'Views', sortable: true, num: true },
          { key: 'reviews_count', label: 'Reviews', sortable: true, num: true },
          { key: 'screenings_count', label: 'Screenings', sortable: true, num: true },
          { key: 'release_date', label: 'Released', sortable: true, render: (m) => <span className="text-sm nowrap">{m.release_year || '—'}</span> },
        ]}
        rows={tbl.data?.data}
        loading={tbl.loading}
        error={tbl.error}
        onRetry={tbl.reload}
        sort={tbl.sort}
        onSort={tbl.onSort}
        selectable
        selected={tbl.selected}
        onSelect={tbl.setSelected}
        bulk={(ids) => <Button size="sm" variant="danger" icon={Trash2} onClick={() => run({ request: bulk('/admin/movies/bulk', ids, 'delete'), confirm: { title: `Delete ${ids.length} film${ids.length > 1 ? 's' : ''}?`, message: 'Their videos, reviews and screenings are deleted too. This can’t be undone.', confirmLabel: `Delete ${ids.length}`, tone: 'danger' }, after: () => { tbl.setSelected([]); tbl.reload() } })}>Delete</Button>}
        rowActions={(m) => [
          { label: 'Edit', icon: Pencil, to: `/admin/movies/${m.id}` },
          { label: 'View on site', icon: ExternalLink, to: `/movies/${m.id}` },
          m.has_video && { label: 'Schedule screening', icon: CalendarClock, onClick: () => navigate(`/admin/screenings?new=1&movie=${m.id}`) },
          'sep',
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => destroy(m) },
        ]}
        page={tbl.data}
        onPage={tbl.setPage}
        empty={<EmptyState plain icon={Film} title="No films found" action={<Button to="/admin/movies/new" variant="primary" icon={Plus}>Add a movie</Button>}>Try another search or filter, or add a new film.</EmptyState>}
      />
      {importing && <TmdbImport onClose={() => setImporting(false)} onDone={() => { setImporting(false); tbl.reload() }} />}
    </div>
  )
}
