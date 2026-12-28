/** Winter 2027 recruiting. The Meet the Clubs dates come from the Ross Club
    Presidents Council's note to club presidents on December 7, 2026. Add the
    time, floor and table once Ross sends them. */
export const MEET_THE_CLUBS = {
  name: 'Meet the Clubs',
  /** The name inside a sentence, where it stays on one line. */
  inline: 'Meet\u00a0the\u00a0Clubs',
  dates: 'January 19 to\u00a020',
  /** When to find UBLDA there. One day of the two, so "or" until it is settled. */
  ours: 'January\u00a019\u00a0or\u00a020',
  /** Which of the two days UBLDA has a table. */
  ourDay: 'Our\u00a0day\u00a0is\u00a0TBD',
  /** Midnight in Ann Arbor after the second day. */
  over: Date.parse('2027-01-21T00:00:00-05:00'),
}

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
