import assert from 'node:assert/strict'
import test from 'node:test'
import { classesIn, classNamer, replaced, resting, split } from '../scripts/unused-css/selectors.mjs'

// scripts/unused-css/find.mjs decides what can be deleted from these, so a
// selector must never be read as narrower than it is.

test('a selector list splits only at its own commas', () => {
  assert.deepEqual(split('.a, .b:is(.c, .d) > [title="x, y"], .e'), ['.a', '.b:is(.c, .d) > [title="x, y"]', '.e'])
})

test('states and drawn parts are judged by the element they sit on', () => {
  for (const [from, to] of [
    ['.card:hover .title', '.card .title'],
    ['.card::before', '.card'],
    ['a:not(:hover)', 'a'],
    ['a:not(.is-on, :hover)', 'a:not(.is-on)'],
    ['.list > :focus-visible', '.list > *'],
    ['::selection', '*'],
    ['.card:has(:checked) p', '.card:has(*) p'],
    ['.card:has(> .photo:hover)', '.card:has(> .photo)'],
    [':is(.a, .b):focus', ':is(.a,.b)'],
    ['.a:is(:hover, .is-on)', '.a'],
    ['li:nth-child(2n + 1)::marker', 'li:nth-child(2n + 1)'],
    ['[data-tip=":hover"]', '[data-tip=":hover"]'],
  ]) assert.equal(resting(from), to, from)
})

test('a class counts as used when the code joins it from pieces', () => {
  const named = classNamer('const a = `hero at-${hour}`; b.classList.add("is-" + look)')
  for (const name of ['hero', 'at-night', 'is-open']) assert.ok(named(name), name)
  assert.equal(named('gone'), false)
})

test('only the classes a match depends on are looked up', () => {
  assert.deepEqual(classesIn('.a:not(.b) > .c-d[data-x=".no"]'), ['a', 'c-d'])
  assert.deepEqual(classesIn(':is(.a, .b) .c:has(> .d)'), ['c', 'd'])
  assert.deepEqual(classesIn('.a:not(:is(.b, .c)):is(.d)'), ['a', 'd'])
})

test('a declaration is replaced only when every selector and condition is covered', () => {
  const rule = (selectors: string[], value: string, conditions = '', important = false) =>
    ({ file: 'a.css', line: 1, selectors, conditions, bytes: 0, declarations: [{ name: 'color', value, important }] })
  const count = (...rules: ReturnType<typeof rule>[]) => replaced(rules).length
  assert.equal(count(rule(['.a'], 'red'), rule(['.a'], 'blue')), 1)
  assert.equal(count(rule(['.a', '.b'], 'red'), rule(['.a'], 'blue')), 0)
  assert.equal(count(rule(['.a'], 'red'), rule(['.a'], 'blue', '@media print')), 0)
  assert.equal(count(rule(['.a'], 'red', '@media print'), rule(['.a'], 'blue')), 1)
  assert.equal(count(rule(['.a'], 'red', '', true), rule(['.a'], 'blue')), 0)
})
