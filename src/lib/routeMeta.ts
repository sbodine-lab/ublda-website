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
    'A Michigan Ross student club on disability and business. We bring speakers to campus and run a student consulting team. Open to all U-M students.',
  ),
  about: club(
    'About UBLDA',
    'Who we are, what we do and how a talk at Ross became our first consulting project. UBLDA is the undergraduate counterpart to BLDA.',
  ),
  events: club(
    'Events | UBLDA',
    'Two fireside chats and a panel at Michigan Ross in 2026, with a founder, a retail CEO and a Michigan Supreme Court justice.',
  ),
  speakers: club(
    'Guest speakers | UBLDA',
    'The seven people who spoke with UBLDA in 2026, from a Michigan Supreme Court justice to the CEO of Arc Thrift Stores.',
  ),
  team: club(
    'Our team | UBLDA',
    'Meet the executive board and consulting team behind UBLDA.',
  ),
  join: club(
    'Join UBLDA',
    'Any U-M student can join, with or without a disability. Sign up for event invitations and club news. General membership has no application.',
  ),
  partnerships: club(
    'Partner with us | UBLDA',
    'Speak with students, support an event, propose a consulting project or recruit members of UBLDA at Michigan Ross.',
  ),
  resources: club(
    'Disability resources at U-M | UBLDA',
    'University of Michigan offices, services and groups for students with disabilities, in one place.',
  ),
  opportunities: club(
    'Opportunities in disability and business | UBLDA',
    'Internships, scholarships, conferences and founder programs for students interested in disability and business.',
  ),
  contact: club(
    'Contact UBLDA',
    'Write to the UBLDA board about joining, access needs, speakers, opportunities or press.',
  ),
  links: { ...club('Club links | UBLDA', 'Quick links to join UBLDA, see upcoming events and follow the club.'), noindex: true },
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
    'Ross alum Andrew Parker came back for UBLDA’s first fireside chat to talk about building a company around housing for people with disabilities.',
  ),
  consulting: consulting(
    'UBLDA Consulting',
    'A student consulting team at Michigan Ross for questions about employing and serving people with disabilities.',
  ),
  'consulting/practice': consulting(
    'About Us | UBLDA Consulting',
    'UBLDA Consulting is the club’s student team. It researches questions for companies and nonprofits and recommends what to do.',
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
    'Winter 2027 applications are not open yet. U-M undergraduates of any major or class year can leave their name to hear when they are.',
  ),
  'consulting/contact': consulting(
    'Contact Us | UBLDA Consulting',
    'Tell us what decision your organization faces. Write to the UBLDA Consulting project managers about a project or recruitment.',
  ),
}
