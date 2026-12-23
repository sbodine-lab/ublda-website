import assert from 'node:assert/strict'
import test from 'node:test'
import { FAIR, between, lightOf } from '../src/features/equator/sky/light.ts'
import { moonAt } from '../src/features/equator/sky/moon.ts'
import { hourOf } from '../src/features/equator/sky/overhead.ts'
import { placeOf } from '../src/features/equator/sky/places.ts'
import { shootingStars } from '../src/features/equator/sky/stillness.ts'
import { sunAt } from '../src/features/equator/sky/sun.ts'
import { weatherFrom } from '../src/features/equator/sky/weather.ts'

const annArbor = placeOf('America/Detroit', -300)
const over = (time: string, zone = annArbor) => sunAt(Date.parse(time), zone.latitude, zone.longitude)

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

test('every time zone a browser can report has a city, and an unknown one has no weather', () => {
  for (const zone of Intl.supportedValuesOf('timeZone')) {
    if (/^(Etc\/|UTC|GMT)/.test(zone)) continue
    const { latitude, longitude, known } = placeOf(zone, 0)
    assert.ok(known && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180, zone)
  }
  const lost = placeOf('Nowhere/Else', 120)
  assert.equal(lost.known, false)
  assert.equal(Math.round(lost.longitude), 30)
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

test('one sky turns into the next and then rests', () => {
  const night = lightOf({ height: -20, bearing: 265 }, FAIR)
  const day = lightOf({ height: 24, bearing: 185 }, FAIR)
  let shown = night
  for (let i = 0; i < 400 && shown !== day; i++) shown = between(shown, day, 0.05)
  assert.equal(shown, day)
})

const city = (zone: string) => placeOf(zone, 0)
const moonOver = (time: string, zone: string) => {
  const { latitude, longitude } = city(zone)
  return moonAt(Date.parse(time), latitude, longitude)
}

test('the moon is new, half and full on the right dates', () => {
  // December 2026, as worked out by PyEphem.
  for (const [time, phase] of [
    ['2026-12-09T00:52Z', 0], ['2026-12-17T05:43Z', 0.25], ['2026-12-24T01:28Z', 0.5], ['2026-12-30T18:59Z', 0.75],
  ] as const) {
    const off = Math.abs(((moonOver(time, 'Europe/London').phase - phase + 1.5) % 1) - 0.5)
    assert.ok(off < 0.002, `${time}: ${off}`)
  }
})

test('the moon leans the way it does over the visitor', () => {
  // A waxing moon is lit from the right in the north and from the left in the south.
  assert.ok(moonOver('2026-12-17T18:30:00-05:00', 'America/Detroit').lit[0] > 0.5)
  assert.ok(moonOver('2026-12-17T21:00:00+11:00', 'Australia/Sydney').lit[0] < -0.5)
})

test('the moon only shows at night while it is up', () => {
  const shown = (time: string) => {
    const { latitude, longitude } = annArbor
    return lightOf(over(time), FAIR, false, moonAt(Date.parse(time), latitude, longitude)).moon
  }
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
