import assert from 'node:assert/strict'
import test from 'node:test'
import { buildGCalUrl } from '../src/lib/calendarLinks.ts'
import { events } from '../src/lib/events.ts'

const dates = (event: Partial<Parameters<typeof buildGCalUrl>[0]>) =>
  new URL(buildGCalUrl({ date: 'October 1, 2026', title: 'T', description: 'D', location: 'L', ...event })).searchParams.get('dates')

test('a calendar entry keeps the hours written on the page', () => {
  assert.equal(dates({ time: '7:00 PM - 8:30 PM' }), '20261001T190000/20261001T203000')
  assert.equal(dates({ time: '11:30 AM - 12:15 PM' }), '20261001T113000/20261001T121500')
  assert.equal(dates({ time: '12:00 AM - 1:00 AM' }), '20261001T000000/20261001T010000')
})

test('an entry without a time covers the day', () => {
  assert.equal(dates({}), '20261001/20261002')
  assert.equal(dates({ date: 'January 31, 2027' }), '20270131/20270201')
  assert.equal(dates({ date: 'December 31, 2026' }), '20261231/20270101')
})

test('the words are escaped and the time zone is named', () => {
  const link = new URL(buildGCalUrl({ date: 'March 9, 2027', time: '5:00 PM - 6:00 PM', timezone: 'America/Detroit', title: 'Q&A = fun', description: 'a\nb', location: 'Ross, R1210' }))
  assert.equal(link.origin, 'https://calendar.google.com')
  assert.equal(link.searchParams.get('text'), 'Q&A = fun')
  assert.equal(link.searchParams.get('details'), 'a\nb')
  assert.equal(link.searchParams.get('ctz'), 'America/Detroit')
})

test('every timed event is written the way the calendar link reads it', () => {
  for (const event of events.filter((it) => it.time)) {
    assert.match(event.time!, /^\d{1,2}:\d{2} (AM|PM) - \d{1,2}:\d{2} (AM|PM)$/, event.id)
    assert.match(event.date, /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/, event.id)
  }
})
