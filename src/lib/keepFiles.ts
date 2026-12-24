/* The site's code and fonts stay on the device between visits. GitHub Pages lets
   a browser keep a file for ten minutes only and gives every file a new date with
   each update, so without this a second visit fetches all of them again.

   Only files whose name changes with their contents are kept, so none can go
   out of date. The page itself always comes from the network. */

/** Turns it off for everyone, also for people who already have it, on their next visit. */
const KEEP = true
/** The fonts keep their names, so raise this number when one of them changes. */
const PLACE = 'ublda-files-1'
/** Two versions of the whole site. */
const MOST = 160

/** Keeps the files this page used. The browser still has them at hand, so
    nothing is downloaded twice. */
export async function keepFiles() {
  if (!('serviceWorker' in navigator) || !('caches' in window) || !import.meta.env.PROD) return
  try {
    for (const place of await caches.keys()) if (!KEEP || place !== PLACE) await caches.delete(place)
    if (!KEEP) {
      for (const helper of await navigator.serviceWorker.getRegistrations()) await helper.unregister()
      return
    }
    const kept = await caches.open(PLACE)
    for (const { name } of performance.getEntriesByType('resource')) {
      const { origin, pathname } = new URL(name)
      if (origin !== location.origin || !/^\/(assets|fonts\/latin)\//.test(pathname) || (await kept.match(name))) continue
      await kept.add(name).catch(() => {}) // Gone after an update.
    }
    const files = await kept.keys()
    for (const old of files.slice(0, Math.max(0, files.length - MOST))) await kept.delete(old)
    await navigator.serviceWorker.register('/sw.js')
  } catch {
    // Storage is full or turned off. The site works the same without it.
  }
}
