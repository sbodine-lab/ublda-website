/** Winter 2027 recruiting. The Meet the Clubs dates come from the Ross Club
    Presidents Council's note to club presidents on December 7, 2026. Add the
    time, floor and table once Ross sends them. */
export const MEET_THE_CLUBS = {
  name: 'Meet the Clubs',
  dates: 'January 19 to\u00a020',
  /** Which of the two days UBLDA has a table. */
  ourDay: 'Our day is\u00a0TBD',
  /** Midnight in Ann Arbor after the second day. */
  over: Date.parse('2027-01-21T00:00:00-05:00'),
}

/** Midnight in Ann Arbor after the January 13 student fair. */
export const WINTERFEST_OVER = Date.parse('2027-01-14T00:00:00-05:00')

/** Lindsey Ye takes recruiting questions. Sam approved listing this address. */
export const RECRUITING_EMAIL = 'ylindsey@umich.edu'

/** Dates still to be set say so. */
export const recruitingSteps: [step: string, when: string, note?: string][] = [
  ['Meet the Clubs', MEET_THE_CLUBS.dates, MEET_THE_CLUBS.ourDay],
  ['Coffee chats', 'Date TBD'],
  ['Interviews', 'Date TBD'],
  ['Rush ends', 'Late January'],
  ['Consulting project starts', 'Around early February'],
]

/** Consulting has a rush. Membership is open all year. */
export const RUSH = {
  starts: 'January\u00a019',
  ends: 'late January',
  over: Date.parse('2027-02-01T00:00:00-05:00'),
}
