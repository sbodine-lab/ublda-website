import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { past } from '../src/features/equator/pastEvents.ts'
import { events, isPastEvent } from '../src/lib/events.ts'

test('the scene on /events has every past event, an island for each and its still pictures', () => {
  const held = events.filter((e) => isPastEvent(e, Date.now())).map((e) => e.id)
  for (const id of held) assert.ok(past.some((p) => p.id === id), `${id} is missing from pastEvents.ts`)
  for (const { id } of past) assert.ok(events.some((e) => e.id === id), id)
  const islands = readFileSync('src/features/equator/stories/models/events.ts', 'utf8').match(/const events = \[(.*?)\]\.map/)![1].split(',')
  assert.equal(islands.length, past.length)
  for (let i = 0; i <= past.length; i++) assert.ok(existsSync(`public/stories/events/swirl-${i}.webp`), `swirl-${i}`)
})
