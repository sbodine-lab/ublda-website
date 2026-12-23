import assert from 'node:assert/strict'
import test from 'node:test'
import { roomLight, townOf } from '../src/features/equator/footer/endLight.ts'
import { ROOM, ROOM_UPRIGHT, viewOf } from '../src/features/equator/footer/endView.ts'
import { FAIR, lightOf, seasonOf } from '../src/features/equator/sky/light.ts'
import { moonAt } from '../src/features/equator/sky/moon.ts'

const WINDOWS = [[2560, 1080], [1920, 1080], [1440, 900], [1024, 768], [1060, 1000], [1000, 1000], [768, 1024], [430, 932], [390, 844], [360, 640]]
const upright = (w: number, h: number) => w / h <= 21 / 20

test('the view at rest stays inside the room picture and shows everyone', () => {
  for (const [w, h] of WINDOWS) {
    const view = viewOf(w / h, upright(w, h))
    const [left, right, bottom, top] = upright(w, h) ? ROOM_UPRIGHT : ROOM
    const name = `${w} x ${h}`
    // With room to spare for the pointer and the breathing of the camera.
    assert.ok(view.x - view.w - 0.024 > left && view.x + view.w + 0.024 < right, name)
    assert.ok(view.y - view.h > bottom && view.y + view.h < top, name)
    assert.ok(Math.abs(view.w / view.h - w / h) < 1e-9, name)
    // The wheel on the left, the coat on the right and the heads.
    assert.ok(view.x - view.w < -0.005 && view.x + view.w > 0.655, name)
    assert.ok(view.y + view.h > 0.1 && view.y - view.h < -0.3, name)
  }
})

test('when the page ends the people stand above the card', () => {
  for (const [w, h, card] of [[1440, 900, 395], [1920, 1080, 395], [1024, 768, 420], [768, 1024, 440]]) {
    const view = viewOf(w / h, upright(w, h), card / h, card / h)
    const edge = view.y + view.h - 2 * view.h * (1 - card / h)
    assert.ok(edge < -0.305, `${w} x ${h}: feet`)
    assert.ok(view.y + view.h > 0.11, `${w} x ${h}: heads`)
  }
  // On a phone the menu covers the top, and everyone still fits between it and the card.
  const card = 557 / 844
  const view = viewOf(390 / 844, true, card, card)
  assert.ok(view.y + view.h - 2 * view.h * (62 / 844) > 0.1, 'heads under the menu')
  assert.ok(view.y + view.h - 2 * view.h * (1 - card) < -0.3, 'feet above the card')
})

test('the sun sets in this window and never rises in it', () => {
  const moon = moonAt(0, 42.28, -83.74)
  const light = (height: number, bearing: number) => {
    const sun = { height, bearing }
    return roomLight(lightOf(sun, FAIR), sun, moon)
  }
  const june = light(2, 302)
  assert.ok(june.uSunAt[2] > 0.5 && Math.abs(june.uSunAt[0] - 0.14) < 0.01)
  assert.ok(june.uLow[0] > 0.5 && june.uHigh[0] === 0)
  const morning = light(2, 60)
  assert.equal(morning.uSunAt[2], 0)
  assert.equal(morning.uLow[0], 0)
  const noon = light(65, 180)
  assert.ok(noon.uHigh[0] > 0.5 && noon.uLow[0] === 0)
  // The room is lit by its lamps at night and by the sky by day.
  assert.ok(light(-20, 265).uLamp > 10 * noon.uLamp)
  assert.ok(noon.uWest[1] > 10 * light(-20, 265).uWest[1])
})

test('the trees follow the year and snow on the ground', () => {
  const on = (month: number, day: number, settled = 0) => townOf({ season: seasonOf(Date.UTC(2026, month - 1, day)), settled })
  assert.equal(on(1, 15).town, 'bare')
  assert.equal(on(4, 28).town, 'bare')
  assert.deepEqual(on(5, 6), { town: 'leafy', turned: 0 })
  assert.deepEqual(on(10, 28), { town: 'leafy', turned: 1 })
  assert.equal(on(11, 14).town, 'bare')
  assert.equal(on(11, 14, 0.8).town, 'snow')
})
