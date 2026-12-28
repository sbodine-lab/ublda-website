import assert from 'node:assert/strict'
import test from 'node:test'
import { canonicalPublicPath, isClubPath, MOVED } from '../src/lib/publicRoutes.ts'

test('public URL variants reach the current club design', () => {
  for (const path of ['/about', '/roadmap', '/events', '/speakers', '/team', '/join', '/accessibility', '/privacy', '/partnerships', '/community', '/resources', '/resources/did-you-know', '/opportunities', '/events/december-panel', '/events/arc-thrift', '/events/nestidd', '/speakers/lewis', '/speakers/page']) {
    assert.equal(canonicalPublicPath(`${path}/`), path)
    assert.equal(canonicalPublicPath(`${path.toUpperCase()}///`), path)
    assert.ok(isClubPath(canonicalPublicPath(`${path}/`)))
  }
  assert.equal(canonicalPublicPath('/'), '/')
  assert.equal(canonicalPublicPath('/index.html'), '/')
  assert.equal(canonicalPublicPath('/about/index.html'), '/about')
  assert.equal(canonicalPublicPath('/join.html'), '/join')
  assert.equal(canonicalPublicPath('//join'), '/join')
  assert.equal(canonicalPublicPath('//'), '/')
})

test('consulting URL variants retain their destination', () => {
  assert.equal(canonicalPublicPath('/Consulting/'), '/consulting')
  assert.equal(canonicalPublicPath('/consulting/services/Strategy/'), '/consulting/services/strategy')
  assert.equal(canonicalPublicPath('/Advisory/'), '/advisory')
})

test('old addresses still lead somewhere', () => {
  assert.equal(MOVED[canonicalPublicPath('/Links/')], '/')
  assert.equal(MOVED[canonicalPublicPath('/advisory/services')], '/consulting')
  assert.equal(canonicalPublicPath('/Unsubscribe/'), '/unsubscribe')
  for (const to of Object.values(MOVED)) assert.equal(MOVED[to], undefined, `${to} moves twice`)
})

test('a link that took the punctuation around it still opens', () => {
  assert.equal(canonicalPublicPath('/join),'), '/join')
  assert.equal(canonicalPublicPath('/consulting/apply/.'), '/consulting/apply')
  assert.equal(canonicalPublicPath('/nowhere.'), '/nowhere.')
  assert.equal(canonicalPublicPath('/join%20'), '/join')
  assert.equal(canonicalPublicPath('/join%E2%80%9D.'), '/join')
  assert.equal(canonicalPublicPath('/events/nestidd%22'), '/events/nestidd')
})

test('unrelated routes and case-sensitive identifiers remain untouched', () => {
  for (const path of ['/brand', '/brand/', '/workspace/', '/auth/callback/', '/d/CaseSensitiveToken/', '/about-us/', '/consulting-private/']) {
    assert.equal(canonicalPublicPath(path), path)
    assert.equal(isClubPath(path), false)
  }
})
