/** The site's own forms. Entries go to a private Google Sheet through the
    Apps Script in google-apps-script.js. Setup: docs/forms.md. */

import { MEET_THE_CLUBS, RUSH } from './recruiting.ts'
import { INSTAGRAM } from './social.ts'

/** The deployed web app address (ends in /exec). It only adds rows. */
export const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyXo2DmEvW3u2ahKebIVag3JnDL3y1T0ga2KPR0E4oLYkwk-FbRi0h9ReTekN9oPrlHOg/exec'

export type FieldKind = 'text' | 'email' | 'url' | 'choice' | 'textarea'
export type Field = {
  name: string
  label: string
  kind?: FieldKind
  required?: boolean
  options?: string[]
  /** A choice that also takes an answer typed in, and the label of its box. */
  other?: string
  /** The Sheet column it goes in, when that has another name. */
  column?: string
  hint?: string
  autoComplete?: string
  /** Shares a row with its neighbour on wide screens. */
  half?: boolean
  words?: number
  /** The most characters the Sheet's script keeps. Long answers only. */
  max?: number
}
/** One screen of a form. A screen with a title asks that one question. */
export type Step = { title?: string; fields: string[] }
export type SiteFormId = 'membership' | 'consulting' | 'partner' | 'contact'
export type SiteFormSpec = {
  fields: Field[]
  steps?: Step[]
  submit: string
  /** The one line shown after sending. */
  doneTitle: string
  next: [label: string, to: string][]
}

export const years = ['First-year', 'Sophomore', 'Junior', 'Senior']
const year: Field = { name: 'year', label: 'Year', kind: 'choice', required: true, options: years }
const majors = ['Business', 'Computer Science', 'Economics', 'Psychology', 'Engineering', 'Information', 'Data Science', 'Neuroscience', 'Biology', 'Political Science', 'Undecided']
const name: Field = { name: 'name', label: 'Full name', required: true, autoComplete: 'name', half: true }
const uniqname: Field = { name: 'uniqname', label: 'Uniqname', required: true, half: true, autoComplete: 'username' }
const email: Field = { name: 'email', label: 'Email', kind: 'email', required: true, autoComplete: 'email', half: true }

/** Set to true when Winter 2027 applications open. The form then asks the
    application questions instead of collecting names for the reminder. */
const APPLICATIONS: boolean = false
/** Applications end with rush, when the pages say it is over. */
export const CONSULTING_APPLICATIONS_OPEN = APPLICATIONS && Date.now() < RUSH.over

/** Where consulting applications stand, in a sentence. They open on UBLDA's day
    at Meet the Clubs. */
export function applicationsLine(now = Date.now()): string {
  if (now >= RUSH.over) return 'Applications are closed.'
  if (CONSULTING_APPLICATIONS_OPEN) return 'Winter 2027 applications are open.'
  return now < MEET_THE_CLUBS.over
    ? `Winter 2027 applications open at ${MEET_THE_CLUBS.inline}, ${MEET_THE_CLUBS.ours}.`
    : 'Winter 2027 applications are not open yet.'
}

const consultingQuestions: Field[] = CONSULTING_APPLICATIONS_OPEN
  ? [
      { name: 'interest', label: 'Why UBLDA?', kind: 'textarea', required: true, words: 150, max: 2000 },
      { name: 'problem', label: 'With a team behind you, what problem would you want to solve and why?', kind: 'textarea', required: true, words: 150, max: 2000 },
      { name: 'resume', label: 'Resume link', kind: 'url', hint: 'Set sharing so anyone with the link can view.' },
      { name: 'accommodations', label: 'Is there anything you need from us during recruiting?', kind: 'textarea', max: 1500, hint: 'This does not affect your application.' },
    ]
  : []

export const CONTACT_TOPICS = ['Joining UBLDA', 'Access needs for an event', 'Suggest a speaker', 'Suggest an opportunity', 'Something else']

/** The one question each topic asks. A page that already knows the topic
    shows only this, a name and an email. */
