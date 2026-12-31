// Listings live in opportunities.json so they can be refreshed without touching
// the page. `npm run opportunities:check` reports dead links, passed deadlines
// and entries that have not been re-read recently (scripts/opportunities).
import { applicationsLine } from "../../lib/siteForms.ts";
import { daysUntil } from "./calendarDay.ts";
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
  /** The group it is limited to, to follow "For". Required for a specific disability. */
  only?: string;
  /** A business program without a disability or accessibility focus. */
  general?: boolean;
  /** A sharp, freely licensed photo of the program or its event. The files are
      made by scripts/opportunities/photo.py, one for each width in
      `photoWidths`. `src` is the largest and ends in its width. */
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

/** Close enough together that every screen, from a phone to a large monitor, gets
    one sharp at the size it draws and not much more. */
const photoWidths = [1200, 1600, 2000, 2400, 3200];
export const photoFiles = ({ src, width }: Pick<NonNullable<Opportunity["photo"]>, "src" | "width">) =>
  photoWidths.filter((w) => w <= width).map((w) => [src.replace(`-${width}.webp`, `-${w}.webp`), w] as const);
/** How many times wider than its 3 by 2 frame a photo is drawn. `taller` is how
    much higher than the frame it is, for the photos that drift. */
export const beyondFrame = ({ width, height }: Pick<NonNullable<Opportunity["photo"]>, "width" | "height">, taller = 1) =>
  Math.max(1, (taller * width) / height / 1.5);

/** Every entry on file, including ones that have passed. The page uses `opportunities`. */
export const allOpportunities = data.map((entry) =>
  // The file has the plain apostrophes people type. The page shows curly ones.
  Object.fromEntries(Object.entries(entry).map(([key, value]) => [key, typeof value === "string" && !/url$/i.test(key) ? value.replaceAll("'", "’") : value])),
) as unknown as Opportunity[];
// Our own applications open and close in one place, siteForms.ts.
allOpportunities.find((o) => o.id === "ublda-consulting")!.when = applicationsLine().slice(0, -1);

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
  "Government and law",
  "Nonprofits and social impact",
];

