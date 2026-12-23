import assert from 'node:assert/strict'
import test from 'node:test'
import { known, thisWeeksPicks } from '../src/features/equator/didYouKnow.ts'

/** Noon in Ann Arbor, some days after Monday, December 21, 2026. */
const at = (days: number) => new Date(Date.parse('2026-12-21T17:00:00Z') + days * 86_400_000)
const ids = (d: Date) => thisWeeksPicks(d).picks.map(k => k.id)

test('four new picks every Monday, with everything shown once before repeats', () => {
  assert.deepEqual(ids(at(1)), ids(at(6)))
  const seen = [0, 1, 2, 3, 4].flatMap(w => ids(at(w * 7)))
  assert.equal(new Set(seen).size, known.length)
  assert.ok(ids(at(1)).includes('pass'))
})

test('a listing leaves after its last day and a week never repeats one', () => {
  for (let w = 0; w < 60; w++) {
    const now = at(w * 7)
    const { picks, rest } = thisWeeksPicks(now)
    assert.equal(new Set(picks).size, 4)
    if (now > new Date('2027-02-27T12:00:00Z')) assert.ok(![...picks, ...rest].some(k => k.id === 'neilsen'))
  }
  assert.equal(new Set(known.map(k => k.link)).size, known.length)
})
