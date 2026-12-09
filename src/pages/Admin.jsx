import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp, PROFILE_COLS } from '../state.jsx'
import { supabase, signedUrl } from '../lib/supabase.js'
import { WILAYAS, wName } from '../lib/geo.js'
import { money, fmt, title, place, dfmt, legal, DOC_KEYS, priceVerdict, verdictCls, initials } from '../lib/format.js'
import { LISTING_COLS, estimateFor } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Cover } from '../components/Media.jsx'
import { Price, StatusChip, Loading, Empty } from '../components/UI.jsx'

// Admin-only vocabulary, kept next to the panel
const AT = {
  fr: { reports: 'Signalements', kReports: 'Signalements ouverts', markDone: 'Marquer traité', noReports: 'Aucun signalement ouvert.', reporter: 'Signalé par', removeListing: "Supprimer l'annonce", overview: "Vue d'ensemble", review: 'Vérification', ids: 'Identités', listings: 'Annonces', users: 'Utilisateurs', prices: 'Prix de référence', exit: "Quitter l'admin",
    kListings: 'Annonces au total', kPublic: 'En ligne', kPending: 'À vérifier', kVerified: 'Vérifiées', kUsers: 'Utilisateurs', kOwners: 'Propriétaires', kIds: 'Identités en attente', kVisits: 'Visites (7 j)', kMsgs: 'Messages (7 j)', kSignups: 'Inscriptions (7 j)', kAlerts: 'Alertes actives', kDemo: 'Démos',
    byWilaya: 'Annonces par wilaya', byType: 'Par type', byStatus: 'Par statut', searchPh: 'Rechercher (commune, wilaya, nom)…', allStatus: 'Tous les statuts', role: 'Rôle', joined: 'Inscription', actions: 'Actions',
    refPrice: 'Prix / m² (DA)', saveAll: 'Enregistrer les prix', pricesSaved: 'Prix de référence enregistrés.', pricesNote: 'Ces prix de référence alimentent l’estimation MELKI, mélangés aux annonces publiées comparables. Vente : DA par m². Location : DA par m² et par mois.',
    approved: 'Annonce publiée.', rejectedMsg: 'Annonce refusée.', idDone: 'Identité mise à jour.', roleDone: 'Rôle mis à jour.', unverify: 'Retirer le badge', verify: 'Accorder le badge', open: 'Ouvrir', owner: 'Propriétaire', price: 'Prix', status: 'Statut', views: 'Vues', created: 'Créée', refuseId: 'Refuser', confirmDemo: 'Supprimer toutes les annonces de démonstration ?', none: 'Aucun résultat.' },
  en: { reports: 'Reports', kReports: 'Open reports', markDone: 'Mark handled', noReports: 'No open reports.', reporter: 'Reported by', removeListing: 'Delete listing', overview: 'Overview', review: 'Review queue', ids: 'Identities', listings: 'Listings', users: 'Users', prices: 'Reference prices', exit: 'Leave admin',
    kListings: 'Total listings', kPublic: 'Live', kPending: 'To review', kVerified: 'Verified', kUsers: 'Users', kOwners: 'Owners', kIds: 'IDs waiting', kVisits: 'Visits (7 d)', kMsgs: 'Messages (7 d)', kSignups: 'Sign-ups (7 d)', kAlerts: 'Active alerts', kDemo: 'Demo',
    byWilaya: 'Listings by province', byType: 'By type', byStatus: 'By status', searchPh: 'Search (municipality, province, name)…', allStatus: 'All statuses', role: 'Role', joined: 'Joined', actions: 'Actions',
    refPrice: 'Price / m² (DA)', saveAll: 'Save prices', pricesSaved: 'Reference prices saved.', pricesNote: 'These reference prices feed the MELKI estimate, blended with comparable published listings. Sale: DA per m². Rent: DA per m² per month.',
    approved: 'Listing published.', rejectedMsg: 'Listing rejected.', idDone: 'Identity updated.', roleDone: 'Role updated.', unverify: 'Remove badge', verify: 'Grant badge', open: 'Open', owner: 'Owner', price: 'Price', status: 'Status', views: 'Views', created: 'Created', refuseId: 'Decline', confirmDemo: 'Delete all demo listings?', none: 'No results.' },
  ar: { reports: 'البلاغات', kReports: 'بلاغات مفتوحة', markDone: 'تمت المعالجة', noReports: 'لا توجد بلاغات مفتوحة.', reporter: 'أبلغ عنه', removeListing: 'حذف الإعلان', overview: 'نظرة عامة', review: 'المراجعة', ids: 'الهويات', listings: 'الإعلانات', users: 'المستخدمون', prices: 'الأسعار المرجعية', exit: 'الخروج من الإدارة',
    kListings: 'مجموع الإعلانات', kPublic: 'منشورة', kPending: 'للمراجعة', kVerified: 'موثقة', kUsers: 'المستخدمون', kOwners: 'الملاك', kIds: 'هويات في الانتظار', kVisits: 'زيارات (7 أيام)', kMsgs: 'رسائل (7 أيام)', kSignups: 'تسجيلات (7 أيام)', kAlerts: 'تنبيهات نشطة', kDemo: 'تجريبية',
    byWilaya: 'الإعلانات حسب الولاية', byType: 'حسب النوع', byStatus: 'حسب الحالة', searchPh: 'بحث (بلدية، ولاية، اسم)…', allStatus: 'كل الحالات', role: 'الدور', joined: 'التسجيل', actions: 'إجراءات',
    refPrice: 'السعر / م² (دج)', saveAll: 'حفظ الأسعار', pricesSaved: 'تم حفظ الأسعار المرجعية.', pricesNote: 'تُستعمل هذه الأسعار في تقدير MELKI مع الإعلانات المشابهة المنشورة. البيع: دج للمتر المربع. الكراء: دج للمتر المربع شهرياً.',
    approved: 'تم نشر الإعلان.', rejectedMsg: 'تم رفض الإعلان.', idDone: 'تم تحديث الهوية.', roleDone: 'تم تحديث الدور.', unverify: 'سحب الشارة', verify: 'منح الشارة', open: 'فتح', owner: 'المالك', price: 'السعر', status: 'الحالة', views: 'مشاهدات', created: 'تاريخ الإنشاء', refuseId: 'رفض', confirmDemo: 'حذف كل الإعلانات التجريبية؟', none: 'لا توجد نتائج.' },
}

