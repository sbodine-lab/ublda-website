/** The site's own forms. Entries go to a private Google Sheet through the
    Apps Script in google-apps-script.js. Setup: docs/forms.md. */

import { BLDA_URL } from '../features/equator/content.ts'

/** The deployed web app address (ends in /exec). It only adds rows. */
export const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyXo2DmEvW3u2ahKebIVag3JnDL3y1T0ga2KPR0E4oLYkwk-FbRi0h9ReTekN9oPrlHOg/exec'

export type FieldKind = 'text' | 'email' | 'url' | 'select' | 'choice' | 'textarea'
export type Field = {
  name: string
  label: string
  kind?: FieldKind
  required?: boolean
  options?: string[]
  hint?: string
  autoComplete?: string
  /** Shares a row with its neighbour on wide screens. */
  half?: boolean
  words?: number
  /** One-tap answers for a text question. The form adds Other, which opens a
      box, and the typed answer is what gets sent. */
  picks?: string[]
}
/** One screen of a form that asks a little at a time. */
export type Step = { title: string; note?: string; link?: [label: string, url: string]; fields: string[] }
export type SiteFormId = 'membership' | 'consulting' | 'partner' | 'contact'
export type SiteFormSpec = {
  fields: Field[]
  steps?: Step[]
  submit: string
  /** The one line shown after sending. */
  doneTitle: string
  next: [label: string, to: string][]
}

const years = ['First-year', 'Sophomore', 'Junior', 'Senior']
const name: Field = { name: 'name', label: 'Full name', required: true, autoComplete: 'name', half: true }
const uniqname: Field = { name: 'uniqname', label: 'Uniqname', required: true, half: true, autoComplete: 'username' }
const email: Field = { name: 'email', label: 'Email', kind: 'email', required: true, autoComplete: 'email', half: true }

/** Set to true when Winter 2027 applications open. The form then asks the
    application questions instead of collecting names for the reminder. */
export const CONSULTING_APPLICATIONS_OPEN = false

const consultingQuestions: Field[] = CONSULTING_APPLICATIONS_OPEN
  ? [
      { name: 'interest', label: 'Why UBLDA?', kind: 'textarea', required: true, words: 150 },
      { name: 'problem', label: 'With a team behind you, what problem would you want to solve and why?', kind: 'textarea', required: true, words: 150 },
      { name: 'resume', label: 'Resume link', kind: 'url', hint: 'Set sharing so anyone with the link can view.' },
      { name: 'accommodations', label: 'Is there anything you need from us during recruiting?', kind: 'textarea', hint: 'This does not affect your application.' },
    ]
  : []

export const CONTACT_TOPICS = ['Joining UBLDA', 'Access needs for an event', 'Suggest a speaker', 'Suggest an opportunity', 'Something else']

/** The one question each topic asks. A page that already knows the topic
    shows only this, a name and an email. */
export const CONTACT_PROMPTS: Record<string, { title: string; label: string; hint?: string; submit: string }> = {
  'Joining UBLDA': { title: 'Ask about joining', label: 'What would you like to know?', submit: 'Send question' },
  'Access needs for an event': { title: 'Ask for access support', label: 'What do you need?', hint: 'Tell us which event if you know.', submit: 'Send request' },
  'Privacy request': { title: 'Ask about your information', label: 'What would you like us to do?', hint: 'See, correct or delete what you sent, or take down a photo.', submit: 'Send request' },
  'Suggest a speaker': { title: 'Suggest a speaker', label: 'Who should we invite?', hint: 'A name or a link is enough.', submit: 'Suggest them' },
  'Suggest an opportunity': { title: 'Suggest an opportunity', label: 'What should we add?', hint: 'A name or a link is enough.', submit: 'Suggest it' },
}
export const PARTNER_WAYS = ['Recruit our members', 'Speak with students', 'Sponsor or co-host an event', 'Propose a consulting project']
/** The one question each choice asks. */
export const PARTNER_PROMPTS: Record<string, { label: string; hint?: string }> = {
  [PARTNER_WAYS[0]]: { label: 'What are you recruiting for?', hint: 'A link to the role or program is enough.' },
  [PARTNER_WAYS[1]]: { label: 'Who would speak and what about?' },
  [PARTNER_WAYS[2]]: { label: 'What kind of event do you have in mind?' },
  [PARTNER_WAYS[3]]: { label: 'What question should our team research?' },
}

