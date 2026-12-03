import { useEffect, useRef, useState } from 'react'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { api, errorMessage } from '../lib/api'
import { LoaderCircle, LocateFixed, MapPin, Navigation } from 'lucide-react'
import { useLocation } from '../lib/hooks'
import { Alert, EmptyState, PageHeader, Select, Skeleton } from '../components/Ui'

const pin = L.divIcon({
  className: '',
  html: '<svg width="28" height="38" viewBox="0 0 28 38"><path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 38 14 38s14-13.7 14-24.1C28 6.2 21.7 0 14 0z" fill="#2563EB" stroke="#0B1220" stroke-width="1.5"/><circle cx="14" cy="14" r="5.5" fill="#DBEAFE"/></svg>',
  iconSize: [28, 38],
  iconAnchor: [14, 38],
  popupAnchor: [0, -34],
})

const meIcon = L.divIcon({
  className: '',
  html: '<span class="me-dot"><span class="me-dot__pulse"></span><span class="me-dot__core"></span></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
})

function LocateControl({ start }) {
  const map = useMap()
  const box = useRef(null)
  const [me, setMe] = useState(start && !start.fallback ? { lat: start.lat, lon: start.lon, acc: null } : null)
  const [state, setState] = useState(start && !start.fallback ? 'centered' : 'idle')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    if (!box.current) return
    L.DomEvent.disableClickPropagation(box.current)
    L.DomEvent.disableScrollPropagation(box.current)
  }, [])

  useEffect(() => {
    const off = () => setState((s) => (s === 'centered' ? 'idle' : s))
    map.on('dragstart', off)
    return () => { map.off('dragstart', off) }
  }, [map])

  useEffect(() => {
    if (!msg) return undefined
    const t = setTimeout(() => setMsg(null), 5000)
    return () => clearTimeout(t)
  }, [msg])

  const locate = () => {
    if (!navigator.geolocation) { setState('error'); setMsg('Your browser does not support location.'); return }
    setState('locating')
    setMsg(null)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const m = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }
        setMe(m)
        map.flyTo([m.lat, m.lon], Math.max(map.getZoom(), 15), { duration: 0.8 })
        setState('centered')
      },
      (e) => {
        setState('error')
        setMsg(e.code === 1 ? 'Location is blocked. Allow it from the icon on the left of the address bar.' : 'Couldn’t find your location. Try again.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  return (
    <>
      {me && (
        <>
          {me.acc && me.acc < 3000 && <Circle center={[me.lat, me.lon]} radius={me.acc} interactive={false} pathOptions={{ color: '#3B82F6', weight: 1, opacity: 0.5, fillColor: '#3B82F6', fillOpacity: 0.12 }} />}
          <Marker position={[me.lat, me.lon]} icon={meIcon} zIndexOffset={1000} alt="Your location"><Popup>You are here</Popup></Marker>
        </>
      )}
      <div className="map-locate" ref={box}>
        {msg && <div className="map-locate__msg" role="status">{msg}</div>}
        <button type="button" className={`map-locate__btn is-${state}`} onClick={locate} disabled={state === 'locating'} aria-label="Show my location" title="Show my location">
          {state === 'locating' ? <LoaderCircle size={20} className="spin" aria-hidden /> : <LocateFixed size={20} aria-hidden />}
        </button>
      </div>
    </>
  )
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => { if (target) map.flyTo([target.lat, target.lon], 15, { duration: 0.6 }) }, [target, map])
  return null
}

export default function Cinemas() {
  const { pos, error: locError, ask } = useLocation()
  const [cinemas, setCinemas] = useState(null)
  const [error, setError] = useState(null)
  const [radius, setRadius] = useState(15000)
  const [focus, setFocus] = useState(null)
  const markers = useRef({})

  useEffect(() => { ask() }, [ask])

  useEffect(() => {
    if (!pos) return
    setCinemas(null)
    setError(null)
    api.get('/cinemas', { params: { lat: pos.lat, lon: pos.lon, radius } })
      .then((r) => setCinemas(r.data.cinemas))
      .catch((e) => { setError(errorMessage(e)); setCinemas([]) })
  }, [pos, radius])

  const select = (c) => {
    setFocus({ ...c })
    setTimeout(() => markers.current[c.id]?.openPopup(), 650)
  }

  return (
    <div className="container page">
      <PageHeader
        title="Cinemas near you"
        description="Real cinemas around you, from OpenStreetMap. Select one for directions."
        actions={<Select className="select--auto" value={radius} onChange={(e) => setRadius(Number(e.target.value))} aria-label="Search distance">
          <option value={5000}>Within 5 km</option><option value={15000}>Within 15 km</option><option value={30000}>Within 30 km</option><option value={50000}>Within 50 km</option>
        </Select>}
      />
      {locError && <div className="mb-4"><Alert tone="info">{locError}</Alert></div>}

      <div className="split">
        <div className="map" aria-label="Map of nearby cinemas">
          {pos ? (
            <MapContainer center={[pos.lat, pos.lon]} zoom={12} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocateControl start={pos} />
              {cinemas?.map((c) => (
                <Marker key={c.id} position={[c.lat, c.lon]} icon={pin} ref={(m) => { markers.current[c.id] = m }} alt={c.name}>
                  <Popup>
                    <strong>{c.name}</strong><br />
                    {c.address && <>{c.address}<br /></>}
                    {c.distance_km} km away<br />
                    <a href={`https://www.openstreetmap.org/directions?to=${c.lat},${c.lon}`} target="_blank" rel="noreferrer">Directions</a>
                    {c.website && <> · <a href={c.website} target="_blank" rel="noreferrer">Website</a></>}
                  </Popup>
                </Marker>
              ))}
              <FlyTo target={focus} />
            </MapContainer>
          ) : <Skeleton height="100%" />}
        </div>

        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card__header"><h2 className="card__title">{cinemas ? `${cinemas.length} cinema${cinemas.length === 1 ? '' : 's'}` : 'Looking around…'}</h2></div>
          {(!pos || cinemas === null) && <div className="stack" style={{ padding: 16 }}>{[1, 2, 3, 4].map((i) => <Skeleton key={i} height={40} />)}</div>}
          {error && <div style={{ padding: 16 }}><Alert tone="error">{error}</Alert></div>}
          {cinemas?.length === 0 && !error && <EmptyState plain icon={MapPin} title="No cinemas found">Try a bigger distance.</EmptyState>}
          <div className="cinema-list">
            {cinemas?.map((c) => (
              <button key={c.id} type="button" className="cinema" onClick={() => select(c)} aria-current={focus?.id === c.id}>
                <strong>{c.name}</strong>
                <span className="text-sm muted cluster" style={{ '--gap': '4px' }}><Navigation size={12} aria-hidden />{c.distance_km} km{c.address ? ` · ${c.address}` : ''}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
