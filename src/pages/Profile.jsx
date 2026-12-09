import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase, uploadFile } from '../lib/supabase.js'
import { initials } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { LANGS } from './Welcome.jsx'

export function IdentityBox() {
  const { t, profile, user, refreshProfile, fail } = useApp()
  const [busy, setBusy] = useState(false)
  if (!profile) return null
  if (profile.id_status === 'verified') return <div className="okmsg" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon n="shield" />{t('idOkT')}</div>
  const onFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return
    setBusy(true)
    try {
      const path = await uploadFile('identity', user.id, f, 'id-')
      const { error } = await supabase.from('profiles').update({ id_doc_path: path, id_status: 'pending' }).eq('id', user.id)
      if (error) throw error
      await refreshProfile()
    } catch (err) { fail(err) }
    setBusy(false)
  }
  return (
    <div className="box" style={{ borderColor: 'var(--gold)' }}>
      <h3><Icon n="id" />{profile.id_status === 'pending' ? t('idPendingT') : t('idTitle')}</h3>
      <p>{t('idText')}</p>
      {profile.id_status === 'rejected' && <div className="err">{t('n_id_rejected')}</div>}
      {profile.id_status === 'pending' ? <span className="chip info" style={{ justifySelf: 'start' }}>{t('pending')}</span> : (
        <label className="btn pri" style={{ justifySelf: 'start' }}>
          <Icon n="upload" s="sm" />{busy ? t('uploading') : t('idSend')}
          <input className="sr" type="file" accept="image/*,application/pdf" onChange={onFile} disabled={busy} />
        </label>)}
    </div>
  )
}

export default function Profile() {
  const { t, lang, setLang, user, profile, role, refreshProfile, isAdmin, compare, fail } = useApp()
  const nav = useNavigate()
  const setRole = async (r) => {
    if (!profile) return nav('/auth?next=/profile')
    if (!isAdmin) {
      const { error } = await supabase.from('profiles').update({ role: r }).eq('id', profile.id)
      if (error) return fail(error)
      await refreshProfile()
    }
    nav(r === 'owner' ? '/owner' : '/')
  }
  return (
    <>
      <div className="bar"><h1>{t('profile')}</h1></div>
      <div className="scr"><div className="pad" style={{ display: 'grid', gap: 16 }}>
        <div className="box"><div className="owner">
          <span className="av">{initials(profile?.full_name || t('guest'))}</span>
          <span style={{ flex: 1, minWidth: 0 }}><b>{profile?.full_name || t('guest')}</b><br /><small className="note">{user?.email || 'MELKI'}</small></span>
          {profile?.id_status === 'verified' && <span className="chip ok"><Icon n="check" s="sm" />{t('idOk')}</span>}
        </div></div>
        {!user && <button className="btn pri wide" onClick={() => nav('/auth?next=/profile')}>{t('signIn')} / {t('signUp')}</button>}
        <div><div className="lbl" style={{ marginBottom: 8 }}>{t('language')}</div>
          <div className="seg" style={{ gridTemplateColumns: 'repeat(3,1fr)', margin: 0 }}>{LANGS.map(([l, n]) => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{n}</button>)}</div></div>
        {user && <div><div className="lbl" style={{ marginBottom: 8 }}>{t('switchSpace')}</div>
          <div className="menu">
            {!isAdmin && [['seeker', 'search', 'seekerSpace'], ['owner', 'key', 'ownerSpace']].map(([r, ic, l]) => (
              <button key={r} aria-pressed={role === r} onClick={() => setRole(r)}><Icon n={ic} /><span>{t(l)}</span>{role === r ? <Icon n="check" /> : <Icon n="chev" s="flip" />}</button>))}
            {isAdmin && <>
              <button onClick={() => nav('/')}><Icon n="search" /><span>{t('seekerSpace')}</span><Icon n="chev" s="flip" /></button>
              <button onClick={() => nav('/owner')}><Icon n="key" /><span>{t('ownerSpace')}</span><Icon n="chev" s="flip" /></button>
              <button onClick={() => nav('/admin')}><Icon n="shield" /><span>{t('adminSpace')}</span><Icon n="chev" s="flip" /></button>
            </>}
          </div></div>}
        {user && role === 'owner' && <IdentityBox />}
        {user && <div className="menu">
          <button onClick={() => nav('/alerts')}><Icon n="bell" /><span>{t('alerts')}</span><Icon n="chev" s="flip" /></button>
          <button onClick={() => nav('/visits')}><Icon n="cal" /><span>{t('myVisits')}</span><Icon n="chev" s="flip" /></button>
          <button onClick={() => nav('/compare')}><Icon n="cmp" /><span>{t('compareTitle')} ({compare.length})</span><Icon n="chev" s="flip" /></button>
        </div>}
        {user && <button className="btn ghost" onClick={async () => { await supabase.auth.signOut(); nav('/') }}><Icon n="logout" s="flip" />{t('signOut')}</button>}
      </div></div>
    </>
  )
}
