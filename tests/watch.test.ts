import assert from 'node:assert/strict'
import test from 'node:test'
import { DATES } from '../scripts/watch/dates.mjs'
import { daysUntil, dueSoon, expiryOf, formIsOpen, scriptIsBehind } from '../scripts/watch/rules.mjs'

const now = Date.parse('2027-01-10T13:00:00Z')

test('a date is raised from 30 days before until someone changes it', () => {
  const on = (day: string) => dueSoon([{ day, what: '' }], now).length
  assert.equal(on('2027-02-12'), 0)
  assert.equal(on('2027-02-09'), 1)
  assert.equal(on('2027-01-01'), 1)
  for (const { day } of DATES) assert.ok(Number.isFinite(daysUntil(day)), day)
})

test('the day the domain runs out comes from the registry record', () => {
  assert.equal(expiryOf({ events: [{ eventAction: 'registration', eventDate: '2025-12-07T22:03:00Z' }, { eventAction: 'expiration', eventDate: '2027-12-07T22:03:00Z' }] }), '2027-12-07')
  assert.throws(() => expiryOf({}))
})

test('a closed, private or missing Google Form is noticed', () => {
  const form = 'https://docs.google.com/forms/d/e/abc/'
  const text = 'var FB_PUBLIC_LOAD_DATA_ = [];'
  assert.ok(formIsOpen({ ok: true, url: `${form}viewform` }, text))
  assert.ok(!formIsOpen({ ok: true, url: `${form}closedform` }, text))
  assert.ok(!formIsOpen({ ok: true, url: 'https://accounts.google.com/v3/signin' }, text))
  assert.ok(!formIsOpen({ ok: false, url: `${form}viewform` }, text))
})

test('a live script that asks for other answers than ours is noticed', () => {
  assert.ok(!scriptIsBehind(['name', 'email'], { ok: false, fields: ['email', 'name'] }))
  assert.ok(scriptIsBehind(['name', 'email'], { ok: false, fields: ['name'] }))
  assert.ok(scriptIsBehind(['name'], { ok: true }))
  assert.ok(scriptIsBehind(['name'], {}))
})
