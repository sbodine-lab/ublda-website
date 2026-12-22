// Per-page titles, descriptions and share images for the public club and Consulting sites.
// scripts/prepare-github-pages.mjs writes these into each route's static HTML so link
// previews (iMessage, LinkedIn, Slack) and search results show the right page.
// Descriptions reuse the copy already on each page. Keep them under about 160 characters.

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

const CLUB_IMAGE_ALT = 'UBLDA logo with the name Undergraduate Business Leaders for Diverse Abilities'
const CONSULTING_IMAGE_ALT = 'UBLDA Consulting logo'

const club = (title: string, description: string): RouteMeta => ({ title, description, image: CLUB_IMAGE, imageAlt: CLUB_IMAGE_ALT })
const consulting = (title: string, description: string): RouteMeta => ({ title, description, image: CONSULTING_IMAGE, imageAlt: CONSULTING_IMAGE_ALT })

/** Keys are paths without the leading slash; '' is the home page. */
export const ROUTE_META: Record<string, RouteMeta> = {
  '': club(
    'UBLDA | Disability and Business at Michigan Ross',
    'A Michigan Ross student club building disability awareness in business. Speakers, consulting and networking. Events are open to all U-M students.',
  ),
  about: club(
    'About UBLDA',
    'Meet the Michigan Ross students building community and awareness around disability in business through speakers, consulting and networking.',
  ),
  roadmap: club(
    'Our roadmap | UBLDA',
    'What UBLDA wants to build at Michigan Ross, from a bigger community and more career paths to leaders who understand disability.',
  ),
  events: club(
    'Events | UBLDA',
    'Two fireside chats and a panel at Michigan Ross in 2026, with a founder, a retail CEO and a Michigan Supreme Court justice.',
  ),
  speakers: club(
    'Guest speakers | UBLDA',
    'The seven people who spoke with UBLDA in 2026, from a Michigan Supreme Court justice to the CEO of Arc Thrift Stores.',
  ),
  'speakers/page': club(
    'Scott E. Page | UBLDA',
    'Scott E. Page studies how groups solve problems and opened UBLDA’s December panel at Michigan Ross.',
  ),
  'speakers/bernstein': club(
    'Richard H. Bernstein | UBLDA',
    'Michigan’s first blind Supreme Court justice, who sued for accessible seating at Michigan Stadium. Panelist at UBLDA in December 2026.',
  ),
  'speakers/joshi': club(
    'Aparna Joshi | UBLDA',
    'Michigan Ross professor who studies the unwritten rules that decide who gets ahead at work. Panelist at UBLDA in December 2026.',
  ),
  'speakers/damon': club(
    'Zach Damon | UBLDA',
    'Filmmaker behind Resilience Revealed, a documentary on Ann Arbor’s disability rights movement. Panelist at UBLDA in December 2026.',
  ),
  'speakers/wathore': club(
    'Rashi Wathore | UBLDA',
    'Ross MBA student and BLDA VP of Finance who worked in audit and IT consulting at PwC. Panelist at UBLDA in December 2026.',
  ),
  'speakers/lewis': club(
    'Lloyd Lewis | UBLDA',
    'President and CEO of Arc Thrift Stores, which employs hundreds of people with intellectual and developmental disabilities.',
  ),
  'speakers/parker': club(
    'Andrew Parker | UBLDA',
    'Ross alum and co-founder of Nestidd, which buys and leases homes for people with intellectual and developmental disabilities.',
  ),
  team: club(
    'Our team | UBLDA',
    'The executive board and consulting team of UBLDA at Michigan Ross.',
  ),
  join: club(
    'Join UBLDA',
    'U-M undergraduates in any major can join, with or without a disability. Membership has no application.',
  ),
  partnerships: club(
    'Corporate relations | UBLDA',
    'Recruit members of UBLDA at Michigan Ross, speak with students, sponsor or co-host an event or propose a consulting project.',
  ),
  resources: club(
    'Disability resources at U-M | UBLDA',
    'Search U-M disability offices, accommodations and access help in your own words. Describe what’s going on and get a guide or step-by-step plan.',
  ),
  community: club(
    'Community and clubs | UBLDA',
    'Meet people through UBLDA, connect with BLDA’s MBA members and find other disability-focused student clubs at the University of Michigan.',
  ),
  'resources/did-you-know': club(
    'Did you know? | UBLDA',
    'Lesser-known U-M disability resources, from quiet study spaces to scholarships. New picks every Monday.',
  ),
  opportunities: club(
    'Opportunities in disability and business | UBLDA',
    'Internships, competitions, funding and events in accessibility and disability across every business field, for students with and without disabilities.',
  ),
  contact: club(
    'Contact UBLDA',
    'Write to UBLDA about joining, access needs, speakers, opportunities or press.',
  ),
  privacy: club(
    'Privacy | UBLDA',
    'What ublda.org collects, how UBLDA uses it and how to see, correct or delete what you sent.',
  ),
  accessibility: club(
    'Accessibility | UBLDA',
    'How we test ublda.org, how to report a barrier and how to ask for what you need at a UBLDA event.',
  ),
  'events/december-panel': club(
    'Who gets noticed? | UBLDA',
    'A Michigan Supreme Court justice, a Ross professor, a filmmaker and an MBA student on hiring, disclosure and who managers see as talented.',
  ),
  'events/arc-thrift': club(
    'Learning at work | UBLDA',
    'Lloyd Lewis, CEO of Arc Thrift Stores, on employing people with intellectual and developmental disabilities. The talk led to our first project.',
  ),
  'events/nestidd': club(
    'Building Nestidd | UBLDA',
    'Ross alum Andrew Parker joined UBLDA’s first fireside chat by video to talk about building a housing company for people with disabilities.',
  ),
  consulting: consulting(
    'UBLDA Consulting',
    'Michigan Ross students work with disability-forward organizations and companies that want to be more accessible to employees and customers.',
  ),
  'consulting/practice': consulting(
    'About Us | UBLDA Consulting',
    'UBLDA Consulting is the club’s student team. It works with disability-forward organizations and companies that want to be more accessible.',
  ),
  'consulting/work': consulting(
    'Projects | UBLDA Consulting',
    'In fall 2026, UBLDA analysts took on whether Arc Thrift Stores’ employee classes could reach learners nationwide and cover their costs.',
  ),
  'consulting/team': consulting(
    'Meet the Team | UBLDA Consulting',
    'The student project managers and analysts of UBLDA Consulting at Michigan Ross.',
  ),
  'consulting/apply': consulting(
    'Recruitment | UBLDA Consulting',
    'The Winter 2027 recruiting timeline and interest form. U-M undergraduates of any major or class year are welcome.',
  ),
  'consulting/contact': consulting(
    'Contact Us | UBLDA Consulting',
    'Tell us what decision your organization faces. Write to the UBLDA Consulting project managers about a project or recruitment.',
  ),
}
