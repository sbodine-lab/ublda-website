import assert from 'node:assert/strict'
import test from 'node:test'
import { PACES, paceFor } from '../src/features/equator/photoPace.ts'

test('the build follows how the visitor arrives', () => {
  const first = { returning: false }
  assert.equal(paceFor({ speed: 0.3, ...first }), 'full')
  assert.equal(paceFor({ speed: 1.4, ...first }), 'short')
  assert.equal(paceFor({ speed: 4, ...first }), 'short')
  assert.equal(paceFor({ speed: 0.3, returning: true }), 'short')
})

test('no build is snappy or slow', () => {
  for (const { move, spread } of Object.values(PACES)) {
    assert.ok(move >= 1200)
    assert.ok(move + spread <= 3000)
  }
})
