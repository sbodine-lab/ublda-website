// The name of every page, used for the browser tab, search results and link previews.
// Keys are paths without the leading slash; '' is the home page. Keep them under about 60 characters.
export const PAGE_TITLES: Record<string, string> = {
  '': 'UBLDA | Disability in business at Michigan Ross',
  about: 'About UBLDA',
  roadmap: 'Our roadmap | UBLDA',
  events: 'Events | UBLDA',
  'events/december-panel': 'Disability, Business & Opportunity panel | UBLDA',
  'events/arc-thrift': 'Learning at work with Lloyd Lewis | UBLDA',
  'events/nestidd': 'Building Nestidd with Andrew Parker | UBLDA',
  speakers: 'Guest speakers | UBLDA',
  'speakers/page': 'Scott E. Page | UBLDA',
  'speakers/bernstein': 'Richard H. Bernstein | UBLDA',
  'speakers/joshi': 'Aparna Joshi | UBLDA',
  'speakers/damon': 'Zach Damon | UBLDA',
  'speakers/wathore': 'Rashi Wathore | UBLDA',
  'speakers/lewis': 'Lloyd Lewis | UBLDA',
  'speakers/parker': 'Andrew Parker | UBLDA',
  team: 'Our team | UBLDA',
  join: 'Join UBLDA',
  partnerships: 'Corporate relations | UBLDA',
  resources: 'Disability resources at U-M | UBLDA',
  'resources/did-you-know': 'Did you know? Disability resources at U-M | UBLDA',
  community: 'Community and clubs | UBLDA',
  opportunities: 'Opportunities | UBLDA',
  contact: 'Contact UBLDA',
  privacy: 'Privacy | UBLDA',
  accessibility: 'Accessibility | UBLDA',
  consulting: 'UBLDA Consulting | Student consulting at Michigan Ross',
  'consulting/practice': 'About | UBLDA Consulting',
  'consulting/work': 'Projects | UBLDA Consulting',
  'consulting/team': 'Team | UBLDA Consulting',
  'consulting/apply': 'Recruitment | UBLDA Consulting',
  'consulting/contact': 'Contact | UBLDA Consulting',
}

export function titleFor(pathname: string) {
  const route = pathname.replace(/^\/|\/$/g, '')
  return Object.hasOwn(PAGE_TITLES, route) ? PAGE_TITLES[route] : 'Page not found | UBLDA'
}
