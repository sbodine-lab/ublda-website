import assert from 'node:assert/strict'
import test from 'node:test'
import { mixed } from '../src/lib/mixed.ts'

test('the row mixes both groups and keeps everyone', () => {
  const board = Array.from({ length: 9 }, (_, i) => `b${i}`), team = Array.from({ length: 7 }, (_, i) => `t${i}`)
  for (let i = 0; i < 200; i++) {
    const row = mixed(board, team)
    assert.deepEqual([...row].sort(), [...board, ...team])
    assert.equal(new Set(row.slice(0, 6).map((name) => name[0])).size, 2)
  }
})