export const CONTACT_PROMPTS: Record<string, { title: string; label: string; hint?: string; submit: string }> = {
  'Joining UBLDA': { title: 'Ask about joining', label: 'What would you like to know?', submit: 'Send question' },
  'Access needs for an event': { title: 'Ask for access support', label: 'What do you need?', hint: 'Tell us which event if you know.', submit: 'Send request' },
  'Report a barrier': { title: 'Report a barrier', label: 'Which page and what happened?', submit: 'Send report' },
  'Privacy request': { title: 'Ask about your information', label: 'What would you like us to do?', hint: 'See, correct or delete what you sent, or take down a photo.', submit: 'Send request' },
  'Suggest a speaker': { title: 'Suggest a speaker', label: 'Who should we invite?', submit: 'Suggest them' },
  'Suggest an opportunity': { title: 'Suggest an opportunity', label: 'What should we add?', submit: 'Suggest it' },
}
export const PARTNER_WAYS = ['Recruit our members', 'Speak with students', 'Sponsor or co-host an event', 'Propose a consulting project']
/** The one question each choice asks. */
export const PARTNER_PROMPTS: Record<string, { label: string }> = {
  [PARTNER_WAYS[0]]: { label: 'What are you recruiting for?' },
  [PARTNER_WAYS[1]]: { label: 'Who would speak, and what would students learn?' },
  [PARTNER_WAYS[2]]: { label: 'What kind of event do you have in mind?' },
  [PARTNER_WAYS[3]]: { label: 'What are you deciding, who is affected and when do you need an answer?' },
}

export const siteForms: Record<SiteFormId, SiteFormSpec> = {
  membership: {
    fields: [
      name,
      uniqname,
      year,
      // The Sheet's script has no major column for members and still requires a school.
      { name: 'major', label: 'Major', kind: 'choice', required: true, options: majors, other: 'Your major', column: 'school' },
    ],
    steps: [
      { fields: ['name', 'uniqname'] },
      { title: 'What year are you?', fields: ['year'] },
      { title: 'What’s your major?', fields: ['major'] },
    ],
    submit: 'Join UBLDA',
    doneTitle: 'You’re a member. Look for our next event in your U-M email.',
    next: [['Browse opportunities', '/opportunities'], ['See our events', '/events'], ['Follow us on Instagram', INSTAGRAM]],
  },
  consulting: {
    fields: [
      name,
      uniqname,
      year,
      { name: 'major', label: 'Major or intended major', required: true },
      ...consultingQuestions,
    ],
    steps: [
      { fields: ['name', 'uniqname', 'year', 'major'] },
      ...consultingQuestions.map((f) => ({ title: f.label, fields: [f.name] })),
    ],
    submit: CONSULTING_APPLICATIONS_OPEN ? 'Send application' : 'Send my interest',
    doneTitle: CONSULTING_APPLICATIONS_OPEN ? 'Application received.' : `You’re on the consulting interest list. ${applicationsLine()}`,
    next: [['Read about our work', '/consulting/work'], ['Join as a member', '/join?program=membership']],
  },
  partner: {
    fields: [
      { name: 'way', label: 'What would you like to do?', kind: 'choice', required: true, options: PARTNER_WAYS },
      { name: 'message', label: 'What do you have in mind?', kind: 'textarea', required: true, max: 4000 },
      name,
      email,
      { name: 'organization', label: 'Organization', required: true, autoComplete: 'organization' },
    ],
    submit: 'Send to UBLDA',
    doneTitle: 'Your note was sent.',
    next: [['Meet past speakers', '/speakers'], ['See our consulting work', '/consulting/work']],
  },
  contact: {
    fields: [
      { name: 'topic', label: 'What is this about?', kind: 'choice', required: true, options: CONTACT_TOPICS },
      { name: 'message', label: 'Message', kind: 'textarea', required: true, max: 4000 },
      name,
      email,
    ],
    submit: 'Send message',
    doneTitle: 'Message sent.',
    next: [['See our events', '/events'], ['Back to the home page', '/']],
  },
}

export type Values = Record<string, string>
export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

/** Fixes what pasting and autofill add, such as a capital letter, a "mailto:"
    or the rest of a U-M address. */
export function tidy(values: Values): Values {
  const out = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
  // Contact cards and web pages put marks nobody can see around an address.
  for (const key of ['uniqname', 'email', 'resume']) if (out[key]) out[key] = out[key].replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()
  if (out.uniqname) out.uniqname = bareUniqname(out.uniqname).toLowerCase()
  if (out.email) out.email = out.email.replace(/^.*<([^<>]+)>$/, '$1').replace(/^mailto:/i, '').replace(/[.,;]+$/, '')
  if (/^[^\s/:@]+\.[^\s:@]+$/.test(out.resume ?? '')) out.resume = `https://${out.resume}`
  return out
}

/** The form already shows "@umich.edu" beside the box. Pasting can bring a
    whole address, with a "mailto:" or the person's name in front. */
