import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { checkChat, fortnight, hourName, longDay, mixed, slotOf } from '../src/lib/coffeeChats.ts'

type Mail = { to: string; subject: string; body: string; replyTo: string }
type Reply = { ok: boolean; error?: string; fields?: string[]; members?: string[] }

/** Runs google-apps-script.js in UTC against stand-ins. No email is sent. */
function script(members: unknown[][], now = '2027-01-20T12:00:00Z') {
  const tabs: Record<string, unknown[][]> = { 'Coffee chat members': [['Member', 'Email'], ...members] }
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
        if (pattern.startsWith('yyyyMMdd')) return iso.replace(/[-:]|\.\d+/g, '')
        return iso.slice(0, 16)
      },
    },
  })
  vm.runInContext(fs.readFileSync(new URL('../google-apps-script.js', import.meta.url), 'utf8'), context)
  const run = context as unknown as { doGet: (e?: unknown) => Reply; doPost: (e: unknown) => Reply }
  const ask = (entry: object) => run.doPost({ postData: { contents: JSON.stringify({ form: 'coffee', seconds: 9, name: 'Test Student', uniqname: 'student', ...entry }) } })
  return { tabs, mail, failing, run, ask }
}
const member = 'Pat Lee', slot = '2027-01-25T14:00'
const list = [[member, 'pat@example.com'], ['No Address', '']]

test('the site only learns the names of members with an address', () => {
  const { run } = script(list)
  assert.deepEqual(JSON.parse(JSON.stringify(run.doGet({ parameter: { coffee: '1' } }))), { ok: true, members: [member] })
  assert.equal(run.doGet().members, undefined)
})

test('a request sends one email, to the member, and saves one row', () => {
  const { tabs, mail, ask } = script(list)
  assert.equal(ask({ member, slot, topic: 'Consulting' }).ok, true)
  assert.deepEqual(mail.map((m) => [m.to, m.replyTo]), [['pat@example.com', 'student@umich.edu']])
  assert.match(mail[0].body, /Consulting/)
  assert.match(mail[0].body, /dates=20270125T140000Z\/20270125T143000Z&add=student%40umich\.edu/)
  assert.deepEqual([...tabs['Coffee chats'][1].slice(1)], [member, slot, 'Test Student', 'student', 'Consulting'])
})

test('unknown members, bad days and bots send nothing', () => {
  const { mail, ask } = script(list)
  for (const entry of [{ member: 'Someone Else', slot }, { member: 'No Address', slot }, { member, slot: '2027-01-19T14:00' }, { member, slot: '2028-01-19T14:00' }, { member, slot: 'soon' }, { member }])
    assert.equal(ask(entry).ok, false)
  ask({ member, slot, website: 'spam' })
  assert.equal(mail.length, 0)
})

test('inboxes are protected from repeat requests', () => {
  const { mail, ask } = script(list)
  for (let i = 0; i < 5; i++) ask({ member, slot })
  assert.equal(mail.length, 3)
  for (const letter of 'abcdefgh') ask({ member, slot, uniqname: 'other' + letter })
  assert.equal(mail.length, 8)
})

test('nothing is saved when the email fails, and a subject cannot carry headers', () => {
  const { tabs, mail, failing, ask } = script(list)
  failing.to = 'pat@example.com'
  assert.equal(ask({ member, slot }).ok, false)
  assert.equal(tabs['Coffee chats'].length, 1)
  failing.to = ''
  ask({ member, slot, name: 'Test\nBcc: other@example.com' })
  assert.ok(!/[\r\n]/.test(mail[0].subject))
})

test('the calendar uses Ann Arbor days and starts tomorrow', () => {
  // 11 PM on Friday, January 22 in Ann Arbor, already Saturday in UTC.
  const days = fortnight(Date.parse('2027-01-23T04:00:00Z'), 0)
  assert.equal(days[0].day, '2027-01-17')
  assert.equal(days.find((d) => d.open)!.day, '2027-01-23')
  assert.equal(fortnight(Date.parse('2027-01-23T04:00:00Z'), 1)[0].day, '2027-01-31')
  assert.equal(longDay('2027-01-25'), 'Monday, January 25')
  assert.deepEqual([9, 12, 19].map(hourName), ['9 AM', '12 PM', '7 PM'])
  assert.equal(slotOf('2027-01-25', 9), '2027-01-25T09:00')
  assert.deepEqual(Object.keys(checkChat({})), ['name', 'uniqname'])
})

test('the row mixes both groups and keeps everyone', () => {
  const board = Array.from({ length: 9 }, (_, i) => `b${i}`), team = Array.from({ length: 7 }, (_, i) => `t${i}`)
  for (let i = 0; i < 200; i++) {
    const row = mixed(board, team)
    assert.deepEqual([...row].sort(), [...board, ...team])
    assert.equal(new Set(row.slice(0, 6).map((name) => name[0])).size, 2)
  }
})
