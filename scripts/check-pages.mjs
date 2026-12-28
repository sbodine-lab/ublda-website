// Opens the site as it is about to be published and fails when a page is broken.
// Checks (checks.yml) runs it on every pull request, and the deploy runs it before
// anything goes live.
//
//   npm run build
//   node --experimental-strip-types scripts/prepare-github-pages.mjs
//   npm run check:pages                 (or: npm run check:pages -- /join /events)
//
// 1. Every link, picture, font and script that a page or the code names has to be in dist/.
// 2. Every address has to open on a phone without 3D and on a laptop with it: the code
//    takes over from the drawn page, nothing throws, every file and picture arrives and
//    nothing hangs over the side.
// 3. The menu, Back, the page for unknown addresses and the forms have to work, and the
//    pages that follow the calendar have to open later in the year.
//
// Nothing leaves the computer. Google gets a stand-in, so no form is really sent.
// Set CHROME to use another browser than the installed Chrome.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { Parser } from 'htmlparser2'
import { chromium } from 'playwright'
import { menuPages } from '../src/features/equator/menuPages.ts'
import { PUBLISHED_ROUTES } from '../src/lib/publishedRoutes.ts'
import { canonicalPublicPath, movedTo } from '../src/lib/publicRoutes.ts'
import { CONSULTING_APPLICATIONS_OPEN, FORM_ENDPOINT, siteForms } from '../src/lib/siteForms.ts'

const dist = path.resolve(import.meta.dirname, '../dist')
const only = process.argv.slice(2)
/** These two lead to Google. */
const LEAVES = ['/admin', '/unsubscribe']
const ADDRESSES = ['/', ...PUBLISHED_ROUTES.map((route) => `/${route}`)].filter((address) => !LEAVES.includes(address))
const PHONE = { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }
const LAPTOP = { viewport: { width: 1440, height: 900 } }
/** Pages opened at once. */
const AT_ONCE = 4

if (!existsSync(path.join(dist, '404.html'))) {
  console.error('dist/ is not ready. Run `npm run build` and scripts/prepare-github-pages.mjs first.')
  process.exit(1)
}

/* The files, served the way GitHub Pages does it. */

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png',
  jpg: 'image/jpeg', woff2: 'font/woff2', mp4: 'video/mp4', pdf: 'application/pdf', xml: 'application/xml', txt: 'text/plain; charset=utf-8', wasm: 'application/wasm',
}
/** The file an address gets, or undefined for one that GitHub Pages answers with 404.html. */
function fileFor(address) {
  let name
  try { name = path.join(dist, decodeURIComponent(address)) } catch { return }
  if (!name.startsWith(dist)) return
  return [name, `${name}.html`, path.join(name, 'index.html')].find((it) => statSync(it, { throwIfNoEntry: false })?.isFile())
}
const server = createServer((request, response) => {
  const file = fileFor(new URL(request.url, 'http://localhost').pathname)
  const body = readFileSync(file ?? path.join(dist, '404.html'))
  response.writeHead(file ? 200 : 404, { 'content-type': TYPES[path.extname(file ?? '404.html').slice(1)] ?? 'application/octet-stream', 'content-length': body.length })
  response.end(request.method === 'HEAD' ? undefined : body)
})

/* Everything the files name. */

function checkNames(fault) {
  const known = (address, from = '/') => {
    const { origin, pathname } = new URL(address, `https://ublda.org${from}`)
    return origin !== 'https://ublda.org' || !!fileFor(pathname) || !!fileFor(movedTo(canonicalPublicPath(pathname)) ?? '/no')
  }
  const files = readdirSync(dist, { recursive: true }).map((name) => name.split(path.sep).join('/'))
  for (const name of files) {
    const text = () => readFileSync(path.join(dist, name), 'utf8')
    const named = new Set()
    if (name.endsWith('.html')) {
      const parser = new Parser({
        onopentag: (_, { href, src, poster, srcset, imagesrcset }) => {
          for (const it of [href, src, poster]) if (it) named.add(it)
          for (const set of [srcset, imagesrcset]) for (const it of set?.split(/,\s+/) ?? []) named.add(it.trim().split(/\s+/)[0])
        },
      })
      parser.write(text())
      parser.end()
    } else if (/^assets\/.+\.js$/.test(name)) {
      for (const [, it] of text().matchAll(/["'`](\/[\w./-]+\.(?:webp|jpe?g|png|svg|mp4|woff2|pdf|json|bin|gz))["'`]/g)) named.add(it)
    } else if (/^assets\/.+\.css$/.test(name)) {
      for (const [, it] of text().matchAll(/url\(["']?([^"')]+)/g)) named.add(it)
    }
    for (const it of named) if (!/^(data|blob|mailto|tel|sms):|^(#|%23)/.test(it) && !known(it, `/${name}`)) fault(`${name} names ${it}, which isn't in the site`)
  }
  return files.length
}

/* The pages in a browser. */

const base = await new Promise((done) => server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)))
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  // The dead proxy keeps the browser from opening a connection to anyone else.
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1'],
})

/** Runs in the page: a device that can't draw in 3D. */
const noGraphics = () => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) }
}
/** Runs in the page: a device with a graphics card, so the scenes are really drawn.
    A scene that can't be drawn leaves its still picture up, so visitors never see
    an error. This tells. */
const withGraphics = () => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) { return get.call(this, kind, options && { ...options, failIfMajorPerformanceCaveat: false }) }
  const { getParameter, linkProgram } = WebGL2RenderingContext.prototype
  const RENDERER = 0x9246
  Object.assign(WebGL2RenderingContext.prototype, {
    getParameter(name) { return name === RENDERER ? 'A graphics card' : getParameter.call(this, name) },
    linkProgram(program) {
      linkProgram.call(this, program)
      if (this.getProgramParameter(program, this.LINK_STATUS) !== false) return
      const [why] = this.getAttachedShaders(program).map((it) => this.getShaderInfoLog(it)).filter(Boolean)
      console.error(`A 3D scene can't be drawn. ${why ?? this.getProgramInfoLog(program)}`)
    },
  })
}

