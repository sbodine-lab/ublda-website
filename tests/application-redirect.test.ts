import assert from 'node:assert/strict'
import test from 'node:test'
import { canonicalPublicPath, movedTo } from '../src/lib/publicRoutes.ts'

// GitHub Pages can't redirect, so the site itself does it. The redirects in
// vercel.json do nothing there.
const leadsTo = (address: string) => movedTo(canonicalPublicPath(address))

test('the shared application link opens the recruitment page, also with the punctuation of an email', () => {
  for (const address of ['/apply', '/Apply/', '/apply.', '/apply),']) assert.equal(leadsTo(address), '/consulting/apply', address)
})
