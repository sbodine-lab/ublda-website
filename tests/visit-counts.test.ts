import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { countedPage, deviceOf, sourceOf, startsVisit } from '../src/lib/visitCounts.ts'
import { siteForms } from '../src/lib/siteForms.ts'

/** Runs visitor-counts/Code.js against a small stand-in for Google's services. */
function script(viewer = '') {
  const tabs: Record<string, unknown[][]> = {}
  const grid = { rows: 1000 }
  const state = { today: '2026-12-22', viewer }
  const chain: object = new Proxy({}, { get: () => () => chain })
  const sheet = (name: string) => tabs[name] && {
    getLastRow: () => tabs[name].length,
    getMaxRows: () => grid.rows,
    insertRowAfter() { grid.rows++ },
    setFrozenRows() {}, setColumnWidths() {},
    deleteRows: (row: number, count: number) => tabs[name].splice(row - 1, count),
    getRange: (row: number, col: number, height: number, width: number) => {
      if (row + height - 1 > grid.rows) throw new Error('The coordinates of the range are outside the dimensions of the sheet.')
      const range = {
        getValues: () => tabs[name].slice(row - 1, row - 1 + height).map((r) => r.slice(col - 1, col - 1 + width)),
        setNumberFormats: () => range,
        setValues(values: unknown[][]) {
          values.forEach((v, i) => { const r = (tabs[name][row - 1 + i] ??= []); v.forEach((x, j) => { r[col - 1 + j] = x }) })
          return chain
        },
      }
      return range
    },
  }
  const context = vm.createContext({
    console: { error(e: unknown) { throw new Error(String(e)) } }, Logger: { log() {} },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: sheet, insertSheet: (n: string) => { tabs[n] = []; return sheet(n) } }) },
    Session: { getActiveUser: () => ({ getEmail: () => state.viewer }), getEffectiveUser: () => ({ getEmail: () => 'owner@umich.edu' }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { formatDate: () => state.today },
    ContentService: { createTextOutput: (t: string) => t },
  })
  vm.runInContext(fs.readFileSync(new URL('../visitor-counts/Code.js', import.meta.url), 'utf8'), context)
  const api = context as { doPost: (e: unknown) => string; summary: (days: number) => Record<string, unknown>; setup: () => void }
  return { tabs, state, grid, setup: api.setup, summary: (d: number) => JSON.parse(JSON.stringify(api.summary(d))), post: (body: object) => api.doPost({ postData: { contents: JSON.stringify(body) } }), context }
}
const visit = { page: '/', source: 'Google', device: 'Phone' }

test('visits become daily totals with nothing tying them together', () => {
  const s = script('owner@umich.edu')
  s.post(visit); s.post(visit); s.post({ page: '/about' }); s.post({ form: 'contact' })
  assert.deepEqual(s.tabs.Counts.slice(1).map((r) => [...r]), [
    ['2026-12-22', 'page', '/', 2], ['2026-12-22', 'source', 'Google', 2], ['2026-12-22', 'device', 'Phone', 2],
    ['2026-12-22', 'page', '/about', 1], ['2026-12-22', 'form', 'Contact', 1],
  ])
  s.state.today = '2026-12-23'
  s.post(visit)
  assert.equal(s.tabs.Counts.length, 9)
  const report = s.summary(7)
  assert.deepEqual(report.totals, { views: 4, visits: 3, forms: 1 })
  assert.equal(report.previous, null)
  assert.deepEqual((report.daily as { visits: number }[]).map((d) => d.visits), [2, 1])
})

test('compares with the period before only when all of it was counted', () => {
  const s = script('owner@umich.edu')
  for (const day of ['2026-12-08', '2026-12-10', '2026-12-22']) { s.state.today = day; s.post(visit) }
  assert.equal((s.summary(7).previous as { visits: number }).visits, 1)
  assert.equal(s.summary(30).previous, null)
})

