import assert from 'node:assert/strict'
import test from 'node:test'
import { bring, insist, NotThere } from '../src/lib/insist.ts'

const page = globalThis as unknown as Record<string, unknown>
page.location = { href: 'https://ublda.org/' }
/** The moment the device is back online, so no test has to wait. */
let online = () => {}
page.addEventListener = (_: string, back: () => void) => {
  online = back
  setTimeout(() => online())
}
page.removeEventListener = () => {}

test('a file that was dropped is asked for again until it is here', async () => {
  let asked = 0
  assert.equal(await insist(async () => {
    if (++asked < 4) throw new TypeError('Failed to fetch')
    return 'here'
  }), 'here')
  assert.equal(asked, 4)
})

test('it stops asking at some point, and at once for a file that is not there or a reader who left', async () => {
  let asked = 0
  const never = (error: Error) => async () => {
    asked++
    throw error
  }
  await assert.rejects(insist(never(new TypeError('Failed to fetch'))))
  assert.equal(asked, 8)
  asked = 0
  await assert.rejects(insist(never(new NotThere('/film/none.avif'))), NotThere)
  assert.equal(asked, 1)
  asked = 0
  await assert.rejects(insist(never(new TypeError('Failed to fetch')), AbortSignal.abort()))
  assert.equal(asked, 1)
})

test('a picture comes through a server that stumbles', async () => {
  const answers = [new Response('', { status: 503 }), new Response('dots')]
  const real = page.fetch
  page.fetch = async () => answers.shift()
  try {
    assert.equal(await (await bring('/film/people.avif')).text(), 'dots')
    page.fetch = async () => new Response('', { status: 404 })
    await assert.rejects(bring('/film/none.avif'), NotThere)
  } finally {
    page.fetch = real
  }
})
