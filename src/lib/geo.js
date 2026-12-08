// Wilayas covered at launch, with map centers and communes (FR key → AR label).
// The French name is the value stored in the database.
export const WILAYAS = [
  { name: 'Alger', ar: 'الجزائر', en: 'Algiers', lat: 36.7538, lng: 3.0588,
    communes: [['Hydra', 'حيدرة'], ['Bab Ezzouar', 'باب الزوار'], ['Chéraga', 'الشراقة'], ['Kouba', 'القبة'], ['Bir Mourad Raïs', 'بئر مراد رايس'], ['Dely Ibrahim', 'دالي إبراهيم'], ['El Biar', 'الأبيار']] },
  { name: 'Oran', ar: 'وهران', en: 'Oran', lat: 35.6971, lng: -0.6337,
    communes: [['Bir El Djir', 'بئر الجير'], ['Es Senia', 'السانية'], ['Akid Lotfi', 'العقيد لطفي'], ['Canastel', 'كاناستال'], ['Arzew', 'أرزيو']] },
  { name: 'Sidi Bel Abbès', ar: 'سيدي بلعباس', en: 'Sidi Bel Abbès', lat: 35.1899, lng: -0.6308,
    communes: [['Centre-ville', 'وسط المدينة'], ['Sidi Djillali', 'سيدي الجيلالي'], ['Rocher', 'الروشي'], ['Benhamouda', 'بن حمودة'], ['Sidi Lahcen', 'سيدي لحسن']] },
  { name: 'Constantine', ar: 'قسنطينة', en: 'Constantine', lat: 36.365, lng: 6.6147,
    communes: [['Ali Mendjeli', 'علي منجلي'], ['Sidi Mabrouk', 'سيدي مبروك'], ['El Khroub', 'الخروب']] },
  { name: 'Tlemcen', ar: 'تلمسان', en: 'Tlemcen', lat: 34.8783, lng: -1.315,
    communes: [['Imama', 'إمامة'], ['Kiffane', 'الكيفان'], ['Mansourah', 'المنصورة']] },
  { name: 'Blida', ar: 'البليدة', en: 'Blida', lat: 36.47, lng: 2.8277,
    communes: [['Ouled Yaïch', 'أولاد يعيش'], ['Boufarik', 'بوفاريك'], ['Centre', 'وسط المدينة']] },
]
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
export async function nearbyAmenities(lat, lng) {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`
  if (cache.has(key)) return cache.get(key)
  const parts = Object.entries(AMEN_Q).map(([, f]) => `nwr${f}(around:2000,${lat},${lng});`).join('')
  const q = `[out:json][timeout:20];(${parts});out center 200;`
  let json = null
  for (const host of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 9000)
    try {
      const res = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal })
      if (res.ok) { json = await res.json(); break }
    } catch { /* try next mirror */ } finally { clearTimeout(timer) }
  }
  if (!json) throw new Error('overpass unavailable')
  const out = {}
  for (const el of json.elements || []) {
    const p = el.type === 'node' ? { lat: el.lat, lng: el.lon } : el.center ? { lat: el.center.lat, lng: el.center.lon } : null
    if (!p) continue
    const tg = el.tags || {}
    let k = null
    if (/school|kindergarten/.test(tg.amenity || '')) k = 'school'
    else if (/university|college/.test(tg.amenity || '')) k = 'uni'
    else if (/hospital|clinic/.test(tg.amenity || '')) k = 'hospital'
    else if (tg.public_transport) k = 'transport'
    else if (tg.shop) k = 'market'
    if (!k) continue
    const d = distanceM({ lat, lng }, p)
    if (!out[k] || d < out[k].d) out[k] = { d, name: tg['name:' + 'fr'] || tg.name || '', ...p }
  }
  cache.set(key, out)
  return out
}
