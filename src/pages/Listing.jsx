import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { wName, nearbyAmenities } from '../lib/geo.js'
import { money, fmt, cur, centimes, title, place, dfmt, legal, DOC_KEYS, priceVerdict, verdictCls, initials, dist, isoDay, periodKey } from '../lib/format.js'
import { LISTING_COLS, estimateFor } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Gallery } from '../components/Media.jsx'
import { Price, StatusChip, Sheet, Loading, Empty } from '../components/UI.jsx'

const AMC = { school: '#2b5bb8', uni: '#6b3fa0', hospital: '#b3261e', transport: '#1f7a4d', market: '#a8834a' }

export function DocsBox({ docs }) {
  const { t } = useApp()
  const [open, setOpen] = useState(null)
  const lg = legal(docs)
  return (
    <div className="box"><h3><Icon n="doc" />{t('docsTitle')}</h3>
      <div className={`verdict ${lg}`}><Icon n={lg === 'ok' ? 'shield' : 'x'} /><span><b>{t('v_' + lg)}</b>{t('v_' + lg + '_x')}</span></div>
      <div className="note">{t('docsTap')}</div>
      <div>{DOC_KEYS.map((k) => {
        const has = !!docs[k], cls = has ? (k === 'seing' ? 'r' : 'y') : 'n'
        return (
          <button key={k} className="doc" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
            <span className={`st ${cls}`}><Icon n={has ? (k === 'seing' ? 'clock' : 'check') : 'x'} s="sm" /></span>
            <span><b>{t('d_' + k)}</b><small>{t('d_' + k + '_s')}</small></span>
            <small style={{ fontWeight: 700, color: has ? (k === 'seing' ? 'var(--warn)' : 'var(--ok)') : 'var(--muted)' }}>{has ? t('present') : t('missing')}</small>
            {open === k && <span className="ex">{t('d_' + k + '_x')}</span>}
          </button>)
      })}</div>
    </div>
  )
}

export function EstimateBox({ p, e }) {
  const { t, lang } = useApp()
  if (!e) return null
  const pv = priceVerdict(p, e)
  const lo = Math.min(e.lo, p.price) * 0.85, hi = Math.max(e.hi, p.price) * 1.1
  const pos = (v) => ((v - lo) / (hi - lo) * 100).toFixed(1)
  const side = lang === 'ar' ? 'right' : 'left'
  return (
    <div className="box"><h3><Icon n="spark" />{t('smart')}</h3>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}><span className="lbl">{t('range')}</span><span className={`chip ${verdictCls(pv)}`}>{t(pv)}</span></div>
      <b className="num" style={{ fontSize: 18, color: 'var(--navy)' }}>{money(e.lo, lang)} – {money(e.hi, lang)}</b>
      <div className="range">
        <span className="band" style={{ [side]: pos(e.lo) + '%', width: (pos(e.hi) - pos(e.lo)).toFixed(1) + '%' }} />
        <span className="pin" style={{ [side]: `calc(${pos(p.price)}% - 2px)` }} />
        <span className="mk num" style={{ [side]: pos(p.price) + '%' }}>{t('listed')}</span>
      </div>
      <div className="rl num"><span>≈ {fmt(e.m2)} {cur(lang)}{t('perm2')}</span><span>{periodKey(p) ? t(periodKey(p)) : ''}</span></div>
      <div className="note">{t('smartNote', { n: e.n, w: wName(p.wilaya, lang) })}</div>
    </div>
  )
}

