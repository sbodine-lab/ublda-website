import { page } from '../features/equator/pageLoading'
import { canonicalPublicPath } from './publicRoutes'

const site = () => import('../features/equator/site')
export const EquatorSite = page(() => site().then((m) => m.EquatorSite))

/** Brings everything the page at an address needs before it can be drawn. */
export async function loadPage(pathname: string) {
  const { pageAt, ConsultingFooter } = await site()
  const address = canonicalPublicPath(pathname)
  const parts = [EquatorSite, pageAt(address), address.startsWith('/consulting') ? ConsultingFooter : undefined]
  const here = await Promise.all(parts.map((part) => part ? part.load() : Promise.resolve(true)))
  if (here.includes(false)) throw new Error('A module of this page did not load')
}
