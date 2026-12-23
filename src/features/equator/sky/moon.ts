import { daysTo, rad, standing, type Sun, sunAlong, sunAt } from "./sun.ts";

type Vector = [number, number, number];

export type Moon = Sun & {
  /** The way to the sun from the moon's face as you look at it: right, up and
      towards you. This gives the phase and how it leans. */
  lit: Vector;
  /** Where the moon's north points on its face: right and up. */
  north: [number, number];
  /** 0 is new, 0.25 the first quarter, 0.5 full and 0.75 the last quarter. */
  phase: number;
};

// East, up and north.
const way = ({ height, bearing }: Sun): Vector => {
  const [h, b] = [height * rad, bearing * rad];
  return [Math.cos(h) * Math.sin(b), Math.sin(h), Math.cos(h) * Math.cos(b)];
};
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Where the moon stands over a place and which part of it is lit, good to
    about a third of a degree (the short formulas in the Astronomical Almanac). */
export function moonAt(time: number, latitude: number, longitude: number): Moon {
  const days = daysTo(time);
  const t = days / 36_525;
  const wave = (from: number, pace: number) => Math.sin((from + pace * t) * rad);
  const along =
    218.32 + 481267.881 * t +
    6.29 * wave(135, 477198.87) - 1.27 * wave(259.3, -413335.36) +
    0.66 * wave(235.7, 890534.22) + 0.21 * wave(269.9, 954397.74) -
    0.19 * wave(357.5, 35999.05) - 0.11 * wave(186.5, 966404.03);
  const off =
    5.13 * wave(93.3, 483202.02) + 0.28 * wave(228.2, 960400.89) -
    0.28 * wave(318.3, 6003.15) - 0.17 * wave(217.6, -407332.21);
  const moon = standing(along, off, days, latitude, longitude);
  const to = way(moon);
  const b = moon.bearing * rad;
  const right: Vector = [Math.cos(b), 0, -Math.sin(b)];
  const h = moon.height * rad;
  const up: Vector = [-Math.sin(h) * Math.sin(b), Math.cos(h), -Math.sin(h) * Math.cos(b)];
  const sun = way(sunAt(time, latitude, longitude));
  // The moon's axis stands within two degrees of square to the sun's path.
  const pole = way(standing(0, 90, days, latitude, longitude));
  const [x, y] = [dot(pole, right), dot(pole, up)];
  const long = Math.hypot(x, y);
  return {
    // Seen from the ground and not from the middle of the earth, it stands lower.
    height: moon.height - 0.95 * Math.cos(h),
    bearing: moon.bearing,
    lit: [dot(sun, right), dot(sun, up), -dot(sun, to)],
    north: [x / long, y / long],
    phase: ((((along - sunAlong(days)) / 360) % 1) + 1) % 1,
  };
}

/** The moon in the coming month when it stands in a dark sky nearest to a
    phase, for looking at one on demand. */
export function nextMoon(phase: number, latitude: number, longitude: number): Moon | undefined {
  let best: Moon | undefined;
  let least = 1;
  for (let hours = 0; hours < 30 * 24; hours += 0.5) {
    const time = Date.now() + hours * 3_600_000;
    const moon = moonAt(time, latitude, longitude);
    const off = Math.abs(((moon.phase - phase + 1.5) % 1) - 0.5);
    if (off > least || moon.height < 15 || sunAt(time, latitude, longitude).height > -8) continue;
    least = off;
    best = moon;
  }
  return best;
}
