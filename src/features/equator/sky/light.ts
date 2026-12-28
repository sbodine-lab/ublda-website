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
/** Deep snow, thin high cloud and a few flakes, for ?sky=day-winter. The stills
    whose names have -snow in them show it, so make them again after a change. */
export const SNOW_AND_SUN: Weather = { cover: 0.35, rain: 0, snow: 0.2, fog: 0, wind: 0.15, settled: 1 };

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
    zenith: [0.007, 0.0155, 0.043], horizon: [0.038, 0.078, 0.15], glow: [0, 0, 0],
    sunlight: [0.085, 0.15, 0.26], shade: [0.03, 0.062, 0.115],
    bright: [0.062, 0.086, 0.13], dim: [0.021, 0.033, 0.06], lamps: 1,
  }],
  [-5, {
    zenith: [0.014, 0.033, 0.1], horizon: [0.17, 0.155, 0.225], glow: [0.46, 0.19, 0.08],
    sunlight: [0.04, 0.05, 0.1], shade: [0.085, 0.12, 0.21],
    bright: [0.33, 0.2, 0.2], dim: [0.05, 0.06, 0.105], lamps: 1,
  }],
  [-1, {
    zenith: [0.038, 0.074, 0.18], horizon: [0.56, 0.36, 0.3], glow: [1.6, 0.6, 0.2],
    sunlight: [0.82, 0.38, 0.21], shade: [0.2, 0.2, 0.32],
    bright: [1.12, 0.58, 0.36], dim: [0.16, 0.14, 0.19], lamps: 0.92,
  }],
  [3, {
    zenith: [0.045, 0.098, 0.23], horizon: [0.7, 0.52, 0.42], glow: [1.8, 0.86, 0.3],
    sunlight: [1.65, 0.78, 0.33], shade: [0.2, 0.21, 0.3],
    bright: [1.3, 0.83, 0.53], dim: [0.24, 0.215, 0.27], lamps: 0.72,
  }],
  [10, {
    zenith: [0.045, 0.106, 0.25], horizon: [0.62, 0.61, 0.66], glow: [0.85, 0.58, 0.3],
    sunlight: [1.4, 0.95, 0.56], shade: [0.3, 0.36, 0.48],
    bright: [1.34, 1.06, 0.8], dim: [0.31, 0.325, 0.39], lamps: 0.42,
  }],
  [24, {
    zenith: [0.044, 0.103, 0.24], horizon: [0.56, 0.67, 0.86], glow: [0.2, 0.2, 0.17],
    sunlight: [1.16, 0.96, 0.74], shade: [0.3, 0.38, 0.5],
    bright: [1.08, 1.1, 1.07], dim: [0.285, 0.335, 0.375], lamps: 0.3,
  }],
  [55, {
    zenith: [0.04, 0.097, 0.23], horizon: [0.52, 0.65, 0.88], glow: [0.1, 0.13, 0.15],
    sunlight: [1.18, 1.02, 0.82], shade: [0.31, 0.4, 0.53],
    bright: [1.1, 1.13, 1.12], dim: [0.295, 0.345, 0.39], lamps: 0.26,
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
  /** Where the trees are in their year: see seasonOf. */
  season: number;
};

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const blend = (a: Color, b: Color, k: number): Color =>
  [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const step = (from: number, to: number, x: number) => {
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

// The picture looks northwest from the Garden Walk: x runs west along the
// frosted side and z runs north along the terracotta. So the sun comes from
// behind the viewer and lights the wall in the morning, crosses to the left
// over the frosted side at noon and sets behind the building.
function towards({ height, bearing }: Sun): Color {
  const climb = Math.max(height, 0) * rad, round = bearing * rad;
  return [-Math.sin(round) * Math.cos(climb), Math.sin(climb), Math.cos(round) * Math.cos(climb)];
}

// How high the shadow of whatever stands opposite reaches up the walls: the
// tall residence across the courtyard to the east, the low parking structure
// to the south.
function shadowOf({ height, bearing }: Sun) {
  const east = 1 - step(105, 150, bearing);
  return mix(5, 13, east) - mix(38, 32, east) * Math.tan(Math.max(height, 0) * rad);
}

// The picture shows a small piece of the northern sky, where the real moon
// seldom passes. So its whole path is drawn in that piece:
// it comes up behind the roof when it really rises and goes down when it sets.
function moonlight(moon: Moon | undefined, sun: Sun): Pick<Light, "moon" | "moonSun" | "moonFace"> {
  if (!moon) return { moon: [0.5, 1, 0], moonSun: [0, 0, 1], moonFace: [0, 1, 1] };
  const east = Math.cos(moon.height * rad) * Math.sin(moon.bearing * rad);
  return {
    moon: [
      0.5 - 0.5 * east,
      Math.min(1, Math.max(0, moon.height / 60)) ** 0.7,
      step(-2, 0, moon.height) * step(-1, -8, sun.height),
    ],
    moonSun: moon.lit,
    moonFace: [...moon.north, (1 + moon.lit[2]) / 2],
  };
}

// When the trees of Ann Arbor change, by the day of the year: buds open in the
// last days of April, leaves are light green through May, turn in October and
// are down by the middle of November.
const YEAR: [number, number][] = [
  [116, 0], [128, 1], [140, 1], [166, 2], [262, 2], [292, 3], [302, 3], [319, 4],
];

/** The leaves at a moment in time, as one number: 0 is bare, 1 light green, 2
    green, 3 turned and 4 bare again. */
export function seasonOf(time: number): number {
  const now = new Date(time);
  const day = (time - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86_400_000;
  const next = YEAR.findIndex(([from]) => day < from);
  if (next < 1) return next ? 4 : 0;
  const [[from, a], [to, b]] = [YEAR[next - 1], YEAR[next]];
  return mix(a, b, (day - from) / (to - from));
}

/** Everything the drawing needs to know about the hour, the weather and the time of year. */
export function lightOf(sun: Sun, weather: Weather, moon?: Moon, season = 2): Light {
  const { height, bearing } = sun;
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
    sum * mix(0.86, 1.3, day) * dark,
    sum * mix(1.38, 1.42, day) * dark,
    sum * mix(2.35, 1.58, day) * dark,
  ];
  tones.zenith = blend(tones.zenith, tint(flat, [0.72, 0.76, 0.84]), grey * 0.94);
  tones.horizon = blend(tones.horizon, tint(flat, [1.3, 1.26, 1.2]), grey * 0.88);
  tones.bright = blend(tones.bright, tint(flat, [1.62, 1.59, 1.54]), grey * 0.92);
  tones.dim = blend(tones.dim, tint(flat, [0.52, 0.545, 0.6]), grey * 0.92);
  // Rain hangs in ragged grey sheets. Snow makes the sky nearly even.
  tones.bright = blend(tones.bright, tones.dim, 0.35 * weather.rain);
  tones.dim = blend(tones.dim, tones.bright, 0.45 * weather.snow);
  // Falling snow, and fog, pass the light of the town back and forth with the
  // white ground, so a snowy night is never quite dark.
  const hush = (1 - day) * Math.max(weather.snow * 0.9, weather.fog * 0.5) * step(-2, -9, height);
  const town: Color = [1 + 0.95 * hush, 1 + 0.75 * hush, 1 + 0.55 * hush];
  tones.horizon = tint(tones.horizon, town);
  tones.bright = tint(tones.bright, town);
  tones.dim = tint(tones.dim, town);
  tones.glow = tint(tones.glow, [1 - 0.8 * grey, 1 - 0.8 * grey, 1 - 0.8 * grey]);
  const sunny = 1 - 0.97 * grey;
  tones.sunlight = tint(tones.sunlight, [sunny, sunny, sunny]);
  // Snow on the ground throws the light back up.
  const fill = (1 + 0.15 * grey) * (1 - 0.45 * weather.rain) * (1 + 0.14 * weather.settled);
  tones.shade = tint(blend(tones.shade, flat, grey * 0.35), [fill, fill, fill]);
  tones.lamps = mix(tones.lamps, 1, 0.55 * grey * (0.5 + 0.5 * wet) * day);

  // At night a little light from the town falls on the walls from behind the viewer.
  const night = height < -4;
  const from: Color = night ? [-0.608, 0.507, 0.61] : towards(sun);
  return {
    ...tones,
    ...weather,
    from,
    shadow: night ? -20 : shadowOf(sun),
    day,
    ...moonlight(moon, sun),
    season,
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
      // One winter is both the end of a year and the start of the next, so nothing grows between them.
      const bare = key === "season" && Math.abs(to - (from as number)) > 3;
      c[key] = bare ? to : mix(from as number, to, k);
      most = Math.max(most, Math.abs(to - (c[key] as number)));
    } else {
      c[key] = blend(from as Color, to, k);
      to.forEach((x, i) => (most = Math.max(most, Math.abs(x - (from as Color)[i]))));
    }
  }
  return most < 1e-3 ? b : (c as Light);
}