/** Where accessibility and disability work sits in each career. */
export const niches: { field: string; work: string[] }[] = [
  { field: "Finance and accounting", work: ["Disability market research", "inclusive banking", "ABLE savings accounts"] },
  { field: "Consulting", work: ["Accessibility strategy", "inclusive hiring", "nonprofit clients"] },
  { field: "Marketing and media", work: ["Adaptive product campaigns", "captions and audio description", "disability on screen"] },
  { field: "Tech", work: ["Accessible product design", "assistive technology", "AI for access"] },
  { field: "Operations and HR", work: ["Workplace accommodations", "neurodiversity hiring", "accessible stores"] },
  { field: "Startups", work: ["Disability tech", "adaptive products", "disability-owned businesses"] },
  { field: "Health care", work: ["Disability health", "inclusive care", "assistive devices"] },
  { field: "Government and law", work: ["Disability policy", "civil rights law", "federal careers"] },
  { field: "Nonprofits and social impact", work: ["Independent living", "adaptive sports", "campus advocacy"] },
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

/** A date to apply or register by. Some entries only carry the day an event starts. */
export const applyBy = (o: Opportunity) => (o.deadline && o.deadline !== o.starts ? o.deadline : undefined);

/** The same date while it is still ahead. */
export function dueBy(o: Opportunity, now = new Date()) {
  const by = applyBy(o);
  return by && daysUntil(by, now) >= 0 ? by : undefined;
}

const ended = (o: Opportunity, now: Date) =>
  Boolean(o.starts) && daysUntil(o.ends ?? o.starts!, now) < 0;

/** One round can close while another takes applications all year. */
const rolling = (o: Opportunity) => /\brolling\b/i.test(o.when);
const closed = (o: Opportunity, now: Date) => Boolean(applyBy(o)) && !dueBy(o, now) && !rolling(o);

/** The deadline or the event itself is behind us. */
export const passed = (o: Opportunity, now = new Date()) => ended(o, now) || closed(o, now);

/** "Due today", "Due tomorrow" or "12 days left". */
export function countdown(iso: string, now = new Date()) {
  const left = daysUntil(iso, now);
  if (left < 0) return "";
  if (left === 0) return "Due today";
  return left === 1 ? "Due tomorrow" : `${left} days left`;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = `(${MONTHS.join("|")})[a-z]*\\.?`;
/** The month each named part of a year is over. */
const PARTS: Record<string, number> = { early: 3, winter: 4, spring: 5, summer: 8, fall: 11 };
const NAMED = new RegExp(`\\b(?:(${Object.keys(PARTS).join("|")})\\s|${MONTH}\\s(?:(\\d{1,2})(?:(?:\\sto\\s|-)(\\d{1,2}))?,\\s)?)?(20\\d\\d)\\b`, "gi");
const isoDay = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

/** The last day of the latest time a phrase names: "April 2027" gives 2027-04-30. */
function over(phrase: string) {
  const ends = [...phrase.matchAll(NAMED)].map(([, part, month, from, to, year]) => {
    const m = part ? PARTS[part.toLowerCase()] : month ? MONTHS.indexOf(month.toLowerCase()) + 1 : 12;
    return from ? isoDay(Number(year), m, Number(to ?? from)) : isoDay(Number(year), m + 1, 0);
  });
  return ends.sort().pop();
}

/** "Opens about Mar 31" or "Applications open Jan 4", but not "Open Jan 1 to Mar 31". */
const OPENING = new RegExp(`(?:\\w+ )?\\bopens? (?:about )?${MONTH} (\\d{1,2})\\b(?:, 20\\d\\d)?(?! to )`, "i");

/** The day applications open, from `opens` or from the date line. */
function opening(o: Opportunity) {
  if (o.opens) return o.opens;
  const [, month, day] = o.when.match(OPENING) ?? [];
  const year = (o.deadline ?? over(o.when))?.slice(0, 4);
  return month && year ? isoDay(Number(year), MONTHS.indexOf(month.toLowerCase()) + 1, Number(day)) : undefined;
}

/** With no closing date posted, an opening day stops meaning "open" after this many days. */
const OPEN_FOR = 60;

/**
 * The date line without the times that have gone by, such as "Open now, closes
 * April 2027" once April is over. `stale` when any of it was dropped.
 */
function timing(o: Opportunity, now: Date) {
  const from = opening(o);
  const dated = Boolean(applyBy(o) || o.starts);
  const lapsed = !dated && !/\b(?:closes|due|deadline)\b/i.test(o.when) && from && daysUntil(from, now) < -OPEN_FOR;
  const said = from && daysUntil(from, now) <= 0 && !lapsed ? o.when.replace(OPENING, "Open now") : o.when;
  // Reading never closes, and the rest have dates of their own to go by.
  if (o.type === "Reading" || (dated && !rolling(o))) return { left: said, stale: false };
  const parts = said.split(/(?:[.;]| ·)\s/);
  const live = parts.filter((part) => {
    if (lapsed && OPENING.test(part)) return false;
    const end = over(part);
    return !end || daysUntil(end, now) >= 0;
  });
  if (live.length === parts.length) return { left: said, stale: false };
  const left = live.join("; ");
  return { left: left.charAt(0).toUpperCase() + left.slice(1), stale: true };
}

/** The date line, kept true after the dates in it have gone by. */
export function whenLabel(o: Opportunity, now = new Date()) {
  if (ended(o, now)) return o.ends ? `Ended ${shortDate(o.ends)}` : `Started ${shortDate(o.starts!)}`;
  if (closed(o, now)) return `Closed ${shortDate(applyBy(o)!)}`;
  return timing(o, now).left || "See the program page for dates";
}

/** The one date that matters now, in a few words. Empty when none is posted. */
export function nextDate(o: Opportunity, now = new Date()) {
  const by = dueBy(o, now);
  const event = o.type === "Events";
  if (o.opens && daysUntil(o.opens, now) > 0) return `${event ? "Registration opens" : "Opens"} ${shortDate(o.opens)}`;
  if (by && !notOpen(o, now)) return `${event ? "Register" : "Apply"} by ${shortDate(by)}`;
  return "";
}

/** Not taking applications right now: closed, not yet open or dates unknown. */
export function notOpen(o: Opportunity, now = new Date()) {
  if (passed(o, now) || /not (?:open|posted) yet/i.test(o.when)) return true;
  const from = opening(o);
  if (from && daysUntil(from, now) > 0) return true;
  if (o.starts || dueBy(o, now)) return false;
  const { left, stale } = timing(o, now);
  if (/\brolling\b|\bopen now\b/i.test(left)) return false;
  return stale || /closed|not posted|not announced|not yet|open each|each fall|applications open|opens|tba|expected|usually/i.test(left);
}

/** Dated entries due in the next ten weeks, soonest first. */
export const closingSoon = (now = new Date(), list = opportunities) =>
  list
    .filter((o) => {
      const by = dueBy(o, now);
      return by && !notOpen(o, now) && daysUntil(by, now) <= 70;
    })
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

/** Events with a place to go, next one first. They drop off once registration closes. */
export const inPerson = (now = new Date(), list = opportunities) =>
  list
    .filter((o) => o.type === "Events" && o.starts && o.place && !/online|virtual|worldwide/i.test(o.place) && !passed(o, now))
    .sort((a, b) => a.starts!.localeCompare(b.starts!));

/** Listings stay up for a week after they close, then leave the page without an edit. */
const LINGER = 7;
export const current = (list: Opportunity[], now = new Date()) =>
  list.filter((o) => {
    const by = closed(o, now) && applyBy(o);
    const gone = (iso: string) => daysUntil(iso, now) < -LINGER;
    return !(o.starts && gone(o.ends ?? o.starts)) && !(by && gone(by));
  });

export const opportunities = current(allOpportunities);

/** Students without a disability can take part. */
export const forEveryone = (o: Opportunity) => o.open === "Everyone" || o.open === "U-M students";
/** Every scholarship is money, also when its amount isn't posted. */
export const forMoney = (o: Opportunity) => Boolean(o.pay) || o.type === "Scholarships and grants";
/** Only for people with disabilities, or a group named in `only`. */
export const forDisabled = (o: Opportunity) => o.open === "Disabled students" || o.open === "Specific disability";

/** Who a listing is for, in a few words. */
export function whoLabel(o: Opportunity) {
  if (forDisabled(o)) return `For ${o.only ?? "people with disabilities"}`;
  if (o.open === "U-M students") return "U-M students, no disability required";
  return o.open ? "No disability required" : "Eligibility not posted";
}

/** Reading order inside a shelf: dated and open, then rolling, then not open yet. */
export function byDate(now = new Date()) {
  const keys = new Map<Opportunity, string>();
  // "0" and a date, "1" for rolling or "2" for not open, worked out once each.
  const key = (o: Opportunity) => {
    let k = keys.get(o);
    if (k === undefined) {
      const day = dueBy(o, now) ?? o.starts;
      k = notOpen(o, now) ? "2" : day ? `0${day}` : "1";
      keys.set(o, k);
    }
    return k;
  };
  return (a: Opportunity, b: Opportunity) => key(a).localeCompare(key(b));
}

const monthAndDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const shortDate = (iso: string) => monthAndDay.format(Date.parse(iso));

/** "Feb 1 to 4", "Mar 30 to Apr 4" or "May 20". */
export function eventDates(o: Pick<Opportunity, "dates" | "starts" | "ends">) {
  if (o.dates || !o.starts) return o.dates ?? "";
  const from = shortDate(o.starts);
  if (!o.ends || o.ends === o.starts) return from;
  const to = shortDate(o.ends);
  return `${from} to ${to.slice(0, 3) === from.slice(0, 3) ? to.slice(4) : to}`;
}

/** Everything about an entry that belongs on a calendar and has not passed. */
export function calendarDates(o: Opportunity, now = new Date()) {
  const by = dueBy(o, now);
  const out: { key: string; title: string; from: string; to: string; alarm: boolean }[] = [];
  if (by) out.push({ key: "deadline", title: `Deadline: ${o.name}`, from: by, to: by, alarm: true });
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

export const SAVED_OPPORTUNITIES = "ublda:saved-opportunities";
let unsynced: string[] | undefined;

/** The shortlist lives only in this browser. Private modes can refuse storage. */
export function readSaved(): string[] {
  try {
    const ids: unknown = unsynced ?? JSON.parse(localStorage.getItem(SAVED_OPPORTUNITIES) ?? "[]");
    return Array.isArray(ids) ? opportunities.filter((o) => ids.includes(o.id)).map((o) => o.id) : [];
  } catch {
    return [];
  }
}
export function writeSaved(ids: string[]) {
  try {
    localStorage.setItem(SAVED_OPPORTUNITIES, JSON.stringify(ids));
    unsynced = undefined;
  } catch {
    // A failed write must not lose edits when storage still allows reads.
    unsynced = ids;
  }
}
