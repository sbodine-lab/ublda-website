import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url))

test('people who already have the fonts get new ones when they change', () => {
  const fonts = createHash('sha256')
  for (const name of ['sans-bold', 'sans-regular', 'serif']) fonts.update(read(`public/fonts/latin/ublda-${name}.woff2`))
  const place = /const PLACE = '([^']+)'/.exec(read('src/lib/keepFiles.ts').toString())![1]
  assert.deepEqual(
    { place, fonts: fonts.digest('hex').slice(0, 16) },
    { place: 'ublda-files-1', fonts: '7e861627356880bd' },
    'A font changed. Raise the number in PLACE in src/lib/keepFiles.ts, then change both lines here.',
  )
})
