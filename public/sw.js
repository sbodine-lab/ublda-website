// Hands back the site's own code and fonts from this device, so a second visit
// doesn't fetch them again. src/lib/keepFiles.ts puts them there and holds the
// switch that turns all of this off. Pages, pictures and everything else go to
// the network as if this file weren't here.
const FILES = ['/assets/*', '/fonts/latin/*']

addEventListener('install', (event) => {
  skipWaiting()
  // Chrome reads these itself, so no page waits for this script to start.
  const routes = [
    ...FILES.map((pathname) => ({ condition: { urlPattern: { pathname } }, source: 'cache' })),
    { condition: { urlPattern: '/*' }, source: 'network' },
  ]
  event.waitUntil(Promise.resolve(event.addRoutes?.(routes)).catch(() => {}))
})

addEventListener('fetch', (event) => {
  const { origin, pathname } = new URL(event.request.url)
  if (origin !== location.origin || !FILES.some((path) => pathname.startsWith(path.slice(0, -1)))) return
  event.respondWith(caches.match(event.request).catch(() => {}).then((kept) => kept ?? fetch(event.request)))
})
