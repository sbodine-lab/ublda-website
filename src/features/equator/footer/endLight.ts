// Turns the hero's light into light for a room that looks west.
import { type Light, mix } from "../sky/light.ts";
import type { Moon } from "../sky/moon";
import { rad, type Sun } from "../sky/sun.ts";

type Color = [number, number, number];
export type Town = "bare" | "spring" | "leafy" | "snow";

/** Where the eye looks, in degrees round from north. */
const AHEAD = 308;

// How bright the sky, the daylight in the room and the lamps are at each height
// of the sun. A camera inside opens up for the room, so the sky is paler than
// outside by day and the lamps are strong at night.
const LEVELS: [number, { sky: number; west: number; top: number; lamps: number }][] = [
  [-12, { sky: 0.85, west: 0.05, top: 0.03, lamps: 0.72 }],
  [-4, { sky: 0.75, west: 0.22, top: 0.12, lamps: 0.62 }],
  [2, { sky: 0.98, west: 0.95, top: 0.4, lamps: 0.13 }],
  [10, { sky: 1.5, west: 1.5, top: 1.15, lamps: 0.09 }],
  [22, { sky: 1.75, west: 2, top: 1.7, lamps: 0.05 }],
  [55, { sky: 1.75, west: 2.1, top: 1.8, lamps: 0.03 }],
];
// The hero looks up at the sky over the roofs. This window looks along the
// ground, where the day is paler, the morning is pink and light blue across from the
// sun, and the blue after sunset is deeper.
const PALE: { horizon: Color; zenith: Color } = { horizon: [0.52, 0.61, 0.79], zenith: [0.06, 0.15, 0.32] };
const DAWN: { horizon: Color; zenith: Color } = { horizon: [0.8, 0.56, 0.6], zenith: [0.2, 0.27, 0.46] };
const DEEP: { horizon: Color; zenith: Color } = { horizon: [0.17, 0.2, 0.36], zenith: [0.012, 0.05, 0.18] };

