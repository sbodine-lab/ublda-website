// Turns the hero's light into light for a room that looks west.
import type { Light } from "../sky/light";
import type { Moon } from "../sky/moon";
import { rad, type Sun } from "../sky/sun.ts";

type Color = [number, number, number];
export type Season = "bare" | "leafy" | "snow";

/** Where the eye looks, in degrees round from north. */
const AHEAD = 294;

// How bright the room and the view are at each height of the sun. A camera
// inside opens up for the room, so the sky is a little brighter than outside.
const LEVELS: [number, { sky: number; west: number; top: number; lamps: number }][] = [
  [-12, { sky: 0.72, west: 0.02, top: 0.014, lamps: 0.85 }],
  [-4, { sky: 0.5, west: 0.2, top: 0.13, lamps: 0.68 }],
  [2, { sky: 0.84, west: 0.8, top: 0.42, lamps: 0.24 }],
  [10, { sky: 1.4, west: 1.35, top: 1.05, lamps: 0.1 }],
  [24, { sky: 1.55, west: 1.7, top: 1.45, lamps: 0.05 }],
  [55, { sky: 1.55, west: 1.8, top: 1.6, lamps: 0.03 }],
];

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const step = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const times = (c: Color, k: number): Color => [c[0] * k, c[1] * k, c[2] * k];
const add = (...all: Color[]): Color => all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const luma = (c: Color) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** The hue of a color at another strength. Eyes get used to a tint, so some of it goes. */
const hue = (c: Color, strength: number, keep: number): Color => {
  const l = Math.max(luma(c), 1e-4);
  return [0, 1, 2].map((i) => strength * mix(1, c[i] / l, keep)) as Color;
};

function levelsAt(height: number) {
  let i = 0;
  while (i < LEVELS.length - 2 && height > LEVELS[i + 1][0]) i++;
  const [[low, a], [high, b]] = [LEVELS[i], LEVELS[i + 1]];
  const k = Math.min(1, Math.max(0, (height - low) / (high - low)));
  return { sky: mix(a.sky, b.sky, k), west: mix(a.west, b.west, k), top: mix(a.top, b.top, k), lamps: mix(a.lamps, b.lamps, k) };
}

/** The way to a place in the sky: right, up and ahead of the eye. */
function towards({ height, bearing }: Sun): Color {
  const turn = (bearing - AHEAD) * rad;
  const level = Math.cos(height * rad);
  return [Math.sin(turn) * level, Math.sin(height * rad), Math.cos(turn) * level];
}

/** Everything the room's shader needs that the sky's own light doesn't give. */
export function roomLight(light: Light, sun: Sun, moon: Moon) {
  const { height, bearing } = sun;
  const level = levelsAt(height);
  const wet = Math.max(light.rain, light.snow * 0.3, light.fog * 0.3);
  const grey = step(0.6, 1, light.cover);
  // A closed sky takes the edge off the daylight and lamps make up for it.
  const open = (1 - 0.18 * grey) * (1 - 0.3 * wet);
  const sky = level.sky * (1 - 0.2 * grey * light.day);
  const cloud = add(times(light.dim, 0.5), times(light.bright, 0.5));
  const way = towards(sun);
  const facing = 0.5 + 0.5 * way[2];
  const west = add(times(light.horizon, 0.8), times(light.glow, 0.4 * facing), times(cloud, 0.12 + 0.6 * light.cover));
  const top = add(times(light.zenith, 0.9), times(light.shade, 0.5), times(cloud, 0.1 + 0.6 * light.cover));
  const keep = mix(0.85, 0.42, light.day);
  // Sun through the glass, low from the west or high from the south. Neither
  // reaches the room before the sun has come round to it.
  const low = step(196, 216, bearing) * step(326, 306, bearing) * step(-1, 1.5, height) * step(30, 16, height);
  const high = step(112, 140, bearing) * step(262, 236, bearing) * step(9, 22, height) * (1 - low);
  // On the town: from behind the viewer in the morning, from ahead towards evening.
  const front = step(50, 75, bearing) * step(222, 180, bearing) * step(-0.5, 5, height);
  const back = step(185, 222, bearing) * step(330, 310, bearing) * step(-1, 2, height);
  const warm = times(light.sunlight, level.sky);
  const ahead = step(-1.4, 0.2, height) * step(0.15, 0.4, way[2]);
  // The moon crosses the west from high on the left and sets in the window. It
  // is never seen while it is still in the east.
  const across = Math.min(1, Math.max(0, (moon.bearing - 165) / 135));
  const climb = Math.min(1, Math.max(0, moon.height / 60)) ** 0.7;
  const night = height < -4;
  return {
    uFrom: night ? towards({ height: Math.max(20, moon.height), bearing: moon.bearing }) : way,
    // The hero looks away from the sunset. Here its glow fills the window.
    uGlow: [light.glow[0] * 0.8, light.glow[1] * 0.6, light.glow[2] * 0.75] as Color,
    uOpen: sky,
    uWest: hue(west, level.west * open, keep),
    uTop: hue(top, level.top * open, keep),
    uLow: times(hue(light.sunlight, luma(light.sunlight), 0.85), 1.25 * low),
    uHigh: times(hue(light.sunlight, luma(light.sunlight), 0.7), 1.1 * high),
    uLamp: level.lamps + 0.2 * light.day * grey * (0.4 + wet),
    uAir: times(light.shade, sky * mix(1, 0.95, light.day)),
    uFront: times(warm, front * 0.42),
    uBack: times(warm, back * 0.85),
    uNight: step(2, -5, height) + 0.3 * light.day * grey * wet,
    // How light the picture may be behind white words. A glowing dusk sky would
    // show a dark patch around them, so it may be a little lighter.
    uMost: mix(0.42, 0.46, step(-10, -5, height)),
    uHaze: 0.28 + 1.1 * light.rain + 1.6 * light.snow + 5.5 * light.fog,
    uGrey: Math.max(grey, light.fog),
    uSunAt: [way[0] / Math.max(way[2], 0.01), way[1] / Math.max(way[2], 0.01), ahead * (1 - grey)] as Color,
    uMoonAt: [mix(-0.12, 0.52, across), 0.03 + 0.55 * climb, 0.0165] as Color,
    uMoon: [across, climb, light.moon[2] * step(150, 175, moon.bearing)] as Color,
  };
}

/** What grows in Ann Arbor on a day of the year, and how far its leaves have
    turned. Snow on the ground comes first. */
export function seasonOf(date: Date, settled: number, asked: string[] = []): { season: Season; turned: number } {
  if (settled > 0.5) return { season: "snow", turned: 0 };
  if (asked.includes("autumn")) return { season: "leafy", turned: 1 };
  if (asked.includes("leafy")) return { season: "leafy", turned: 0 };
  const day = date.getMonth() * 31 + date.getDate();
  const leafy = day >= 4 * 31 + 5 && day <= 10 * 31 + 10;
  return { season: leafy ? "leafy" : "bare", turned: leafy ? step(9 * 31 + 4, 9 * 31 + 27, day) : 0 };
}
