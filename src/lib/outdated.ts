/** A page left open through an update can ask for files that are gone. Reloads
    it once, which brings the new ones. True when it is about to. The site has to
    answer first, so a lost connection never trades a page someone is reading for
    the browser's own error page. A page that has just been reloaded is not
    reloaded again, but one that has worked for a minute since may be. */
export async function reloadIfOutdated(error: unknown) {
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const missingFile = /import|module|preload/i.test(String(error))
  const worked = performance.now() > 60_000 && !document.getElementById('first-styles')
  if (!missingFile || !visit || (visit.type === 'reload' && !worked)) return false
  try {
    await fetch(location.href, { method: 'HEAD', cache: 'no-store' })
  } catch {
    return false
  }
  location.reload()
  return true
}
