/* The photo logo comes in several mixes, each checked by eye. Every visit
   shows one that this browser hasn't had lately. */
const STORE = "ublda-photo-mixes";
/** So many mixes always wait, or the last ones would come in a set order. */
const WAITING = 4;

/** Picks a mix that isn't among those seen lately. It leans toward the ones that
    share the fewest photos with the last one. `mixes` lists the photos in each. */
export function nextMix(mixes: number[][], seen: number[], random = Math.random) {
  const lately = seen.slice(-(mixes.length - WAITING));
  const last = new Set(mixes[lately.at(-1) ?? -1]);
  const shared = (mix: number) => mixes[mix].filter((photo) => last.has(photo)).length;
  const open = mixes.map((_, mix) => mix).filter((mix) => !lately.includes(mix));
  if (last.size) open.sort((a, b) => shared(a) - shared(b)).splice(Math.ceil(open.length / 2));
  return open[Math.floor(random() * open.length)];
}

export function readSeen(count: number): number[] {
  try {
    const seen: unknown = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(seen) ? seen.filter((mix) => Number.isInteger(mix) && mix >= 0 && mix < count) : [];
  } catch {
    return [];
  }
}
export function writeSeen(seen: number[], count: number) {
  try {
    localStorage.setItem(STORE, JSON.stringify(seen.slice(-(count - WAITING))));
  } catch {
    // Without storage the next visit may show the same mix.
  }
}
