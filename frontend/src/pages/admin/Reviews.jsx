import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, ExternalLink, Flag, MessageSquareText, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { timeAgo } from '../../lib/format'
import { Stars } from '../../components/Stars'
import SentimentBadge from '../../components/Sentiment'
import { Badge, Button, DataTable, EmptyState, PageHeader, SearchInput, Select } from '../../components/Ui'
import { FilterChips, bulk, useAction, useTable } from './shared'

export default function Reviews() {
  const [params] = useSearchParams()
  const [sentiment, setSentiment] = useState(params.get('sentiment') || '')
  const t = useTable('/admin/reviews', { filter: params.get('filter') || '', extra: { sentiment: sentiment || undefined } })
  const run = useAction()
  const reload = t.reload

  const toggle = (r) => run({ request: () => api.put(`/admin/reviews/${r.id}`, { is_hidden: !r.is_hidden }), success: r.is_hidden ? 'Review is visible again.' : 'Review hidden from the site.', after: reload })
  const approve = (r) => run({ request: () => api.post(`/admin/reviews/${r.id}/approve`), success: 'Review approved. It stays on the site.', after: reload })
  const destroy = (r) => run({
    request: () => api.delete(`/admin/reviews/${r.id}`),
    confirm: { title: 'Delete this review?', message: `${r.user.name}’s review of ${r.movie.title} will be removed for good. Hiding it is reversible instead.`, confirmLabel: 'Delete review', tone: 'danger' },
    success: 'Review deleted.', after: reload,
  })

  const bulkActions = (ids) => {
    const n = ids.length
    const go = (action, confirm) => run({ request: bulk('/admin/reviews/bulk', ids, action), confirm, after: () => { t.setSelected([]); reload() } })
    return <>
      {t.filter === 'flagged' && <Button size="sm" icon={CheckCircle2} onClick={() => go('approve')}>Approve</Button>}
      <Button size="sm" icon={EyeOff} onClick={() => go('hide')}>Hide</Button>
      <Button size="sm" icon={Eye} onClick={() => go('show')}>Show</Button>
      <Button size="sm" variant="danger" icon={Trash2} onClick={() => go('delete', { title: `Delete ${n} review${n > 1 ? 's' : ''}?`, message: 'This can’t be undone. Hiding is reversible instead.', confirmLabel: `Delete ${n}`, tone: 'danger' })}>Delete</Button>
    </>
  }

  return (
    <div>
      <PageHeader title="Reviews" docTitle="Reviews · Admin" description="Hidden reviews disappear from the site but can be restored at any time." />
      <DataTable
        caption="Reviews"
        toolbar={<SearchInput value={t.search} onChange={t.setSearch} placeholder="Search text, film or member" label="Search reviews" />}
        filters={<>
          <Select className="select--auto" value={sentiment} onChange={(e) => { setSentiment(e.target.value); t.setPage(1) }} aria-label="Filter by tone" style={{ minHeight: 36 }}>
            <option value="">Any tone</option><option value="positive">Positive</option><option value="neutral">Mixed</option><option value="negative">Negative</option>
          </Select>
          <FilterChips value={t.filter} onChange={t.setFilter} options={[['', 'All'], ['flagged', 'Flagged'], ['visible', 'Visible'], ['hidden', 'Hidden']]} />
        </>}
        columns={[
          { key: 'body', label: 'Review', main: true, render: (r) => (
            <div style={{ minWidth: 0 }}>
              <div className="cluster" style={{ '--gap': '8px' }}><Stars value={r.rating} />{r.flagged && <Badge tone="danger" icon={Flag}>Flagged</Badge>}{r.is_hidden && <Badge icon={EyeOff}>Hidden</Badge>}</div>
              {r.flagged && r.flag_reason && <p className="text-xs mt-2" style={{ color: 'var(--danger, #e5484d)' }}>{r.flag_reason}</p>}
              {r.body ? <p className="cell-clamp text-sm mt-2" title={r.body} style={r.is_hidden ? { color: 'var(--text-3)' } : undefined}>{r.body}</p> : <p className="text-sm subtle mt-2">Rating only</p>}
            </div>
          ) },
          { key: 'movie', label: 'Film', render: (r) => <Link to={`/movies/${r.movie.id}`} className="text-sm">{r.movie.title}</Link> },
          { key: 'user', label: 'By', render: (r) => <Link to={`/u/${r.user.username}`} className="text-sm">{r.user.name}</Link> },
          { key: 'sentiment', label: 'Tone', render: (r) => r.sentiment ? <SentimentBadge value={r.sentiment} /> : <span className="subtle">—</span> },
          { key: 'rating', label: 'Stars', sortable: true, num: true },
          { key: 'created_at', label: 'Posted', sortable: true, render: (r) => <span className="nowrap text-sm">{timeAgo(r.created_at)}</span> },
        ]}
        rows={t.data?.data}
        loading={t.loading}
        error={t.error}
        onRetry={reload}
        sort={t.sort}
        onSort={t.onSort}
        selectable
        selected={t.selected}
        onSelect={t.setSelected}
        bulk={bulkActions}
        rowActions={(r) => [
          { label: 'Open film page', icon: ExternalLink, to: `/movies/${r.movie.id}#reviews` },
          r.flagged && { label: 'Approve (keep it)', icon: CheckCircle2, onClick: () => approve(r) },
          r.is_hidden ? { label: 'Show on site', icon: Eye, onClick: () => toggle(r) } : { label: 'Hide from site', icon: EyeOff, onClick: () => toggle(r) },
          'sep',
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => destroy(r) },
        ]}
        page={t.data}
        onPage={t.setPage}
        empty={<EmptyState plain icon={MessageSquareText} title="Nothing to moderate">No reviews match these filters.</EmptyState>}
      />
    </div>
  )
}
