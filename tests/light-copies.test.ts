import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { LIGHT } from '../src/features/equator/lighter.ts'
import { paceOf } from '../src/lib/network.ts'

const film = 'public/film'
/** Every picture that a drawing visitors see can ask for. */
const read = [
  ...globSync(`${film}/court/*.avif`),
  ...globSync(`${film}/sky-*.avif`),
  ...globSync(`${film}/garden-{shell,tall}-*.avif`),
  ...globSync(`${film}/end/{city,room,ledge}-*.avif`),
  ...['lamps', 'lamps-portrait', 'sky', 'sky-portrait', 'mask'].map((it) => `${film}/ross-join-${it}.avif`),
  `${film}/people.avif`,
  `${film}/tables.avif`,
]
/** The width in an AVIF file. */
const wide = (path: string) => {
  const file = readFileSync(path)
  return file.readUInt32BE(file.indexOf('ispe') + 8)
}
const copyOf = (path: string) => path.replace(film, `${film}/light`)

test('every picture of the live drawings has a light copy, also for browsers without AVIF', () => {
  assert.ok(read.length > 130, `only ${read.length} pictures`)
  for (const path of read)
    for (const copy of [copyOf(path), copyOf(path).replace('.avif', '.webp')])
      assert.ok(existsSync(copy), `${copy} is missing. Run scripts/images/light.py.`)
  const spare = globSync(`${film}/light/**/*.*`).filter((it) => !existsSync(it.replace('/light', '').replace('.webp', '.avif')))
  assert.deepEqual(spare, [])
})

test('light copies have as many dots as the code expects and weigh less', () => {
  const share = (path: string) => {
    const kind = path.includes('/court/') ? 'court' : path.includes('/end/') ? 'end' : path.includes('/garden') ? 'garden' : path.includes('ross-join') ? 'join' : undefined
    // The way in keeps more, and clouds have a size of their own.
    return kind && !path.includes('-way-') && !path.includes('dark') ? LIGHT[kind][/-(portrait|upright)/.test(path) ? 'upright' : 'wide'] : undefined
  }
  for (const path of read) {
    const left = share(path)
    if (left) assert.ok(Math.abs(wide(copyOf(path)) / wide(path) - left) < 0.01, `${path} has ${wide(copyOf(path)) / wide(path)} of its width`)
    assert.ok(statSync(copyOf(path)).size <= statSync(path).size, `the copy of ${path} is no lighter`)
  }
})

test('the pace of a line counts the time it was busy, once', () => {
  const file = (startTime: number, responseEnd: number, transferSize: number) => ({ startTime, requestStart: startTime, responseEnd, transferSize })
  // Two files at the same time, then a pause, then a third: 200 ms for 125,000 bytes.
  assert.equal(paceOf([file(0, 100, 50_000), file(20, 100, 50_000), file(900, 1000, 25_000)]), 5000)
  // What was on the device already says nothing.
  assert.equal(paceOf([file(0, 1, 0), file(0, 100, 20_000)]), undefined)
  assert.equal(paceOf([]), undefined)
})
