import { useId } from 'react'

const BACKGROUNDS = [
  ['#0B1B4D', '#2563EB'], ['#0A0A0F', '#1D4ED8'], ['#0B1324', '#0EA5E9'], ['#1E1B4B', '#4F46E5'],
  ['#0C1E3A', '#38BDF8'], ['#0F172A', '#3B82F6'], ['#172554', '#60A5FA'], ['#111033', '#6366F1'],
]
const BODIES = ['#93C5FD', '#BFDBFE', '#7DD3FC', '#A5B4FC', '#C7D2FE', '#BAE6FD', '#DBEAFE']
const INK = '#0B1220'
const BLUSH = '#F9A8D4'
const GLOW = '#38BDF8'

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function seeded(seed) {
  let t = seed
  return () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)]

function Eyes({ kind, y, gap = 7, cx = 32, size = 1 }) {
  const L = cx - gap, R = cx + gap
  const dot = (x, r) => <g key={x}><circle cx={x} cy={y} r={r * size} fill={INK} /><circle cx={x + .9 * size} cy={y - 1 * size} r={.9 * size} fill="#fff" /></g>
  const arc = (x) => <path key={x} d={`M${x - 2.6 * size} ${y + .8} q ${2.6 * size} ${-3.4 * size} ${5.2 * size} 0`} fill="none" stroke={INK} strokeWidth={1.8 * size} strokeLinecap="round" />
  switch (kind) {
    case 'happy': return <>{arc(L)}{arc(R)}</>
    case 'wink': return <>{dot(L, 2.6)}{arc(R)}</>
    case 'big': return <>{dot(L, 3.4)}{dot(R, 3.4)}</>
    case 'sleepy': return <>{[L, R].map((x) => <line key={x} x1={x - 2.4 * size} y1={y} x2={x + 2.4 * size} y2={y} stroke={INK} strokeWidth={1.8 * size} strokeLinecap="round" />)}</>
    case 'stars': return <>{[L, R].map((x) => <path key={x} d={`M${x} ${y - 3} l1 2.1 2.2 .3 -1.6 1.5 .4 2.2 -2-1.1 -2 1.1 .4-2.2 -1.6-1.5 2.2-.3z`} fill={INK} />)}</>
    default: return <>{dot(L, 2.5)}{dot(R, 2.5)}</>
  }
}
function Mouth({ kind, y, cx = 32 }) {
  switch (kind) {
    case 'open': return <ellipse cx={cx} cy={y + .6} rx="2.4" ry="2" fill={INK} />
    case 'cat': return <path d={`M${cx - 4} ${y} q 2 2.6 4 0 q 2 2.6 4 0`} fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    case 'grin': return <path d={`M${cx - 4.5} ${y - .5} q 4.5 5 9 0 z`} fill={INK} />
    case 'tongue': return <><path d={`M${cx - 4} ${y - .5} q 4 4.5 8 0`} fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" /><ellipse cx={cx + 1} cy={y + 2} rx="1.6" ry="1.4" fill="#FB7185" /></>
    default: return <path d={`M${cx - 3.6} ${y - .4} q 3.6 3.6 7.2 0`} fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
  }
}
const Cheeks = ({ y, gap = 11, cx = 32 }) => <><ellipse cx={cx - gap} cy={y} rx="2.6" ry="1.6" fill={BLUSH} opacity=".75" /><ellipse cx={cx + gap} cy={y} rx="2.6" ry="1.6" fill={BLUSH} opacity=".75" /></>

