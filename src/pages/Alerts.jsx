import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { money, dfmt, title } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { Bar, Loading } from '../components/UI.jsx'
import { filterSummary } from './Search.jsx'

const ICON = { new_match: 'spark', status_change: 'heart', price_change: 'tag', visit_request: 'cal', visit_answer: 'cal', approved: 'shield', rejected: 'x', message: 'chat', id_verified: 'id', id_rejected: 'id' }

export function notifText(n, t, lang) {
  const p = n.listing
  const tt = p ? title(p, t, lang) : ''
  const d = n.data?.day ? dfmt(n.data.day, t) + ' · ' + t(n.data.slot) : ''
  switch (n.kind) {
    case 'status_change': return t('n_status_change', { t: tt, s: t(n.data.status) })
    case 'price_change': return t('n_price_change', { t: tt, p: money(n.data.to, lang) })
    case 'visit_answer': return t(n.data.status === 'accepted' ? 'n_visit_answer_accepted' : 'n_visit_answer_declined', { t: tt, d })
    case 'visit_request': return t('n_visit_request', { t: tt, d })
    case 'rejected': return t('n_rejected', { t: tt, r: n.data?.reason || '' })
    default: return t('n_' + n.kind, { t: tt })
  }
}

export default function Alerts() {
  const { t, lang, user, refreshUnread, fail } = useApp()
  const nav = useNavigate()
  const [notifs, setNotifs] = useState(null)
  const [searches, setSearches] = useState([])

  useEffect(() => {
    supabase.from('notifications').select('*, listing:listings(id, type, rooms, wilaya, commune, deal, price)').order('created_at', { ascending: false }).limit(80)
      .then(async ({ data }) => {
        setNotifs(data || [])
        if ((data || []).some((n) => !n.read)) { await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false); refreshUnread() }
      })
    supabase.from('saved_searches').select('*').order('created_at', { ascending: false }).then(({ data }) => setSearches(data || []))
  }, [user.id, refreshUnread])

  const open = (n) => {
    if (n.kind === 'message' && n.data?.conversation_id) nav('/chat/' + n.data.conversation_id)
    else if (n.kind === 'visit_request') nav('/visits')
    else if (n.listing_id) nav('/listing/' + n.listing_id)
  }
  const del = async (id) => { const { error } = await supabase.from('saved_searches').delete().eq('id', id); if (error) fail(error); else setSearches((cur) => cur.filter((s) => s.id !== id)) }

  return (
    <>
      <Bar title={t('alerts')} />
      <div className="scr"><div className="pad" style={{ display: 'grid', gap: 16 }}>
        <div className="box"><h3><Icon n="bell" />{t('notifs')}</h3>
          {notifs === null ? <Loading /> : notifs.length ? notifs.map((n) => (
            <button key={n.id} className="doc" style={{ gridTemplateColumns: 'auto 1fr' }} onClick={() => open(n)}>
              <span className={`st ${n.read ? 'n' : 'y'}`}><Icon n={ICON[n.kind] || 'bell'} s="sm" /></span>
              <span><b style={{ fontWeight: n.read ? 500 : 700, fontSize: 13.5 }}>{notifText(n, t, lang)}</b><small>{dfmt(n.created_at, t)}</small></span>
            </button>)) : <p>{t('noNotifs')}</p>}
        </div>
        <div className="box"><h3><Icon n="search" />{t('myAlerts')}</h3>
          {searches.length ? searches.map((s) => (
            <div key={s.id} className="doc" style={{ gridTemplateColumns: '1fr auto' }}>
              <span><b style={{ fontSize: 13.5 }}>{filterSummary({ wilaya: 'all', commune: 'all', type: 'all', ...s.filters }, t, lang).join(' · ')}</b><small>{dfmt(s.created_at, t)}</small></span>
              <button className="btn danger" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => del(s.id)}>{t('del')}</button>
            </div>)) : <p>{t('noAlerts')}</p>}
        </div>
      </div></div>
    </>
  )
}
