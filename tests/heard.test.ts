import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { tidy } from '../src/features/equator/heard.ts'

test('spelled letters and misheard words become ones the search knows', () => {
  assert.equal(tidy('I think I have a D H D.'), 'I think I have ADHD')
  assert.equal(tidy('Extra time on the L. S. A T.'), 'Extra time on the LSAT')
  assert.equal(tidy('I have crones and a mid-term.'), 'I have Crohn’s and a midterm.')
  assert.equal(tidy('As Esty denied my request.'), 'SSD denied my request.')
  assert.equal(tidy('Listening. I need a ride.'), 'I need a ride.')
})

test('ordinary sentences stay as they were said', () => {
  for (const s of ['My professor won’t give me extra time.', 'I need captions for a class.', 'The elevator is broken.']) assert.equal(tidy(s), s)
})

test('the speech engine matches the library that runs it', () => {
  const zipped = gunzipSync(readFileSync('public/speech/engine.bin'))
  assert.ok(zipped.equals(readFileSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm')), 'docs/speech.md says how to update public/speech/engine.bin')
})
