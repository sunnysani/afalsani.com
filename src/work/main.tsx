import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './work.css'
import { WorkApp } from './components/WorkApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WorkApp />
  </StrictMode>,
)

// Cache the page shell so /work opens with no connection. The worker is
// generated at build time (see vite.config.ts) and only covers /work.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/work-sw.js', { scope: '/work' }).catch(() => {})
  })
}
