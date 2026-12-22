import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { atMichigan, figure, mosaic, pick, picks, programs, sums, thisWeek, weekDates } from '../src/features/equator/opportunityPicks.ts'
import {
  allOpportunities, applyBy, byDate, calendarDates, calendarFile, closingSoon, countdown, current, daysUntil, eventDates, fields, forDisabled, forEveryone, inPerson, niches,
  notOpen, oldTypes, opportunities, readSaved, types, whoLabel, writeSaved, type Opportunity,
} from '../src/features/equator/opportunityList.ts'

const now = new Date(2026, 11, 21, 21, 0)
const entry = (o: Partial<Opportunity>) =>
  ({ id: 'x', name: 'X', type: 'Startup programs', fields: [], summary: '', when: '', url: 'https://example.org', checked: '2026-12-21', ...o }) as Opportunity
// Listings change every week, so behavior is tested on fixed examples and only
// the rules every listing must meet run over the real file.
const seminar = entry({ id: 'seminar', name: 'Washington Seminar', type: 'Events', starts: '2027-02-01', ends: '2027-02-04', deadline: '2027-02-01', place: 'Washington, DC' })
const policy = entry({ id: 'policy', name: 'Policy Seminar 2027', type: 'Events', starts: '2027-04-12', ends: '2027-04-14', deadline: '2027-03-12', place: 'Washington, DC' })
const contest = entry({ id: 'contest', starts: '2027-03-30', ends: '2027-04-04' })
const season = entry({ id: 'season', type: 'Events', starts: '2028-08-15', ends: '2028-08-27', dates: 'Summer 2028', place: 'Los Angeles' })
const samples = [policy, season, seminar, contest]

test('entries have unique ids, a known type and fields and dates that make sense', () => {
  assert.equal(new Set(allOpportunities.map(o => o.id)).size, allOpportunities.length)
  for (const o of allOpportunities) {
    assert.ok(types.includes(o.type), o.id)
    assert.ok(o.fields.every(f => fields.includes(f)) && new Set(o.fields).size === o.fields.length, o.id)
    for (const d of [o.deadline, o.starts, o.ends, o.opens]) if (d) assert.match(d, /^\d{4}-\d{2}-\d{2}$/, o.id)
    if (o.starts && o.ends) assert.ok(o.ends >= o.starts, o.id)
  }
})

test('every field and type has enough behind it to be worth a button', () => {
  for (const f of fields) assert.ok(allOpportunities.filter(o => o.fields.includes(f)).length >= 4, f)
  for (const t of types) assert.ok(allOpportunities.some(o => o.type === t), t)
  for (const t of Object.values(oldTypes)) assert.ok(types.includes(t), t)
})

test('every photo keeps its credit, licence and source and exists on disk', () => {
  for (const o of allOpportunities) {
    if (!o.photo) continue
    const { src, alt, credit, license, licenseUrl, url } = o.photo
    for (const v of [alt, credit, license, licenseUrl, url]) assert.ok(v, o.id)
    assert.ok(existsSync(path.join(process.cwd(), 'public', src)), src)
  }
})

test('every logo exists on disk with its shape, and every career has its accessibility work', () => {
  for (const o of allOpportunities) {
    if (!o.logo) continue
    assert.ok(existsSync(path.join(process.cwd(), 'public', o.logo)), o.logo)
    assert.ok(o.logoRatio && o.logoRatio > 0.5, o.id)
  }
  assert.deepEqual(niches.map(n => n.field), fields)
  for (const n of niches) assert.equal(n.work.length, 3, n.field)
})

test('eligibility is stated for every listing', () => {
  for (const o of allOpportunities) {
    // An event may not have posted who can attend yet. The page says so.
    assert.ok(o.open || o.type === 'Events', o.id)
    assert.ok(!(forEveryone(o) && forDisabled(o)), o.id)
    if (o.open === 'Specific disability') assert.ok(o.only, o.id)
    if (o.only) assert.ok(forDisabled(o), o.id)
    if (o.general) assert.ok(forEveryone(o), o.id)
  }
  assert.equal(whoLabel(entry({ open: 'Disabled students' })), 'For people with disabilities')
  assert.equal(whoLabel(entry({ open: 'Specific disability', only: 'legally blind students' })), 'For legally blind students')
  assert.equal(whoLabel(entry({ open: 'Everyone' })), 'No disability required')
})