function CostBox({ p }) {
  const { t, lang } = useApp()
  // keep what the user types ("2," or "") and parse only for the maths
  const per = p.deal === 'rent' ? p.rent_period || 'month' : null
  const [raw, setRaw] = useState(() => ({ reg: '5', pub: '1', notary: '1', agency: '0',
    ...(per === 'day' ? { adv: '7', dep: '0', lease: 0 } : per === 'year' ? { adv: '1', dep: '0', lease: 15000 } : { adv: '12', dep: '1', lease: 15000 }) }))
  const c = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parseFloat(String(v).replace(',', '.')) || 0]))
  const inp = (k, label) => <input inputMode="decimal" value={raw[k]} aria-label={label} onChange={(e) => setRaw({ ...raw, [k]: e.target.value.replace(/[^0-9.,]/g, '') })} />
  let rows
  if (p.deal === 'sale') {
    const items = ['reg', 'pub', 'notary', 'agency'].map((k) => [k, (p.price * c[k]) / 100])
    const total = items.reduce((a, [, v]) => a + v, 0)
    rows = <>{items.flatMap(([k, v]) => [<span key={k + 'l'}>{t(k)} {inp(k, t(k))} %</span>, <span key={k + 'v'} className="v num">{money(v, lang)}</span>])}
      <span className="tot">{t('total')}</span><span className="v tot num">{money(total, lang)}</span>
      <span style={{ color: 'var(--muted)' }}>{t('withPrice')}</span><span className="v num">{money(total + p.price, lang)}</span></>
  } else {
    const adv = p.price * c.adv, dep = p.price * c.dep
    const [la, ld] = per === 'day' ? ['stayDays', 'depositD'] : per === 'year' ? ['advanceY', 'depositY'] : ['advance', 'deposit']
    rows = <><span>{t(la)} {inp('adv', t(la))}</span><span className="v num">{money(adv, lang)}</span>
      <span>{t(ld)} {inp('dep', t(ld))}</span><span className="v num">{money(dep, lang)}</span>
      {per !== 'day' && <><span>{t('lease')}</span><span className="v num">{money(c.lease, lang)}</span></>}
      <span className="tot">{t(per === 'day' ? 'stayTotal' : 'firstPay')}</span><span className="v tot num">{money(adv + dep + c.lease, lang)}</span></>
  }
  return <div className="box"><h3><Icon n="doc" />{t('costs')}</h3><div className="kv">{rows}</div><div className="note">{t('costNote')}</div></div>
}

