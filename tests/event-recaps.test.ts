import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { recaps } from '../src/features/equator/recaps.ts'
import { cutoutSet, speakers } from '../src/features/equator/speakerProfiles.ts'

const parts = Object.values(recaps).flatMap((r) => r.parts)

test('every recap part has words and a description of its model', () => {
  assert.equal(Object.keys(recaps).length, 3)
  for (const p of parts) {
    assert.ok(p.title && p.stop && p.line, p.key)
    // A line above a heading is a date or a time, never a label.
    assert.match(p.when ?? "0", /\d/, p.key)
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

test('every recap part has a model, and every still picture has been made', () => {
  for (const { id, parts: list } of Object.values(recaps)) {
    const source = readFileSync(`src/features/equator/stories/models/${id}.ts`, 'utf8')
    const keys = source.match(/export const models: Models = \{(.*?)\}/s)![1].split(',').map((k) => k.trim())
    assert.deepEqual(keys, list.map((p) => p.key), id)
    for (const p of list) {
      const names = p.choices ? p.choices.options.map((_, i) => `${p.key}-${i}`) : [p.key]
      for (const name of names) assert.ok(existsSync(`public/stories/${id}/${name}.webp`), `${id}/${name}`)
    }
  }
})

test('the panel collage has everyone who spoke and a cut-out of each', () => {
  const { people } = JSON.parse(readFileSync('src/features/equator/panelCollage.json', 'utf8')) as { people: { id: string }[] }
  assert.deepEqual(people.map((p) => p.id).sort(), [...recaps['/events/december-panel'].people].sort())
  for (const { id } of people) assert.ok(existsSync(`public/guests/${id}-cut-900.webp`), id)
})

test('every cut-out headshot has all of its widths', () => {
  for (const { id } of speakers)
    for (const [, file] of cutoutSet(id).matchAll(/(\S+) \d+w/g)) assert.ok(existsSync('public' + file), file)
})
