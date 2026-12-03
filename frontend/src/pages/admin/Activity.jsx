import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity as ActivityIcon, History, ShieldCheck } from 'lucide-react'
import { fmtDate, fmtTime, timeAgo } from '../../lib/format'
import Avatar from '../../components/Avatar'
import { ActivityLine } from '../Feed'
import { DataTable, EmptyState, PageHeader, SearchInput, Select, Tabs } from '../../components/Ui'
import { useTable } from './shared'
import { TYPE_ICONS } from './Dashboard'

const MEMBER_TYPES = [['', 'All actions'], ['watched', 'Watched'], ['reviewed', 'Reviewed'], ['rated', 'Rated'], ['created_list', 'Made a list'], ['followed', 'Followed']]
const ADMIN_TYPES = [['', 'All areas'], ['users', 'Users'], ['reviews', 'Reviews'], ['movies', 'Movies'], ['screenings', 'Screenings']]

function When({ d }) {
  return <time dateTime={d} title={`${fmtDate(d)} ${fmtTime(d)}`} className="nowrap text-sm">{timeAgo(d)}</time>
}

export default function ActivityLog() {
  const [log, setLog] = useState('members')
  const [type, setType] = useState('')
  const t = useTable('/admin/activity', { extra: { log, type: type || undefined } })
  const switchLog = (v) => { setLog(v); setType(''); t.setPage(1) }
  const types = log === 'admins' ? ADMIN_TYPES : MEMBER_TYPES

  const memberColumns = [
    { key: 'user', label: 'Member', main: true, render: (a) => (
      <Link to={`/u/${a.user?.username}`} className="cell-main" style={{ textDecoration: 'none' }}><Avatar user={a.user} size="sm" /><span className="cell-main__text"><strong>{a.user?.name}</strong><span>@{a.user?.username}</span></span></Link>
    ) },
    { key: 'type', label: 'Action', render: (a) => { const Icon = TYPE_ICONS[a.type] || ActivityIcon; return <span className="cluster text-sm" style={{ '--gap': '8px', flexWrap: 'nowrap' }}><span className="activity__icon" style={{ width: 28, height: 28 }}><Icon size={14} aria-hidden /></span><span><ActivityLine a={a} /></span></span> } },
    { key: 'created_at', label: 'When', render: (a) => <When d={a.created_at} /> },
  ]
  const adminColumns = [
    { key: 'user', label: 'Admin', main: true, render: (a) => a.user
      ? <span className="cell-main"><Avatar user={a.user} size="sm" /><span className="cell-main__text"><strong>{a.user.name}</strong><span>@{a.user.username}</span></span></span>
      : <span className="subtle">Deleted admin</span> },
    { key: 'summary', label: 'What happened', render: (a) => <span className="text-sm">{a.summary}</span> },
    { key: 'created_at', label: 'When', render: (a) => <When d={a.created_at} /> },
  ]

  return (
    <div>
      <PageHeader title="Activity log" docTitle="Activity log · Admin" description="Everything members do, and every change made by the admin team." />
      <Tabs value={log} onChange={switchLog} label="Logs" items={[{ value: 'members', label: 'Member activity', icon: ActivityIcon }, { value: 'admins', label: 'Admin actions', icon: ShieldCheck }]} />
      <DataTable
        caption={log === 'admins' ? 'Admin actions' : 'Member activity'}
        toolbar={<SearchInput value={t.search} onChange={t.setSearch} placeholder={log === 'admins' ? 'Search actions' : 'Search by member'} label="Search the log" />}
        filters={<Select className="select--auto" value={type} onChange={(e) => { setType(e.target.value); t.setPage(1) }} aria-label="Filter by type" style={{ minHeight: 36 }}>{types.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
        columns={log === 'admins' ? adminColumns : memberColumns}
        rows={t.data?.data}
        loading={t.loading}
        error={t.error}
        onRetry={t.reload}
        page={t.data}
        onPage={t.setPage}
        empty={<EmptyState plain icon={History} title="Nothing logged yet">{log === 'admins' ? 'Changes made in the admin panel will be recorded here.' : 'Member actions will show up here.'}</EmptyState>}
      />
    </div>
  )
}