export const siteForms: Record<SiteFormId, SiteFormSpec> = {
  membership: {
    fields: [
      name,
      uniqname,
      { name: 'year', label: 'Year', kind: 'choice', required: true, options: years },
      {
        name: 'school', label: 'School or college', kind: 'choice', required: true,
        options: [
          'Ross School of Business', 'Literature, Science and the Arts', 'Engineering', 'Information', 'Kinesiology', 'Public Health',
          'Public Policy', 'Nursing', 'Art and Design', 'Architecture and Urban Planning', 'Music, Theatre and Dance', 'Education',
          'Environment and Sustainability', 'Social Work', 'Pharmacy', 'Another school',
        ],
      },
    ],
    steps: [
      {
        title: 'What year are you?',
        note: 'Graduate students can join',
        link: ['BLDA', BLDA_URL],
        fields: ['year'],
      },
      { title: 'Which school are you in?', fields: ['school'] },
      { title: 'What’s your name?', fields: ['name', 'uniqname'] },
    ],
    submit: 'Join UBLDA',
    doneTitle: 'You’re on the member list.',
    next: [['Browse opportunities', '/opportunities'], ['See our events', '/events']],
  },
  consulting: {
    fields: [
      name,
      uniqname,
      { name: 'year', label: 'Year', kind: 'choice', required: true, options: years },
      {
        name: 'major', label: 'Major or intended major', required: true,
        picks: [
          'Business', 'Economics', 'Engineering', 'Computer Science', 'Data Science', 'Information', 'Psychology', 'Biology or health',
          'Political Science', 'Public Policy', 'Communication and Media', 'Art and Design', 'Undecided',
        ],
      },
      ...consultingQuestions,
    ],
    steps: [
      { title: 'What year are you?', note: 'The consulting program is for undergraduates.', fields: ['year'] },
      { title: 'What are you studying?', note: 'We take all majors.', fields: ['major'] },
      ...consultingQuestions.map((f) => ({ title: f.label, fields: [f.name] })),
      { title: 'What’s your name?', fields: ['name', 'uniqname'] },
    ],
    submit: CONSULTING_APPLICATIONS_OPEN ? 'Send application' : 'Send my interest',
    doneTitle: CONSULTING_APPLICATIONS_OPEN ? 'Application received.' : 'You’re on the consulting interest list.',
    next: [['Read about our work', '/consulting/work'], ['Join as a member', '/join']],
  },
  partner: {
    fields: [
      { name: 'way', label: 'What would you like to do?', kind: 'choice', required: true, options: PARTNER_WAYS },
      { name: 'message', label: 'What do you have in mind?', kind: 'textarea', required: true },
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
      { name: 'message', label: 'Message', kind: 'textarea', required: true },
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

export const uniqnameProblem = (v: string) =>
  /^[a-z]{3,8}(@umich\.edu)?$/i.test(v.trim()) ? '' : 'A uniqname is 3 to 8 letters, the part before @umich.edu.'

/** Someone who only wants our emails gives a uniqname. They go in the
    Membership tab, marked so they can be told apart from members. */
export const emailListEntry = (uniqname: string): Values => ({
  name: uniqname.trim(), uniqname: uniqname.trim(), year: 'Email list only', school: 'Email list only',
})

/** Returns a message for each field that needs attention. */
export function checkForm(spec: SiteFormSpec, values: Values): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of spec.fields) {
    const v = (values[f.name] ?? '').trim()
    if (!v) {
      if (f.required) errors[f.name] = f.kind === 'choice' || f.kind === 'select' ? 'Choose one.' : `Enter your ${f.name === 'message' ? 'message' : f.label.toLowerCase()}.`
      if (f.required && f.kind === 'textarea') errors[f.name] = 'This one needs an answer.'
      continue
    }
    if (f.kind === 'email' && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(v)) errors[f.name] = 'Enter a full email address, like name@example.com.'
    if (f.name === 'uniqname' && uniqnameProblem(v)) errors[f.name] = uniqnameProblem(v)
    if (f.kind === 'url' && !/^https?:\/\/\S+\.\S+/i.test(v)) errors[f.name] = 'Paste the whole link, starting with https://.'
    if (f.words && countWords(v) > f.words) errors[f.name] = `Keep this to ${f.words} words. You have ${countWords(v)}.`
  }
  return errors
}

/** Sends one entry. Resolves only when the Sheet has saved it. */
export async function sendForm(id: SiteFormId, values: Values, seconds: number): Promise<{ ok: boolean; error?: string; fields?: string[] }> {
  if (!FORM_ENDPOINT) return { ok: false, error: 'This form isn’t connected yet.' }
  // text/plain keeps this a simple request; Apps Script cannot answer a preflight.
  const response = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...values, form: id, seconds }),
    credentials: 'omit',
  })
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}
