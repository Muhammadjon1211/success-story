import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import './office.css'
import { Root } from './Root'

const AdminApp = lazy(() => import('./admin/AdminApp'))
const isAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={<div className="boot"><span className="boot-spinner" /></div>}>
        <AdminApp />
      </Suspense>
    ) : (
      <Root />
    )}
  </StrictMode>,
)