const CHARACTERS = {
  robot(r, body, face) {
    const antenna = pick(r, ['ball', 'double', 'bolt'])
    const screen = r() < .5
    return <>
      {antenna === 'ball' && <><line x1="32" y1="17" x2="32" y2="10" stroke={body} strokeWidth="2" /><circle cx="32" cy="9" r="3" fill={GLOW} /></>}
      {antenna === 'double' && <><line x1="25" y1="17" x2="22" y2="10" stroke={body} strokeWidth="2" /><line x1="39" y1="17" x2="42" y2="10" stroke={body} strokeWidth="2" /><circle cx="22" cy="9.5" r="2.4" fill={GLOW} /><circle cx="42" cy="9.5" r="2.4" fill={GLOW} /></>}
      {antenna === 'bolt' && <path d="M33 6 l-4 7 h4 l-2 5 6-8 h-4 z" fill={GLOW} />}
      <rect x="13" y="18" width="38" height="34" rx="10" fill={body} />
      <rect x="9" y="29" width="5" height="11" rx="2.5" fill={body} opacity=".8" /><rect x="50" y="29" width="5" height="11" rx="2.5" fill={body} opacity=".8" />
      {screen && <rect x="17" y="24" width="30" height="16" rx="7" fill="#0B1220" opacity=".12" />}
      <Eyes kind={face.eyes} y={32} gap={8} />
      <Mouth kind={face.mouth === 'cat' ? 'smile' : face.mouth} y={43} />
      {face.blush && <Cheeks y={40} gap={13} />}
    </>
  },
  cat(r, body, face) {
    const inner = pick(r, [BLUSH, '#E0F2FE'])
    return <>
      <path d="M14 30 L15 9 L28 20 Z" fill={body} /><path d="M50 30 L49 9 L36 20 Z" fill={body} />
      <path d="M17 24 L17.6 14 L24.5 20 Z" fill={inner} opacity=".8" /><path d="M47 24 L46.4 14 L39.5 20 Z" fill={inner} opacity=".8" />
      <ellipse cx="32" cy="36" rx="20" ry="17" fill={body} />
      <Eyes kind={face.eyes} y={33} gap={8} />
      <path d="M30.6 39 h2.8 l-1.4 1.6 z" fill={BLUSH} />
      <Mouth kind="cat" y={41.5} />
      {[-1, 1].map((d) => <g key={d} stroke={INK} strokeWidth=".9" strokeLinecap="round" opacity=".55"><line x1={32 + d * 13} y1="39" x2={32 + d * 21} y2="37.5" /><line x1={32 + d * 13} y1="41.5" x2={32 + d * 21} y2="42.5" /></g>)}
      {face.blush && <Cheeks y={40} gap={12} />}
    </>
  },
  bear(r, body, face) {
    return <>
      <circle cx="17" cy="19" r="7" fill={body} /><circle cx="47" cy="19" r="7" fill={body} />
      <circle cx="17" cy="19" r="3.4" fill={BLUSH} opacity=".7" /><circle cx="47" cy="19" r="3.4" fill={BLUSH} opacity=".7" />
      <circle cx="32" cy="35" r="19" fill={body} />
      <ellipse cx="32" cy="41" rx="8" ry="6" fill="#fff" opacity=".55" />
      <Eyes kind={face.eyes} y={31} gap={8} />
      <ellipse cx="32" cy="38.6" rx="2.6" ry="1.9" fill={INK} />
      <Mouth kind={face.mouth === 'grin' ? 'smile' : face.mouth} y={43} />
      {face.blush && <Cheeks y={38} gap={13} />}
    </>
  },
  alien(r, body, face) {
    const three = r() < .35
    return <>
      <line x1="24" y1="16" x2="19" y2="8" stroke={body} strokeWidth="2" /><line x1="40" y1="16" x2="45" y2="8" stroke={body} strokeWidth="2" />
      <circle cx="19" cy="7.5" r="2.6" fill={GLOW} /><circle cx="45" cy="7.5" r="2.6" fill={GLOW} />
      <path d="M32 14 C 50 14 54 30 52 42 C 50 52 42 55 32 55 C 22 55 14 52 12 42 C 10 30 14 14 32 14 Z" fill={body} />
      {three
        ? <><Eyes kind="dot" y={31} gap={10} size={.9} /><Eyes kind="big" y={29} gap={0.01} /></>
        : <Eyes kind={face.eyes === 'sleepy' ? 'big' : face.eyes} y={31} gap={8} size={1.1} />}
      <Mouth kind={face.mouth} y={43} />
      {face.blush && <Cheeks y={40} gap={13} />}
    </>
  },
  ghost(r, body, face) {
    return <>
      <path d="M14 34 C 14 20 22 12 32 12 C 42 12 50 20 50 34 V 54 l-6 -4 -6 4 -6 -4 -6 4 -6 -4 -6 4 Z" fill={body} />
      <Eyes kind={face.eyes} y={30} gap={7} />
      <Mouth kind={face.mouth === 'cat' ? 'open' : face.mouth} y={40} />
      {face.blush && <Cheeks y={36} gap={12} />}
      {r() < .5 && <path d="M46 14 l1.2 2.6 2.8.4 -2 2 .5 2.8 -2.5-1.3 -2.5 1.3 .5-2.8 -2-2 2.8-.4z" fill={GLOW} opacity=".9" />}
    </>
  },
}
const TYPES = Object.keys(CHARACTERS)

