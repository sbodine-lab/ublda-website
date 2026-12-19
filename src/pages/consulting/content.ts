/* Copy for the UBLDA Consulting page. Facts come from the club Brain:
   recruiting dates (decision 2026-09-01), the Arc Thrift engagement
   (Lloyd Lewis call, 2026-07-28), the operating model (Outreach Meeting
   Guide), and the project-manager assignment (2026-08-18). */

import { APPLY_WINDOW_SHORT, APPLY_DEADLINE_LABEL, INTERVIEW_WINDOW_SHORT, INTERVIEW_FORMAT, OFFERS_SHORT, KICKOFF_SHORT } from '../../lib/applyForm'

export const HERO_DESCRIPTION =
  'Work with fellow Michigan students on client projects in business strategy and accessibility.'

export const STATEMENT_1 =
  'UBLDA Consulting is the student consulting program of Undergraduate Business Leaders for Diverse Abilities at Michigan Ross. Our first client is Arc Thrift Stores of Colorado.'

export const STATEMENT_2 =
  'As an analyst, you’ll work on a team with student project managers. You’ll research the client’s business question and develop recommendations for a final presentation.'

export interface Service {
  id: string
  title: string
  desc: string
}

export const SERVICES: Service[] = [
  {
    id: 'digital',
    title: 'Websites & apps',
    desc: 'Review how an organization’s websites and apps work for disabled people and recommend improvements.',
  },
  {
    id: 'documents',
    title: 'Documents & communications',
    desc: 'Help an organization share information in ways more people can use.',
  },
  {
    id: 'hiring',
    title: 'Hiring & workplace',
    desc: 'Look at how an organization recruits, hires and supports disabled employees, and recommend changes.',
  },
  {
    id: 'events',
    title: 'Events & programs',
    desc: 'Help an organization make its events and programs open to everyone who wants to take part.',
  },
  {
    id: 'strategy',
    title: 'Strategy & business cases',
    desc: 'Research a market or opportunity and recommend a direction.',
  },
]

export interface Step {
  num: string
  title: string
  when: string
  desc: string
  tone: 'navy' | 'teal' | 'gold' | 'cream'
}

/* Dates here must match src/lib/applyForm.ts, which is the source of truth for
   the application window and drives the labels on Home and /apply. */
export const STEPS: Step[] = [
  {
    num: '01',
    title: 'Apply',
    when: APPLY_WINDOW_SHORT,
    desc: `Apply by ${APPLY_DEADLINE_LABEL}. Three short answers and an optional resume. No consulting experience needed.`,
    tone: 'navy',
  },
  {
    num: '02',
    title: 'Interviews',
    when: INTERVIEW_WINDOW_SHORT,
    desc: `${INTERVIEW_FORMAT} Invited applicants will receive confirmed dates and times.`,
    tone: 'gold',
  },
  {
    num: '03',
    title: 'Decisions',
    when: OFFERS_SHORT,
    desc: 'Final decisions follow interviews.',
    tone: 'cream',
  },
  {
    num: '04',
    title: 'Kickoff',
    when: KICKOFF_SHORT,
    desc: 'Begin project work with your analyst team and project managers.',
    tone: 'teal',
  },
  {
    num: '05',
    title: 'Deliver',
    when: 'Through the semester',
    desc: 'Regular deliverables and a final presentation.',
    tone: 'navy',
  },
]

export const CLIENT = {
  label: 'Fall 2026 client',
  name: 'Arc Thrift Stores',
  url: 'https://arcthrift.com',
  /* The two logos read left to right: the national organization first, then
     the Colorado client whose stores fund its local chapters. */
  logos: [
    { src: '/client-the-arc.svg', alt: 'The Arc', role: 'The Arc of the United States' },
    { src: '/partners-arc-thrift.png', alt: 'arc Thrift Stores', role: 'Arc Thrift Stores of Colorado, our client' },
  ],
  /* Rechecked Sept 9: thearc.org/about-us (549 chapters), KGNU's April 3,
     2026 Arc interview (600 employees). The $120M+ figure from a personal
     website was dropped in the December 2026 copy audit as unverified. */
  stats: [
    { value: '549', label: 'The Arc chapters nationwide' },
    { value: '600', label: 'Arc Thrift employees with intellectual and developmental disabilities' },
  ],
}

export const PARTNER_STATEMENT =
  'UBLDA is a student organization affiliated with the Stephen M. Ross School of Business.'

export const PARTNERS = [
  { src: '/partners-blda.webp', alt: 'Business Leaders for Diverse Abilities', role: 'MBA community' },
  { src: '/partners-nestidd.png', alt: 'Nestidd', role: 'Past speaker’s organization' },
  { src: '/partners-arc-thrift.png', alt: 'Arc Thrift Stores', role: 'Fall 2026 consulting client' },
  { src: '/partners-wso.png', alt: 'Wall Street Oasis', role: 'Club partner' },
]

export { CONSULTANTS, LEADERS } from '../../lib/consultingTeam'

export const CONTACT_MAILTO =
  'mailto:alexfors@umich.edu?subject=UBLDA%20Consulting%20inquiry'

export const SOCIAL = [
  { label: 'Instagram', href: 'https://www.instagram.com/michiganublda/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/ublda/' },
]

export const PAGE_LINKS = [
  { label: 'Program', to: '/consulting/practice' },
  { label: 'Leadership', to: '/consulting/leadership' },
  { label: 'Our client', to: '/consulting/work' },
  { label: 'Services', to: '/consulting/services' },
  { label: 'Partners', to: '/consulting/partners' },
  { label: 'Contact', to: '/consulting/contact' },
]

export const ROSS_ADDRESS = ['Stephen M. Ross School of Business', '701 Tappan Avenue', 'Ann Arbor, MI 48109']
