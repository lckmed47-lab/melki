import { useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../state.jsx'
import Icon from './Icon.jsx'
import { Cover } from './Media.jsx'
import { money, title, place, statusCls, fmt, cur } from '../lib/format.js'

export function Price({ p }) {
  const { lang, t } = useApp()
  return <>{money(p.price, lang)}{p.deal === 'rent' && <small> {t('perMonth')}</small>}</>
}

export function StatusChip({ s }) {
  const { t } = useApp()
  return <span className={`chip ${statusCls(s)}`}>{t(s)}</span>
}

export function ListingCard({ p }) {
  const { t, lang, favs, toggleFav, compare, toggleCompare, user } = useApp()
  const nav = useNavigate()
  const fav = favs.has(p.id), cm = compare.includes(p.id)
  const stop = (fn) => (e) => { e.stopPropagation(); fn() }
  return (
    <div className="card" role="link" tabIndex={0} onClick={() => nav('/listing/' + p.id)} onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && nav('/listing/' + p.id)}>
      <div className="media"><Cover p={p} />
        <div className="tl">
          <span className="chip deal">{p.deal === 'sale' ? t('forSale') : t('forRent')}</span>
          {p.verified && <span className="chip ver"><Icon n="shield" s="sm" />{t('verified')}</span>}
          {p.status !== 'available' && <StatusChip s={p.status} />}
        </div>
        <div className="tr">
          <button className={`round cmp ${cm ? 'on' : ''}`} aria-pressed={cm} aria-label={t('compare')} onClick={stop(() => toggleCompare(p.id))}><Icon n="cmp" s="sm" /></button>
          <button className={`round ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={t('favAdd')} onClick={stop(() => (user ? toggleFav(p.id) : nav('/auth')))}><Icon n="heart" s="sm" /></button>
        </div>
      </div>
      <div className="body">
        <div className="price num"><Price p={p} />{p.deal === 'sale' && <span className="pm2">· {fmt(p.price / p.area)} {cur(lang)}{t('perm2')}</span>}</div>
        <div className="ttl">{title(p, t, lang)}</div>
        <div className="meta"><span><Icon n="pin" s="sm" />{place(p, lang)}</span></div>
        <div className="meta num">
          {p.rooms > 0 && <><span><Icon n="bed" s="sm" />{p.rooms}</span><span><Icon n="bath" s="sm" />{p.baths}</span></>}
          <span><Icon n="area" s="sm" />{p.area} m²</span>
          {p.facilities && <span className="chip info">{t('facilities')}</span>}
          {p.is_demo && <span className="chip muted">{t('demoListing')}</span>}
        </div>
      </div>
    </div>
  )
}

export function Mini({ p, extra, onClick }) {
  const { t, lang } = useApp()
  const nav = useNavigate()
  return (
    <button className="mini" onClick={onClick || (() => nav('/listing/' + p.id))}>
      <div className="th"><Cover p={p} /></div>
      <div className="tx"><b>{title(p, t, lang)}</b><span className="price num" style={{ fontSize: 15 }}><Price p={p} /></span><span className="meta" style={{ fontSize: 12 }}>{place(p, lang)}</span></div>
      {extra}
    </button>
  )
}

export function Bar({ title: ttl, right, noBack }) {
  const nav = useNavigate()
  const { t } = useApp()
  return (
    <div className="bar">
      {!noBack && <button className="iconbtn" aria-label={t('back')} onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}><Icon n="back" s="flip" /></button>}
      <h1>{ttl}</h1>{right}
    </div>
  )
}

export function BottomNav() {
  const { t, role, isAdmin } = useApp()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const items = role === 'owner'
    ? [['/owner', 'grid', 'dash'], ['/owner/new', 'plus', 'publish'], ['/visits', 'cal', 'visits'], ['/inbox', 'chat', 'msgs'], ['/profile', 'user', 'profile']]
    : [['/', 'home', 'home'], ['/map', 'map', 'map'], ['/favorites', 'heart', 'favs'], ['/inbox', 'chat', 'msgs'], ['/profile', 'user', 'profile']]
  if (isAdmin) items.splice(items.length - 1, 0, ['/admin', 'shield', 'admin'])
  return (
    <nav className="nav">
      {items.map(([to, ic, l]) => (
        <button key={to} aria-current={pathname === to ? 'page' : undefined} onClick={() => nav(to)}><Icon n={ic} s="lg" />{t(l)}</button>
      ))}
    </nav>
  )
}

export function Sheet({ onClose, children, label }) {
  const ref = useRef()
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') close.current() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [])
  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}><span className="grab" />{children}</div>
    </div>
  )
}

export function CompareBar() {
  const { compare, t, clearCompare } = useApp()
  const nav = useNavigate()
  if (!compare.length) return null
  return (
    <div className="cmpbar">
      <Icon n="cmp" /><span style={{ flex: 1 }}>{t('cmpSel', { n: compare.length })}</span>
      <button className="btn gold" disabled={compare.length < 2} onClick={() => nav('/compare')}>{t('compare')}</button>
      <button className="btn" style={{ color: 'var(--beige)', padding: 8 }} aria-label={t('clear')} onClick={clearCompare}><Icon n="x" s="sm" /></button>
    </div>
  )
}

export function Empty({ icon = 'search', children }) {
  return <div className="empty"><Icon n={icon} s="lg" />{children}</div>
}

export function SkeletonCards({ n = 3 }) {
  const { t } = useApp()
  return (
    <div className="list" aria-busy="true" aria-label={t('loading')}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skel-card" aria-hidden="true">
          <div className="skel skel-media" />
          <div className="skel-body"><div className="skel" style={{ height: 22, width: '45%' }} /><div className="skel" style={{ height: 16, width: '70%' }} /><div className="skel" style={{ height: 14, width: '55%' }} /></div>
        </div>))}
    </div>
  )
}

export function Loading() {
  const { t } = useApp()
  return <div className="empty"><span className="spinner" />{t('loading')}</div>
}

export function Toggle({ on, onChange, children }) {
  return <button type="button" className="tog" aria-pressed={!!on} onClick={() => onChange(!on)}>{children}<span className="sw" /></button>
}

export function Opt({ on, onClick, children }) {
  return <button type="button" className="opt" aria-pressed={!!on} onClick={onClick}>{children}</button>
}
