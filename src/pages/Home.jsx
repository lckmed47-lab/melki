import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { WILAYAS } from '../lib/geo.js'
import { searchListings, loadFilters, saveFilters, DEFAULT_FILTERS } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Art } from '../components/Media.jsx'
import { ListingCard, CompareBar, Loading, Empty, SkeletonCards } from '../components/UI.jsx'

export default function Home() {
  const { t, lang, unread, user } = useApp()
  const nav = useNavigate()
  const [init] = useState(loadFilters)
  const [wil, setWil] = useState(init.wilaya === 'all' ? 'Sidi Bel Abbès' : init.wilaya)
  const [type, setType] = useState(init.type)
  const [deal, setDeal] = useState(init.deal)
  const [q, setQ] = useState('')
  const [list, setList] = useState(null)

  useEffect(() => {
    let live = true; setList(null)
    searchListings({ ...DEFAULT_FILTERS, wilaya: wil, type, deal }, '', 12)
      .then((d) => live && setList(d.sort((a, b) => (a.status === 'available' ? 0 : 1) - (b.status === 'available' ? 0 : 1) || b.views - a.views)))
      .catch(() => live && setList([]))
    return () => { live = false }
  }, [wil, type, deal])

  const goSearch = (extra = {}) => { saveFilters({ ...DEFAULT_FILTERS, wilaya: wil, type, deal, ...extra }); nav('/search' + (q ? '?q=' + encodeURIComponent(q) : '')) }

  return (
    <>
      <div className="scr">
        <header className="hdr">
          <div className="row">
            <label className="locbtn"><Icon n="pin" />
              <select aria-label={t('wilaya')} value={wil} onChange={(e) => setWil(e.target.value)}>
                {WILAYAS.map((w) => <option key={w.name} value={w.name}>{w[lang] || w.name}</option>)}
              </select><Icon n="down" s="sm" />
            </label>
            <button className="iconbtn" aria-label={t('alerts')} onClick={() => nav(user ? '/alerts' : '/auth?next=/alerts')}><Icon n="bell" />{unread > 0 && <span className="dot">{unread}</span>}</button>
          </div>
          <form className="searchbar" onSubmit={(e) => { e.preventDefault(); goSearch() }}>
            <Icon n="search" /><input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" />
            <button type="button" className="fbtn" aria-label={t('filters')} onClick={() => { saveFilters({ ...DEFAULT_FILTERS, wilaya: wil, type, deal }); nav('/search?filters=1') }}><Icon n="filter" s="sm" /></button>
          </form>
        </header>
        <div className="pad">
          <div className="cats">
            {[['all', 'grid', 'all'], ['apt', 'building', 'apts'], ['shop', 'store', 'shops'], ['villa', 'villa', 'villas']].map(([k, ic, l]) => (
              <button key={k} className="cat" aria-pressed={type === k} onClick={() => setType(k)}><Icon n={ic} s="lg" />{t(l)}</button>
            ))}
          </div>
          <div className="seg">{['sale', 'rent'].map((d) => <button key={d} aria-pressed={deal === d} onClick={() => setDeal(d)}>{t(d)}</button>)}</div>
          <div className="banner">
            <Art p={{ id: 2, type: 'apt' }} />
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${lang === 'ar' ? '270deg' : '90deg'},rgba(15,31,69,.92) 35%,rgba(15,31,69,0) 75%)` }} />
            <div className="bt"><b className="disp">{t('banner')}</b><button className="pillbtn" onClick={() => goSearch({ wilaya: 'all', verified: true })}>{t('discover')} <Icon n="chev" s="sm flip" /></button></div>
          </div>
          <div className="sec" style={{ marginTop: 20 }}><h2 className="disp">{t('popular')}</h2><button onClick={() => goSearch()}>{t('seeAll')} <Icon n="chev" s="sm flip" /></button></div>
          <div className="list">
            {list === null ? <SkeletonCards /> : list.length ? list.slice(0, 6).map((p) => <ListingCard key={p.id} p={p} />) : <Empty>{t('noRes')}</Empty>}
          </div>
          <p className="note" style={{ textAlign: 'center', marginTop: 18 }}>{t('install')}</p>
        </div>
      </div>
      <CompareBar />
    </>
  )
}