// Listings come and go every week, so a pick may name one that has been removed.
test('featured picks fit their section and never sit in two tiles', () => {
  const inTiles = picks.mosaic.flatMap(t => t.ids)
  assert.equal(new Set(inTiles).size, inTiles.length)
  const live = (ids: string[]) => opportunities.filter(o => ids.includes(o.id))
  for (const t of picks.mosaic) for (const o of live(t.ids)) {
    assert.ok(forEveryone(o) && !o.general, o.id)
    if (t.look === 'photo') assert.ok(o.photo, o.id)
    if (['logo', 'tint', 'wide'].includes(t.look)) assert.ok(!o.logoDark, o.id)
    if (t.look === 'sum') assert.ok(t.big?.[o.id] || figure(o), o.id)
  }
  for (const o of live(picks.atMichigan)) assert.ok(o.michigan, o.id)
  for (const o of live(picks.sums.everyone.map(r => r[0]))) assert.ok(forEveryone(o), o.id)
  for (const o of live([...picks.programs, ...picks.sums.disability.map(r => r[0])])) assert.ok(forDisabled(o), o.id)
})

test('the opening view turns over weekly and refills when picks run out', () => {
  const three = ['a', 'b', 'c'].map(id => entry({ id, when: 'Rolling' }))
  assert.deepEqual([0, 7, 14].map(d => thisWeek(three, new Date(2026, 11, 21 + d))!.id), ['a', 'b', 'c'])
  assert.deepEqual(pick(['no-such-listing'], now), [])
  const saved = structuredClone(picks)
  try {
    for (const t of picks.mosaic) t.ids = ['gone']
    picks.atMichigan = ['gone', 'gone-2']
    picks.programs = ['gone', 'gone-2']
    picks.sums = { everyone: [['gone', '$1']], disability: [['gone', '$1']] }
    const tiles = mosaic(now)
    assert.ok(tiles.length >= 5)
    assert.equal(new Set(tiles.map(t => t.o.id)).size, tiles.length)
    for (const { o } of tiles) assert.ok(forEveryone(o) && !o.general, o.id)
    assert.ok(atMichigan(now).length === 2 && atMichigan(now).every(o => o.michigan))
    assert.ok(programs(now).length === 2 && programs(now).every(forDisabled))
    assert.ok(sums('everyone', now).every(r => forEveryone(r.o) && r.sum.includes('$')))
    assert.ok(sums('disability', now).every(r => forDisabled(r.o) && r.sum.includes('$')))
  } finally {
    Object.assign(picks, saved)
  }
})

test('the featured week runs Monday to Sunday and changes with the picks', () => {
  const at = (month: number, day: number, hour = 12) => weekDates(new Date(month === 11 ? 2026 : 2027, month, day, hour))
  assert.equal(at(11, 21, 0), 'Dec 21 to 27')
  assert.equal(at(11, 27, 23), 'Dec 21 to 27')
  assert.equal(at(11, 28, 0), 'Dec 28 to Jan 3')
  assert.equal(at(0, 4, 0), 'Jan 4 to 10')
  assert.equal(at(2, 14, 23), 'Mar 8 to 14')
  assert.equal(at(2, 15, 0), 'Mar 15 to 21')
})

test('a figure is only taken from a single plain amount', () => {
  const of = (pay: string) => figure(entry({ pay }))
  assert.equal(of('$4,000 stipend'), '$4,000')
  assert.equal(of('Up to $10,000'), 'Up to|$10,000')
  assert.equal(of('$20 an hour'), 'Per hour|$20')
  for (const pay of ['$1,000 to $10,000', '$1,000 or $2,500', '$8,000+ in prizes', 'Several of $1,000 or more']) assert.equal(of(pay), undefined, pay)
})

