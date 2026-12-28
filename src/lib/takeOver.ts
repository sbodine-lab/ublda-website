import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { ReactNode } from 'react'
import { loadPage } from './clubSite'
import { firstLook, noteRows } from './firstLook'
import { reloadIfOutdated } from './outdated'

/* Each page's file already holds its words and pictures (src/prerender.tsx), so
   people can read before any code arrives. Once it has, React draws the same page
   in its place in one step, and whatever someone had started carries over. */

/** A stylesheet that failed still has a sheet, but its rules can't be read. */
function arrived(link: HTMLLinkElement) {
  try {
    return link.sheet!.cssRules.length > 0
  } catch {
    return false
  }
}

/** The site's full styles. The file itself only carries the ones its page needs.
    They load without applying yet, so the page isn't styled and laid out again
    just before it is replaced. One that failed is asked for again. */
function fullStyles() {
  const missing = [...document.querySelectorAll<HTMLLinkElement>('link[data-late], link[rel="stylesheet"]')].filter((link) => !arrived(link))
  return Promise.all(missing.map((link) => new Promise<void>((done, fail) => {
    const styles = link.cloneNode() as HTMLLinkElement
    if ('late' in styles.dataset) styles.media = LATER
    delete styles.dataset.late
    styles.rel = 'stylesheet'
    styles.onload = () => done()
    styles.onerror = () => fail(new Error('Unable to load module styles'))
    // They stand after the words. In the head they keep their order, before any
    // that a page brings later.
    if (link.parentElement === document.head) link.replaceWith(styles)
    else {
      document.head.append(styles)
      link.remove()
    }
  })))
}
const LATER = 'not all'

/** Reload, Back and links to a part of the page go to a place that is only right
    once the page has its full height (useArrive.ts). */
const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
const straight = !location.hash && (!visit || visit.type === 'navigate')

/** Puts the full styles in the place of the page's first ones. */
function applyStyles() {
  for (const { media } of [...document.styleSheets]) if (media.mediaText === LATER) media.mediaText = 'all'
  document.getElementById('first-styles')?.remove()
  // Otherwise motion.ts does this, once the page's scenes are here.
  if (!straight) delete document.documentElement.dataset.first
}

/** Brings the code and the styles. On a connection that drops it keeps trying,
    and the words stay up for reading meanwhile. */
async function ready() {
  for (let tries = 1, wait = 1000; ; tries++, wait *= 2) {
    try {
      await Promise.all([fullStyles(), loadPage(location.pathname, !straight)])
      await fullStyles()
      return
    } catch (error) {
      if (await reloadIfOutdated(error, tries > 2)) return new Promise<void>(() => {})
      await new Promise((done) => setTimeout(done, Math.min(wait, 30_000)))
    }
  }
}

/** Sets a field the way typing does, so the form hears about it. */
function type(field: Field, value: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value)
  field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isTick = (field: Field) => field.type === 'radio' || field.type === 'checkbox'
const touched = (field: Field) => {
  if (field instanceof HTMLSelectElement) return field.selectedIndex > 0
  return isTick(field) ? (field as HTMLInputElement).checked !== (field as HTMLInputElement).defaultChecked : field.value !== field.defaultValue
}

/** Rows in a new order every visit and pictures that stay put beside a story.
    They don't say how far down the page someone is. */
const UNFIXED = '.club-deck, .board-shots, .year-media, .story-stage'

/** Remembers what the reader was doing. The address can ask for a different
    form or list than the one in the file, so each part is found again by what it
    says, not by its place. */
function remember(root: HTMLElement) {
  const all = <T extends Element>(what: string) => [...root.querySelectorAll<T>(what)]
  const says = (it: Element) => {
    const { type, labels, value } = it as HTMLInputElement
    return [type, labels?.[0]?.textContent ?? it.getAttribute('aria-label') ?? it.getAttribute('src') ?? it.textContent, type === 'radio' && value].join()
  }
  const mark = <T extends Element>(it: T) => {
    const words = says(it)
    const alike = () => all<T>(it.localName).filter((other) => says(other) === words)
    const at = alike().indexOf(it)
    return () => alike()[at] as T | undefined
  }

  const active = document.activeElement
  const focused = active && active !== document.body && root.contains(active) ? mark(active as HTMLElement) : undefined
  const tapped = window.tapped && root.contains(window.tapped) ? mark(window.tapped) : undefined
  const folds = all<HTMLDetailsElement>('details[data-turned]').map((it) => ({ find: mark(it), open: it.open }))
  const fields = all<Field>('input, textarea, select').filter(touched).map((it) => ({ find: mark(it), value: it.value }))
  const place = scrollY > 0 ? all(':is(main, footer) :is(h1, h2, h3, p:not(.sr-only), img, a[href])').find((it) => {
    const { top } = it.getBoundingClientRect()
    return top > 0 && top < innerHeight && !it.closest(UNFIXED) && it.checkVisibility?.() !== false
  }) : undefined
  const placed = place && { find: mark(place), top: place.getBoundingClientRect().top }
  const shown = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now()

  return () => {
    for (const { find, open } of folds) {
      const fold = find()
      if (fold) fold.open = open
    }
    for (const { find, value } of fields) {
      const field = find()
      if (!field) continue
      if (!isTick(field)) type(field, value)
      else if (!touched(field)) field.click()
    }
    focused?.()?.focus({ preventScroll: true })
    // An arrival that has already played doesn't play again.
    for (const animation of document.getAnimations?.() ?? []) {
      const time = animation.effect?.getComputedTiming()
      if (animation.timeline !== document.timeline || !time || time.iterations === Infinity) continue
      animation.currentTime = Math.min(performance.now() - shown, Number(time.endTime))
    }
    // Back, Reload and links to a part of the page are put right by useArrive.
    const part = placed && straight ? placed.find() : undefined
    const off = part ? part.getBoundingClientRect().top - placed!.top : 0
    if (part && off) {
      const before = scrollY
      scrollBy({ top: off, behavior: 'instant' })
      // Inside a scene that moves with the scroll it can't be put back this way.
      if (Math.abs(part.getBoundingClientRect().top - placed!.top) > 4) scrollTo({ top: before, behavior: 'instant' })
    }
    tapped?.()?.click()
  }
}

export async function takeOver(root: HTMLElement, app: ReactNode) {
  await ready()
  const carryOn = remember(root)
  noteRows(root)
  firstLook.seen = true
  applyStyles() // First, so the page measures itself once and in its own styles.
  flushSync(() => createRoot(root).render(app))
  delete document.documentElement.dataset.still
  carryOn()
  firstLook.seen = false
  firstLook.rows = []
}
