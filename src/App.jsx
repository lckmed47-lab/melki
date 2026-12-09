import { useEffect, useRef } from 'react'
import { HashRouter, Routes, Route, Navigate, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useApp } from './state.jsx'
import { BottomNav, Loading } from './components/UI.jsx'
import Icon from './components/Icon.jsx'
import Welcome from './pages/Welcome.jsx'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import Search from './pages/Search.jsx'
import MapPage from './pages/MapPage.jsx'
import Listing from './pages/Listing.jsx'
import Compare from './pages/Compare.jsx'
import Favorites from './pages/Favorites.jsx'
import Alerts from './pages/Alerts.jsx'
import Inbox from './pages/Inbox.jsx'
import Chat from './pages/Chat.jsx'
import Profile from './pages/Profile.jsx'
import OwnerDash from './pages/OwnerDash.jsx'
import Publish from './pages/Publish.jsx'
import Visits from './pages/Visits.jsx'
import Admin from './pages/Admin.jsx'
import ResetPassword from './pages/ResetPassword.jsx'

function RequireAuth({ children, admin }) {
  const { session, profileLoading, isAdmin } = useApp()
  const loc = useLocation()
  if (session === undefined || (session && profileLoading)) return <Loading />
  if (!session) return <Navigate to={'/auth?next=' + encodeURIComponent(loc.pathname)} replace />
  if (admin && !isAdmin) return <Navigate to="/" replace />
  return children
}

// Screens that show the bottom navigation
const WITH_NAV = ['/', '/map', '/favorites', '/inbox', '/profile', '/owner', '/visits', '/search', '/alerts']

// Android hardware back button: go back inside the app, leave only from a home screen
function useAndroidBack() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = NativeApp.addListener('backButton', () => {
      if (['/', '/owner', '/admin'].includes(pathname)) NativeApp.exitApp()
      else nav(-1)
    })
    return () => { sub.then((h) => h.remove()) }
  }, [pathname, nav])
}

// How the next screen arrives: tabs cross-fade, going deeper slides in, going back slides out
function useTransitionKind(pathname) {
  const navType = useNavigationType()
  const prev = useRef(pathname)
  const kind = useRef('fade')
  if (prev.current !== pathname) {
    const bothTabs = WITH_NAV.includes(prev.current) && WITH_NAV.includes(pathname)
    kind.current = bothTabs ? 'fade' : navType === 'POP' ? 'back' : 'forward'
    prev.current = pathname
  }
  return kind.current
}

function Shell() {
  const { toastMsg, onboarded } = useApp()
  const { pathname } = useLocation()
  useAndroidBack()
  const kind = useTransitionKind(pathname)
  const pageKey = pathname.startsWith('/admin') ? '/admin' : pathname
  const wide = pathname.startsWith('/admin')
  // ?embed=1: live demo on the landing page skips the welcome screen
  const embed = new URLSearchParams(window.location.search).has('embed')
  if (!onboarded && !embed && pathname !== '/auth' && pathname !== '/reset') return <div className="app"><Welcome /></div>
  return (
    <div className={`app ${wide ? 'wide' : ''}`}>
      <div className={`page page-${kind}`} key={pageKey}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="/search" element={<Search />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/listing/:id" element={<Listing />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/favorites" element={<RequireAuth><Favorites /></RequireAuth>} />
        <Route path="/alerts" element={<RequireAuth><Alerts /></RequireAuth>} />
        <Route path="/inbox" element={<RequireAuth><Inbox /></RequireAuth>} />
        <Route path="/chat/:id" element={<RequireAuth><Chat /></RequireAuth>} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/owner" element={<RequireAuth><OwnerDash /></RequireAuth>} />
        <Route path="/owner/new" element={<RequireAuth><Publish /></RequireAuth>} />
        <Route path="/owner/edit/:id" element={<RequireAuth><Publish /></RequireAuth>} />
        <Route path="/visits" element={<RequireAuth><Visits /></RequireAuth>} />
        <Route path="/admin/*" element={<RequireAuth admin><Admin /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
      {WITH_NAV.includes(pathname) && <BottomNav />}
      {toastMsg && <div className="toast" role="status"><Icon n="check" /><span>{toastMsg}</span></div>}
    </div>
  )
}

export default function App() {
  return <HashRouter><Shell /></HashRouter>
}
