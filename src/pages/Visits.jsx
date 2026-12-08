import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { title, dfmt, initials } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { Loading, Empty } from '../components/UI.jsx'
import { getConversation } from './Listing.jsx'

const COLS = '*, listing:listings(id, type, rooms, wilaya, commune, deal, price, photos), seeker:profiles!visits_seeker_id_fkey(id, full_name)'

export default function Visits() {
  const { t, lang, user, fail } = useApp()
  const nav = useNavigate()
  const [list, setList] = useState(null)
  const load = () => supabase.from('visits').select(COLS).order('day', { ascending: true }).then(({ data }) => setList(data || []))
  useEffect(() => { load() }, [])
  const setStatus = async (v, s) => { const { error } = await supabase.from('visits').update({ status: s }).eq('id', v.id); if (error) fail(error); else load() }
  const chat = async (v) => { const c = await getConversation(v.listing_id, v.seeker_id); if (c) nav('/chat/' + c) }

  if (list === null) return <><div className="bar"><h1>{t('visits')}</h1></div><Loading /></>
  const received = list.filter((v) => v.owner_id === user.id), sent = list.filter((v) => v.seeker_id === user.id)
  const chip = (s) => <span className={`chip ${s === 'accepted' ? 'ok' : s === 'pending' ? 'info' : 'bad'}`}>{t(s === 'pending' ? 'waiting' : s)}</span>
  const when = (v) => <div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: 13, display: 'flex', gap: 4, alignItems: 'center' }}><Icon n="cal" s="sm" />{t('days')[new Date(v.day).getDay()]} {dfmt(v.day, t)} · {t(v.slot)}</div>
  return (
    <>
      <div className="bar"><h1>{t('visits')}</h1></div>
      <div className="scr"><div className="pad" style={{ display: 'grid', gap: 14 }}>
        {received.length > 0 && <h2 className="disp" style={{ margin: 0, fontSize: 19 }}>{t('visitReqs')}</h2>}
        {received.map((v) => (
          <div key={v.id} className="qrow">
            <div className="top"><span className="av">{initials(v.seeker?.full_name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}><b>{v.seeker?.full_name}</b><div className="note">{v.listing && title(v.listing, t, lang)}</div>{when(v)}{v.note && <div className="note">“{v.note}”</div>}</div></div>
            {v.status === 'pending'
              ? <div className="two"><button className="btn danger" onClick={() => setStatus(v, 'declined')}>{t('decline')}</button><button className="btn okb" onClick={() => setStatus(v, 'accepted')}><Icon n="check" s="sm" />{t('accept')}</button></div>
              : <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{chip(v.status)}<span style={{ flex: 1 }} /><button className="opt" onClick={() => chat(v)}><Icon n="chat" s="sm" /> {t('msgs')}</button></div>}
          </div>))}
        {sent.length > 0 && <h2 className="disp" style={{ margin: '6px 0 0', fontSize: 19 }}>{t('myVisits')}</h2>}
        {sent.map((v) => (
          <div key={v.id} className="qrow">
            <button className="top" style={{ textAlign: 'start' }} onClick={() => nav('/listing/' + v.listing_id)}>
              <div style={{ flex: 1, minWidth: 0 }}><b>{v.listing && title(v.listing, t, lang)}</b>{when(v)}</div></button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{chip(v.status)}<span style={{ flex: 1 }} />
              {v.status === 'pending' && <button className="opt" onClick={() => setStatus(v, 'cancelled')}>{t('cancel')}</button>}</div>
          </div>))}
        {!received.length && !sent.length && <Empty icon="cal">{t('noVisits')}</Empty>}
      </div></div>
    </>
  )
}
