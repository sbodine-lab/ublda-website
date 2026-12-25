// Lists CSS rules that nothing on the site uses, to read before a cleanup.
//
//   npm run build
//   npx vite preview                                          (in another window)
//   node --experimental-strip-types scripts/unused-css/find.mjs [address] [folder]
//
// It opens every public page on a phone, a tablet and a laptop, scrolls it,
// presses every button, opens every fold and menu, sends each form to a
// stand-in for Google and visits before, during and after each event. Nothing
// leaves the computer. It takes about half an hour. Set CHROME to use a browser
// other than Playwright's own.
//
// The report has four lists:
//   gone          the class is not in the site's code at all, so nothing can use it
//   switched off  the class is in the code but not in the built files. It waits for
//                 a switch such as FILM_READY or belongs to a part nothing shows
//   not seen      the class is in the built files, but no page drew a match. Read
//                 each one: it may need a state this script can't reach, such as
//                 two events at once
//   replaced      a later rule with the same selector always wins
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { events } from '../../src/lib/events.ts'
import { MEET_THE_CLUBS, RUSH } from '../../src/lib/recruiting.ts'
import { ROUTE_META } from '../../src/lib/routeMeta.ts'
import { classNamer, classesIn, reachableCode, readRules, replaced, resting } from './selectors.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const base = process.argv[2] ?? 'http://localhost:4173'
const folder = process.argv[3] ?? 'outputs/unused-css'

const assets = path.join(root, 'dist/assets')
const built = readdirSync(assets).filter((file) => file.endsWith('.js'))
const site = path.join(root, 'src/features/equator')
const sheets = [...new Set([
  ...[...readFileSync(path.join(site, 'styles.ts'), 'utf8').matchAll(/import "(.+?\.css)"/g)].map((m) => path.join(site, m[1])),
  path.join(site, 'eveningPhotos.css'),
  path.join(root, 'src/styles/global.css'),
  path.join(root, 'src/pages/Table.css'),
])]
const rules = readRules(sheets, root)
const waiting = new Set(rules.flatMap((rule) => rule.selectors.map(resting)))
const total = waiting.size

const PAGES = Object.keys(ROUTE_META).map((route) => `/${route}`)
// Views of a page that have an address but no page of their own.
const VIEWS = [
  '/table', '/no-such-page', '/speakers#lewis', '/events#past-events', '/join?program=membership', '/join?program=consulting',
  '/contact?topic=speaker', '/contact?topic=access', '/partnerships?way=speak', '/resources?need=urgent', '/resources?need=exams', '/resources#feedback',
  '/opportunities?q=remote', '/opportunities?q=zzzz', '/opportunities?in=Events', '/?rsvp=done',
  '/?sky=day', '/?sky=night-snow', '/?sky=sunset-rain', '/?sky=sunrise-fog', '/?sky=night-star', '/?hero=wall', '/?hero=offices', '/?hero=day', '/?hero=night',
]
const FORMS = ['/join?program=membership', '/join?program=consulting', '/consulting/apply', '/consulting/contact', '/contact', '/partnerships?way=speak', '/partnerships?way=recruit', '/resources#feedback']
const SEARCHES = { '/resources': ['broken leg', 'adhd and housing and money', 'suicide', 'zzzz'], '/opportunities': ['remote', 'zzzz'] }
const PHONE = { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }
const SMALL = { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }
const TABLET = { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }
const LAPTOP = { viewport: { width: 1440, height: 900 } }
const SHORT = { viewport: { width: 1100, height: 500 } }
const DAY = 86_400_000
const DATES = [
  ...events.filter((event) => event.startsAt).flatMap((event) => [Date.parse(event.startsAt) - 2 * DAY, Date.parse(event.startsAt) - 3_600_000, Date.parse(event.startsAt) + 1_800_000]),
  MEET_THE_CLUBS.over - DAY, RUSH.over - DAY, RUSH.over + DAY,
]

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  // The dead proxy keeps the browser from opening a connection to anyone else.
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1;localhost'],
})

/** Runs in the page: looks for matches after every change to the page. */
const watch = (selectors) => {
  const left = new Set(selectors)
  const found = []
  let timer = 0
  const look = () => {
    timer = 0
    for (const selector of left) {
      let hit = true // One this browser can't read is never reported.
      try { hit = !!document.querySelector(selector) } catch { /* counted as used */ }
      if (hit) { left.delete(selector); found.push(selector) }
    }
  }
  window.takeFound = () => { look(); return found.splice(0) }
  new MutationObserver(() => { timer ||= setTimeout(look, 40) }).observe(document, { attributes: true, childList: true, subtree: true })
}

