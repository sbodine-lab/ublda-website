/** A page left open through an update can ask for files that are gone. Reloads
    it once, which brings the new ones. True when it is about to. */
export function reloadIfOutdated(error: unknown) {
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const missingFile = /import|module|preload/i.test(String(error))
  if (!missingFile || !navigator.onLine || !visit || visit.type === 'reload') return false
  window.location.reload()
  return true
}
