import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { menuPages } from '../src/features/equator/menuPages.ts'
import { recaps } from '../src/features/equator/recaps.ts'
import { speakers } from '../src/features/equator/speakerProfiles.ts'
import { isClubPath, MOVED } from '../src/lib/publicRoutes.ts'
import { PUBLISHED_ROUTES } from '../src/lib/publishedRoutes.ts'
import { ROUTE_META } from '../src/lib/routeMeta.ts'

// A page is listed in several files (see "Add a page" in README.md). One that is
// missing from a list still opens from the menu but answers 404 to a shared link,
// or opens empty. These tests catch that before it is published.

const read = (file: string) => readFileSync(path.join(import.meta.dirname, '..', file), 'utf8')
const paths = Object.keys(ROUTE_META).map((route) => `/${route}`)
const club = paths.filter((it) => !it.startsWith('/consulting'))

const between = (text: string, from: string, to: string) => {
  const start = text.indexOf(from)
  assert.ok(start >= 0, `"${from}" is not in the file any more. Update this test.`)
  return text.slice(start, text.indexOf(to, start))
}

test('every page with a title and link preview can be opened', () => {
  for (const it of club) assert.ok(isClubPath(it), `${it} is not in src/lib/publicRoutes.ts`)
})

test('every page that can be opened has a title and link preview', () => {
  const listed = [...between(read('src/lib/publicRoutes.ts'), 'clubPaths = new Set([', '])').matchAll(/'(\/[^']*)'/g)].map((m) => m[1])
  assert.ok(listed.length > 20)
  for (const it of listed) assert.ok(ROUTE_META[it.slice(1)], `${it} is not in src/lib/routeMeta.ts`)
})

test('every page and every old address gets a file of its own, so a shared link does not answer 404', () => {
  assert.equal(new Set(PUBLISHED_ROUTES).size, PUBLISHED_ROUTES.length)
  const files = new Set(PUBLISHED_ROUTES.map((route) => `/${route}`))
  for (const it of paths.filter((p) => p !== '/')) assert.ok(files.has(it), it)
  for (const it of Object.keys(MOVED)) assert.ok(files.has(it.replace(/\.html$/, '')), it)
})

test('the code of every page is preloaded from its file', () => {
  const list = between(read('scripts/prepare-github-pages.mjs'), 'const PAGE_FILES = {', '\n}')
  for (const it of club) {
    if (it === '/' || recaps[it] || it.startsWith('/speakers/')) continue
    assert.match(list, new RegExp(`['\\s]${it.slice(1)}'?: `), `${it} is not in PAGE_FILES in scripts/prepare-github-pages.mjs`)
  }
})

test('the frame around the pages draws each one', () => {
  const site = read('src/features/equator/pages.ts')
  for (const it of club) {
    if (it === '/' || recaps[it] || speakers.some((s) => it === `/speakers/${s.id}`)) continue
    assert.ok(site.includes(`"${it}": at(`), `${it} is not in PAGES in src/features/equator/pages.ts`)
  }
})

test('every recap, speaker and menu link goes to a page', () => {
  for (const it of Object.keys(recaps)) assert.ok(isClubPath(it), it)
  for (const { id } of speakers) assert.ok(isClubPath(`/speakers/${id}`), id)
  for (const [, to] of menuPages) assert.ok(isClubPath(to) || paths.includes(to), to)
})
