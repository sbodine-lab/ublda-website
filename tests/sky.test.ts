import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { courtPictures } from '../src/features/equator/courtPictures.ts'
import { SCENES } from '../src/features/equator/heroScenes.ts'
import { groundOf, WEATHERED, weatherOf } from '../src/features/equator/sky/ground.ts'
import { FAIR, between, lightOf, seasonOf } from '../src/features/equator/sky/light.ts'
import { moonAt } from '../src/features/equator/sky/moon.ts'
import { ANN_ARBOR, hourOf, WEATHERS } from '../src/features/equator/sky/overhead.ts'
import { photoFor, PHOTOS } from '../src/features/equator/sky/photos.ts'
import { plates } from '../src/features/equator/sky/plates.ts'
import { shootingStars } from '../src/features/equator/sky/stillness.ts'
import { sunAt } from '../src/features/equator/sky/sun.ts'
import { weatherFrom } from '../src/features/equator/sky/weather.ts'

const { latitude, longitude } = ANN_ARBOR
const over = (time: string) => sunAt(Date.parse(time), latitude, longitude)
const moonOver = (time: string, place = ANN_ARBOR) => moonAt(Date.parse(time), place.latitude, place.longitude)

test('the sun rises, crosses and sets on time in Ann Arbor', () => {
  // On December 22 the sun rises at about 8:00 am and sets at about 5:06 pm.
  for (const time of ['2026-12-22T08:00:00-05:00', '2026-12-22T17:06:00-05:00'])
    assert.ok(Math.abs(over(time).height + 0.83) < 0.5, `${time}: ${over(time).height}`)
  assert.ok(Math.abs(over('2026-06-21T13:36:00-04:00').height - 71.2) < 0.5)
})

test('each part of the day gets its own picture', () => {
  const hours = ['03:00', '08:10', '12:30', '16:55', '21:00'].map((time) =>
    hourOf(over(`2026-12-22T${time}:00-05:00`)))
  assert.deepEqual(hours, ['night', 'sunrise', 'day', 'sunset', 'night'])
})

test('the forecast becomes rain, snow, fog or a fair sky', () => {
  const now = (weather_code: number, rest = {}) =>
    weatherFrom({ weather_code, cloud_cover: 40, wind_speed_10m: 9, snow_depth: 0, ...rest })!
  assert.ok(now(65).rain > now(61).rain && now(65).cover > 0.9)
  assert.ok(now(75).snow > 0.9 && now(75).settled > 0)
  assert.ok(now(45).fog > 0)
  assert.deepEqual([now(1).rain, now(1).snow, now(1).fog], [0, 0, 0])
  assert.ok(now(1).cover < 0.5)
  assert.equal(weatherFrom(undefined), null)
  assert.equal(weatherFrom({ weather_code: null }), null)
})

test('every scene under the sky has its stills, with and without snow', () => {
  for (const { still, outdoors, leaves } of Object.values(SCENES))
    if (outdoors)
      for (const hour of ['', '-sunrise', '-day', '-sunset'])
        for (const ground of leaves ? ['', '-snow', '-spring'] : ['', '-snow'])
          for (const end of ['.avif', '.jpg', '-portrait.avif', '-portrait.jpg'])
            assert.ok(existsSync(`public/film/${still}${hour}${ground}${end}`), `${still}${hour}${ground}${end}`)
})

