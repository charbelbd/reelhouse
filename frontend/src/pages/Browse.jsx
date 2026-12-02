import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDownWideNarrow, Clapperboard, RotateCcw, Compass, Drama, FilterX, Fingerprint, Gem, Ghost, Heart,
  History, Hourglass, Landmark, Laugh, Mountain, Music, Palette, Rocket, SearchX, Shield, Siren, SlidersHorizontal,
  Sparkles, Swords, Tent, Timer, Trophy, Tv, Users, WandSparkles, X, Eye, Film,
} from 'lucide-react'
import { useApi } from '../lib/hooks'
import { MovieGrid } from '../components/MovieCard'
import { Button, ErrorState, Modal, PageHeader, Pagination, PosterGridSkeleton, SearchInput, Select } from '../components/Ui'

const SORTS = [
  ['newest', 'Newest first'], ['oldest', 'Oldest first'], ['title', 'Title A–Z'],
  ['rating', 'Highest TMDB score'], ['user_rating', 'Best rated by members'], ['popular', 'Most watched'],
]
const GENRE_ICONS = {
  action: Swords, adventure: Mountain, animation: Palette, comedy: Laugh, crime: Fingerprint, documentary: Clapperboard,
  drama: Drama, family: Users, fantasy: WandSparkles, history: Landmark, horror: Ghost, music: Music, mystery: Eye,
  romance: Heart, 'science-fiction': Rocket, thriller: Siren, war: Shield, western: Tent, 'tv-movie': Tv,
}
const SHORT = { 'science-fiction': 'Sci-Fi', 'tv-movie': 'TV Movie' }
const YEAR = new Date().getFullYear()
const PRESETS = [
  { id: 'top', label: 'Top rated', icon: Trophy, set: { min_tmdb: '8', sort: 'rating' } },
  { id: 'new', label: 'New releases', icon: Sparkles, set: { year_from: String(YEAR - 2), sort: 'newest' } },
  { id: 'short', label: 'Short & sweet', icon: Timer, set: { runtime_max: '95' } },
  { id: 'epic', label: 'Epic nights', icon: Hourglass, set: { runtime_min: '150' } },
  { id: 'modern', label: 'Modern classics', icon: Gem, set: { year_from: '1990', year_to: '2009', min_tmdb: '7.5' } },
  { id: 'old', label: 'Old school', icon: History, set: { year_to: '1989' } },
]
const DECADES = [
  ['Any', {}], ['2020s', { year_from: '2020', year_to: '2029' }], ['2010s', { year_from: '2010', year_to: '2019' }],
  ['2000s', { year_from: '2000', year_to: '2009' }], ['1990s', { year_from: '1990', year_to: '1999' }],
  ['1980s', { year_from: '1980', year_to: '1989' }], ['Older', { year_to: '1979' }],
]
const LENGTHS = [['Any', {}], ['Under 90 min', { runtime_max: '89' }], ['90–120 min', { runtime_min: '90', runtime_max: '120' }], ['Over 2 h', { runtime_min: '121' }]]
const TMDB = [['Any', {}], ['6+', { min_tmdb: '6' }], ['7+', { min_tmdb: '7' }], ['8+', { min_tmdb: '8' }]]
const MEMBERS = [['Any', {}], ['3★+', { min_rating: '3' }], ['4★+', { min_rating: '4' }], ['4.5★+', { min_rating: '4.5' }]]
const GROUPS = [
  { id: 'decade', label: 'Decade', keys: ['year_from', 'year_to'], options: DECADES },
  { id: 'length', label: 'Length', keys: ['runtime_min', 'runtime_max'], options: LENGTHS },
  { id: 'tmdb', label: 'TMDB score', keys: ['min_tmdb'], options: TMDB },
  { id: 'members', label: 'Member rating', keys: ['min_rating'], options: MEMBERS },
]
const DETAIL_KEYS = ['genre', 'year', 'year_from', 'year_to', 'runtime_min', 'runtime_max', 'min_tmdb', 'min_rating']
const FILTER_KEYS = ['q', ...DETAIL_KEYS]

