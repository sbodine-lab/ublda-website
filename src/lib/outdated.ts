/** True for a file that never arrived, not for a fault in the page itself. */
export const missingFile = (error: unknown) => /import|module|preload/i.test(String(error))

/** True once an update has taken this page's own code away. Every update gives that
    file a new name, whatever it changes. */
export async function isOutdated() {
  const code = document.querySelector<HTMLScriptElement>('script[type="module"]')!.src
  return (await fetch(code, { method: 'HEAD', cache: 'no-store' })).status === 404
}

/** Whether the site now answers for every piece of code this page has asked for. */
async function allHere() {
  const files = document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[type="module"][src], link[rel="modulepreload"]')
  const answers = await Promise.all([...files].map((file) => fetch('src' in file ? file.src : file.href)))
  return answers.every(({ ok }) => ok)
}

/** A page left open through an update can ask for files that are gone. Reloads
    it once, which brings the new ones. True when it is about to. The site has to
    answer first and say that this page's own code is gone, so a connection that
    drops a file never trades a page someone is reading for the browser's own
    error page.

    `stuck` is for a page that asked again and still has no code. Safari gives up
    for good on a file that failed once, so only a new page helps. It waits until
    every file can be had.

    A page that has just been reloaded is not reloaded again for a minute, in
    case the old one keeps coming back. */
export async function reloadIfOutdated(error: unknown, stuck = false) {
  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const rested = performance.now() > 60_000
  if (!missingFile(error) || !visit || (visit.type === 'reload' && !rested)) return false
  try {
    if (!(await isOutdated()) && !(stuck && (await allHere()))) return false
  } catch {
    return false
  }
  location.reload()
  return true
}