// Opens a private file through a short-lived signed URL. For identity documents the path
// is fetched with the admin-only RPC, since profiles no longer expose id_doc_path.
function FileLink({ bucket, path, ownerId, label }) {
  const { fail, t } = useApp()
  if (!path && !ownerId) return null
  const open = async () => {
    const w = window.open('', '_blank') // open first so popup blockers allow it
    if (w) w.opener = null // the document must not be able to control the admin tab
    try {
      let p = path
      if (!p) { const { data, error } = await supabase.rpc('admin_id_doc', { p: ownerId }); if (error) throw error; p = data }
      if (!p) throw new Error(t('noFile'))
      const url = await signedUrl(bucket, p)
      if (w) w.location.href = url; else window.location.href = url
    } catch (e) { if (w) w.close(); fail(e) }
  }
  return <button type="button" className="filebtn" onClick={open}><Icon n="doc" s="sm" />{label}</button>
}

function Bars({ data, label }) {
  const max = Math.max(1, ...Object.values(data || {}))
  const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1])
  return <div className="box"><h3>{label}</h3><div className="bars">{entries.map(([k, v]) => <div key={k}><span>{k}</span><i style={{ width: (v / max) * 100 + '%' }} /><b className="num">{v}</b></div>)}</div></div>
}

function Overview({ a, go }) {
  const { t, lang } = useApp()
  const [s, setS] = useState(null)
  const [events, setEvents] = useState([])
  useEffect(() => {
    supabase.rpc('admin_stats').then(({ data }) => setS(data))
    supabase.from('listing_events').select('*, listing:listings(id, type, rooms, wilaya, commune, deal, price)').order('created_at', { ascending: false }).limit(12).then(({ data }) => setEvents(data || []))
  }, [])
  if (!s) return <Loading />
  const k = (n, label, onClick, alert) => <button className={`kpi ${alert ? 'alert' : ''}`} style={{ textAlign: 'start' }} onClick={onClick}><b className="num">{fmt(n)}</b><small>{label}</small></button>
  return <>
    <h2 className="disp">{a.overview}</h2>
    <div className="kpis">
      {k(s.pending, a.kPending, () => go('review'), s.pending > 0)}
      {k(s.id_pending, a.kIds, () => go('ids'), s.id_pending > 0)}
      {k(s.reports_open || 0, a.kReports, () => go('reports'), s.reports_open > 0)}
      {k(s.public, a.kPublic, () => go('listings'))}
      {k(s.verified, a.kVerified, () => go('listings'))}
      {k(s.listings, a.kListings, () => go('listings'))}
      {k(s.users, a.kUsers, () => go('users'))}
      {k(s.owners, a.kOwners, () => go('users'))}
      {k(s.signups_7d, a.kSignups, () => go('users'))}
      {k(s.visits_7d, a.kVisits)}
      {k(s.messages_7d, a.kMsgs)}
      {k(s.alerts, a.kAlerts)}
      {k(s.demo, a.kDemo, () => go('listings'))}
    </div>
    <div className="cols2">
      <Bars data={Object.fromEntries(Object.entries(s.by_wilaya).map(([w, n]) => [wName(w, lang), n]))} label={a.byWilaya} />
      <div style={{ display: 'grid', gap: 14 }}>
        <Bars data={Object.fromEntries(Object.entries(s.by_type).map(([x, n]) => [t(x), n]))} label={a.byType} />
        <Bars data={Object.fromEntries(Object.entries(s.by_status).map(([x, n]) => [t(x), n]))} label={a.byStatus} />
      </div>
    </div>
    <div className="box"><h3><Icon n="clock" />{t('history')}</h3>
      <div className="tline">{events.map((e) => <div key={e.id}><span><b>{e.listing ? title(e.listing, t, lang) : '#' + e.listing_id}</b> — {e.kind === 'status' ? t('ev_status', { s: t(e.data.to) }) : e.kind === 'price' ? t('ev_price', { a: money(e.data.from, lang), b: money(e.data.to, lang) }) : t('ev_' + e.kind)}<small>{dfmt(e.created_at, t)} · {new Date(e.created_at).toTimeString().slice(0, 5)}</small></span></div>)}</div></div>
  </>
}