const matches = (params, set) => Object.entries(set).every(([k, v]) => params.get(k) === v)
function Segmented({ label, group, params, onPick }) {
  const current = group.options.find(([, set]) => Object.keys(set).length && matches(params, set) && group.keys.every((k) => (k in set) === params.has(k)))
  return (
    <div className="fx-seg" role="radiogroup" aria-label={label}>
      <span className="fx__label">{label}</span>
      <div className="fx-seg__track">
        {group.options.map(([text, set]) => {
          const on = Object.keys(set).length ? current?.[0] === text : !group.keys.some((k) => params.has(k))
          return <button key={text} type="button" role="radio" aria-checked={on} className="fx-seg__opt" onClick={() => onPick(group.keys, set)}>{text}</button>
        })}
      </div>
    </div>
  )
}
function rangeLabel(from, to, unit) {
  if (unit === 'year') {
    if (from && to) return from.slice(-1) === '0' && to.slice(-1) === '9' && +to - +from === 9 ? `${from}s` : `${from}–${to}`
    return from ? `From ${from}` : `Before ${+to + 1}`
  }
  if (from && to) return `${from}–${to} min`
  return from ? `Over ${from - 1} min` : `Under ${+to + 1} min`
}

function FiltersModal({ current, genreList, onApply, onClose }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(DETAIL_KEYS.filter((k) => current.get(k)).map((k) => [k, current.get(k)])))
  const draftParams = new URLSearchParams(draft)
  const preview = useApi('/movies', { ...draft, ...(current.get('q') ? { q: current.get('q') } : {}), per_page: 1 })
  const total = preview.data?.total

  const change = (changes) => setDraft((d) => {
    const next = { ...d }
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? delete next[k] : (next[k] = v)))
    return next
  })
  const picked = (draft.genre || '').split(',').filter(Boolean)
  const toggleGenre = (slug) => change({ genre: (picked.includes(slug) ? picked.filter((x) => x !== slug) : [...picked, slug]).join(',') })
  const pickGroup = (keys, values) => change(Object.fromEntries(keys.map((k) => [k, values[k] ?? ''])))
  const count = Object.keys(draft).length

  return (
    <Modal
      size="lg"
      title="Filters"
      description="Narrow the catalog by genre, decade, length and score."
      onClose={onClose}
      footer={
        <div className="fx-modal__footer">
          <Button variant="ghost" icon={RotateCcw} onClick={() => setDraft({})} disabled={!count}>Reset</Button>
          <Button variant="primary" onClick={() => onApply(draft)} loading={preview.loading && total == null}>
            {total == null ? 'Show films' : total === 0 ? 'No films match' : `Show ${total} film${total === 1 ? '' : 's'}`}
          </Button>
        </div>
      }
    >
      <div className="fx-modal">
        <section className="fx-modal__section">
          <div className="fx__label-row"><span className="fx__label">Genres</span><span className="fx__hint">{picked.length ? `${picked.length} selected · films in any of them` : 'Pick one or more'}</span></div>
          <div className="fx-genres">
            {genreList.map((gn) => {
              const Icon = GENRE_ICONS[gn.slug] || Film
              return (
                <button key={gn.id} type="button" className="fx-genre" aria-pressed={picked.includes(gn.slug)} onClick={() => toggleGenre(gn.slug)}>
                  <span className="fx-genre__icon"><Icon size={15} aria-hidden /></span>
                  <span className="fx-genre__name" title={gn.name}>{SHORT[gn.slug] || gn.name}</span>
                </button>
              )
            })}
          </div>
        </section>
        {GROUPS.map((grp) => (
          <section key={grp.id} className="fx-modal__section">
            <Segmented label={grp.label} group={grp} params={draftParams} onPick={pickGroup} />
          </section>
        ))}
      </div>
    </Modal>
  )
}

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [open, setOpen] = useState(false)
  const searchBox = useRef(null)
  const genres = useApi('/genres')

  const filters = Object.fromEntries([...params.entries()].filter(([k, v]) => v !== '' && [...FILTER_KEYS, 'sort', 'page'].includes(k)))
  const { data, loading, error, reload } = useApi('/movies', { per_page: 24, ...filters })

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    next.delete('has_video')
    setParams(next)
  }
  const set = (key, value) => update({ [key]: value })
  const clearAll = () => { setQ(''); setParams(params.get('sort') ? { sort: params.get('sort') } : {}) }

  useEffect(() => {
    const id = setTimeout(() => { if (q !== (params.get('q') || '')) set('q', q) }, 350)
    return () => clearTimeout(id)
  }, [q])
  useEffect(() => {
    const onKey = (e) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) { e.preventDefault(); searchBox.current?.querySelector('input')?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const genreList = genres.data?.filter((g) => g.movies_count > 0) || []
  const picked = (params.get('genre') || '').split(',').filter(Boolean)
  const toggleGenre = (slug) => set('genre', (picked.includes(slug) ? picked.filter((s) => s !== slug) : [...picked, slug]).join(','))
  const applyFilters = (draft) => { update({ ...Object.fromEntries(DETAIL_KEYS.map((k) => [k, ''])), ...draft }); setOpen(false) }
  const togglePreset = (p) => {
    if (matches(params, p.set)) return update(Object.fromEntries(Object.keys(p.set).filter((k) => k !== 'sort').map((k) => [k, ''])))
    update({ year: '', year_from: '', year_to: '', runtime_min: '', runtime_max: '', min_tmdb: '', ...p.set })
  }

  const g = (k) => params.get(k)
  const pills = [
    g('q') && { key: 'q', label: `“${g('q')}”`, clear: () => { setQ(''); set('q', '') } },
    ...picked.map((slug) => ({ key: `g-${slug}`, label: genreList.find((x) => x.slug === slug)?.name || slug, clear: () => toggleGenre(slug) })),
    (g('year_from') || g('year_to')) && { key: 'years', label: rangeLabel(g('year_from'), g('year_to'), 'year'), clear: () => update({ year_from: '', year_to: '' }) },
    g('year') && { key: 'year', label: `Released ${g('year')}`, clear: () => set('year', '') },
    (g('runtime_min') || g('runtime_max')) && { key: 'len', label: rangeLabel(g('runtime_min'), g('runtime_max'), 'min'), clear: () => update({ runtime_min: '', runtime_max: '' }) },
    g('min_tmdb') && { key: 'tmdb', label: `TMDB ${g('min_tmdb')}+`, clear: () => set('min_tmdb', '') },
    g('min_rating') && { key: 'rating', label: `Members ${g('min_rating')}★+`, clear: () => set('min_rating', '') },
  ].filter(Boolean)
  const activeCount = pills.filter((p) => p.key !== 'q').length

  return (
    <div className="container page">
      <PageHeader
        title="Browse films"
        description="Everything in the Reelhouse catalog. Mix genres, decades, length and scores to find tonight’s film."
        actions={<Button to="/discover" icon={Compass}>Find more on TMDB</Button>}
      />

      <section className="fx" aria-label="Find a film">
        <div className="fx__top">
          <div className="fx__search" ref={searchBox}>
            <SearchInput value={q} onChange={setQ} placeholder="Search by title, actor or director" label="Search films" />
            {!q && <kbd className="fx__kbd" aria-hidden>/</kbd>}
          </div>
          <button type="button" className={`fx__filters ${activeCount ? 'is-active' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog">
            <SlidersHorizontal size={17} aria-hidden /><span>Filters</span>{activeCount > 0 && <span className="fx__badge" aria-label={`${activeCount} active`}>{activeCount}</span>}
          </button>
        </div>

        <div className="fx__presets" role="group" aria-label="Quick picks">
          <span className="fx__label">Quick picks</span>
          <div className="fx__preset-row">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className="fx-preset" aria-pressed={matches(params, p.set)} onClick={() => togglePreset(p)}>
                <p.icon size={15} aria-hidden />{p.label}
              </button>
            ))}
          </div>
        </div>

      </section>

      {open && <FiltersModal current={params} genreList={genreList} onApply={applyFilters} onClose={() => setOpen(false)} />}

      <div className="results-bar results-bar--sticky">
        <div className="results-bar__info" aria-live="polite">
          {data && <strong className="results-bar__count" key={data.total}>{data.total} film{data.total === 1 ? '' : 's'}</strong>}
          {pills.length > 0 && (
            <ul className="filter-pills" aria-label="Active filters">
              {pills.map((p) => (
                <li key={p.key}><button type="button" className="filter-pill" onClick={p.clear} aria-label={`Remove filter ${p.label}`}>{p.label}<X size={13} aria-hidden /></button></li>
              ))}
              <li><button type="button" className="filter-pills__clear" onClick={clearAll}><FilterX size={14} aria-hidden />Clear all</button></li>
            </ul>
          )}
        </div>
        <label className="results-bar__sort">
          <ArrowDownWideNarrow size={16} aria-hidden />
          <span className="sr-only">Sort by</span>
          <Select className="select--auto select--bare" value={params.get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </label>
      </div>

      <div>
        {error && <ErrorState error={error} onRetry={reload} />}
        {loading && !data && <PosterGridSkeleton />}
        {data && (
          <div style={{ opacity: loading ? .6 : 1, transition: 'opacity 150ms' }}>
            <MovieGrid movies={data.data} empty={
              <div className="state">
                <span className="state__icon"><SearchX size={24} /></span>
                <h3 className="state__title">No films match those filters</h3>
                <p className="state__text">Remove a filter or two, or look the film up on TMDB.</p>
                <div className="state__actions"><Button onClick={clearAll}>Clear filters</Button><Button to="/discover" variant="primary">Search TMDB</Button></div>
              </div>
            } />
          </div>
        )}
        <Pagination data={data} onPage={(p) => set('page', p)} center />
      </div>
    </div>
  )
}