export const bareUniqname = (v: string) => v.replace(/^.*?([^\s<:]+)@umich\.edu[>.,;\s]*$/i, '$1')

/** The words of a name that have a letter in them, unless none do. */
export function nameWords(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const real = words.filter((w) => /\p{L}/u.test(w))
  return real.length ? real : words
}

/** The first and last letter for the card, with accents and emoji kept whole. */
export const initials = (name: string) =>
  nameWords(name).map((w) => w.match(/\p{L}\p{M}*/u)?.[0] ?? [...w][0])
    .filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase()

export const uniqnameProblem = (v: string) =>
  /^[a-z]{3,8}(@umich\.edu)?$/i.test(v.trim()) ? '' : 'A uniqname is 3 to 8 letters, the part before @umich.edu.'

/** Returns a message for each field that needs attention. */
export function checkForm(spec: SiteFormSpec, values: Values): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of spec.fields) {
    const v = (values[f.name] ?? '').trim()
    if (!v) {
      if (f.required) errors[f.name] = f.kind === 'choice' ? 'Choose one.' : `Enter your ${f.name === 'message' ? 'message' : f.label.toLowerCase()}.`
      if (f.required && f.kind === 'textarea') errors[f.name] = 'This one needs an answer.'
      continue
    }
    if (f.kind === 'email' && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(v)) errors[f.name] = 'Enter a full email address, like name@example.com.'
    if (f.name === 'uniqname' && uniqnameProblem(v)) errors[f.name] = uniqnameProblem(v)
    if (f.kind === 'url' && !/^https?:\/\/\S+\.\S+/i.test(v)) errors[f.name] = 'Paste the whole link, starting with https://.'
    if (f.words && countWords(v) > f.words) errors[f.name] = `Keep this to ${f.words} words. You have ${countWords(v)}.`
    else if (f.max && v.length > f.max) errors[f.name] = `Keep this to ${f.max.toLocaleString('en-US')} characters. You have ${v.length.toLocaleString('en-US')}.`
  }
  return errors
}

/** Puts each answer under the name of its column in the Sheet. */
export const toColumns = (id: SiteFormId, values: Values): Values =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [siteForms[id].fields.find((f) => f.name === key)?.column ?? key, value]))

/** A slow Sheet can take half a minute. After this the reply isn't coming. */
const WAIT_MS = 60_000
/** Google turns some entries away when many arrive at once, so one that didn't
    get through is sent again after about this long. The script saves an
    identical entry once, however often it arrives. */
const AGAIN_MS = [2000, 6000]

export type Reply = { ok: boolean; error?: string; fields?: string[] }

/** Sends one entry. Says ok only when the Sheet has saved it. */
export async function sendForm(id: SiteFormId, values: Values, seconds: number, again = AGAIN_MS): Promise<Reply> {
  const giveUp = new AbortController()
  const timer = setTimeout(() => giveUp.abort(), WAIT_MS)
  const body = JSON.stringify({ ...toColumns(id, values), form: id, seconds })
  try {
    for (let tries = 0; ; tries++) {
      try {
        return await post(id, body, giveUp.signal)
      } catch (error) {
        if (giveUp.signal.aborted) return { ok: false, error: 'We didn’t hear back. Your answers are still here.' }
        if (tries >= again.length || globalThis.navigator?.onLine === false) throw error
        // Spread out, so a room full of people doesn't come back all at once.
        await new Promise((done) => setTimeout(done, again[tries] * (0.5 + Math.random())))
      }
    }
  } finally {
    clearTimeout(timer)
  }
}

async function post(id: SiteFormId, body: string, signal: AbortSignal): Promise<Reply> {
  // text/plain keeps this a simple request; Apps Script cannot answer a preflight.
  const response = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body,
    credentials: 'omit',
    // Finishes even if the visitor closes the page straight after pressing the button.
    keepalive: true,
    signal,
  })
  if (!response.ok) throw new Error(String(response.status))
  const reply = await response.json() as Reply & { service?: string }
  // The script answers a visit with its name and ok. That means a redirect lost the entry.
  if (reply.service) throw new Error('Not saved')
  // Only fields the visitor can see. The rest is a fault of ours, shown as one line.
  const fields = siteForms[id].fields.filter((f) => reply.fields?.includes(f.column ?? f.name)).map((f) => f.name)
  return { ...reply, fields: reply.fields && fields }
}
