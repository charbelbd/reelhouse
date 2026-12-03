import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CircleDot, Film, ImageUp, Trash2, Upload, Video } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../../lib/api'
import { useApi } from '../../lib/hooks'
import { fmtClock } from '../../lib/format'
import Poster from '../../components/Poster'
import { Alert, Badge, Button, Card, EmptyState, Field, Input, PageHeader, PageSkeleton, Textarea, useConfirm } from '../../components/Ui'
import { useToast } from '../../lib/toast'

const EMPTY = { title: '', overview: '', release_date: '', runtime: '', tmdb_rating: '', language: 'en', trailer_key: '', poster_url: '', backdrop_url: '', directors: '', cast: '' }

function videoDuration(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(Math.round(v.duration)) }
    v.onerror = () => resolve(null)
    v.src = URL.createObjectURL(file)
  })
}

const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`

export default function MovieForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const editing = !!id
  const genres = useApi('/genres')
  const [form, setForm] = useState(EMPTY)
  const [genreIds, setGenreIds] = useState(new Set())
  const [movie, setMovie] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [video, setVideo] = useState(null)
  const [duration, setDuration] = useState(null)
  const [poster, setPoster] = useState(null)
  const [posterPreview, setPosterPreview] = useState(null)
  const [backdrop, setBackdrop] = useState(null)
  const [backdropPreview, setBackdropPreview] = useState(null)
  const [removeBackdrop, setRemoveBackdrop] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [progress, setProgress] = useState(null)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!editing) return
    api.get(`/admin/movies/${id}`).then(({ data }) => {
      setMovie(data)
      setForm({
        ...EMPTY,
        ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? ''])),
        poster_url: data.poster_url?.startsWith('/media/') ? '' : data.poster_url || '',
        backdrop_url: data.backdrop_url?.startsWith('/media/') ? '' : data.backdrop_url || '',
        directors: data.directors.map((p) => p.name).join(', '),
        cast: data.cast.map((p) => p.name).join(', '),
      })
      setGenreIds(new Set(data.genres.map((g) => g.id)))
    }).catch((e) => setLoadError(errorMessage(e)))
  }, [id, editing])

  useEffect(() => {
    if (!dirty) return
    const onLeave = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [dirty])

  useEffect(() => {
    if (!dirty) return
    const onClick = async (e) => {
      const a = e.target.closest?.('a[href^="/"]')
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return
      e.preventDefault(); e.stopPropagation()
      const href = a.getAttribute('href')
      if (await confirm({ title: 'Leave without saving?', message: 'You have changes that haven’t been saved. They’ll be lost if you leave.', confirmLabel: 'Leave page', cancelLabel: 'Keep editing', tone: 'danger' })) { setDirty(false); navigate(href) }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty, confirm, navigate])

  const cancel = async () => {
    if (dirty && !(await confirm({ title: 'Discard your changes?', message: 'Everything you changed on this page will be lost.', confirmLabel: 'Discard changes', cancelLabel: 'Keep editing', tone: 'danger' }))) return
    setDirty(false); navigate('/admin/movies')
  }

  const pickBackdrop = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBackdrop(f); setRemoveBackdrop(false); setDirty(true)
    setBackdropPreview(URL.createObjectURL(f))
  }
  const clearBackdrop = () => { setBackdrop(null); setBackdropPreview(null); setRemoveBackdrop(true); setForm((f) => ({ ...f, backdrop_url: '' })); setDirty(true) }
  const wallpaper = backdropPreview || form.backdrop_url || (!removeBackdrop && movie?.backdrop_url) || null

  const pickVideo = async (e) => {
    const file = e.target.files[0]
    setDirty(true)
    setVideo(file || null)
    setDuration(file ? await videoDuration(file) : null)
  }
  const pickPoster = (e) => {
    const file = e.target.files[0] || null
    setDirty(true)
    setPoster(file)
    setPosterPreview(file ? URL.createObjectURL(file) : null)
  }

  const save = async (e) => {
    e.preventDefault()
    setErrors({}); setFormError(null)
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => { if ((k === 'poster_url' || k === 'backdrop_url') && !v) return; fd.append(k, v ?? '') })
    if (!form.release_date) fd.delete('release_date')
    if (!form.runtime) fd.delete('runtime')
    if (!form.tmdb_rating) fd.delete('tmdb_rating')
    if (genreIds.size === 0) fd.append('genre_ids', '')
    genreIds.forEach((g) => fd.append('genre_ids[]', g))
    if (video) fd.append('video', video)
    if (duration) fd.append('video_duration', duration)
    if (poster) fd.append('poster', poster)
    if (backdrop) fd.append('backdrop', backdrop)
    else if (removeBackdrop) fd.append('remove_backdrop', '1')

    try {
      setProgress(0)
      const url = editing ? `/admin/movies/${id}` : '/admin/movies'
      await api.post(url, fd, { onUploadProgress: (p) => setProgress(p.total ? Math.round((p.loaded / p.total) * 100) : null) })
      setDirty(false)
      toast(editing ? `${form.title} saved.` : `${form.title} added to the catalog.`)
      navigate('/admin/movies')
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(fe)
      setFormError(Object.keys(fe).length ? 'Some fields need your attention. Check the highlighted fields below.' : errorMessage(err))
      setProgress(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const removeVideo = async () => {
    if (!(await confirm({ title: 'Remove the video?', message: 'The film can no longer be streamed, and its live screenings will stop working.', confirmLabel: 'Remove video', tone: 'danger' }))) return
    try {
      await api.delete(`/admin/movies/${id}/video`)
      setMovie({ ...movie, has_video: false })
      toast('Video removed.')
    } catch (err) { toast(errorMessage(err), 'error') }
  }

  const set = (k) => (e) => { setDirty(true); setForm({ ...form, [k]: e.target.value }) }
  const title = editing ? (movie ? `Edit ${movie.title}` : 'Edit movie') : 'Add a movie'
  if (loadError) return <EmptyState icon={Film} title="We couldn’t load this film" action={<Button to="/admin/movies">Back to movies</Button>}>{loadError}</EmptyState>
  if (editing && !movie) return <PageSkeleton />
  const busy = progress !== null

  return (
    <div>
      <PageHeader title={title} docTitle={`${title} · Admin`} description={editing ? 'Changes are visible on the site as soon as you save.' : 'Add the details now; you can upload the video later.'} />
      {formError && <div className="mb-4"><Alert tone="error">{formError}</Alert></div>}
      <form onSubmit={save}>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1fr) 320px' }}>
        <div className="stack" style={{ '--gap': '24px' }}>
          <Card title="Details">
            <div className="form-grid">
              <Field label="Title" required error={errors.title} className="full"><Input value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. Glass Orbit" /></Field>
              <Field label="Story" optional error={errors.overview} className="full"><Textarea value={form.overview} onChange={set('overview')} maxLength={5000} placeholder="A short, spoiler-free summary." /></Field>
              <Field label="Release date" optional error={errors.release_date}><Input type="date" value={form.release_date} onChange={set('release_date')} /></Field>
              <Field label="Runtime" optional hint="In minutes" error={errors.runtime}><Input type="number" min="1" max="1000" inputMode="numeric" value={form.runtime} onChange={set('runtime')} /></Field>
              <Field label="Directors" optional hint="Separate names with commas" error={errors.directors}><Input value={form.directors} onChange={set('directors')} /></Field>
              <Field label="Cast" optional hint="Separate names with commas" error={errors.cast}><Input value={form.cast} onChange={set('cast')} /></Field>
              <Field label="TMDB rating" optional hint="From 0 to 10" error={errors.tmdb_rating}><Input type="number" step="0.1" min="0" max="10" value={form.tmdb_rating} onChange={set('tmdb_rating')} /></Field>
              <Field label="YouTube trailer ID" optional hint="The part after watch?v=" error={errors.trailer_key}><Input value={form.trailer_key} onChange={set('trailer_key')} maxLength={50} placeholder="dQw4w9WgXcQ" /></Field>
              <div className="field full">
                <span className="label">Genres <span className="opt">({genreIds.size} selected)</span></span>
                <div className="chips" role="group" aria-label="Genres">{genres.data?.map((g) => (
                  <button type="button" key={g.id} className="chip" aria-pressed={genreIds.has(g.id)} onClick={() => { setDirty(true); const s = new Set(genreIds); s.has(g.id) ? s.delete(g.id) : s.add(g.id); setGenreIds(s) }}>{g.name}</button>
                ))}</div>
              </div>
            </div>
          </Card>

          <Card title="Video" subtitle="Films with a video can be streamed and scheduled live." actions={movie?.has_video && <Badge tone="success" icon={Video}>{fmtClock(movie.video_duration || 0)}</Badge>}>
            <div className="stack" style={{ '--gap': '12px' }}>
              <label className="file-drop" style={{ position: 'relative' }}>
                <Upload size={24} aria-hidden />
                <strong>{video ? video.name : movie?.has_video ? 'Replace the video' : 'Choose a video file'}</strong>
                <span className="text-sm">{video ? `${mb(video.size)}${duration ? ` · ${fmtClock(duration)} long` : ''}` : 'MP4 or WebM, up to 500 MB'}</span>
                <input type="file" accept="video/mp4,video/webm,video/ogg" onChange={pickVideo} aria-label="Video file" />
              </label>
              {errors.video && <span className="field-error">{errors.video}</span>}
              {movie?.has_video && !video && <div><Button variant="danger-ghost" size="sm" icon={Trash2} onClick={removeVideo}>Remove current video</Button></div>}
            </div>
          </Card>
          <Card title="Wallpaper" subtitle="The big background picture on the film’s page and on the home banner. A wide image (16:9) looks best.">
            <div className="stack" style={{ '--gap': '12px' }}>
              <div className={`wallpaper-preview ${wallpaper ? '' : 'is-empty'}`} style={wallpaper ? { backgroundImage: `url(${wallpaper})` } : undefined}>
                {!wallpaper && <span className="text-sm muted">No wallpaper yet. The poster is used, blurred.</span>}
                {wallpaper && <span className="wallpaper-preview__title">{form.title || 'Untitled'}</span>}
              </div>
              <div className="cluster">
                <label className="file-drop" style={{ position: 'relative', padding: 16, flex: 1 }}>
                  <ImageUp size={20} aria-hidden />
                  <strong className="text-sm">{backdrop ? backdrop.name : 'Upload a wallpaper'}</strong>
                  <span className="text-xs">JPG, PNG or WebP, up to 8 MB</span>
                  <input type="file" accept="image/*" onChange={pickBackdrop} aria-label="Wallpaper image" />
                </label>
              </div>
              {errors.backdrop && <span className="field-error">{errors.backdrop}</span>}
              <Field label="Or paste an image link" optional error={errors.backdrop_url}><Input type="url" value={form.backdrop_url} onChange={(e) => { set('backdrop_url')(e); setRemoveBackdrop(false) }} placeholder="https://" /></Field>
              {wallpaper && <div><Button size="sm" variant="danger-ghost" icon={Trash2} onClick={clearBackdrop}>Remove wallpaper</Button></div>}
            </div>
          </Card>
        </div>

        <div className="stack" style={{ '--gap': '24px', position: 'sticky', top: 88 }}>
          <Card title="Poster">
            <div className="stack" style={{ '--gap': '12px' }}>
              <div style={{ maxWidth: 160, margin: '0 auto', width: '100%' }}>
                <Poster movie={{ title: form.title || 'Untitled', poster_url: posterPreview || form.poster_url || movie?.poster_url }} />
              </div>
              <label className="file-drop" style={{ position: 'relative', padding: 16 }}>
                <ImageUp size={20} aria-hidden />
                <strong className="text-sm">{poster ? poster.name : 'Upload an image'}</strong>
                <span className="text-xs">JPG or PNG, up to 5 MB</span>
                <input type="file" accept="image/*" onChange={pickPoster} aria-label="Poster image" />
              </label>
              {errors.poster && <span className="field-error">{errors.poster}</span>}
              <Field label="Or paste an image link" optional error={errors.poster_url}><Input type="url" value={form.poster_url} onChange={set('poster_url')} placeholder="https://" /></Field>
            </div>
          </Card>
        </div>
      </div>
      <div className={`save-bar ${dirty ? 'is-dirty' : ''}`} role="region" aria-label="Save changes">
        <span className="save-bar__msg" role="status">
          {busy ? `Uploading… ${progress ?? 0}%` : dirty ? <><CircleDot size={14} aria-hidden />You have unsaved changes</> : 'All changes saved'}
        </span>
        {busy && progress != null && <div className="progress" role="progressbar" aria-label="Upload progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} style={{ maxWidth: 200 }}><div style={{ width: `${progress}%` }} /></div>}
        <Button variant="ghost" onClick={cancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" loading={busy}>{editing ? 'Save changes' : 'Add movie'}</Button>
      </div>
      </form>
    </div>
  )
}
