// Written into the top of every page by scripts/prepare-github-pages.mjs, for the
// moment before the site's code arrives.

// Keeps the last button someone pressed, so the press isn't lost. takeOver.ts
// acts on it. Sending a form always waits.
addEventListener('click', ({ target }) => {
  const button = (target as Element).closest?.('button')
  if (button) window.tapped = button.type === 'submit' ? undefined : button
}, { capture: true })

// Someone who turned motion off on an earlier visit sees none while waiting.
try {
  if (localStorage.getItem('ublda-motion-paused') === 'true') document.documentElement.dataset.still = ''
} catch { /* Browser storage is off. */ }
