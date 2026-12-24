/* Which turn of the picks /opportunities opens on (opportunityPicks.ts). */

/** How many turns the page's file holds, for catalogOpening.ts to choose from. */
export const TURNS = 6;

const STORE = "ublda:opportunities-turn";

/** Someone who comes back finds what they left and every other visit moves on.
    The first starts anywhere. */
export function nextTurn(turns = TURNS) {
  let last = NaN;
  try {
    last = parseInt(sessionStorage.getItem(STORE) ?? "");
  } catch {
    /* Storage is blocked. */
  }
  if (Number.isNaN(last)) return Math.floor(Math.random() * turns);
  const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return visit?.type === "back_forward" ? last : (last + 1) % turns;
}

export function keepTurn(turn: number) {
  try {
    sessionStorage.setItem(STORE, String(turn));
  } catch {
    /* Storage is blocked. The next visit starts anywhere. */
  }
}

/** The turn that is already on screen, so the page's code takes over without swapping it. */
export function openingTurn() {
  // The build draws the page once for each turn.
  if (typeof document === "undefined") return Number(new URLSearchParams(location.search).get("turn"));
  return Number(document.documentElement.dataset.turn ?? nextTurn());
}
