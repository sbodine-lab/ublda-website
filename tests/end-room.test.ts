import assert from 'node:assert/strict'
import test from 'node:test'
import { roomLight, townOf } from '../src/features/equator/footer/endLight.ts'
import { CITY, CITY_UPRIGHT, LEDGE, LEDGE_UPRIGHT, ROOM, ROOM_UPRIGHT, viewOf } from '../src/features/equator/footer/endView.ts'
import { leanOf } from '../src/features/equator/footer/lean.ts'
import { FAIR, lightOf, seasonOf } from '../src/features/equator/sky/light.ts'
import { moonAt } from '../src/features/equator/sky/moon.ts'

const WINDOWS = [[2560, 1080], [1920, 1080], [1440, 900], [1024, 768], [1060, 1000], [1000, 1000], [768, 1024], [430, 932], [390, 844], [360, 640]]
const upright = (w: number, h: number) => w / h <= 21 / 20

test('the view at rest stays inside the picture of the windows', () => {
  for (const [w, h] of WINDOWS) {
    const view = viewOf(w / h, upright(w, h))
    const [left, right, bottom, top] = upright(w, h) ? ROOM_UPRIGHT : ROOM
    const name = `${w} x ${h}`
    // With room to spare for the pointer and the breathing of the camera.
    assert.ok(view.x - view.w - 0.033 > left && view.x + view.w + 0.033 < right, name)
    assert.ok(view.y - view.h - 0.014 > bottom && view.y + view.h + 0.014 < top, name)
    assert.ok(Math.abs(view.w / view.h - w / h) < 1e-9, name)
    // The library tower beside the bright frame, with sky above it.
    assert.ok(view.x - view.w < -0.12 && view.x + view.w > 0.4, name)
    assert.ok(view.y + view.h > 0.5 && view.y - view.h < -0.2, name)
  }
})

test('phones load all of the town and the snow that they see', () => {
  for (const [w, h] of WINDOWS.filter(([w, h]) => upright(w, h))) {
    const view = viewOf(w / h, true)
    for (const [left, right] of [CITY_UPRIGHT, LEDGE_UPRIGHT]) assert.ok(view.x - view.w > left && view.x + view.w < right, `${w} x ${h}`)
  }
  // The middle of a picture is cut from the whole, so both have the same height.
  assert.deepEqual([CITY_UPRIGHT.slice(2), LEDGE_UPRIGHT.slice(2)], [CITY.slice(2), LEDGE.slice(2)])
})

test('when the page ends the town and the sill stand above the card', () => {
  for (const [w, h, card] of [[1440, 900, 395], [1920, 1080, 395], [1024, 768, 420], [768, 1024, 440], [390, 844, 557]]) {
    const view = viewOf(w / h, upright(w, h), card / h, card / h)
    const edge = view.y + view.h - 2 * view.h * (1 - card / h)
    assert.ok(edge < -0.19, `${w} x ${h}: sill`)
    // On a phone the menu covers the top.
    const menu = upright(w, h) ? 2 * view.h * (62 / h) : 0
    assert.ok(view.y + view.h - menu > 0.08, `${w} x ${h}: towers`)
  }
})

test('a picture that the page moves shows what the camera would see', () => {
  for (const [w, h, card] of [[1440, 900, 395], [1920, 1080, 395], [1024, 768, 420], [768, 1024, 440], [390, 844, 557]]) {
    const [aspect, most] = [w / h, card / h]
    const from = viewOf(aspect, upright(w, h))
    for (const risen of [0, most / 3, most]) {
      const to = viewOf(aspect, upright(w, h), risen, most), { scale, x, y } = leanOf(aspect, upright(w, h), risen, most)
      const name = `${w} x ${h} at ${risen.toFixed(2)}`
      for (const [across, down] of [[0.2, 0.1], [0.7, 0.5]]) {
        // The same point of the room, from where it is on the screen through the picture at rest.
        const [u, v] = [(across - x) / scale, (down - y) / scale]
        assert.ok(Math.abs(from.x - from.w + 2 * from.w * u - (to.x - to.w + 2 * to.w * across)) < 1e-9, name)
        assert.ok(Math.abs(from.y + from.h - 2 * from.h * v - (to.y + to.h - 2 * to.h * down)) < 1e-9, name)
      }
      // It reaches the sides, the top and the card.
      assert.ok(x < 1e-9 && x + scale > 1 - 1e-9 && y < 1e-9 && y + scale > 1 - risen - 1e-9, name)
    }
  }
})

test('the sun sets in this window and never rises in it', () => {
  const moon = moonAt(0, 42.28, -83.74)
  const light = (height: number, bearing: number) => {
    const sun = { height, bearing }
    return roomLight(lightOf(sun, FAIR), sun, moon)
  }
  const june = light(2, 302)
  assert.ok(june.uSunAt[2] > 0.5 && Math.abs(june.uSunAt[0] + 0.105) < 0.01)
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

test('the afterglow stays in the west until it is gone', () => {
  const moon = moonAt(0, 42.28, -83.74)
  // What the glow adds to the sky over the sunset, a minute of dusk at a time.
  const glow = (height: number) => {
    const sun = { height, bearing: 307 }
    const { uGlow, uFrom } = roomLight(lightOf(sun, FAIR), sun, moon)
    return uGlow[0] * Math.max(0, uFrom[2]) ** 4
  }
  for (let height = -3.2; height > -14; height -= 0.16) assert.ok(Math.abs(glow(height) - glow(height - 0.16)) < 0.06, `${height}`)
})

test('the trees follow the year and snow on the ground', () => {
  const on = (month: number, day: number, settled = 0) => townOf({ season: seasonOf(Date.UTC(2026, month - 1, day)), settled })
  assert.equal(on(1, 15).town, 'bare')
  assert.equal(on(4, 27).town, 'bare')
  assert.deepEqual(on(5, 6), { town: 'spring', turned: 0 })
  assert.deepEqual(on(5, 24), { town: 'spring', turned: 0 })
  assert.deepEqual(on(6, 20), { town: 'leafy', turned: 0 })
  assert.deepEqual(on(10, 28), { town: 'leafy', turned: 1 })
  assert.equal(on(11, 14).town, 'bare')
  assert.equal(on(11, 14, 0.8).town, 'snow')
})
