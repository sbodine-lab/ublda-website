// Prepares the Vite build in dist/ for GitHub Pages, which only serves static files.
//
// GitHub Pages has no rewrites or custom headers, so this script:
// 1. Copies the CSP and Referrer-Policy from vercel.json into <meta> tags, so the
//    browser still enforces them. (frame-ancestors is ignored in a meta CSP, so it is dropped.)
// 2. Writes dist/404.html, which GitHub Pages answers with for any address it doesn't know.
// 3. Writes a copy of index.html for each known route (for example dist/about.html)
//    so those pages return HTTP 200 instead of 404 for visitors, link previews, and search engines.
// 4. Adds <link rel="modulepreload"> for each route's page chunk, so the browser fetches it
//    alongside the main bundle instead of after React starts (one less round trip).
// 5. Gives each public route its own <title>, description, canonical URL and link-preview
//    tags from src/lib/routeMeta.ts, marks private and retired routes noindex, and writes
//    sitemap.xml, llms.txt and the structured data from src/lib/structuredData.ts.
// 6. Draws each page with src/prerender.tsx and writes its words into its file, with the
//    styles they need, so they show before any code arrives. src/lib/takeOver.ts carries on.
// 7. Checks that dist/CNAME (copied from public/CNAME) names the ublda.org custom domain.
//
// Usage: node --experimental-strip-types scripts/prepare-github-pages.mjs  (run after `npm run build`)
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'
import { PUBLISHED_ROUTES } from '../src/lib/publishedRoutes.ts'
import { REMOVAL_FORM_URL } from '../src/lib/forms.ts'
import { movedTo } from '../src/lib/publicRoutes.ts'
import { TURNS } from '../src/features/equator/catalogTurn.ts'
import { ROUTE_META, SITE_ORIGIN } from '../src/lib/routeMeta.ts'
import { structuredData } from '../src/lib/structuredData.ts'
import { VISITORS_URL } from '../src/lib/visitCounts.ts'
import { find, firstStyles, standAlone } from './page-html.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const indexPath = path.join(dist, 'index.html')

if (!existsSync(indexPath)) {
  console.error('dist/index.html not found. Run `npm run build` first.')
  process.exit(1)
}

const CUSTOM_DOMAIN = 'ublda.org'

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

let html = readFileSync(indexPath, 'utf8')
if (html.includes('data-route-meta')) {
  console.error('dist/ is already prepared. Run `npm run build` first.')
  process.exit(1)
}
if (metaTags.length && !html.includes('http-equiv="Content-Security-Policy"')) {
  html = html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${metaTags.join('\n    ')}`)
}
// Fail the build rather than ship pages without the security policy.
if (csp && !html.includes('http-equiv="Content-Security-Policy"')) {
  console.error('Could not add the Content-Security-Policy meta tag: <meta charset="UTF-8" /> not found in dist/index.html.')
  process.exit(1)
}
// Route-level preloads. Every public page shares the site shell and most have a file of
// their own on top (src/features/equator/pages.ts). The rest keep the plain shell.
const manifestPath = path.join(dist, '.vite', 'manifest.json')
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
// Vite names a file by its source or, when other files import it too, by its chunk name.
const chunkFor = (source) => manifest[source]
  ?? Object.values(manifest).find((chunk) => chunk.name === path.parse(source).name && !chunk.isEntry)
const SHELL = 'src/features/equator/site.ts'
// Comes last, because pages open without it (src/features/equator/motion.ts).
const SCENES = 'src/features/equator/scrollScenes.ts'
const club = (name) => `src/features/equator/${name}.tsx`
const PAGE_FILES = {
  '': club('Home'), about: club('About'), events: club('EventsPage'), join: club('JoinPage'),
  team: club('Roster'), contact: club('Contact'), partnerships: club('Partnerships'),
  opportunities: club('Opportunities'), resources: club('Resources'), 'resources/did-you-know': club('DidYouKnow'),
  community: club('Community'), roadmap: club('Roadmap'), accessibility: club('Accessibility'), privacy: club('Privacy'),
  speakers: club('Speakers'), consulting: 'src/pages/Consulting.tsx',
}
const pageFile = (route) => PAGE_FILES[route]
  ?? (route === '404' ? club('NotFound') : null)
  ?? (route.startsWith('events/') ? club('EventRecap')
    : route.startsWith('speakers/') ? club('Speakers')
    : route.startsWith('consulting/') || route === 'advisory' ? PAGE_FILES.consulting
    : null)
// Fonts every page draws above the fold (declared in src/features/equator/club.css).
const PAGE_FONTS = ['serif', 'sans-regular', 'sans-bold'].map((name) => `/fonts/latin/ublda-${name}.woff2`)
// The shell, the page and the shared chunks they import. The main bundle is already in the HTML.
const filesFor = (source) => {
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
  const first = files.size
  add(chunkFor(SCENES))
  return { files: [...files].slice(0, first), scenes: [...files].slice(first), sheets: [...sheets] }
}
const preload = (file) => `<link rel="modulepreload" crossorigin fetchpriority="low" href="/${file}" />`
// The words come first. Everything here waits its turn behind them and their fonts.
const preloadsFor = (files) => [
  ...PAGE_FONTS.map((font) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${font}" />`),
  ...files.map(preload),
].join('\n    ')
// The full styles stand after the words. Chrome never ranks a stylesheet below the
// picture at the top of a page, so they are asked for after it.
const lateStyles = (sheets) => sheets.map((css) => `\n    <link rel="preload" as="style" crossorigin fetchpriority="low" data-late href="/${css}" />`).join('')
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
  set(/(<meta name="twitter:image:alt" content=")[^"]*/, `$1${escapeAttr(meta.imageAlt)}`)
  set(/(<meta name="twitter:title" content=")[^"]*/, `$1${escapeAttr(meta.title)}`)
  set(/(<meta name="twitter:description" content=")[^"]*/, `$1${escapeAttr(meta.description)}`)
  set(/(<meta name="twitter:image" content=")[^"]*/, `$1${image}`)
  const extra = [`<link rel="canonical" href="${url}" data-route-meta />`]
  if (meta.noindex) extra.push('<meta name="robots" content="noindex" data-route-meta />')
  // Escaped so no value can close the script early.
  extra.push(`<script type="application/ld+json" data-route-meta>${JSON.stringify(structuredData(route)).replaceAll('<', '\\u003c')}</script>`)
  return source.replace('</title>', `</title>\n    ${extra.join('\n    ')}`)
}

