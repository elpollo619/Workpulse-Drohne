import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)

// Modo offline: la app queda cacheada y usable en campo sin conexión.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing
      sw?.addEventListener('statechange', () => {
        // Ya había una versión controlando la página → esta es una actualización.
        if (sw.state === 'installed' && navigator.serviceWorker.controller) window.dispatchEvent(new Event('workpulse-update'))
      })
    })
  }).catch(() => {})
}
