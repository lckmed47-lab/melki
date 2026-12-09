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
