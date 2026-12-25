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
    'Panels and fireside chats with employers, founders and advocates. All U-M students are welcome at our events.',
  ),
  speakers: club(
    'Guest speakers | UBLDA',
    'Founders, executives, scholars and advocates who have joined UBLDA panels and fireside chats at Michigan Ross.',
  ),
  team: club(
    'Our team | UBLDA',
    'Meet the student leaders behind UBLDA and find out who to contact about events, partnerships or consulting.',
  ),
  join: club(
    'Join UBLDA',
    'All U-M students can join, with or without a disability. Sign up any time for event invitations and club updates. There is no interview.',
  ),
  partnerships: club(
    'Partner with us | UBLDA',
    'Speak at an event, sponsor a program or propose a consulting project with UBLDA at Michigan Ross.',
  ),
  links: { ...club('Club links | UBLDA', 'Quick links to join UBLDA, see upcoming events and follow the club.'), noindex: true },
  'events/december-panel': club(
    'Who gets noticed? | UBLDA',
    'At our December panel, Michigan Ross professor Aparna Joshi asked students to think about how managers recognize talent.',
  ),
  'events/arc-thrift': club(
    'Learning at work | UBLDA',
    'Lloyd Lewis, CEO of Arc Thrift Stores, spoke with students at Ross about employing people with intellectual and developmental disabilities in retail.',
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
    'Tell us what decision your organization faces and the options you are considering. Contact our project managers about a project.',
  ),
}
