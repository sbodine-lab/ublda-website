import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { events } from '../src/lib/events.ts'
import { PAGE_TITLES, titleFor } from '../src/lib/pageTitles.ts'
import { ROUTE_META } from '../src/lib/routeMeta.ts'
import { EVENT_PAGES, structuredData } from '../src/lib/structuredData.ts'

test('every page has its own title and description that search results show whole', () => {
  assert.deepEqual(Object.keys(ROUTE_META).sort(), Object.keys(PAGE_TITLES).sort())
  for (const key of ['title', 'description'] as const) {
    const all = Object.values(ROUTE_META).map((meta) => meta[key])
    assert.equal(new Set(all).size, all.length)
  }
  for (const [route, meta] of Object.entries(ROUTE_META)) {
    assert.ok(meta.title.length <= 60, `${route} title is ${meta.title.length}`)
    assert.ok(meta.description.length >= 70 && meta.description.length <= 160, `${route} description is ${meta.description.length}`)
    assert.ok(existsSync(`public${meta.image}`), meta.image)
  }
})

test('tabs use the same titles', () => {
  assert.equal(titleFor('/'), PAGE_TITLES[''])
  assert.equal(titleFor('/events/nestidd'), PAGE_TITLES['events/nestidd'])
  assert.equal(titleFor('/nowhere'), 'Page not found | UBLDA')
  assert.equal(titleFor('/constructor'), 'Page not found | UBLDA')
})

test('facts for search engines match the site', () => {
  for (const event of Object.values(EVENT_PAGES)) assert.ok(event.startsAt && event.endsAt, event.id)
  for (const { startsAt, endsAt, isoDate, time } of events) {
    if (!startsAt || !endsAt) continue
    const clock = (at: string) => new Date(at).toLocaleTimeString('en-US', { timeZone: 'America/Detroit', hour: 'numeric', minute: '2-digit' }).replace('\u202f', ' ')
    assert.equal(startsAt.slice(0, 10), isoDate)
    assert.equal(`${clock(startsAt)} - ${clock(endsAt)}`, time)
  }
  for (const route of Object.keys(ROUTE_META)) {
    const text = JSON.stringify(structuredData(route))
    assert.ok(!/undefined|\u2060/.test(text), route)
    for (const [, file] of text.matchAll(/ublda\.org(\/guests\/[^"]+)/g)) assert.ok(existsSync(`public${file}`), file)
  }
  assert.equal(structuredData('table'), null)
})

test('public pages have text alternatives for both link preview formats', () => {
  for (const [route, meta] of Object.entries(ROUTE_META)) {
    assert.ok(meta.imageAlt.trim(), route || 'home')
    if (meta.image === '/og/consulting.jpg') assert.match(meta.imageAlt, /UBLDA Consulting/)
  }
})
