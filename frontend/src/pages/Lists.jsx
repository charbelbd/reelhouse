import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Library, Lock, Plus } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useApi } from '../lib/hooks'
import Poster from '../components/Poster'
import Avatar from '../components/Avatar'
import { Alert, Badge, Button, Checkbox, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Pagination, Skeleton, Tabs, Textarea } from '../components/Ui'
import { useToast } from '../lib/toast'

export function ListCard({ list, showOwner = true }) {
  return (
    <Link to={`/lists/${list.id}`} className="card card--interactive list-card">
      <div className="list-card__fan" aria-hidden>
        {list.movies.slice(0, 5).map((m) => <Poster key={m.id} movie={m} decorative />)}
        {list.movies.length === 0 && <span className="muted text-sm" style={{ alignSelf: 'center' }}>No films yet</span>}
      </div>
      <h3 className="list-card__title">{list.title}</h3>
      <div className="list-card__meta">
        {showOwner && list.user && <><Avatar user={list.user} size="xs" />{list.user.name} ·</>}
        <span>{list.movies_count} film{list.movies_count === 1 ? '' : 's'}</span>
        {!list.is_public && <Badge icon={Lock}>Private</Badge>}
      </div>
    </Link>
  )
}

export function ListGridSkeleton() {
  return <div className="list-grid">{[1, 2, 3].map((i) => <div key={i} className="card list-card"><Skeleton height={116} /><Skeleton width="60%" height={18} style={{ marginTop: 16 }} /><Skeleton width="40%" style={{ marginTop: 8 }} /></div>)}</div>
}

export function ListForm({ list, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({ title: list?.title || '', description: list?.description || '', is_public: list?.is_public ?? true })
  const [error, setError] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const { data } = list ? await api.put(`/lists/${list.id}`, form) : await api.post('/lists', form)
      toast(list ? 'List saved.' : 'List created.')
      onSaved(data.list)
    } catch (err) { setErrors(fieldErrors(err)); setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return (
    <Modal
      title={list ? 'Edit list' : 'New list'}
      description="Group films any way you like."
      onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="list-form" variant="primary" loading={busy}>{list ? 'Save changes' : 'Create list'}</Button></>}
    >
      <form id="list-form" className="stack" onSubmit={save}>
        <Field label="Title" required error={errors.title}><Input maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Films to watch this summer" autoFocus /></Field>
        <Field label="Description" optional error={errors.description}><Textarea maxLength={1000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What ties these films together?" /></Field>
        <Checkbox checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} label="Public" description="Anyone can find it in Lists and on your profile." />
        {error && !Object.keys(errors).length && <Alert tone="error">{error}</Alert>}
      </form>
    </Modal>
  )
}

export default function Lists() {
  const { user } = useAuth()
  const [tab, setTab] = useState('public')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const pub = useApi(tab === 'public' ? '/lists' : null, { page })
  const mine = useApi(tab === 'mine' && user ? '/me/lists' : null)
  const newList = user ? () => setCreating(true) : null

  return (
    <div className="container page">
      <PageHeader
        title="Lists"
        description="Collections made by members: favourites, themes, marathons."
        actions={user ? <Button variant="primary" icon={Plus} onClick={newList}>New list</Button> : <Button to="/login" variant="primary">Log in to make a list</Button>}
      />
      <Tabs value={tab} onChange={setTab} label="Lists" items={[{ value: 'public', label: 'Community' }, ...(user ? [{ value: 'mine', label: 'My lists' }] : [])]} />

      {tab === 'public' && (
        <>
          {pub.loading && !pub.data && <ListGridSkeleton />}
          {pub.error && <ErrorState error={pub.error} onRetry={pub.reload} />}
          {pub.data?.data.length === 0 && <EmptyState icon={Library} title="No public lists yet" action={newList && <Button variant="primary" onClick={newList}>Create the first one</Button>}>Be the first to share a collection.</EmptyState>}
          <div className="list-grid">{pub.data?.data.map((l) => <ListCard key={l.id} list={l} />)}</div>
          <Pagination data={pub.data} onPage={setPage} center />
        </>
      )}
      {tab === 'mine' && (
        <>
          {mine.loading && !mine.data && <ListGridSkeleton />}
          {mine.error && <ErrorState error={mine.error} onRetry={mine.reload} />}
          {mine.data?.length === 0 && <EmptyState icon={Library} title="You don’t have any lists yet" action={<Button variant="primary" icon={Plus} onClick={newList}>Create your first list</Button>}>Favourite comedies, films for a rainy day, a director marathon…</EmptyState>}
          <div className="list-grid">{mine.data?.map((l) => <ListCard key={l.id} list={l} showOwner={false} />)}</div>
        </>
      )}
      {creating && <ListForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); setTab('mine'); mine.reload() }} />}
    </div>
  )
}
