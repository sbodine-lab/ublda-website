import data from "./opportunityPicks.json" with { type: "json" };
import { week } from "./calendarDay.ts";
import { byDate, eventDates, forDisabled, forEveryone, inPerson, nextDate, notOpen, opportunities, passed, type Opportunity } from "./opportunityList.ts";

// Hand-picked lists for the opening view of /opportunities, kept as ids in
// opportunityPicks.json. Anything past its date drops out by itself. Every week
// each mosaic tile gets a new hand of up to five listings, and every visit
// shows another one of them. The other sections move on with each visit too.
// Lists fill up from opportunities.json by rule.
//
// `turn` counts visits. The same turn always gives the same page.

type Tile = { look: string; ids: string[]; big?: Record<string, [sum: string, text: string]> };
export const picks = data as unknown as {
  mosaic: Tile[];
  atMichigan: string[];
  sums: Record<"everyone" | "disability", [id: string, sum: string][]>;
  programs: string[];
};

const byId = new Map(opportunities.map((o) => [o.id, o]));

export const pick = (ids: string[], now = new Date()) =>
  ids.map((id) => byId.get(id)).filter((o): o is Opportunity => Boolean(o) && !passed(o!, now));

/** The Monday to Sunday these picks are up for: "Dec 21 to 27" or "Dec 28 to Jan 3". */
export function weekDates(now = new Date()) {
  const monday = Date.UTC(2026, 11, 21) + week(now) * 604_800_000;
  const iso = (days: number) => new Date(monday + days * 86_400_000).toISOString().slice(0, 10);
  return eventDates({ starts: iso(0), ends: iso(6) });
}

type Rule = (o: Opportunity) => boolean;

/** Starts a list further along and brings what it passed over round to the end. */
const from = <T>(list: T[], start: number) => list.map((_, i) => list[(i + start) % list.length]);

/** What is open or about to open, when that is enough to fill a section. */
function ready(live: Opportunity[], now: Date, enough = 1) {
  const open = live.filter((o) => !notOpen(o, now) || nextDate(o, now));
  return open.length >= enough ? open : [...open, ...live.filter((o) => !open.includes(o))];
}

/** Listings that fit a rule, open ones first. */
const matching = (rule: Rule, now: Date, skip: Set<string>) =>
  opportunities.filter((o) => !o.general && !skip.has(o.id) && !passed(o, now) && rule(o)).sort(byDate(now));

/** The picks, then others that fit the rule. */
const inLine = (ids: string[], rule: Rule, now: Date) => [...pick(ids, now), ...matching(rule, now, new Set(ids))];

/** As many as there is room for, and the ones after them on later turns. */
const dealt = (line: Opportunity[], room: number, turn: number) => from(line, line.length > room ? turn * room : 0).slice(0, room);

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
  words: (o) => event(o) && o.hook!.length <= 38,
  tint: (o) => event(o) && !o.logoDark,
  wide: (o) => event(o) && !o.logoDark,
  read: (o) => o.type === "Reading" && Boolean(o.hook),
};

/** The hook without the amount already set large above it. */
const afterSum = (hook: string, sum: string) =>
  hook.startsWith(`${sum} `) ? hook.charAt(sum.length + 1).toUpperCase() + hook.slice(sum.length + 2) : hook;

/** Listings a tile can show in one week. */
const HAND = 5;

/** This week's listings for each tile. None is in two tiles. */
export function hands(now = new Date()) {
  const chosen = picks.mosaic.map((tile) => from(ready(pick(tile.ids, now).filter((o) => tile.look !== "photo" || o.photo), now), Math.max(0, week(now))).slice(0, HAND));
  // What another tile has picked by hand stays there, also in the weeks it rests.
  const used = new Set(picks.mosaic.flatMap((tile) => tile.ids));
  for (let round = 0; round < HAND; round++)
    picks.mosaic.forEach((tile, i) => {
      if (chosen[i].length > round) return;
      const more = matching((o) => forEveryone(o) && tileRules[tile.look](o), now, used);
      // A tile that would be empty takes anything. The rest only take what is open.
      const fit = chosen[i].length ? more.filter((o) => !notOpen(o, now)) : ready(more, now);
      const next = fit[Math.max(0, week(now)) % fit.length];
      if (!next) return;
      used.add(next.id);
      chosen[i].push(next);
    });
  return chosen;
}

export function mosaic(now = new Date(), turn = 0) {
  const week = hands(now);
  return picks.mosaic.flatMap((tile, i) => {
    const shown = week[i][turn % week[i].length];
    if (!shown) return [];
    const sum = tile.look === "sum" ? figure(shown)?.split("|").pop() : undefined;
    return [{ look: tile.look, o: shown, big: tile.big?.[shown.id] ?? (sum ? ([sum, afterSum(shown.hook!, sum)] as [string, string]) : undefined) }];
  });
}

/** The mosaic and the photo beside Go in person, which is never the one above. */
export function feature(turn: number, now = new Date()) {
  const tiles = mosaic(now, turn);
  const above = tiles.find((t) => t.look === "photo")?.o;
  const withPhoto = inPerson(now).filter((o) => o.photo && o !== above);
  return { tiles, lead: withPhoto[turn % withPhoto.length] as Opportunity | undefined };
}
export type Featured = ReturnType<typeof feature>;

/** The picks come first here even while they are closed, since UBLDA's own program is one. */
export const atMichigan = (now = new Date(), turn = 0) =>
  dealt(inLine(picks.atMichigan, (o) => Boolean(o.michigan), now), picks.atMichigan.length, turn);

/** Those with a logo, since the section is a wall of them. The ones at Michigan have their own section. */
export function programs(now = new Date(), turn = 0) {
  const room = picks.programs.length;
  const careers: Rule = (o) => forDisabled(o) && !o.michigan && Boolean(o.hook && o.logo) && ["Internships and jobs", "Fellowships and mentoring"].includes(o.type);
  return dealt(ready(inLine(picks.programs, careers, now), now, room), room, turn);
}

/** Closed programs only show here when hardly anything is open. */
export function sums(who: "everyone" | "disability", now = new Date(), turn = 0) {
  const listed = new Map(picks.sums[who]);
  const fits = who === "everyone" ? forEveryone : forDisabled;
  const line = inLine([...listed.keys()], (o) => fits(o) && Boolean(figure(o)), now);
  return dealt(ready(line, now, Math.min(2, listed.size)), listed.size, turn).map((o) => ({ o, sum: listed.get(o.id) ?? figure(o)! }));
}
