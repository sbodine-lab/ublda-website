// Per-page titles, descriptions and share images for the public club and Consulting sites.
// scripts/prepare-github-pages.mjs writes these into each route's static HTML so link
// previews (iMessage, LinkedIn, Slack) and search results show the right page.
// Descriptions reuse the copy already on each page. Keep them under about 160 characters.

import { PAGE_TITLES } from './pageTitles.ts'

export const SITE_ORIGIN = 'https://ublda.org'

export type RouteMeta = {
  title: string
  description: string
  image: string
  imageAlt: string
  /** Leave out of search results and the sitemap. */
  noindex?: boolean
}

/** Pictures drawn by scripts/share-cards/make.mjs. Every other page uses the club's
    or UBLDA Consulting's own. */
const CARDS: Record<string, [file: string, alt: string]> = {
  '': ['home', 'Making business work for everyone. Undergraduate Business Leaders for Diverse Abilities at Michigan Ross, beside the UBLDA logo'],
  consulting: ['consulting', 'Student consulting at Michigan Ross, beside the UBLDA Consulting logo'],
  'consulting/work': ['consulting-work', 'Could Arc University reach a national audience? A map of the United States made of chairs, with Colorado in red'],
  roadmap: ['roadmap', 'Where we’re going. A paper model of the Ross building with students on every floor and the UBLDA logo on its roof'],
  'events/december-panel': ['event-december-panel', 'Disability, Business & Opportunity, December 3, 2026. A drawing of students at a long dinner table'],
  'events/arc-thrift': ['event-arc-thrift', 'Lloyd Lewis, April 16, 2026. A drawing of a Ross classroom watching three big screens'],
  'events/nestidd': ['event-nestidd', 'Andrew Parker, March 11, 2026. A drawing of a Ross classroom watching two big screens'],
}
const cardFor = (route: string): [file: string, alt: string] => {
  const speaker = /^speakers\/(.+)/.exec(route)?.[1]
  if (speaker) return [`speaker-${speaker}`, `Portrait of ${PAGE_TITLES[route].split(' | ')[0]} beside their name and role`]
  return CARDS[route] ?? CARDS[route.startsWith('consulting') ? 'consulting' : '']
}

/** Keys are paths without the leading slash; '' is the home page. Titles are in pageTitles.ts. */
const DESCRIPTIONS: Record<string, string> = {
  '':
    'A Michigan Ross club where students with and without disabilities build awareness of disability in business through speakers, consulting and networking.',
  about:
    'Meet the Michigan Ross students building community and awareness around disability in business through speakers, consulting and networking.',
  roadmap:
    'What UBLDA wants to build at Michigan Ross, from a bigger community and more career paths to leaders who understand disability.',
  events:
    'Two fireside chats and a panel at Michigan Ross in 2026, with speakers from business, law, film and research.',
  speakers:
    'The seven people who spoke with UBLDA in 2026. They work in business, law, film and research.',
  'speakers/page':
    'Scott E. Page studies how groups solve problems and opened UBLDA’s December panel at Michigan Ross.',
  'speakers/bernstein':
    'Michigan’s first blind Supreme Court justice, who sued for accessible seating at Michigan Stadium. Panelist at UBLDA in December 2026.',
  'speakers/joshi':
    'Michigan Ross professor who studies the unwritten rules that decide who gets ahead at work. Panelist at UBLDA in December 2026.',
  'speakers/damon':
    'Filmmaker behind Resilience Revealed, a documentary on Ann Arbor’s disability rights movement. Panelist at UBLDA in December 2026.',
  'speakers/wathore':
    'Ross MBA student and BLDA VP of Finance who worked in audit and IT consulting at PwC. Panelist at UBLDA in December 2026.',
  'speakers/lewis':
    'President and CEO of Arc Thrift Stores, which employs hundreds of people with intellectual and developmental disabilities.',
  'speakers/parker':
    'Ross alum and co-founder of Nestidd, which buys and leases homes for people with intellectual and developmental disabilities.',
  team:
    'Meet the executive board and consulting team of UBLDA, Michigan Ross’s undergraduate club for disability in business.',
  join:
    'U-M undergraduates in any major can join, with or without a disability. Membership has no dues and no application.',
  partnerships:
    'Recruit members of UBLDA at Michigan Ross, speak with students, sponsor or co-host an event or propose a consulting project.',
  resources:
    'Search U-M disability offices, accommodations and access help in your own words. Describe what’s going on and get a guide or step-by-step plan.',
  community:
    'Find BLDA, the Ross MBA club for disability in business, and other disability-focused student clubs at the University of Michigan.',
  'resources/did-you-know':
    'Lesser-known U-M disability resources, from quiet study spaces to scholarships. New picks every Monday.',
  opportunities:
    'Internships, competitions, funding and events in accessibility and disability across every business field, for students with and without disabilities.',
  contact:
    'Write to UBLDA about joining, access needs, speakers, opportunities or anything else.',
  privacy:
    'What ublda.org collects, how UBLDA uses it and how to see, correct or delete what you sent.',
  accessibility:
    'How we test ublda.org, how to report a barrier and how to ask for what you need at a UBLDA event.',
  'events/december-panel':
    'A Michigan Supreme Court justice, a Ross professor, a filmmaker and an MBA student on hiring, disclosure and who managers see as talented.',
  'events/arc-thrift':
    'Lloyd Lewis, CEO of Arc Thrift Stores, on employing people with intellectual and developmental disabilities. The talk led to our first consulting project.',
  'events/nestidd':
    'Ross alum Andrew Parker joined UBLDA’s first fireside chat by video to talk about building a housing company for people with disabilities.',
  consulting:
    'Michigan Ross students work with disability-forward organizations and companies that want to be more accessible to employees and customers.',
  'consulting/practice':
    'UBLDA Consulting is the club’s student team. It works with disability-forward organizations and companies that want to be more accessible.',
  'consulting/work':
    'In Fall 2026, UBLDA analysts studied whether Arc Thrift Stores’ employee classes could reach learners nationwide and cover their costs.',
  'consulting/team':
    'Meet the student project managers and analysts of UBLDA Consulting at Michigan Ross. Their Fall 2026 client was Arc Thrift Stores.',
  'consulting/apply':
    'The Winter 2027 recruiting timeline and interest form. U-M undergraduates of any major or class year are welcome.',
  'consulting/contact':
    'Tell us what question your organization needs answered. Use the form or email a UBLDA Consulting project manager.',
}

export const ROUTE_META: Record<string, RouteMeta> = Object.fromEntries(
  Object.entries(DESCRIPTIONS).map(([route, description]) => {
    const [file, imageAlt] = cardFor(route)
    return [route, { title: PAGE_TITLES[route], description, image: `/og/${file}.jpg`, imageAlt }]
  }),
)