function Nearby({ p }) {
  const { t } = useApp()
  const [a, setA] = useState(undefined)
  useEffect(() => {
    if (p.lat == null) return
    let live = true
    nearbyAmenities(p.lat, p.lng).then((x) => live && setA(x)).catch(() => live && setA(null))
    return () => { live = false }
  }, [p.lat, p.lng])
  if (p.lat == null) return null
  return (
    <div className="box"><h3><Icon n="map" />{t('nearby')}</h3>
      {a === undefined ? <div className="note">{t('loadingNearby')}</div> : a === null ? <div className="note">{t('nearbyErr')}</div> :
        <div className="near">{['school', 'uni', 'hospital', 'transport', 'market'].map((k) => (
          <div key={k}><span style={{ color: AMC[k] }}><Icon n={k} /></span><span><b className="num">{a[k] ? dist(a[k].d) : t('nearbyNone')}</b>{t(k)}</span></div>))}
          <div><a className="btn ghost" style={{ padding: '6px 8px', fontSize: 12.5, width: '100%', textDecoration: 'none' }} href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`} target="_blank" rel="noreferrer"><Icon n="pin" s="sm" />{t('openMap')}</a></div>
        </div>}
      <div className="note">{t('osm')}</div>
    </div>
  )
}

function VisitSheet({ p, onClose }) {
  const { t, user, toast, fail } = useApp()
  const nav = useNavigate()
  const [day, setDay] = useState(1)
  const [slot, setSlot] = useState('afternoon')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d })
  const send = async () => {
    setBusy(true)
    const d = days[day - 1]
    const { error } = await supabase.from('visits').insert({ listing_id: p.id, seeker_id: user.id, day: isoDay(d), slot, note })
    if (error) { fail(error); setBusy(false); return }
    // also drop a line in the conversation so both sides see it
    const conv = await getConversation(p.id, user.id)
    if (conv) await supabase.from('messages').insert({ conversation_id: conv, sender_id: user.id, kind: 'visit', body: note, data: { day: isoDay(d), slot } })
    toast(t('visitSent')); onClose(); if (conv) nav('/chat/' + conv)
  }
  return (
    <Sheet onClose={onClose}>
      <h3>{t('reqVisit')}</h3>
      <span className="lbl">{t('chooseDay')}</span>
      <div className="days">{days.map((d, i) => (
        <button key={i} className="day" aria-pressed={day === i + 1} onClick={() => setDay(i + 1)}><span>{t('days')[d.getDay()]}</span><b className="num">{d.getDate()}</b><span>{t('months')[d.getMonth()]}</span></button>))}</div>
      <span className="lbl">{t('chooseSlot')}</span>
      <div style={{ display: 'grid', gap: 8 }}>{['morning', 'afternoon', 'evening'].map((k) => <button key={k} className="slot" aria-pressed={slot === k} onClick={() => setSlot(k)}><Icon n="clock" />{t(k)}</button>)}</div>
      <div className="fld"><label htmlFor="vnote">{t('note')}</label><textarea id="vnote" className="inp" rows="2" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <button className="btn pri wide" disabled={busy} onClick={send}><Icon n="send" s="sm flip" />{t('sendReq')}</button>
    </Sheet>
  )
}

function ReportSheet({ p, onClose }) {
  const { t, user, toast, fail } = useApp()
  const [reason, setReason] = useState('fake')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    setBusy(true)
    const { error } = await supabase.from('reports').insert({ listing_id: p.id, reporter_id: user.id, reason, note: note.trim() })
    setBusy(false)
    if (error) return error.code === '23505' ? (toast(t('reportDup')), onClose()) : fail(error)
    toast(t('reportSent')); onClose()
  }
  return (
    <Sheet onClose={onClose} label={t('reportTitle')}>
      <h3>{t('reportTitle')}</h3>
      <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label={t('reportTitle')}>
        {['fake', 'wrong_price', 'sold', 'abuse', 'other'].map((r) => <button key={r} type="button" role="radio" aria-checked={reason === r} className="slot" aria-pressed={reason === r} onClick={() => setReason(r)}><Icon n="flag" />{t('r_' + r)}</button>)}
      </div>
      <div className="fld"><label htmlFor="rnote">{t('note')}</label><textarea id="rnote" className="inp" rows="2" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <button className="btn danger wide" disabled={busy} onClick={send}><Icon n="flag" s="sm" />{t('reportSend')}</button>
    </Sheet>
  )
}

// Phone + WhatsApp for signed-in users, unless the owner hid the number
function OwnerPhone({ listingId }) {
  const { t, user } = useApp()
  const nav = useNavigate()
  const [c, setC] = useState(undefined)
  useEffect(() => {
    if (!user) return
    let live = true
    supabase.rpc('owner_contact', { p_listing: listingId }).then(({ data }) => live && setC(data || null))
    return () => { live = false }
  }, [user, listingId])
  if (!user) return <button type="button" className="linkbtn" style={{ justifySelf: 'start' }} onClick={() => nav('/auth?next=/listing/' + listingId)}>{t('signInForPhone')}</button>
  if (c === undefined) return null
  if (!c) return <p className="note" style={{ margin: 0 }}>{t('phoneHidden')}</p>
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <b dir="ltr" className="num" style={{ userSelect: 'all', color: 'var(--navy)', fontSize: 17, justifySelf: 'start' }}>{c.phone}</b>
      <div className="two">
        <a className="btn sec" href={'tel:' + c.phone.replace(/\s/g, '')}><Icon n="phone" s="sm" />{t('call')}</a>
        <a className="btn okb" href={'https://wa.me/' + c.whatsapp} target="_blank" rel="noreferrer"><Icon n="chat" s="sm" />{t('whatsapp')}</a>
      </div>
    </div>
  )
}

export async function getConversation(listingId, uid) {
  const { data } = await supabase.from('conversations').select('id').eq('listing_id', listingId).eq('seeker_id', uid).maybeSingle()
  if (data) return data.id
  const { data: c, error } = await supabase.from('conversations').insert({ listing_id: listingId, seeker_id: uid }).select('id').single()
  if (!error) return c.id
  // a parallel tap may have created it first (unique listing_id + seeker_id)
  const { data: again } = await supabase.from('conversations').select('id').eq('listing_id', listingId).eq('seeker_id', uid).maybeSingle()
  return again ? again.id : null
}

export default function Listing() {
  const { id } = useParams()
  const { t, lang, user, favs, toggleFav, compare, toggleCompare, isAdmin, fail } = useApp()
  const nav = useNavigate()
  const [p, setP] = useState(undefined)
  const [events, setEvents] = useState([])
  const [est, setEst] = useState(null)
  const [more, setMore] = useState(false)
  const [visit, setVisit] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    supabase.from('listings').select(LISTING_COLS).eq('id', id).maybeSingle().then(({ data }) => {
      if (!live) return
      setP(data || null)
      if (data) {
        supabase.rpc('increment_views', { p_id: data.id }).then(() => {})
        estimateFor(data, data.id).then((e) => live && setEst(e)).catch(() => {})
      }
    })
    supabase.from('listing_events').select('*').eq('listing_id', id).order('created_at').then(({ data }) => live && setEvents(data || []))
    return () => { live = false }
  }, [id])

  if (p === undefined) return <Loading />
  if (p === null) return <><div className="bar"><button className="iconbtn" aria-label={t('back')} onClick={() => nav('/')}><Icon n="back" s="flip" /></button></div><Empty>{t('noRes')}</Empty></>

  const fav = favs.has(p.id), cm = compare.includes(p.id), mine = user && p.owner_id === user.id
  const needAuth = (fn) => () => (user ? fn() : nav('/auth?next=/listing/' + p.id))
  const contact = async () => {
    if (busy) return
    setBusy(true)
    const c = await getConversation(p.id, user.id)
    setBusy(false)
    if (c) nav('/chat/' + c); else fail(new Error('conversation'))
  }
  const evText = (e) => e.kind === 'status' ? t('ev_status', { s: t(e.data.to) }) : e.kind === 'price' ? t('ev_price', { a: money(e.data.from, lang), b: money(e.data.to, lang) }) : t('ev_' + e.kind)
  const desc = p.description || ''
  return (
    <div className="scr">
      <div className="hero"><Gallery p={p} labels={{ prev: t('prevPhoto'), next: t('nextPhoto') }} />
        <div className="tl"><button className="round" aria-label={t('back')} onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))}><Icon n="back" s="flip" /></button></div>
        <div className="tr">
          <button className={`round cmp ${cm ? 'on' : ''}`} aria-pressed={cm} aria-label={t('compare')} onClick={() => toggleCompare(p.id)}><Icon n="cmp" s="sm" /></button>
          <button className={`round ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={t('favAdd')} onClick={needAuth(() => toggleFav(p.id))}><Icon n="heart" s="sm" /></button>
        </div>
      </div>
      <div className="sheetbody">
        <div style={{ display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <StatusChip s={p.status} />
            {p.verified && <span className="chip ver"><Icon n="shield" s="sm" />{t('verifiedLong')}</span>}
            <span className="chip deal">{t(p.condition)}</span>
            {p.facilities && <span className="chip info">{t('facilities')}</span>}
            {p.is_demo && <span className="chip muted">{t('demoListing')}</span>}
          </div>
          <div className="dp num"><Price p={p} /></div><div className="cent num">{centimes(p, t)}</div>
          <h2 className="dt">{title(p, t, lang)}</h2>
          {p.status === 'rejected' && p.reject_reason && <div className="err">{t('rejected')} : {p.reject_reason}</div>}
        </div>
        <div className="facts"><Icon n="pin" s="sm" />{place(p, lang)}{p.address ? ' · ' + p.address : ''}<i /><Icon n="area" s="sm" /><span className="num">{p.area} m²</span>{p.type === 'apt' && <><i />{t('floor')} <span className="num">{p.floor || t('ground')}</span></>}</div>
        <div className="specs">
          {p.rooms > 0
            ? <><div className="spec"><Icon n="bed" s="lg" /><b>{p.rooms}</b><small>{t('rooms')}</small></div><div className="spec"><Icon n="bath" s="lg" /><b>{p.baths}</b><small>{t('baths')}</small></div></>
            : <><div className="spec"><Icon n="store" s="lg" /><b>{p.area}</b><small>m²</small></div><div className="spec"><Icon n="bath" s="lg" /><b>{p.baths}</b><small>{t('baths')}</small></div></>}
          {p.type === 'apt'
            ? <div className="spec"><Icon n="lift" s="lg" /><b>{p.elevator ? t('yes') : t('no')}</b><small>{t('elevator')}</small></div>
            : <div className="spec"><Icon n="car" s="lg" /><b>{p.garage ? t('yes') : t('no')}</b><small>{t('garage')}</small></div>}
        </div>
        {desc && <div className="box"><h3>{t('description')}</h3><p style={{ whiteSpace: 'pre-line' }}>{more || desc.length < 160 ? desc : desc.slice(0, 150) + '…'}</p>
          {desc.length >= 160 && <button style={{ fontWeight: 700, color: 'var(--navy)', justifySelf: 'center', display: 'flex', gap: 4, alignItems: 'center' }} aria-expanded={more} onClick={() => setMore(!more)}>{more ? t('readLess') : t('readMore')} <Icon n="down" s="sm" /></button>}</div>}
        <DocsBox docs={p.docs || {}} />
        <EstimateBox p={p} e={est} />
        <CostBox p={p} />
        <Nearby p={p} />
        <div className="box"><h3><Icon n="clock" />{t('history')}</h3>
          <div className="tline">{events.map((e) => <div key={e.id}><span><b>{evText(e)}</b><small>{dfmt(e.created_at, t)}</small></span></div>)}</div></div>
        {p.owner && <div className="box"><div className="owner">
          <span className="av">{initials(p.owner.full_name)}</span>
          <span style={{ flex: 1 }}><b>{p.owner.full_name}</b><br /><small className="note">{t('ownerLbl')} · {t('memberSince', { y: new Date(p.owner.created_at).getFullYear() })}</small></span>
          {p.owner.id_status === 'verified' && <span className="chip ok"><Icon n="check" s="sm" />{t('idOk')}</span>}
        </div>{!mine && <OwnerPhone listingId={p.id} />}</div>}
        {!mine && p.status !== 'pending' && <button type="button" className="linkbtn" style={{ color: 'var(--muted)', justifySelf: 'center', display: 'flex', gap: 6, alignItems: 'center', minHeight: 44 }} onClick={needAuth(() => setReporting(true))}><Icon n="flag" s="sm" />{t('report')}</button>}
      </div>
      {mine || isAdmin ? (
        <div className="actions" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {mine && <button className="btn gold" onClick={() => nav('/owner/edit/' + p.id)}><Icon n="edit" s="sm" />{t('edit')}</button>}
          {isAdmin && <button className="btn pri" onClick={() => nav('/admin/listings')}><Icon n="shield" s="sm" />{t('admin')}</button>}
        </div>
      ) : p.owner_id ? (
        <div className="actions">
          <button className="btn sec" aria-label={fav ? t('favIn') : t('favAdd')} onClick={needAuth(() => toggleFav(p.id))}><Icon n="heart" /></button>
          <button className="btn gold" disabled={p.status !== 'available'} onClick={needAuth(() => setVisit(true))}><Icon n="cal" s="sm" />{t('visit')}</button>
          <button className="btn pri" disabled={busy} onClick={needAuth(contact)}><Icon n="chat" s="sm" />{t('contact')}</button>
        </div>
      ) : null}
      {visit && <VisitSheet p={p} onClose={() => setVisit(false)} />}
      {reporting && <ReportSheet p={p} onClose={() => setReporting(false)} />}
    </div>
  )
}
