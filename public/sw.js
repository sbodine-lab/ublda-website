// Hands back the site's own files from this device, so a second visit doesn't
// fetch them again and a page someone has read before opens without a connection.
// src/lib/keepFiles.ts puts them there and holds the switch that turns all of
// this off. Everything else goes to the network as if this file weren't here.

// Their names or addresses change with their contents, so none can be out of date.
const FILES = ['/assets/*', '/fonts/latin/*', '/film/*']
// A page comes from the network. If that says nothing for this long, the kept one opens.
const PATIENCE = 4000
const WEEK = 7 * 24 * 60 * 60 * 1000

addEventListener('install', (event) => {
  skipWaiting()
  // Chrome reads these itself, so no page waits for this script to start.
  const routes = [
    ...FILES.map((pathname) => ({ condition: { urlPattern: { pathname } }, source: 'cache' })),
    { condition: { requestMode: 'navigate' }, source: 'race-network-and-fetch-handler' },
    { condition: { urlPattern: '/*' }, source: 'network' },
  ]
  event.waitUntil(Promise.resolve(event.addRoutes?.(routes)).catch(() => {}))
})

addEventListener('activate', (event) => {
  // Other browsers send for the page while this script starts.
  if (typeof InstallEvent === 'undefined' || !('addRoutes' in InstallEvent.prototype)) event.waitUntil(Promise.resolve(registration.navigationPreload?.enable()).catch(() => {}))
})

/** A page the way it was last read, for a line that is slow or gone. */
const keptPage = ({ origin, pathname }) => caches.match(origin + (pathname.replace(/\/+$/, '') || '/')).catch(() => {})
const fresh = (page) => Date.now() - Date.parse(page?.headers.get('date')) < WEEK

async function openPage(event) {
  const address = new URL(event.request.url)
  const coming = Promise.resolve(event.preloadResponse).then((page) => page ?? fetch(event.request))
  const waited = new Promise((done) => setTimeout(done, PATIENCE))
  try {
    const page = await Promise.race([coming, waited])
    if (page && page.status < 500) return page
    const kept = await keptPage(address)
    // Someone who can still get the new page doesn't see one from long ago.
    if (page ? kept : fresh(kept)) return kept
    return await coming
  } catch {
    return (await keptPage(address)) ?? Response.error()
  }
}

addEventListener('fetch', (event) => {
  const { origin, pathname } = new URL(event.request.url)
  if (origin !== location.origin || event.request.method !== 'GET') return
  if (event.request.mode === 'navigate') return event.respondWith(openPage(event))
  if (!FILES.some((path) => pathname.startsWith(path.slice(0, -1)))) return
  event.respondWith(caches.match(event.request).catch(() => {}).then((kept) => kept ?? fetch(event.request)))
})
