import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { translate } from './lib/i18n.js'

export const PROFILE_COLS = 'id, full_name, role, id_status, lang, created_at'
const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const ls = {
  get(k, d) { try { const v = localStorage.getItem('melki:' + k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('melki:' + k, JSON.stringify(v)) } catch { /* storage unavailable */ } },
}

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => ls.get('lang', 'fr'))
  const [session, setSession] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(null)
  const [favs, setFavs] = useState(new Set())
  const [favsReady, setFavsReady] = useState(false)
  const [compare, setCompare] = useState(() => ls.get('compare', []))
  const [unread, setUnread] = useState(0)
  const [toastMsg, setToastMsg] = useState(null)
  const [onboarded, setOnboarded] = useState(() => ls.get('onboarded', false))
  const timer = useRef()

  const t = useCallback((k, v) => translate(lang, k, v), [lang])
  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToastMsg(null), 3500) }, [])
  const fail = useCallback((e) => toast(translate(lang, 'err', { m: e?.message || String(e) })), [lang, toast])

  const setLang = useCallback((l) => {
    setLangState(l); ls.set('lang', l)
    if (profile) supabase.from('profiles').update({ lang: l }).eq('id', profile.id).then(() => {})
  }, [profile])
  const finishOnboarding = () => { setOnboarded(true); ls.set('onboarded', true) }

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => {
      setSession(s)
      if (e === 'PASSWORD_RECOVERY') window.location.hash = '#/reset' // link from the reset email
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user?.id
  const uidRef = useRef(uid)
  uidRef.current = uid
  const [profileLoading, setProfileLoading] = useState(true)
  const refreshProfile = useCallback(async () => {
    if (!uid) { setProfile(null); setProfileLoading(false); return }
    const { data } = await supabase.from('profiles').select(PROFILE_COLS).eq('id', uid).maybeSingle()
    if (uidRef.current === uid) { setProfile(data); setProfileLoading(false) }
  }, [uid])

  const refreshUnread = useCallback(async () => {
    if (!uid) { setUnread(0); return }
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('read', false)
    setUnread(count || 0)
  }, [uid])

  useEffect(() => {
    if (session === undefined) return
    setProfile(null); setProfileLoading(!!uid); setFavsReady(!uid)
    refreshProfile(); refreshUnread()
    if (!uid) { setFavs(new Set()); return }
    let live = true
    supabase.from('favorites').select('listing_id').then(({ data }) => { if (live) { setFavs(new Set((data || []).map((r) => r.listing_id))); setFavsReady(true) } })
    const ch = supabase.channel('notif-' + uid)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, () => refreshUnread())
      .subscribe()
    return () => { live = false; supabase.removeChannel(ch) }
  }, [uid, session === undefined, refreshProfile, refreshUnread]) // eslint-disable-line react-hooks/exhaustive-deps -- rerun only when the signed-in user changes

  const toggleFav = useCallback(async (id) => {
    if (!uid) return false
    const has = favs.has(id)
    const flip = (add) => setFavs((cur) => { const n = new Set(cur); add ? n.add(id) : n.delete(id); return n })
    flip(!has)
    const { error } = has
      ? await supabase.from('favorites').delete().eq('user_id', uid).eq('listing_id', id)
      : await supabase.from('favorites').insert({ user_id: uid, listing_id: id })
    if (error) { fail(error); flip(has) } else if (!has) toast(translate(lang, 'favAdded'))
    return true
  }, [uid, favs, fail, toast, lang])

  const toggleCompare = useCallback((id) => {
    let n
    if (compare.includes(id)) n = compare.filter((x) => x !== id)
    else if (compare.length >= 3) { toast(translate(lang, 'cmpMax')); return }
    else n = [...compare, id]
    setCompare(n); ls.set('compare', n)
  }, [compare, toast, lang])
  const clearCompare = () => { setCompare([]); ls.set('compare', []) }

  const role = profile?.role || 'seeker'
  const value = useMemo(() => ({
    lang, setLang, t, session, user: session?.user || null, profile, role, refreshProfile, profileLoading, isAdmin: role === 'admin',
    favs, favsReady, toggleFav, compare, toggleCompare, clearCompare, unread, refreshUnread, toast, fail, toastMsg,
    onboarded, finishOnboarding,
  }), [lang, setLang, t, session, profile, role, refreshProfile, profileLoading, favs, favsReady, toggleFav, compare, toggleCompare, unread, refreshUnread, toast, fail, toastMsg, onboarded])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
