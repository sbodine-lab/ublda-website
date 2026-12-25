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
    'Join UBLDA at Michigan Ross to explore disability and business through speaker events and student consulting projects. All U-M students are welcome.',
  ),
  about: club(
    'About UBLDA',
    'Meet the Michigan Ross students behind UBLDA and learn how a talk with Arc Thrift Stores led to our first consulting project.',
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
    'Ross MBA student and BLDA member who worked in audit and IT consulting at PwC. Panelist at UBLDA in December 2026.',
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
    'Write to UBLDA about joining, access needs, speakers, opportunities or press.',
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
    'Ross alum Andrew Parker joined UBLDA by video to discuss building a housing company for people with disabilities.',
  ),
  consulting: consulting(
    'UBLDA Consulting',
    'Student analysts at Michigan Ross advise companies and nonprofits on hiring, product accessibility and employee programs.',
  ),
  'consulting/practice': consulting(
    'About Us | UBLDA Consulting',
    'Learn how UBLDA analysts compare options and estimate costs for companies and nonprofits.',
  ),
  'consulting/work': consulting(
    'Projects | UBLDA Consulting',
    'Seven UBLDA analysts studied whether Arc Thrift Stores could expand its employee classes nationwide and cover the costs.',
  ),
  'consulting/team': consulting(
    'Meet the Team | UBLDA Consulting',
    'The student project managers and analysts of UBLDA Consulting at Michigan Ross.',
  ),
  'consulting/apply': consulting(
    'Recruitment | UBLDA Consulting',
    'U-M undergraduates of any major or class year can sign up for an email when Winter 2027 analyst applications open.',
  ),
  'consulting/contact': consulting(
    'Contact Us | UBLDA Consulting',
    'Tell us what decision your organization faces. Write to the UBLDA Consulting project managers about a project or recruitment.',
  ),
}
