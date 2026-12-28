import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { applicationsLine, checkForm, initials, nameWords, sendForm, siteForms, tidy, toColumns, uniqnameProblem, CONSULTING_APPLICATIONS_OPEN, CONTACT_TOPICS, FORM_ENDPOINT, PARTNER_WAYS, type SiteFormId } from '../src/lib/siteForms.ts'
import { MEET_THE_CLUBS, RUSH } from '../src/lib/recruiting.ts'

/** Runs google-apps-script.js against a small stand-in for Google's services. */
function script() {
  const tabs: Record<string, unknown[][]> = {}
  const mail: { to: string; subject: string; body: string; replyTo?: string }[] = []
  const cache: Record<string, string> = {}
  const rows: Record<string, number> = {}
  const google = { locked: false, refuseReplyTo: false, log: [] as string[] }
  const sheet = (name: string) => tabs[name] && {
    getLastRow: () => tabs[name].length,
    getMaxRows: () => rows[name],
    insertRowAfter() { rows[name]++ },
    setFrozenRows() {},
    setColumnWidths() {},
    getRange: (row: number) => {
      if (row > rows[name]) throw new Error('The coordinates of the range are outside the dimensions of the sheet.')
      const range = {
        setValues(values: unknown[][]) { values.forEach((v, i) => { tabs[name][row - 1 + i] = v }); return range },
        setFontWeight: () => range, setBackground: () => range, setFontColor: () => range,
      }
      return range
    },
  }
  const context = vm.createContext({
    console: { error: (e: unknown) => google.log.push(String(e)) }, Date, Logger: { log() {} },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: sheet, insertSheet: (n: string) => { tabs[n] = []; rows[n] = 1000; return sheet(n) }, getUrl: () => 'sheet' }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !google.locked, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache[k], put: (k: string, v: string) => { cache[k] = v } }) },
    Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (kind: string, text: string) => createHash(kind).update(text).digest(), base64Encode: (bytes: Buffer) => bytes.toString('base64') },
    MailApp: { sendEmail: (m: (typeof mail)[number]) => { if (google.refuseReplyTo && m.replyTo) throw new Error(`Invalid email: ${m.replyTo}`); mail.push(m) } },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t: string) => ({ setMimeType: () => JSON.parse(t) }) },
  })
  vm.runInContext(fs.readFileSync(new URL('../google-apps-script.js', import.meta.url), 'utf8'), context)
  const api = context as { doPost: (e: unknown) => { ok: boolean; error?: string; fields?: string[] }; doGet: () => { ok?: boolean; service?: string } }
  const postRaw = (contents: string) => api.doPost({ postData: { contents } })
  const post = (entry: object) => postRaw(JSON.stringify({ seconds: 9, ...entry }))
  const forms = JSON.parse(vm.runInContext('JSON.stringify(FORMS)', context)) as Record<string, { tab: string; fields: string[]; required: string[] }>
  const limits = JSON.parse(vm.runInContext('JSON.stringify(LIMITS)', context)) as Record<string, number>
  return { tabs, mail, post, postRaw, get: api.doGet, forms, limits, google, rows }
}

const answers: Record<string, string> = {
  name: 'Test Person', uniqname: 'testers', email: 'person@example.com', year: 'Junior', major: 'Economics',
  organization: 'Example', way: PARTNER_WAYS[0], topic: CONTACT_TOPICS[0], message: 'Hello',
}
const filled = (id: SiteFormId) => Object.fromEntries(siteForms[id].fields.filter((f) => f.required).map((f) => [f.name, answers[f.name] ?? 'Answer']))

test('every question on the site has a column in the Sheet and the same required fields', () => {
  const { forms } = script()
  for (const id of Object.keys(siteForms) as SiteFormId[]) {
    const names = siteForms[id].fields.map((f) => f.column ?? f.name)
    assert.deepEqual(names.filter((n) => !forms[id].fields.includes(n)), [], id)
    assert.deepEqual(forms[id].required.filter((n) => !siteForms[id].fields.find((f) => (f.column ?? f.name) === n)?.required), [], id)
  }
})

test('a complete entry passes the page check and becomes one row', () => {
  const { tabs, mail, post, forms } = script()
  for (const id of Object.keys(siteForms) as SiteFormId[]) {
    assert.deepEqual(checkForm(siteForms[id], filled(id)), {}, id)
    assert.equal(post({ ...toColumns(id, filled(id)), form: id }).ok, true, id)
    assert.equal(tabs[forms[id].tab].length, 2, id)
  }
  assert.equal(mail.length, 3, 'membership does not send an email')
})