function ReviewCard({ p, a, onDone }) {
  const { t, lang, toast, fail } = useApp()
  const [est, setEst] = useState(null)
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  useEffect(() => { estimateFor(p, p.id).then(setEst).catch(() => {}) }, [p])
  const lg = legal(p.docs), pv = priceVerdict(p, est), idOk = p.owner?.id_status === 'verified'
  const act = async (patch, msg) => { const { error } = await supabase.from('listings').update(patch).eq('id', p.id); if (error) fail(error); else { toast(msg); onDone() } }
  return (
    <div className="qrow" style={{ gap: 12 }}>
      <div className="top">
        <div className="th" style={{ width: 120, height: 84 }}><Cover p={p} /></div>
        <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 3 }}>
          <b>{title(p, t, lang)}</b><span className="price num" style={{ fontSize: 16 }}><Price p={p} /></span>
          <span className="note">{place(p, lang)} · {p.area} m² · {a.owner}: {p.owner?.full_name} · {dfmt(p.created_at, t)}</span>
        </div>
        <a className="opt" href={'#/listing/' + p.id} target="_blank" rel="noreferrer">{a.open}</a>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <span className={`chip ${lg === 'ok' ? 'ok' : lg === 'bad' ? 'bad' : 'warn'}`}>{t('v_' + lg)}</span>
        <span className={`chip ${idOk ? 'ok' : 'warn'}`}>{t('ownerId')}: {idOk ? t('idOk') : t(p.owner?.id_status === 'pending' ? 'pending' : 'missing')}</span>
        {pv && <span className={`chip ${verdictCls(pv)}`}>{t(pv)}{est ? ` · ${money(est.lo, lang)} – ${money(est.hi, lang)}` : ''}</span>}
        <span className="chip deal">{(p.photos || []).length} {t('photos').toLowerCase()}</span>
      </div>
      <div className="tblwrap"><table className="tbl"><tbody>{DOC_KEYS.map((k) => (
        <tr key={k}><td><b>{t('d_' + k)}</b></td><td>{p.docs?.[k] ? <span className="chip ok">{t('present')}</span> : <span className="chip muted">{t('missing')}</span>}</td>
          <td>{p.docs?.files?.[k] ? <FileLink bucket="listing-docs" path={p.docs.files[k]} label={t('viewFile')} /> : <span className="note">{t('noFile')}</span>}</td></tr>))}
        <tr><td><b>{t('ownerId')}</b></td><td>{p.owner?.id_status}</td><td>{p.owner && p.owner.id_status !== 'none' ? <FileLink bucket="identity" ownerId={p.owner.id} label={t('viewFile')} /> : <span className="note">{t('noFile')}</span>}</td></tr>
      </tbody></table></div>
      {p.description && <p className="note" style={{ margin: 0, whiteSpace: 'pre-line' }}>{p.description}</p>}
      {rejecting ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <textarea className="inp" rows="2" placeholder={t('reasonPh')} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="two"><button className="btn ghost" onClick={() => setRejecting(false)}>{t('cancel')}</button>
            <button className="btn danger" disabled={!reason.trim()} onClick={() => act({ status: 'rejected', reject_reason: reason.trim() }, a.rejectedMsg)}>{t('reject')}</button></div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn pri" disabled={lg !== 'ok'} onClick={() => act({ status: 'available', verified: true, reject_reason: null }, a.approved)}><Icon n="shield" s="sm" />{t('approve')}</button>
          <button className="btn ghost" onClick={() => act({ status: 'available', verified: false, reject_reason: null }, a.approved)}>{t('approvePlain')}</button>
          <button className="btn danger" onClick={() => setRejecting(true)}>{t('reject')}</button>
        </div>)}
    </div>
  )
}

