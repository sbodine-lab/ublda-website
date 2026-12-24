// Checks that a change to the stylesheets leaves every page looking the same.
//
//   npm run build && npx vite preview                         (in another window)
//   node --experimental-strip-types scripts/unused-css/compare.mjs [commit] [address]
//
// It opens each page, gives it the stylesheets of the commit and then the ones
// on disk and compares the computed style of every element, with motion off.
// The commit is the last one unless you name another. Hover and focus are not
// compared and neither is src/styles/global.css. Set CHROME to use a browser
// other than Playwright's own.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { ROUTE_META } from '../../src/lib/routeMeta.ts'

const root = path.resolve(import.meta.dirname, '../..')
const commit = process.argv[2] ?? 'HEAD'
const base = process.argv[3] ?? 'http://localhost:4173'
const folder = 'src/features/equator'
const committed = (file) => execFileSync('git', ['show', `${commit}:${file}`], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 })
const onDisk = (file) => readFileSync(path.join(root, file), 'utf8')
const all = (read) => [...read(`${folder}/styles.ts`).matchAll(/import "(.+?\.css)"/g)].map((m) => read(path.posix.join(folder, m[1]))).join('\n')
const before = all(committed)
const after = all(onDisk)

const PAGES = [...Object.keys(ROUTE_META).map((route) => `/${route}`),
  '/join?program=membership', '/join?program=consulting', '/partnerships?way=speak', '/resources?need=urgent', '/opportunities?in=Events', '/opportunities?q=zzzz']
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1;localhost'] })
let different = 0

for (const [width, height] of [[390, 664], [820, 1180], [1440, 900]]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900, reducedMotion: 'reduce', serviceWorkers: 'block' })
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more) }
    // Swaps the site's stylesheet for another one in the same place.
    window.wear = async (css) => {
      const link = [...document.querySelectorAll('link[rel=stylesheet]')].find((it) => /\/site-/.test(it.href))
      link.disabled = true
      if (!window.worn) { window.worn = document.createElement('style'); link.after(window.worn) }
      window.worn.textContent = css
      await new Promise((done) => setTimeout(done, 150))
      return [...document.querySelectorAll('html, body, body *')].filter((el) => el.tagName === 'svg' || !el.closest('svg')).flatMap((el) => [null, '::before', '::after'].map((part) => {
        const style = getComputedStyle(el, part)
        if (part && style.content === 'none') return { el, part, values: null }
        return { el, part, values: Object.fromEntries([...style].map((name) => [name, style.getPropertyValue(name)])) }
      }))
    }
  })
  const page = await context.newPage()
  for (const address of PAGES) {
    await page.goto(base + address, { timeout: 60_000 })
    await page.locator('h1').first().waitFor({ state: 'attached' })
    // A ready-made page shows with a few styles of its own until the code arrives.
    await page.locator('#first-styles').waitFor({ state: 'detached' })
    const found = await page.evaluate(async ([before, after]) => {
      // Draw everything once, so nothing arrives between the two looks.
      scrollTo(0, document.documentElement.scrollHeight)
      await new Promise((done) => setTimeout(done, 300))
      scrollTo(0, 0)
      await document.fonts.ready
      const first = await window.wear(before)
      const second = await window.wear(after)
      const again = await window.wear(before)
      if (first.length !== second.length || first.length !== again.length) return ['the page itself changed while it was compared']
      const out = new Set()
      first.forEach(({ el, part, values }, i) => {
        const name = `${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className}${part ?? ''}`
        if (!values || !second[i].values) { if (!values !== !second[i].values) out.add(`${name} ${values ? 'is gone' : 'is new'}`); return }
        for (const key in values) {
          // A value that moves by itself, such as a slideshow's, says nothing.
          if (values[key] !== second[i].values[key] && values[key] === again[i].values?.[key]) out.add(`${name} { ${key}: ${values[key].slice(0, 60)} } is now ${second[i].values[key].slice(0, 60)}`)
        }
      })
      return [...out]
    }, [before, after])
    if (!found.length) continue
    different++
    console.log(`\n${address} at ${width} wide: ${found.length} differences\n  ${found.slice(0, 12).join('\n  ')}`)
  }
  await context.close()
}
await browser.close()
console.log(different ? `\n${different} pages differ` : 'No page looks different')
process.exit(different ? 1 : 0)