test('missing and mistyped answers are caught on the page and in the script', () => {
  const { tabs, post } = script()
  for (const id of Object.keys(siteForms) as SiteFormId[]) {
    assert.equal(Object.keys(checkForm(siteForms[id], {})).length, siteForms[id].fields.filter((f) => f.required).length)
    assert.equal(post({ form: id }).ok, false)
  }
  assert.ok(checkForm(siteForms.membership, { ...filled('membership'), uniqname: 'not a name' }).uniqname)
  assert.ok(checkForm(siteForms.contact, { ...filled('contact'), email: 'person@' }).email)
  assert.equal(post({ ...filled('contact'), form: 'contact', email: 'person@' }).ok, false)
  assert.equal(post({ form: '__proto__' }).ok, false)
  assert.deepEqual(tabs, {})
})

test('formulas are stored as text, bots are ignored and a subject cannot carry extra headers', () => {
  const { tabs, mail, post } = script()
  post({ ...filled('partner'), form: 'partner', organization: '=IMPORTXML("x")' })
  assert.equal(String(tabs.Partners[1][2]).startsWith("'="), true)
  post({ ...filled('partner'), form: 'partner', website: 'spam' })
  post({ ...filled('partner'), form: 'partner', seconds: 1 })
  assert.equal(tabs.Partners.length, 2)
  post({ ...filled('partner'), form: 'partner', organization: 'Example\nBcc: other@example.com' })
  assert.ok(!/[\r\n]/.test(mail.at(-1)!.subject))
})

test('joining asks for year and major one at a time, and the major goes in the school column', () => {
  const { tabs, mail, post } = script()
  assert.deepEqual(siteForms.membership.steps!.map((s) => s.fields.join()), ['name,uniqname', 'year', 'major'])
  assert.equal(post({ ...toColumns('membership', filled('membership')), form: 'membership' }).ok, true)
  assert.equal(tabs.Membership[1].slice(1).join(), 'Test Person,testers,Junior,Economics')
  assert.equal(mail.length, 0)
})

test('a uniqname works with or without the rest of the address', () => {
  const { tabs, post } = script()
  assert.equal(post({ ...toColumns('membership', filled('membership')), uniqname: ' Testers@umich.edu ', form: 'membership' }).ok, true)
  assert.equal(tabs.Membership[1][2], 'testers')
  assert.equal(uniqnameProblem('testers@umich.edu'), '')
  for (const pasted of [' Testers@UMICH.edu ', 'mailto:testers@umich.edu', 'Test Person <testers@umich.edu>', 'testers@umich.edu, ']) assert.equal(tidy({ uniqname: pasted }).uniqname, 'testers')
  assert.ok(uniqnameProblem(tidy({ uniqname: 'testers@gmail.com' }).uniqname))
  assert.ok(uniqnameProblem(tidy({ uniqname: 'Jane Doe' }).uniqname), 'a name typed here is caught')
  assert.ok(uniqnameProblem('not a name'))
})

test('the same entry sent again after a lost reply is one row and one email', () => {
  const { tabs, mail, post } = script()
  for (let i = 0; i < 3; i++) assert.equal(post({ ...filled('contact'), form: 'contact', seconds: 9 + i }).ok, true)
  assert.equal(tabs.Contact.length, 2)
  assert.equal(mail.length, 1)
  post({ ...filled('contact'), form: 'contact', message: 'Hello again' })
  assert.equal(tabs.Contact.length, 3)
})

test('a flood is saved but stops sending email, and one form filling up leaves the others open', () => {
  const { tabs, mail, post } = script()
  const send = (i: number) => post({ ...filled('contact'), form: 'contact', message: `Message ${i}` })
  for (let i = 0; i < 150; i++) assert.equal(send(i).ok, true)
  assert.equal(tabs.Contact.length, 151)
  assert.equal(mail.length, 21)
  assert.match(mail.at(-1)!.subject, /many entries/)
  assert.match(send(150).error!, /busy/)
  assert.equal(post({ ...toColumns('membership', filled('membership')), form: 'membership' }).ok, true)
})

test('a full tab grows, a stuck lock answers busy and a refused reply address still sends the email', () => {
  const { tabs, mail, post, google, rows } = script()
  post({ ...filled('contact'), form: 'contact' })
  rows.Contact = 2
  assert.equal(post({ ...filled('contact'), form: 'contact', message: 'Row three' }).ok, true)
  assert.equal(tabs.Contact.length, 3)
  google.refuseReplyTo = true
  assert.equal(post({ ...filled('contact'), form: 'contact', message: 'Row four' }).ok, true)
  assert.equal(mail.length, 3)
  assert.equal(mail[2].replyTo, undefined)
  google.locked = true
  assert.match(post({ ...filled('contact'), form: 'contact', message: 'Row five' }).error!, /busy/)
  assert.equal(tabs.Contact.length, 4)
})

test('answers are kept as typed and private words stay out of the log', () => {
  const { tabs, post, postRaw, google } = script()
  const cell = (message: string) => { post({ ...filled('contact'), form: 'contact', message }); return tabs.Contact.at(-1)![4] }
  for (const message of ['Jan 5', '1/2', '+1 734 555 0100', 'TRUE', '’Tis fine', '@someone', '-5']) assert.equal(cell(message), `'${message}`)
  assert.equal(cell('I use a wheelchair'), 'I use a wheelchair')
  assert.equal(cell('one\r\ntwo'), 'one\ntwo')
  for (const junk of ['jane@example.com {', 'null', '[]', '']) assert.equal(postRaw(junk).ok, false)
  assert.equal(google.log.some((line) => line.includes('jane')), false)
})