function Review({ a, refresh }) {
  const { t } = useApp()
  const [list, setList] = useState(null)
  const load = useCallback(() => {
    supabase.from('listings').select('*, owner:profiles!listings_owner_id_fkey(id, full_name, id_status, created_at)').eq('status', 'pending').order('created_at').then(({ data }) => setList(data || []))
    refresh()
  }, [refresh])
  useEffect(() => { load() }, [load])
  return <>
    <h2 className="disp">{a.review}</h2>
    {list === null ? <Loading /> : list.length ? list.map((p) => <ReviewCard key={p.id} p={p} a={a} onDone={load} />) : <Empty icon="check">{t('noQueue')}</Empty>}
  </>
}

function Identities({ a, refresh }) {
  const { t, toast, fail } = useApp()
  const [list, setList] = useState(null)
  const load = useCallback(() => { supabase.from('profiles').select(PROFILE_COLS).eq('id_status', 'pending').order('created_at').then(({ data }) => setList(data || [])); refresh() }, [refresh])
  useEffect(() => { load() }, [load])
  const set = async (p, s) => { const { error } = await supabase.from('profiles').update({ id_status: s }).eq('id', p.id); if (error) fail(error); else { toast(a.idDone); load() } }
  return <>
    <h2 className="disp">{a.ids}</h2>
    {list === null ? <Loading /> : list.length ? list.map((p) => (
      <div key={p.id} className="qrow"><div className="top">
        <span className="av">{initials(p.full_name)}</span>
        <div style={{ flex: 1 }}><b>{p.full_name}</b><div className="note">{t(p.role === 'owner' ? 'owner' : 'seeker')} · {dfmt(p.created_at, t)}</div></div>
        <FileLink bucket="identity" ownerId={p.id} label={t('viewFile')} />
        <button className="btn danger" style={{ padding: '8px 12px' }} onClick={() => set(p, 'rejected')}>{a.refuseId}</button>
        <button className="btn okb" style={{ padding: '8px 12px' }} onClick={() => set(p, 'verified')}><Icon n="check" s="sm" />{t('validate')}</button>
      </div></div>)) : <Empty icon="id">{t('noQueue')}</Empty>}
  </>
}

