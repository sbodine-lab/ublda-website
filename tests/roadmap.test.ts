import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { reach, roadmap } from '../src/features/equator/roadmapGoals.ts'

test('every goal is short and has a picture, with its description', () => {
  for (const beat of roadmap) {
    assert.ok(beat.line.split(' ').length <= 30, beat.key)
    assert.match(beat.picture, /\.$/, beat.key)
    const names = beat.choices ? beat.choices.options.map((_, i) => `${beat.key}-${i}`) : [beat.key]
    for (const name of names) assert.ok(existsSync(`public/stories/roadmap/${name}.webp`), name)
  }
  for (let i = 0; i < 4; i++) assert.ok(existsSync(`public/stories/roadmap/poster-${i}.webp`), `poster-${i}`)
})

test('the shared model can tell three options to a question', () => {
  for (const { choices } of roadmap) assert.ok(!choices || choices.options.length <= 3)
})

test('every figure links to its source', () => {
  const figures = [...reach, ...roadmap.flatMap((b) => b.choices?.options ?? [])].filter((o) => o.figure)
  assert.equal(figures.length, 5)
  for (const { figure, source } of figures) assert.match(source?.url ?? '', /^https:/, figure)
})

test('what does not exist yet is worded as a goal', () => {
  for (const { key, line } of roadmap.slice(1)) assert.match(line, /\bWe want\b|\bwe want\b/, key)
})

test('roadmap copy follows the punctuation rules', () => {
  assert.doesNotMatch(JSON.stringify([roadmap, reach]), /—/)
})
