/** Coffee chat requests. Who takes them is set in the "Coffee chat members" tab
    of the forms Sheet. Setup: docs/forms.md. */
import { FORM_ENDPOINT, checkForm, type SiteFormSpec, type Values } from './siteForms.ts'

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

// Days are Ann Arbor dates like 2027-01-25. Handling them as UTC keeps the
// visitor's own time zone out of it.
const DAY = 86_400_000
const show = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
export const longDay = (day: string) => show(day, { weekday: 'long', month: 'long', day: 'numeric' })
export const monthOf = (day: string) => show(day, { month: 'long' })

/** Two weeks from Sunday to Saturday, `page` fortnights ahead of today. */
export function fortnight(now: number, page: number): { day: string; open: boolean }[] {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Detroit' }).format(now)
  const start = Date.parse(today)
  const sunday = start - new Date(start).getUTCDay() * DAY + page * 14 * DAY
  return Array.from({ length: 14 }, (_, i) => {
    const day = new Date(sunday + i * DAY).toISOString().slice(0, 10)
    return { day, open: day > today }
  })
}

export const HOURS = Array.from({ length: 11 }, (_, i) => i + 9)
export const hourName = (hour: number) => `${((hour + 11) % 12) + 1} ${hour < 12 ? 'AM' : 'PM'}`
export const slotOf = (day: string, hour: number) => `${day}T${String(hour).padStart(2, '0')}:00`

/** Names of the members taking coffee chats. */
export async function chatMembers(signal: AbortSignal): Promise<string[]> {
  const response = await fetch(`${FORM_ENDPOINT}?coffee=1`, { credentials: 'omit', signal })
  if (!response.ok) throw new Error(String(response.status))
  const { members } = await response.json()
  return Array.isArray(members) ? members : []
}

/** Shuffles each group and spreads it evenly through the row, so the groups
    end up mixed instead of one after the other. */
export function mixed<T>(...groups: T[][]): T[] {
  return groups
    .flatMap((group) =>
      group
        .map((item) => ({ item, at: Math.random() }))
        .sort((a, b) => a.at - b.at)
        .map(({ item }, i) => ({ item, at: (i + Math.random()) / group.length })),
    )
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item)
}
