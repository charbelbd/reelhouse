import { Link } from 'react-router-dom'
import { Play, Star } from 'lucide-react'
import Poster from './Poster'
import { Badge } from './system'

export default function MovieCard({ movie, to, reason, extra }) {
  const year = movie.release_year || (movie.release_date ? movie.release_date.slice(0, 4) : '')
  const avg = movie.reviews_avg_rating ? Number(movie.reviews_avg_rating).toFixed(1) : null
  return (
    <Link to={to || `/movies/${movie.id}`} className="movie-card">
      <Poster movie={movie}>
        {movie.has_video && <Badge tone="brass" icon={Play} className="poster__badge" style={{ background: 'var(--primary)', color: 'var(--primary-ink)' }}>Watch now</Badge>}
      </Poster>
      <div className="movie-card__title">{movie.title}</div>
      <div className="movie-card__meta">
        {year && <span>{year}</span>}
        {avg && <span className="rating"><Star fill="currentColor" strokeWidth={0} aria-hidden />{avg}<span className="sr-only"> average rating</span></span>}
        {!avg && movie.tmdb_rating && <span className="rating">TMDB {movie.tmdb_rating}</span>}
      </div>
      {(reason || movie.reasons?.[0]) && <div className="movie-card__reason">{reason || movie.reasons[0]}</div>}
      {extra}
    </Link>
  )
}

export function MovieGrid({ movies, empty }) {
  if (!movies?.length) return empty || null
  return (
    <div className="movie-grid">
      {movies.map((m) => <MovieCard key={m.id || m.tmdb_id} movie={m} />)}
    </div>
  )
}

export function Shelf({ movies, label }) {
  return (
    <div className="shelf" role="list" aria-label={label}>
      {movies.map((m) => <div role="listitem" key={m.id}><MovieCard movie={m} /></div>)}
    </div>
  )
}
