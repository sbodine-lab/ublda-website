/** Adds to the site's daily visitor totals. No cookies, no storage and nothing
    that identifies a visitor. What is counted and why: docs/visitor-counts.md.
    The privacy policy describes this, so change them together. */

import { isClubPath } from './publicRoutes.ts'

export const COUNT_ENDPOINT = 'https://script.google.com/macros/s/AKfycbznJR3q1Zwk4VGDi8iKd29AuTkESnXiivM8SVyKqhYgE2clCyuHVV1zv6GgtcRogOw/exec'
/** Opens only for people who sign in with a U-M account and have access. */
export const VISITORS_URL = 'https://script.google.com/a/macros/umich.edu/s/AKfycbwNmMLw58DAq0XjOQ8b5kGQXnjxEhbOH3EClesu833MuBj8mhaTWNu03RN0uxfVGoT3/exec'

export type Count = { page: string; source?: string; device?: string } | { form: string }

/** The page name to count, or null for pages that are left out. */
export function countedPage(pathname: string): string | null {
  // Which disability resources get read can be sensitive, so they are one total.
  if (pathname === '/resources' || pathname.startsWith('/resources/')) return '/resources'
  return isClubPath(pathname) || /^\/consulting(\/[a-z0-9-]+)*$/.test(pathname) ? pathname : null
}

const SOURCES: [string, RegExp][] = [
  ['Email', /^(mail\.google\.com|outlook\.(live|office|office365|cloud)\..+|mail\.yahoo\.com|com\.google\.android\.gm)$/],
  ['AI assistant', /(^|\.)(chatgpt\.com|chat\.openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/],
  ['Google', /(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/],
  ['Other search', /(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|search\.brave\.com)$/],
  ['Instagram', /(^|\.)instagram\.com$|^com\.instagram\.android$/],
  ['LinkedIn', /(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin\.android$/],
  ['Other social', /(^|\.)(facebook\.com|x\.com|t\.co|twitter\.com|reddit\.com|tiktok\.com|youtube\.com|threads\.net|threads\.com)$/],
  ['University of Michigan', /(^|\.)umich\.edu$/],
]

/** Only this label is sent, never the address the visitor came from. */
export function sourceOf(referrer: string): string {
  let host = ''
  try { host = new URL(referrer).hostname.toLowerCase() } catch { return 'Direct or unknown' }
  return SOURCES.find(([, pattern]) => pattern.test(host))?.[0] ?? 'Another website'
}

export const deviceOf = (width: number, touch: boolean) => !touch ? 'Computer' : width < 600 ? 'Phone' : 'Tablet'

/** A visit starts when someone arrives from outside the site. */
export function startsVisit(referrer: string, host: string, navigation: string): boolean {
  if (navigation === 'reload' || navigation === 'back_forward') return false
  try { return new URL(referrer).host !== host } catch { return true }
}

function allowed(): boolean {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean }
  return Boolean(COUNT_ENDPOINT) && location.hostname === 'ublda.org' && !browser.webdriver
    && browser.doNotTrack !== '1' && !browser.globalPrivacyControl
}

function send(count: Count) {
  if (!allowed()) return
  // text/plain and no-cors keep this one simple request with no cookies.
  void fetch(COUNT_ENDPOINT, {
    method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(count),
  }).catch(() => {})
}

let arrived = false

export function countPage(pathname: string) {
  const page = countedPage(pathname)
  if (!page) return
  if (arrived) return send({ page })
  arrived = true
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (!startsVisit(document.referrer, location.host, entry?.type ?? 'navigate')) return send({ page })
  send({ page, source: sourceOf(document.referrer), device: deviceOf(Math.min(screen.width, screen.height), matchMedia('(pointer: coarse)').matches) })
}

/** Counts that a form was sent, never what it said. */
export const countForm = (form: string) => send({ form })
