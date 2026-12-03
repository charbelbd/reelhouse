import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Film, Lock, Pencil, Plus, Trash2, X } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { useApi } from '../lib/hooks'
import MovieCard from '../components/MovieCard'
import Avatar from '../components/Avatar'
import MoviePicker from '../components/MoviePicker'
import { Badge, Button, EmptyState, Modal, PageHeader, PageSkeleton, useConfirm } from '../components/Ui'
import { ListForm } from './Lists'
import { useToast } from '../lib/toast'

export default function ListDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { data: list, loading, error, reload } = useApi(`/lists/${id}`)
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)

  if (loading && !list) return <div className="container page"><PageSkeleton posters /></div>
  if (error) return <div className="container page"><EmptyState icon={Lock} title="This list isn’t available" action={<Button to="/lists" variant="primary">See all lists</Button>}>{error}</EmptyState></div>

  const remove = async (movie) => {
    try { await api.delete(`/lists/${id}/movies/${movie.id}`); toast(`Removed ${movie.title}.`); reload() } catch (e) { toast(errorMessage(e), 'error') }
  }
  const add = async (movie) => {
    try { await api.post(`/lists/${id}/movies/${movie.id}`); toast(`Added ${movie.title}.`); reload() } catch (e) { toast(errorMessage(e), 'error') }
  }
  const destroy = async () => {
    if (!(await confirm({ title: `Delete “${list.title}”?`, message: 'The list will be removed for everyone. The films stay on Reelhouse.', confirmLabel: 'Delete list', tone: 'danger' }))) return
    try {
      await api.delete(`/lists/${id}`)
      toast('List deleted.')
      navigate('/lists')
    } catch (e) { toast(errorMessage(e), 'error') }
  }

  return (
    <div className="container page">
      <PageHeader
        breadcrumbs={[{ label: 'Lists', to: '/lists' }, { label: list.title }]}
        title={list.title}
        description={list.description}
        actions={list.is_owner && <>
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add films</Button>
          <Button icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="danger-ghost" icon={Trash2} onClick={destroy}>Delete</Button>
        </>}
      />
      <div className="cluster text-sm muted" style={{ marginTop: -16 }}>
        <Link to={`/u/${list.user.username}`} className="cluster" style={{ '--gap': '8px', color: 'inherit' }}><Avatar user={list.user} size="sm" />{list.user.name}</Link>
        <span>· {list.movies_count} film{list.movies_count === 1 ? '' : 's'}</span>
        {!list.is_public && <Badge icon={Lock}>Private</Badge>}
      </div>
      <div className="section">
        {list.movies.length === 0 && (
          <EmptyState icon={Film} title="No films in this list yet" action={list.is_owner && <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add the first film</Button>}>
            {list.is_owner ? 'Search the catalog and add as many as you like.' : 'Check back later.'}
          </EmptyState>
        )}
        <div className="movie-grid">
          {list.movies.map((m) => (
            <div key={m.id}>
              <MovieCard movie={m} />
              {list.is_owner && <Button variant="ghost" size="sm" icon={X} className="mt-2" onClick={() => remove(m)}>Remove</Button>}
            </div>
          ))}
        </div>
      </div>
      {editing && <ListForm list={list} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
      {adding && <Modal title="Add films" description={`To “${list.title}”`} onClose={() => setAdding(false)} footer={<Button variant="primary" onClick={() => setAdding(false)}>Done</Button>}><MoviePicker onPick={add} exclude={list.movies.map((m) => m.id)} /></Modal>}
    </div>
  )
}
