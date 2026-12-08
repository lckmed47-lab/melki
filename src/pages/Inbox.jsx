import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { title, dfmt } from '../lib/format.js'
import { Cover } from '../components/Media.jsx'
import { Empty, Loading } from '../components/UI.jsx'

export const CONV_COLS = '*, listing:listings(id, type, rooms, wilaya, commune, deal, price, photos, status, lat, lng, address), seeker:profiles!conversations_seeker_id_fkey(id, full_name), owner:profiles!conversations_owner_id_fkey(id, full_name, id_status)'

export default function Inbox() {
  const { t, lang, user } = useApp()
  const nav = useNavigate()
  const [list, setList] = useState(null)
  useEffect(() => {
    supabase.from('conversations').select(CONV_COLS).order('last_message_at', { ascending: false }).then(({ data }) => setList(data || []))
  }, [])
  return (
    <>
      <div className="bar"><h1>{t('msgs')}</h1></div>
      <div className="scr"><div className="pad"><div className="list">
        {list === null ? <Loading /> : list.length ? list.map((c) => {
          const other = c.seeker_id === user.id ? c.owner : c.seeker
          return (
            <button key={c.id} className="mini" onClick={() => nav('/chat/' + c.id)}>
              <div className="th"><Cover p={c.listing} /></div>
              <div className="tx"><b>{other?.full_name || '—'}</b>
                <span className="note" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title(c.listing, t, lang)}</span>
                <span className="note">{dfmt(c.last_message_at, t)}</span></div>
            </button>)
        }) : <Empty icon="chat">{t('noChats')}</Empty>}
      </div></div></div>
    </>
  )
}
