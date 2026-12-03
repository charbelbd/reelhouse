import { Link, useSearchParams } from 'react-router-dom'
import { Ban, CheckCircle2, ExternalLink, Shield, ShieldOff, Trash2, User } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fmtDate } from '../../lib/format'
import Avatar from '../../components/Avatar'
import { Badge, Button, DataTable, PageHeader, SearchInput } from '../../components/Ui'
import { FilterChips, bulk, useAction, useTable } from './shared'

export default function Users() {
  const { user: me } = useAuth()
  const [params] = useSearchParams()
  const t = useTable('/admin/users', { filter: params.get('filter') || '' })
  const run = useAction()
  const reload = t.reload
  const total = t.data?.total

  const update = (u, patch, success) => run({ request: () => api.put(`/admin/users/${u.id}`, patch), success, after: reload })

  const rowActions = (u) => u.id === me.id ? [{ label: 'This is you', icon: User, disabled: true }] : [
    { label: 'View profile', icon: ExternalLink, to: `/u/${u.username}` },
    'sep',
    u.role === 'admin'
      ? { label: 'Remove admin rights', icon: ShieldOff, onClick: () => run({ request: () => api.put(`/admin/users/${u.id}`, { role: 'user' }), confirm: { title: `Remove admin rights from ${u.name}?`, message: 'They will lose access to the admin panel immediately.', confirmLabel: 'Remove rights' }, success: `${u.name} is now a member.`, after: reload }) }
      : { label: 'Make admin', icon: Shield, onClick: () => run({ request: () => api.put(`/admin/users/${u.id}`, { role: 'admin' }), confirm: { title: `Make ${u.name} an admin?`, message: 'Admins can manage films, screenings, reviews and every member.', confirmLabel: 'Make admin' }, success: `${u.name} is now an admin.`, after: reload }) },
    u.is_banned
      ? { label: 'Reactivate account', icon: CheckCircle2, onClick: () => update(u, { is_banned: false }, `${u.name} can log in again.`) }
      : { label: 'Suspend account', icon: Ban, onClick: () => run({ request: () => api.put(`/admin/users/${u.id}`, { is_banned: true }), confirm: { title: `Suspend ${u.name}?`, message: 'They’ll be logged out everywhere and can’t log in until you reactivate them. Their content stays.', confirmLabel: 'Suspend', tone: 'danger' }, success: `${u.name} is suspended.`, after: reload }) },
    'sep',
    { label: 'Delete account', icon: Trash2, danger: true, onClick: () => run({ request: () => api.delete(`/admin/users/${u.id}`), confirm: { title: `Delete ${u.name}?`, message: 'Their reviews, lists, follows and history are deleted too. This can’t be undone.', confirmLabel: 'Delete account', tone: 'danger' }, success: `${u.name} was deleted.`, after: reload }) },
  ]

  const bulkActions = (ids) => {
    const n = ids.length
    const go = (action, confirm) => run({ request: bulk('/admin/users/bulk', ids, action), confirm, after: () => { t.setSelected([]); reload() } })
    return <>
      <Button size="sm" icon={CheckCircle2} onClick={() => go('unsuspend')}>Reactivate</Button>
      <Button size="sm" icon={Ban} onClick={() => go('suspend', { title: `Suspend ${n} account${n > 1 ? 's' : ''}?`, message: 'They’ll be logged out everywhere until reactivated.', confirmLabel: 'Suspend', tone: 'danger' })}>Suspend</Button>
      <Button size="sm" variant="danger" icon={Trash2} onClick={() => go('delete', { title: `Delete ${n} account${n > 1 ? 's' : ''}?`, message: 'All their content is deleted too. This can’t be undone.', confirmLabel: `Delete ${n}`, tone: 'danger' })}>Delete</Button>
    </>
  }

  return (
    <div>
      <PageHeader title="Users" docTitle="Users · Admin" description={total != null ? `${total} account${total === 1 ? '' : 's'}. Suspend, promote or remove members.` : 'Suspend, promote or remove members.'} />
      <DataTable
        caption="Users"
        toolbar={<SearchInput value={t.search} onChange={t.setSearch} placeholder="Search name, username or email" label="Search users" />}
        filters={<FilterChips value={t.filter} onChange={t.setFilter} options={[['', 'Everyone'], ['active', 'Active'], ['admins', 'Admins'], ['banned', 'Suspended']]} />}
        columns={[
          { key: 'name', label: 'User', sortable: true, main: true, render: (u) => (
            <Link to={`/u/${u.username}`} className="cell-main" style={{ textDecoration: 'none' }}>
              <Avatar user={u} size="sm" />
              <span className="cell-main__text"><strong>{u.name}{u.id === me.id && ' (you)'}</strong><span>@{u.username}</span></span>
            </Link>
          ) },
          { key: 'email', label: 'Email', sortable: true, render: (u) => <span className="text-sm">{u.email}{u.provider && <span className="subtle text-xs"> · via {u.provider}</span>}</span> },
          { key: 'role', label: 'Role', render: (u) => u.role === 'admin' ? <Badge tone="brass" icon={Shield}>Admin</Badge> : <Badge>Member</Badge> },
          { key: 'status', label: 'Status', render: (u) => u.is_banned ? <Badge tone="danger" icon={Ban}>Suspended</Badge> : <Badge tone="success" icon={CheckCircle2}>Active</Badge> },
          { key: 'reviews_count', label: 'Reviews', sortable: true, num: true },
          { key: 'followers_count', label: 'Followers', sortable: true, num: true },
          { key: 'created_at', label: 'Joined', sortable: true, render: (u) => <span className="nowrap text-sm">{fmtDate(u.created_at)}</span> },
        ]}
        rows={t.data?.data}
        loading={t.loading}
        error={t.error}
        onRetry={reload}
        sort={t.sort}
        onSort={t.onSort}
        selectable
        isSelectable={(u) => u.id !== me.id}
        selected={t.selected}
        onSelect={t.setSelected}
        bulk={bulkActions}
        rowActions={rowActions}
        page={t.data}
        onPage={t.setPage}
      />
    </div>
  )
}
