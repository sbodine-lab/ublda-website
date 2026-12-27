import { useCallback, useEffect, useState } from 'react'
import { QR_CONSULTING, QR_INSTAGRAM, QR_JOIN, type QrSvg } from './tableQr'
import { useTabEasterEgg } from '../hooks/useTabEasterEgg'
import './Table.css'

/** Browser full-screen needs a user gesture, so it is a button, hidden once active. */
function useFullscreen() {
  const [active, setActive] = useState(false)
  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  const enter = useCallback(() => {
    document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])
  return { active, enter, supported: typeof document !== 'undefined' && 'requestFullscreen' in document.documentElement }
}

function Qr({ qr, label }: { qr: QrSvg; label: string }) {
  return (
    <svg className="tb-qr" viewBox={qr.viewBox} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={qr.d} />
    </svg>
  )
}

/** Self-serve screen for the laptop at recruiting tables. Standalone: no nav, no footer. */
export default function Table() {
  const fullscreen = useFullscreen()

  useTabEasterEgg()
  useEffect(() => {
    document.title = 'Scan to join | UBLDA'
  }, [])

  return (
    <div className="tb">
      {/* The view of Ross at the top of the home page. */}
      <picture className="tb-bg">
        <source srcSet="/film/glass-day.avif" type="image/avif" />
        <img src="/film/glass-day.jpg" alt="" />
      </picture>

      <main className="tb-sheet" id="main-content">
        <header className="tb-head">
          <div className="tb-brand">
            <img src="/logo-symbol.svg" alt="" width={44} height={44} />
            <h1 className="tb-brand__name">UBLDA</h1>
          </div>
          {fullscreen.supported && !fullscreen.active && (
            <button type="button" className="tb-fullscreen" onClick={fullscreen.enter}>
              Full screen
            </button>
          )}
        </header>

        <div className="tb-grid">
          <section className="tb-card tb-card--primary" aria-labelledby="tb-apply">
            <h2 id="tb-apply" className="tb-card__title">UBLDA Consulting</h2>
            <div className="tb-qrwrap">
              <Qr qr={QR_CONSULTING} label="QR code that opens the consulting form at ublda.org/consulting/apply" />
            </div>
          </section>

          <section className="tb-card" aria-labelledby="tb-join">
            <h2 id="tb-join" className="tb-card__title">Join UBLDA</h2>
            <div className="tb-qrwrap">
              <Qr qr={QR_JOIN} label="QR code that opens ublda.org/join" />
            </div>
            <p className="tb-card__note tb-treat">Sour Patch Kids</p>
          </section>

          <section className="tb-card" aria-labelledby="tb-follow">
            <h2 id="tb-follow" className="tb-card__title">Follow @michiganublda</h2>
            <div className="tb-qrwrap">
              <Qr qr={QR_INSTAGRAM} label="QR code that opens the UBLDA Instagram profile" />
            </div>
            <p className="tb-card__note tb-treat">Poppi</p>
          </section>
        </div>
      </main>
    </div>
  )
}
