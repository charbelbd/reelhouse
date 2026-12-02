import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowUpRight, Bell, CalendarClock, ChevronRight, Film, History, LayoutDashboard, Menu as MenuIcon,
  MessageSquareText, PanelLeftClose, PanelLeftOpen, Plus, Users, X,
} from 'lucide-react'
import { Logo, UserMenu } from '../../components/Layout'
import { Button, Drawer, IconButton, Menu } from '../../components/Ui'
import Avatar from '../../components/Avatar'
import Veins from '../../components/Veins'
import { useAuth } from '../../lib/auth'
import { useApi } from '../../lib/hooks'

const NAV = [
  { group: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  { group: 'Catalog', items: [{ to: '/admin/movies', label: 'Movies', icon: Film }, { to: '/admin/screenings', label: 'Screenings', icon: CalendarClock }] },
  { group: 'Community', items: [{ to: '/admin/reviews', label: 'Reviews', icon: MessageSquareText, count: 'needs_review' }, { to: '/admin/users', label: 'Users', icon: Users }] },
  { group: 'Insights', items: [{ to: '/admin/activity', label: 'Activity log', icon: History }] },
]
const FLAT = NAV.flatMap((g) => g.items)
const NAMES = { new: 'New movie' }

function pageInfo(pathname) {
  const parts = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean)
  const section = parts.length ? FLAT.find((i) => i.to === `/admin/${parts[0]}`) : FLAT[0]
  const trail = [{ label: 'Admin', to: '/admin' }]
  if (parts.length && section) trail.push({ label: section.label, to: section.to })
  const title = parts[1] ? (NAMES[parts[1]] || `Edit ${section?.label.replace(/s$/, '').toLowerCase() || ''}`) : (section?.label || 'Dashboard')
  return { icon: section?.icon || LayoutDashboard, title, trail: parts[1] ? trail : trail.slice(0, -1) }
}

