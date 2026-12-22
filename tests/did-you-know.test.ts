import assert from 'node:assert/strict'
import test from 'node:test'
import { known, thisWeeksPicks } from '../src/features/equator/didYouKnow.ts'

const ids = (d: Date) => thisWeeksPicks(d).picks.map(k => k.id)

test('four new picks every Monday, with everything shown once before repeats', () => {
  assert.deepEqual(ids(new Date(2026, 11, 22)), ids(new Date(2026, 11, 27)))
  const seen = [0, 1, 2, 3, 4].flatMap(w => ids(new Date(2026, 11, 21 + w * 7)))
  assert.equal(new Set(seen).size, known.length)
  assert.ok(ids(new Date(2026, 11, 22)).includes('pass'))
})

test('a listing leaves after its last day and a week never repeats one', () => {
  for (let w = 0; w < 60; w++) {
    const now = new Date(2026, 11, 21 + w * 7)
    const { picks, rest } = thisWeeksPicks(now)
    assert.equal(new Set(picks).size, 4)
    if (now > new Date(2027, 1, 27)) assert.ok(![...picks, ...rest].some(k => k.id === 'neilsen'))
  }
  assert.equal(new Set(known.map(k => k.link)).size, known.length)
})