test('junk is dropped', () => {
  const s = script()
  for (const body of [{}, { page: '/x?q=1' }, { page: '=1+1' }, { page: 5 }, { form: 'constructor' }, { form: 'nope' }]) s.post(body)
  assert.equal(s.tabs.Counts, undefined)
  s.post({ page: '/', source: '=HYPERLINK()', device: 'Phone', email: 'a@b.co' })
  assert.deepEqual(s.tabs.Counts.slice(1).map((r) => [...r]), [['2026-12-22', 'page', '/', 1]])
  for (let i = 0; i < 200; i++) s.post({ page: `/junk-${i}` })
  assert.equal(s.tabs.Counts.length, 121)
  s.post({ page: '/' })
  assert.equal(s.tabs.Counts[1][3], 2)
})

test('counting goes on when the tab is full', () => {
  const s = script()
  s.grid.rows = 4
  for (const day of ['2026-12-22', '2026-12-23']) { s.state.today = day; s.post(visit) }
  assert.equal(s.tabs.Counts.length, 7)
})

test('totals older than 25 months are deleted', () => {
  const s = script()
  for (const day of ['2024-11-20', '2024-11-22', '2026-12-22']) { s.state.today = day; s.post({ page: '/' }) }
  assert.deepEqual(s.tabs.Counts.slice(1).map((r) => r[0]), ['2024-11-22', '2026-12-22'])
})

test('only the owner and listed U-M people can read the totals', () => {
  for (const viewer of ['', 'student@umich.edu', 'owner@gmail.com', 'owner@umich.edu.example.com']) {
    const s = script(viewer); s.setup()
    assert.throws(() => s.summary(7), /Not allowed/, viewer)
  }
  const s = script('student@umich.edu'); s.setup()
  s.tabs['Who can view'].push(['Student@umich.edu '])
  assert.ok(s.summary(7))
})

test('the page sends labels and never addresses or searches', () => {
  assert.equal(countedPage('/resources/did-you-know'), '/resources')
  assert.equal(countedPage('/consulting/services/strategy'), '/consulting/services/strategy')
  for (const path of ['/admin', '/table', '/unsubscribe', '/someone@example.com', '/consulting/A b']) assert.equal(countedPage(path), null)
  for (const [url, label] of [['', 'Direct or unknown'], ['https://www.google.com/', 'Google'], ['https://www.google.co.uk/', 'Google'], ['https://mail.google.com/', 'Email'], ['https://l.instagram.com/', 'Instagram'], ['https://www.linkedin.com/', 'LinkedIn'], ['https://michiganross.umich.edu/x', 'University of Michigan'], ['https://notlinkedin.com/', 'Another website'], ['android-app://com.linkedin.android/', 'LinkedIn']])
    assert.equal(sourceOf(url), label, url)
  assert.equal(deviceOf(390, true), 'Phone'); assert.equal(deviceOf(820, true), 'Tablet'); assert.equal(deviceOf(900, false), 'Computer')
  assert.equal(startsVisit('', 'ublda.org', 'navigate'), true)
  assert.equal(startsVisit('https://ublda.org/about', 'ublda.org', 'navigate'), false)
  assert.equal(startsVisit('https://www.google.com/', 'ublda.org', 'reload'), false)
})

test('the script knows every label and form the site can send', () => {
  const { context } = script()
  const known = JSON.parse(vm.runInContext('JSON.stringify([SOURCES, DEVICES, Object.keys(FORM_NAMES)])', context)) as string[][]
  const source = fs.readFileSync(new URL('../src/lib/visitCounts.ts', import.meta.url), 'utf8')
  for (const [, label] of source.matchAll(/^ {2}\['([^']+)', \//gm)) assert.ok(known[0].includes(label), label)
  for (const label of ['Direct or unknown', 'Another website']) assert.ok(known[0].includes(label))
  assert.deepEqual(Object.keys(siteForms).filter((id) => !known[2].includes(id)), [])
})
