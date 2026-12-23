import { useEffect, useState } from 'react'

/* setTimeout truncates to a 32-bit delay, so long waits are re-armed in slices
   rather than firing immediately. */
const MAX_TIMEOUT_MS = 2_000_000_000

/** Calls back when someone comes back to the tab. Timers stop while a laptop
    sleeps, and phones freeze tabs. */
export function onReturn(look: () => void) {
  const visible = () => {
    if (!document.hidden) look()
  }
  document.addEventListener('visibilitychange', visible)
  window.addEventListener('pageshow', visible)
  return () => {
    document.removeEventListener('visibilitychange', visible)
    window.removeEventListener('pageshow', visible)
  }
}

/* Current time, re-read once each of `boundaries` passes.

   Reading Date.now() in a component body is impure: React may re-render at any
   point, and nothing re-renders when the moment itself arrives. A tab left open
   on /join before noon would keep showing the closed state after the form went
   live. Read the clock once into state, then schedule a single wake-up for the
   next boundary that still matters. */
export function useClock(...boundaries: number[]): number {
  const [now, setNow] = useState(() => Date.now())
  // Depend on the values, not on a fresh array identity every render.
  const key = boundaries.join('|')

  useEffect(() => {
    const next = key
      .split('|')
      .map(Number)
      .filter((at) => at > now)
      .sort((a, b) => a - b)[0]
    if (next === undefined) return
    const look = () => setNow(Date.now())
    const id = window.setTimeout(look, Math.min(next - now, MAX_TIMEOUT_MS))
    const stop = onReturn(look)
    return () => {
      window.clearTimeout(id)
      stop()
    }
  }, [key, now])

  return now
}
