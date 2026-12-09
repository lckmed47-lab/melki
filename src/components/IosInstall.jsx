import { useState } from 'react'
import { useApp } from '../state.jsx'
import Icon from './Icon.jsx'

// iPhone/iPad Safari has no install prompt: show the three steps once, until dismissed or installed.
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
const seen = () => { try { return localStorage.getItem('melki:iosHint') === '1' } catch { return false } }

export default function IosInstall() {
  const { t } = useApp()
  const [open, setOpen] = useState(() => isIos() && !isStandalone() && !seen())
  if (!open) return null
  const close = () => { try { localStorage.setItem('melki:iosHint', '1') } catch { /* ignore */ } setOpen(false) }
  const ShareIcon = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4" /><path d="M6 10H5v11h14V10h-1" /></svg>
  return (
    <div className="ios-hint box" role="dialog" aria-label={t('iosTitle')}>
      <h3><img src={(import.meta.env.BASE_URL || './') + 'icons/icon-192.png'} alt="" width="28" height="28" style={{ borderRadius: 7 }} />{t('iosTitle')}</h3>
      <ol>
        <li><span className="ios-ic">{ShareIcon}</span>{t('iosStep1')}</li>
        <li><span className="ios-ic"><Icon n="plus" /></span>{t('iosStep2')}</li>
        <li><span className="ios-ic"><Icon n="check" /></span>{t('iosStep3')}</li>
      </ol>
      <button className="btn ghost" onClick={close}>{t('iosLater')}</button>
    </div>
  )
}
