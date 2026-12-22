/** Winter 2027 recruiting. The Meet the Clubs dates come from the Ross Club
    Presidents Council's note to club presidents on December 7, 2026. Add the
    time, floor and table once Ross sends them. */
export const MEET_THE_CLUBS = {
  name: 'Meet the Clubs',
  dates: 'January 19 to 20',
  /** Midnight in Ann Arbor after the second day. */
  over: Date.parse('2027-01-21T00:00:00-05:00'),
}

/** Dates still to be set say so. */
export const recruitingSteps: [step: string, when: string][] = [
  ['Meet the Clubs', MEET_THE_CLUBS.dates],
  ['Coffee chats', 'Date TBD'],
  ['Interviews', 'Date TBD'],
  ['Rush ends', 'Late January'],
  ['Consulting project starts', 'Around early February'],
]