function Reports({ a, refresh }) {
  const { t, lang, toast, fail } = useApp()
  const [list, setList] = useState(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let live = true
    supabase.from('reports').select('*, listing:listings(id, type, rooms, wilaya, commune, deal, price, photos, status), reporter:profiles!reports_reporter_id_fkey(id, full_name)')
      .eq('status', 'open').order('created_at').then(({ data }) => live && setList(data || []))
    return () => { live = false }
  }, [reload])
  const done = () => { setReload((n) => n + 1); refresh() }
  const close = async (r) => { const { error } = await supabase.from('reports').update({ status: 'done' }).eq('id', r.id); if (error) fail(error); else done() }
  const removeListing = async (r) => { const { error } = await supabase.from('listings').delete().eq('id', r.listing_id); if (error) fail(error); else { toast(t('deleted')); done() } }
  return <>
    <h2 className="disp">{a.reports}</h2>
    {list === null ? <Loading /> : list.length ? list.map((r) => (
      <div key={r.id} className="qrow">
        <div className="top">
          {r.listing && <div className="th"><Cover p={r.listing} /></div>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{r.listing ? title(r.listing, t, lang) : '#' + r.listing_id}</b>
            <div><span className="chip bad"><Icon n="flag" s="sm" />{t('r_' + r.reason)}</span></div>
            {r.note && <p className="note" style={{ margin: '4px 0 0' }}>“{r.note}”</p>}
            <div className="note">{a.reporter}: {r.reporter?.full_name || '—'} · {dfmt(r.created_at, t)}</div>
          </div>
          <a className="opt" href={'#/listing/' + r.listing_id} target="_blank" rel="noreferrer">{a.open}</a>
        </div>
        <div className="two"><button className="btn danger" onClick={() => removeListing(r)}><Icon n="trash" s="sm" />{a.removeListing}</button><button className="btn okb" onClick={() => close(r)}><Icon n="check" s="sm" />{a.markDone}</button></div>
      </div>)) : <Empty icon="check">{a.noReports}</Empty>}
  </>
}

function Listings({ a, refresh }) {
  const { t, lang, toast, fail } = useApp()
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const [st, setSt] = useState('all')
  const [wil, setWil] = useState('all')
  const [confirmDemo, setConfirmDemo] = useState(false)
  const [reload, setReload] = useState(0)
  const load = useCallback(() => setReload((n) => n + 1), [])
  useEffect(() => {
    let live = true
    let query = supabase.from('listings').select(LISTING_COLS).order('created_at', { ascending: false }).limit(300)
    if (st !== 'all') query = query.eq('status', st)
    if (wil !== 'all') query = query.eq('wilaya', wil)
    query.then(({ data }) => live && setList(data || []))
    return () => { live = false }
  }, [st, wil, reload])
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (list || []).filter((p) => !s || [p.commune, p.wilaya, p.address, p.owner?.full_name, String(p.id)].join(' ').toLowerCase().includes(s))
  }, [list, q])
  const patch = async (p, v) => { const { error } = await supabase.from('listings').update(v).eq('id', p.id); if (error) fail(error); else { load(); refresh() } }
  const del = async (p) => { const { error } = await supabase.from('listings').delete().eq('id', p.id); if (error) fail(error); else { toast(t('deleted')); load(); refresh() } }
  const delDemo = async () => { const { error } = await supabase.from('listings').delete().eq('is_demo', true); if (error) fail(error); else { toast(t('demoRemoved')); setConfirmDemo(false); load(); refresh() } }
  return <>
    <h2 className="disp">{a.listings}</h2>
    <div className="toolbar">
      <input className="inp" aria-label={a.searchPh} placeholder={a.searchPh} value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="inp" aria-label={a.status} value={st} onChange={(e) => setSt(e.target.value)}><option value="all">{a.allStatus}</option>{['pending', 'available', 'rented', 'sold', 'rejected'].map((s) => <option key={s} value={s}>{t(s)}</option>)}</select>
      <select className="inp" aria-label={t('wilaya')} value={wil} onChange={(e) => setWil(e.target.value)}><option value="all">{t('wilaya')}: {t('any')}</option>{WILAYAS.map((w) => <option key={w.name} value={w.name}>{w[lang] || w.name}</option>)}</select>
      {confirmDemo ? <><span className="note">{a.confirmDemo}</span><button className="btn danger" onClick={delDemo}>{t('yesDelete')}</button><button className="opt" onClick={() => setConfirmDemo(false)}>{t('cancel')}</button></>
        : <button className="btn ghost" onClick={() => setConfirmDemo(true)}><Icon n="trash" s="sm" />{t('removeDemo')}</button>}
    </div>
    {list === null ? <Loading /> : <div className="tblwrap"><table className="tbl">
      <thead><tr><th /><th>#</th><th>{t('type')}</th><th>{a.price}</th><th>{a.owner}</th><th>{a.status}</th><th>{t('verified')}</th><th>{a.views}</th><th>{a.created}</th><th>{a.actions}</th></tr></thead>
      <tbody>{shown.map((p) => (
        <tr key={p.id}>
          <td><div className="th"><Cover p={p} /></div></td>
          <td className="num">{p.id}</td>
          <td className="wrap"><b>{title(p, t, lang)}</b>{p.is_demo && <> <span className="chip muted">{t('demoListing')}</span></>}</td>
          <td className="num"><Price p={p} /></td>
          <td>{p.owner?.full_name || '—'}</td>
          <td><select aria-label={a.status} value={p.status} onChange={(e) => patch(p, { status: e.target.value, ...(e.target.value === 'rejected' ? { reject_reason: p.reject_reason || '—' } : {}) })}>{['pending', 'available', 'rented', 'sold', 'rejected'].map((s) => <option key={s} value={s}>{t(s)}</option>)}</select></td>
          <td><button className={`chip ${p.verified ? 'ver' : 'muted'}`} onClick={() => patch(p, { verified: !p.verified })}><Icon n="shield" s="sm" />{p.verified ? a.unverify : a.verify}</button></td>
          <td className="num">{p.views}</td>
          <td>{dfmt(p.created_at, t)}</td>
          <td><a className="opt" href={'#/listing/' + p.id} target="_blank" rel="noreferrer">{a.open}</a> <button className="opt" onClick={() => del(p)} aria-label={t('delete')}><Icon n="trash" s="sm" /></button></td>
        </tr>))}
        {shown.length === 0 && <tr><td colSpan="10" className="note">{a.none}</td></tr>}
      </tbody></table></div>}
  </>
}