/* The words of each page, drawn here so they are in its file. */

// The page drawn without a browser. An error here names the page and what it asked for.
// Reading window, matchMedia, storage or the time while a component draws is the usual cause:
// move it into an effect, or give useSyncExternalStore a value for the server.
const cache = path.join(root, 'node_modules', '.cache')
mkdirSync(cache, { recursive: true })
const drawing = mkdtempSync(path.join(cache, 'prerender-')) // Its own, so two builds at once don't mix.
process.on('exit', () => rmSync(drawing, { recursive: true, force: true }))
await build({
  root,
  logLevel: 'warn',
  build: { ssr: 'src/prerender.tsx', outDir: drawing, emptyOutDir: true, copyPublicDir: false, manifest: false },
})
const { render } = await import(pathToFileURL(path.join(drawing, 'prerender.js')).href)
const draw = async (route, sky, turn = 0) => {
  try {
    return standAlone(await render(`/${route}?sky=${sky}-fair&turn=${turn}`))
  } catch (error) {
    console.error(`/${route} could not be drawn at build. See "Pages drawn at build" in README.md.`)
    throw error
  }
}

// A script short enough to stand in the page. The content policy lets it run by its hash.
const inline = async (entry) => {
  const [{ output }] = await build({
    root,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    build: { write: false, lib: { entry: path.join(root, entry), formats: ['iife'], name: 'inline' } },
  })
  const code = output[0].code.trim()
  return { tag: `<script>${code}</script>`, hash: `'sha256-${createHash('sha256').update(code).digest('base64')}'` }
}
const early = await inline('src/lib/early.ts')
const opening = await inline('src/features/equator/sky/opening.ts')
const catalog = await inline('src/features/equator/catalogOpening.ts')

// The opening and the footer stand under the sky over Ross, so each is
// written for every sky it can have, without snow. sky/opening.ts keeps the right one.
const SKIES = ['night', 'dawn', 'sunrise', 'day', 'sunset', 'dusk']
// /opportunities shows other picks on every visit, so it is written for several
// visits in the same way, and catalogOpening.ts keeps one.
const PICKS = ['cat-mosaic', 'cat-um', 'cat-sums', 'cat-agenda', 'cat-logos', 'cat-credits']

/** Swaps each part that differs between these drawings for all of its versions, with the script that keeps one. */
const withEach = (words, drawn, parts, label, script) => {
  for (const part of parts) {
    const versions = drawn.map((it) => {
      const at = find(it, part)
      return at && it.slice(at.start, at.end)
    })
    if (versions.every((it) => it === versions[0])) continue
    const { start, end } = find(words, part)
    const all = versions.map((it, i) => `<template${label(i)}>${it ?? ''}</template>`).join('')
    words = words.slice(0, start) + all + script.tag + `<noscript>${versions[0]}</noscript>` + words.slice(end)
  }
  return words
}
const wordsFor = async (route) => {
  const skies = []
  for (const sky of SKIES) skies.push(await draw(route, sky)) // One at a time, see src/prerender.tsx.
  const words = withEach(skies[0], skies, ['club-end', 'club-opening', 'joinup-open'], (i) => ` data-sky="${SKIES[i]}"`, opening)
  if (route !== 'opportunities') return words
  const visits = []
  for (let turn = 0; turn < TURNS; turn++) visits.push(await draw(route, SKIES[0], turn))
  return withEach(words, visits, PICKS, () => '', catalog)
}

