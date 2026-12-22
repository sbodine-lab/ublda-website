/** Coffee chat times. Members' free windows are kept in the "Coffee chat times"
    tab of the forms Sheet, so adding times never needs a site change.
    Setup: docs/forms.md. */
import { FORM_ENDPOINT, checkForm, type SiteFormSpec, type Values } from './siteForms.ts'

/** `slot` is Ann Arbor time, written like 2027-01-25T14:00. */
export type ChatTime = { member: string; slot: string; place: string }
export type ChatDay = { key: string; day: string; place: string; times: ChatTime[] }

const spec: SiteFormSpec = {
  fields: [
    { name: 'name', label: 'Full name', required: true },
    { name: 'uniqname', label: 'Uniqname', required: true },
  ],
  submit: '',
  doneTitle: '',
  next: [],
}
export const checkChat = (values: Values) => checkForm(spec, values)

// The slot is already local to Ann Arbor. Reading and writing it as UTC keeps
// the visitor's own time zone out of it.
const show = (slot: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${slot}:00Z`))
export const chatDay = (slot: string) => show(slot, { weekday: 'long', month: 'long', day: 'numeric' })
export const chatClock = (slot: string) => show(slot, { hour: 'numeric', minute: '2-digit' })

/** One member's times, split wherever the day or the place changes. */
export function chatDays(times: ChatTime[]): ChatDay[] {
  const days = new Map<string, ChatDay>()
  for (const time of times) {
    const key = `${time.slot.slice(0, 10)} ${time.place}`
    if (!days.has(key)) days.set(key, { key, day: chatDay(time.slot), place: time.place, times: [] })
    days.get(key)!.times.push(time)
  }
  return [...days.values()]
}

/** Open times, soonest first. */
export async function openChats(signal: AbortSignal): Promise<ChatTime[]> {
  const response = await fetch(`${FORM_ENDPOINT}?coffee=1`, { credentials: 'omit', signal })
  if (!response.ok) throw new Error(String(response.status))
  const { times } = await response.json()
  return Array.isArray(times) ? times.filter((t) => t.member && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.slot)) : []
}
