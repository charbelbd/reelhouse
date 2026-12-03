import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Bookmark, CalendarDays, CloudSun, House, Compass, Film, Library, LogOut, MapPin, Menu as MenuIcon,
  PartyPopper, Settings, ShieldCheck, User, Users, X, Github,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'
import Avatar from './Avatar'
import NotificationListener from './NotificationListener'
import Veins from './Veins'
import { moodIcon, readWeather } from './WeatherPicks'
import { Button, Drawer, IconButton, Menu } from './system'

export function Logo({ className = 'brand__mark' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="32" cy="32" r="6" fill="var(--primary)" />
      <circle cx="32" cy="18" r="4.5" fill="currentColor" /><circle cx="32" cy="46" r="4.5" fill="currentColor" />
      <circle cx="18" cy="32" r="4.5" fill="currentColor" /><circle cx="46" cy="32" r="4.5" fill="currentColor" />
    </svg>
  )
}

export function UserMenu({ admin = false }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const doLogout = async () => { await logout(); navigate('/') }
  return (
    <Menu
      label="Account"
      trigger={<button className="avatar-btn" aria-label="Open account menu"><Avatar user={user} /></button>}
      header={<><strong>{user.name}</strong><span>@{user.username}{user.is_admin ? ' · Administrator' : ''}</span></>}
      items={[
        { label: 'Your profile', icon: User, to: `/u/${user.username}` },
        !admin && { label: 'Watchlist', icon: Bookmark, to: '/watchlist' },
        !admin && { label: 'Settings', icon: Settings, to: '/settings' },
        user.is_admin && (admin ? { label: 'Back to the site', icon: Film, to: '/' } : { label: 'Admin panel', icon: ShieldCheck, to: '/admin' }),
        'sep',
        { label: 'Log out', icon: LogOut, onClick: doLogout },
      ]}
    />
  )
}

const PRIMARY = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/schedule', label: 'Showtimes', icon: CalendarDays },
  { to: '/browse', label: 'Browse', icon: Film },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/lists', label: 'Lists', icon: Library },
]
const MEMBER = [
  { to: '/feed', label: 'Friends', icon: Users },
  { to: '/nights', label: 'Movie nights', icon: PartyPopper },
]

function useScrollState() {
  const [scrolled, setScrolled] = useState(false)
  const bar = useRef(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      setScrolled(y > 8)
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame) }
  }, [])
  return [scrolled, bar]
}

function useLiveScreening() {
  const [live, setLive] = useState(null)
  useEffect(() => {
    let alive = true
    const load = () => api.get('/screenings').then((r) => { if (alive) setLive(r.data?.live?.[0] || null) }).catch(() => {})
    load()
    const t = setInterval(load, 60000)
    return () => { alive = false; clearInterval(t) }
  }, [])
  return live
}

function useWeatherChip() {
  const [w, setW] = useState(readWeather)
  useEffect(() => {
    const on = (e) => setW(e.detail)
    window.addEventListener('reelhouse-weather', on)
    return () => window.removeEventListener('reelhouse-weather', on)
  }, [])
  return w
}

