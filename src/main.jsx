import React from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import './styles/glass.css'
import App from './App.jsx'
import { AppProvider } from './state.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary><AppProvider><App /></AppProvider></ErrorBoundary>
  </React.StrictMode>
)

// Offline app shell on the website (the Android app already ships its files)
if (import.meta.env.PROD && 'serviceWorker' in navigator && !window.Capacitor) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}
