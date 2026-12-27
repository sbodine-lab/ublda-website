// Written into the top of every page by scripts/prepare-github-pages.mjs, for the
// moment before the site's code arrives.
import { reloadIfOutdated } from './outdated'

// Says that the page stands as it came, for motion.css. takeOver.ts takes it off.
document.documentElement.dataset.first = ''

// Keeps the last button someone pressed, so the press isn't lost. takeOver.ts
// acts on it. Sending a form always waits. A button outside a form also calls
// itself "submit" when nothing else is said.
addEventListener('click', ({ target }) => {
  const button = (target as Element).closest?.('button')
  if (button) window.tapped = button.form && button.type === 'submit' ? undefined : button
}, { capture: true })

// Marks the lists someone opens or closes, for takeOver.ts too.
addEventListener('toggle', ({ target }) => {
  if (target instanceof HTMLDetailsElement) target.dataset.turned = ''
}, { capture: true })

// The site's code itself, or a picture, didn't arrive because the connection
// dropped. Asks again, a little later each time. Code that an update replaced
// comes with a new page instead.
const tries = new WeakMap<Element, number>()
let codeTries = 0
addEventListener('error', ({ target }) => {
  if (target instanceof HTMLScriptElement) {
    setTimeout(async () => {
      if (await reloadIfOutdated('module', codeTries > 2)) return
      const code = document.createElement('script')
      code.type = 'module'
      code.crossOrigin = ''
      code.src = target.src
      target.replaceWith(code)
    }, Math.min(1000 * 2 ** codeTries++, 30_000))
  } else if (target instanceof HTMLImageElement) {
    const tried = tries.get(target) ?? 0
    tries.set(target, tried + 1)
    // Naming the same file again makes the browser fetch it again.
    if (tried < 5) setTimeout(() => { if (target.isConnected) target.src = target.getAttribute('src')! }, 1000 * 2 ** tried)
  }
}, { capture: true })

// A connection can go silent, as when a phone changes towers, and browsers only
// notice when something new is asked of it. Without this small question the code
// could stay on its way for good.
const asking = setInterval(() => {
  if (document.getElementById('first-styles')) fetch(location.href, { method: 'HEAD', cache: 'no-store' }).catch(() => {})
  else clearInterval(asking)
}, 5000)

// Someone who turned motion off on an earlier visit sees none while waiting.
try {
  if (localStorage.getItem('ublda-motion-paused') === 'true') document.documentElement.dataset.still = ''
} catch { /* Browser storage is off. */ }
