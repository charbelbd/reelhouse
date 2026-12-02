import { useEffect, useState } from 'react'
import { api, errorMessage } from '../../lib/api'
import { useApi } from '../../lib/hooks'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../components/Ui'
import { nextSort } from '../../components/system'

export function useTable(url, { sort: initialSort = { key: 'created_at', dir: 'desc' }, filter: initialFilter = '', extra = {} } = {}) {
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilterState] = useState(initialFilter)
  const [sort, setSortState] = useState(initialSort)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])

  useEffect(() => {
    const id = setTimeout(() => { setQ(search); setPage(1) }, 300)
    return () => clearTimeout(id)
  }, [search])

  const res = useApi(url, { q: q || undefined, filter: filter || undefined, sort: sort.key, dir: sort.dir, page, ...extra })
  useEffect(() => setSelected([]), [q, filter, page, sort.key, sort.dir])

  return {
    ...res,
    search, setSearch,
    filter, setFilter: (f) => { setFilterState(f); setPage(1) },
    sort, onSort: (key) => setSortState((s) => nextSort(s, key, key === 'name' || key === 'title' ? 'asc' : 'desc')),
    page, setPage,
    selected, setSelected,
  }
}

export function useAction() {
  const toast = useToast()
  const confirm = useConfirm()
  return async ({ request, confirm: ask, success, after }) => {
    if (ask && !(await confirm(ask))) return false
    try {
      const { data } = await request()
      toast(success || (data?.message || 'Done.').replace(' !', '.'))
      after?.()
      return true
    } catch (e) {
      toast(errorMessage(e), 'error')
      return false
    }
  }
}

export const bulk = (url, ids, action) => () => api.post(url, { ids, action })

export function FilterChips({ value, onChange, options, label = 'Filter' }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(([v, l, count]) => (
        <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => onChange(v)}>
          {l}{count != null && <span className="count">{count}</span>}
        </button>
      ))}
    </div>
  )
}
