import { describe, it, expect } from 'vitest'
import { WILAYAS, wilaya, wName, cName, distanceM } from './geo.js'

describe('wilayas', () => {
  it('has all 58 wilayas with unique codes', () => {
    expect(WILAYAS).toHaveLength(58)
    expect(new Set(WILAYAS.map((w) => w.code)).size).toBe(58)
  })
  it('every wilaya has a centre inside Algeria and at least one commune', () => {
    for (const w of WILAYAS) {
      expect(w.lat, w.name).toBeGreaterThan(18.9); expect(w.lat, w.name).toBeLessThan(37.2)
      expect(w.lng, w.name).toBeGreaterThan(-8.7); expect(w.lng, w.name).toBeLessThan(12)
      expect(w.communes.length, w.name).toBeGreaterThan(0)
      expect(w.ar, w.name).toBeTruthy()
    }
  })
  it('keeps the names already stored in the database', () => {
    for (const n of ['Alger', 'Oran', 'Sidi Bel Abbès', 'Constantine', 'Tlemcen', 'Blida']) expect(wilaya(n), n).toBeTruthy()
    expect(wilaya('Sidi Bel Abbès').communes.some(([fr]) => fr === 'Rocher')).toBe(true)
    expect(cName('Sidi Bel Abbès', 'Rocher', 'ar')).toBe('الروشي')
    expect(wName('Alger', 'en')).toBe('Algiers')
    expect(wName('Alger', 'ar')).toBe('الجزائر')
  })
  it('measures distances on the sphere', () => {
    const d = distanceM({ lat: 36.754, lng: 3.059 }, { lat: 35.697, lng: -0.634 })
    expect(d / 1000).toBeGreaterThan(340); expect(d / 1000).toBeLessThan(360)
  })
})

import { parseOverpass } from './geo.js'
describe('parseOverpass', () => {
  it('keeps the nearest amenity per category and ignores unknown tags', () => {
    const json = { elements: [
      { type: 'node', lat: 35.19, lon: -0.63, tags: { amenity: 'school', name: 'Far' } },
      { type: 'node', lat: 35.1901, lon: -0.6301, tags: { amenity: 'school', name: 'Near' } },
      { type: 'way', center: { lat: 35.191, lon: -0.631 }, tags: { amenity: 'hospital' } },
      { type: 'node', lat: 35.19, lon: -0.63, tags: { leisure: 'park' } },
      { type: 'node', tags: { shop: 'bakery' } },
    ] }
    const out = parseOverpass(json, 35.1901, -0.6301)
    expect(out.school.name).toBe('Near')
    expect(out.school.d).toBeLessThan(1)
    expect(out.hospital.d).toBeGreaterThan(50)
    expect(out.market).toBeUndefined()
    expect(Object.keys(out).sort()).toEqual(['hospital', 'school'])
  })
  it('handles an empty or broken response', () => {
    expect(parseOverpass({}, 0, 0)).toEqual({})
    expect(parseOverpass(null, 0, 0)).toEqual({})
  })
})
