// Facts about each page in the schema.org format that search engines read.
// scripts/prepare-github-pages.mjs writes them into the page's static HTML.
import { recaps } from '../features/equator/recaps.ts'
import { speakers } from '../features/equator/speakerProfiles.ts'
import { events } from './events.ts'
import { PAGE_TITLES } from './pageTitles.ts'
import { ROUTE_META, SITE_ORIGIN } from './routeMeta.ts'

const url = (route: string) => `${SITE_ORIGIN}/${route}`
const plain = (text: string) => text.replaceAll('\u2060', '')
const CLUB = { '@type': 'Organization', '@id': `${SITE_ORIGIN}/#club`, name: 'UBLDA', url: url('') }

const club = {
  ...CLUB,
  alternateName: 'Undergraduate Business Leaders for Diverse Abilities',
  description: ROUTE_META[''].description,
  foundingDate: '2026',
  email: 'snaber@umich.edu',
  logo: `${SITE_ORIGIN}/logo-1000.png`,
  address: {
    '@type': 'PostalAddress', streetAddress: '701 Tappan Avenue', addressLocality: 'Ann Arbor',
    addressRegion: 'MI', postalCode: '48109', addressCountry: 'US',
  },
  sameAs: ['https://www.linkedin.com/company/ublda/', 'https://www.instagram.com/michiganublda/'],
}
const site = { '@type': 'WebSite', name: 'UBLDA', alternateName: club.alternateName, url: url(''), publisher: { '@id': CLUB['@id'] } }

const person = (id: string) => {
  const { name, fullRole, role } = speakers.find((s) => s.id === id)!
  return { '@type': 'Person', name, description: plain(fullRole ?? role), image: `${SITE_ORIGIN}/guests/${id}-900.webp`, url: url(`speakers/${id}`) }
}

/** Our own events. BLDA's are left to BLDA. */
export const EVENT_PAGES: Record<string, { id: string; start: string; end: string }> = {
  'events/december-panel': { id: 'disability-business-opportunity-panel', start: '2026-12-03T18:00:00-05:00', end: '2026-12-03T19:30:00-05:00' },
  'events/arc-thrift': { id: 'lloyd-lewis-arc-thrift', start: '2026-04-16T18:00:00-04:00', end: '2026-04-16T19:00:00-04:00' },
  'events/nestidd': { id: 'andrew-parker-nestidd', start: '2026-03-11T19:00:00-04:00', end: '2026-03-11T20:00:00-04:00' },
}
const event = (route: string) => {
  const { id, start, end } = EVENT_PAGES[route]
  const { title, location } = events.find((e) => e.id === id)!
  return {
    '@type': 'Event', name: title, description: ROUTE_META[route].description, url: url(route), startDate: start, endDate: end,
    image: SITE_ORIGIN + ROUTE_META[route].image,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: location, address: club.address },
    organizer: CLUB,
    performer: recaps[`/${route}`].people.map(person),
  }
}

/** Home, then each page above this one, then this one. */
const trail = (route: string) => {
  const parts = route.split('/')
  const steps = ['', ...parts.map((_, i) => parts.slice(0, i + 1).join('/'))].filter((step) => step in PAGE_TITLES)
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((step, i) => ({
      '@type': 'ListItem', position: i + 1, item: url(step),
      name: step ? PAGE_TITLES[step].split(' | ')[0] : 'UBLDA',
    })),
  }
}

/** Everything true of one page, or null for a page search engines skip. */
export function structuredData(route: string) {
  if (!(route in ROUTE_META)) return null
  const graph: object[] = route === '' ? [club, site] : [trail(route)]
  if (route in EVENT_PAGES) graph.push(event(route))
  if (route.startsWith('speakers/')) graph.push(person(route.slice('speakers/'.length)))
  return { '@context': 'https://schema.org', '@graph': graph }
}
