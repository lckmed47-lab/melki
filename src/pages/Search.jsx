import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { WILAYAS, wilaya, wName } from '../lib/geo.js'
import { fmt, money, RENT_PERIODS } from '../lib/format.js'
import { searchListings, loadFilters, saveFilters, DEFAULT_FILTERS } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Bar, ListingCard, CompareBar, Sheet, Loading, Empty, SkeletonCards, Toggle, Opt } from '../components/UI.jsx'

export function FiltersForm({ f, setF }) {
  const { t, lang } = useApp()
  const up = (k, v) => setF({ ...f, [k]: v, ...(k === 'wilaya' ? { commune: 'all' } : {}), ...(k === 'deal' || k === 'rentPeriod' ? { budget: 0 } : {}) })
  const w = wilaya(f.wilaya)
  return (
    <>
      <div className="seg" style={{ margin: 0 }}>{['sale', 'rent'].map((d) => <button type="button" key={d} aria-pressed={f.deal === d} onClick={() => up('deal', d)}>{t(d)}</button>)}</div>
      {f.deal === 'rent' && <div className="fld"><span className="lbl">{t('rentPeriod')}</span><div className="opts">
        {['all', ...RENT_PERIODS].map((k) => <Opt key={k} on={(f.rentPeriod || 'all') === k} onClick={() => up('rentPeriod', k)}>{k === 'all' ? t('allPeriods') : t('p_' + k)}</Opt>)}</div></div>}
      <div className="two">
        <div className="fld"><label htmlFor="fw">{t('wilaya')}</label>
          <select id="fw" className="inp" value={f.wilaya} onChange={(e) => up('wilaya', e.target.value)}>
            <option value="all">{t('any')}</option>{WILAYAS.map((x) => <option key={x.name} value={x.name}>{x[lang] || x.name}</option>)}
          </select></div>
        <div className="fld"><label htmlFor="fc">{t('commune')}</label>
          <select id="fc" className="inp" disabled={!w} value={f.commune} onChange={(e) => up('commune', e.target.value)}>
            <option value="all">{t('anyC')}</option>{w && w.communes.map(([fr, ar]) => <option key={fr} value={fr}>{lang === 'ar' ? ar : fr}</option>)}
          </select></div>
      </div>
      <div className="fld"><span className="lbl">{t('type')}</span><div className="opts">
        {[['all', 'all'], ['apt', 'apts'], ['shop', 'shops'], ['villa', 'villas']].map(([k, l]) => <Opt key={k} on={f.type === k} onClick={() => up('type', k)}>{t(l)}</Opt>)}</div></div>
      {(f.deal === 'sale' || (f.rentPeriod && f.rentPeriod !== 'all')) && <div className="fld"><span className="lbl">{t('budget')}</span><div className="opts">
        <Opt on={!f.budget} onClick={() => up('budget', 0)}>{t('any')}</Opt>
        {(f.deal === 'sale' ? [8e6, 15e6, 25e6, 40e6, 70e6] : f.rentPeriod === 'day' ? [3000, 5000, 8000, 15000] : f.rentPeriod === 'year' ? [400000, 600000, 1e6, 1.8e6] : [30000, 50000, 80000, 150000]).map((v) => <Opt key={v} on={f.budget === v} onClick={() => up('budget', v)}>≤ {fmt(v)}</Opt>)}</div></div>}
      <div className="fld"><span className="lbl">{t('areaMin')}</span><div className="opts">
        {[0, 60, 90, 120, 200].map((v) => <Opt key={v} on={f.areaMin === v} onClick={() => up('areaMin', v)}>{v ? v + ' m²' : t('any')}</Opt>)}</div></div>
      <div className="fld"><span className="lbl">{t('roomsMin')}</span><div className="opts">
        {[0, 1, 2, 3, 4, 5].map((v) => <Opt key={v} on={f.roomsMin === v} onClick={() => up('roomsMin', v)}>{v ? v + '+' : t('any')}</Opt>)}</div></div>
      <div className="fld"><span className="lbl">{t('floorMax')}</span><div className="opts">
        {[[-1, t('any')], [0, t('ground')], [2, '≤ 2'], [4, '≤ 4'], [8, '≤ 8']].map(([v, l]) => <Opt key={v} on={f.floorMax === v} onClick={() => up('floorMax', v)}>{l}</Opt>)}</div></div>
      <div className="fld"><span className="lbl">{t('condition')}</span><div className="opts">
        {[['all', 'any'], ['ready', 'ready'], ['construction', 'construction']].map(([k, l]) => <Opt key={k} on={f.condition === k} onClick={() => up('condition', k)}>{t(l)}</Opt>)}</div></div>
      <div style={{ display: 'grid', gap: 8 }}>
        <Toggle on={f.elevator} onChange={(v) => up('elevator', v)}>{t('withElevator')}</Toggle>
        <Toggle on={f.garage} onChange={(v) => up('garage', v)}>{t('withGarage')}</Toggle>
        <Toggle on={f.facilities} onChange={(v) => up('facilities', v)}>{t('withFac')}</Toggle>
        <Toggle on={f.verified} onChange={(v) => up('verified', v)}>{t('verifiedOnly')}</Toggle>
      </div>
    </>
  )
}