function MainNav({ links }) {
  const track = useRef(null)
  const refs = useRef({})
  const location = useLocation()
  const [active, setActive] = useState(null)
  const [hover, setHover] = useState(null)

  const measure = useCallback((el) => (el ? { x: el.offsetLeft, w: el.offsetWidth } : null), [])
  const activeEl = () => Object.entries(refs.current).find(([to]) => location.pathname === to || (to !== '/' && location.pathname.startsWith(to + '/')))?.[1]

  useLayoutEffect(() => {
    const sync = () => setActive(measure(activeEl()))
    sync()
    document.fonts?.ready.then(sync)
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [location.pathname, links.length])

  const onMove = (e) => {
    const r = track.current.getBoundingClientRect()
    track.current.style.setProperty('--mx', `${e.clientX - r.left}px`)
  }

  return (
    <nav className="main-nav" aria-label="Main" ref={track} onMouseMove={onMove} onMouseLeave={() => { setHover(null); track.current?.style.setProperty('--mx', '-200px') }}>
      <span className={`main-nav__active ${active ? 'is-on' : ''}`} aria-hidden style={active ? { transform: `translateX(${active.x}px)`, width: active.w } : undefined} />
      <span className={`main-nav__hover ${hover ? 'is-on' : ''}`} aria-hidden style={hover ? { transform: `translateX(${hover.x}px)`, width: hover.w } : active ? { transform: `translateX(${active.x}px)`, width: active.w } : undefined} />
      {links.map((l) => (
        <NavLink
          key={l.to} to={l.to} end={l.end} className="nav-link"
          ref={(el) => { refs.current[l.to] = el }}
          onMouseEnter={(e) => setHover(measure(e.currentTarget))}
          onFocus={(e) => setHover(measure(e.currentTarget))}
          onBlur={() => setHover(null)}
        >
          <span className="nav-link__icon"><l.icon size={14} aria-hidden /></span>
          <span>{l.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function Layout() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { setOpen(false); if (!location.hash) window.scrollTo(0, 0) }, [location.pathname])
  const links = [...PRIMARY, ...(user ? MEMBER : [])]
  const [scrolled, progress] = useScrollState()
  const live = useLiveScreening()
  const weather = useWeatherChip()
  const WeatherIcon = moodIcon(weather?.mood, weather?.day ?? true)

  return (
    <>
      <Veins />
      <a href="#main" className="skip-link">Skip to content</a>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container site-header__inner">
          <IconButton className="menu-toggle" label="Open menu" icon={MenuIcon} onClick={() => setOpen(true)} tip={false} />
          <Link to="/" className="brand brand--nav" aria-label="Reelhouse home"><Logo /><span className="brand__text">Reelhouse</span></Link>
          <MainNav links={links} />
          <div className="site-header__actions">
            {live && (
              <Link to={`/screenings/${live.id}`} className="live-pill" aria-label={`Live now: ${live.movie?.title || live.title || 'a screening'}. Join`}>
                <span className="live-dot" aria-hidden /><span className="live-pill__label">Live</span>
                <span className="live-pill__title">{live.movie?.title || live.title}</span>
              </Link>
            )}
            <div className="near hide-mobile" role="group" aria-label="Near you">
              {weather && (
                <Link to="/weather" className="near__part near__wx" data-mood={weather.mood} aria-label={`${weather.label}, ${weather.temp} degrees. See films for this weather`} title="Films for your weather">
                  <WeatherIcon size={15} aria-hidden /><span className="num">{weather.temp}°</span>
                </Link>
              )}
              <NavLink to="/cinemas" className="near__part near__cin" aria-label="Find cinemas near you" title="Find cinemas near you">
                <span className="near__pin"><MapPin size={15} aria-hidden /></span><span className="near__label">Cinemas</span>
              </NavLink>
            </div>
            {user ? (
              <>
                <IconButton label="Your watchlist" icon={Bookmark} to="/watchlist" className="hide-mobile header-icon" />
                <UserMenu />
              </>
            ) : (
              <>
                <Button variant="ghost" to="/login" state={{ from: location.pathname }} className="hide-mobile">Log in</Button>
                <Button variant="primary" to="/register" className="btn--cta" iconRight={ArrowRight}>Join free</Button>
              </>
            )}
          </div>
        </div>
        <span className="site-header__progress" ref={progress} aria-hidden />
      </header>

      <Drawer open={open} onClose={() => setOpen(false)} label="Main">
        <div className="drawer__head">
          <Link to="/" className="brand"><Logo /><span className="brand__text">Reelhouse</span></Link>
          <IconButton label="Close menu" icon={X} onClick={() => setOpen(false)} tip={false} />
        </div>
        {links.map((l, i) => (
          <NavLink key={l.to} to={l.to} end={l.end} className="nav-link drawer__item" style={{ '--i': i }}><span className="nav-link__icon"><l.icon size={17} aria-hidden /></span>{l.label}</NavLink>
        ))}
        <div className="drawer__near" style={{ '--i': links.length }}>
          <span className="drawer__near-title">Near you</span>
          <div className="drawer__near-grid">
            <Link to="/cinemas" className="near-card">
              <span className="near-card__icon"><MapPin size={18} aria-hidden /></span>
              <span><strong>Cinemas</strong><small>Nearby</small></span>
            </Link>
            <Link to="/weather" className="near-card" data-mood={weather?.mood}>
              <span className="near-card__icon"><WeatherIcon size={18} aria-hidden /></span>
              <span><strong>{weather ? `${weather.temp}°` : 'Weather'}</strong><small>Today’s picks</small></span>
            </Link>
          </div>
        </div>
        <div className="drawer__group">
          {user ? (
            <>
              <NavLink to="/watchlist" className="nav-link"><span className="nav-link__icon"><Bookmark size={17} aria-hidden /></span>Watchlist</NavLink>
              <NavLink to={`/u/${user.username}`} className="nav-link"><span className="nav-link__icon"><User size={17} aria-hidden /></span>Your profile</NavLink>
              <NavLink to="/settings" className="nav-link"><span className="nav-link__icon"><Settings size={17} aria-hidden /></span>Settings</NavLink>
              {user.is_admin && <NavLink to="/admin" className="nav-link"><span className="nav-link__icon"><ShieldCheck size={17} aria-hidden /></span>Admin panel</NavLink>}
            </>
          ) : (
            <>
              <Button variant="primary" to="/register" block>Create a free account</Button>
              <Button variant="outline" to="/login" block>Log in</Button>
            </>
          )}
        </div>
      </Drawer>

      <NotificationListener />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__grid">
            <div className="site-footer__about">
              <Link to="/" className="brand"><Logo /><span className="brand__text">Reelhouse</span></Link>
              <p>Live screenings with a chat, a catalog you can watch any time, and recommendations that fit your mood.</p>
              <div className="site-footer__social">
                <IconButton label="Reelhouse on GitHub" icon={Github} href="https://github.com/charbelbd/reelhouse" target="_blank" rel="noreferrer" />
              </div>
            </div>
            <nav aria-label="Watch">
              <h2>Watch</h2>
              <ul>
                <li><Link to="/schedule">Showtimes</Link></li>
                <li><Link to="/browse">Browse films</Link></li>
                <li><Link to="/discover">Discover</Link></li>
                <li><Link to="/cinemas">Cinemas near you</Link></li>
              </ul>
            </nav>
            <nav aria-label="Community">
              <h2>Community</h2>
              <ul>
                <li><Link to="/lists">Lists</Link></li>
                <li><Link to="/feed">Friends</Link></li>
                <li><Link to="/nights">Movie nights</Link></li>
              </ul>
            </nav>
            <nav aria-label="Account">
              <h2>Account</h2>
              <ul>
                {user ? (
                  <>
                    <li><Link to={`/u/${user.username}`}>Your profile</Link></li>
                    <li><Link to="/watchlist">Watchlist</Link></li>
                    <li><Link to="/settings">Settings</Link></li>
                  </>
                ) : (
                  <>
                    <li><Link to="/login">Log in</Link></li>
                    <li><Link to="/register">Create an account</Link></li>
                    <li><Link to="/forgot-password">Forgot password</Link></li>
                  </>
                )}
              </ul>
            </nav>
          </div>
          <div className="site-footer__base">
            <span>© {new Date().getFullYear()} Reelhouse. A Web 2 course project.</span>
            <span>Film data from TMDB · Weather by Open-Meteo · Maps © OpenStreetMap contributors</span>
          </div>
        </div>
      </footer>
    </>
  )
}
