// What happens in the sky while the visitor sits still.
import { wanted } from "./overhead.ts";

/** Seconds since the visitor last moved, scrolled, touched or typed. */
export function stillness() {
  let moved = performance.now();
  let [x, y] = [-1, -1];
  const stir = (event: Event) => {
    if (event.type === "pointermove") {
      // Browsers also send this when the page moves under a resting pointer,
      // and some mice tremble by themselves.
      const { screenX, screenY } = event as PointerEvent;
      if (Math.hypot(screenX - x, screenY - y) < 4) return;
      [x, y] = [screenX, screenY];
    }
    moved = performance.now();
  };
  const signs = ["pointermove", "pointerdown", "touchmove", "wheel", "scroll", "keydown", "visibilitychange"];
  // Asked for in the address, a shooting star doesn't wait for stillness.
  if (!wanted().includes("star"))
    for (const sign of signs) document.addEventListener(sign, stir, { passive: true, capture: true });
  return {
    seconds: (now: number) => Math.max(0, now - moved) / 1000,
    stop: () => {
      for (const sign of signs) document.removeEventListener(sign, stir, { capture: true });
    },
  };
}

export type ShootingStar = {
  /** Where it starts and ends in the picture: right and up, twice. */
  path: [number, number, number, number];
  /** Seconds since it appeared. */
  age: number;
};

/** How long one can be seen, with its trail. */
const LASTS = 1.3;
const between = (least: number, most: number) => least + Math.random() * (most - least);

/** Lets a shooting star fall once someone has sat still for a while, then now
    and then until they move. */
export function shootingStars(
  // Many phones lock themselves after 30 seconds.
  patience = matchMedia("(pointer: coarse)").matches ? 20 : 30,
  asked = wanted().includes("star"),
) {
  const wait = asked ? 4 : patience;
  let due = wait;
  let began = -Infinity;
  let path: ShootingStar["path"] = [0, 0, 0, 0];
  return (now: number, still: number, clear: boolean, moon: boolean): ShootingStar | undefined => {
    if (still < wait) due = wait;
    else if (clear && still >= due) {
      began = now;
      due = still + (asked ? 8 : between(80, 200));
      // Both ways lead out from high above the building and stay clear of the
      // menu. With the moon on the right it falls on the left.
      const [x, y] = [between(-0.03, 0.03), between(-0.02, 0.02)];
      path = moon || Math.random() < 0.35
        ? [-1 + x, 1.09, -1.25 + x, 0.94 + y]
        : [-0.73 + x, 1.15, -0.54 + x, 0.92 + y];
    }
    const age = (now - began) / 1000;
    return age < LASTS ? { path, age } : undefined;
  };
}
