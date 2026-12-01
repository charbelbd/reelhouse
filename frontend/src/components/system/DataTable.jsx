import { ArrowDown, ArrowUp, ArrowUpDown, SearchX } from 'lucide-react'
import { Skeleton, EmptyState, ErrorState } from './Feedback'
import { Menu } from './Overlay'
import { Pagination } from './Layout'

export function DataTable({
  columns, rows, loading, error, onRetry, toolbar, filters,
  sort, onSort, selectable, selected = [], onSelect, bulk,
  rowActions, page, onPage, empty, caption, rowKey = (r) => r.id, isSelectable = () => true,
}) {
  const ids = (rows || []).filter(isSelectable).map(rowKey)
  const allOn = ids.length > 0 && ids.every((id) => selected.includes(id))
  const someOn = !allOn && ids.some((id) => selected.includes(id))
  const toggleAll = () => onSelect(allOn ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])])
  const toggle = (id) => onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)

  return (
    <div className="table-card">
      {(toolbar || filters) && (
        <div className="table-toolbar">
          {toolbar}
          {filters && <div className="table-toolbar__end">{filters}</div>}
        </div>
      )}
      {selectable && selected.length > 0 && (
        <div className="bulk-bar" role="region" aria-label="Bulk actions">
          <span>{selected.length} selected</span>
          <button className="btn btn--ghost btn--sm" onClick={() => onSelect([])}>Clear</button>
          <div className="bulk-bar__actions">{bulk?.(selected)}</div>
        </div>
      )}

      {error ? <div style={{ padding: 16 }}><ErrorState error={error} onRetry={onRetry} compact /></div> : (
        <div className="table-scroll">
          <table className="table table--stack">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead>
              <tr>
                {selectable && (
                  <th className="col-select">
                    <input type="checkbox" aria-label="Select all rows on this page" checked={allOn} ref={(el) => el && (el.indeterminate = someOn)} onChange={toggleAll} disabled={!ids.length} />
                  </th>
                )}
                {columns.map((c) => {
                  const active = sort?.key === c.key
                  const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : c.sortable ? 'none' : undefined
                  const Icon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
                  return (
                    <th key={c.key} className={c.num ? 'col-num' : ''} style={{ width: c.width }} aria-sort={ariaSort}>
                      {c.sortable ? (
                        <button className="sort" data-active={active} aria-sort={ariaSort} onClick={() => onSort(c.key)}>
                          {c.label}<Icon size={12} aria-hidden />
                        </button>
                      ) : c.label}
                    </th>
                  )
                })}
                {rowActions && <th className="col-actions"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {loading && !rows?.length && Array.from({ length: 6 }, (_, i) => (
                <tr key={i} aria-hidden>
                  {selectable && <td className="col-select"><Skeleton width={18} height={18} /></td>}
                  {columns.map((c, j) => <td key={c.key} className={c.main ? 'col-main' : ''}><Skeleton width={j === 0 ? '70%' : '50%'} /></td>)}
                  {rowActions && <td className="col-actions" />}
                </tr>
              ))}
              {!loading && !rows?.length && (
                <tr><td colSpan={colCount} style={{ display: 'table-cell' }}>
                  {empty || <EmptyState icon={SearchX} title="No results" plain>Try a different search or clear the filters.</EmptyState>}
                </td></tr>
              )}
              {rows?.map((row) => {
                const id = rowKey(row)
                const on = selected.includes(id)
                return (
                  <tr key={id} aria-selected={selectable ? on : undefined} style={loading ? { opacity: .6 } : undefined}>
                    {selectable && (
                      <td className="col-select">
                        {isSelectable(row) && <input type="checkbox" aria-label="Select row" checked={on} onChange={() => toggle(id)} />}
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.key} data-label={c.label} className={[c.num && 'col-num', c.main && 'col-main'].filter(Boolean).join(' ')}>
                        {c.render ? c.render(row) : row[c.key]}
                      </td>
                    ))}
                    {rowActions && <td className="col-actions"><Menu label="Row actions" items={rowActions(row)} /></td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {page && page.total > 0 && (
        <div className="table-footer">
          <span>Showing {page.from}–{page.to} of {page.total}</span>
          <Pagination data={page} onPage={onPage} />
        </div>
      )}
    </div>
  )
}

export function nextSort(sort, key, defaultDir = 'asc') {
  if (sort.key === key) return { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' }
  return { key, dir: defaultDir }
}
