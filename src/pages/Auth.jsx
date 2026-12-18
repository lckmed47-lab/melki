import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase, APP_ID } from '../lib/supabase.js'
import { Bar } from '../components/UI.jsx'
import { LOGO } from '../components/Media.jsx'

export default function Auth() {
  const { t, lang, user } = useApp()
  const [sp] = useSearchParams()
  // only allow in-app paths like /listing/12 (no //host, no backslashes)
  const rawNext = sp.get('next') || '/'
  const next = /^\/[A-Za-z0-9/_-]*$/.test(rawNext) ? rawNext : '/'
  const [mode, setMode] = useState('in')
  const [form, setForm] = useState({ name: '', email: '', pw: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (user) return <Navigate to={next} replace />

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null)
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: window.location.origin + window.location.pathname + '#/reset' })
        if (error) throw error
        setMsg({ ok: true, text: t('resetSent') })
      } else if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.pw })
        if (error) throw error
      } else {
        let role = 'seeker'; try { role = localStorage.getItem('melki:wantRole') || 'seeker' } catch { /* ignore */ }
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(), password: form.pw,
          options: { data: { full_name: form.name.trim(), role, lang, app: APP_ID }, emailRedirectTo: window.location.origin + window.location.pathname },
        })
        if (error) throw error
        if (!data.session) { setMsg({ ok: true, text: t('checkEmail') }); setMode('in') }
      }
    } catch (err) { setMsg({ ok: false, text: t('err', { m: err.message }) }) }
    setBusy(false)
  }

  return (
    <>
      <Bar title={mode === 'forgot' ? t('resetTitle') : mode === 'in' ? t('signIn') : t('signUp')} />
      <div className="scr"><form className="pad" style={{ display: 'grid', gap: 14 }} onSubmit={submit}>
        <div style={{ display: 'grid', justifyItems: 'center', background: 'var(--navy)', borderRadius: 20, padding: 16 }}>{LOGO}</div>
        <p className="note" style={{ margin: 0 }}>{t('authNeeded')}</p>
        {msg && <div className={msg.ok ? 'okmsg' : 'err'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</div>}
        {mode === 'up' && <div className="fld"><label htmlFor="name">{t('fullName')}</label><input id="name" className="inp" required value={form.name} onChange={set('name')} autoComplete="name" /></div>}
        <div className="fld"><label htmlFor="email">{t('email')}</label><input id="email" type="email" dir="ltr" className="inp" required value={form.email} onChange={set('email')} autoComplete="email" /></div>
        {mode !== 'forgot' && <div className="fld"><label htmlFor="pw">{t('password')}</label><input id="pw" type="password" dir="ltr" className="inp" required minLength={8} value={form.pw} onChange={set('pw')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />{mode === 'up' && <small className="note">{t('pwHint')}</small>}</div>}
        <button className="btn pri wide" disabled={busy}>{busy ? t('loading') : mode === 'forgot' ? t('sendReset') : mode === 'in' ? t('signIn') : t('signUp')}</button>
        {mode === 'in' && <button type="button" className="linkbtn" onClick={() => { setMode('forgot'); setMsg(null) }}>{t('forgot')}</button>}
        <button type="button" className="linkbtn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null) }}>{mode === 'in' ? `${t('noAccount')} ${t('signUp')}` : t('haveAccount')}</button>
      </form></div>
    </>
  )
}
