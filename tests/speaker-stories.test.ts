import assert from 'node:assert/strict'
import test from 'node:test'
import { stories } from '../src/features/equator/stories/copy.ts'
import { runTeams } from '../src/features/equator/stories/teamModel.ts'

const beats = Object.values(stories).flat()

test('every part of a speaker story has words and a description of its picture', () => {
  assert.equal(Object.keys(stories).length, 7)
  for (const beat of beats) {
    assert.ok(beat.title && beat.when && beat.stop && beat.text.length, beat.key)
    assert.match(beat.picture, /\.$/, beat.key)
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
