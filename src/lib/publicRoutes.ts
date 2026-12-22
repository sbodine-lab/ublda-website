const clubPaths = new Set(['/', '/about', '/roadmap', '/events', '/speakers', '/team', '/join', '/contact', '/accessibility', '/privacy', '/partnerships', '/community', '/resources', '/resources/did-you-know', '/opportunities', '/events/december-panel', '/events/arc-thrift', '/events/nestidd', '/speakers/page', '/speakers/bernstein', '/speakers/joshi', '/speakers/damon', '/speakers/wathore', '/speakers/lewis', '/speakers/parker'])

/** Match React Router's public URLs without exposing the retired page shells. */
export function canonicalPublicPath(pathname: string): string {
  const candidate = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  return clubPaths.has(candidate) || candidate === '/consulting' || candidate.startsWith('/consulting/') || candidate === '/advisory'
    ? candidate
    : pathname
}

export const isClubPath = (pathname: string) => clubPaths.has(pathname)
