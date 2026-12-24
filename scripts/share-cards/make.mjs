// Draws the pictures that show when a page is shared, 1200 by 630, into public/og.
// src/lib/routeMeta.ts says which page uses which. Run it from the repo root after
// adding a speaker or a recap, or after changing a name, title or portrait:
//   node --experimental-strip-types scripts/share-cards/make.mjs
// CHROME can point at a Chrome that is already installed.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { speakers } from '../../src/features/equator/speakerProfiles.ts'
import { recaps } from '../../src/features/equator/recaps.ts'
import { events } from '../../src/lib/events.ts'

const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const picture = (file) => data(`public/${file}`, file.endsWith('.svg') ? 'image/svg+xml' : 'image/webp')
const logo = data('scripts/share-cards/ublda.svg', 'image/svg+xml')
const consultingLogo = data('scripts/share-cards/ublda-consulting.svg', 'image/svg+xml')
const css = readFileSync('src/features/equator/speakerCollage.css', 'utf8')
const cutouts = [...css.matchAll(/^\.cutout.*$/gm)].map(([line]) => line).join('\n')

const page = (body, ground = '#faf9f6', ink = '#0a3658') => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family:ClubSerif; src:url(${data('public/fonts/tex-gyre-pagella/texgyrepagella-regular.woff2', 'font/woff2')}); }
@font-face { font-family:ClubSans; src:url(${data('public/fonts/latin/ublda-sans-regular.woff2', 'font/woff2')}); }
* { box-sizing:border-box; margin:0; }
body { position:relative; width:1200px; height:630px; overflow:hidden; background:${ground}; color:${ink}; font-family:ClubSans; }
.words { position:absolute; z-index:1; left:72px; top:72px; bottom:72px; width:600px; display:flex; flex-direction:column; justify-content:space-between; }
h1 { font:400 84px/1 ClubSerif; letter-spacing:-.04em; text-wrap:balance; }
p { max-width:540px; margin-top:24px; font-size:32px; line-height:1.3; text-wrap:balance; }
.logo { height:64px; align-self:flex-start; }
.plate { align-self:flex-start; }
.plate .logo { display:block; height:60px; }
/* The logo's navy and teal need a pale ground. */
.on-colour .plate { padding:16px 22px; border-radius:18px; background:#faf9f6; }
.on-colour .plate .logo { height:48px; }
.shot { position:absolute; object-fit:contain; }
${cutouts}
.cutout { position:absolute; right:84px; bottom:0; width:430px; }
.cutout-page, .cutout-parker { bottom:48px; }
.cutout img { position:absolute; left:50%; bottom:-1px; width:calc(var(--size) * 100%); aspect-ratio:4/5; object-fit:contain; transform:translate(calc(-50% + var(--x)),var(--y)); filter:grayscale(1) contrast(1.04); }
</style><body class="${/^#(faf9f6|f6f6f4|dbe8f0)$/.test(ground) ? '' : 'on-colour'}">${body}`
const words = (title, text, mark = logo, size = 84) =>
  `<div class="words"><div><h1 style="font-size:${size}px">${title}</h1>${text ? `<p>${text}</p>` : ''}</div>${mark && `<span class="plate"><img class="logo" src="${mark}"></span>`}</div>`

const cards = {
  home: page(`${words('Making business work for everyone.', 'Undergraduate Business Leaders for Diverse Abilities at Michigan Ross', '', 100)}
    <img class="shot" style="right:-150px;top:-110px;width:850px;height:850px" src="${picture('logo-symbol.svg')}">`),
  consulting: page(`${words('Student consulting at Michigan Ross', 'For disability-forward organizations and companies that want to be more accessible', consultingLogo, 76)}
    <img class="shot" style="right:-150px;top:-110px;width:850px;height:850px" src="${picture('logo-symbol.svg')}">`, '#dbe8f0'),
  'consulting-work': page(`${words('Could Arc University reach a national audience?', 'A project with Arc Thrift Stores', consultingLogo, 64)}
    <img class="shot" style="right:-60px;top:95px;width:660px;height:440px" src="${picture('consulting/arc-seats.webp')}">`, '#f6f6f4'),
  roadmap: page(`${words('Where we’re going', 'What UBLDA wants to build at Michigan Ross')}
    <img class="shot" style="right:10px;top:-10px;width:620px;height:640px" src="${picture('stories/roadmap/home.webp')}">`, '#b0d9cf'),
}
for (const { id, name, role } of speakers) {
  cards[`speaker-${id}`] = page(`${words(name, role)}
    <span class="cutout cutout-${id}"><span class="cutout-shape"></span><span class="cutout-person"><img src="${picture(`guests/${id}-cut-900.webp`)}"></span></span>`, '#f6f6f4')
}
for (const event of events) {
  if (!event.recap) continue
  const { id } = recaps[event.recap.to]
  const dark = event.recap.ground === '#0a3658'
  const guest = event.title.replace(/^Fireside Chat with /, '')
  cards[`event-${id}`] = page(`${words(guest === event.title ? event.title : guest.split(',')[0], `${guest === event.title ? 'A panel' : 'A fireside chat'} at Michigan Ross, ${event.date}`, logo, 80)}
    <img class="shot" style="right:-40px;top:35px;width:690px;height:575px" src="${picture(event.recap.still.slice(1))}">`, event.recap.ground, dark ? '#faf9f6' : '#0a3658')
}

const browser = await chromium.launch({ executablePath: process.env.CHROME })
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const [name, html] of Object.entries(cards)) {
  await tab.setContent(html)
  await tab.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((img) => img.decode())]))
  await tab.screenshot({ path: `public/og/${name}.jpg`, type: 'jpeg', quality: 88 })
}
await browser.close()
console.log(`${Object.keys(cards).length} cards in public/og`)
