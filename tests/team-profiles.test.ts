import assert from 'node:assert/strict'
import test from 'node:test'
import { board } from '../src/features/equator/content.ts'
import { teamProfiles } from '../src/features/equator/teamProfiles.ts'
import { CONSULTANTS } from '../src/lib/consultingTeam.ts'

test('everyone on the team page has a profile and nobody else does', () => {
  const team = [...board, ...CONSULTANTS].map(({ name }) => name)
  assert.deepEqual(Object.keys(teamProfiles).sort(), team.sort())
})

test('profiles follow the site copy rules', () => {
  for (const [name, { about, clubs, interests, next }] of Object.entries(teamProfiles)) {
    const text = [about, ...clubs.flat(), interests, next].filter(Boolean).join(' ')
    assert.doesNotMatch(text, /—|, (and|or) |'/, name)
  }
})
