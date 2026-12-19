import { wName, cName } from './geo.js'

export const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/ | |,/g, ' ')
export const cur = (lang) => (lang === 'ar' ? 'دج' : 'DA')
export const money = (n, lang) => `${fmt(n)} ${cur(lang)}`
export const centimes = (p, t) => (p.deal === 'sale' ? `≈ ${fmt(p.price / 10000)} ${t('centimes')}` : '')
export const title = (p, t, lang) =>
  `${t(p.type)}${p.type === 'apt' && p.rooms ? ' F' + (p.rooms + 1) : ''} ${t('in')} ${cName(p.wilaya, p.commune, lang) || wName(p.wilaya, lang)}`
export const place = (p, lang) => [cName(p.wilaya, p.commune, lang), wName(p.wilaya, lang)].filter(Boolean).join(', ')
export const dfmt = (d, t) => { d = new Date(d); return `${d.getDate()} ${t('months')[d.getMonth()]} ${d.getFullYear()}` }
export const legal = (d = {}) => (d.livret || d.acte ? 'ok' : d.seing ? 'bad' : 'warn')
export const DOC_KEYS = ['livret', 'acte', 'permis', 'conf', 'seing']
export const statusCls = (s) => (s === 'available' ? 'ok' : s === 'pending' ? 'info' : s === 'rejected' ? 'bad' : 'warn')
export const priceVerdict = (p, e) => (!e ? null : p.price < e.lo ? 'below' : p.price > e.hi ? 'above' : 'within')
export const verdictCls = (v) => (v === 'within' ? 'ok' : v === 'above' ? 'warn' : 'info')
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?'
export const dist = (m) => (m == null ? null : m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m')
export const isoDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }

// rent can be per day, per month or per year; sale has no period
export const RENT_PERIODS = ['day', 'month', 'year']
export const periodKey = (p) => (p.deal === 'rent' ? { day: 'perDay', year: 'perYear' }[p.rent_period] || 'perMonth' : null)
