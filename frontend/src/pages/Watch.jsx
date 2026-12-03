import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowLeft, Star, VideoOff } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi, useDimmed } from '../lib/hooks'
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/Ui'

export default function Watch() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: movie, loading, error, reload } = useApi(`/movies/${id}`)
  const logged = useRef(false)
  const [done, setDone] = useState(false)
  useDimmed(true)

  useEffect(() => { logged.current = false }, [id])

  const onTime = (e) => {
    const v = e.target
    if (user && !logged.current && v.duration && v.currentTime > v.duration * 0.5) {
      logged.current = true
      api.post(`/movies/${id}/watched`, { source: 'player' }).catch(() => {})
    }
  }

  if (loading) return <div className="container page"><Skeleton variant="title" /><div className="screen mt-5" /></div>
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>
  if (!movie?.has_video) {
    return (
      <div className="container page">
        <EmptyState icon={VideoOff} title="This film isn’t available to stream" action={<Button to={`/movies/${id}`} icon={ArrowLeft}>Back to the film</Button>}>
          Only films uploaded by the Reelhouse team can be watched here.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="container page">
      <PageHeader
        breadcrumbs={[{ label: 'Browse', to: '/browse' }, { label: movie.title, to: `/movies/${id}` }, { label: 'Watch' }]}
        title={movie.title}
        docTitle={`Watching ${movie.title}`}
        actions={<Button to={`/movies/${id}`} icon={ArrowLeft} size="sm">Back to the film</Button>}
      />
      <div className="screen">
        <video src={movie.video_url} controls autoPlay playsInline onTimeUpdate={onTime} onEnded={() => setDone(true)} poster={movie.backdrop_url || undefined} aria-label={movie.title} />
      </div>
      {done && (
        <div className="card mt-5" style={{ padding: 20 }}>
          <div className="cluster cluster--between">
            <strong>Finished. What did you think?</strong>
            <Button to={`/movies/${id}#reviews`} variant="primary" icon={Star}>Rate and review</Button>
          </div>
        </div>
      )}
    </div>
  )
}
