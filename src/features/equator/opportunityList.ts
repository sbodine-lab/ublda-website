// Listings live in opportunities.json so they can be refreshed without touching
// the page. `npm run opportunities:check` reports dead links, passed deadlines
// and entries that have not been re-read recently (scripts/opportunities).
import data from "./opportunities.json" with { type: "json" };

export type Opportunity = {
  id: string;
  name: string;
  org?: string;
  /** What it is. One of `types`. */
  type: string;
  /** Careers it leads toward, from `fields`. Empty when it suits any field. */
  fields: string[];
  /** Run at U-M or by the State of Michigan for students here. */
  michigan?: boolean;
  hook?: string;
  summary: string;
  writeup?: string;
  who?: string;
  get?: string;
  when: string;
  deadline?: string;
  url: string;
  applyUrl?: string;
  links?: { label: string; url: string }[];
  note?: string;
  mark?: string;
  tags?: string;
  logo?: string;
  logoDark?: boolean;
  /** Width over height, so every logo is drawn at the same visual weight. */
  logoRatio?: number;
  verify?: boolean;
  featured?: number;
  /** First and last day of a dated event, as published. */
  starts?: string;
  ends?: string;
  /** Where the event is, short enough for a card. "Online" when it is virtual. */
  place?: string;
  /** Replaces the dates on a card when the exact days would mislead. */
  dates?: string;
  /** What it pays or awards, short enough for a card. */
  pay?: string;
  /** ISO date the next application opens, only if published. */
  opens?: string;
  /** Who can take part. */
  open?: "Disabled students" | "Everyone" | "Specific disability" | "U-M students";
  /** A freely licensed photo of the program or its event. */
  photo?: {
    src: string;
    width: number;
    height: number;
    /** CSS object-position that keeps faces in frame when the photo is cropped. */
    focus?: string;
    alt: string;
    credit: string;
    license: string;
    licenseUrl: string;
    /** The page the photo came from. */
    url: string;
    caption: string;
  };
  checked: string;
};

export const opportunities = data as Opportunity[];

/**
 * What a student wants to go into. The order follows where Ross BBAs go:
 * finance and consulting take about two thirds of them, then marketing and
 * tech (functions table, Ross BBA Employment Report 2021).
 */
export const fields = [
  "Finance and accounting",
  "Consulting",
  "Marketing and media",
  "Tech",
  "Operations and HR",
  "Startups",
  "Health care",
  "Engineering and science",
  "Government and law",
  "Nonprofits and social impact",
];

/** The six areas with a large card, and whose logos stand for each. */
export const areas: { field: string; ids: string[] }[] = [
  { field: "Finance and accounting", ids: ["goldman-sachs-neurodiversity-hiring-initiative", "citi-pre-internship-programs", "jpmorganchase-autism-at-work", "cfa-research-challenge"] },
  { field: "Consulting", ids: ["bcg-launch", "deloitte-undergraduate-case-competition", "accenture-student-leadership-program", "ey-ku-national-business-challenge"] },
  { field: "Marketing and media", ids: ["ama-foundation-collegiate-scholarships", "nrf-university-retail-challenge", "reelabilities-film-festival-new-york", "irts-summer-fellowship"] },
  { field: "Tech", ids: ["microsoft-imagine-cup", "sap-autism-at-work", "teach-access-student-academy-2027", "john-slatin-accessu-2027"] },
  { field: "Operations and HR", ids: ["shrm-foundation-future-of-work-scholarships", "mhefi-supply-chain-scholarships", "purdue-hr-case-competition", "specialisterne-usa-talent-community"] },
  { field: "Startups", ids: ["2gether-international-accelerators", "optimize-social-innovation-challenge", "venturewell-e-team", "disability-tech-business-accelerator"] },
];

export const types = [
  "Internships and jobs",
  "Fellowships and mentoring",
  "Scholarships and grants",
  "Case competitions",
  "Contests",
  "Startup programs",
  "Events",
  "Classes and groups",
  "Reading",
];

/** Shared links from before the page was sorted by field used these names. */
export const oldTypes: Record<string, string> = {
  "Scholarships and awards": "Scholarships and grants",
  "Build something": "Startup programs",
  "Business case": "Reading",
  "Conferences and events": "Events",
};

const DAY = 86_400_000;
const midnight = (iso: string) => new Date(iso + "T00:00:00");
const today = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate());

/** Calendar days from today to a date: 0 is today and past days are negative. */
export const daysUntil = (iso: string, now = new Date()) =>
  Math.round((midnight(iso).getTime() - today(now).getTime()) / DAY);

/** Days until the deadline; negative once it has passed. */
export const daysLeft = (o: Opportunity, now = new Date()) =>
  o.deadline ? daysUntil(o.deadline, now) : null;

/** A date to apply or register by. Some entries only carry the day an event starts. */
export const applyBy = (o: Opportunity) => (o.deadline && o.deadline !== o.starts ? o.deadline : undefined);

const ended = (o: Opportunity, now: Date) =>
  Boolean(o.starts) && daysUntil(o.ends ?? o.starts!, now) < 0;

