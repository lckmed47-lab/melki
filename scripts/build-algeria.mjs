// Builds src/lib/algeria.json: 58 wilayas with Arabic/French names, map centre and communes.
// Source of communes: github.com/othmanus/algeria-cities (json/algeria_cities.json), saved in scripts/data/.
// Run: node scripts/build-algeria.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const cities = JSON.parse(readFileSync(new URL('./data/algeria_cities.json', import.meta.url), 'utf8'))

// Wilaya capital coordinates (approximate city centres)
const CENTRES = {
  '01': [27.874, -0.294], '02': [36.165, 1.334], '03': [33.8, 2.865], '04': [35.877, 7.113], '05': [35.556, 6.174],
  '06': [36.751, 5.056], '07': [34.851, 5.728], '08': [31.617, -2.216], '09': [36.47, 2.828], '10': [36.375, 3.902],
  '11': [22.785, 5.523], '12': [35.404, 8.124], '13': [34.878, -1.315], '14': [35.371, 1.317], '15': [36.712, 4.046],
  '16': [36.754, 3.059], '17': [34.673, 3.263], '18': [36.821, 5.766], '19': [36.19, 5.414], '20': [34.83, 0.152],
  '21': [36.876, 6.907], '22': [35.19, -0.631], '23': [36.9, 7.766], '24': [36.462, 7.426], '25': [36.365, 6.615],
  '26': [36.264, 2.754], '27': [35.931, 0.089], '28': [35.706, 4.542], '29': [35.397, 0.14], '30': [31.949, 5.325],
  '31': [35.697, -0.634], '32': [33.683, 1.02], '33': [26.483, 8.467], '34': [36.073, 4.761], '35': [36.766, 3.477],
  '36': [36.767, 8.314], '37': [27.674, -8.148], '38': [35.607, 1.811], '39': [33.368, 6.867], '40': [35.436, 7.143],
  '41': [36.286, 7.951], '42': [36.589, 2.447], '43': [36.45, 6.264], '44': [36.264, 1.968], '45': [33.267, -0.313],
  '46': [35.297, -1.14], '47': [32.49, 3.673], '48': [35.737, 0.556], '49': [29.263, 0.241], '50': [21.329, 0.947],
  '51': [34.415, 5.064], '52': [30.131, -2.167], '53': [27.197, 2.483], '54': [19.567, 5.769], '55': [33.106, 6.067],
  '56': [24.554, 9.484], '57': [33.95, 5.924], '58': [30.583, 2.88],
}
// Neighbourhood names already used by existing listings: kept so old data still resolves.
const EXTRA = {
  '16': [['Hydra', 'حيدرة'], ['Bab Ezzouar', 'باب الزوار'], ['Chéraga', 'الشراقة'], ['Kouba', 'القبة'], ['Bir Mourad Raïs', 'بئر مراد رايس'], ['Dely Ibrahim', 'دالي إبراهيم'], ['El Biar', 'الأبيار']],
  '31': [['Bir El Djir', 'بئر الجير'], ['Es Senia', 'السانية'], ['Akid Lotfi', 'العقيد لطفي'], ['Canastel', 'كاناستال'], ['Arzew', 'أرزيو']],
  '22': [['Centre-ville', 'وسط المدينة'], ['Sidi Djillali', 'سيدي الجيلالي'], ['Rocher', 'الروشي'], ['Benhamouda', 'بن حمودة'], ['Sidi Lahcen', 'سيدي لحسن']],
  '25': [['Ali Mendjeli', 'علي منجلي'], ['Sidi Mabrouk', 'سيدي مبروك'], ['El Khroub', 'الخروب']],
  '13': [['Imama', 'إمامة'], ['Kiffane', 'الكيفان'], ['Mansourah', 'المنصورة']],
  '09': [['Ouled Yaïch', 'أولاد يعيش'], ['Boufarik', 'بوفاريك'], ['Centre', 'وسط المدينة']],
}
const EN = { '16': 'Algiers' }

const byCode = {}
for (const c of cities) {
  const code = c.wilaya_code
  const w = (byCode[code] ||= { code, name: c.wilaya_name_ascii.trim(), ar: c.wilaya_name.trim(), communes: new Map() })
  w.communes.set(c.commune_name_ascii.trim(), c.commune_name.trim())
}
const out = Object.values(byCode).sort((a, b) => a.code.localeCompare(b.code)).map((w) => {
  for (const [fr, ar] of EXTRA[w.code] || []) if (!w.communes.has(fr)) w.communes.set(fr, ar)
  const [lat, lng] = CENTRES[w.code]
  return {
    code: w.code, name: w.name, ar: w.ar, en: EN[w.code] || w.name, lat, lng,
    communes: [...w.communes.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr')),
  }
})
writeFileSync(new URL('../src/lib/algeria.json', import.meta.url), JSON.stringify(out))
console.log(`${out.length} wilayas, ${out.reduce((n, w) => n + w.communes.length, 0)} communes`)