function Users({ a }) {
  const { t, toast, fail, user } = useApp()
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const load = () => supabase.from('profiles').select(PROFILE_COLS).order('created_at', { ascending: false }).limit(500).then(({ data }) => setList(data || []))
  useEffect(() => { load() }, [])
  const patch = async (p, v) => { const { error } = await supabase.from('profiles').update(v).eq('id', p.id); if (error) fail(error); else { toast(a.roleDone); load() } }
  const shown = (list || []).filter((p) => !q.trim() || (p.full_name || '').toLowerCase().includes(q.trim().toLowerCase()))
  return <>
    <h2 className="disp">{a.users}</h2>
    <div className="toolbar"><input className="inp" aria-label={a.searchPh} placeholder={a.searchPh} value={q} onChange={(e) => setQ(e.target.value)} /></div>
    {list === null ? <Loading /> : <div className="tblwrap"><table className="tbl">
      <thead><tr><th>{t('fullName')}</th><th>{a.role}</th><th>{t('ownerId')}</th><th>{t('language')}</th><th>{a.joined}</th></tr></thead>
      <tbody>{shown.map((p) => (
        <tr key={p.id}>
          <td><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="av" style={{ width: 30, height: 30, fontSize: 11 }}>{initials(p.full_name)}</span><b>{p.full_name}</b></span></td>
          <td><select aria-label={a.role} value={p.role} disabled={p.id === user.id} onChange={(e) => patch(p, { role: e.target.value })}>{['seeker', 'owner', 'admin'].map((r) => <option key={r} value={r}>{r === 'admin' ? t('admin') : t(r)}</option>)}</select></td>
          <td><select aria-label={t('ownerId')} value={p.id_status} onChange={(e) => patch(p, { id_status: e.target.value })}>{['none', 'pending', 'verified', 'rejected'].map((s) => <option key={s} value={s}>{s}</option>)}</select> {p.id_status !== 'none' && <FileLink bucket="identity" ownerId={p.id} label={t('viewFile')} />}</td>
          <td>{p.lang}</td>
          <td>{dfmt(p.created_at, t)}</td>
        </tr>))}</tbody></table></div>}
  </>
}

