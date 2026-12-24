import assert from 'node:assert/strict'
import test from 'node:test'
import { isSlow, PACES, paceFor } from '../src/features/equator/photoPace.ts'

test('the build follows how the visitor arrives', () => {
  const first = { returning: false, slow: false }
  assert.equal(paceFor({ speed: 0.3, ...first }), 'full')
  assert.equal(paceFor({ speed: 1.4, ...first }), 'short')
  assert.equal(paceFor({ speed: 4, ...first }), 'short')
  assert.equal(paceFor({ speed: 0.3, returning: true, slow: false }), 'short')
  assert.equal(paceFor({ speed: 0.3, returning: false, slow: true }), 'short')
})

test('no build is snappy or slow', () => {
  for (const { move, spread } of Object.values(PACES)) {
    assert.ok(move >= 1200)
    assert.ok(move + spread <= 3000)
  }
})

test('only devices and connections that say so count as slow', () => {
  assert.equal(isSlow({}), false)
  assert.equal(isSlow({ deviceMemory: 2 }), true)
  assert.equal(isSlow({ connection: { effectiveType: '3g' } }), true)
  assert.equal(isSlow({ connection: { saveData: true, effectiveType: '4g' } }), true)
  assert.equal(isSlow({ deviceMemory: 8, hardwareConcurrency: 8, connection: { effectiveType: '4g' } }), false)
})
