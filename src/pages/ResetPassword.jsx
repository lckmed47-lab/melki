import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { Bar } from '../components/UI.jsx'

// Reached from the password-reset email: Supabase signs the user in with a recovery session.
export default function ResetPassword() {
  const { t, user, toast } = useApp()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setErr(t('err', { m: error.message }))
    toast(t('passwordSaved')); nav('/profile', { replace: true })
  }
  return (
    <>
      <Bar title={t('resetTitle')} />
      <div className="scr"><form className="pad" style={{ display: 'grid', gap: 14 }} onSubmit={save}>
        {!user ? <p className="note" role="status">{t('resetNeedLink')}</p> : <>
          <div className="fld"><label htmlFor="npw">{t('newPassword')}</label>
            <input id="npw" type="password" dir="ltr" className="inp" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <small className="note">{t('pwHint')}</small></div>
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn pri wide" disabled={busy}>{busy ? t('loading') : t('savePassword')}</button>
        </>}
      </form></div>
    </>
  )
}
