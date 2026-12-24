import assert from 'node:assert/strict'
import test from 'node:test'
import { pacer } from '../src/pages/consulting/webgl.ts'

/** Frames until the drawing is asked to shrink, or Infinity within ten seconds' worth. */
const framesUntilSmaller = (floor: number, rest: number, drawn: number) => {
  const pace = pacer(floor)
  for (let i = 0; i < 60; i++) pace.rest(rest)
  for (let i = 1; i < 600; i++) if (pace.behind(drawn)) return i
  return Infinity
}

test('shrinks the drawing when it falls behind the screen', () => {
  assert.ok(framesUntilSmaller(11.6, 16.7, 33) < 20)
  assert.ok(framesUntilSmaller(26, 16.7, 33) < 20)
})

test('leaves it alone when a phone saves power at 30 frames a second', () => {
  assert.equal(framesUntilSmaller(26, 33.3, 33.3), Infinity)
  assert.equal(framesUntilSmaller(11.6, 33.3, 33.3), Infinity)
})

test('does not learn its pace from the frame after a slow one', () => {
  const pace = pacer(11.6)
  for (let i = 0; i < 100; i++) {
    pace.behind(16)
    pace.rest(44)
    pace.rest(16)
  }
  let late = false
  for (let i = 0; i < 20; i++) late ||= pace.behind(33)
  assert.ok(late)
})
