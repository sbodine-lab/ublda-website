// The decisions in check.mjs that need no network. tests/watch.test.ts covers them.

export const daysUntil = (day, now = Date.now()) => Math.floor((Date.parse(day) - now) / 86_400_000);

export const dueSoon = (dates, now = Date.now()) => dates.filter(({ day }) => daysUntil(day, now) <= 30);

/** The day a domain is paid until, from the registry's record. */
export function expiryOf(record) {
  const date = record.events?.find((event) => event.eventAction === "expiration")?.eventDate;
  if (!date) throw new Error("the registry gave no expiry date");
  return new Date(date).toISOString().slice(0, 10);
}

/** Google sends a closed form to /closedform and a private one to a sign-in page. */
export const formIsOpen = (page, text) =>
  page.ok && /^https:\/\/docs\.google\.com\/forms\/.+\/viewform/.test(page.url) && /entry\.\d+|FB_PUBLIC_LOAD_DATA_/.test(text);

/** True unless the script turned an empty entry down for exactly the answers it should require. */
export const scriptIsBehind = (required, reply) =>
  reply.ok !== false || !Array.isArray(reply.fields) || [...reply.fields].sort().join() !== [...required].sort().join();
