import type { Moon } from "./moon";
import { rad, type Sun } from "./sun.ts";

type Color = [number, number, number];

export type Weather = {
  /** How much of the sky is cloud, from 0 to 1. The rest run from 0 to 1 too. */
  cover: number;
  rain: number;
  snow: number;
  fog: number;
  wind: number;
  /** Snow already lying on the ledges. */
  settled: number;
};

/** A dry sky with a little high cloud, for when the weather isn't known. */
export const FAIR: Weather = { cover: 0.3, rain: 0, snow: 0, fog: 0, wind: 0.2, settled: 0 };

// The light at a given height of the sun: the sky overhead and low down, the
// glow round the sun, what the sun and the open sky put on a wall, clouds in
// the light and in the shade, and how strongly lit rooms show against it.
type Tones = {
  zenith: Color; horizon: Color; glow: Color;
  sunlight: Color; shade: Color;
  bright: Color; dim: Color;
  lamps: number;
};
const TONES: [number, Tones][] = [
  [-10, {
    zenith: [0.005, 0.016, 0.052], horizon: [0.036, 0.092, 0.165], glow: [0, 0, 0],
    sunlight: [0.085, 0.15, 0.26], shade: [0.03, 0.062, 0.115],
    bright: [0.056, 0.11, 0.19], dim: [0.03, 0.062, 0.12], lamps: 1,
  }],
  [-5, {
    zenith: [0.01, 0.034, 0.115], horizon: [0.16, 0.17, 0.27], glow: [0.42, 0.17, 0.07],
    sunlight: [0.04, 0.05, 0.1], shade: [0.085, 0.12, 0.21],
    bright: [0.3, 0.17, 0.2], dim: [0.06, 0.08, 0.16], lamps: 1,
  }],
  [-1, {
    zenith: [0.03, 0.062, 0.18], horizon: [0.7, 0.29, 0.16], glow: [1.5, 0.5, 0.14],
    sunlight: [0.3, 0.12, 0.06], shade: [0.2, 0.2, 0.32],
    bright: [1.05, 0.45, 0.3], dim: [0.2, 0.15, 0.25], lamps: 0.92,
  }],
  [3, {
    zenith: [0.04, 0.11, 0.29], horizon: [0.9, 0.46, 0.22], glow: [1.6, 0.68, 0.2],
    sunlight: [1.7, 0.74, 0.28], shade: [0.2, 0.21, 0.3],
    bright: [1.35, 0.72, 0.42], dim: [0.32, 0.25, 0.34], lamps: 0.72,
  }],
  [10, {
    zenith: [0.042, 0.15, 0.4], horizon: [0.42, 0.52, 0.66], glow: [0.75, 0.5, 0.26],
    sunlight: [1.35, 0.88, 0.5], shade: [0.3, 0.36, 0.48],
    bright: [1.45, 1.2, 0.95], dim: [0.42, 0.44, 0.54], lamps: 0.42,
  }],
  [24, {
    zenith: [0.03, 0.132, 0.42], horizon: [0.26, 0.47, 0.78], glow: [0.3, 0.3, 0.26],
    sunlight: [0.98, 0.8, 0.6], shade: [0.3, 0.38, 0.5],
    bright: [1.45, 1.42, 1.36], dim: [0.5, 0.58, 0.7], lamps: 0.3,
  }],
  [55, {
    zenith: [0.025, 0.12, 0.42], horizon: [0.2, 0.43, 0.8], glow: [0.14, 0.18, 0.2],
    sunlight: [0.98, 0.84, 0.66], shade: [0.31, 0.4, 0.53],
    bright: [1.5, 1.5, 1.48], dim: [0.54, 0.64, 0.78], lamps: 0.26,
  }],
];

