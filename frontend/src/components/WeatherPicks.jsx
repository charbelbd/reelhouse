import { useEffect, useState } from 'react'
import { useLocation as useRoute } from 'react-router-dom'
import {
  Cloud, CloudLightning, CloudRain, CloudSun, LocateFixed, MapPin, Moon, RotateCw, Snowflake, Sun,
  ThermometerSnowflake, ThermometerSun,
} from 'lucide-react'
import { api } from '../lib/api'
import { useLocation } from '../lib/hooks'
import { Shelf } from './MovieCard'
import { Button, Skeleton } from './Ui'

const KEY = 'reelhouse_weather'
const BEIRUT = { lat: 33.8938, lon: 35.5018, fallback: true, place: 'Beirut' }
const ICONS = { rainy: CloudRain, stormy: CloudLightning, snowy: Snowflake, cold: ThermometerSnowflake, cloudy: Cloud, hot: ThermometerSun, clear: Sun }
const PREVIEW = [['rainy', 'Rain', 'drama & mystery'], ['clear', 'Sun', 'comedy & adventure'], ['stormy', 'Storm', 'thrillers'], ['snowy', 'Snow', 'family & fantasy']]

const HEADLINES = {
  clear: ['Sunny skies, sunny stories', 'Starry night, cosy screen'],
  hot: ['Too hot to move? Press play', 'Warm night, cool films'],
  cloudy: ['Grey skies, good mysteries', 'Cloudy night, dim the lights'],
  rainy: ['Rainy day, movie day', 'Rain on the window, film on the screen'],
  stormy: ['Thunder outside, thrills inside', 'Stormy night, brave picks'],
  cold: ['Blanket weather', 'Cold night, warm stories'],
  snowy: ['Snowed in and streaming', 'Snowy night, cosy classics'],
}
export function weatherHeadline(mood, isDay = true) {
  const pair = HEADLINES[mood]
  return pair ? pair[isDay ? 0 : 1] : 'Cosy picks for any weather'
}

export function moodIcon(mood, isDay = true) {
  if (mood === 'clear' && !isDay) return Moon
  return ICONS[mood] || CloudSun
}

export function readWeather() {
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') } catch { return null }
}
function saveWeather(w) {
  try { sessionStorage.setItem(KEY, JSON.stringify(w)) } catch {  }
  window.dispatchEvent(new CustomEvent('reelhouse-weather', { detail: w }))
}