function Prices({ a }) {
  const { t, lang, toast, fail } = useApp()
  const [rows, setRows] = useState(null)
  useEffect(() => { supabase.from('market_ref').select('*').order('wilaya').then(({ data }) => setRows(data || [])) }, [])
  const save = async () => { const { error } = await supabase.from('market_ref').upsert(rows.map((r) => ({ ...r, price_m2: Number(r.price_m2) || 0 }))); if (error) fail(error); else toast(a.pricesSaved) }
  if (!rows) return <Loading />
  const get = (w, ty, d) => rows.find((r) => r.wilaya === w && r.type === ty && r.deal === d)
  const set = (w, ty, d, v) => setRows((rs) => { const ex = rs.find((r) => r.wilaya === w && r.type === ty && r.deal === d); return ex ? rs.map((r) => (r === ex ? { ...r, price_m2: v } : r)) : [...rs, { wilaya: w, type: ty, deal: d, price_m2: v }] })
  const cols = [['apt', 'sale'], ['villa', 'sale'], ['shop', 'sale'], ['apt', 'rent'], ['villa', 'rent'], ['shop', 'rent']]
  return <>
    <h2 className="disp">{a.prices}</h2>
    <p className="note" style={{ margin: 0 }}>{a.pricesNote}</p>
    <div className="tblwrap"><table className="tbl">
      <thead><tr><th>{t('wilaya')}</th>{cols.map(([ty, d]) => <th key={ty + d}>{t(ty)} · {t(d)}</th>)}</tr></thead>
      <tbody>{WILAYAS.map((w) => <tr key={w.name}><td><b>{w[lang] || w.name}</b></td>{cols.map(([ty, d]) => (
        <td key={ty + d}><input className="num" style={{ width: 96 }} inputMode="numeric" aria-label={`${w.name} ${t(ty)} ${t(d)}`} value={get(w.name, ty, d)?.price_m2 ?? ''} onChange={(e) => set(w.name, ty, d, e.target.value.replace(/\D/g, ''))} /></td>))}</tr>)}</tbody>
    </table></div>
    <button className="btn pri" style={{ justifySelf: 'start' }} onClick={save}>{a.saveAll}</button>
  </>
}

export default function Admin() {
  const { lang } = useApp()
  const a = AT[lang] || AT.fr
  const params = useParams()
  const tab = (params['*'] || '').split('/')[0] || 'overview'
  const nav = useNavigate()
  const go = (x) => nav('/admin/' + x)
  const [counts, setCounts] = useState({})
  const refresh = useCallback(() => { supabase.rpc('admin_stats').then(({ data }) => data && setCounts(data)) }, [])
  useEffect(() => { refresh() }, [refresh])
  const items = [['overview', 'chart', a.overview], ['review', 'shield', a.review, counts.pending], ['ids', 'id', a.ids, counts.id_pending], ['reports', 'flag', a.reports, counts.reports_open], ['listings', 'building', a.listings], ['users', 'users', a.users], ['prices', 'tag', a.prices]]
  return (
    <div className="adm">
      <aside>
        <div className="brand">MELKI<small>Admin</small></div>
        {items.map(([k, ic, l, c]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}><Icon n={ic} />{l}{c > 0 && <span className="cnt num">{c}</span>}</button>)}
        <span style={{ flex: 1 }} />
        <button onClick={() => nav('/profile')}><Icon n="logout" s="flip" />{a.exit}</button>
      </aside>
      <main>
        {tab === 'overview' && <Overview a={a} go={go} />}
        {tab === 'review' && <Review a={a} refresh={refresh} />}
        {tab === 'ids' && <Identities a={a} refresh={refresh} />}
        {tab === 'reports' && <Reports a={a} refresh={refresh} />}
        {tab === 'listings' && <Listings a={a} refresh={refresh} />}
        {tab === 'users' && <Users a={a} />}
        {tab === 'prices' && <Prices a={a} />}
      </main>
    </div>
  )
}
