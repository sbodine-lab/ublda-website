import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import postcss, { type Plugin } from 'postcss'
import { clipOrHide, hoverWithPointer, viewportUnits } from '../scripts/deviceCss.ts'

const run = (plugin: Plugin, css: string) => postcss([plugin]).process(css, { from: undefined }).css.replace(/\s+/g, '')
const same = (plugin: Plugin, css: string, expected: string) => assert.equal(run(plugin, css), expected.replace(/\s+/g, ''))

test('older browsers get the same size in vh first', () => {
  same(viewportUnits, '.a { height: calc(100svh - 2dvw) }', '.a { height: calc(100vh - 2vw); height: calc(100svh - 2dvw) }')
  same(viewportUnits, '.a { height: 100vh; margin: 2vw }', '.a { height: 100vh; margin: 2vw }')
})

test('a custom property, or a value that uses one, is only set in units the browser knows', () => {
  same(viewportUnits, '.a { --u: 10svh }', '.a { --u: 10vh } @supports (height: 1svh) { .a { --u: 10svh } }')
  same(viewportUnits, '.a { top: calc(9svh - var(--u)) }', '.a { top: calc(9vh - var(--u)) } @supports (height: 1svh) { .a { top: calc(9svh - var(--u)) } }')
})

test('what a section cuts off stays hidden where clip is unknown', () => {
  same(clipOrHide, '.a { overflow: clip }', '.a { overflow: hidden; overflow: clip }')
  same(clipOrHide, '.a { overflow-x: clip }', '.a { overflow-x: hidden; overflow-x: clip }')
  same(clipOrHide, '.a { overflow: hidden; overflow: clip }', '.a { overflow: hidden; overflow: clip }')
  // A story inside it stays put while the page scrolls.
  same(clipOrHide, '.recap { overflow: clip }', '.recap { overflow: clip }')
})

test('hover styles wait for a pointer that can hover', () => {
  same(hoverWithPointer, 'a:hover b { color: red }', '@media (hover: hover) { a:hover b { color: red } }')
  same(hoverWithPointer, ':is(a, b):hover { color: red }', '@media (hover: hover) { :is(a, b):hover { color: red } }')
  same(hoverWithPointer, 'a[aria-current], a:hover { color: red }', 'a[aria-current] { color: red } @media (hover: hover) { a:hover { color: red } }')
})

test('rules that already ask, or that also cover keyboard focus, stay as written', () => {
  for (const css of [
    '@media (hover: hover) { a:hover { color: red } }',
    'a:is(:focus-visible, :hover) { color: red }',
    'a:not(:hover) { color: red }',
  ]) same(hoverWithPointer, css, css)
})

test('no ::before or ::after inside :is() or :where(), where browsers drop it', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css'))
  for (const file of files) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /:(is|where)\([^)]*::/, file)
})

test('no pattern looks back, which stops the whole page in Safari before 16.4', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file))
  for (const file of files) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /\(\?<[=!]/, file)
})
