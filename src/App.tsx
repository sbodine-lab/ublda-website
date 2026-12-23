import { Suspense, useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { REMOVAL_FORM_URL } from './lib/forms'
import { canonicalPublicPath, movedTo } from './lib/publicRoutes'
import { countPage, VISITORS_URL } from './lib/visitCounts'
import { EquatorSite } from './lib/clubSite'
import { page } from './features/equator/pageLoading'

/** The screen for the laptop at recruiting tables. */
const Table = page(() => import('./pages/Table').then((m) => m.default))
const ShaderStudy = import.meta.env.DEV ? page(() => import('./pages/consulting/ShaderStudy').then((m) => m.default)) : null

const ELSEWHERE: Record<string, string> = { '/admin': VISITORS_URL, '/unsubscribe': REMOVAL_FORM_URL }

function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return null
}

/** Plain ground in the color of the page to come (--opening, set for each page
    by scripts/prepare-github-pages.mjs), for the few pages without words in their file. */
function PageFallback() {
  return <main id="main-content" style={{ minHeight: '100vh', background: 'var(--opening, transparent)' }} />
}

export default function App() {
  const location = useLocation()
  const pathname = canonicalPublicPath(location.pathname)
  useEffect(() => {
    // Waits for redirects to settle and skips pages passed through quickly.
    const timer = setTimeout(() => countPage(pathname), 1000)
    return () => clearTimeout(timer)
  }, [pathname])

  const address = movedTo(pathname) ?? pathname
  if (address !== location.pathname) return <Navigate to={{ ...location, pathname: address }} replace />
  if (ELSEWHERE[pathname]) return <ExternalRedirect to={ELSEWHERE[pathname]} />
  const Page = ShaderStudy && pathname === '/consulting/shader-study' ? ShaderStudy
    : pathname === '/table' ? Table
    : EquatorSite
  return <Suspense fallback={<PageFallback />}><Page /></Suspense>
}
