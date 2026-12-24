import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shader } from '../src/features/equator/cardGradient.ts'
import { majorColors, memberLook } from '../src/features/equator/cardLooks.ts'
import { lines } from '../src/features/equator/cardPicture.ts'
import { siteForms, years } from '../src/lib/siteForms.ts'

test('a new version of the gradient still takes our three changes', () => {
  assert.match(shader, /uniform mediump vec3 u_calm;\nuniform mediump float u_phase;\nuniform mediump float u_sway;\nvoid main/)
  assert.match(shader, /truchet\(fract\(shape_uv\), \.6 \+/)
  assert.match(shader, /float t = \.1 \* firstFrameOffset \+/)
  assert.match(shader, /shape \*= smoothstep\(u_calm\.x/)
})

test('every year and major changes the card, and the same answers always give the same one', () => {
  const options = (name: string) => siteForms.membership.fields.find((f) => f.name === name)!.options!
  assert.deepEqual(Object.keys(majorColors).sort(), [...options('major')].sort())
  const name = 'Test Person'
  const start = JSON.stringify(memberLook({ name }))
  const looks = years.flatMap((year) => [...options('major'), 'Art'].map((major) => JSON.stringify(memberLook({ name, year, major }))))
  assert.equal(new Set([start, ...looks, ...years.map((year) => JSON.stringify(memberLook({ name, year })))]).size, looks.length + 5)
  assert.equal(JSON.stringify(memberLook({ name, year: 'Junior', major: 'Art' })), looks[2 * 12 + 11])
})

test('a card has five brand colours for any answer, and typing on keeps them', () => {
  const brand = ['#b0d9cf', '#67b8b3', '#0a3658', '#d2a54b', '#f0dcb1', '#1a5651', '#8d8839']
  for (const major of ['', 'Undecided', 'art', 'Études', '🎨', '  '])
    for (const name of ['', 'Zoë', '🎉']) {
      const { colors } = memberLook({ name, year: 'Senior', major })
      assert.equal(colors.length, 5)
      assert.ok(colors.every((c) => brand.includes(c)), `${name} ${major}`)
    }
  assert.deepEqual(memberLook({ major: 'H' }), memberLook({ major: 'History of Art' }))
})

test('a name keeps all of its letters in the saved picture while two lines can hold them', () => {
  const pen = { measureText: (text: string) => ({ width: [...text].length }) as TextMetrics }
  assert.deepEqual(lines(pen, 'Zoë', 10), ['Zoë'])
  assert.deepEqual(lines(pen, 'Zoë  O’Brien-Núñez', 12), ['Zoë O’Brien-', 'Núñez'])
  assert.deepEqual(lines(pen, 'Wolfeschlegelstein', 10), ['Wolfeschle', 'gelstein'])
  assert.deepEqual(lines(pen, 'Li Wolfeschlegelstein', 10), ['Li', 'Wolfeschl…'])
  assert.deepEqual(lines(pen, 'Mary Ann Elizabeth Smith', 10), ['Mary Ann', 'Elizabeth…'])
  assert.deepEqual(lines(pen, '', 10), [''])
})