const step = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const times = (c: Color, k: number): Color => [c[0] * k, c[1] * k, c[2] * k];
const add = (...all: Color[]): Color => all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const blend = (a: Color, b: Color, k: number): Color => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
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
  const way = towards(sun);
  const facing = 0.5 + 0.5 * way[2];
  // The words turn dark while the sun is still at the horizon. Under a closed
  // sky that hour is dim, so the camera opens further.
  const early = step(-3, -1, height) * step(13, 3, height);
  const dim = grey * early;
  const sky = level.sky * (1 - 0.2 * grey * light.day) * (1 + 1.3 * dim);
  const pale = light.day * (1 - grey) * step(2, 12, height);
  const deep = step(-1, -3.5, height) * step(-14, -7, height) * (1 - grey);
  const dawn = early * (1 - facing) * (1 - grey);
  const [horizon, zenith] = (["horizon", "zenith"] as const).map((key) =>
    blend(blend(blend(light[key], PALE[key], 0.75 * pale), DAWN[key], 0.85 * dawn), DEEP[key], 0.85 * deep));
  const cloud = add(times(light.dim, 0.5), times(light.bright, 0.5));
  const west = add(times(horizon, 0.8), times(light.glow, 0.4 * facing), times(cloud, 0.12 + 0.6 * light.cover));
  const top = add(times(zenith, 0.9), times(light.shade, 0.5), times(cloud, 0.1 + 0.6 * light.cover));
  const keep = mix(0.7, 0.42, light.day);
  // Sun through the glass, low from the west or high from the south. Neither
  // reaches the room before the sun has come round to it.
  const low = step(196, 216, bearing) * step(326, 306, bearing) * step(-1, 1.5, height) * step(30, 16, height);
  const high = step(112, 140, bearing) * step(262, 236, bearing) * step(9, 22, height) * (1 - low);
  // On the town: from behind the viewer in the morning, from ahead towards evening.
  const front = step(50, 75, bearing) * step(222, 180, bearing) * step(-0.5, 3, height);
  const back = step(185, 222, bearing) * step(330, 310, bearing) * step(-1, 2, height);
  const warm = times(light.sunlight, level.sky);
  // How much of the light by day comes straight from the sun. It is what gives
  // the walls a bright side and a dark one.
  const direct = light.day * (1 - grey) * step(3, 14, height);
  const ahead = step(-1.4, 0.2, height) * step(0.15, 0.4, way[2]);
  // The moon crosses the pane beside the words, from high on the left until it
  // sets. It is never seen while it is still in the east.
  const across = Math.min(1, Math.max(0, (moon.bearing - 165) / 135));
  const climb = Math.min(1, Math.max(0, moon.height / 60)) ** 0.7;
  // The glow in the west has to be gone before the light comes from the moon.
  const night = height < -10;
  return {
    uHorizon: horizon,
    uZenith: zenith,
    uFrom: night ? towards({ height: Math.max(20, moon.height), bearing: moon.bearing }) : way,
    // The hero looks away from the sunset. Here its glow fills the window.
    uGlow: times([light.glow[0], light.glow[1] * mix(0.8, 0.9, step(3, 12, height)), light.glow[2] * 0.7], 1 - 0.75 * deep),
    uOpen: sky,
    uWest: hue(west, level.west * (1 - 0.25 * direct) * open * (1 + 0.6 * dim + 0.35 * dawn), keep),
    uTop: hue(top, level.top * (1 - 0.25 * direct) * open * (1 + 0.8 * dim + 0.5 * dawn), keep),
    uLow: times(hue(light.sunlight, luma(light.sunlight), 0.72), 2.6 * low),
    uHigh: times(hue(light.sunlight, luma(light.sunlight), 0.7), 1.9 * high),
    uLamp: level.lamps + (0.2 * light.day * (0.4 + wet) + 0.2 * dim) * grey,
    uAir: times(hue(light.shade, luma(light.shade), mix(1, 0.5, light.day)), sky * mix(1, 1.35, light.day) * (1 - 0.52 * direct)),
    uFront: times(warm, front * (0.62 + 0.3 * direct)),
    uBack: times(warm, back * mix(1.6, 0.85, step(3, 14, height))),
    uNight: 1.7 * step(2, -5, height) + 0.3 * light.day * grey * wet,
    // How light the picture may be behind white words. A glowing dusk sky would
    // show a dark patch around them, so it may be a little lighter.
    uMost: mix(0.42, 0.46, step(-10, -5, height)),
    uHaze: 0.19 + 1.1 * light.rain + 1.6 * light.snow + 5.5 * light.fog,
    uGrey: Math.max(grey, light.fog),
    // Clouds with gaps between them let the sun come and go.
    uPassing: 0.55 * step(0.06, 0.25, light.cover) * step(0.92, 0.6, light.cover),
    uSunAt: [way[0] / Math.max(way[2], 0.01), way[1] / Math.max(way[2], 0.01), ahead * (1 - grey)] as Color,
    uMoonAt: [mix(0.045, 0.205, across), 0.03 + 0.27 * climb, 0.0165] as Color,
    uMoon: [across, climb, light.moon[2] * step(150, 175, moon.bearing)] as Color,
  };
}

/** Which town stands outside and how far its leaves have turned. The leaves are a
    number from sky/light.ts. Snow on the ground comes first. */
export function townOf({ season, settled }: Pick<Light, "season" | "settled">, asked: string[] = []): { town: Town; turned: number } {
  if (settled > 0.5) return { town: "snow", turned: 0 };
  if (asked.includes("autumn")) return { town: "leafy", turned: 1 };
  for (const town of ["leafy", "spring", "bare"] as const) if (asked.includes(town)) return { town, turned: 0 };
  // Small light leaves and blossoms in May, full leaves from June.
  if (season > 0.2 && season < 1.4) return { town: "spring", turned: 0 };
  const leafy = season >= 1.4 && season < 3.5;
  return { town: leafy ? "leafy" : "bare", turned: leafy ? Math.min(1, Math.max(0, season - 2)) : 0 };
}
