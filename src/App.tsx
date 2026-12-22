import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Nav from './components/Nav'
import AnnouncementBanner from './components/AnnouncementBanner'
import { REMOVAL_FORM_URL } from './lib/forms'
import { canonicalPublicPath, isClubPath } from './lib/publicRoutes'
import { countPage, VISITORS_URL } from './lib/visitCounts'
import Footer from './components/Footer'
const Home = lazy(() => import('./pages/Home'))
const EquatorSite = lazy(() => import('./features/equator/EquatorSite'))
const Table = lazy(() => import('./pages/Table'))
import { useTabEasterEgg } from './hooks/useTabEasterEgg'

const About = lazy(() => import('./pages/About'))
const Events = lazy(() => import('./pages/Events'))
const Team = lazy(() => import('./pages/Team'))
const ShaderStudy = import.meta.env.DEV ? lazy(() => import('./pages/consulting/ShaderStudy')) : null

const Join = lazy(() => import('./pages/Join'))

/** Pages that own their full-bleed chrome and skip the marketing nav and footer. */
const STANDALONE_PREFIXES = ['/apply', '/table', '/table.html', '/consulting', '/advisory']

const matchesPrefix = (pathname: string, prefixes: string[]) => (
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
)

function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return null
}

function ScrollToTop({ enabled }: { enabled: boolean }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!enabled) return
    window.scrollTo(0, 0)
  }, [enabled, pathname])
  return null
}

function PageFallback() {
  return (
    <main id="main-content" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <p>Opening page…</p>
    </main>
  )
}

export default function App() {
  const location = useLocation()
  const pathname = canonicalPublicPath(location.pathname)
  // Public club and Consulting pages use local fonts. Fetch the older Google
  // font families only for routes that actually use them (table).
  const publicPage = isClubPath(pathname)
  const consultingPage = matchesPrefix(pathname, ['/consulting', '/advisory'])
  useTabEasterEgg(!publicPage && !consultingPage)
  useEffect(() => {
    if (publicPage || consultingPage || document.getElementById('legacy-fonts')) return
    const stylesheet = document.createElement('link')
    stylesheet.id = 'legacy-fonts'
    stylesheet.rel = 'stylesheet'
    stylesheet.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@300..700&display=swap'
    document.head.append(stylesheet)
  }, [publicPage, consultingPage])
  useEffect(() => {
    // Waits for redirects to settle and skips pages passed through quickly.
    const timer = setTimeout(() => countPage(pathname), 1000)
    return () => clearTimeout(timer)
  }, [pathname])
  const inStandalone = matchesPrefix(pathname, STANDALONE_PREFIXES)
  if (pathname !== location.pathname) {
    return <Navigate to={{ pathname, search: location.search, hash: location.hash }} replace />
  }
  // Consulting shares the public site shell and motion preferences.
  if (pathname === '/admin' || pathname === '/admin/') return <ExternalRedirect to={VISITORS_URL} />
  if (pathname === '/unsubscribe') return <ExternalRedirect to={REMOVAL_FORM_URL} />
  if (publicPage || (consultingPage && !matchesPrefix(pathname, ["/advisory"]) && !(ShaderStudy && pathname === "/consulting/shader-study"))) {
    return <Suspense fallback={<PageFallback />}><EquatorSite /></Suspense>
  }
  return (
    <>
      <a href="#main-content" className="skip-nav">
        Skip to main content
      </a>
      {!inStandalone && <AnnouncementBanner />}
      {!inStandalone && <Nav />}
      <ScrollToTop enabled={!inStandalone} />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/team" element={<Team />} />
          {ShaderStudy && <Route path="/consulting/shader-study" element={<ShaderStudy />} />}

          {/* The consulting arm used to live at /advisory; keep old links working. */}
          <Route path="/advisory/*" element={<Navigate to="/consulting" replace />} />
          <Route path="/join" element={<Join />} />
          <Route path="/apply" element={<Navigate to="/consulting/apply" replace />} />
          {/* The Instagram bio and older table signs still point here. */}
          <Route path="/links" element={<Navigate to="/" replace />} />
        {/* Self-serve screen for the laptop at recruiting tables. */}
        <Route path="/table" element={<Table />} />
        <Route path="/table.html" element={<Table />} />
          {/* Unknown retired URLs and typos land on home rather than a blank page. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!inStandalone && <Footer />}
    </>
  )
}