const GOLD = '#FBBF24'
function AdminArt() {
  const id = useId().replace(/:/g, '')
  return (
    <svg className="avatar__art" viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <radialGradient id={`ab${id}`} cx=".5" cy=".35" r=".75"><stop offset="0" stopColor="#2563EB" /><stop offset=".65" stopColor="#1E3A8A" /><stop offset="1" stopColor="#0A0A0F" /></radialGradient>
        <linearGradient id={`ag${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FDE68A" /><stop offset="1" stopColor="#F59E0B" /></linearGradient>
        <linearGradient id={`al${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E293B" /><stop offset="1" stopColor="#0B1220" /></linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#ab${id})`} />
      <g opacity=".22" fill="#93C5FD">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d="M32 34 L28 -6 L36 -6 Z" transform={`rotate(${i * 60 - 150} 32 34)`} />)}</g>
      <circle cx="32" cy="38" r="17" fill="#DBEAFE" />
      <path d="M18 23 L21 10 L27 17 L32 7 L37 17 L43 10 L46 23 Z" fill={`url(#ag${id})`} stroke="#B45309" strokeWidth=".8" strokeLinejoin="round" />
      <rect x="18" y="21.5" width="28" height="4" rx="1.5" fill={`url(#ag${id})`} stroke="#B45309" strokeWidth=".8" />
      <circle cx="32" cy="15" r="2" fill="#38BDF8" /><circle cx="24" cy="18.5" r="1.4" fill="#60A5FA" /><circle cx="40" cy="18.5" r="1.4" fill="#60A5FA" />
      <path d="M17.5 34 h29" stroke="#0B1220" strokeWidth="2" strokeLinecap="round" />
      <rect x="18.5" y="33" width="11" height="7.5" rx="3.2" fill={`url(#al${id})`} />
      <rect x="34.5" y="33" width="11" height="7.5" rx="3.2" fill={`url(#al${id})`} />
      <path d="M20.5 35 l3 0" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" /><path d="M36.5 35 l3 0" stroke="#93C5FD" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M27 46 q 5 4 10 0" fill="none" stroke="#0B1220" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="20" cy="44" rx="2.4" ry="1.4" fill={BLUSH} opacity=".7" /><ellipse cx="44" cy="44" rx="2.4" ry="1.4" fill={BLUSH} opacity=".7" />
      <path d="M51 41 l1.1 2.5 2.6.3 -1.9 1.8 .5 2.6 -2.3-1.3 -2.3 1.3 .5-2.6 -1.9-1.8 2.6-.3z" fill={GOLD} />
    </svg>
  )
}

export const isAdminUser = (user) => !!(user?.is_admin || user?.role === 'admin')

export function avatarSeed(user) {
  return String(user?.username || user?.user_name || user?.email || user?.name || user?.id || '?').toLowerCase()
}

function Generated({ seed }) {
  const id = useId().replace(/:/g, '')
  const rnd = seeded(hash(seed))
  const [from, to] = pick(rnd, BACKGROUNDS)
  const angle = Math.floor(rnd() * 360)
  const type = pick(rnd, TYPES)
  const body = pick(rnd, BODIES)
  const face = { eyes: pick(rnd, ['dot', 'dot', 'happy', 'wink', 'big', 'sleepy', 'stars']), mouth: pick(rnd, ['smile', 'smile', 'open', 'grin', 'tongue', 'cat']), blush: rnd() < .7 }
  return (
    <svg className="avatar__art" viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`g${id}`} gradientTransform={`rotate(${angle} .5 .5)`}>
          <stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`s${id}`} cx=".3" cy=".2" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#g${id})`} />
      <g transform="translate(0 3)">{CHARACTERS[type](rnd, body, face)}</g>
      <rect width="64" height="64" fill={`url(#s${id})`} />
    </svg>
  )
}

export default function Avatar({ user, size = '' }) {
  const name = user?.name || user?.user_name || 'Member'
  const admin = isAdminUser(user)
  const cls = `avatar${size ? ` avatar--${size}` : ''}${admin ? ' avatar--admin' : ''}`
  return (
    <span className={cls} aria-hidden={!user?.avatar_url} title={admin ? `${name} · Administrator` : undefined}>
      {user?.avatar_url ? <img src={user.avatar_url} alt={name} referrerPolicy="no-referrer" /> : admin ? <AdminArt /> : <Generated seed={avatarSeed(user)} />}
    </span>
  )
}
