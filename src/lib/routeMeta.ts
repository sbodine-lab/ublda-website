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
    'UBLDA | Disability Inclusion at Michigan Ross',
    'UBLDA is a Michigan Ross student club for disability, business and leadership, open to all U-M students. Hear from employers and advocates, build community and gain consulting experience.',
  ),
  about: club(
    'About UBLDA',
    'We build a community of U-M students who advocate for disability inclusion in business, and we connect them with recruiters, career opportunities and hands-on consulting experience.',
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
  resources: club(
    'Disability resources at U-M | UBLDA',
    'University of Michigan offices, services and groups for students with disabilities, in one place.',
  ),
  opportunities: club(
    'Opportunities in disability and business | UBLDA',
    'Internships, scholarships, conferences and founder programs for students interested in disability and business.',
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
    'Ross alum Andrew Parker returned to campus for UBLDA’s first fireside chat to talk about building a company around housing access.',
  ),
  consulting: consulting(
    'UBLDA Consulting',
    'The student-run consulting team of UBLDA at Michigan Ross. We work with businesses on accessibility and disability-related initiatives, and with nonprofits that support people with disabilities.',
  ),
  'consulting/practice': consulting(
    'About Us | UBLDA Consulting',
    'We study access across workplaces, products, services and programs for companies and nonprofits alike.',
  ),
  'consulting/work': consulting(
    'Projects | UBLDA Consulting',
    'In fall 2026, UBLDA analysts took on the business case for opening Arc Thrift Stores’ employee classes to adults across the country.',
  ),
  'consulting/team': consulting(
    'Meet the Team | UBLDA Consulting',
    'The student project managers and analysts of UBLDA Consulting at Michigan Ross.',
  ),
  'consulting/apply': consulting(
    'Recruitment | UBLDA Consulting',
    'U-M undergraduates of any major or class year can apply to join a UBLDA Consulting project team.',
  ),
  'consulting/contact': consulting(
    'Contact Us | UBLDA Consulting',
    'Tell us what decision your organization faces and the options you are considering. Contact our project managers about a project.',
  ),
}
