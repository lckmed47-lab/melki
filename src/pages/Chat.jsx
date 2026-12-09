import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { title, place, dfmt, initials } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { Cover } from '../components/Media.jsx'
import { Price, Loading } from '../components/UI.jsx'
import { CONV_COLS } from './Inbox.jsx'

export default function Chat() {
  const { id } = useParams()
  const { t, lang, user, fail } = useApp()
  const nav = useNavigate()
  const [conv, setConv] = useState(undefined)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef()

  useEffect(() => {
    let live = true
    setConv(undefined); setMsgs([])
    supabase.from('conversations').select(CONV_COLS).eq('id', id).maybeSingle().then(({ data }) => live && setConv(data))
    // merge history with any realtime message that arrived first
    supabase.from('messages').select('*').eq('conversation_id', id).order('created_at').then(({ data }) => live && setMsgs((cur) => {
      const seen = new Set((data || []).map((m) => m.id))
      return [...(data || []), ...cur.filter((m) => !seen.has(m.id))]
    }))
    const ch = supabase.channel('chat-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` },
        (payload) => setMsgs((m) => (m.some((x) => x.id === payload.new.id) ? m : [...m, payload.new])))
      .subscribe()
    return () => { live = false; supabase.removeChannel(ch) }
  }, [id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs])

  const send = async (kind = 'text', body = text, data = {}) => {
    if (sending || (kind === 'text' && !body.trim())) return
    setSending(true)
    try {
      const { data: row, error } = await supabase.from('messages').insert({ conversation_id: Number(id), sender_id: user.id, kind, body: body.trim(), data }).select().single()
      if (error) return fail(error)
      setMsgs((m) => (m.some((x) => x.id === row.id) ? m : [...m, row])); if (kind === 'text') setText('')
    } finally { setSending(false) }
  }

  if (conv === undefined) return <Loading />
  if (!conv || !conv.listing) return <Navigate to="/inbox" replace />
  const p = conv.listing, other = conv.seeker_id === user.id ? conv.owner : conv.seeker
  const tm = (d) => new Date(d).toTimeString().slice(0, 5)
  return (
    <>
      <div className="bar">
        <button className="iconbtn" aria-label={t('back')} onClick={() => nav(-1)}><Icon n="back" s="flip" /></button>
        <span className="av" style={{ width: 36, height: 36, background: 'var(--beige)', color: 'var(--navy)' }}>{initials(other?.full_name)}</span>
        <h1 style={{ fontSize: 16 }}>{other?.full_name}{other?.id_status === 'verified' && <span style={{ color: 'var(--gold)' }}> <Icon n="shield" s="sm" /></span>}</h1>
      </div>
      <button className="ctxbar" onClick={() => nav('/listing/' + p.id)} style={{ textAlign: 'start' }}>
        <div className="th"><Cover p={p} /></div>
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13 }}>{title(p, t, lang)}</b><div className="price num" style={{ fontSize: 14 }}><Price p={p} /></div></div>
        <Icon n="chev" s="flip" />
      </button>
      <div className="scr"><div className="msgs">
        {msgs.map((m) => {
          const me = m.sender_id === user.id
          if (m.kind === 'visit') return <div key={m.id} className="bub sys"><Icon n="cal" s="sm" /> {t('reqVisit')} · {t('days')[new Date(m.data.day).getDay()]} {dfmt(m.data.day, t)} · {t(m.data.slot)}{m.body ? <><br />{m.body}</> : null}</div>
          if (m.kind === 'location') return (
            <a key={m.id} className={`bub ${me ? 'me' : 'them'}`} href={`https://www.google.com/maps/search/?api=1&query=${m.data.lat},${m.data.lng}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
              <span className="locc"><Icon n="pin" />{t('shareLoc')}</span>{m.body}<small>{t('openMap')} · {tm(m.created_at)}</small></a>)
          return <div key={m.id} className={`bub ${me ? 'me' : 'them'}`} style={{ whiteSpace: 'pre-wrap' }}>{m.body}<small>{tm(m.created_at)}</small></div>
        })}
        <div ref={end} />
      </div></div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send() }}>
        {p.lat != null && <button type="button" className="iconbtn" aria-label={t('shareLoc')} onClick={() => send('location', place(p, lang) + (p.address ? ' · ' + p.address : ''), { lat: p.lat, lng: p.lng })}><Icon n="pin" /></button>}
        <input placeholder={t('typeMsg')} aria-label={t('typeMsg')} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="iconbtn go" aria-label="send" disabled={sending}><Icon n="send" s="flip" /></button>
      </form>
    </>
  )
}
