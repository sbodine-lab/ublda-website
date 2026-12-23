/* Where the camera is at every point of a consulting page. The page is one
   flight: up from the courtyard, through a cloud, out above the others and, at
   the foot of the page, back down over Ross. Everything here follows from how
   far the page has scrolled. */

export type Place = {
  /** The opening, from the courtyard (0) to above the clouds (1). */
  climb: number;
  /** The first page below the opening, 0 to 1. */
  leave: number;
  /** The end of the page, from its first pixel in view (0) to its last (1). */
  land: number;
  /** How far up the window the end has come, in windows. */
  rise: number;
};

export type Shot = {
  eye: [number, number, number];
  /** Up from level, in radians. */
  pitch: number;
  lens: number;
  /** How far up the sky is at its deepest blue. */
  zenith: number;
  /** How far clouds can be seen, in cloud heights. */
  near: number;
  /** How much of the photograph's sky, its building and the ground show. */
  photo: number;
  building: number;
  /** How far the building has fallen away below, in half screens, and how much
      of it is lost in the haze. */
  fall: number;
  fade: number;
  ground: number;
  clouds: number;
  /** Thin cloud with no shape of its own: its level, how ragged that is, how
      thick it is, and whether it lies below the level (1) or above it (-1). */
  mist: [number, number, number, number];
  /** The light in it, and how uneven that is. */
  glow: [number, number, number];
  lumpy: number;
  /** How thin and torn the edges of the clouds are. */
  torn: number;
  /** How dark the clouds are away from the sun. From above they look deep. */
  deep: number;
  /** The gap over Ross: its middle, how wide it is and how far it has still to open. */
  part: [number, number, number, number];
  /** The page's own paper: where its edge is up the screen, how soft it is,
      whether it lies below (1) or above (-1), and how much covers the rest. */
  page: [number, number, number, number];
};

/** Level of the ground, and cloud heights in a metre. */
export const FLOOR = -1.25;
export const METRE = 0.0147;
/** The middle of Ross, in metres on its map and among the clouds. */
export const ROSS = { middle: [80, -25], at: [2.4, 5] } as const;
/** Where a slanting street runs off the picture of the ground. */
export const FORK = [ROSS.at[0] + (26.6 - ROSS.middle[0]) * METRE, ROSS.at[1] + (150 + ROSS.middle[1]) * METRE];
/** The cloud the camera climbs through. */
export const TOWER: [number, number] = [3, 3.1];
/** The gap it comes back to, where its sight lines to Ross pass, and the banks
    of cloud around it. The words stand on the first, which is beside Ross, or
    above it on an upright screen. */
export const opening = (upright: boolean) => {
  const [x, z] = ROSS.at;
  return upright
    ? { gap: [x, z - 0.3, 0.86, 0.68], banks: [x, z - 1.6, x - 0.3, z + 1.3, x + 0.8, z + 1.5, x - 0.7, z - 1.75] }
    : { gap: [x - 0.35, z + 0.2, 0.96, 0.76], banks: [x - 2.1, z + 0.5, x + 1.38, z + 0.1, x - 1.9, z + 1.35, x - 0.7, z + 1.4] };
};
export const isUpright = (aspect: number) => aspect < 1.1;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** A smooth curve through points that are not evenly spaced, at rest at both
    ends. Neither its speed nor its push ever jumps, so nothing on it jerks. */
export function curve(points: [number, number][]) {
  const n = points.length;
  const wide = points.slice(1).map(([x], i) => x - points[i][0]);
  const rate = points.slice(1).map(([, y], i) => (y - points[i][1]) / wide[i]);
  // The slope at each point follows from its neighbours', solved in two passes.
  const slope = new Array<number>(n).fill(0), carry = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = 1 / wide[i - 1], c = 1 / wide[i], whole = 2 * (a + c) - a * carry[i - 1];
    carry[i] = c / whole;
    slope[i] = (3 * (rate[i - 1] * a + rate[i] * c) - a * slope[i - 1]) / whole;
  }
  for (let i = n - 2; i > 0; i--) slope[i] -= carry[i] * slope[i + 1];
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    const i = points.findIndex(([at]) => at > x) - 1;
    const w = wide[i], t = (x - points[i][0]) / w, u = 1 - t;
    return points[i][1] * u * u * (1 + 2 * t) + slope[i] * w * t * u * u + points[i + 1][1] * t * t * (3 - 2 * t) - slope[i + 1] * w * t * t * u;
  };
}

type Colour = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Colour, b: Colour, t: number) => a.map((x, i) => mix(x, b[i], t)) as Colour;
export const PAPER: Colour = [0.965, 0.965, 0.957];
/** Inside a cloud it is dim near the base and brilliant near the top. */
const DIM: Colour = [0.85, 0.888, 0.93], BRIGHT: Colour = [0.935, 0.958, 0.985];

