import { supabase } from './supabase.js'

export const LISTING_COLS = '*, owner:profiles!listings_owner_id_fkey(id, full_name, id_status, created_at)'
export const DEFAULT_FILTERS = { wilaya: 'all', commune: 'all', deal: 'sale', rentPeriod: 'all', type: 'all', budget: 0, areaMin: 0, roomsMin: 0, floorMax: -1, elevator: false, garage: false, condition: 'all', facilities: false, verified: false }

export function loadFilters() {
  try { return { ...DEFAULT_FILTERS, ...JSON.parse(sessionStorage.getItem('melki:filters') || '{}') } } catch { return { ...DEFAULT_FILTERS } }
}
export function saveFilters(f) { try { sessionStorage.setItem('melki:filters', JSON.stringify(f)) } catch { /* ignore */ } }

export async function searchListings(f, text = '', limit = 60) {
  let q = supabase.from('listings').select(LISTING_COLS).in('status', ['available', 'rented', 'sold'])
  if (f.wilaya && f.wilaya !== 'all') q = q.eq('wilaya', f.wilaya)
  if (f.commune && f.commune !== 'all') q = q.eq('commune', f.commune)
  if (f.deal) q = q.eq('deal', f.deal)
  if (f.deal === 'rent' && f.rentPeriod && f.rentPeriod !== 'all') q = q.eq('rent_period', f.rentPeriod)
  if (f.type && f.type !== 'all') q = q.eq('type', f.type)
  if (f.budget && (f.deal !== 'rent' || (f.rentPeriod && f.rentPeriod !== 'all'))) q = q.lte('price', f.budget)
  if (f.areaMin) q = q.gte('area', f.areaMin)
  if (f.roomsMin) q = q.gte('rooms', f.roomsMin)
  if (f.floorMax >= 0) q = q.lte('floor', f.floorMax)
  if (f.elevator) q = q.eq('elevator', true)
  if (f.garage) q = q.eq('garage', true)
  if (f.condition && f.condition !== 'all') q = q.eq('condition', f.condition)
  if (f.facilities) q = q.eq('facilities', true)
  if (f.verified) q = q.eq('verified', true)
  const s = text.trim().replace(/[%,()]/g, ' ')
  if (s) q = q.or(`commune.ilike.%${s}%,wilaya.ilike.%${s}%,address.ilike.%${s}%,description.ilike.%${s}%`)
  const { data, error } = await q.order('status', { ascending: true }).order('created_at', { ascending: false }).limit(limit)
  if (error) throw error
  // available first
  return (data || []).sort((a, b) => (a.status === 'available' ? 0 : 1) - (b.status === 'available' ? 0 : 1))
}

export async function estimateFor(p, excludeId = null) {
  const { data, error } = await supabase.rpc('price_estimate', {
    p_wilaya: p.wilaya, p_type: p.type, p_deal: p.deal, p_area: Number(p.area) || 1,
    p_condition: p.condition, p_floor: Number(p.floor) || 0, p_elevator: !!p.elevator, p_garage: !!p.garage,
    p_docs: p.docs || {}, p_exclude: excludeId, p_period: p.deal === 'rent' ? p.rent_period || 'month' : 'month',
  })
  if (error) throw error
  return data
}
