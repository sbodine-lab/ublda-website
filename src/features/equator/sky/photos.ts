import type { Hour } from "./overhead";

type Color = readonly [number, number, number];
export type Photo = {
  /** Its file in public/film, without .avif. Upright screens get the one that
      ends in -portrait. */
  file: string;
  /** The clear sky in the file at the horizon and high up, as stored. */
  low: Color;
  high: Color;
  /** How fast a difference from that counts as cloud. 0 where all of it is. */
  sure: number;
  /** Clouds in the light and in the shade. */
  lit: Color;
  shade: Color;
  /** The panorama on polyhaven.com it was cut from. All are CC0. */
  from: string;
};

/* The seven photographs of clouds. Each was cut from a panorama of the whole
   sky by scripts/sky-photos, which also measured these numbers. It took out
   the ground, the stars and the sun and put a plain ramp of color where the
   sky was clear, so glsl/sky.ts can lay the clouds over the sky of any hour. */
export const PHOTOS: Photo[] = [
  { // White heaps on a blue day.
    file: "sky-fair",
    low: [0.644, 0.704, 0.761], high: [0.253, 0.318, 0.491], sure: 2.6,
    lit: [0.705, 0.691, 0.769], shade: [0.257, 0.285, 0.402],
    from: "kloofendal_48d_partly_cloudy_puresky",
  },
  { // Rows of low winter cloud with gaps between them.
    file: "sky-broken",
    low: [0.98, 0.98, 0.98], high: [0.245, 0.453, 0.629], sure: 2.6,
    lit: [0.765, 0.788, 0.799], shade: [0.334, 0.345, 0.352],
    from: "rural_landscape",
  },
  { // A closed grey layer, for rain, snow and fog too.
    file: "sky-low",
    low: [0, 0, 0], high: [0, 0, 0], sure: 0,
    lit: [0.745, 0.733, 0.728], shade: [0.258, 0.261, 0.266],
    from: "overcast_soil_puresky",
  },
  { // Small clouds that catch the first pink light.
    file: "sky-sunrise",
    low: [0.589, 0.549, 0.546], high: [0.495, 0.669, 0.814], sure: 3.2,
    lit: [1.096, 0.898, 0.83], shade: [0.638, 0.55, 0.57],
    from: "grasslands_sunset",
  },
  { // High wisps in the last warm light.
    file: "sky-sunset",
    low: [0.98, 0.966, 0.889], high: [0.306, 0.382, 0.468], sure: 3.4,
    lit: [0.974, 0.736, 0.502], shade: [0.337, 0.301, 0.306],
    from: "flamingo_pan",
  },
  { // A field of small clouds around a low sun, for a cloudy sunrise or sunset.
    file: "sky-dusk",
    low: [0.617, 0.599, 0.604], high: [0.523, 0.699, 0.91], sure: 3.4,
    lit: [0.741, 0.743, 0.781], shade: [0.632, 0.54, 0.545],
    from: "umhlanga_sunrise",
  },
  { // Clouds in moonlight.
    file: "sky-night",
    low: [0.5, 0.62, 0.74], high: [0.25, 0.4, 0.6], sure: 2.8,
    lit: [0.547, 0.623, 0.715], shade: [0.297, 0.36, 0.466],
    from: "clarens_night_02",
  },
];

const [FAIR, BROKEN, LOW, SUNRISE, SUNSET, DUSK, NIGHT] = PHOTOS.keys();

/* Which photograph an hour takes with few clouds, with gaps and closed. */
const HOURS: Record<Hour, [number, number, number]> = {
  night: [NIGHT, BROKEN, LOW],
  sunrise: [SUNRISE, DUSK, LOW],
  day: [FAIR, BROKEN, LOW],
  sunset: [SUNSET, DUSK, LOW],
};
/** Where one kind of sky ends and the next begins, by cloud cover. */
export const KINDS = [
  { from: 0, to: 0.499 },
  { from: 0.5, to: 0.82 },
  { from: 0.821, to: 1 },
];
export const kindFor = (cover: number) => Math.max(0, KINDS.findIndex(({ to }) => cover <= to));

/** The photograph for an hour and a cloud cover, as its place in PHOTOS. */
export const photoFor = (hour: Hour, cover: number) => HOURS[hour][kindFor(cover)];

/** What glsl/sky.ts has to know about a photograph, in the order it reads it. */
export const keyOf = ({ low, high, lit, shade, sure }: Photo) => [low, high, lit, shade, [sure, 0, 0]].flat();
