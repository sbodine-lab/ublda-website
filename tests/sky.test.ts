import assert from 'node:assert/strict'
import test from 'node:test'
import { FAIR, between, lightOf } from '../src/features/equator/sky/light.ts'
import { hourOf } from '../src/features/equator/sky/overhead.ts'
import { placeOf } from '../src/features/equator/sky/places.ts'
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
