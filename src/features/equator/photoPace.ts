/* How the photo logo comes together, by how the visitor gets to it. */
export type Pace = "short" | "full";
/** Milliseconds each photo takes to its place, and between the first and the last one leaving. */
export const PACES = { short: { move: 1300, spread: 600 }, full: { move: 1700, spread: 1000 } };

/** Screens scrolled in a second that count as moving on. */
const BRISK = 0.9;

/** Whoever moves on or has been here before gets the short build. A slow device
    gets the same as any other. */
export function paceFor({ speed, returning }: { speed: number; returning: boolean }): Pace {
  return speed >= BRISK || returning ? "short" : "full";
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