/** Runs in the page: a graphics card whose driver fails as soon as it is used. */
const badGraphics = () => {
  withGraphics()
  WebGL2RenderingContext.prototype.createProgram = () => { throw new Error('The driver failed') }
}
/** Runs in the page: puts all words in tags of their own, as Google Translate does. */
const translated = () => addEventListener('load', () => {
  const change = () => {
    const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const words = []
    while (all.nextNode()) if (all.currentNode.data.trim() && !all.currentNode.parentElement.closest('font, script, style, noscript, template')) words.push(all.currentNode)
    for (const it of words) {
      const outer = document.createElement('font')
      outer.appendChild(document.createElement('font')).textContent = it.data
      it.replaceWith(outer)
    }
  }
  setInterval(change, 100)
})

/** A visitor of their own, whose page reports what goes wrong on it. */
async function visitor(fault, device, { runs = withGraphics, missing = false, tells = true } = {}) {
  const context = await browser.newContext({ timezoneId: 'America/Detroit', serviceWorkers: 'block', ...device })
  const sent = []
  await context.route((url) => url.origin !== base, (route) => {
    const request = route.request()
    if (request.url() === FORM_ENDPOINT) sent.push(JSON.parse(request.postData()))
    return route.fulfill({ json: { ok: true }, headers: { 'access-control-allow-origin': '*' } })
  })
  await context.addInitScript({ content: `{ const withGraphics = ${withGraphics}; (${runs})() }` })
  const page = await context.newPage()
  page.setDefaultTimeout(20_000)
  if (tells) page.on('pageerror', (error) => fault(`threw "${error.message}"`))
  page.on('response', (response) => {
    if (response.status() >= 400 && !(missing && response.request().isNavigationRequest())) fault(`got ${response.status()} for ${response.url().replace(base, '')}`)
  })
  page.on('console', (message) => {
    // A file that didn't arrive is already told apart above, with its address.
    if (tells && message.type() === 'error' && !message.text().startsWith('Failed to load resource')) fault(`logged "${message.text()}"`)
  })
  return { page, sent, leave: () => context.close() }
}

/** Until the site's own code has taken the place of the drawn page. */
const ready = (page) => page.waitForFunction(() => document.querySelector('#root')?.firstElementChild
  && !document.getElementById('first-styles') && !('first' in document.documentElement.dataset) && document.querySelector('h1'))

async function look(page, fault) {
  // A page's own scenes and pictures arrive as someone scrolls.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: 'instant' })
      await new Promise((next) => setTimeout(next, 60))
    }
  })
  await page.waitForLoadState('networkidle')
  const seen = await page.evaluate(async () => {
    const pictures = [...document.images].filter((it) => it.currentSrc)
    await Promise.race([Promise.all(pictures.map((it) => it.decode().catch(() => {}))), new Promise((next) => setTimeout(next, 3000))])
    return {
      headings: [...document.querySelectorAll('h1')].map((it) => it.textContent),
      broken: pictures.filter((it) => it.complete && !it.naturalWidth).map((it) => it.currentSrc),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      words: document.querySelector('main')?.textContent.trim().length ?? 0,
    }
  })
  if (seen.headings.length !== 1) fault(`has ${seen.headings.length} main headings`)
  if (seen.headings.includes('This page didn’t load')) fault('shows "This page didn’t load"')
  if (seen.words < 40) fault('is empty')
  if (seen.over > 0) fault(`is ${seen.over} pixels wider than the screen`)
  for (const it of seen.broken) fault(`shows a broken picture, ${it.replace(base, '')}`)
}