/** Google's answer to a form: saved, refused or never reached. */
let answer = 'saved'
const ANSWERS = { saved: { ok: true }, refused: { ok: false, error: 'Check this.', fields: ['name', 'uniqname', 'email', 'message'] } }

async function open(options = {}) {
  const { at, noGraphics, ...rest } = options
  const context = await browser.newContext({ timezoneId: 'America/Detroit', serviceWorkers: 'block', ...rest })
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(base).origin || /^(data|blob):$/.test(url.protocol)) return route.continue()
    if (/^(script|docs)\.google\.com$/.test(url.host) && ANSWERS[answer]) {
      return route.fulfill({ json: ANSWERS[answer], headers: { 'access-control-allow-origin': '*' } })
    }
    return route.abort()
  })
  await context.addInitScript(watch, [...waiting])
  // Drawing without a graphics card is slow, so most visits do without.
  if (noGraphics) await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(1200)
  if (at) await page.clock.setFixedTime(new Date(at))
  return page
}

const take = async (page) => {
  for (const selector of await page.evaluate(() => window.takeFound?.() ?? []).catch(() => [])) waiting.delete(selector)
}
/** A step that not every page has. */
const maybe = async (page, step) => { try { await step() } catch { /* not on this page */ } await take(page) }

async function visit(page, address) {
  await page.goto(base + address, { waitUntil: 'load', timeout: 60_000 })
  await page.locator('h1').first().waitFor({ state: 'attached', timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(500)
  await take(page)
}

async function scroll(page, step) {
  for (let i = 0; i < 90; i++) {
    const still = await page.evaluate((by) => { const from = scrollY; scrollBy({ top: innerHeight * by, behavior: 'instant' }); return scrollY === from }, step)
    await page.waitForTimeout(70)
    if (still) break
  }
  await take(page)
}

async function press(page, address) {
  const landed = new URL(page.url()).pathname // Old addresses pass the visitor on.
  await maybe(page, async () => { await page.getByRole('button', { name: 'Explore' }).click(); await take(page); await page.keyboard.press('Escape') })
  // Two of each kind. The tenth card in a list opens the same way as the first.
  const buttons = await page.locator('main button:visible').evaluateAll((all) => {
    const met = {}
    return all.flatMap((button, i) => {
      const kind = [button, button.parentElement, button.parentElement.parentElement].map((el) => `${el.tagName}.${el.className}`).join(' ')
      met[kind] = (met[kind] ?? 0) + 1
      return met[kind] > 2 ? [] : [i]
    })
  })
  for (const i of buttons) {
    await maybe(page, () => page.locator('main button:visible').nth(i).click({ timeout: 400 }))
    if (await page.locator('dialog[open]').count()) {
      for (const button of await page.locator('dialog[open] button:visible').all()) await maybe(page, () => button.click({ timeout: 300 }))
      await maybe(page, () => page.keyboard.press('Escape'))
    }
    if (new URL(page.url()).pathname !== landed) await visit(page, address)
  }
  for (const fold of (await page.locator('main details > summary').all()).slice(0, 12)) await maybe(page, () => fold.click({ timeout: 300 }))
  await maybe(page, () => page.keyboard.press('Tab'))
}

async function fillAndSend(page) {
  const next = () => page.locator('main form button[type=submit]:visible').last().click()
  await maybe(page, next)
  for (let i = 0; i < 4; i++) {
    for (const field of await page.locator('main form :is(input:not([type=radio],[type=checkbox]), textarea):visible').all()) {
      const email = (await field.getAttribute('type').catch(() => '')) === 'email'
      await maybe(page, () => field.fill(email ? 'test@example.com' : 'test'))
    }
    for (const choice of await page.locator('main form :is(button[type=button], label:has(input[type=radio])):visible').all()) await maybe(page, () => choice.click({ timeout: 300 }))
    await maybe(page, next)
    await page.waitForTimeout(400)
  }
  await page.waitForTimeout(3600)
  await scroll(page, 0.8)
}

async function round(name, options, addresses, step) {
  let page = await open(options)
  for (const address of addresses) {
    try {
      await visit(page, address)
      await step(page, address)
      await take(page)
    } catch (error) {
      console.warn(`  ${address} was cut short: ${error.message.split('\n')[0]}`)
      await page.context().close()
      page = await open(options)
    }
  }
  await page.context().close()
  console.log(`${name}: ${total - waiting.size} of ${total} selectors in use`)
}
const look = async (page) => scroll(page, 0.7)
const lookAndPress = async (page, address) => { await scroll(page, 0.7); await press(page, address) }

await round('phone', { ...PHONE, noGraphics: true }, [...PAGES, ...VIEWS], lookAndPress)
await round('laptop', { ...LAPTOP, noGraphics: true }, [...PAGES, ...VIEWS], lookAndPress)
for (const [name, size] of [['small phone', SMALL], ['tablet', TABLET], ['short window', SHORT]]) await round(name, { ...size, noGraphics: true }, PAGES, look)
for (const [name, size] of [['still phone', PHONE], ['still laptop', LAPTOP]]) await round(name, { ...size, noGraphics: true, reducedMotion: 'reduce' }, [...PAGES, ...VIEWS], look)
for (const [name, size] of [['phone with graphics', PHONE], ['laptop with graphics', LAPTOP]]) await round(name, size, PAGES, look)
for (const [name, size] of [['phone', PHONE], ['laptop', LAPTOP]]) {
  for (answer of ['saved', 'refused', 'offline']) await round(`forms on a ${name}, ${answer}`, { ...size, noGraphics: true }, FORMS, fillAndSend)
  answer = 'saved'
  for (const [address, words] of Object.entries(SEARCHES)) {
    for (const word of words) await round(`${address} for "${word}"`, { ...size, noGraphics: true }, [address], async (page) => {
      await maybe(page, async () => { await page.locator('main :is(textarea, input[type=search]):visible').first().fill(word); await page.keyboard.press('Enter') })
      await scroll(page, 0.8)
      await press(page, address)
    })
  }
  for (const at of DATES) await round(new Date(at).toDateString(), { ...size, noGraphics: true, at }, ['/', '/events', '/join', '/consulting/apply'], async (page, address) => {
    await page.waitForTimeout(address === '/' ? 3000 : 0) // The RSVP window waits a moment.
    for (const button of await page.locator('.eq-site :is(a, button)[class*="promo"]:visible').all()) await maybe(page, () => button.click({ timeout: 500 }))
    await scroll(page, 0.8)
  })
}
await browser.close()

const inCode = classNamer(reachableCode(path.join(root, 'src/main.tsx')))
const inBuild = classNamer(built.map((file) => readFileSync(path.join(assets, file), 'utf8')).join('\n'))
const verdict = (selector) => {
  const classes = classesIn(selector)
  return !classes.every(inCode) ? 'gone' : !classes.every(inBuild) ? 'switched off' : 'not seen'
}
const lists = { gone: [], 'switched off': [], 'not seen': [] }
for (const rule of rules) {
  const dead = rule.selectors.filter((selector) => waiting.has(resting(selector)))
  for (const list of Object.keys(lists)) {
    const selectors = dead.filter((selector) => verdict(selector) === list)
    if (!selectors.length) continue
    const whole = selectors.length === rule.selectors.length
    lists[list].push({ file: rule.file, line: rule.line, selectors, whole, bytes: whole ? rule.bytes : selectors.join(', ').length + 2 })
  }
}
lists.replaced = replaced(rules).map((it) => ({ ...it, selectors: [`${it.selector} { ${it.name}: ${it.value} } by ${it.by}`] }))

const lines = []
for (const [list, found] of Object.entries(lists)) {
  lines.push(`\n${list.toUpperCase()}: ${found.length} in all, ${found.reduce((sum, it) => sum + it.bytes, 0)} bytes`)
  for (const file of new Set(found.map((it) => it.file))) {
    const here = found.filter((it) => it.file === file)
    lines.push(`\n  ${file}: ${here.length}, ${here.reduce((sum, it) => sum + it.bytes, 0)} bytes`)
    for (const it of here) lines.push(`    ${it.line}: ${it.selectors.join(', ')}${it.whole === false ? '   (the rest of the rule is used)' : ''}`)
  }
}
mkdirSync(folder, { recursive: true })
writeFileSync(path.join(folder, 'report.txt'), lines.join('\n').trim() + '\n')
writeFileSync(path.join(folder, 'report.json'), JSON.stringify(lists, null, 1))
console.log(`Report in ${folder}/report.txt`)
