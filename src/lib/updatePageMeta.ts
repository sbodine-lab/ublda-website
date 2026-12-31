import { ROUTE_META, SITE_ORIGIN } from './routeMeta'
import { structuredData } from './structuredData'

/** Client navigation keeps the original HTML head, including any old noindex
    directive from a redirect or 404. Match the new page's static metadata. */
export function updatePageMeta(pathname: string) {
  const route = pathname.slice(1)
  const meta = Object.hasOwn(ROUTE_META, route) ? ROUTE_META[route] : undefined
  const head = document.head
  const url = SITE_ORIGIN + pathname
  head.querySelectorAll('[data-route-meta]').forEach(tag => tag.remove())
  if (!meta || meta.noindex) {
    const robots = document.createElement('meta')
    robots.dataset.routeMeta = ''
    robots.name = 'robots'
    robots.content = 'noindex'
    head.append(robots)
  }
  if (!meta) return

  const canonical = document.createElement('link')
  canonical.rel = 'canonical'
  canonical.href = url
  canonical.dataset.routeMeta = ''
  const facts = document.createElement('script')
  facts.type = 'application/ld+json'
  facts.dataset.routeMeta = ''
  facts.textContent = JSON.stringify(structuredData(route)).replaceAll('<', '\\u003c')
  head.append(canonical, facts)

  const values = {
    description: meta.description,
    'og:url': url,
    'og:title': meta.title,
    'og:description': meta.description,
    'og:image': SITE_ORIGIN + meta.image,
    'og:image:alt': meta.imageAlt,
    'twitter:title': meta.title,
    'twitter:description': meta.description,
    'twitter:image': SITE_ORIGIN + meta.image,
    'twitter:image:alt': meta.imageAlt,
  }
  for (const [name, content] of Object.entries(values)) {
    const attr = name.startsWith('og:') ? 'property' : 'name'
    head.querySelector(`meta[${attr}="${name}"]`)?.setAttribute('content', content)
  }
}
