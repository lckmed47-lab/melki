// All 58 wilayas with Arabic/French names, map centre and communes (built by scripts/build-algeria.mjs).
// The French name is the value stored in the database.
import ALGERIA from './algeria.json'
export const WILAYAS = ALGERIA
export const wilaya = (name) => WILAYAS.find((w) => w.name === name)
export const wName = (name, lang) => { const w = wilaya(name); return w ? (w[lang] || w.name) : name }
export const cName = (wil, com, lang) => {
  if (lang !== 'ar') return com
  const w = wilaya(wil); const c = w && w.communes.find((x) => x[0] === com)
  return c ? c[1] : com
}

export function distanceM(a, b) {
  const R = 6371000, toR = (d) => (d * Math.PI) / 180
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// Nearby amenities from OpenStreetMap (Overpass API), cached per listing.
const AMEN_Q = {
  school: '["amenity"~"school|kindergarten"]',
  uni: '["amenity"~"university|college"]',
  hospital: '["amenity"~"hospital|clinic"]',
  transport: '["public_transport"~"platform|stop_position"]',
  market: '["shop"~"supermarket|convenience|bakery|mall"]',
}
const cache = new Map()
const WEEK = 7 * 864e5

// Nearest amenity per category from an Overpass JSON response
export function parseOverpass(json, lat, lng) {
  const out = {}
  for (const el of json?.elements || []) {
    const p = el.type === 'node' ? { lat: el.lat, lng: el.lon } : el.center ? { lat: el.center.lat, lng: el.center.lon } : null
    if (!p || p.lat == null) continue
    const tg = el.tags || {}
    let k = null
    if (/school|kindergarten/.test(tg.amenity || '')) k = 'school'
    else if (/university|college/.test(tg.amenity || '')) k = 'uni'
    else if (/hospital|clinic/.test(tg.amenity || '')) k = 'hospital'
    else if (tg.public_transport) k = 'transport'
    else if (tg.shop) k = 'market'
    if (!k) continue
    const d = distanceM({ lat, lng }, p)
    if (!out[k] || d < out[k].d) out[k] = { d, name: tg['name:fr'] || tg.name || '', ...p }
  }
  return out
}

function readCache(key) {
  if (cache.has(key)) return cache.get(key)
  try { const v = JSON.parse(localStorage.getItem('melki:near:' + key)); if (v && Date.now() - v.t < WEEK) return v.d } catch { /* storage unavailable */ }
  return null
}
function writeCache(key, d) {
  cache.set(key, d)
  try { localStorage.setItem('melki:near:' + key, JSON.stringify({ t: Date.now(), d })) } catch { /* storage full or blocked */ }
}

// Nearby amenities from OpenStreetMap (Overpass API): cached 7 days, gives up after ~10 s in total.
export async function nearbyAmenities(lat, lng) {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`
  const hit = readCache(key)
  if (hit) return hit
  const parts = Object.entries(AMEN_Q).map(([, f]) => `nwr${f}(around:2000,${lat},${lng});`).join('')
  const q = `[out:json][timeout:10];(${parts});out center 200;`
  for (const host of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 5000)
    try {
      const res = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal })
      if (res.ok) { const out = parseOverpass(await res.json(), lat, lng); writeCache(key, out); return out }
    } catch { /* try next mirror */ } finally { clearTimeout(timer) }
  }
  throw new Error('overpass unavailable')
}
