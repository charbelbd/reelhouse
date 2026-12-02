export default function Poster({ movie, children, decorative }) {
  return (
    <div className="poster">
      {movie?.poster_url
        ? <img src={movie.poster_url} alt={decorative ? '' : `Poster for ${movie.title}`} loading="lazy" />
        : <div className="poster__fallback" aria-hidden={decorative}>{movie?.title}</div>}
      {children}
    </div>
  )
}