test('the in-person list runs in date order and drops events once they end', () => {
  const shelf = inPerson(now, samples)
  assert.equal(shelf[0].id, 'seminar')
  assert.deepEqual(shelf.map(o => o.starts), shelf.map(o => o.starts).sort())
  assert.ok(inPerson(new Date(2027, 1, 4, 20), samples).some(o => o.id === 'seminar'))
  assert.ok(!inPerson(new Date(2027, 1, 5), samples).some(o => o.id === 'seminar'))
})

test('days are counted by calendar day', () => {
  assert.equal(daysUntil('2027-01-15', now), 25)
  assert.equal(countdown('2026-12-21', now), 'Due today')
  assert.equal(countdown('2026-12-22', now), 'Due tomorrow')
  assert.equal(countdown('2026-12-20', now), '')
})

test('an event start is not treated as an application deadline', () => {
  assert.equal(applyBy(seminar), undefined)
  assert.equal(applyBy(policy), '2027-03-12')
  assert.ok(closingSoon(now, samples).every(o => o.deadline !== o.starts))
  assert.equal(eventDates(seminar), 'Feb 1 to 4')
  assert.equal(eventDates(contest), 'Mar 30 to Apr 4')
})

test('open status follows the published opening and closing dates', () => {
  const debut = entry({ when: 'Opens Jan 4, due Jun 4, 2027', opens: '2027-01-04', deadline: '2027-06-04' })
  assert.equal(notOpen(debut, now), true)
  assert.equal(notOpen(debut, new Date(2027, 0, 4)), false)
  assert.equal(notOpen(debut, new Date(2027, 5, 5)), true)
  assert.equal(notOpen(entry({ when: 'Rolling' }), now), false)
  assert.equal(notOpen(entry({ when: '2027 dates not posted' }), now), true)
})

test('lists read soonest first, then rolling, then not open yet', () => {
  const list = [
    entry({ id: 'later', when: 'Opens fall 2027' }), entry({ id: 'rolling', when: 'Rolling' }),
    entry({ id: 'feb', deadline: '2027-02-01' }), entry({ id: 'jan', deadline: '2027-01-15' }),
  ]
  assert.deepEqual(list.sort(byDate(now)).map(o => o.id), ['jan', 'feb', 'rolling', 'later'])
})

test('calendar files hold all-day events with safe line lengths', () => {
  const file = calendarFile([seminar, policy], now)
  assert.equal(file.match(/BEGIN:VEVENT/g)?.length, 3)
  assert.match(file, /DTSTART;VALUE=DATE:20270201\r\nDTEND;VALUE=DATE:20270205/)
  assert.match(file, /SUMMARY:Deadline: Policy Seminar 2027/)
  assert.match(file, /LOCATION:Washington\\, DC/)
  assert.ok(file.endsWith('END:VCALENDAR\r\n'))
  for (const line of calendarFile(allOpportunities, now).split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line)
  assert.deepEqual(calendarDates(season, now), [])
})

test('the shortlist survives blocked or damaged storage', () => {
  const g = globalThis as { localStorage?: unknown }
  const before = Object.getOwnPropertyDescriptor(g, 'localStorage')
  const use = (value: unknown) => Object.defineProperty(g, 'localStorage', { value, configurable: true })
  const store: Record<string, string> = {}
  use({ getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v } })
  writeSaved([opportunities[0].id, 'no-longer-listed'])
  assert.deepEqual(readSaved(), [opportunities[0].id])
  use({ getItem: () => '{broken' })
  assert.deepEqual(readSaved(), [])
  use({ getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
  assert.deepEqual(readSaved(), [])
  assert.doesNotThrow(() => writeSaved(['x']))
  if (before) Object.defineProperty(g, 'localStorage', before)
  else delete g.localStorage
})

test('a listing leaves the page a week after its deadline or last day', () => {
  const on = (o: Partial<Opportunity>, day: number) => current([entry(o)], new Date(2027, 0, day)).length === 1
  assert.ok(on({ deadline: '2027-01-15' }, 15) && on({ deadline: '2027-01-15' }, 22) && !on({ deadline: '2027-01-15' }, 23))
  assert.ok(on({ starts: '2027-01-10', ends: '2027-01-12' }, 19) && !on({ starts: '2027-01-10', ends: '2027-01-12' }, 20))
  assert.ok(on({ when: 'Rolling' }, 31))
})
