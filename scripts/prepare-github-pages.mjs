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
// 5. Gives each public route its own <title>, description, canonical URL and link-preview
//    tags from src/lib/routeMeta.ts, marks private and retired routes noindex, and writes
//    sitemap.xml, llms.txt and the structured data from src/lib/structuredData.ts.
// 6. Builds dist/opening.js, which sets the home page's first color from the hour in Ann Arbor.
// 7. Checks that dist/CNAME (copied from public/CNAME) names the ublda.org custom domain.
//
// Usage: node --experimental-strip-types scripts/prepare-github-pages.mjs  (run after `npm run build`)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { AREAS, RESEARCH } from '../src/pages/consulting/research.ts'
import { ROUTE_META, SITE_ORIGIN } from '../src/lib/routeMeta.ts'
import { structuredData } from '../src/lib/structuredData.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const indexPath = path.join(dist, 'index.html')

if (!existsSync(indexPath)) {
  console.error('dist/index.html not found. Run `npm run build` first.')
  process.exit(1)
}

const CUSTOM_DOMAIN = 'ublda.org'

// Routes from src/App.tsx. Any other path is still served through 404.html.
const STATIC_ROUTES = [
  'about',
  'roadmap',
  'events',
  'partnerships',
  'resources',
  'resources/did-you-know',
  'opportunities',
  'events/december-panel',
  'events/arc-thrift',
  'events/nestidd',

  'speakers',
  'speakers/page',
  'speakers/bernstein',
  'speakers/joshi',
  'speakers/damon',
  'speakers/wathore',
  'speakers/lewis',
  'speakers/parker',
  'team',
  'join',
  'links',
  'contact',
  'accessibility',
  'privacy',
  'community',
  'apply',
  'advisory',
  'admin',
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
  'table',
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
let html = readFileSync(indexPath, 'utf8')
  .replace(/\n\s*<link [^>]*data-route-preload[^>]*>/g, '')
  .replace(/\n\s*<(?:link|meta|script) [^>]*data-route-meta[^>]*>(?:[^<]*<\/script>)?/g, '')
if (metaTags.length && !html.includes('http-equiv="Content-Security-Policy"')) {
  html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${metaTags.join('\n    ')}`)
}
// Fail the build rather than ship pages without the security policy.
if (csp && !html.includes('http-equiv="Content-Security-Policy"')) {
  console.error('Could not add the Content-Security-Policy meta tag: <meta charset="UTF-8" /> not found in dist/index.html.')
  process.exit(1)
}
// Route-level preloads. Every public page shares the site shell and most have a file of
// their own on top (src/features/equator/pages.ts). Other routes and 404.html keep the plain shell.
const manifestPath = path.join(dist, '.vite', 'manifest.json')
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
// Vite names a file by its source or, when other files import it too, by its chunk name.
const chunkFor = (source) => manifest[source]
  ?? Object.values(manifest).find((chunk) => chunk.name === path.basename(source, '.tsx') && !chunk.isEntry)
const SHELL = 'src/features/equator/EquatorSite.tsx'
const club = (name) => `src/features/equator/${name}.tsx`
const PAGE_FILES = {
  '': SHELL, about: club('About'), events: club('EventsPage'), join: club('JoinPage'),
  team: club('Editions'), contact: club('Editions'), partnerships: club('Partnerships'),
  opportunities: club('Opportunities'), resources: club('Resources'), 'resources/did-you-know': club('DidYouKnow'),
  community: club('Community'), roadmap: club('Roadmap'), accessibility: club('Accessibility'), privacy: club('Privacy'),
  speakers: club('Speakers'), consulting: 'src/pages/Consulting.tsx',
}
const pageFile = (route) => PAGE_FILES[route]
  ?? (route.startsWith('events/') ? club('EventRecap')
    : route.startsWith('speakers/') ? club('Speakers')
    : route.startsWith('consulting/') || route === 'advisory' ? PAGE_FILES.consulting
    : null)
// Fonts every page draws above the fold (declared in src/features/equator/club.css).
const PAGE_FONTS = ['/fonts/tex-gyre-pagella/texgyrepagella-regular.woff2', '/consulting/dm-sans-regular.woff2']
const preloadsFor = (source) => {
  // The shell, the page and the shared chunks they import. The main bundle is already in the HTML.
  const files = new Set()
  const sheets = new Set()
  const add = (chunk) => {
    if (!chunk || chunk.isEntry || files.has(chunk.file)) return
    files.add(chunk.file)
    for (const css of chunk.css ?? []) sheets.add(css)
    for (const key of chunk.imports ?? []) add(manifest[key])
  }
  add(chunkFor(SHELL))
  add(chunkFor(source))
  return [
    ...[...files].map((file) => `<link rel="modulepreload" crossorigin href="/${file}" data-route-preload />`),
    ...[...sheets].map((css) => `<link rel="preload" as="style" crossorigin href="/${css}" data-route-preload />`),
    ...PAGE_FONTS.map((font) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${font}" data-route-preload />`),
  ].join('\n    ')
}
const escapeText = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const urlFor = (route) => `${SITE_ORIGIN}/${route}`
// Swap the shell's default title, description and share tags for the route's own.
// Routes without an entry (private tools, retired redirects, 404) keep the defaults and get noindex.
const withMeta = (source, route) => {
  const meta = ROUTE_META[route]
  if (!meta) return source.replace(/<title>[^<]*<\/title>/, `<title>${route === '404' ? 'Page not found | UBLDA' : 'UBLDA'}</title>\n    <meta name="robots" content="noindex" data-route-meta />`)
  const url = urlFor(route)
  const image = SITE_ORIGIN + meta.image
  const set = (pattern, replacement) => {
    if (!pattern.test(source)) throw new Error(`index.html is missing ${pattern} needed for ${route || 'home'} metadata.`)
    source = source.replace(pattern, replacement)
  }
  set(/<title>[^<]*<\/title>/, `<title>${escapeText(meta.title)}</title>`)
  set(/(<meta name="description" content=")[^"]*/, `$1${escapeAttr(meta.description)}`)
  set(/(<meta property="og:title" content=")[^"]*/, `$1${escapeAttr(meta.title)}`)
  set(/(<meta property="og:description" content=")[^"]*/, `$1${escapeAttr(meta.description)}`)
  set(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
  set(/(<meta property="og:image" content=")[^"]*/, `$1${image}`)
  set(/(<meta property="og:image:alt" content=")[^"]*/, `$1${escapeAttr(meta.imageAlt)}`)
  set(/(<meta name="twitter:title" content=")[^"]*/, `$1${escapeAttr(meta.title)}`)
  set(/(<meta name="twitter:description" content=")[^"]*/, `$1${escapeAttr(meta.description)}`)
  set(/(<meta name="twitter:image" content=")[^"]*/, `$1${image}`)
  const extra = [`<link rel="canonical" href="${url}" data-route-meta />`]
  if (meta.noindex) extra.push('<meta name="robots" content="noindex" data-route-meta />')
  // Escaped so no value can close the script early.
  extra.push(`<script type="application/ld+json" data-route-meta>${JSON.stringify(structuredData(route)).replaceAll('<', '\\u003c')}</script>`)
  // Readers without JavaScript get the page's own words before the general note.
  if (route) set(/<h1>UBLDA<\/h1>/, `<h1>${escapeText(meta.title)}</h1>\n        <p>${escapeText(meta.description)}</p>`)
  return source.replace('</title>', `</title>\n    ${extra.join('\n    ')}`)
}

// The home page opens on the sky over Ann Arbor, so a small script sets its color
// before anything is drawn. The content policy allows scripts only as files.
await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: dist,
    emptyOutDir: false,
    lib: { entry: path.join(root, 'src/features/equator/sky/opening.ts'), formats: ['iife'], name: 'opening', fileName: () => 'opening.js' },
  },
})
// What each other page opens on, so it doesn't flash pale first. The rest open on the site's own ground.
const OPENINGS = {
  about: '#3a130d', consulting: '#3581cd', join: '#12305a', events: '#ead69f', roadmap: '#0a3658',
}
const LIGHT_OPENINGS = ['events']
const htmlFor = (route) => {
  let page = withMeta(html, route)
  if (OPENINGS[route]) {
    const ink = LIGHT_OPENINGS.includes(route) ? '#0a3658' : '#fff'
    const plain = '<div id="root"></div>'
    if (!page.includes(plain)) throw new Error(`index.html is missing ${plain} needed for the opening color.`)
    page = page.replace(plain, `<div id="root" style="--opening: ${OPENINGS[route]}; --opening-ink: ${ink}"></div>`)
  }
  if (!route) page = page.replace('</title>', '</title>\n    <script src="/opening.js"></script>')
  const source = pageFile(route)
  return source ? page.replace('</head>', `  ${preloadsFor(source)}\n  </head>`) : page
}
for (const source of new Set([SHELL, club('EventRecap'), ...Object.values(PAGE_FILES)])) {
  if (!chunkFor(source)) console.warn(`No manifest entry for ${source}; its pages ship without a full preload.`)
}

