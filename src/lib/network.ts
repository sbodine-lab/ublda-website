/* What the browser says about the visitor's connection. Safari and Firefox don't say. */
type Connection = { saveData?: boolean; effectiveType?: string }
const connection = (): Connection => (navigator as Navigator & { connection?: Connection }).connection ?? {}

/** Data Saver is on. */
export const savingData = () => !!connection().saveData

/** A still should stand in for a large drawing: Data Saver is on or the line hardly works. */
export const sparing = () => savingData() || /2g/.test(connection().effectiveType ?? '')

/** True where downloading ahead would get in the way. Where the browser doesn't
    say, it goes by how long this page took. */
export function slowNetwork() {
  const { effectiveType } = connection()
  if (savingData()) return true
  if (effectiveType) return effectiveType !== '4g'
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return !!visit && visit.loadEventEnd > 6000
}
