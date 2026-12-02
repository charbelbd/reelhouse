import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { api, errorMessage } from '../lib/api'
import { useToast } from '../lib/toast'
import { Modal, Button, Checkbox, Field, Input, Skeleton } from './Ui'

export default function AddToList({ movie, inLists = [], onClose, onChange }) {
  const toast = useToast()
  const [lists, setLists] = useState(null)
  const [selected, setSelected] = useState(new Set(inLists))
  const [title, setTitle] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.get('/me/lists').then((r) => setLists(r.data)).catch(() => setLists([])) }, [])

  const toggle = async (list) => {
    const has = selected.has(list.id)
    try {
      if (has) await api.delete(`/lists/${list.id}/movies/${movie.id}`)
      else await api.post(`/lists/${list.id}/movies/${movie.id}`)
      const next = new Set(selected)
      has ? next.delete(list.id) : next.add(list.id)
      setSelected(next)
      onChange?.([...next])
      toast(has ? `Removed from “${list.title}”` : `Added to “${list.title}”`)
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  const create = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.post('/lists', { title, is_public: isPublic, movie_ids: [movie.id] })
      setLists([data.list, ...(lists || [])])
      const next = new Set(selected).add(data.list.id)
      setSelected(next)
      onChange?.([...next])
      setTitle('')
      toast(`Created “${data.list.title}”`)
    } catch (e2) {
      toast(errorMessage(e2), 'error')
    } finally { setBusy(false) }
  }

  return (
    <Modal title="Save to a list" description={movie.title} onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      <div className="stack">
        {lists === null && [1, 2].map((i) => <Skeleton key={i} height={24} />)}
        {lists?.length === 0 && <p className="muted text-sm">You don’t have any lists yet. Create your first one below.</p>}
        {lists?.map((l) => (
          <Checkbox key={l.id} checked={selected.has(l.id)} onChange={() => toggle(l)} label={<strong>{l.title}</strong>} description={`${l.is_public ? 'Public' : 'Private'} · ${l.movies_count ?? l.movies?.length ?? 0} films`} />
        ))}
        <form onSubmit={create} className="card" style={{ padding: 16 }}>
          <div className="stack" style={{ '--gap': '12px' }}>
            <Field label="New list" required><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rainy-day comfort films" maxLength={120} /></Field>
            <Checkbox checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} label="Anyone can see this list" />
            <div><Button type="submit" variant="secondary" icon={Plus} loading={busy}>Create list</Button></div>
          </div>
        </form>
      </div>
    </Modal>
  )
}
