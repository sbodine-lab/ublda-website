import type { Place } from "./path";

/** One number, the scroll position as the camera follows it, moves everything on
    a consulting page. The words of the opening register their timeline here and
    the flight plays it, so words and camera can never drift apart. */
export const follow: { timeline?: gsap.core.Timeline; measure?: () => void } = {};

/** Follows a moving value like a weight on a damped spring: no jerk when a mouse
    wheel jumps, no overshoot and no trailing on. */
export function spring(quickness: number) {
  let at = NaN;
  let speed = 0;
  return {
    set(value: number) {
      at = value;
      speed = 0;
    },
    to(goal: number, seconds: number) {
      if (Number.isNaN(at)) at = goal;
      const off = at - goal;
      const fade = Math.exp(-quickness * seconds);
      const push = (speed + quickness * off) * seconds;
      speed = (speed - quickness * push) * fade;
      at = goal + (off + push) * fade;
      if (Math.abs(at - goal) < 0.05 && Math.abs(speed) < 1) {
        at = goal;
        speed = 0;
      }
      return at;
    },
  };
}

export type Page = { climbFrom?: number; climbTo?: number; endFrom: number; endTo: number; screen: number };

export function placeOn(page: Page, y: number): Place {
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const { climbFrom, climbTo, endFrom, endTo, screen } = page;
  const opening = climbFrom !== undefined && climbTo !== undefined;
  return {
    climb: opening ? clamp((y - climbFrom) / (climbTo - climbFrom)) : 1,
    leave: opening ? clamp((y - climbTo) / screen) : 1,
    land: clamp((y + screen - endFrom) / (endTo - endFrom)),
    rise: Math.max(0, (y + screen - endFrom) / screen),
  };
}
