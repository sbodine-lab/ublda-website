import assert from 'node:assert/strict'
import test from 'node:test'
import { runTeams } from '../src/features/equator/stories/teamModel.ts'

test('the team model usually favours the random team, as in Hong and Page', () => {
  let seed = 7
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const runs = Array.from({ length: 20 }, () => runTeams(random))
  for (const { best, mixed } of runs) assert.ok(best > 80 && best <= 100 && mixed > 80 && mixed <= 100)
  assert.ok(runs.filter((r) => r.mixed > r.best).length >= 15)
})
