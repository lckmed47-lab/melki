import { useState } from 'react'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import Icon from '../components/Icon.jsx'
import { LOGO } from '../components/Media.jsx'

export const LANGS = [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']]

export default function Welcome() {
  const { t, lang, setLang, finishOnboarding, profile, refreshProfile } = useApp()
  const [role, setRole] = useState(() => { try { return localStorage.getItem('melki:wantRole') || 'seeker' } catch { return 'seeker' } })
  const start = async () => {
    try { localStorage.setItem('melki:wantRole', role) } catch { /* ignore */ }
    if (profile && profile.role !== 'admin' && profile.role !== role) {
      await supabase.from('profiles').update({ role }).eq('id', profile.id); await refreshProfile()
    }
    finishOnboarding()
    window.location.hash = role === 'owner' ? '#/owner' : '#/'
  }
  return (
    <div className="scr"><div className="splash">
      <div className="langs" role="group" aria-label={t('language')}>
        {LANGS.map(([l, n]) => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{n}</button>)}
      </div>
      {LOGO}
      <div className="brand">MELKI</div>
      <div className="sub">{t('sub')}</div>
      <div className="tag" style={{ whiteSpace: 'pre-line' }}>{t('tagline')}</div>
      <div className="roles">
        <div className="lbl" style={{ color: 'var(--beige)', textAlign: 'start' }}>{t('iam')}</div>
        {[['seeker', 'search'], ['owner', 'key']].map(([r, ic]) => (
          <button key={r} className="role" aria-pressed={role === r} onClick={() => setRole(r)}>
            <span className="ri"><Icon n={ic} s="lg" /></span><span><b>{t(r)}</b><small>{t(r + 'Sub')}</small></span>
          </button>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <button className="cta" onClick={start}>{t('start')} <Icon n="chev" s="flip" /></button>
    </div></div>
  )
}
