// Per-page titles, descriptions and share images for the public club and Consulting sites.
// scripts/prepare-github-pages.mjs writes these into each route's static HTML so link
// previews (iMessage, LinkedIn, Slack) and search results show the right page.
// Descriptions reuse the copy already on each page. Keep them under about 160 characters.

import { PAGE_TITLES } from './pageTitles.ts'

export const SITE_ORIGIN = 'https://ublda.org'

const CLUB_IMAGE = '/og/ublda.png'
const CONSULTING_IMAGE = '/og/ublda-consulting.png'

export type RouteMeta = {
  title: string
  description: string
  image: string
  imageAlt: string
  /** Leave out of search results and the sitemap. */
  noindex?: boolean
}

const CLUB_IMAGE_ALT = 'UBLDA logo beside Undergraduate Business Leaders for Diverse Abilities, a student organization affiliated with Michigan Ross'
const CONSULTING_IMAGE_ALT = 'UBLDA Consulting logo beside the words Student consulting on disability and business'

/** Keys are paths without the leading slash; '' is the home page. Titles are in pageTitles.ts. */
const DESCRIPTIONS: Record<string, string> = {
  '':
    'A Michigan Ross student club building disability awareness in business. Speakers, consulting and networking. Events are open to all U-M students.',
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
    'Meet the executive board and consulting team of UBLDA, the undergraduate club for disability and business at Michigan Ross.',
  join:
    'U-M undergraduates in any major can join, with or without a disability. Membership has no application.',
  partnerships:
    'Recruit members of UBLDA at Michigan Ross, speak with students, sponsor or co-host an event or propose a consulting project.',
  resources:
    'Search U-M disability offices, accommodations and access help in your own words. Describe what’s going on and get a guide or step-by-step plan.',
  community:
    'Meet people through UBLDA, connect with BLDA’s MBA members and find other disability-focused student clubs at the University of Michigan.',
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
    'In Fall 2026, UBLDA analysts took on whether Arc Thrift Stores’ employee classes could reach learners nationwide and cover their costs.',
  'consulting/team':
    'Meet the student project managers and analysts of UBLDA Consulting at Michigan Ross. Their Fall 2026 client was Arc Thrift Stores.',
  'consulting/apply':
    'The Winter 2027 recruiting timeline and interest form. U-M undergraduates of any major or class year are welcome.',
  'consulting/contact':
    'Tell us what decision your organization faces. Write to the UBLDA Consulting project managers about a project or recruitment.',
}

export const ROUTE_META: Record<string, RouteMeta> = Object.fromEntries(
  Object.entries(DESCRIPTIONS).map(([route, description]) => {
    const consulting = route.startsWith('consulting')
    return [route, {
      title: PAGE_TITLES[route],
      description,
      image: consulting ? CONSULTING_IMAGE : CLUB_IMAGE,
      imageAlt: consulting ? CONSULTING_IMAGE_ALT : CLUB_IMAGE_ALT,
    }]
  }),
)
