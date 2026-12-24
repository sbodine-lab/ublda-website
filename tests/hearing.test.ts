import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

// The worker runs here as it does in the browser, on the files the site serves.
test('speech longer than nine seconds is written down', async () => {
  type Reply = { text?: string; failed?: boolean }
  let answer: (reply: Reply) => void
  let hear: (e: { data: Float32Array }) => void
  Object.assign(globalThis, {
    fetch: async (path: string) => new Response(new Uint8Array(await readFile(`public${path}`))),
    postMessage: (reply: Reply) => (reply.text !== undefined || reply.failed) && answer(reply),
    addEventListener: (_: string, listener: typeof hear) => (hear = listener),
  })
  const reply = new Promise<Reply>((resolve) => (answer = resolve))
  await import('../src/features/equator/hearing.worker.ts')
  hear!({ data: new Float32Array(16_000 * 12) })
  assert.equal(typeof (await reply).text, 'string')
})
