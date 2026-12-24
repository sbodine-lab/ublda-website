/* How the photo logo comes together, by how the visitor gets to it. */
export type Pace = "short" | "full";
/** Milliseconds each photo takes to its place, and between the first and the last one leaving. */
export const PACES = { short: { move: 1300, spread: 600 }, full: { move: 1700, spread: 1000 } };

/** Screens scrolled in a second that count as moving on. */
const BRISK = 0.9;

/** Whoever moves on, has been here before or has a slow device gets the short build. */
export function paceFor({ speed, returning, slow }: { speed: number; returning: boolean; slow: boolean }): Pace {
  return speed >= BRISK || returning || slow ? "short" : "full";
}

type Hints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
/** A device or connection that says it is slow. Browsers that don't say count as fast. */
export function isSlow({ deviceMemory = 8, hardwareConcurrency = 8, connection }: Partial<Hints> = navigator) {
  return deviceMemory <= 2 || hardwareConcurrency <= 2 || Boolean(connection?.saveData) || /2g|3g/.test(connection?.effectiveType ?? "");
}

/** Follows the scroll. `speed` is in screens a second, over about the last fifth of one. */
export function followScroll(now = () => performance.now()) {
  let track: [time: number, y: number][] = [[now(), scrollY]];
  const note = () => {
    const time = now();
    // One step from before stays, or a page that stutters would seem to stand still.
    const recent = track.findIndex(([then]) => time - then < 200);
    track = [...track.slice(recent < 0 ? -1 : Math.max(0, recent - 1)), [time, scrollY]];
  };
  addEventListener("scroll", note, { passive: true });
  return {
    speed: () => {
      const [end, to] = track.at(-1)!;
      const [start, from] = track[0];
      if (now() - end > 200) return 0;
      return Math.abs(to - from) / innerHeight / (Math.max(50, end - start) / 1000);
    },
    stop: () => removeEventListener("scroll", note),
  };
}