/** "Due today", "Due tomorrow" or "12 days left". */
export function countdown(iso: string, now = new Date()) {
  const left = daysUntil(iso, now);
  if (left < 0) return "";
  if (left === 0) return "Due today";
  return left === 1 ? "Due tomorrow" : `${left} days left`;
}

/** Not taking applications right now: closed, not yet open or dates unknown. */
export function notOpen(o: Opportunity, now = new Date()) {
  if (ended(o, now)) return true;
  const by = applyBy(o);
  if (by && daysUntil(by, now) < 0) return true;
  if (o.opens) return daysUntil(o.opens, now) > 0;
  if (o.starts || by) return false;
  return /closed|not posted|not announced|not yet|open each|each fall|applications open|opens|tba|expected|usually/i.test(o.when);
}

/** Dated entries due in the next ten weeks, soonest first. */
export const closingSoon = (now = new Date()) =>
  opportunities
    .filter((o) => {
      const by = applyBy(o);
      return by && !notOpen(o, now) && daysUntil(by, now) >= 0 && daysUntil(by, now) <= 70;
    })
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

/** Real events with a place to go and a photo, next one first. Past ones drop off. */
export const inPerson = (now = new Date()) =>
  opportunities
    .filter((o) => o.photo && o.starts && o.place && o.place !== "Online" && !ended(o, now))
    .sort((a, b) => a.starts!.localeCompare(b.starts!));

/** Reading order inside a shelf: dated and open, then rolling, then not open yet. */
export function byDate(now = new Date()) {
  const key = (o: Opportunity) => (notOpen(o, now) ? "2" : (applyBy(o) ?? o.starts ?? "1"));
  const rank = (k: string) => (k.length > 1 ? 0 : Number(k));
  return (a: Opportunity, b: Opportunity) => {
    const x = key(a), y = key(b);
    return rank(x) - rank(y) || x.localeCompare(y);
  };
}

export const shortDate = (iso: string) =>
  midnight(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Feb 1 to 4", "Mar 30 to Apr 4" or "May 20". */
export function eventDates(o: Opportunity) {
  if (o.dates || !o.starts) return o.dates ?? "";
  const from = shortDate(o.starts);
  if (!o.ends || o.ends === o.starts) return from;
  const to = shortDate(o.ends);
  return `${from} to ${to.slice(0, 3) === from.slice(0, 3) ? to.slice(4) : to}`;
}

/** Everything about an entry that belongs on a calendar and has not passed. */
export function calendarDates(o: Opportunity, now = new Date()) {
  const by = applyBy(o);
  const out: { key: string; title: string; from: string; to: string; alarm: boolean }[] = [];
  if (by && daysUntil(by, now) >= 0) out.push({ key: "deadline", title: `Deadline: ${o.name}`, from: by, to: by, alarm: true });
  // A program running through a season (`dates`) is not a block on a calendar.
  if (o.starts && !o.dates && !ended(o, now)) out.push({ key: "event", title: o.name, from: o.starts, to: o.ends ?? o.starts, alarm: false });
  return out;
}

/** An all-day calendar file (RFC 5545) for one entry or a whole shortlist. */
export function calendarFile(list: Opportunity[], now = new Date()) {
  const compact = (iso: string) => iso.replace(/-/g, "");
  const dayAfter = (iso: string) => compact(new Date(Date.parse(iso + "T00:00:00Z") + DAY).toISOString().slice(0, 10));
  const esc = (t: string) => t.replace(/([,;\\])/g, "\\$1");
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  // Lines may not run past 75 bytes; a continuation starts with a space.
  const fold = (line: string) => {
    const out: string[] = [];
    let cur = "", size = 0;
    for (const ch of line) {
      const n = new TextEncoder().encode(ch).length;
      if (size + n > 74) { out.push(cur); cur = " "; size = 1; }
      cur += ch; size += n;
    }
    return [...out, cur].join("\r\n");
  };
  const events = list.flatMap((o) =>
    calendarDates(o, now).flatMap((d) => [
      "BEGIN:VEVENT",
      `UID:${o.id}-${d.key}@ublda.org`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.from)}`,
      `DTEND;VALUE=DATE:${dayAfter(d.to)}`,
      `SUMMARY:${esc(d.title)}`,
      ...(d.key === "event" && o.place ? [`LOCATION:${esc(o.place)}`] : []),
      `DESCRIPTION:${esc(o.applyUrl ?? o.url)}`,
      `URL:${o.applyUrl ?? o.url}`,
      ...(d.alarm ? ["BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:One week left", "END:VALARM"] : []),
      "END:VEVENT",
    ]),
  );
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UBLDA//Opportunities//EN", ...events, "END:VCALENDAR", ""].map(fold).join("\r\n");
}

const STORE = "ublda:saved-opportunities";

/** The shortlist lives only in this browser. Private modes can refuse storage. */
export function readSaved(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(ids) ? opportunities.filter((o) => ids.includes(o.id)).map((o) => o.id) : [];
  } catch {
    return [];
  }
}
export function writeSaved(ids: string[]) {
  try {
    localStorage.setItem(STORE, JSON.stringify(ids));
  } catch {
    // The list still works until the page is closed.
  }
}
