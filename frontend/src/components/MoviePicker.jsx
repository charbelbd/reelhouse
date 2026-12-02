import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import Poster from './Poster'
import { SearchInput, Skeleton } from './Ui'

export default function MoviePicker({ onPick, onlyWithVideo = false, exclude = [], placeholder = 'Search films' }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)

  useEffect(() => {
    const id = setTimeout(() => {
      api.get('/movies', { params: { q: q || undefined, per_page: 8, has_video: onlyWithVideo ? 1 : undefined, sort: 'title' } })
        .then((r) => setResults(r.data.data.filter((m) => !exclude.includes(m.id))))
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(id)
  }, [q, onlyWithVideo, exclude.join(',')])

  return (
    <div className="stack" style={{ '--gap': '8px' }}>
      <SearchInput value={q} onChange={setQ} placeholder={placeholder} />
      <div className="stack" style={{ '--gap': '2px', maxHeight: 320, overflowY: 'auto' }}>
        {results === null && [1, 2, 3].map((i) => <Skeleton key={i} height={52} />)}
        {results?.map((m) => (
          <button key={m.id} type="button" className="menu__item" style={{ minHeight: 56 }} onClick={() => onPick(m)}>
            <span style={{ width: 32, flexShrink: 0 }}><Poster movie={m} decorative /></span>
            <span>{m.title} <span className="subtle text-xs">{m.release_year}</span></span>
          </button>
        ))}
        {results?.length === 0 && <p className="text-sm muted" style={{ padding: 8 }}>No films match “{q}”.</p>}
      </div>
    </div>
  )
}
