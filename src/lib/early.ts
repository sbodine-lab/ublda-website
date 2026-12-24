// Written into the top of every page by scripts/prepare-github-pages.mjs, for the
// moment before the site's code arrives.
import { reloadIfOutdated } from './outdated'

// Keeps the last button someone pressed, so the press isn't lost. takeOver.ts
// acts on it. Sending a form always waits.
addEventListener('click', ({ target }) => {
  const button = (target as Element).closest?.('button')
  if (button) window.tapped = button.type === 'submit' ? undefined : button
}, { capture: true })

// Marks the lists someone opens or closes, for takeOver.ts too.
addEventListener('toggle', ({ target }) => {
  if (target instanceof HTMLDetailsElement) target.dataset.turned = ''
}, { capture: true })

// The site's code itself didn't arrive, because an update replaced it or the
// connection dropped. Asks again until the site answers.
const again = async () => {
  if (!(await reloadIfOutdated('module'))) setTimeout(again, 10_000)
}
addEventListener('error', ({ target }) => {
  if (target instanceof HTMLScriptElement) void again()
}, { capture: true })

// Someone who turned motion off on an earlier visit sees none while waiting.
try {
  if (localStorage.getItem('ublda-motion-paused') === 'true') document.documentElement.dataset.still = ''
} catch { /* Browser storage is off. */ }
