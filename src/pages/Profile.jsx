import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase, uploadFile } from '../lib/supabase.js'
import { initials } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import { LANGS } from './Welcome.jsx'
import { Toggle } from '../components/UI.jsx'

export const APK_URL = 'https://github.com/lckmed47-lab/melki/releases/latest'

// Android download, iPhone install tip and photo credits
export function AppLinks() {
  const { t } = useApp()
  return (
    <div className="box">
      <a className="btn pri wide" href={APK_URL} target="_blank" rel="noreferrer"><Icon n="upload" s="sm" style={{ transform: 'rotate(180deg)' }} />{t('downloadApk')}</a>
      <p className="note" style={{ margin: 0 }}>{t('installIos')}</p>
      <a className="note" href="https://github.com/lckmed47-lab/melki/blob/main/public/demo/CREDITS.md" target="_blank" rel="noreferrer">{t('photoCredits')}</a>
    </div>
  )
}

const PHONE_RE = /^\+?[0-9 ]{9,16}$/

// Name, phone (private unless shown) and account deletion
function DetailsBox() {
  const { t, profile, user, refreshProfile, toast, fail } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  useEffect(() => {
    let live = true
    supabase.rpc('my_private_profile').then(({ data }) => live && setF({ name: profile?.full_name || '', phone: data?.phone || '', show: data?.show_phone ?? true }))
    return () => { live = false }
  }, [profile?.full_name])
  if (!f) return null
  const save = async (e) => {
    e.preventDefault()
    const phone = f.phone.trim()
    if (phone && !PHONE_RE.test(phone)) return setErr(t('phoneInvalid'))
    setErr(''); setBusy(true)
    const { error } = await supabase.from('profiles').update({ full_name: f.name.trim() || profile.full_name, phone: phone || null, show_phone: f.show }).eq('id', user.id)
    setBusy(false)
    if (error) return fail(error)
    await refreshProfile(); toast(t('saved'))
  }
  const del = async () => {
    setBusy(true)
    const { error } = await supabase.rpc('delete_my_account')
    if (error) { setBusy(false); return fail(error) }
    await supabase.auth.signOut(); toast(t('accountDeleted')); nav('/', { replace: true })
  }
  return (
    <form className="box" onSubmit={save}>
      <h3><Icon n="user" />{t('editProfile')}</h3>
      <div className="fld"><label htmlFor="p_name">{t('fullName')}</label><input id="p_name" className="inp" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></div>
      <div className="fld"><label htmlFor="p_phone">{t('phone')}</label>
        <input id="p_phone" className="inp" type="tel" dir="ltr" inputMode="tel" placeholder={t('phoneHint')} value={f.phone} aria-invalid={!!err || undefined} aria-describedby={err ? 'p_phone_err' : undefined} onChange={(e) => { setErr(''); setF({ ...f, phone: e.target.value }) }} autoComplete="tel" />
        {err && <span className="fld-err" id="p_phone_err" role="alert"><Icon n="x" s="sm" />{err}</span>}</div>
      <Toggle on={f.show} onChange={(v) => setF({ ...f, show: v })}>{t('showPhone')}</Toggle>
      <button className="btn pri" disabled={busy}>{t('save')}</button>
      {confirmDel ? (
        <div className="verdict bad" role="alert"><Icon n="trash" /><span><b>{t('deleteAccount')}</b>{t('deleteConfirm')}
          <span style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}><button type="button" className="btn danger" disabled={busy} onClick={del}>{t('deleteYes')}</button><button type="button" className="btn ghost" onClick={() => setConfirmDel(false)}>{t('cancel')}</button></span></span></div>
      ) : <button type="button" className="linkbtn" style={{ color: 'var(--bad)', justifySelf: 'start' }} onClick={() => setConfirmDel(true)}>{t('deleteAccount')}</button>}
    </form>
  )
}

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
        {user && <DetailsBox />}
        {user && role === 'owner' && <IdentityBox />}
        {user && <div className="menu">
          <button onClick={() => nav('/alerts')}><Icon n="bell" /><span>{t('alerts')}</span><Icon n="chev" s="flip" /></button>
          <button onClick={() => nav('/visits')}><Icon n="cal" /><span>{t('myVisits')}</span><Icon n="chev" s="flip" /></button>
          <button onClick={() => nav('/compare')}><Icon n="cmp" /><span>{t('compareTitle')} ({compare.length})</span><Icon n="chev" s="flip" /></button>
        </div>}
        <AppLinks />
        {user && <button className="btn ghost" onClick={async () => { await supabase.auth.signOut(); nav('/') }}><Icon n="logout" s="flip" />{t('signOut')}</button>}
      </div></div>
    </>
  )
}
