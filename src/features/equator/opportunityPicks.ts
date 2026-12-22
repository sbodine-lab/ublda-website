import data from "./opportunityPicks.json" with { type: "json" };
import { byDate, eventDates, forDisabled, forEveryone, notOpen, opportunities, passed, type Opportunity } from "./opportunityList.ts";

// Hand-picked lists for the opening view of /opportunities, kept as ids in
// opportunityPicks.json. Anything past its date drops out by itself and each
// mosaic tile moves to its next open pick every week. When a list runs out, or
// its listings are removed, it refills from opportunities.json by rule.

export type Tile = { look: string; ids: string[]; big?: Record<string, [sum: string, text: string]> };
export const picks = data as unknown as {
  mosaic: Tile[];
  atMichigan: string[];
  sums: Record<"everyone" | "disability", [id: string, sum: string][]>;
  programs: string[];
};

const byId = new Map(opportunities.map((o) => [o.id, o]));

export const pick = (ids: string[], now = new Date()) =>
  ids.map((id) => byId.get(id)).filter((o): o is Opportunity => Boolean(o) && !passed(o!, now));

/** Whole weeks since a Monday, so everyone sees the same tiles until the next one. */
export const week = (now = new Date()) =>
  Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 21)) / 604_800_000);

/** The Monday to Sunday these picks are up for: "Dec 21 to 27" or "Dec 28 to Jan 3". */
export function weekDates(now = new Date()) {
  const monday = Date.UTC(2026, 11, 21) + week(now) * 604_800_000;
  const iso = (days: number) => new Date(monday + days * 86_400_000).toISOString().slice(0, 10);
  return eventDates({ starts: iso(0), ends: iso(6) });
}

type Rule = (o: Opportunity) => boolean;

/** This week's pick from a list: something open or about to open when there is one. */
export function thisWeek(live: Opportunity[], now = new Date()) {
  const open = live.filter((o) => !notOpen(o, now) || o.opens);
  const pool = open.length ? open : live;
  return pool.length ? pool[Math.max(0, week(now)) % pool.length] : undefined;
}

/** Listings that fit a rule, open ones first. */
const matching = (rule: Rule, now: Date, skip: Set<string>) =>
  opportunities.filter((o) => !o.general && !skip.has(o.id) && !passed(o, now) && rule(o)).sort(byDate(now));

/** A list topped up to its full length with listings that fit the rule. */
function topUp(ids: string[], rule: Rule, now: Date) {
  const kept = pick(ids, now);
  return [...kept, ...matching(rule, now, new Set(ids))].slice(0, ids.length);
}

/** "$4,000 stipend" gives "$4,000". Ranges and pools give nothing. */
export function figure(o: Opportunity): string | undefined {
  const m = o.pay?.match(/^(Up to )?(\$[\d,]+)( an hour)?(?! to | or |\+| in | prize pool| per )/);
  if (!m || !/^(\D|$)/.test(o.pay!.slice(m[0].length))) return undefined;
  const label = m[1] ? "Up to" : m[3] ? "Per hour" : "";
  return label ? `${label}|${m[2]}` : m[2];
}

const event: Rule = (o) => o.type !== "Reading" && Boolean(o.hook);
const tileRules: Record<string, Rule> = {
  photo: (o) => event(o) && Boolean(o.photo),
  sum: (o) => event(o) && Boolean(figure(o)),
  logo: (o) => event(o) && !o.logoDark,
  words: (o) => event(o) && o.hook!.length <= 26,
  tint: (o) => event(o) && !o.logoDark,
  wide: (o) => event(o) && !o.logoDark,
  read: (o) => o.type === "Reading" && Boolean(o.hook),
};

/** The hook without the amount already set large above it. */
const afterSum = (hook: string, sum: string) =>
  hook.startsWith(`${sum} `) ? hook.charAt(sum.length + 1).toUpperCase() + hook.slice(sum.length + 2) : hook;

export function mosaic(now = new Date()) {
  const chosen = picks.mosaic.map((tile) => ({ tile, o: thisWeek(pick(tile.ids, now), now) }));
  const used = new Set(chosen.flatMap(({ o }) => (o ? [o.id] : [])));
  return chosen.flatMap(({ tile, o }) => {
    const shown = o ?? thisWeek(matching((c) => forEveryone(c) && tileRules[tile.look](c), now, used), now);
    if (!shown) return [];
    used.add(shown.id);
    const sum = tile.look === "sum" ? figure(shown)?.split("|").pop() : undefined;
    return [{ look: tile.look, o: shown, big: tile.big?.[shown.id] ?? (sum ? ([sum, afterSum(shown.hook!, sum)] as [string, string]) : undefined) }];
  });
}

export const atMichigan = (now = new Date()) => topUp(picks.atMichigan, (o) => Boolean(o.michigan), now);

export const programs = (now = new Date()) =>
  topUp(picks.programs, (o) => forDisabled(o) && Boolean(o.hook) && ["Internships and jobs", "Fellowships and mentoring"].includes(o.type), now);

export function sums(who: "everyone" | "disability", now = new Date()) {
  const listed = new Map(picks.sums[who]);
  const fits = who === "everyone" ? forEveryone : forDisabled;
  return topUp([...listed.keys()], (o) => fits(o) && Boolean(figure(o)), now).map((o) => ({ o, sum: listed.get(o.id) ?? figure(o)! }));
}
