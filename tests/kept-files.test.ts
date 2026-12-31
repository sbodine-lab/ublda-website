import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { offlineAsset } from '../src/lib/offlineAsset.ts'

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

test('offline modules remain readable when only the module request sends Origin', async () => {
  const result = offlineAsset(new Response('export default 1', { headers: {
    Vary: 'Origin', 'Content-Type': 'text/javascript', 'Content-Encoding': 'gzip', 'Content-Length': '48',
  } }))
  assert.equal(result.headers.get('vary'), null)
  assert.equal(result.headers.get('content-type'), 'text/javascript')
  assert.equal(result.headers.get('content-encoding'), null)
  assert.equal(result.headers.get('content-length'), null)
  assert.equal(await result.text(), 'export default 1')
})

test('other cache variants are retained', () => {
  const plain = new Response('a')
  assert.equal(offlineAsset(plain), plain)
  const varied = offlineAsset(new Response('b', { headers: { Vary: 'Accept, oRiGin' } }))
  assert.equal(varied.headers.get('vary'), 'Accept')
})
