import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { fmt, title, place, legal, DOC_KEYS, priceVerdict, verdictCls } from '../lib/format.js'
import { LISTING_COLS, estimateFor } from '../lib/query.js'
import Icon from '../components/Icon.jsx'
import { Cover } from '../components/Media.jsx'
import { Bar, Price, Empty, Loading } from '../components/UI.jsx'

export default function Compare() {
  const { t, lang, compare, clearCompare } = useApp()
  const nav = useNavigate()
  const [ps, setPs] = useState(null)
  const [est, setEst] = useState({})
  useEffect(() => {
    if (compare.length < 2) { setPs([]); return }
    supabase.from('listings').select(LISTING_COLS).in('id', compare).then(({ data }) => {
      const list = compare.map((id) => (data || []).find((x) => x.id === id)).filter(Boolean)
      setPs(list)
      list.forEach((p) => estimateFor(p, p.id).then((e) => setEst((s) => ({ ...s, [p.id]: e }))).catch(() => {}))
    })
  }, [compare])
  if (ps === null) return <Loading />
  if (ps.length < 2) return <><Bar title={t('compareTitle')} /><div className="scr"><Empty icon="cmp">{t('compareHint')}</Empty></div></>
  const pm2 = (p) => p.price / p.area
  const minPm2 = Math.min(...ps.map(pm2)), maxA = Math.max(...ps.map((p) => p.area))
  const row = (h, f) => <tr><th>{h}</th>{ps.map((p) => <td key={p.id}>{f(p)}</td>)}</tr>
  return (
    <>
      <Bar title={t('compareTitle')} right={<button className="iconbtn" aria-label={t('clear')} onClick={() => { clearCompare(); nav(-1) }}><Icon n="x" /></button>} />
      <div className="scr"><div className="pad"><div style={{ overflowX: 'auto' }}><table className="cmpt"><tbody>
        <tr><th /> {ps.map((p) => <td key={p.id} className="th"><button onClick={() => nav('/listing/' + p.id)} style={{ width: '100%', height: 58, borderRadius: 10, overflow: 'hidden', display: 'block' }}><Cover p={p} /></button></td>)}</tr>
        {row(t('type'), (p) => title(p, t, lang))}
        {row(t('listed'), (p) => <span className="num"><Price p={p} /></span>)}
        {row(t('pricePerM2'), (p) => <span className={`num ${pm2(p) === minPm2 ? 'best' : ''}`}>{fmt(pm2(p))}</span>)}
        {row(t('area'), (p) => <span className={`num ${p.area === maxA ? 'best' : ''}`}>{p.area} m²</span>)}
        {row(t('rooms'), (p) => p.rooms || '—')}
        {row(t('location'), (p) => place(p, lang))}
        {row(t('floor'), (p) => (p.type === 'apt' ? (p.floor || t('ground')) + (p.elevator ? ' · ' + t('elevator') : '') : '—'))}
        {row(t('state'), (p) => <>{t(p.condition)}{p.facilities && <><br /><span className="chip info">{t('facilities')}</span></>}</>)}
        {row(t('docs'), (p) => { const l = legal(p.docs); return <><span className={`chip ${l === 'ok' ? 'ok' : l === 'bad' ? 'bad' : 'warn'}`}>{t('v_' + l)}</span><br /><small className="note">{DOC_KEYS.filter((k) => p.docs?.[k]).map((k) => t('d_' + k)).join(' · ') || '—'}</small></> })}
        {row(t('estimate'), (p) => { const v = priceVerdict(p, est[p.id]); return v ? <span className={`chip ${verdictCls(v)}`}>{t(v)}</span> : '…' })}
        {row(t('verified'), (p) => (p.verified ? <span className="chip ver"><Icon n="shield" s="sm" /></span> : '—'))}
      </tbody></table></div></div></div>
    </>
  )
}
