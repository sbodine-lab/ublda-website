// Deadlines and weekly picks follow the date in Ann Arbor, wherever the reader
// is, so nobody away on break sees something open a day after it closed.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const inAnnArbor = new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" });

let hour = NaN;
let date = "";
/** The date in Ann Arbor as YYYY-MM-DD. */
export function today(now = new Date()) {
  // A date only changes on the hour, so lists that ask often get one answer.
  const asked = Math.floor(now.getTime() / HOUR);
  if (asked !== hour) {
    hour = asked;
    const [month, day, year] = inAnnArbor.format(now).split("/");
    date = `${year}-${month}-${day}`;
  }
  return date;
}

/** Calendar days from today to a date: 0 is today and past days are negative. */
export const daysUntil = (iso: string, now = new Date()) => (Date.parse(iso) - Date.parse(today(now))) / DAY;

/** Whole weeks since a Monday, so everyone sees the same picks until the next one. */
export const week = (now = new Date()) => Math.floor(-daysUntil("2026-12-21", now) / 7);