export function filterSummary(f, t, lang) {
  return [t(f.deal), f.deal === 'rent' && f.rentPeriod && f.rentPeriod !== 'all' ? t('p_' + f.rentPeriod) : null, f.type !== 'all' ? t(f.type) : null, f.wilaya !== 'all' ? wName(f.wilaya, lang) : null, f.commune !== 'all' ? f.commune : null,
    f.roomsMin ? `${f.roomsMin}+ ${t('rooms')}` : null, f.areaMin ? `≥ ${f.areaMin} m²` : null, f.budget ? '≤ ' + money(f.budget, lang) : null,
    f.verified ? t('verified') : null, f.facilities ? t('facilities') : null].filter(Boolean)
}

export default function Search() {
  const { t, lang, user, toast, fail } = useApp()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [f, setF] = useState(loadFilters)
  const [draft, setDraft] = useState(null)
  const [list, setList] = useState(null)
  const text = sp.get('q') || ''

  useEffect(() => { if (sp.get('filters')) setDraft(loadFilters()) }, [sp])
  useEffect(() => {
    let live = true; setList(null); saveFilters(f)
    searchListings(f, text).then((d) => live && setList(d)).catch((e) => { fail(e); live && setList([]) })
    return () => { live = false }
  }, [f, text, fail])

  const saveAlert = async (filters) => {
    if (!user) return nav('/auth?next=/search')
    const { error } = await supabase.from('saved_searches').insert({ user_id: user.id, filters })
    if (error) fail(error); else { toast(t('alertSaved')); setDraft(null) }
  }

  return (
    <>
      <Bar title={t(f.deal)} right={<button className="iconbtn" aria-label={t('filters')} onClick={() => setDraft(f)}><Icon n="filter" /></button>} />
      <div className="scr"><div className="pad">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <b className="num">{list ? t('results', { n: list.length }) : t('loading')}</b>
          {text && <span className="chip deal">“{text}”</span>}
          {filterSummary(f, t, lang).slice(1).map((c) => <span key={c} className="chip deal">{c}</span>)}
          <span style={{ flex: 1 }} />
          <button className="btn ghost" style={{ padding: '8px 12px', fontSize: 13 }} onClick={() => saveAlert(f)}><Icon n="bell" s="sm" />{t('saveAlert')}</button>
        </div>
        <div className="list">{list === null ? <SkeletonCards /> : list.length ? list.map((p) => <ListingCard key={p.id} p={p} />) : <Empty>{t('noRes')}</Empty>}</div>
      </div></div>
      <CompareBar />
      {draft && (
        <Sheet onClose={() => setDraft(null)}>
          <h3>{t('filters')}</h3>
          <FiltersForm f={draft} setF={setDraft} />
          <div className="two">
            <button className="btn ghost" onClick={() => setDraft({ ...DEFAULT_FILTERS, deal: draft.deal })}>{t('reset')}</button>
            <button className="btn pri" onClick={() => { setF(draft); setDraft(null) }}>{t('show')}</button>
          </div>
          <button className="btn sec wide" onClick={() => { setF(draft); saveAlert(draft) }}><Icon n="bell" s="sm" />{t('saveAlert')}</button>
        </Sheet>
      )}
    </>
  )
}
