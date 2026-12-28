/* What the browser says about the visitor's connection. Safari and Firefox don't say. */
type Connection = { saveData?: boolean; effectiveType?: string; downlink?: number }
const connection = (): Connection => (navigator as Navigator & { connection?: Connection }).connection ?? {}

/** Data Saver is on. */
export const savingData = () => !!connection().saveData

type Arrival = Pick<PerformanceResourceTiming, 'requestStart' | 'startTime' | 'responseEnd' | 'transferSize'>
/** How fast files came over the line, in kilobits a second. Those already on the
    device say nothing about it, and neither do a few small ones. */
export function paceOf(files: Arrival[]) {
  const sent = files.filter((it) => it.transferSize > 0).sort((a, b) => a.startTime - b.startTime)
  const bytes = sent.reduce((sum, it) => sum + it.transferSize, 0)
  if (bytes < 80_000) return undefined
  let busy = 0
  let until = 0
  for (const { requestStart, startTime, responseEnd } of sent) {
    busy += Math.max(0, responseEnd - Math.max(until, requestStart || startTime))
    until = Math.max(until, responseEnd)
  }
  return (bytes * 8) / Math.max(1, busy)
}

const ENOUGH = 5000 // Kilobits a second.
/** Large pictures would take a while here, so lighter ones are better. It goes by how
    this page's own files came, and before that by what the browser says. */
export function thinLine() {
  const { effectiveType = '4g', downlink = 10 } = connection()
  if (effectiveType !== '4g') return true
  const files = ['navigation', 'resource'].flatMap((kind) => performance.getEntriesByType(kind) as PerformanceResourceTiming[])
  return (paceOf(files) ?? downlink * 1000) < ENOUGH
}

/** True where downloading ahead would get in the way. Where the browser doesn't
    say, it goes by how long this page took. */
export function slowNetwork() {
  const { effectiveType } = connection()
  if (savingData()) return true
  if (effectiveType) return effectiveType !== '4g'
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return !!visit && visit.loadEventEnd > 6000
}
