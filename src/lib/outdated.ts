/** A page left open through an update can ask for files that are gone. Reloads
    it once, which brings the new ones. True when it is about to. The site has to
    answer first and say that this page's own code is gone, so a connection that
    drops a file never trades a page someone is reading for the browser's own
    error page. With `lost` there is nothing left to read, so any answer will do.
    A page that has just been reloaded is not reloaded again for a minute, in
    case the old one keeps coming back. */
export async function reloadIfOutdated(error: unknown, lost = false) {
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const missingFile = /import|module|preload/i.test(String(error))
  const rested = performance.now() > 60_000
  if (!missingFile || !visit || (visit.type === 'reload' && !rested)) return false
  try {
    // Every update gives this file a new name, whatever it changes.
    const code = document.querySelector<HTMLScriptElement>('script[type="module"]')!.src
    const { status } = await fetch(code, { method: 'HEAD', cache: 'no-store' })
    if (!lost && status !== 404) return false
  } catch {
    return false
  }
  location.reload()
  return true
}