test('an answer that is too long is turned down on the page and in the script, never cut', () => {
  const { tabs, post, limits } = script()
  const long = { ...filled('contact'), message: 'x'.repeat(4001) }
  assert.match(checkForm(siteForms.contact, long).message, /4,000 characters. You have 4,001/)
  const reply = post({ ...long, form: 'contact' })
  assert.deepEqual([reply.ok, [...reply.fields!]], [false, ['message']])
  assert.equal(tabs.Contact, undefined)
  for (const { fields } of Object.values(siteForms)) for (const f of fields) if (f.kind === 'textarea') assert.equal(f.max, limits[f.name], f.name)
})

test('pasted addresses and names with accents, quotes or emoji come out right', () => {
  assert.equal(tidy({ uniqname: '\u202atesters\u200b\u202c' }).uniqname, 'testers')
  for (const email of [' zoe@example.com ', '\u202azoe@example.com\u202c', 'mailto:zoe@example.com', 'Zoë O <zoe@example.com>', 'zoe@example.com.']) assert.equal(tidy({ email }).email, 'zoe@example.com')
  assert.equal(tidy({ resume: 'docs.google.com/document/d/1' }).resume, 'https://docs.google.com/document/d/1')
  assert.equal(tidy({ resume: 'https://example.com/a' }).resume, 'https://example.com/a')
  for (const [name, letters, first] of [['Zoë O’Brien-Núñez 🎉', 'ZO', 'Zoë'], ['🎉 Zoë', 'Z', 'Zoë'], ['“D’Angelo” (Dee) Smith', 'DS', '“D’Angelo”'], ['E\u0301lodie', 'E\u0301', 'E\u0301lodie'], ['🎉', '🎉', '🎉'], ['', '', undefined]] as const) {
    assert.equal(initials(name), letters)
    assert.equal(nameWords(name)[0], first)
  }
})

test('only a saved entry counts as sent', async (t) => {
  const { get } = script()
  assert.equal(get().ok, undefined)
  let reply: () => Promise<Response>
  t.mock.method(globalThis, 'fetch', (url: string, init: RequestInit) => {
    assert.equal(url, FORM_ENDPOINT)
    assert.equal(new Headers(init.headers).get('content-type'), 'text/plain;charset=utf-8')
    return new Promise((done, stop) => { init.signal!.addEventListener('abort', () => stop(init.signal!.reason)); reply().then(done, stop) })
  })
  const send = (again: number[] = []) => sendForm('contact', filled('contact'), 9, again)
  reply = async () => Response.json({ ok: true })
  assert.equal((await send()).ok, true)
  reply = async () => Response.json({ ok: false, error: 'Please fill in every required field.', fields: ['message', 'school'] })
  assert.deepEqual((await send()).fields, ['message'])
  reply = async () => Response.json({ ok: false, fields: ['school'] })
  assert.deepEqual((await sendForm('membership', filled('membership'), 9)).fields, ['major'])
  // The script as first deployed answers a visit with ok, which is not a saved entry.
  for (const answer of [Response.json({ ok: true, service: 'UBLDA forms' }), new Response('<!doctype html>'), new Response('', { status: 500 })]) {
    reply = async () => answer
    await assert.rejects(send())
  }
  // Google turns entries away in a rush. The same entry goes again, and an answer ends it.
  let tries = 0
  reply = async () => { tries++; return tries < 3 ? new Response('', { status: 429 }) : Response.json({ ok: true }) }
  assert.equal((await send([0, 0])).ok, true)
  assert.equal(tries, 3)
  reply = async () => { tries++; return Response.json({ ok: false, error: 'The form is busy.' }) }
  assert.equal((await send([0, 0])).ok, false)
  assert.equal(tries, 4)
  t.mock.timers.enable({ apis: ['setTimeout'] })
  reply = () => new Promise(() => {})
  const waiting = send()
  t.mock.timers.tick(60_000)
  const late = await waiting
  assert.equal(late.ok, false)
  assert.match(late.error!, /didn’t hear back/)
})

test('the consulting line gives the opening day until it passes, or says applications are open', () => {
  assert.equal(applicationsLine(RUSH.over), 'Applications are closed.')
  if (CONSULTING_APPLICATIONS_OPEN) return assert.equal(applicationsLine(RUSH.over - 1), 'Winter 2027 applications are open.')
  assert.equal(applicationsLine(MEET_THE_CLUBS.over - 1), `Winter 2027 applications open at ${MEET_THE_CLUBS.inline}, ${MEET_THE_CLUBS.ours}.`)
  assert.equal(applicationsLine(MEET_THE_CLUBS.over), 'Winter 2027 applications are not open yet.')
})
