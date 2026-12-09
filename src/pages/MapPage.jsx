import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { WILAYAS, wilaya, distanceM, nearbyAmenities } from '../lib/geo.js'
import { fmt, dist } from '../lib/format.js'
import { LISTING_COLS } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Mini, CompareBar } from '../components/UI.jsx'

const AMC = { school: '#2b5bb8', uni: '#6b3fa0', hospital: '#b3261e', transport: '#1f7a4d', market: '#a8834a' }
const short = (p) => (p.deal === 'sale' ? (p.price >= 1e6 ? (p.price / 1e6).toFixed(p.price >= 1e7 ? 0 : 1).replace('.', ',') + ' M' : fmt(p.price)) : fmt(p.price / 1000) + ' k/m')
const pinIcon = (p, sel) => L.divIcon({ className: '', html: `<span class="ppin ${sel ? 'sel' : ''}">${short(p)}</span>`, iconSize: [0, 0], iconAnchor: [0, 0] })
const amenIcon = (k) => L.divIcon({ className: '', html: `<span style="display:block;width:16px;height:16px;border-radius:50%;background:${AMC[k]};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)"></span>`, iconSize: [0, 0] })

function Clicks({ onClick }) { useMapEvents({ click: (e) => onClick(e.latlng) }); return null }
function FlyTo({ center, zoom }) { const m = useMap(); useEffect(() => { if (center) m.flyTo(center, zoom ?? m.getZoom(), { duration: 0.6 }) }, [center, zoom, m]); return null }

export default function MapPage() {
  const { t, lang, unread, toast } = useApp()
  const [wil, setWil] = useState('Sidi Bel Abbès')
  const [all, setAll] = useState([])
  const [sel, setSel] = useState(null)
  const [zone, setZone] = useState(null)
  const [r, setR] = useState(1500)
  const [amen, setAmen] = useState(null)
  const [fly, setFly] = useState(null)
  const w = wilaya(wil)

  useEffect(() => {
    supabase.from('listings').select(LISTING_COLS).in('status', ['available', 'rented', 'sold']).not('lat', 'is', null).limit(500)
      .then(({ data }) => setAll(data || []))
  }, [])
  useEffect(() => { setFly({ c: [w.lat, w.lng], z: 13 }); setSel(null); setZone(null) }, [w])
  useEffect(() => {
    setAmen(null)
    if (!sel) return
    let live = true
    nearbyAmenities(sel.lat, sel.lng).then((a) => live && setAmen(a)).catch(() => {})
    return () => { live = false }
  }, [sel])

  // build each pin icon once; react-leaflet re-renders markers whose icon object changes
  const icons = useMemo(() => new Map(all.map((p) => [p.id, [pinIcon(p, false), pinIcon(p, true)]])), [all])
  const inZone = useMemo(() => (zone ? all.filter((p) => distanceM(zone, p) <= r) : null), [zone, r, all])
  const nearMe = () => {
    if (!navigator.geolocation) return toast(t('geoErr'))
    navigator.geolocation.getCurrentPosition(
      (pos) => { const z = { lat: pos.coords.latitude, lng: pos.coords.longitude }; setZone(z); setFly({ c: [z.lat, z.lng], z: 14 }) },
      () => toast(t('geoErr')), { enableHighAccuracy: true, timeout: 10000 })
  }

  return (
    <>
      <div className="bar" style={{ paddingBlock: 10 }}>
        <span style={{ display: 'flex', gap: 6, alignItems: 'center', flex: 1 }}><Icon n="pin" />
          <select aria-label={t('wilaya')} className="inp" style={{ background: 'transparent', color: '#fff', border: 0, fontWeight: 700, padding: 4, width: 'auto' }} value={wil} onChange={(e) => setWil(e.target.value)}>
            {WILAYAS.map((x) => <option key={x.name} style={{ color: '#18213a' }} value={x.name}>{x[lang] || x.name}</option>)}
          </select></span>
        <button className="iconbtn" aria-label={t('nearMe')} onClick={nearMe}><Icon n="locate" /></button>
        <button className="iconbtn" aria-label={t('alerts')} onClick={() => (window.location.hash = '#/alerts')}><Icon n="bell" />{unread > 0 && <span className="dot">{unread}</span>}</button>
      </div>
      <div className="mapbox">
        <MapContainer center={[w.lat, w.lng]} zoom={13} zoomControl={false}>
          <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Clicks onClick={(ll) => { setZone({ lat: ll.lat, lng: ll.lng }); setSel(null) }} />
          {fly && <FlyTo center={fly.c} zoom={fly.z} />}
          {zone && <Circle center={[zone.lat, zone.lng]} radius={r} pathOptions={{ color: '#0f1f45', dashArray: '6 6', fillOpacity: 0.08 }} />}
          {all.map((p) => (
            <Marker key={p.id} position={[p.lat, p.lng]} icon={icons.get(p.id)[sel?.id === p.id ? 1 : 0]} opacity={inZone && !inZone.includes(p) ? 0.35 : 1}
              eventHandlers={{ click: (e) => { L.DomEvent.stopPropagation(e); setSel(p) } }} />
          ))}
          {amen && Object.entries(amen).map(([k, a]) => <Marker key={k} position={[a.lat, a.lng]} icon={amenIcon(k)} interactive={false} />)}
        </MapContainer>
        {sel && (
          <div className="mapcard">
            <Mini p={sel} extra={
              <span style={{ display: 'grid', gap: 4, flex: 'none', paddingInlineEnd: 6 }}>
                {['school', 'transport', 'hospital'].map((k) => <small key={k} className="num" style={{ display: 'flex', gap: 3, alignItems: 'center', color: AMC[k] }}><Icon n={k} s="sm" />{amen ? (amen[k] ? dist(amen[k].d) : t('nearbyNone')) : '…'}</small>)}
              </span>} />
          </div>
        )}
      </div>
      <div className="mapfoot">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <b>{t('zone')}</b>
          <span className="chip deal num">{inZone ? t('inZone', { n: inZone.length }) : t('results', { n: all.filter((p) => p.wilaya === wil).length })}</span>
          {zone && <button className="opt" onClick={() => setZone(null)}>{t('clearZone')}</button>}
        </div>
        {zone ? <>
          <label className="note" htmlFor="rad">{t('radius')} ≈ <span className="num">{dist(r)}</span></label>
          <input id="rad" type="range" min="300" max="8000" step="100" value={r} onChange={(e) => setR(+e.target.value)} />
        </> : <span className="note">{t('tapMap')}</span>}
      </div>
      <CompareBar />
    </>
  )
}
