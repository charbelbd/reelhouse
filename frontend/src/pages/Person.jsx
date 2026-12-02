import { useParams } from 'react-router-dom'
import { UserX } from 'lucide-react'
import { useApi, useTitle } from '../lib/hooks'
import { MovieGrid } from '../components/MovieCard'
import { Breadcrumbs, Button, EmptyState, PageSkeleton } from '../components/Ui'

export default function Person() {
  const { id } = useParams()
  const { data, loading, error } = useApi(`/people/${id}`)
  useTitle(data?.person.name)
  if (loading) return <div className="container page"><PageSkeleton posters /></div>
  if (error) return <div className="container page"><EmptyState icon={UserX} title="We couldn’t find this person" action={<Button to="/browse" variant="primary">Browse films</Button>}>{error}</EmptyState></div>
  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Browse', to: '/browse' }, { label: data.person.name }]} />
      <div className="profile-head mb-4" style={{ gridTemplateColumns: 'auto 1fr' }}>
        <span className="person__face" style={{ width: 96, height: 96, fontSize: '2rem' }}>{data.person.profile_url ? <img src={data.person.profile_url} alt={data.person.name} /> : data.person.name[0]}</span>
        <div>
          <h1>{data.person.name}</h1>
          <p className="profile-head__sub">{data.movies.length} film{data.movies.length === 1 ? '' : 's'} on Reelhouse</p>
        </div>
      </div>
      <div className="section"><MovieGrid movies={data.movies} /></div>
    </div>
  )
}
