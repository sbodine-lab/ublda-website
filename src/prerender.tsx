import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from './App'

/** The words and pictures of one page as HTML. scripts/prepare-github-pages.mjs
    writes them into the page's file, so they show before any code arrives.
    One page at a time, because the address is shared. */
export async function render(address: string) {
  // The sky and a few forms read their choices from the address.
  Object.assign(globalThis, { location: new URL(address, 'https://ublda.org'), history: { state: null } })
  const failed: unknown[] = []
  const { prelude } = await prerender(
    <StaticRouter location={address}>
      <App />
    </StaticRouter>,
    { onError: (error) => void failed.push(error) },
  )
  if (failed.length) throw failed[0]
  return new Response(prelude).text()
}