const tasks = []
/** One visit: opens an address, waits for the site and goes on with `steps`. */
const visit = (where, device, address, steps, { at, ...options } = {}) => tasks.push([where, async (fault) => {
  const { page, sent, leave } = await visitor(fault, device, options)
  try {
    if (at) await page.clock.setFixedTime(at)
    await page.goto(base + address)
    await ready(page)
    await steps(page, fault, sent)
  } finally {
    await leave()
  }
}])

for (const address of only.length ? only : ADDRESSES) {
  for (const [name, device, runs] of [['phone', PHONE, noGraphics], ['laptop', LAPTOP, withGraphics]]) {
    visit(`${address} on a ${name}`, device, address, async (page, fault) => {
      const landed = new URL(page.url()).pathname
      const expected = movedTo(address) ?? address
      if (landed !== expected) fault(`went to ${landed}, not ${expected}`)
      await look(page, fault)
    }, { runs })
  }
}

if (!only.length) {
  visit('An unknown address', LAPTOP, '/no-such-page', look, { runs: noGraphics, missing: true })

  // Events, recruiting and applications pass, and these pages change with them.
  for (const days of [14, 45, 120, 400]) {
    for (const address of ['/', '/events', '/join', '/consulting/apply']) {
      visit(`${address} in ${days} days`, PHONE, address, look, { runs: noGraphics, at: new Date(Date.now() + days * 86_400_000) })
    }
  }

  visit('The menu', PHONE, '/', async (page) => {
    for (const [label, address] of menuPages) {
      await page.getByRole('button', { name: 'Explore' }).click()
      await page.locator('#club-menu').getByRole('link', { name: label, exact: true }).click()
      await page.waitForURL(base + address)
      await page.locator('h1').first().waitFor()
    }
    await page.goBack()
    await page.waitForURL(base + menuPages.at(-2)[1])
    await page.locator('h1').first().waitFor()
  }, { runs: noGraphics })

  // A scene that fails leaves its still picture. Everything else on the page has to stay.
  for (const address of ['/', '/roadmap', '/consulting']) visit(`${address} when 3D fails`, LAPTOP, address, look, { runs: badGraphics, tells: false })

  /** Fills in what is on screen and goes on, until the form is sent. */
  const form = (id, address, answers, when = '', options = { runs: noGraphics }) => visit(`The ${id} form${when}`, PHONE, address, async (page, fault, sent) => {
    const box = page.locator('main form').first()
    for (const step of answers) {
      for (const [label, answer] of Object.entries(step)) {
        if (answer === true) await box.getByText(label, { exact: true }).first().click()
        else await box.getByLabel(label).first().fill(answer)
      }
      await box.locator('button[type=submit]:visible').last().click()
      await page.waitForTimeout(500) // A new question ignores the second half of a double press.
    }
    // Only shown once the Sheet has said that it saved the entry.
    await page.getByText(siteForms[id].doneTitle).first().waitFor()
    if (sent.length !== 1 || sent[0].form !== id) fault(`sent ${JSON.stringify(sent)}`)
  }, options)
  const member = ['membership', '/join?program=membership', [{ 'Full name': 'Test', Uniqname: 'test' }, { Junior: true }, { Business: true }]]
  form(...member)
  form(...member, ' when 3D fails', { runs: badGraphics, tells: false })
  form(...member, ' while translated', { runs: translated })
  form('consulting', '/consulting/apply', [
    { 'Full name': 'Test', Uniqname: 'test', Junior: true, 'Major or intended major': 'Business' },
    // The resume and what someone needs from us can stay empty.
    ...(CONSULTING_APPLICATIONS_OPEN ? [{ 'Why UBLDA?': 'Test' }, { 'With a team behind you': 'Test' }, {}, {}] : []),
  ])
  form('partner', '/partnerships?way=recruit', [{ 'What are you recruiting for?': 'Test', 'Full name': 'Test', Email: 'test@example.com', Organization: 'Test' }])
  form('contact', '/contact?topic=speaker', [{ 'Who should we invite?': 'Test', 'Full name': 'Test', Email: 'test@example.com' }])
}

/** What went wrong on one visit. */
async function run([where, go]) {
  const faults = new Set()
  await go((what) => faults.add(`${where}: ${what}`)).catch((error) => faults.add(`${where}: stopped. ${error.message.split('\n').slice(0, 3).join(' ')}`))
  return [...faults]
}

const began = performance.now()
const faults = []
const files = checkNames((what) => faults.push(what))
const count = tasks.length
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let task; (task = tasks.shift());) {
    const found = await run(task)
    if (!found.length) continue
    // A busy computer can be too slow once. What is really broken fails again.
    const again = await run(task)
    if (again.length) faults.push(...again)
    else console.warn(`Fine on the second try. ${found.join('\n')}`)
  }
}))
await browser.close()
server.close()

if (faults.length) {
  console.error(`${faults.length} faults in ${count} visits:\n${faults.map((it) => `  ${it}`).join('\n')}`)
  process.exit(1)
}
console.log(`${files} files name nothing that is missing. ${count} visits without a fault, in ${Math.round((performance.now() - began) / 1000)} seconds.`)