test('rain, snow and a grey sky have stills in every hour and shape', () => {
  for (const still of WEATHERED) {
    const { leaves } = Object.values(SCENES).find((it) => it.still === still) ?? {}
    for (const hour of still === 'end/still' ? ['-night', '-sunrise', '-day', '-sunset'] : ['', '-sunrise', '-day', '-sunset'])
      for (const under of ['-rain', '-grey', '-snow-grey', ...(leaves ? ['-spring-rain', '-spring-grey'] : [])])
        for (const end of ['.avif', '-portrait.avif'])
          assert.ok(existsSync(`public/film/${still}${hour}${under}${end}`), `${still}${hour}${under}${end}`)
  }
  const kind = (name: string) => {
    const now = { ...FAIR, ...WEATHERS[name] }
    return weatherOf(now, groundOf({ ...now, season: 0 }))
  }
  assert.deepEqual(['fair', 'winter', 'clear', 'cloud', 'rain', 'snow', 'fog'].map(kind), ['fair', 'fair', 'fair', 'grey', 'rain', 'grey', 'grey'])
  // Rain on snow that is still lying shows the snow.
  assert.equal(weatherOf({ ...FAIR, rain: 0.6, cover: 1 }, 'snow'), 'grey')
})

test('the courtyard has its pictures for every light, season and shape', () => {
  for (const upright of [false, true]) {
    Object.assign(globalThis, { matchMedia: () => ({ matches: upright }) })
    for (const season of [0, 1, 2, 4])
      for (const settled of [0, 1])
        for (const [height, bearing] of [[-20, 265], [2, 120], [22, 165], [30, 210], [2, 237]])
          for (const { file } of courtPictures(lightOf({ height, bearing }, { ...FAIR, settled }, undefined, season)))
            assert.ok(existsSync(`public/film/${file}.avif`), file)
  }
})

test('every photograph of clouds is there in both shapes', () => {
  for (const { file } of PHOTOS)
    for (const end of ['.avif', '-portrait.avif']) assert.ok(existsSync(`public/film/${file}${end}`), `${file}${end}`)
})

test('only the clouds in the sky are loaded, and they fade into the next', () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }) })
  const asked = new Set<string>(), shown: Record<string, string> = {}, missing = new Set<string>(), dropped: string[] = []
  const clouds = plates({
    state: ({ file }: { file: string }) => (asked.add(file), missing.has(file) ? 'missing' : 'here'),
    show: ({ name, file }: { name: string; file: string }) => (shown[name] = file),
    forget: (file: string) => dropped.push(file),
  } as unknown as Parameters<typeof plates>[0])
  const file = (...sky: Parameters<typeof photoFor>) => PHOTOS[photoFor(...sky)].file

  assert.equal(clouds.open('day', 0.3), 'here')
  assert.equal(clouds.turn('day', 0.3, 0.03)?.uForming, 1)
  assert.equal(clouds.turn('day', 0.4, 0.03), undefined)
  assert.deepEqual([...asked], [file('day', 0.3)])

  const start = clouds.turn('sunset', 0.3, 0.03)!
  assert.ok(Number(start.uForming) < 0.01)
  assert.deepEqual(shown, { uClouds: file('sunset', 0.3), uCloudsWas: file('day', 0.3) })
  let last = 0
  for (let step; (step = clouds.turn('sunset', 0.3, 0.1)); last = Number(step.uForming)) assert.ok(Number(step.uForming) >= last)
  assert.equal(last, 1)
  assert.deepEqual(dropped, [file('day', 0.3)])

  // Clouds that can't be had leave the ones before them in the sky, and the cover they can show.
  missing.add(file('sunset', 1))
  assert.equal(clouds.turn('sunset', 1, 0.1), undefined)
  assert.equal(shown.uClouds, file('sunset', 0.3))
  assert.ok(clouds.settled('sunset', 1) && clouds.within(1) < 0.5)
})

test('the sun lights the walls it lights at Ross', () => {
  // The terracotta faces east, away from x, and the frosted side faces south, away from z.
  const on = (time: string) => {
    const { from } = lightOf(sunAt(Date.parse(time), ANN_ARBOR.latitude, ANN_ARBOR.longitude), FAIR)
    return { terracotta: -from[0], frosted: -from[2], up: from[1] }
  }
  const morning = on('2026-06-21T11:30Z'), noon = on('2026-12-21T17:35Z'), evening = on('2026-06-22T00:45Z')
  assert.ok(morning.terracotta > 0.8 && morning.frosted < 0.1)
  assert.ok(noon.frosted > 0.8 && Math.abs(noon.terracotta) < 0.1)
  assert.ok(evening.terracotta < -0.8 && evening.frosted < 0 && evening.up > 0)
})

