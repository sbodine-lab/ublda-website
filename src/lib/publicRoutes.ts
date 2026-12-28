const clubPaths = new Set(['/', '/about', '/roadmap', '/events', '/speakers', '/team', '/join', '/contact', '/accessibility', '/privacy', '/partnerships', '/community', '/resources', '/resources/did-you-know', '/opportunities', '/events/december-panel', '/events/arc-thrift', '/events/nestidd', '/speakers/page', '/speakers/bernstein', '/speakers/joshi', '/speakers/damon', '/speakers/wathore', '/speakers/lewis', '/speakers/parker'])

/** Old addresses that still get used, on signs, in emails and in our Instagram bio. */
export const MOVED: Record<string, string> = {
  '/links': '/',
  '/apply': '/consulting/apply',
  '/advisory': '/consulting',
  '/mtc': '/join',
  '/craft-night': '/events',
  '/table.html': '/table',
}
/** Where an old address leads, or undefined for one that is still in use. */
export const movedTo = (pathname: string) => MOVED[pathname]
  ?? (pathname === '/consulting/leadership' ? '/consulting/team'
    : /^\/consulting\/(services|partners|insights)(\/|$)/.test(pathname) ? '/consulting/work'
    : undefined)
const others = new Set(['/consulting', '/admin', '/unsubscribe', '/table', ...Object.keys(MOVED)])

/** The address a page is kept under, for one typed in capitals, with a slash or
    index.html at the end or with the full stop or space of the sentence it was in.
    GitHub Pages also answers /join.html. An address we don't know stays as it is. */
export function canonicalPublicPath(pathname: string): string {
  const candidate = pathname.replace(/^\/+/, '/').replace(/(?:[/.,;:!?)'"*>\]]|%(?:20|22|3e|5d|c2%a0|e2%80%(?:99|9d)))+$/i, '').replace(/(?:\/index)?\.html$/i, '').toLowerCase() || '/'
  if (candidate.startsWith('/advisory/')) return '/advisory'
  return clubPaths.has(candidate) || others.has(candidate) || candidate.startsWith('/consulting/') ? candidate : pathname
}

export const isClubPath = (pathname: string) => clubPaths.has(pathname)
