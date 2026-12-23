import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { reach, roadmap } from '../src/features/equator/roadmapGoals.ts'
import { PICKS, packPicks } from '../src/features/equator/stories/picks.ts'

test('every goal is short and has a picture, with its description', () => {
  for (const beat of roadmap) {
    assert.ok(beat.line.split(' ').length <= 30, beat.key)
    assert.match(beat.picture, /\.$/, beat.key)
    const names = beat.choices ? beat.choices.options.map((_, i) => `${beat.key}-${i}`) : [beat.key]
    for (const name of names) assert.ok(existsSync(`public/stories/roadmap/${name}.webp`), name)
  }
  assert.ok(existsSync('public/stories/roadmap/home.webp'))
})

test('the shared model can tell every option apart', () => {
  for (const { choices } of roadmap) assert.ok(!choices || choices.options.length <= PICKS)
  const packed = packPicks([8, 2])
  assert.deepEqual([packed % PICKS, Math.floor(packed / PICKS)], [8, 2])
})

test('careers stay open to any field', () => {
  const { line, choices } = roadmap.find((b) => b.key === 'careers')!
  const options = choices!.options
  assert.match(line, /any field/)
  assert.deepEqual(options.map((o) => !!o.open), options.map((_, i) => i === options.length - 1))
  // Every field has its own place on the third floor.
  const model = readFileSync('src/features/equator/stories/models/roadmap.ts', 'utf8')
  assert.equal(JSON.parse(model.match(/const STANDS = (.+);/)![1]).length, options.length)
})

test('every figure links to its source', () => {
  const figures = [...reach, ...roadmap.flatMap((b) => b.choices?.options ?? [])].filter((o) => o.figure)
  assert.equal(figures.length, 4)
  for (const { figure, source } of figures) assert.match(source?.url ?? '', /^https:/, figure)
})

test('what does not exist yet is worded as a goal', () => {
  for (const { key, line } of roadmap.slice(1)) assert.match(line, /\bWe want\b|\bwe want\b/, key)
})

test('roadmap copy follows the punctuation rules', () => {
  assert.doesNotMatch(JSON.stringify([roadmap, reach]), /—/)
})
