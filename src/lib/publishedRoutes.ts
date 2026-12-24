// Every address that gets an HTML file of its own from scripts/prepare-github-pages.mjs.
// GitHub Pages answers 404 to any other, and shows "We can't find that page" until
// the site's code arrives. Without the leading slash, and without the home page.
import { AREAS, RESEARCH } from '../pages/consulting/research.ts'
import { MOVED } from './publicRoutes.ts'
import { ROUTE_META } from './routeMeta.ts'

export const PUBLISHED_ROUTES = [
  ...Object.keys(ROUTE_META).filter(Boolean),
  ...Object.keys(MOVED).map((address) => address.slice(1)).filter((route) => !route.endsWith('.html')),
  'admin',
  'unsubscribe',
  'table',
  // Retired consulting pages. movedTo in publicRoutes.ts knows where they lead.
  'consulting/leadership',
  'consulting/services',
  'consulting/insights',
  'consulting/partners',
  ...AREAS.map((area) => `consulting/services/${area.id}`),
  ...RESEARCH.map((item) => `consulting/insights/${item.id}`),
]
