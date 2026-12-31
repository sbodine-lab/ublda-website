/* The site's code, its fonts and the pictures of the live drawings stay on the
   device between visits, and so do the pages someone has read. GitHub Pages lets a
   browser keep a file for ten minutes only and gives every file a new date with
   each update, so without this a second visit fetches all of them again.

   Files are only kept if their address changes with their contents, so none can go
   out of date. A page itself comes from the network. The kept one is for a line that
   is gone or says nothing for four seconds (public/sw.js). */

import { offlineAsset } from './offlineAsset.ts'

/** Turns it off for everyone, also for people who already have it, on their next visit. */
const KEEP = true
/** The fonts keep their names, so raise this number when one of them changes. */
const PLACE = 'ublda-files-1'
const PAGES = 'ublda-pages-1'
export const PICTURES = 'ublda-film-1'
/** Two versions of the whole site, every page and two skies for each drawing. */
const MOST = { [PLACE]: 160, [PAGES]: 60, [PICTURES]: 60 }

/** Where a file is kept, if it is. A picture has the version of all pictures in its
    address (addressOf in lighter.ts), and one without it can change. */
export function placeFor(address: string, origin: string) {
  const { origin: from, pathname, search } = new URL(address)
  if (from !== origin) return undefined
  if (/^\/(assets|fonts\/latin)\//.test(pathname)) return PLACE
  return /^\/film\//.test(pathname) && search ? PICTURES : undefined
}

let pageKept = false
/** The page as it came. The browser has just had it, so this downloads nothing. */
async function keepPage() {
  const visit = performance.getEntriesByType('navigation')[0]
  if (!visit || pageKept) return
  const { origin, pathname } = new URL(visit.name)
  const page = await fetch(visit.name, { cache: 'force-cache' })
  if (!page.ok || page.redirected) return
  await (await caches.open(PAGES)).put(origin + (pathname.replace(/\/+$/, '') || '/'), page)
  pageKept = true
}

/** Keeps the files this page used. The browser still has them at hand, so
    nothing is downloaded twice. */
export async function keepFiles() {
  if (!('serviceWorker' in navigator) || !('caches' in window) || !import.meta.env.PROD) return
  try {
    for (const place of await caches.keys()) {
      if (/^ublda-(files|pages|film)-\d+$/.test(place) && (!KEEP || !(place in MOST))) await caches.delete(place)
    }
    if (!KEEP) {
      const helper = await navigator.serviceWorker.getRegistration('/')
      if (helper?.active?.scriptURL === location.origin + '/sw.js') await helper.unregister()
      return
    }
    const used = new Set(performance.getEntriesByType('resource').map(({ name }) => name))
    await keepPage().catch(() => {})
    for (const [place, most] of Object.entries(MOST)) {
      const kept = await caches.open(place)
      const files = [...await kept.keys()]
      const known = new Set(files.map(({ url }) => url))
      for (const name of used) {
        if (known.has(name) || placeFor(name, location.origin) !== place) continue
        // Reuse the HTTP response even on hosts that require revalidation.
        const request = new Request(name, { cache: 'force-cache' })
        try {
          const response = await fetch(request)
          if (response.status !== 200 || response.redirected) continue
          await kept.put(request, offlineAsset(response))
          files.push(request)
        } catch {
          // A missing file should not stop the rest being saved.
        }
      }
      // The oldest go first, but none that this page needs.
      for (const old of files.filter(({ url }) => !used.has(url)).slice(0, Math.max(0, files.length - most))) await kept.delete(old)
    }
    await navigator.serviceWorker.register('/sw.js')
  } catch {
    // Storage is full or turned off. The site works the same without it.
  }
}
