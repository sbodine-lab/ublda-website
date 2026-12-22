import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error a plain script without types
import { htmlText, judge, monthDays, plain, site } from '../scripts/opportunities/facts.mjs'

const today = '2027-01-10'
const url = 'https://www.example.org/fellowship'
const page = plain('The Example Fellowship. Applications are due February 4, 2027 at 5 p.m. ET. Applicants must identify as a person with a disability. Fellows earn $20 an hour.')
const base = {
  id: 'example', name: 'Example Fellowship', org: 'Example', type: 'Fellowships and mentoring', fields: [], hook: 'Paid remote fellowship', summary: 'A remote fellowship.',
  writeup: 'A remote fellowship.', who: 'Students with disabilities', get: 'A mentor', when: 'Apply by Feb 4, 2027', deadline: '2027-02-04', pay: '$20 an hour',
  open: 'Disabled students', mark: 'Example', url, checked: today,
}
const quotes = [
  { url, quote: 'Applications are due February 4, 2027', shows: ['deadline'] },
  { url, quote: 'must identify as a person with a disability', shows: ['who'] },
  { url, quote: 'Fellows earn $20 an hour', shows: ['pay'] },
]
type Extra = { before?: object[]; proof?: object; text?: string; links?: string[]; status?: number; trusted?: string }
const run = (after: object[], { before = [], proof = { example: quotes }, text = page, links = [], status = 200, trusted = 'https://example.org' }: Extra = {}) =>
  judge({
    before, after, proof, sources: [{ url: trusted }], today,
    read: async () => ({ status, text, links }),
    isCurrent: (o: { deadline?: string }) => !o.deadline || o.deadline >= '2027-01-03',
  })
const reasons = async (...args: Parameters<typeof run>) => Object.values((await run(...args)).held as Record<string, string[]>).flat().join('\n')

test('a listing whose facts are all quoted on its own page goes through', async () => {
  assert.deepEqual(await run([base]), { added: ['example'], updated: [], removed: [], held: {} })
})

test('wrong or unproven facts are held', async () => {
  assert.match(await reasons([{ ...base, deadline: '2027-02-05' }]), /no quote shows deadline 2027-02-05/)
  assert.match(await reasons([{ ...base, deadline: '2028-02-04' }]), /no quote shows the year/)
  assert.match(await reasons([base], { text: page.replace('february 4', 'february 9') }), /quote is not on/)
  assert.match(await reasons([base], { proof: { example: [{ ...quotes[0], quote: 'The deadline is February 4, 2027' }] } }), /The page says "applications are due february 4, 2027/)
  assert.match(await reasons([base], { proof: {} }), /who can take part/)
  assert.match(await reasons([{ ...base, get: 'A $5,000 award' }]), /says \$5000 but no quote does/)
  assert.match(await reasons([{ ...base, writeup: 'Interviews start March 3.' }]), /says 03-03 but no quote does/)
  assert.match(await reasons([base], { status: 403 }), /could not read/)
})

test('eligibility labels have to agree with the program', async () => {
  assert.match(await reasons([{ ...base, open: 'Everyone' }]), /mentions a disability/)
  assert.match(await reasons([{ ...base, open: 'Specific disability', only: 'blind students' }]), /does not name the group/)
  assert.match(await reasons([{ ...base, open: 'U-M students' }]), /University of Michigan/)
})

test('new organizations, outside buttons and proof from other sites are held', async () => {
  assert.match(await reasons([base], { trusted: 'https://other.org' }), /new to the page/)
  const form = 'https://forms.example.com/apply'
  assert.match(await reasons([{ ...base, applyUrl: form }]), /does not link to/)
  assert.equal(await reasons([{ ...base, applyUrl: form }], { links: [`${form}?ref=1`] }), '')
  assert.match(await reasons([base], { proof: { example: [{ ...quotes[0], url: 'https://blog.net/list' }] } }), /not the program's own site/)
})

test('only what changed on an existing listing needs proof, and re-reading one confirms its dates', async () => {
  const before = [{ ...base, checked: '2026-12-01' }]
  assert.equal(await reasons([{ ...before[0], hook: 'Paid fellowship', checked: today }], { before }), '')
  assert.match(await reasons([{ ...before[0], checked: today }], { before, proof: {} }), /no quote shows deadline/)
  assert.match(await reasons([{ ...before[0], hook: 'Paid fellowship' }], { before }), /without setting checked/)
  assert.match(await reasons([{ ...before[0], logo: '/x.png', checked: today }], { before }), /a person adds/)
})

test('a working listing cannot be removed without a reason', async () => {
  assert.match(await reasons([], { before: [base] }), /its page still works/)
  assert.equal(await reasons([], { before: [base], status: 404 }), '')
  assert.equal(await reasons([], { before: [{ ...base, deadline: '2026-12-01' }] }), '')
  assert.equal(await reasons([], { before: [base], text: plain('This program has ended for good.'), proof: { example: [{ url, quote: 'This program has ended', shows: ['ended'] }] } }), '')
})

test('dates and page text are read the way people write them', () => {
  assert.deepEqual([...monthDays('Feb. 1 to 4, 3/15/27 and 2 April; June 2027')].sort(), ['02-01', '02-04', '03-15', '04-02'])
  assert.equal(htmlText('<p>Due&nbsp;<b>Jan</b>uary 5<script>x()</script></p><p>It\u2019s open</p>'), "due january 5 it's open")
  assert.equal(site('https://www.apply.example.org/x'), 'example.org')
})