test('the trees follow the year in Ann Arbor', () => {
  const on = (day: string) => seasonOf(Date.parse(`${day}T12:00:00-05:00`))
  // Bare in winter, light green in May, green in summer, turned in late October and bare again.
  assert.deepEqual(['01-15', '04-10', '05-15', '07-20', '10-25', '11-28', '12-31'].map((day) => on(`2026-${day}`)), [0, 0, 1, 2, 3, 4, 4])
  assert.ok(on('2026-05-01') > 0 && on('2026-05-01') < 1)
  assert.ok(on('2026-10-08') > 2 && on('2026-10-08') < 3)
  // It never jumps from one day to the next, and nothing grows at New Year.
  for (let day = 2; day < 365; day++) {
    const [a, b] = [day - 1, day].map((it) => seasonOf(Date.UTC(2027, 0, it)))
    assert.ok(b >= a && b - a < 0.12, `day ${day}`)
  }
  const at = (day: string) => lightOf({ height: 20, bearing: 200 }, FAIR, undefined, on(day))
  assert.equal(between(at('2026-12-31'), at('2027-01-01'), 0.5).season, 0)
})

test('one sky turns into the next and then rests', () => {
  const night = lightOf({ height: -20, bearing: 265 }, FAIR)
  const day = lightOf({ height: 24, bearing: 185 }, FAIR)
  let shown = night
  for (let i = 0; i < 400 && shown !== day; i++) shown = between(shown, day, 0.05)
  assert.equal(shown, day)
})

test('the moon is new, half and full on the right dates', () => {
  // December 2026, as worked out by PyEphem.
  for (const [time, phase] of [
    ['2026-12-09T00:52Z', 0], ['2026-12-17T05:43Z', 0.25], ['2026-12-24T01:28Z', 0.5], ['2026-12-30T18:59Z', 0.75],
  ] as const) {
    const off = Math.abs(((moonOver(time).phase - phase + 1.5) % 1) - 0.5)
    assert.ok(off < 0.002, `${time}: ${off}`)
  }
})

test('the moon leans the way it does from where you stand', () => {
  // A waxing moon is lit from the right in the north and from the left in the south.
  assert.ok(moonOver('2026-12-17T18:30:00-05:00').lit[0] > 0.5)
  assert.ok(moonOver('2026-12-17T21:00:00+11:00', { latitude: -33.9, longitude: 151.2 }).lit[0] < -0.5)
})

test('the moon only shows at night while it is up', () => {
  const shown = (time: string) => lightOf(over(time), FAIR, moonOver(time)).moon
  // The full moon of December 23 is high at midnight. The new moon of December 8 sets with the sun.
  assert.ok(shown('2026-12-23T23:59:00-05:00')[2] === 1 && shown('2026-12-23T23:59:00-05:00')[1] > 0.9)
  assert.equal(shown('2026-12-08T21:00:00-05:00')[2], 0)
  assert.equal(shown('2026-12-23T12:00:00-05:00')[2], 0)
})

test('a shooting star falls only for someone who sits still under a clear sky', () => {
  const stars = shootingStars(30, false)
  assert.equal(stars(10_000, 10, true, false), undefined)
  assert.equal(stars(31_000, 31, false, false), undefined)
  assert.ok(stars(32_000, 32, true, false))
  assert.ok(stars(33_000, 0, true, false), 'it finishes when the visitor moves')
  assert.equal(stars(34_000, 1, true, false), undefined)
  let seen = 0
  for (let still = 1; still < 600; still += 1.5) if (stars(40_000 + still * 1000, still, true, true)) seen++
  assert.ok(seen >= 3 && seen <= 8, `${seen} in ten minutes`)
})
