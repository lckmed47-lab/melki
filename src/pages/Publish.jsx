import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useApp } from '../state.jsx'
import { supabase, uploadFile, photoUrl } from '../lib/supabase.js'
import { WILAYAS, wilaya, wName } from '../lib/geo.js'
import { money, fmt, legal, DOC_KEYS, RENT_PERIODS, periodKey } from '../lib/format.js'
import { estimateFor } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Bar, Loading, Toggle, Opt } from '../components/UI.jsx'

const EMPTY = { type: 'apt', deal: 'sale', rent_period: 'month', wilaya: 'Sidi Bel Abbès', commune: 'Centre-ville', address: '', lat: null, lng: null, area: 100, rooms: 3, baths: 1, floor: 1, elevator: false, garage: false, condition: 'ready', facilities: false, docs: { livret: false, acte: false, permis: false, conf: false, seing: false, files: {} }, photos: [], price: '', description: '' }
const pinIcon = L.divIcon({ className: '', html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;background:#0f1f45;border:3px solid #e8d4b4;transform:translate(-50%,-100%) rotate(-45deg)"></span>', iconSize: [0, 0] })

function Clicks({ onPick }) { useMapEvents({ click: (e) => onPick(e.latlng) }); return null }
// Move the view only when the wilaya changes, never when the user drops the pin
function Recenter({ lat, lng, k }) {
  const m = useMap(), first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } m.setView([lat, lng], 14) }, [k]) // eslint-disable-line react-hooks/exhaustive-deps -- recenter only when the wilaya changes
  return null
}

