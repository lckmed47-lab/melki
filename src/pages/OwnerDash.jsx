import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { fmt, title } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { Cover } from '../components/Media.jsx'
import { Price, StatusChip, Loading, Empty } from '../components/UI.jsx'
import { IdentityBox } from './Profile.jsx'

export default function OwnerDash() {
  const { t, lang, user, toast, fail } = useApp()
  const nav = useNavigate()
  const [list, setList] = useState(null)
  const [reqs, setReqs] = useState(0)
  const [confirm, setConfirm] = useState(null)

  const load = () => {
    supabase.from('listings').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).then(({ data }) => setList(data || []))
    supabase.from('visits').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('status', 'pending').then(({ count }) => setReqs(count || 0))
  }
  useEffect(load, [user.id])

  const setStatus = async (p, s) => {
    const { error } = await supabase.from('listings').update({ status: s }).eq('id', p.id)
    if (error) fail(error); else { toast(t('ev_status', { s: t(s) })); load() }
  }
  const del = async (id) => {
    const { error } = await supabase.from('listings').delete().eq('id', id)
    if (error) fail(error); else { toast(t('deleted')); setConfirm(null); load() }
  }
  return (
    <>
      <header className="hdr"><div className="row">
        <span><small style={{ color: 'var(--beige)' }}>{t('ownerSpace')}</small><br /><b className="disp" style={{ fontSize: 22 }}>{t('myListings')}</b></span>
        <button className="iconbtn" aria-label={t('publish')} onClick={() => nav('/owner/new')}><Icon n="plus" /></button>
      </div></header>
      <div className="scr"><div className="pad" style={{ display: 'grid', gap: 16 }}>
        {list === null ? <Loading /> : <>
          <div className="stats">
            <div className="stat"><b className="num">{list.filter((p) => p.status === 'available').length}</b><small>{t('active')}</small></div>
            <div className="stat"><b className="num">{fmt(list.reduce((a, p) => a + p.views, 0))}</b><small>{t('views')}</small></div>
            <button className="stat" style={{ textAlign: 'start' }} onClick={() => nav('/visits')}><b className="num">{reqs}</b><small>{t('visitReqs')}</small></button>
          </div>
          <IdentityBox />
          {list.length === 0 && <Empty icon="key">{t('noListings')}<button className="btn pri" onClick={() => nav('/owner/new')}><Icon n="plus" s="sm" />{t('newListing')}</button></Empty>}
          {list.map((p) => (
            <div key={p.id} className="qrow">
              <div className="top">
                <div className="th"><Cover p={p} /></div>
                <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 3 }}>
                  <b style={{ fontSize: 14 }}>{title(p, t, lang)}</b>
                  <span className="price num" style={{ fontSize: 15 }}><Price p={p} /></span>
                  <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><StatusChip s={p.status} />{p.verified && <span className="chip ver"><Icon n="shield" s="sm" />{t('verified')}</span>}<span className="chip deal num"><Icon n="eye" s="sm" />{p.views}</span></span>
                </div>
              </div>
              {p.status === 'rejected' && p.reject_reason && <div className="err">{p.reject_reason}</div>}
              {['available', 'rented', 'sold'].includes(p.status) && (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="lbl">{t('changeStatus')}</span>
                  {['available', p.deal === 'sale' ? 'sold' : 'rented'].map((s) => <button key={s} className="opt" aria-pressed={p.status === s} onClick={() => setStatus(p, s)}>{t(s)}</button>)}
                </div>)}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="opt" onClick={() => nav('/listing/' + p.id)}><Icon n="eye" s="sm" /> {t('see')}</button>
                <button className="opt" onClick={() => nav('/owner/edit/' + p.id)}><Icon n="edit" s="sm" /> {t('edit')}</button>
                {confirm === p.id
                  ? <><button className="btn danger" style={{ padding: '6px 10px' }} onClick={() => del(p.id)}>{t('yesDelete')}</button><button className="opt" onClick={() => setConfirm(null)}>{t('cancel')}</button></>
                  : <button className="opt" onClick={() => setConfirm(p.id)}><Icon n="trash" s="sm" /> {t('delete')}</button>}
              </div>
              {confirm === p.id && <div className="note">{t('confirmDelete')}</div>}
            </div>))}
        </>}
      </div></div>
    </>
  )
}