export type Light = Tones & Weather & {
  /** Which way the light comes from, in the picture's own directions. */
  from: Color;
  /** How high the shadow of the building across the courtyard stands. */
  shadow: number;
  /** 0 at night, 1 by day. */
  day: number;
  /** How far the moon is across its path and how high it has climbed, each
      from 0 to 1, then how strongly it shows. */
  moon: Color;
  /** The way to the sun from its face: right, up and towards the viewer. */
  moonSun: Color;
  /** Where north is on its face: right and up. Then how much of it is lit. */
  moonFace: Color;
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: Color, b: Color, k: number): Color =>
  [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const step = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const tint = (c: Color, by: Color): Color => [c[0] * by[0], c[1] * by[1], c[2] * by[2]];

function tonesAt(height: number): Tones {
  const last = TONES.length - 1;
  let i = 0;
  while (i < last - 1 && height > TONES[i + 1][0]) i++;
  const [low, a] = TONES[i];
  const [high, b] = TONES[i + 1];
  const k = Math.min(1, Math.max(0, (height - low) / (high - low)));
  const c = {} as Tones;
  for (const key of Object.keys(a) as (keyof Tones)[]) {
    if (key === "lamps") c.lamps = mix(a.lamps, b.lamps, k);
    else c[key] = blend(a[key], b[key], k);
  }
  return c;
}

// The picture looks east. The sun comes up behind the building and is round to
// the right of it soon after, then crosses to the left and sets behind the
// viewer. Kept a little to the front, so the wall is lit for most of the day.
function turnOf({ height, bearing }: Sun) {
  if (bearing < 150) return mix(1, -0.85, step(-1, 5, height));
  return bearing < 180 ? mix(-0.85, -1.05, (bearing - 150) / 30)
    : Math.max(-2.3, -1.05 - ((bearing - 180) / 60) * 0.75);
}

// The picture shows a small piece of the eastern sky, where the real moon
// passes for an hour or two a night. So its whole path is drawn in that piece:
// it comes up behind the roof when it really rises and goes down when it sets.
function moonlight(moon: Moon | undefined, sun: Sun, south: boolean): Pick<Light, "moon" | "moonSun" | "moonFace"> {
  if (!moon) return { moon: [0.5, 1, 0], moonSun: [0, 0, 1], moonFace: [0, 1, 1] };
  const east = Math.cos(moon.height * rad) * Math.sin(moon.bearing * rad);
  return {
    moon: [
      0.5 - 0.5 * (south ? -east : east),
      Math.min(1, Math.max(0, moon.height / 60)) ** 0.7,
      step(-2, 0, moon.height) * step(-1, -8, sun.height),
    ],
    moonSun: moon.lit,
    moonFace: [...moon.north, (1 + moon.lit[2]) / 2],
  };
}

/** Everything the drawing needs to know about the hour and the weather. */
export function lightOf(sun: Sun, weather: Weather, south = false, moon?: Moon): Light {
  const { height } = sun;
  // South of the equator the midday sun stands in the north.
  const bearing = south ? (540 - sun.bearing) % 360 : sun.bearing;
  const tones = tonesAt(height);
  const day = step(-6, 9, height);
  if (bearing < 180) {
    // Mornings run pinker than evenings.
    const low = step(-7, -1, height) * step(16, 5, height);
    const rose: Color = [1 - 0.06 * low, 1 - 0.05 * low, 1 + 0.22 * low];
    tones.horizon = tint(tones.horizon, rose);
    tones.glow = tint(tones.glow, rose);
    tones.bright = tint(tones.bright, rose);
  }
  // Cloud and rain take the color out of the sky and the edge off the light.
  const grey = Math.max(step(0.6, 1, weather.cover), weather.fog);
  const wet = Math.max(weather.rain, weather.snow * 0.4);
  const sum = tones.shade[0] * 0.3 + tones.shade[1] * 0.5 + tones.shade[2] * 0.2;
  // Cloud shuts out the last of the light early.
  const dark = (1 - 0.6 * weather.rain) * mix(0.42, 1, step(-7, 6, height));
  // Grey by day and slate at night.
  const flat: Color = [
    sum * mix(1, 1.3, day) * dark,
    sum * mix(1.4, 1.42, day) * dark,
    sum * mix(1.95, 1.58, day) * dark,
  ];
  tones.zenith = blend(tones.zenith, tint(flat, [0.72, 0.76, 0.84]), grey * 0.94);
  tones.horizon = blend(tones.horizon, tint(flat, [1.3, 1.26, 1.2]), grey * 0.88);
  tones.bright = blend(tones.bright, tint(flat, [1.5, 1.48, 1.44]), grey * 0.92);
  tones.dim = blend(tones.dim, tint(flat, [0.74, 0.77, 0.83]), grey * 0.92);
  tones.glow = tint(tones.glow, [1 - 0.8 * grey, 1 - 0.8 * grey, 1 - 0.8 * grey]);
  const sunny = 1 - 0.97 * grey;
  tones.sunlight = tint(tones.sunlight, [sunny, sunny, sunny]);
  const fill = (1 + 0.15 * grey) * (1 - 0.45 * weather.rain);
  tones.shade = tint(blend(tones.shade, flat, grey * 0.35), [fill, fill, fill]);
  tones.lamps = mix(tones.lamps, 1, 0.55 * grey * (0.5 + 0.5 * wet) * day);

  // At night a little light from the town falls on the walls from behind the viewer.
  const turn = turnOf({ height, bearing });
  const climb = Math.max(height, 0) * rad;
  const from: Color = height < -4
    ? [-0.608, 0.507, 0.61]
    : [Math.sin(turn) * Math.cos(climb), Math.sin(climb), Math.cos(turn) * Math.cos(climb)];
  return {
    ...tones,
    ...weather,
    from,
    shadow: height < -4 ? -20 : 11.5 - 32 * Math.tan(climb),
    day,
    ...moonlight(moon, sun, south),
  };
}

/** The light part of the way from one sky to another, and `b` itself once the
    two can't be told apart. */
export function between(a: Light, b: Light, k: number): Light {
  const c = {} as Record<string, number | Color>;
  let most = 0;
  for (const key of Object.keys(b) as (keyof Light)[]) {
    const [from, to] = [a[key], b[key]];
    if (typeof to === "number") {
      c[key] = mix(from as number, to, k);
      most = Math.max(most, Math.abs(to - (from as number)));
    } else {
      c[key] = blend(from as Color, to, k);
      to.forEach((x, i) => (most = Math.max(most, Math.abs(x - (from as Color)[i]))));
    }
  }
  return most < 1e-3 ? b : (c as Light);
}
