import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { atMichigan, feature, figure, hands, mosaic, pick, picks, programs, sums, weekDates } from '../src/features/equator/opportunityPicks.ts'
import { keepTurn, nextTurn, TURNS } from '../src/features/equator/catalogTurn.ts'
import { wordsOf } from '../src/features/equator/opportunityWords.ts'
import { matcher, searchable } from '../src/features/equator/search.ts'
import { daysUntil, today } from '../src/features/equator/calendarDay.ts'
import {
  allOpportunities, applyBy, beyondFrame, byDate, calendarDates, calendarFile, closingSoon, countdown, current, eventDates, fields, forDisabled, forEveryone, inPerson, niches,
  nextDate, notOpen, oldTypes, opportunities, passed, photoFiles, readSaved, types, whenLabel, whoLabel, writeSaved, type Opportunity,
} from '../src/features/equator/opportunityList.ts'

/** A time in Ann Arbor, whatever clock this machine keeps. */
const at = (day: string, time = '12:00') => new Date(`${day}T${time}:00${day.slice(5) >= '03-14' && day.slice(5) < '11-07' ? '-04:00' : '-05:00'}`)
const now = at('2026-12-21', '21:00')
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

/** Width and height read from the file itself. */
function webpSize(file: string) {
  const b = readFileSync(file), kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
  const bits = b.readUInt32LE(21) // VP8L
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]
}