writeFileSync(indexPath, htmlFor(''))
writeFileSync(path.join(dist, '404.html'), withMeta(html, '404'))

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

for (const route of Object.keys(ROUTE_META)) {
  if (route && !ROUTES.includes(route)) {
    console.error(`src/lib/routeMeta.ts lists /${route}, which is not in ROUTES.`)
    process.exit(1)
  }
}
const sitemapUrls = Object.entries(ROUTE_META)
  .filter(([, meta]) => !meta.noindex)
  .map(([route]) => `  <url><loc>${urlFor(route)}</loc></url>`)
writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`)

// A plain list of pages for assistants that don't run JavaScript.
writeFileSync(path.join(dist, 'llms.txt'), `# UBLDA\n\n> ${ROUTE_META[''].description}\n\n${Object.entries(ROUTE_META)
  .map(([route, meta]) => `- [${meta.title}](${urlFor(route)}): ${meta.description}`).join('\n')}\n`)

const cnamePath = path.join(dist, 'CNAME')
if (!existsSync(cnamePath) || readFileSync(cnamePath, 'utf8').trim() !== CUSTOM_DOMAIN) {
  console.error(`dist/CNAME must contain ${CUSTOM_DOMAIN}. Check public/CNAME.`)
  process.exit(1)
}
writeFileSync(path.join(dist, '.nojekyll'), '')

console.log(`GitHub Pages files ready: 404.html, ${ROUTES.length} route pages, sitemap.xml (${sitemapUrls.length} URLs), CNAME (${CUSTOM_DOMAIN}).`)
