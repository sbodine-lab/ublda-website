import assert from 'node:assert/strict'
import test from 'node:test'
import { known, thisWeeksPicks } from '../src/features/equator/didYouKnow.ts'

/** Noon in Ann Arbor, some days after Monday, December 21, 2026. */
const at = (days: number) => new Date(Date.parse('2026-12-21T17:00:00Z') + days * 86_400_000)
const ids = (d: Date) => thisWeeksPicks(d).picks.map(k => k.id)

test('four new picks every Monday, with everything shown once before repeats', () => {
  assert.deepEqual(ids(at(1)), ids(at(6)))
  assert.equal(known.length % 4, 0, 'keep whole weeks')
  const weeks = known.length / 4
  const early = new Date('2026-12-22T17:00:00Z')
  assert.equal(new Set(known.map(k => k.id)).size, known.length)
  const seen = Array.from({ length: weeks }, (_, w) => ids(at(w * 7))).flat()
  assert.ok(new Set(seen).size >= known.length - 1)
  assert.ok(ids(early).includes('pass'))
})

test('a listing leaves after its last day and a week never repeats one', () => {
  for (let w = 0; w < 120; w++) {
    const now = at(w * 7)
    const { picks, earlier } = thisWeeksPicks(now)
    assert.equal(new Set(picks).size, 4)
    assert.equal(earlier.length, Math.min(w, 4))
    for (const k of [picks, ...earlier.map(e => e.picks)].flat())
      assert.ok(!k.until || Date.parse(k.until) >= Date.parse(now.toISOString().slice(0, 10)), k.id)
    if (w) assert.ok(!earlier[0].picks.some(k => picks.includes(k)))
  }
})

test('each week is named by its Monday', () => {
  assert.equal(thisWeeksPicks(at(0)).since, 'December 21')
  assert.equal(thisWeeksPicks(at(8)).since, 'December 28')
  assert.equal(thisWeeksPicks(at(8)).earlier[0].since, 'December 21')
})
