/* Makes the still pictures of the consulting pages from the code that draws them.
   They show when motion is paused, on Save-Data and without a graphics card.
   Start the site with `npx vite --port 5199`, then
   node studio-src/consulting-stills.mjs <folder> [names of the pictures to make]
   Set CHROME to a browser's path to use that one instead of Playwright's own.
   It writes lossless PNGs. Save them to public/consulting as AVIF (quality 46 to
   56) and WebP (66 to 74) under the same names. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

const [out = 'stills', ...only] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('pageerror', (error) => console.error(error.message))
await page.route('**/stills', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Stills</title>' }))

/* `aspect` is the screen the camera is set for. `tall` shows that much more or
   less than the screen, and `keep` is the part of the height to save. */
const SKIES = [
  { name: 'ross-above', size: [1920, 1800], aspect: 1.6, tall: 1.5, land: 1, keep: [0, 1500] },
  { name: 'ross-above-mobile', size: [780, 2194], aspect: 0.462, tall: 1.3, land: 0.72, keep: [253, 1941] },
  { name: 'ross-above-tablet', size: [1536, 2662], aspect: 0.75, tall: 1.3, land: 0.72, keep: [307, 2355] },
  { name: 'title-sky', size: [2200, 860], aspect: 1.6, tall: 0.78, climb: 0.92, tip: -0.05 },
  { name: 'title-sky-mobile', size: [780, 900], aspect: 1.6, tall: 0.9, climb: 0.92, tip: -0.04 },
]
const SEATS = [
  { name: 'arc-seats', size: [1600, 940], from: -50, to: 930, ratio: 1 },
  { name: 'arc-seats-mobile', size: [760, 510], from: -40, to: 506, ratio: 1.3 },
]
for (const still of [...SKIES, ...SEATS].filter((one) => !only.length || only.includes(one.name))) {
  await page.goto('http://localhost:5199/stills')
  const url = await page.evaluate(async (still) => {
    window.softClouds = true
    const [width, height] = still.size
    const canvas = document.createElement('canvas')
    if (still.from !== undefined) {
      const { createSeats } = await import('/src/pages/consulting/arc/renderer.ts')
      const seats = await createSeats(canvas, width < 768, undefined, true)
      seats.resize({ width, height, from: still.from, to: still.to }, still.ratio)
      seats.draw(1)
    } else {
      const { createFlight } = await import('/src/pages/consulting/flight/renderer.ts')
      const { isUpright, shot } = await import('/src/pages/consulting/flight/path.ts')
      const small = width < 768 || still.aspect < 1
      const flight = await createFlight(canvas, small, isUpright(still.aspect), () => false)
      const ground = await (await fetch(`/consulting/ross-ground${small ? '-mobile' : ''}.webp`)).blob()
      flight.ground({ picture: await createImageBitmap(ground), covers: small ? [-40, -150, 190, 115] : [-190, -150, 190, 115] })
      flight.resize(width, height, 1, 0.7)
      const view = shot({ climb: still.climb ?? 1, leave: still.land ? 1 : 0, land: still.land ?? 0, rise: (still.land ?? 0) * 2.1 }, still.aspect)
      // Each frame refines the ones before it.
      for (let i = 0; i < 16; i++) flight.draw({ ...view, lens: view.lens * still.tall, pitch: view.pitch + (still.tip ?? 0) }, 12)
    }
    // On the page's own colour, cut to the part that shows.
    const [top, bottom] = still.keep ?? [0, canvas.height]
    const flat = Object.assign(document.createElement('canvas'), { width: canvas.width, height: bottom - top })
    const c = flat.getContext('2d')
    c.fillStyle = '#f6f6f4'
    c.fillRect(0, 0, flat.width, flat.height)
    c.drawImage(canvas, 0, -top)
    return flat.toDataURL()
  }, still)
  writeFileSync(join(out, `${still.name}.png`), Buffer.from(url.split(',')[1], 'base64'))
  console.log(still.name)
}
await browser.close()