export default function WeatherPicks({ compact = false }) {
  const { pos: gps, error, ask } = useLocation()
  const route = useRoute()
  const [manual, setManual] = useState(null)
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [nonce, setNonce] = useState(0)
  const pos = manual || gps

  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') ask() }).catch(() => {})
  }, [ask])

  useEffect(() => { if (route.hash === '#weather') document.getElementById('weather')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [route.hash])

  useEffect(() => {
    if (!pos) return
    setFailed(false)
    setData(null)
    api.get('/recommendations/weather', { params: { lat: pos.lat, lon: pos.lon } })
      .then((r) => {
        setData(r.data)
        if (r.data.weather_available) saveWeather({ temp: Math.round(r.data.weather.temperature), mood: r.data.mood, label: r.data.mood === 'clear' && !r.data.weather.is_day ? 'Clear night' : r.data.label, day: r.data.weather.is_day })
      })
      .catch(() => setFailed(true))
  }, [pos, nonce])

  const mood = data?.mood
  const Icon = moodIcon(mood, data?.weather?.is_day ?? true)
  const place = pos?.place || (pos?.fallback ? 'Beirut' : 'Where you are')

  return (
    <section className={`section wx ${compact ? 'wx--compact' : ''}`} id="weather" aria-labelledby="wx-title" data-mood={mood || 'idle'}>
      <div className="wx__sky" aria-hidden><span /><span /><span /><span /><span /><span /></div>

      {!pos && (
        <div className="wx__intro">
          <div className="wx__intro-text">
            <span className="eyebrow"><CloudSun size={14} aria-hidden /> Weather picks</span>
            <h2 id="wx-title" className="wx__title">What’s the sky doing tonight?</h2>
            <p className="muted">Reelhouse checks the weather where you are and picks films to match. Rain brings a good mystery, sunshine brings something light.</p>
            <div className="cluster mt-4">
              <Button variant="primary" size="lg" icon={LocateFixed} onClick={ask} className="btn--cta">Use my location</Button>
              <Button variant="outline" size="lg" icon={MapPin} onClick={() => setManual(BEIRUT)}>Try it with Beirut</Button>
            </div>
            <p className="text-xs subtle mt-3">Your location is only used to check the weather. It isn’t saved.</p>
          </div>
          <ul className="wx__preview" aria-label="How the weather changes the picks">
            {PREVIEW.map(([m, l, g]) => { const I = ICONS[m]; return <li key={m} data-mood={m}><I size={22} aria-hidden /><strong>{l}</strong><span>{g}</span></li> })}
          </ul>
        </div>
      )}

      {pos && (
        <>
        {data && (
          <header className="wx__head">
            <span className="eyebrow"><CloudSun size={14} aria-hidden /> Weather picks</span>
            <h2 id="wx-title" className="wx__headline">{weatherHeadline(data.weather_available ? mood : null, data.weather?.is_day ?? true)}</h2>
            <p className="muted">
              {data.weather_available
                ? <>It’s {Math.round(data.weather.temperature)}° and {(mood === 'clear' && data.weather?.is_day === false ? 'clear' : data.label).toLowerCase()} {pos?.place ? `in ${pos.place}` : 'where you are'}, so we picked films to match.</>
                : 'We couldn’t check the sky, so here are some cosy favourites.'}
            </p>
          </header>
        )}
        <div className="wx__body">
          <div className="wx__panel" aria-live="polite">
            {!data && !failed && <><Skeleton height={56} width="60%" /><Skeleton width="80%" /><Skeleton width="50%" /></>}
            {failed && (
              <>
                <h2 id="wx-title" className="h4">Weather picks are taking a break</h2>
                <p className="text-sm muted mt-2">We couldn’t reach the weather service.</p>
                <Button size="sm" variant="outline" icon={RotateCw} className="mt-3" onClick={() => setNonce((n) => n + 1)}>Try again</Button>
              </>
            )}
            {data && (
              <>
                <span className="wx__place"><MapPin size={13} aria-hidden />{place}</span>
                <div className="wx__now">
                  <span className="wx__icon"><Icon size={34} aria-hidden /></span>
                  <span className="wx__temp num">{data.weather_available ? `${Math.round(data.weather.temperature)}°` : '—'}</span>
                </div>
                <h3 className="wx__label">{mood === 'clear' && data.weather?.is_day === false ? 'Clear night' : data.label}</h3>
                <p className="wx__tip">{mood === 'clear' && data.weather?.is_day === false ? 'A clear night, perfect for something light and fun.' : data.tip}</p>
                {data.genres?.length > 0 && <div className="wx__genres">{data.genres.map((g) => <span key={g.id} className="badge">{g.name}</span>)}</div>}
                {!data.weather_available && <p className="text-xs subtle mt-2">We couldn’t check the weather, so here’s a cosy default.</p>}
                {error && !manual && <p className="text-xs subtle mt-2">{error}</p>}
                <div className="cluster mt-3">
                  <Button size="sm" variant="ghost" icon={RotateCw} onClick={() => setNonce((n) => n + 1)}>Refresh</Button>
                  {manual && <Button size="sm" variant="ghost" icon={LocateFixed} onClick={() => { setManual(null); ask() }}>Use my location</Button>}
                </div>
              </>
            )}
          </div>
          <div className="wx__films">
            {!data && !failed && <div className="shelf">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} variant="poster" />)}</div>}
            {data && (data.movies.length ? <Shelf movies={data.movies} label="Weather picks" /> : <p className="muted">No films match this weather yet.</p>)}
          </div>
        </div>
        </>
      )}
    </section>
  )
}
