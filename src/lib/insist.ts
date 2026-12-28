/* For files the page can do without until they come, on a line that drops them or
   goes silent. */

import { isOutdated, missingFile } from './outdated.ts'

/** The file isn't there, so asking again is no use. */
export class NotThere extends Error {}

/** Waits a while, or until the device says that it is back online. */
const pause = (time: number) =>
  new Promise<void>((done) => {
    const end = () => {
      clearTimeout(timer)
      removeEventListener('online', end)
      done()
    }
    const timer = setTimeout(end, time)
    addEventListener('online', end)
  })

let waiting = 0
let asking: ReturnType<typeof setInterval> | undefined
/** Browsers only notice that a line has gone silent, as when a phone changes towers,
    when something new is asked of it. So while something is on its way this asks a
    small question now and then. */
function keepAwake<T>(arrival: Promise<T>) {
  if (!waiting++) asking = setInterval(() => void fetch(location.href, { method: 'HEAD', cache: 'no-store' }).catch(() => {}), 8000)
  return arrival.finally(() => {
    if (!--waiting) clearInterval(asking)
  })
}

const TRIES = 8 // About two minutes.

/** Asks for something until it is here, a little later each time. Code that an
    update took away never comes, so then it stops. */
export async function insist<T>(ask: () => Promise<T>, gone?: AbortSignal): Promise<T> {
  for (let tried = 1; ; tried++) {
    try {
      return await keepAwake(ask())
    } catch (error) {
      if (tried === TRIES || error instanceof NotThere || gone?.aborted) throw error
      if (missingFile(error) && (await isOutdated().catch(() => false))) throw error
      await pause(1000 * 2 ** Math.min(tried - 1, 5))
    }
  }
}

/** A file's contents, however often the line drops on the way. */
export const bring = (address: string, gone?: AbortSignal) =>
  insist(async () => {
    const answer = await fetch(address, { signal: gone })
    if (answer.status === 404) throw new NotThere(address)
    if (!answer.ok) throw new Error(address)
    return answer.blob()
  }, gone)