function Picker({ value, onPick, center, home, wil, invalid }) {
  // center follows the chosen wilaya; the pin itself does not move the view
  return (
    <div className={`pickmap ${invalid ? 'invalid' : ''}`}>
      <MapContainer center={center} zoom={14} style={{ height: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Clicks onPick={onPick} /><Recenter lat={home[0]} lng={home[1]} k={wil} />
        {value.lat != null && <Marker position={[value.lat, value.lng]} icon={pinIcon} />}
      </MapContainer>
    </div>
  )
}

export default function Publish() {
  const { id } = useParams()
  const { t, lang, user, toast, fail } = useApp()
  const nav = useNavigate()
  const [d, setD] = useState(id ? null : EMPTY)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [est, setEst] = useState(null)
  const [err, setErr] = useState(null) // { field, msg } shown next to the field

  useEffect(() => {
    if (!id) { setD(EMPTY); setStep(0); return }
    let live = true
    supabase.from('listings').select('*').eq('id', id).single().then(({ data, error }) => {
      if (!live) return
      if (error || !data || data.owner_id !== user.id) return nav('/owner')
      setD({ ...EMPTY, ...data, docs: { ...EMPTY.docs, ...data.docs, files: data.docs?.files || {} }, price: String(data.price) })
    })
    return () => { live = false }
  }, [id, user.id, nav])
  useEffect(() => {
    if (!d || step !== 4) return
    let live = true
    setEst(null)
    estimateFor({ ...d, docs: d.docs }, id ? Number(id) : null).then((e) => live && setEst(e)).catch(() => {})
    return () => { live = false }
  }, [step, d?.area, d?.type, d?.deal, d?.rent_period, d?.wilaya]) // eslint-disable-line

  if (!d) return <Loading />
  const up = (k, v) => { if (err?.field === k) setErr(null); setD((x) => ({ ...x, [k]: v, ...(k === 'wilaya' ? { commune: wilaya(v).communes[0][0], lat: null, lng: null } : {}) })) }
  const w = wilaya(d.wilaya)
  const fieldErr = (k) => err?.field === k && <span className="fld-err" role="alert" id={'err_' + k}><Icon n="x" s="sm" />{err.msg}</span>
  const num = (k, label, min = 0) => (
    <div className="fld"><label htmlFor={'d_' + k}>{label}</label><input id={'d_' + k} className="inp num" type="number" dir="ltr" min={min} value={d[k]} aria-invalid={err?.field === k || undefined} aria-describedby={err?.field === k ? 'err_' + k : undefined} onChange={(e) => up(k, e.target.value === '' ? '' : Number(e.target.value))} />{fieldErr(k)}</div>)

  const addPhotos = async (e) => {
    const files = [...(e.target.files || [])].slice(0, 12 - d.photos.length)
    if (!files.length) return
    setBusy(true)
    try { const paths = []; for (const f of files) paths.push(await uploadFile('listing-photos', user.id, f)); setD((x) => ({ ...x, photos: [...x.photos, ...paths] })) } catch (er) { fail(er) }
    setBusy(false); e.target.value = ''
  }
  const attachDoc = async (k, e) => {
    const f = e.target.files?.[0]; if (!f) return
    setBusy(true)
    try { const path = await uploadFile('listing-docs', user.id, f, k + '-'); setD((x) => ({ ...x, docs: { ...x.docs, [k]: true, files: { ...x.docs.files, [k]: path } } })) } catch (er) { fail(er) }
    setBusy(false)
  }

  const validStep = () => {
    if (step === 1 && (d.lat == null)) return { field: 'pin', msg: t('errPin') }
    if (step === 2 && (!d.area || d.area <= 0)) return { field: 'area', msg: t('errArea') }
    if (step === 4 && !(Number(String(d.price).replace(/\D/g, '')) > 0)) return { field: 'price', msg: t('errPrice') }
    return null
  }
  // show the error next to its field and move focus there
  const report = (e) => { setErr(e); if (e) setTimeout(() => document.getElementById(e.field === 'pin' ? 'err_pin' : 'd_' + e.field)?.focus?.(), 0); return e }
  const nextStep = () => { if (!report(validStep())) { setStep(step + 1); document.querySelector('.scr')?.scrollTo(0, 0) } }

  const submit = async () => {
    if (report(validStep())) return
    setBusy(true)
    const row = {
      owner_id: user.id, type: d.type, deal: d.deal, rent_period: d.deal === 'rent' ? d.rent_period : 'month', wilaya: d.wilaya, commune: d.commune, address: d.address, lat: d.lat, lng: d.lng,
      area: Number(d.area), rooms: d.type === 'shop' ? 0 : Number(d.rooms) || 0, baths: Number(d.baths) || 1, floor: d.type === 'apt' ? Number(d.floor) || 0 : 0,
      elevator: d.type === 'apt' && d.elevator, garage: d.garage, condition: d.condition, facilities: d.facilities,
      price: Number(String(d.price).replace(/\D/g, '')), description: d.description, docs: d.docs, photos: d.photos,
    }
    const res = id ? await supabase.from('listings').update(row).eq('id', id) : await supabase.from('listings').insert(row)
    setBusy(false)
    if (res.error) return fail(res.error)
    toast(id ? t('saved') : t('submitted')); nav('/owner')
  }

  const steps = ['s1', 's2', 's3', 's4', 's5']
  return (
    <>
      <Bar title={id ? t('editListing') : t('newListing')} />
      <div className="scr"><div className="pad" style={{ display: 'grid', gap: 14 }}>
        <div className="steps">{steps.map((s, i) => <i key={s} className={i <= step ? 'on' : ''} />)}</div>
        <h2 className="disp" style={{ margin: 0, fontSize: 22, color: 'var(--navy)' }}>{t(steps[step])}</h2>

        {step === 0 && <>
          <div className="seg" style={{ margin: 0 }}>{['sale', 'rent'].map((x) => <button key={x} aria-pressed={d.deal === x} onClick={() => up('deal', x)}>{t(x)}</button>)}</div>
          {d.deal === 'rent' && <div className="fld"><span className="lbl">{t('rentPeriod')}</span>
            <div className="seg" style={{ margin: 0 }}>{RENT_PERIODS.map((x) => <button key={x} aria-pressed={d.rent_period === x} onClick={() => up('rent_period', x)}>{t('p_' + x)}</button>)}</div></div>}
          <div className="cats" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>{[['apt', 'building'], ['shop', 'store'], ['villa', 'villa']].map(([k, ic]) => <button key={k} className="cat" aria-pressed={d.type === k} onClick={() => up('type', k)}><Icon n={ic} s="lg" />{t(k)}</button>)}</div>
        </>}

        {step === 1 && <>
          <div className="two">
            <div className="fld"><label htmlFor="dw">{t('wilaya')}</label><select id="dw" className="inp" value={d.wilaya} onChange={(e) => up('wilaya', e.target.value)}>{WILAYAS.map((x) => <option key={x.name} value={x.name}>{x[lang] || x.name}</option>)}</select></div>
            <div className="fld"><label htmlFor="dc">{t('commune')}</label><select id="dc" className="inp" value={d.commune} onChange={(e) => up('commune', e.target.value)}>{w.communes.map(([fr, ar]) => <option key={fr} value={fr}>{lang === 'ar' ? ar : fr}</option>)}</select></div>
          </div>
          <div className="fld"><label htmlFor="daddr">{t('address')}</label><input id="daddr" className="inp" value={d.address} onChange={(e) => up('address', e.target.value)} /></div>
          <span className="note">{t('pinHint')}</span>
          <Picker value={d} center={d.lat != null ? [d.lat, d.lng] : [w.lat, w.lng]} home={[w.lat, w.lng]} wil={d.wilaya} invalid={err?.field === 'pin'} onPick={(ll) => { setErr(null); setD((x) => ({ ...x, lat: ll.lat, lng: ll.lng })) }} />
          {err?.field === 'pin' && <span className="fld-err" role="alert" id="err_pin" tabIndex={-1}><Icon n="pin" s="sm" />{err.msg}</span>}
        </>}

        {step === 2 && <>
          <div className="two">{num('area', t('area') + ' (m²)', 1)}{d.type !== 'shop' ? num('rooms', t('rooms'), 1) : num('baths', t('baths'), 0)}</div>
          {d.type !== 'shop' && <div className="two">{d.type === 'apt' ? num('floor', t('floor')) : <span />}{num('baths', t('baths'), 1)}</div>}
          <div className="fld"><span className="lbl">{t('condition')}</span><div className="opts">{['ready', 'construction'].map((k) => <Opt key={k} on={d.condition === k} onClick={() => up('condition', k)}>{t(k)}</Opt>)}</div></div>
          <div style={{ display: 'grid', gap: 8 }}>
            {d.type === 'apt' && <Toggle on={d.elevator} onChange={(v) => up('elevator', v)}>{t('elevator')}</Toggle>}
            <Toggle on={d.garage} onChange={(v) => up('garage', v)}>{t('garage')}</Toggle>
            <Toggle on={d.facilities} onChange={(v) => up('facilities', v)}>{t('facilities')}</Toggle>
          </div>
          <div className="fld"><label htmlFor="ddesc">{t('descr')}</label><textarea id="ddesc" className="inp" rows="4" value={d.description} onChange={(e) => up('description', e.target.value)} /></div>
        </>}

        {step === 3 && <>
          <div className="note">{t('docsHint')}</div>
          {id && <div className="note" style={{ color: 'var(--warn)' }}>{t('reviewAgain')}</div>}
          {DOC_KEYS.map((k) => (
            <div key={k} className="chk" style={{ gridTemplateColumns: 'auto 1fr' }}>
              <button type="button" className="bx" style={d.docs[k] ? { background: 'var(--navy)', borderColor: 'var(--navy)' } : {}} aria-pressed={!!d.docs[k]} aria-label={t('d_' + k)} onClick={() => setD((x) => ({ ...x, docs: { ...x.docs, [k]: !x.docs[k] } }))}>{d.docs[k] && <Icon n="check" s="sm" />}</button>
              <span style={{ display: 'grid', gap: 6 }}><span><b>{t('d_' + k)}</b><small>{t('d_' + k + '_s')}</small></span>
                <label className="filebtn" style={{ justifySelf: 'start' }}><Icon n={d.docs.files?.[k] ? 'check' : 'upload'} s="sm" />{d.docs.files?.[k] ? t('attached') : t('attach')}
                  <input className="sr" type="file" accept="image/*,application/pdf" onChange={(e) => attachDoc(k, e)} /></label></span>
            </div>))}
          <div className={`verdict ${legal(d.docs)}`}><Icon n={legal(d.docs) === 'ok' ? 'shield' : 'x'} /><span><b>{t('v_' + legal(d.docs))}</b>{t('v_' + legal(d.docs) + '_x')}</span></div>
        </>}

        {step === 4 && <>
          <span className="lbl">{t('photos')}</span>
          <div className="photos">
            {d.photos.map((ph) => <div key={ph} className="ph"><img src={photoUrl(ph)} alt="" /><button type="button" aria-label={t('delete')} onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((y) => y !== ph) }))}><Icon n="x" s="sm" /></button></div>)}
            {d.photos.length < 12 && <label className="ph"><Icon n="plus" s="lg" />{busy ? t('uploading') : t('addPhotos')}<input className="sr" type="file" accept="image/*" multiple onChange={addPhotos} /></label>}
          </div>
          {est && <div className="suggest">
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><Icon n="spark" s="sm" />{t('suggested')}</span>
            <b className="num">{money(est.lo, lang)} – {money(est.hi, lang)}</b>
            <span className="note" style={{ color: 'var(--beige-2)' }}>{t('smartNote', { n: est.n, w: wName(d.wilaya, lang) })}</span>
            <button className="btn gold" style={{ justifySelf: 'start', padding: '8px 12px' }} onClick={() => up('price', String(est.mid))}>{t('useIt')} · <span className="num">{money(est.mid, lang)}</span></button>
          </div>}
          <div className="fld"><label htmlFor="d_price">{t('priceDA')}{periodKey(d) ? ' ' + t(periodKey(d)) : ''}</label>
            <input id="d_price" className="inp num" dir="ltr" inputMode="numeric" aria-invalid={err?.field === 'price' || undefined} aria-describedby={err?.field === 'price' ? 'err_price' : undefined} value={d.price ? fmt(String(d.price).replace(/\D/g, '')) : ''} placeholder={est ? fmt(est.mid) : ''} onChange={(e) => up('price', e.target.value.replace(/\D/g, ''))} />{fieldErr('price')}</div>
        </>}

        <div className="two" style={{ marginTop: 6 }}>
          {step > 0 ? <button className="btn ghost" onClick={() => setStep(step - 1)}>{t('prev')}</button> : <span />}
          {step < 4 ? <button className="btn pri" onClick={nextStep}>{t('next')}</button>
            : <button className="btn pri" disabled={busy} onClick={submit}>{busy ? t('loading') : id ? t('save') : t('submit')}</button>}
        </div>
      </div></div>
    </>
  )
}
