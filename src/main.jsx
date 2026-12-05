import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './mf.js'
import App from './App.jsx'

// Safari iOS mengabaikan user-scalable=no; cubit dua jari ditahan lewat event gesture-nya
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// PWA: hanya di build produksi, supaya dev server tidak tersangkut cache
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}
