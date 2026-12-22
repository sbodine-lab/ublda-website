// Listings live in opportunities.json so they can be refreshed without touching
// the page. `npm run opportunities:check` reports dead links, passed deadlines
// and entries that have not been re-read recently (scripts/opportunities).
import data from "./opportunities.json";

export type Opportunity = {
  id: string;
  name: string;
  org?: string;
  category: string;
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
  verify?: boolean;
  featured?: number;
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

export const categories = [
  "Internships and jobs",
  "Scholarships and awards",
  "Conferences and events",
  "Build something",
  "Here at Michigan",
  "The business case",
];

// The large cards at the top of the page, in the order set by `featured`.
export const featuredIds = opportunities
  .filter((o) => o.featured)
  .sort((a, b) => a.featured! - b.featured!)
  .map((o) => o.id);

const DAY = 86_400_000;
const date = (iso: string) => new Date(iso + "T23:59:59");

/** Days until the deadline; negative once it has passed. */
export const daysLeft = (o: Opportunity, now = new Date()) =>
  o.deadline ? Math.ceil((date(o.deadline).getTime() - now.getTime()) / DAY) : null;

/** Dated entries due in the next ten weeks, soonest first. */
export const closingSoon = (now = new Date()) =>
  opportunities
    .filter((o) => {
      const left = daysLeft(o, now);
      return left !== null && left >= 0 && left <= 70;
    })
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

export const shortDate = (iso: string) =>
  date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
