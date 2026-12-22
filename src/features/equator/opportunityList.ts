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
  /** The group it is limited to, to follow "For". Required for a specific disability. */
  only?: string;
  /** A business program without a disability or accessibility focus. */
  general?: boolean;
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

/** Every entry on file, including ones that have passed. The page uses `opportunities`. */
export const allOpportunities = data as Opportunity[];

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
export const closingSoon = (now = new Date(), list = opportunities) =>
  list
    .filter((o) => {
      const by = applyBy(o);
      return by && !notOpen(o, now) && daysUntil(by, now) >= 0 && daysUntil(by, now) <= 70;
    })
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

/** Events with a place to go, next one first. Past ones drop off. */
export const inPerson = (now = new Date(), list = opportunities) =>
  list
    .filter((o) => o.type === "Events" && o.starts && o.place && !/online|virtual|worldwide/i.test(o.place) && !ended(o, now))
    .sort((a, b) => a.starts!.localeCompare(b.starts!));

/** The deadline or the event itself is behind us. */
export const passed = (o: Opportunity, now = new Date()) => {
  const by = applyBy(o);
  return ended(o, now) || Boolean(by && daysUntil(by, now) < 0);
};

/** Listings stay up for a week after they close, then leave the page without an edit. */
export const LINGER = 7;
export const current = (list: Opportunity[], now = new Date()) =>
  list.filter((o) => {
    const by = applyBy(o);
    const gone = (iso: string) => daysUntil(iso, now) < -LINGER;
    return !(o.starts && gone(o.ends ?? o.starts)) && !(by && gone(by));
  });

export const opportunities = current(allOpportunities);

/** Students without a disability can take part. */
export const forEveryone = (o: Opportunity) => o.open === "Everyone" || o.open === "U-M students";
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
export function eventDates(o: Pick<Opportunity, "dates" | "starts" | "ends">) {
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
