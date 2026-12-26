/* eslint-disable react-refresh/only-export-components */
import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '../estudio/touchSelection.css'
import { guardControls } from '../estudio/touchSelection.js'
import App from './App.jsx'
import { ThemeProvider } from './ThemeContext'
import { ToastProvider } from './Toast'
import { watchRelease } from './liveRelease'

const AdminPage = lazy(() => import('./AdminPage.jsx'))

const path = window.location.pathname.replace(/\/+$/, '')
const isAdmin = path === '/admin'
if (!isAdmin) {
  guardControls(document)
  if (window.frameElement?.hasAttribute('data-phone-preview')) guardControls(window.parent.document)
}
const immersive = !isAdmin && path !== '/clasica' && path !== '/tv'
if (path === '/tv') {
  import('./tv.js').then(({ startTV }) => startTV())
} else if (immersive) {
  window.catrinaLoad?.(29,'Preparando el bar…','Setting up the bar…')
  watchRelease()
  import('./venue.jsx').catch(() => {
    window.catrinaLoad?.(100)
    createRoot(document.getElementById('root')).render(
      <main className="p-8 text-white">
        <p>No se pudo cargar el bar 3D.</p>
        <button className="underline" onClick={() => location.reload()}>Volver a intentar</button>
        {' · '}<a className="underline" href="/clasica">Vista clásica</a>
      </main>
    )
  })
} else {

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        {isAdmin ? (
          <Suspense fallback={<div className="min-h-screen bg-zinc-950 flex items-center justify-center text-brand-gold">Cargando...</div>}>
            <AdminPage />
          </Suspense>
        ) : (
          <App />
        )}
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
)
}
