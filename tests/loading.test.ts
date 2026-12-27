import assert from 'node:assert/strict'
import test from 'node:test'
import { reloadIfOutdated } from '../src/lib/outdated.ts'

type Site = { visit?: string; open?: number; answers: Record<string, number | 'lost'> }

/** Runs it on a page with a main file and one more, and says whether it reloaded. */
async function reloads({ visit = 'navigate', open = 5_000, answers }: Site, error: string, stuck?: boolean) {
  let reloaded = false
  const files = [{ src: '/main.js' }, { href: '/page.js' }]
  const stand = {
    performance: { now: () => open, getEntriesByType: () => [{ type: visit }] },
    document: { querySelector: () => files[0], querySelectorAll: () => files },
    location: { reload: () => { reloaded = true } },
    fetch: async (file: string) => {
      const status = answers[file]
      if (status === 'lost') throw new TypeError('Failed to fetch')
      return { status, ok: status === 200 }
    },
  }
  const before = Object.keys(stand).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const)
  for (const [key, value] of Object.entries(stand)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  try {
    assert.equal(await reloadIfOutdated(error, stuck), reloaded)
    return reloaded
  } finally {
    for (const [key, was] of before) {
      if (was) Object.defineProperty(globalThis, key, was)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
}

const safari = 'TypeError: Importing a module script failed.'
const fine = { '/main.js': 200, '/page.js': 200 }

test('a page whose code an update replaced is loaded again', async () => {
  assert.equal(await reloads({ answers: { ...fine, '/main.js': 404 } }, safari), true)
})

test('a file that dropped once is asked for again before the page is given up', async () => {
  assert.equal(await reloads({ answers: fine }, safari), false)
  assert.equal(await reloads({ answers: fine }, safari, true), true)
})

test('nobody loses the page they are reading while the files cannot be had', async () => {
  assert.equal(await reloads({ answers: { ...fine, '/main.js': 'lost' } }, safari, true), false)
  assert.equal(await reloads({ answers: { ...fine, '/page.js': 'lost' } }, safari, true), false)
  assert.equal(await reloads({ answers: { ...fine, '/page.js': 503 } }, safari, true), false)
})

test('a page never reloads over and over', async () => {
  assert.equal(await reloads({ visit: 'reload', answers: fine }, safari, true), false)
  assert.equal(await reloads({ visit: 'reload', open: 61_000, answers: fine }, safari, true), true)
  assert.equal(await reloads({ answers: fine }, 'TypeError: x is not a function', true), false)
})
