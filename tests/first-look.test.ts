import assert from 'node:assert/strict'
import test from 'node:test'
import { standAlone } from '../scripts/page-html.mjs'
import { firstLook, noteRows, orderSeen } from '../src/lib/firstLook.ts'

test('a page shows what waits for its turn before the code arrives', () => {
  const html = standAlone('<main><p data-here="false">Words</p><ul data-seen="false"></ul></main>')
  assert.ok(!html.includes('="false"'), html)
})

test('a shuffled row keeps its order while someone is looking at it', () => {
  const row = (top: number) => ({
    matches: (what: string) => what === '.row',
    getBoundingClientRect: () => ({ top, bottom: top + 300 }),
    children: ['b', 'c', 'a'].map((name) => ({ innerHTML: `<img src="/${name}.webp">` })),
  })
  const page = globalThis as unknown as Record<string, unknown>
  const order = (top: number) => {
    page.innerHeight = 800
    noteRows({ querySelectorAll: () => [row(top)] } as unknown as HTMLElement)
    return orderSeen(['a', 'b', 'c'], '.row', (name) => `/${name}.webp`).join('')
  }
  try {
    firstLook.seen = true
    assert.equal(order(200), 'bca')
    assert.equal(order(900), 'abc')
    firstLook.seen = false
    assert.equal(order(200), 'abc')
  } finally {
    firstLook.seen = false
    firstLook.rows = []
    delete page.innerHeight
  }
})
