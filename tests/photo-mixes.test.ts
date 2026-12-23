import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { nextMix } from '../src/features/equator/photoMixes.ts'

const { pieces, photos, mixes } = JSON.parse(readFileSync('src/features/equator/photoLogo.json', 'utf8')) as {
  pieces: unknown[]
  photos: { id: string; alt: string }[]
  mixes: number[][][]
}
const ids = mixes.map((mix) => mix.map(([photo]) => photo))

test('every mix fills the logo without showing a photo twice', () => {
  for (const mix of ids) {
    assert.equal(mix.length, pieces.length)
    assert.equal(new Set(mix).size, pieces.length)
  }
})

test('no piece shows the same photo in two mixes', () => {
  pieces.forEach((_, piece) => assert.equal(new Set(ids.map((mix) => mix[piece])).size, mixes.length))
})

test('every photo is on the site, described and used', () => {
  for (const [at, { id, alt }] of photos.entries()) {
    assert.ok(alt.length > 10, id)
    assert.ok(existsSync(`public/team/logo/mix/${id}.webp`), id)
    assert.ok(ids.some((mix) => mix.includes(at)), id)
  }
  ids.forEach((mix) => mix.forEach((photo, piece) => assert.ok(existsSync(`public/team/logo/mix/${photos[photo].id}-${piece}.webp`))))
})

test('a visitor gets a mix they have not seen lately, and all of them in time', () => {
  const seen: number[] = []
  for (let visit = 0; visit < 600; visit++) {
    const mix = nextMix(ids, seen)
    assert.ok(mix >= 0 && mix < mixes.length)
    assert.ok(!seen.slice(-(mixes.length - 4)).includes(mix))
    seen.push(mix)
  }
  assert.equal(new Set(seen).size, mixes.length)
})
