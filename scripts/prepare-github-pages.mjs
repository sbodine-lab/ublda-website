// Prepares the Vite build in dist/ for GitHub Pages, which only serves static files.
//
// GitHub Pages has no rewrites or custom headers, so this script:
// 1. Copies the CSP and Referrer-Policy from vercel.json into <meta> tags, so the
//    browser still enforces them. (frame-ancestors is ignored in a meta CSP, so it is dropped.)
// 2. Writes dist/404.html so any unknown path still loads the single-page app.
// 3. Writes a copy of index.html for each known route (for example dist/about.html)
//    so those pages return HTTP 200 instead of 404 for visitors, link previews, and search engines.
// 4. Adds <link rel="modulepreload"> for each route's page chunk, so the browser fetches it
//    alongside the main bundle instead of after React starts (one less round trip).
// 5. Checks that dist/CNAME (copied from public/CNAME) names the ublda.org custom domain.
//
// Usage: node --experimental-strip-types scripts/prepare-github-pages.mjs  (run after `npm run build`)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AREAS, RESEARCH } from '../src/pages/consulting/research.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const indexPath = path.join(dist, 'index.html')

if (!existsSync(indexPath)) {
  console.error('dist/index.html not found. Run `npm run build` first.')
  process.exit(1)
}

const CUSTOM_DOMAIN = 'ublda.org'

// Routes from src/App.tsx (public pages) plus the entry points of the leadership
// Decision Center. Any other path is still served through 404.html.
const STATIC_ROUTES = [
  'about',
  'events',
  'partnerships',
  'events/december-panel',
  'events/arc-thrift',
  'events/nestidd',

  'speakers',
  'team',
  'join',
  'brand',
  'links',
  'apply',
  'advisory',
  'unsubscribe',
  'consulting',
  'consulting/apply',
  'consulting/practice',
  'consulting/leadership',
  'consulting/work',
  'consulting/team',
  'consulting/services',
  'consulting/insights',
  'consulting/partners',
  'consulting/contact',
  'housing',
  'housing-intelligence',
  'craft-night',
  'mtc',
  'table',
  'auth/callback',
  'signin',
  'workspace',
  'dashboard',
  'decisions',
  'operations',
  'speaker-ops',
]
const ROUTES = [
  ...STATIC_ROUTES,
  ...AREAS.map((area) => `consulting/services/${area.id}`),
  ...RESEARCH.map((item) => `consulting/insights/${item.id}`),
]

const vercelConfig = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'))
const globalHeaders = vercelConfig.headers?.find((rule) => rule.source === '/(.*)')?.headers ?? []
const headerValue = (key) => globalHeaders.find((header) => header.key === key)?.value

const escapeAttr = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

const metaTags = []
const csp = headerValue('Content-Security-Policy')
if (csp) {
  const metaCsp = csp
    .split(';')
    .map((directive) => directive.trim())
    .filter((directive) => directive && !directive.startsWith('frame-ancestors'))
    .join('; ')
  metaTags.push(`<meta http-equiv="Content-Security-Policy" content="${escapeAttr(metaCsp)}" />`)
}
const referrer = headerValue('Referrer-Policy')
if (referrer) metaTags.push(`<meta name="referrer" content="${escapeAttr(referrer)}" />`)

// Drop route preloads from an earlier run, so running this twice is harmless.
let html = readFileSync(indexPath, 'utf8').replace(/\n\s*<link [^>]*data-route-preload[^>]*>/g, '')
if (metaTags.length && !html.includes('http-equiv="Content-Security-Policy"')) {
  html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${metaTags.join('\n    ')}`)
}
// Fail the build rather than ship pages without the security policy.
if (csp && !html.includes('http-equiv="Content-Security-Policy"')) {
  console.error('Could not add the Content-Security-Policy meta tag: <meta charset="UTF-8" /> not found in dist/index.html.')
  process.exit(1)
}
// Route-level preloads. The club pages share one chunk and Consulting has its own;
// other routes (and 404.html) keep the plain shell.
const manifestPath = path.join(dist, '.vite', 'manifest.json')
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
// Vite keys a lazily imported page by its source path or, when it shares the chunk, by
// `_<name>-<hash>.js`; match on either.
const PAGE_ENTRIES = {
  club: ['src/features/equator/EquatorSite.tsx', 'EquatorSite'],
  consulting: ['src/pages/Consulting.tsx', 'Consulting'],
}
const findChunk = ([source, name]) => manifest[source]
  ?? Object.values(manifest).find((chunk) => chunk.isDynamicEntry && chunk.name === name)
const CLUB_ROUTES = new Set(['', 'about', 'events', 'speakers', 'team', 'join', 'brand', 'links', 'partnerships', 'events/december-panel', 'events/arc-thrift', 'events/nestidd'])
// Fonts the club pages draw above the fold (declared in src/features/equator/equator.css).
const PAGE_FONTS = {
  club: ['/equator-local/national-2-regular.woff2', '/equator-local/national-2-medium.woff2'],
  consulting: [],
}
const preloadsFor = (entry, fonts = []) => {
  const chunk = findChunk(entry)
  if (!chunk) return ''
  // The page chunk plus the shared chunks it imports (the main bundle is already in the HTML).
  const files = [chunk.file, ...(chunk.imports ?? []).filter((key) => key !== 'index.html').map((key) => manifest[key]?.file).filter(Boolean)]
  const tags = files.map((file) => `<link rel="modulepreload" crossorigin href="/${file}" data-route-preload />`)
  for (const css of chunk.css ?? []) tags.push(`<link rel="preload" as="style" crossorigin href="/${css}" data-route-preload />`)
  for (const font of fonts) tags.push(`<link rel="preload" as="font" type="font/woff2" crossorigin href="${font}" data-route-preload />`)
  return tags.join('\n    ')
}
const htmlFor = (route) => {
  const key = CLUB_ROUTES.has(route) ? 'club'
    : route === 'consulting' || route.startsWith('consulting/') || route === 'advisory' ? 'consulting'
    : null
  const tags = key ? preloadsFor(PAGE_ENTRIES[key], PAGE_FONTS[key]) : ''
  return tags ? html.replace('</head>', `  ${tags}\n  </head>`) : html
}
for (const [key, entry] of Object.entries(PAGE_ENTRIES)) {
  if (!findChunk(entry)) console.warn(`No manifest entry for ${entry[0]}; ${key} pages ship without a preload.`)
}

writeFileSync(indexPath, htmlFor(''))
writeFileSync(path.join(dist, '404.html'), html)

for (const route of ROUTES) {
  const target = path.join(dist, `${route}.html`)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, htmlFor(route))
}
// If a route is also a folder (for example /consulting, which has public/consulting/ assets),
// GitHub Pages may redirect /consulting to /consulting/. Give that folder an index.html too;
// the app then drops the trailing slash on its own.
for (const route of ROUTES) {
  const folder = path.join(dist, route)
  if (existsSync(folder) && statSync(folder).isDirectory() && !existsSync(path.join(folder, 'index.html'))) {
    writeFileSync(path.join(folder, 'index.html'), htmlFor(route))
  }
}

const cnamePath = path.join(dist, 'CNAME')
if (!existsSync(cnamePath) || readFileSync(cnamePath, 'utf8').trim() !== CUSTOM_DOMAIN) {
  console.error(`dist/CNAME must contain ${CUSTOM_DOMAIN}. Check public/CNAME.`)
  process.exit(1)
}
writeFileSync(path.join(dist, '.nojekyll'), '')

console.log(`GitHub Pages files ready: 404.html, ${ROUTES.length} route pages, CNAME (${CUSTOM_DOMAIN}).`)
