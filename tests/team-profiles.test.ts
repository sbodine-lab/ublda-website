import assert from 'node:assert/strict'
import test from 'node:test'
import { board } from '../src/features/equator/content.ts'
import { teamProfiles } from '../src/features/equator/teamProfiles.ts'
import { CONSULTANTS } from '../src/lib/consultingTeam.ts'

test('profiles only belong to people on the team page', () => {
  const team = [...board, ...CONSULTANTS].map(({ name }) => name)
  for (const name of Object.keys(teamProfiles)) assert.ok(team.includes(name), name)
})

test('profiles follow the site copy rules', () => {
  for (const [name, { about, clubs, interests, next }] of Object.entries(teamProfiles)) {
    const text = [about, ...clubs.flat(), interests, next].filter(Boolean).join(' ')
    assert.doesNotMatch(text, /—|, (and|or) |'/, name)
  }
})
