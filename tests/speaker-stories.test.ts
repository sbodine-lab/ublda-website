import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { stories } from '../src/features/equator/stories/copy.ts'
import { runTeams } from '../src/features/equator/stories/teamModel.ts'

const beats = Object.values(stories).flat()

test('every part of a speaker story has words and a description of its picture', () => {
  assert.equal(Object.keys(stories).length, 7)
  for (const beat of beats) {
    assert.ok(beat.title && beat.stop && beat.line, beat.key)
    // A line above a heading is a date or a time, never a label.
    assert.match(beat.when ?? "0", /\d/, beat.key)
    assert.match(beat.picture, /\.$/, beat.key)
  }
})

test('each part opens with a line short enough to take in at a glance', () => {
  for (const beat of beats) assert.ok(beat.line.split(' ').length <= 30, beat.key)
})

test('every part has a model, and every still picture has been made', () => {
  for (const [id, list] of Object.entries(stories)) {
    const source = readFileSync(`src/features/equator/stories/models/${id}.ts`, 'utf8')
    const keys = source.match(/export const models: Models = \{(.*?)\}/s)![1].split(',').map((k) => k.trim().split(':')[0])
    assert.deepEqual(keys, list.map((b) => b.key), id)
    assert.ok(existsSync(`public/stories/${id}/backdrop.webp`), id)
    for (const beat of list) {
      const names = beat.choices ? beat.choices.options.map((_, i) => `${beat.key}-${i}`) : [beat.key]
      for (const name of names) assert.ok(existsSync(`public/stories/${id}/${name}.webp`), `${id}/${name}`)
    }
  }
})

test('story keys are unique, because they are anchors on the page', () => {
  for (const [id, list] of Object.entries(stories)) assert.equal(new Set(list.map((b) => b.key)).size, list.length, id)
})

test('story copy follows the punctuation rules', () => {
  const copy = JSON.stringify(stories)
  assert.doesNotMatch(copy, /—/)
  assert.doesNotMatch(copy, /\w+, [\w’ ]+, (and|or) \w+[.,]/)
})

test('the team model usually favours the random team, as in Hong and Page', () => {
  let seed = 7
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const runs = Array.from({ length: 20 }, () => runTeams(random))
  for (const { best, mixed } of runs) assert.ok(best > 80 && best <= 100 && mixed > 80 && mixed <= 100)
  assert.ok(runs.filter((r) => r.mixed > r.best).length >= 15)
})
