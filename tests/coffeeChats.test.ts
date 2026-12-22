import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { chatClock, chatDay, chatDays, checkChat } from '../src/lib/coffeeChats.ts'

type Mail = { to: string; subject: string; body: string; replyTo: string }
type Reply = { ok: boolean; error?: string; fields?: string[]; times?: { member: string; slot: string; place: string }[] }

/** Runs google-apps-script.js in UTC against stand-ins. No email is sent. */
function script(windows: unknown[][], now = '2027-01-20T12:00:00Z') {
  const tabs: Record<string, unknown[][]> = { 'Coffee chat times': [['Member', 'Email', 'Date', 'From', 'To', 'Place'], ...windows] }
  const mail: Mail[] = []
  const failing = { to: '' }
  class Clock extends Date {
    constructor(...args: [] | [string | number]) { super(...((args.length ? args : [now]) as [string])) }
    static now() { return Date.parse(now) }
    static [Symbol.hasInstance](value: unknown) { return Object.prototype.toString.call(value) === '[object Date]' }
  }
  const sheet = (name: string) => tabs[name] && {
    getLastRow: () => tabs[name].length, setFrozenRows() {}, setColumnWidths() {},
    getRange: (row: number, _column: number, count: number) => {
      const range = {
        getValues: () => tabs[name].slice(row - 1, row - 1 + count),
        setValues(values: unknown[][]) { values.forEach((v, i) => { tabs[name][row - 1 + i] = v }); return range },
        setFontWeight: () => range, setBackground: () => range, setFontColor: () => range,
      }
      return range
    },
  }
  const context = vm.createContext({
    console: { error() {} }, Date: Clock, Logger: { log() {} },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSpreadsheetTimeZone: () => 'UTC', getSheetByName: sheet, insertSheet: (n: string) => { tabs[n] = []; return sheet(n) } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    MailApp: { sendEmail: (m: Mail) => { if (m.to === failing.to) throw new Error('refused'); mail.push(m) } },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t: string) => ({ setMimeType: () => JSON.parse(t) }) },
    Utilities: {
      parseDate: (slot: string) => new Clock(`${slot}:00Z`),
      formatDate(date: Date, _zone: string, pattern: string) {
        const iso = date.toISOString()
        if (pattern === 'yyyy-MM-dd') return iso.slice(0, 10)
        if (pattern === 'H:mm') return String(Number(iso.slice(11, 13))) + iso.slice(13, 16)
        if (pattern.startsWith('yyyyMMdd')) return iso.replace(/[-:]|\.\d+/g, '')
        return iso.slice(0, 16)
      },
    },
  })
  vm.runInContext(fs.readFileSync(new URL('../google-apps-script.js', import.meta.url), 'utf8'), context)
  const run = context as unknown as { doGet: (e?: unknown) => Reply; doPost: (e: unknown) => Reply }
  const open = () => run.doGet({ parameter: { coffee: '1' } })
  const ask = (entry: object) => run.doPost({ postData: { contents: JSON.stringify({ form: 'coffee', seconds: 9, name: 'Test Student', uniqname: 'student', ...entry }) } })
  return { tabs, mail, failing, run, open, ask }
}
const day = new Date('2027-01-25T00:00:00Z')
const clock = (time: string) => new Date(`1899-12-30T${time}:00Z`)
const window = ['Pat Lee', 'pat@example.com', day, clock('14:00'), clock('15:10'), 'M36']
const slot = '2027-01-25T14:20'

test('a free window becomes 20 minute times and no address is public', () => {
  const { open, run } = script([window])
  assert.deepEqual(open().times!.map((t) => t.slot.slice(11)), ['14:00', '14:20', '14:40'])
  assert.ok(!JSON.stringify(open()).includes('@'))
  assert.equal(run.doGet().times, undefined)
})

test('typed times work and rows that cannot be read are skipped', () => {
  const row = (from: unknown, to: unknown, date: unknown = day, email = 'pat@example.com') => ['Pat Lee', email, date, from, to, '']
  assert.deepEqual(script([row('2pm', '2:40 PM')]).open().times!.map((t) => t.slot.slice(11)), ['14:00', '14:20'])
  assert.deepEqual(script([row('12pm', '12:20pm')]).open().times!.map((t) => t.slot.slice(11)), ['12:00'])
  assert.deepEqual(script([row('2', '3'), row('2pm', '3pm', 'Monday'), row('2pm', '3pm', day, ''), row('3pm', '2pm')]).open().times, [])
})

test('times that are close or past are hidden', () => {
  assert.equal(script([window], '2027-01-25T02:30:00Z').open().times!.length, 1)
  assert.equal(script([window], '2027-01-26T02:30:00Z').open().times!.length, 0)
})

test('a request emails the member and the student and closes the time', () => {
  const { tabs, mail, open, ask } = script([window])
  assert.equal(ask({ member: 'Pat Lee', slot, topic: 'Consulting' }).ok, true)
  assert.deepEqual(mail.map((m) => [m.to, m.replyTo]), [['pat@example.com', 'student@umich.edu'], ['student@umich.edu', 'pat@example.com']])
  assert.match(mail[0].body, /Consulting/)
  assert.match(mail[0].body, /dates=20270125T142000Z\/20270125T144000Z&location=M36&add=student%40umich\.edu/)
  assert.deepEqual([...tabs['Coffee chats'][1].slice(1)], ['Pat Lee', slot, 'M36', 'Test Student', 'student', 'Consulting'])
  assert.ok(!open().times!.some((t) => t.slot === slot))
  assert.deepEqual(ask({ member: 'Pat Lee', slot, uniqname: 'other' }).fields, ['slot'])
  assert.equal(mail.length, 2)
})

test('invented times, bots and a third chat send nothing', () => {
  const { mail, ask } = script([window])
  assert.equal(ask({ member: 'Pat Lee', slot: '2027-01-25T20:00' }).ok, false)
  assert.equal(ask({ member: 'Someone Else', slot }).ok, false)
  ask({ member: 'Pat Lee', slot, website: 'spam' })
  assert.equal(mail.length, 0)
  ask({ member: 'Pat Lee', slot })
  ask({ member: 'Pat Lee', slot: '2027-01-25T14:00' })
  assert.equal(ask({ member: 'Pat Lee', slot: '2027-01-25T14:40' }).ok, false)
  assert.equal(mail.length, 4)
})

test('nothing is booked when the member cannot be emailed', () => {
  const { tabs, failing, open, ask } = script([window])
  failing.to = 'pat@example.com'
  assert.equal(ask({ member: 'Pat Lee', slot }).ok, false)
  assert.equal(tabs['Coffee chats'].length, 1)
  assert.equal(open().times!.length, 3)
})

test('the page shows Ann Arbor time in any time zone and groups by day', () => {
  assert.equal(chatDay(slot), 'Monday, January 25')
  assert.equal(chatClock(slot), '2:20 PM')
  const time = (s: string, place = '') => ({ member: 'Pat Lee', slot: s, place })
  assert.deepEqual(chatDays([time(slot), time('2027-01-25T14:40'), time('2027-01-26T14:00')]).map((d) => d.times.length), [2, 1])
  assert.deepEqual(Object.keys(checkChat({})), ['name', 'uniqname'])
})