test('every photo is large enough for a sharp screen and keeps its credit, licence and source', () => {
  const folder = path.join(process.cwd(), 'public/opportunities/photos')
  for (const o of allOpportunities) {
    if (!o.photo) continue
    const { src, width, height, alt, credit, license, licenseUrl, url } = o.photo
    for (const v of [alt, credit, license, licenseUrl, url]) assert.ok(v, o.id)
    assert.ok(src.startsWith(`/opportunities/photos/${o.id}-`) && src.endsWith(`-${width}.webp`), `${o.id}: make the photo with scripts/opportunities/photo.py`)
    // The featured tile is about 1,000 px wide on a laptop and a sharp screen draws two pixels for each one.
    assert.ok(width >= 2400 && height >= 1300, `${o.id}: the photo is ${width} by ${height}. It needs 2400 by 1300, or remove it`)
    for (const [file, w] of photoFiles(o.photo)) {
      const name = path.basename(file)
      assert.ok(existsSync(path.join(folder, name)), file)
      const [across, down] = webpSize(path.join(folder, name))
      assert.ok(across === w && Math.abs(down - (w * height) / width) <= 1, `${file} is ${across} by ${down}`)
    }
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

test('each visit shows other picks from the same week, and each section keeps its rules', () => {
  const week = hands(now), inWeek = week.flat().map(o => o.id)
  assert.equal(new Set(inWeek).size, inWeek.length)
  assert.notDeepEqual(hands(at('2026-12-28')).flat().map(o => o.id), inWeek)
  assert.deepEqual(hands(at('2026-12-27')).flat().map(o => o.id), inWeek)
  const shown = new Set<string>()
  for (let turn = 0; turn < 6; turn++) {
    const tiles = mosaic(now, turn)
    assert.equal(new Set(tiles.map(t => t.o.id)).size, tiles.length)
    tiles.forEach(({ look, o }) => {
      shown.add(o.id)
      assert.ok(inWeek.includes(o.id) && forEveryone(o) && !o.general, o.id)
      if (look === 'photo') assert.ok(o.photo, o.id)
      if (['logo', 'tint', 'wide'].includes(look)) assert.ok(!o.logoDark, o.id)
    })
    assert.notDeepEqual(mosaic(now, turn + 1).map(t => t.o.id), tiles.map(t => t.o.id))
    assert.ok(atMichigan(now, turn).every(o => o.michigan))
    assert.ok(programs(now, turn).every(forDisabled))
    assert.ok(sums('everyone', now, turn).every(r => forEveryone(r.o)) && sums('disability', now, turn).every(r => forDisabled(r.o)))
    for (const list of [atMichigan(now, turn), programs(now, turn), sums('disability', now, turn).map(r => r.o)]) assert.equal(new Set(list).size, list.length)
  }
  assert.equal(shown.size, inWeek.length)
})

test('the photo beside Go in person is never the one in the mosaic', () => {
  for (let week = 0; week < 26; week++) for (let turn = 0; turn < 12; turn++) {
    const { tiles, lead } = feature(turn, new Date(now.getTime() + week * 604_800_000))
    if (lead) assert.ok(!tiles.some(t => t.look === 'photo' && t.o === lead), `${lead.id}, week ${week}, turn ${turn}`)
  }
})

test('a closed program is not featured for its pay or its employer while enough others are open', () => {
  const shut = (o: Opportunity, t: Date) => notOpen(o, t) && !nextDate(o, t)
  const saved = structuredClone(picks)
  const open = opportunities.filter(o => forDisabled(o) && !shut(o, now) && figure(o)).slice(0, 2)
  const closed = opportunities.find(o => forDisabled(o) && shut(o, now) && !passed(o, now) && figure(o))
  if (!closed || open.length < 2) return // The listings of the day have no such case.
  try {
    picks.sums.disability = [[closed.id, '$1'], [open[0].id, '$2']]
    for (let turn = 0; turn < 6; turn++) assert.ok(!sums('disability', now, turn).some(r => r.o === closed))
  } finally {
    Object.assign(picks, saved)
  }
})

test('every visit to the opening view moves on, and coming back does not', () => {
  const g = globalThis as { sessionStorage?: unknown }
  const store: Record<string, string> = {}
  let visit = 'navigate'
  Object.defineProperty(g, 'sessionStorage', { configurable: true, value: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v } } })
  const entries = performance.getEntriesByType
  performance.getEntriesByType = () => [{ type: visit }] as unknown as PerformanceEntryList
  try {
    const first = nextTurn()
    assert.ok(first >= 0 && first < TURNS)
    keepTurn(TURNS - 1)
    assert.equal(nextTurn(), 0)
    keepTurn(20)
    assert.notEqual(nextTurn(), 20)
    visit = 'back_forward'
    assert.equal(nextTurn(), 20)
    Object.defineProperty(g, 'sessionStorage', { configurable: true, get: () => { throw new Error('blocked') } })
    keepTurn(3)
    assert.ok(nextTurn() < TURNS)
  } finally {
    performance.getEntriesByType = entries
    delete g.sessionStorage
  }
})

test('a photo is asked for at the width it is drawn, with what its frame crops', () => {
  assert.equal(beyondFrame({ width: 3000, height: 2000 }), 1)
  assert.equal(beyondFrame({ width: 3200, height: 1800 }).toFixed(3), '1.185')
  assert.equal(beyondFrame({ width: 3000, height: 2000 }, 1.14), 1.14)
  assert.equal(beyondFrame({ width: 2000, height: 3000 }, 1.14), 1)
})

test('the opening view refills when picks run out', () => {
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
  assert.equal(weekDates(at('2026-12-21', '00:00')), 'Dec 21 to 27')
  assert.equal(weekDates(at('2026-12-27', '23:59')), 'Dec 21 to 27')
  assert.equal(weekDates(at('2026-12-28', '00:00')), 'Dec 28 to Jan 3')
  assert.equal(weekDates(at('2027-01-04', '00:00')), 'Jan 4 to 10')
  assert.equal(weekDates(at('2027-03-14', '23:59')), 'Mar 8 to 14')
  assert.equal(weekDates(at('2027-03-15', '00:00')), 'Mar 15 to 21')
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
  assert.ok(inPerson(at('2027-02-04', '20:00'), samples).some(o => o.id === 'seminar'))
  assert.ok(!inPerson(at('2027-02-05', '00:00'), samples).some(o => o.id === 'seminar'))
})

test('days are counted by calendar day', () => {
  assert.equal(daysUntil('2027-01-15', now), 25)
  assert.equal(countdown('2026-12-21', now), 'Due today')
  assert.equal(countdown('2026-12-22', now), 'Due tomorrow')
  assert.equal(countdown('2026-12-20', now), '')
})

test('the day turns at midnight in Ann Arbor, not at midnight for the reader', () => {
  assert.equal(today(at('2027-01-15', '23:59')), '2027-01-15')
  assert.equal(today(at('2027-01-16', '00:00')), '2027-01-16')
  assert.equal(today(at('2027-07-01', '00:00')), '2027-07-01')
  // Already Saturday morning in Seoul and still Friday evening in California.
  assert.equal(countdown('2027-01-15', new Date('2027-01-16T09:00:00+09:00')), 'Due today')
  assert.equal(countdown('2027-01-15', new Date('2027-01-15T22:00:00-08:00')), '')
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
  assert.equal(notOpen(debut, at('2027-01-04')), false)
  assert.equal(notOpen(debut, at('2027-06-05')), true)
  assert.equal(notOpen(entry({ when: 'Rolling' }), now), false)
  assert.equal(notOpen(entry({ when: '2027 dates not posted' }), now), true)
  assert.equal(notOpen(entry({ when: 'Nov 4, 2027; registration not open yet', starts: '2027-11-04' }), now), true)
  assert.equal(nextDate(debut, now), 'Opens Jan 4')
  assert.equal(nextDate(debut, at('2027-01-04')), 'Apply by Jun 4')
})

test('a date line stops saying what is no longer true', () => {
  const on = (o: Partial<Opportunity>, day: string) => [whenLabel(entry(o), at(day)), notOpen(entry(o), at(day))]
  const words = { when: 'Open now, closes April 2027' }
  assert.deepEqual(on(words, '2027-04-30'), ['Open now, closes April 2027', false])
  assert.deepEqual(on(words, '2027-05-01'), ['See the program page for dates', true])
  const range = { when: 'Campus rounds Jan 27 to Feb 19, 2027' }
  assert.deepEqual(on(range, '2027-02-19'), ['Campus rounds Jan 27 to Feb 19, 2027', false])
  assert.deepEqual(on(range, '2027-02-20'), ['See the program page for dates', true])
  assert.deepEqual(on({ when: 'Rolling; next cohort January 2027' }, '2027-02-01'), ['Rolling', false])
  assert.deepEqual(on({ when: 'Summer 2027 closed; applications open each fall' }, '2027-09-01'), ['Applications open each fall', true])
  const spring = { when: 'Opens Jan 1, due April 2027' }
  assert.deepEqual(on(spring, '2026-12-31'), ['Opens Jan 1, due April 2027', true])
  assert.deepEqual(on(spring, '2027-01-01'), ['Open now, due April 2027', false])
  const opening = { when: 'Applications open Jan 4; Lab runs May to September 2027', opens: '2027-01-04' }
  assert.deepEqual(on(opening, '2027-01-04'), ['Open now; Lab runs May to September 2027', false])
  assert.deepEqual(on(opening, '2027-06-01'), ['Lab runs May to September 2027', true])
  assert.deepEqual(on({ when: 'Apply by Jan 15, 2027', deadline: '2027-01-15' }, '2027-01-16'), ['Closed Jan 15', true])
  assert.deepEqual(on({ when: 'Mar 8 to 12, 2027', starts: '2027-03-08', ends: '2027-03-12' }, '2027-03-13'), ['Ended Mar 12', true])
  assert.deepEqual(on({ type: 'Reading', when: 'Published Sept 2024' }, '2027-03-13'), ['Published Sept 2024', false])
})

test('one round closing does not close another that takes applications all year', () => {
  const two = entry({ when: 'First group by Jan 29, 2027; the rest rolling', deadline: '2027-01-29' })
  assert.equal(notOpen(two, at('2027-02-20')), false)
  assert.equal(whenLabel(two, at('2027-02-20')), 'The rest rolling')
  assert.equal(current([two], at('2027-02-20')).length, 1)
  assert.deepEqual(closingSoon(at('2027-02-20'), [two]), [])
})

test('nothing reads as open once its last date has gone, through 2027', () => {
  for (let t = at('2026-12-21').getTime(); t < at('2028-02-01').getTime(); t += 86_400_000) {
    const now = new Date(t)
    for (const o of current(allOpportunities, now)) {
      const last = [applyBy(o), o.starts && (o.ends ?? o.starts)].filter(d => d !== undefined).sort()[0]
      if (last && !/rolling/i.test(o.when) && daysUntil(last, now) < 0) assert.ok(notOpen(o, now), `${o.id} on ${today(now)}`)
      const label = whenLabel(o, now)
      assert.ok(label && !/^[;,.\s]/.test(label), `${o.id} on ${today(now)}: "${label}"`)
    }
  }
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
  const ids = opportunities.slice(0, 2).map(o => o.id)
  writeSaved(ids)
  assert.deepEqual(readSaved(), ids)
  use({ getItem: () => '[]', setItem: () => { throw new Error('quota exceeded') } })
  writeSaved(ids.slice(1))
  assert.deepEqual(readSaved(), ids.slice(1))
  use({ getItem: () => '[]', setItem: () => {} })
  writeSaved([])
  assert.deepEqual(readSaved(), [])
  if (before) Object.defineProperty(g, 'localStorage', before)
  else delete g.localStorage
})

test('a listing leaves the page a week after its deadline or last day', () => {
  const on = (o: Partial<Opportunity>, day: number) => current([entry(o)], at(`2027-01-${day}`)).length === 1
  assert.ok(on({ deadline: '2027-01-15' }, 15) && on({ deadline: '2027-01-15' }, 22) && !on({ deadline: '2027-01-15' }, 23))
  assert.ok(on({ starts: '2027-01-10', ends: '2027-01-12' }, 19) && !on({ starts: '2027-01-10', ends: '2027-01-12' }, 20))
  assert.ok(on({ when: 'Rolling' }, 31))
})

test('a search finds a listing however a word is written', () => {
  const finds = (query: string, text: string) => matcher(query)!(searchable(text))
  for (const [typed, text] of [
    ['banks', 'Internships in finance'], ['non-profit', 'A nonprofit in Washington'], ['neurodiverse', 'For neurodivergent people'],
    ['next gen', 'NextGen Leaders'], ['limeconnect', 'Lime Connect Fellowship'], ['health care', 'Healthcare internships'], ['bba', 'For undergraduates'],
  ]) assert.ok(finds(typed, text), typed)
  assert.ok(!finds('health care', 'Student health'))
})

test('the general words for money and disability find scholarships', () => {
  const found = (q: string) => opportunities.filter(o => matcher(q)!(wordsOf(o).all))
  const aid = opportunities.filter(o => o.type === 'Scholarships and grants' && forDisabled(o))
  for (const q of ['financial aid', 'scholarships for disabled students', 'scholarships for students with disabilities']) {
    const hits = found(q)
    assert.ok(aid.filter(o => hits.includes(o)).length > aid.length * 0.8, `${q}: ${hits.length}`)
  }
})
