import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { COPIES } from '../src/features/equator/photoSizes.ts'

test('every photo with a smaller copy has both files', () => {
  for (const [src, { small }] of COPIES)
    for (const file of [src, small]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file)
})
