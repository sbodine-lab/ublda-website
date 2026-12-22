import assert from 'node:assert/strict'
import test from 'node:test'
import { recaps } from '../src/features/equator/recaps.ts'

const parts = Object.values(recaps).flatMap((r) => r.parts)

test('every recap part has words and a description of its model', () => {
  assert.equal(Object.keys(recaps).length, 3)
  for (const p of parts) {
    assert.ok(p.title && p.stop && p.when && p.line, p.key)
    assert.match(p.picture, /\.$/, p.key)
    assert.ok(p.line.split(/\s+/).length <= 32, `${p.key} is too long to read at a glance`)
  }
  assert.equal(new Set(parts.map((p) => p.key)).size, parts.length)
})

test('recap copy follows the house rules', () => {
  const copy = JSON.stringify(recaps)
  assert.doesNotMatch(copy, /—/)
  assert.doesNotMatch(copy, /\w+, [\w’ ]+, (and|or) \w+[.,]/)
  // Nobody recorded the talks, and contact details stay private.
  assert.doesNotMatch(copy, /[“”@]|\$\d/)
})