const REST = /<noscript>[\s\S]*<\/noscript>/
const STYLESHEET = /<link rel="stylesheet"([^>]*)href="\/([^"]+)"([^>]*)>/
const NOTE = '<p style="margin: 0; padding: 1rem; background: #fff; color: #0a3658; font: 1rem/1.5 sans-serif">The forms on this site need JavaScript. You can also email <a href="mailto:snaber@umich.edu">snaber@umich.edu</a>.</p>'

/** One page as it is published. `like` is the page whose words it shows. */
const htmlFor = async (route, like = route) => {
  let page = withMeta(html, route)
  const source = pageFile(like)
  if (!source) return page
  const words = await wordsFor(like)
  const { files, scenes, sheets } = filesFor(source)
  const first = STYLESHEET.exec(page)
  if (!first || !REST.test(page) || !page.includes('<div id="root"></div>')) throw new Error('index.html has changed shape. Update htmlFor in scripts/prepare-github-pages.mjs.')
  const all = [first[2], ...sheets]
  const styles = firstStyles(words, all.map((file) => readFileSync(path.join(dist, file), 'utf8')))
  // The styles this page needs are in it. The full files come with the code (src/lib/takeOver.ts).
  page = page
    .replace(STYLESHEET, '')
    .replace(/<link rel="modulepreload"[^>]*>\s*/g, '') // They come back below, in their turn.
    .replace('<script type="module"', '$& fetchpriority="low"')
    .replace('</head>', () => `  ${preloadsFor(files)}\n    <style id="first-styles">${styles}</style>\n    ${early.tag}\n  </head>`)
    .replace(REST, () => `<noscript>${all.map((file) => `<link rel="stylesheet" href="/${file}" />`).join('')}${NOTE}</noscript>`)
    .replace('<div id="root"></div>', () => `<div id="root">${words}</div>${lateStyles(all)}${scenes.map((file) => `\n    ${preload(file)}`).join('')}`)
  const hashes = [early, opening, catalog].filter(({ tag }) => page.includes(tag)).map(({ hash }) => hash)
  return page.replace("script-src 'self'", () => `script-src 'self' ${hashes.join(' ')}`)
}
/** For addresses that only lead somewhere else. */
const leadTo = (route, address, name) => withMeta(html, route)
  .replace('</title>', `</title>\n    <meta http-equiv="refresh" content="0; url=${escapeAttr(address)}" />`)
  .replace('<div id="root"></div>', `<div id="root"></div>\n    <p style="margin: 2rem; font: 1.125rem/1.5 sans-serif"><a href="${escapeAttr(address)}">${name}</a></p>`)
const LEADS = { unsubscribe: [REMOVAL_FORM_URL, 'Unsubscribe from UBLDA emails'], admin: [VISITORS_URL, 'Website visitors'] }

for (const source of new Set([SHELL, SCENES, club('EventRecap'), ...Object.values(PAGE_FILES)])) {
  if (!chunkFor(source)) console.warn(`No manifest entry for ${source}; its pages ship without a full preload.`)
}

const pages = { '404': await htmlFor('404') }
for (const route of ['', ...PUBLISHED_ROUTES]) {
  const moved = movedTo(`/${route}`)?.slice(1)
  pages[route || 'index'] = LEADS[route] ? leadTo(route, ...LEADS[route]) : await htmlFor(route, moved)
}
for (const [name, page] of Object.entries(pages)) {
  const target = path.join(dist, `${name}.html`)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, page)
}
// If a route is also a folder (for example /consulting, which has public/consulting/ assets),
// GitHub Pages may redirect /consulting to /consulting/. Give that folder an index.html too;
// the app then drops the trailing slash on its own.
for (const route of PUBLISHED_ROUTES) {
  const folder = path.join(dist, route)
  if (existsSync(folder) && statSync(folder).isDirectory() && !existsSync(path.join(folder, 'index.html'))) {
    writeFileSync(path.join(folder, 'index.html'), pages[route])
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

console.log(`GitHub Pages files ready: 404.html, ${PUBLISHED_ROUTES.length} route pages, sitemap.xml (${sitemapUrls.length} URLs), CNAME (${CUSTOM_DOMAIN}).`)