function SideNav({ onNavigate, collapsed, counts }) {
  const box = useRef(null)
  const location = useLocation()
  const [active, setActive] = useState(null)
  const [hover, setHover] = useState(null)
  const measure = (el) => (el ? { y: el.offsetTop, h: el.offsetHeight } : null)

  useLayoutEffect(() => {
    const sync = () => setActive(measure(box.current?.querySelector('.side-link.active')))
    sync()
    document.fonts?.ready.then(sync)
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [location.pathname, collapsed])

  const over = (e) => { const el = e.target.closest?.('.side-link'); if (el) setHover(measure(el)) }

  return (
    <nav className="side-nav" aria-label="Admin" ref={box} onMouseOver={over} onFocus={over} onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
      {active && <span className="side-nav__active" aria-hidden style={{ transform: `translateY(${active.y}px)`, height: active.h }} />}
      <span className={`side-nav__hover ${hover ? 'is-on' : ''}`} aria-hidden style={hover ? { transform: `translateY(${hover.y}px)`, height: hover.h } : undefined} />
      {NAV.map((g) => (
        <div key={g.group} className="side-nav__group">
          <div className="side-nav__label">{g.group}</div>
          {g.items.map((it) => {
            const n = it.count ? counts?.[it.count] : 0
            return (
              <NavLink key={it.to} to={it.to} end={it.end} className="side-link" onClick={onNavigate} data-tip={collapsed ? it.label : undefined} aria-label={collapsed ? `${it.label}${n ? `, ${n} to check` : ''}` : undefined}>
                <span className="side-link__icon"><it.icon size={17} aria-hidden />{collapsed && n > 0 && <i className="side-link__dot" aria-hidden />}</span>
                <span className="side-link__label">{it.label}</span>
                {n > 0 && <span className="count" aria-label={`${n} to check`}>{n}</span>}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

function SidebarFoot({ collapsed }) {
  const { user } = useAuth()
  return (
    <div className="admin-sidebar__foot">
      <Link to="/" className="side-link side-link--plain" data-tip={collapsed ? 'Back to the site' : undefined} aria-label={collapsed ? 'Back to the site' : undefined}>
        <span className="side-link__icon"><ArrowUpRight size={17} aria-hidden /></span><span className="side-link__label">Back to the site</span>
      </Link>
      {user && (
        <div className="admin-me">
          <Avatar user={user} />
          <div className="admin-me__text"><strong>{user.name}</strong><span><i className="admin-me__dot" aria-hidden />Administrator</span></div>
        </div>
      )}
    </div>
  )
}

const KEY = 'reelhouse_admin_sidebar'

function Notifications({ totals: t }) {
  const items = []
  if (t?.needs_review > 0) items.push({ label: `${t.needs_review} negative review${t.needs_review === 1 ? '' : 's'} to check`, icon: MessageSquareText, to: '/admin/reviews?filter=visible' })
  if (t?.banned_users > 0) items.push({ label: `${t.banned_users} suspended account${t.banned_users === 1 ? '' : 's'}`, icon: Users, to: '/admin/users?filter=banned' })
  return (
    <Menu
      label="Notifications"
      trigger={
        <button type="button" className={`topbar-btn ${items.length ? 'has-news' : ''}`} aria-label={items.length ? `Notifications, ${items.length} need attention` : 'Notifications'}>
          <Bell size={17} aria-hidden />{items.length > 0 && <span className="topbar-badge" aria-hidden>{items.length}</span>}
        </button>
      }
      items={items.length ? [{ heading: 'Needs attention' }, ...items] : [{ heading: 'Needs attention' }, { label: 'You’re all caught up', icon: Bell, disabled: true }]}
    />
  )
}

export default function AdminLayout() {
  const location = useLocation()
  const { data: stats } = useApi('/admin/stats')
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(KEY) === 'collapsed' } catch { return false } })
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { setOpen(false) }, [location.pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    try { localStorage.setItem(KEY, next ? 'collapsed' : 'open') } catch {  }
  }
  const page = pageInfo(location.pathname)
  const counts = stats?.totals

  return (
    <div className={`admin ${collapsed ? 'is-collapsed' : ''}`}>
      <Veins subtle />
      <a href="#admin-main" className="skip-link">Skip to content</a>
      <aside className="admin-sidebar">
        <div className="admin-sidebar__head">
          <Link to="/admin" className="brand brand--nav" aria-label="Admin dashboard"><Logo /><span className="brand__text">Reelhouse</span></Link>
          <span className="brand__tag">Admin</span>
        </div>
        <SideNav collapsed={collapsed} counts={counts} />
        <SidebarFoot collapsed={collapsed} />
      </aside>

      <Drawer open={open} onClose={() => setOpen(false)} label="Admin" className="drawer--admin">
        <div className="drawer__head">
          <Link to="/admin" className="brand brand--nav"><Logo /><span className="brand__text">Reelhouse</span><span className="brand__tag">Admin</span></Link>
          <Button variant="ghost" icon={X} aria-label="Close menu" onClick={() => setOpen(false)} />
        </div>
        <SideNav onNavigate={() => setOpen(false)} counts={counts} />
        <SidebarFoot />
      </Drawer>

      <div className="admin-main">
        <header className={`admin-topbar ${scrolled ? 'is-scrolled' : ''}`}>
          <IconButton className="menu-toggle topbar-btn" label="Open menu" icon={MenuIcon} onClick={() => setOpen(true)} tip={false} />
          <button type="button" className="topbar-btn collapse-toggle" onClick={toggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed}>
            {collapsed ? <PanelLeftOpen size={17} aria-hidden /> : <PanelLeftClose size={17} aria-hidden />}
          </button>

          <div className="admin-title" key={location.pathname}>
            <span className="admin-title__icon"><page.icon size={18} aria-hidden /></span>
            <div className="admin-title__text">
              {page.trail.length > 0 && (
                <nav aria-label="Breadcrumb">
                  <ol className="admin-trail">
                    {page.trail.map((c) => <li key={c.to}><Link to={c.to}>{c.label}</Link><ChevronRight size={12} aria-hidden /></li>)}
                  </ol>
                </nav>
              )}
              <span className="admin-title__name" aria-current="page">{page.title}</span>
            </div>
          </div>

          <div className="admin-topbar__actions">
            {!/^\/admin(\/movies.*)?\/?$/.test(location.pathname) && <Button variant="primary" size="sm" icon={Plus} to="/admin/movies/new" className="btn--cta hide-mobile">Add movie</Button>}
            <Notifications totals={counts} />
            <Link to="/" className="topbar-link hide-mobile">View site<ArrowUpRight size={15} aria-hidden /></Link>
            <span className="topbar-divider hide-mobile" aria-hidden />
            <UserMenu admin />
          </div>
        </header>
        <main id="admin-main" className="admin-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
