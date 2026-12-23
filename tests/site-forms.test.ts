import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { checkForm, emailListEntry, siteForms, uniqnameProblem, CONTACT_TOPICS, PARTNER_WAYS, type SiteFormId } from '../src/lib/siteForms.ts'

/** Runs google-apps-script.js against a small stand-in for Google's services. */
function script() {
  const tabs: Record<string, unknown[][]> = {}
  const mail: { to: string; subject: string; body: string; replyTo?: string }[] = []
  const cache: Record<string, string> = {}
  const sheet = (name: string) => tabs[name] && {
    getLastRow: () => tabs[name].length,
    setFrozenRows() {},
    setColumnWidths() {},
    getRange: (row: number) => {
      const range = {
        setValues(values: unknown[][]) { values.forEach((v, i) => { tabs[name][row - 1 + i] = v }); return range },
        setFontWeight: () => range, setBackground: () => range, setFontColor: () => range,
      }
      return range
    },
  }
  const context = vm.createContext({
    console: { error() {} }, Date, Logger: { log() {} },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: sheet, insertSheet: (n: string) => { tabs[n] = []; return sheet(n) }, getUrl: () => 'sheet' }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache[k], put: (k: string, v: string) => { cache[k] = v } }) },
    MailApp: { sendEmail: (m: (typeof mail)[number]) => mail.push(m) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t: string) => ({ setMimeType: () => JSON.parse(t) }) },
  })
  vm.runInContext(fs.readFileSync(new URL('../google-apps-script.js', import.meta.url), 'utf8'), context)
  const post = (entry: object) => (context as { doPost: (e: unknown) => { ok: boolean; fields?: string[] } }).doPost({ postData: { contents: JSON.stringify({ seconds: 9, ...entry }) } })
  const forms = JSON.parse(vm.runInContext('JSON.stringify(FORMS)', context)) as Record<string, { tab: string; fields: string[]; required: string[] }>
  return { tabs, mail, post, forms }
}

const answers: Record<string, string> = {
  name: 'Test Person', uniqname: 'testers', email: 'person@example.com', year: 'Junior', school: 'Engineering', major: 'Economics',
  organization: 'Example', way: PARTNER_WAYS[0], topic: CONTACT_TOPICS[0], message: 'Hello',
}
const filled = (id: SiteFormId) => ({ ...siteForms[id].sends, ...Object.fromEntries(siteForms[id].fields.filter((f) => f.required).map((f) => [f.name, answers[f.name] ?? 'Answer'])) })

test('every question on the site has a column in the Sheet and the same required fields', () => {
  const { forms } = script()
  for (const id of Object.keys(siteForms) as SiteFormId[]) {
    const names = siteForms[id].fields.map((f) => f.name)
    assert.deepEqual(names.filter((n) => !forms[id].fields.includes(n)), [], id)
    assert.deepEqual(forms[id].required.filter((n) => !siteForms[id].sends?.[n] && !siteForms[id].fields.find((f) => f.name === n)?.required), [], id)
  }
})

test('a complete entry passes the page check and becomes one row', () => {
  const { tabs, mail, post, forms } = script()
  for (const id of Object.keys(siteForms) as SiteFormId[]) {
    assert.deepEqual(checkForm(siteForms[id], filled(id)), {}, id)
    assert.equal(post({ ...filled(id), form: id }).ok, true, id)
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

test('joining asks for a name and a uniqname and still fills every column the Sheet needs', () => {
  const { tabs, mail, post } = script()
  assert.equal(siteForms.membership.fields.map((f) => f.name).join(), 'name,uniqname')
  assert.equal(post({ ...siteForms.membership.sends, name: 'Test Person', uniqname: 'testers', form: 'membership' }).ok, true)
  assert.equal(tabs.Membership[1].slice(1).join(), 'Test Person,testers,Not asked,Not asked')
  assert.equal(mail.length, 0)
})

test('an email list sign-up needs only a uniqname and emails nobody', () => {
  const { tabs, mail, post } = script()
  assert.equal(post({ ...emailListEntry(' Testers@umich.edu '), form: 'membership' }).ok, true)
  assert.equal(tabs.Membership[1].slice(2).join(), 'testers,Email list only,Email list only')
  assert.equal(mail.length, 0)
  assert.equal(uniqnameProblem('testers@umich.edu'), '')
  assert.ok(uniqnameProblem('not a name'))
})
