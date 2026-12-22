/** The site's own forms. Entries go to a private Google Sheet through the
    Apps Script in google-apps-script.js. Setup: docs/forms.md. */

/** The deployed web app address (ends in /exec). It can only add rows. */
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
}
export type SiteFormId = 'membership' | 'consulting' | 'partner' | 'contact'
export type SiteFormSpec = {
  fields: Field[]
  submit: string
  /** What happens to the answers, in one line. */
  note: string
  doneTitle: string
  doneText: string
  next: [label: string, to: string][]
}

const years = ['First-year', 'Sophomore', 'Junior', 'Senior', 'Graduate']
const name: Field = { name: 'name', label: 'Full name', required: true, autoComplete: 'name', half: true }
const uniqname: Field = {
  name: 'uniqname', label: 'Uniqname', required: true, half: true, autoComplete: 'username',
  hint: 'The part before @umich.edu',
}
const email: Field = { name: 'email', label: 'Email', kind: 'email', required: true, autoComplete: 'email', half: true }

/** Set to true when Winter 2027 applications open. The form then asks the
    application questions instead of collecting names for the reminder. */
export const CONSULTING_APPLICATIONS_OPEN = false

const consultingQuestions: Field[] = CONSULTING_APPLICATIONS_OPEN
  ? [
      { name: 'interest', label: 'Why UBLDA?', kind: 'textarea', required: true, words: 150 },
      { name: 'problem', label: 'With a team behind you, what problem would you want to solve and why?', kind: 'textarea', required: true, words: 150 },
      { name: 'resume', label: 'Resume link', kind: 'url', hint: 'A Google Drive link that anyone with the link can view.' },
      { name: 'accommodations', label: 'Is there anything you need from us during recruiting?', kind: 'textarea', hint: 'Interview format, extra time, captions or anything else. This does not affect your application.' },
    ]
  : [
      { name: 'interest', label: 'What draws you to consulting?', kind: 'textarea', hint: 'A sentence is plenty.' },
    ]

export const CONTACT_TOPICS = [
  'Joining UBLDA', 'Access needs for an event', 'Suggest a speaker', 'Suggest an opportunity', 'Press or photos', 'Something else',
]
export const PARTNER_WAYS = ['Speak with students', 'Support an event', 'Propose a consulting project', 'Recruit our members']

export const siteForms: Record<SiteFormId, SiteFormSpec> = {
  membership: {
    fields: [
      name,
      uniqname,
      { name: 'year', label: 'Year', kind: 'choice', required: true, options: years },
      {
        name: 'school', label: 'School or college', kind: 'select', required: true,
        options: [
          'Ross School of Business', 'Literature, Science and the Arts', 'Engineering', 'Information', 'Kinesiology', 'Public Health',
          'Public Policy', 'Nursing', 'Art and Design', 'Architecture and Urban Planning', 'Music, Theatre and Dance', 'Education',
          'Environment and Sustainability', 'Social Work', 'Pharmacy', 'Another school',
        ],
      },
    ],
    submit: 'Join UBLDA',
    note: 'We use this to add you to the member email list. You can leave it at any time.',
    doneTitle: 'You’re in.',
    doneText: 'We’ll add you to the member list and send the next event invitation to your U-M email.',
    next: [['Browse opportunities', '/opportunities'], ['See our events', '/events']],
  },
  consulting: {
    fields: [
      name,
      uniqname,
      { name: 'year', label: 'Year', kind: 'choice', required: true, options: years.slice(0, 4) },
      { name: 'major', label: 'Major or intended major', required: true },
      ...consultingQuestions,
    ],
    submit: CONSULTING_APPLICATIONS_OPEN ? 'Send application' : 'Tell me when applications open',
    note: 'Read only by the students who run recruitment.',
    doneTitle: CONSULTING_APPLICATIONS_OPEN ? 'Application received.' : 'You’re on the list.',
    doneText: CONSULTING_APPLICATIONS_OPEN
      ? 'We’ll write to your U-M email after we’ve read every application.'
      : 'We’ll email you when Winter 2027 applications open.',
    next: [['Read about our work', '/consulting/work'], ['Join as a member', '/join']],
  },
  partner: {
    fields: [
      { name: 'way', label: 'What would you like to do?', kind: 'choice', required: true, options: PARTNER_WAYS },
      name,
      { name: 'role', label: 'Your role', autoComplete: 'organization-title', half: true },
      { name: 'organization', label: 'Organization', required: true, autoComplete: 'organization', half: true },
      email,
      { name: 'message', label: 'What do you have in mind?', kind: 'textarea', required: true, hint: 'The decision you face, the people it affects or the story you would tell.' },
      { name: 'timing', label: 'Timing', hint: 'For example, March 2027 or flexible.' },
    ],
    submit: 'Send to UBLDA',
    note: 'Your note goes straight to the club’s leadership.',
    doneTitle: 'Thank you.',
    doneText: 'We have your note and will reply by email.',
    next: [['Meet past speakers', '/speakers'], ['See our consulting work', '/consulting/work']],
  },
  contact: {
    fields: [
      { name: 'topic', label: 'What is this about?', kind: 'choice', required: true, options: CONTACT_TOPICS },
      name,
      email,
      { name: 'message', label: 'Message', kind: 'textarea', required: true },
    ],
    submit: 'Send message',
    note: 'We use your email only to reply.',
    doneTitle: 'Message sent.',
    doneText: 'A board member will reply by email.',
    next: [['See our events', '/events'], ['Back to the home page', '/']],
  },
}

export type Values = Record<string, string>
export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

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
    if (f.name === 'uniqname' && !/^[a-z]{3,8}(@umich\.edu)?$/i.test(v)) errors[f.name] = 'A uniqname is 3 to 8 letters, the part before @umich.edu.'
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
