import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shader } from '../src/features/equator/cardGradient.ts'

test('a new version of the gradient still takes our two changes', () => {
  assert.match(shader, /uniform mediump vec3 u_calm;\nvoid main/)
  assert.match(shader, /float t = \.1 \* firstFrameOffset \+/)
  assert.match(shader, /shape \*= smoothstep\(u_calm\.x/)
})
