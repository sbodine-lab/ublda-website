/** Only for the site's versioned public assets. A module tag sends Origin,
    while the cache fill may omit it. Hosts that vary by Origin can otherwise
    miss a file already stored on the device during an offline reload. */
export function offlineAsset(response: Response): Response {
  const vary = response.headers.get('vary')?.split(',').map(field => field.trim())
  if (!vary?.some(field => field.toLowerCase() === 'origin')) return response
  const remaining = vary.filter(field => field.toLowerCase() !== 'origin')
  const headers = new Headers(response.headers)
  if (remaining.length) headers.set('vary', remaining.join(', '))
  else headers.delete('vary')
  // Fetch already decoded the body before handing us its stream.
  headers.delete('content-encoding')
  headers.delete('content-length')
  return new Response(response.body, { headers, status: response.status, statusText: response.statusText })
}
