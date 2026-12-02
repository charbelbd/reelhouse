import { Link } from 'react-router-dom'
import { useApi } from '../lib/hooks'
import { Shelf } from './MovieCard'
import { Skeleton } from './Ui'

const ROWS = [
  ['action', 'Action-packed', 'Chases, fights and big explosions.'],
  ['science-fiction', 'Out of this world', 'Space, time and the future.'],
  ['thriller', 'Edge of your seat', 'Tense stories you won’t want to pause.'],
  ['romance', 'Love stories', 'For when you want to feel something.'],
  ['comedy', 'Feel-good laughs', 'Light, funny and easy to watch.'],
  ['mystery', 'Whodunit', 'Clues, twists and surprises.'],
  ['animation', 'Animated worlds', 'Hand-drawn, computer-made and magical.'],
  ['drama', 'Powerful dramas', 'Stories that stay with you.'],
  ['crime', 'Crime and punishment', 'Heists, detectives and bad decisions.'],
  ['horror', 'Lights off', 'Only if you’re brave enough.'],
  ['adventure', 'Big adventures', 'Journeys to faraway places.'],
  ['family', 'For the whole family', 'Something everyone can enjoy.'],
]
const MIN_FILMS = 3

function GenreRow({ slug, title, subtitle }) {
  const { data, loading } = useApi('/movies', { genre: slug, sort: 'rating', per_page: 15 })
  const movies = data?.data || []
  if (!loading && movies.length < MIN_FILMS) return null
  return (
    <section className="section genre-row" aria-labelledby={`row-${slug}`}>
      <div className="section-head">
        <div><h2 id={`row-${slug}`}>{title}</h2><p>{subtitle}</p></div>
        <Link to={`/browse?genre=${slug}`}>See all</Link>
      </div>
      {loading ? <div className="shelf">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} variant="poster" />)}</div> : <Shelf movies={movies} label={title} />}
    </section>
  )
}

export default function GenreRows() {
  const { data: genres } = useApi('/genres')
  if (!genres) return null
  const counts = Object.fromEntries(genres.map((g) => [g.slug, g.movies_count]))
  const rows = ROWS.filter(([slug]) => (counts[slug] || 0) >= MIN_FILMS)
  return rows.map(([slug, title, subtitle]) => <GenreRow key={slug} slug={slug} title={title} subtitle={subtitle} />)
}