const START = 0.1;
/** The first page below the opening carries the same move on. */
const ON = 0.37;
const height = curve([[0, -2.1], [0.2, -1.5], [0.4, -0.45], [0.55, 0.35], [0.68, 0.95], [0.82, 1.36], [1, 1.5], [1.37, 1.2]]);
const pitch = curve([[0, START], [0.1, 0.15], [0.2, 0.27], [0.32, 0.45], [0.46, 0.59], [0.58, 0.51], [0.71, 0.26], [0.85, 0.11], [1, 0.08], [1.37, 0.02]]);
const forward = curve([[0, 1.5], [0.4, 0.75], [0.6, 0.25], [0.8, -0.45], [1, -1.35], [1.37, -2.7]]);
const mistLevel = curve([[0.36, 0.1], [0.5, 0.9], [0.6, 1.15], [0.78, 0.45], [1, 0.36], [1.1, 0.75], [1.22, 1.6], [1.37, 3.2]]);
const mistDepth = curve([[0.38, 0], [0.5, 5], [0.6, 4], [0.78, 1.1], [1, 1.1], [1.37, 3]]);
const mistEdge = curve([[0.46, 0.35], [0.6, 0.8], [0.78, 0.4], [1, 0.5], [1.18, 1.5], [1.37, 2.2]]);

export function shot({ climb, leave, land, rise }: Place, aspect: number): Shot {
  const upright = isUpright(aspect);
  const lens = upright ? 0.74 : aspect > 2 ? 0.46 : 0.52;
  const { gap } = opening(upright);
  if (land > 0) {
    // Straight down on Ross, sinking and slowing as the page runs out. It ends
    // with Ross above the links and beside the words, or below them on phones.
    const down = smooth(0, upright ? 0.85 : 1.08, land);
    const high = (upright ? 2.75 : 2.2) + 2 * (1 - down);
    const half = (high - FLOOR) * lens;
    const aside = upright ? 0 : 0.42 * aspect * half * (0.45 + 0.55 * smooth(0.3, 1, land));
    // On an upright screen Ross follows the words up, always a little below.
    const early = (0.66 - land) * 2.28;
    const south = half * (upright ? -0.24 - early - Math.hypot(early, 0.12) : 0.42 * smooth(0.25, 1, land));
    const lean = 0.16 * (1 - down);
    // The camera falls out of the cloud the page is in. Its ragged underside
    // passes, and the clouds below drift apart.
    const inside = 3.4 - 4.2 * smooth(0, 1.1, rise);
    return {
      eye: [ROSS.at[0] - aside, high, ROSS.at[1] + south + lean * (high - FLOOR) - 0.45 * (1 - down)],
      pitch: -Math.PI / 2 + lean,
      lens,
      zenith: 1,
      near: 30,
      photo: 0,
      building: 0,
      fall: 0,
      fade: 0,
      ground: 1,
      clouds: 1,
      mist: [high - inside, 1.5, 4 * (1 - smooth(1, 1.4, rise)), -1],
      glow: blend(PAPER, BRIGHT, smooth(0, 0.6, rise)),
      lumpy: 0,
      torn: 0.4,
      deep: 0,
      part: [gap[0], gap[1], 1.7, 0.55 * (1 - smooth(0.12, 0.9, land))],
      page: [rise * 1.15 - 0.1, 0.3, -1, 1 - smooth(0, 0.15, rise)],
    };
  }
  const at = climb + ON * leave;
  const up = height(at);
  return {
    eye: [TOWER[0], up, TOWER[1] + forward(at)],
    pitch: pitch(at),
    lens,
    zenith: upright ? 1.15 : 0.8,
    near: 2.4 + 16 * smooth(0.06, 0.5, climb) + 6 * smooth(0.6, 0.8, climb),
    photo: 1 - smooth(0.17, 0.4, climb),
    building: climb < 0.5 ? 1 : 0,
    fall: 0.85 * smooth(0.06, 0.5, climb),
    fade: smooth(0.3, 0.5, climb),
    ground: 0,
    clouds: smooth(0.02, 0.12, climb),
    // It fills the cloud the camera climbs through, settles between the others
    // and rises again to become the page.
    mist: [mistLevel(at), mistEdge(at), Math.max(0, mistDepth(at)), 1],
    glow: blend(blend(DIM, BRIGHT, smooth(-0.1, 1, up)), PAPER, smooth(0.1, 0.8, leave)),
    lumpy: 1 - smooth(0, 0.6, leave),
    torn: 0,
    deep: smooth(0.55, 1.2, up),
    part: [gap[0], gap[1], 1, 0],
    page: [leave * 1.35 - 0.3, 0.3, 1, smooth(0.7, 1, leave)],
  };
}

export const tilt = (pitched: number) => pitched - START;
