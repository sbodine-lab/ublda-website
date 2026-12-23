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
  /** How far the building has fallen away below, in half screens. */
  fall: number;
  ground: number;
  clouds: number;
  mist: number;
  /** The page's own colour, over everything. */
  veil: number;
};

/** Level of the ground, and cloud heights in a metre. */
export const FLOOR = -1.25;
export const METRE = 0.0147;
/** The middle of Ross, in metres on its map and among the clouds. */
export const ROSS = { middle: [80, -25], at: [2.4, 5] } as const;
/** The cloud the camera climbs through. */
export const TOWER: [number, number] = [3, 3.1];
/** The gap it comes back to, where its sight lines to Ross pass, and the banks
    of cloud around it. The words stand on the first, which is beside Ross, or
    above it on an upright screen. */
export const opening = (upright: boolean) => {
  const [x, z] = ROSS.at;
  return upright
    ? { gap: [x, z - 0.3, 0.86, 0.68], banks: [x, z - 1.6, x - 0.3, z + 1.3, x + 0.8, z + 1.5] }
    : { gap: [x - 0.35, z + 0.2, 0.96, 0.76], banks: [x - 2.1, z + 0.5, x + 1.38, z + 0.1, x - 1.9, z + 1.35] };
};
export const isUpright = (aspect: number) => aspect < 1.1;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** A smooth curve through points that are not evenly spaced. Its speed never
    jumps, so the camera never does either. */
export function curve(points: [number, number][]) {
  const n = points.length;
  const slope = points.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [x0, y0] = points[i - 1], [x1, y1] = points[i], [x2, y2] = points[i + 1];
    const a = (y1 - y0) / (x1 - x0), b = (y2 - y1) / (x2 - x1);
    // Flat at a turning point, so it never overshoots.
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    const i = points.findIndex(([at]) => at > x) - 1;
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    const w = x1 - x0, t = (x - x0) / w, u = 1 - t;
    return y0 * u * u * (1 + 2 * t) + slope[i] * w * t * u * u + y1 * t * t * (3 - 2 * t) - slope[i + 1] * w * t * t * u;
  };
}

const START = 0.1;
const height = curve([[0, -2.1], [0.2, -1.35], [0.42, -0.3], [0.56, 0.35], [0.68, 0.92], [0.8, 1.2], [1, 1.32]]);
const pitch = curve([[0, START], [0.22, 0.52], [0.4, 0.66], [0.56, 0.56], [0.72, 0.28], [0.86, 0.14], [1, 0.12]]);
const forward = curve([[0, 1.5], [0.4, 0.75], [0.6, 0.2], [1, -0.35]]);

export function shot({ climb, leave, land }: Place, aspect: number): Shot {
  const upright = isUpright(aspect);
  const lens = upright ? 0.74 : aspect > 2 ? 0.46 : 0.52;
  if (land > 0) {
    // Straight down on Ross, sinking and slowing as the page runs out. It ends
    // with Ross above the links and beside the words, or below them on phones.
    const down = smooth(0.1, upright ? 0.85 : 1.08, land);
    const high = (upright ? 2.75 : 2.2) + 2 * (1 - down);
    const half = (high - FLOOR) * lens;
    const aside = upright ? 0 : 0.42 * aspect * half * (0.45 + 0.55 * smooth(0.3, 1, land));
    // On an upright screen Ross follows the words up, always a little below.
    const early = (0.66 - land) * 2.28;
    const south = half * (upright ? -0.24 - early - Math.hypot(early, 0.12) : 0.42 * smooth(0.25, 1, land));
    const lean = 0.16 * (1 - down);
    return {
      eye: [ROSS.at[0] - aside, high, ROSS.at[1] + south + lean * (high - FLOOR) - 0.45 * (1 - down)],
      pitch: -Math.PI / 2 + lean,
      lens,
      zenith: 1,
      near: 30,
      photo: 0,
      building: 0,
      fall: 0,
      ground: 1,
      clouds: 1,
      mist: 0,
      veil: 1 - smooth(0.16, 0.46, land),
    };
  }
  const sink = leave * leave * (1.6 - 0.6 * leave);
  return {
    // Below the opening it sinks into the white tops, which become the page.
    eye: [TOWER[0], height(climb) - 0.42 * sink, TOWER[1] + forward(climb) - 0.5 * sink],
    pitch: pitch(climb) - 0.3 * sink,
    lens,
    zenith: upright ? 1.15 : 0.8,
    near: 2.4 + 16 * smooth(0.06, 0.5, climb) + 6 * smooth(0.6, 0.8, climb),
    photo: 1 - smooth(0.17, 0.4, climb),
    building: climb < 0.5 ? 1 : 0,
    fall: 0.85 * smooth(0.06, 0.5, climb),
    ground: 0,
    clouds: smooth(0.02, 0.12, climb),
    mist: smooth(0.3, 0.5, climb),
    veil: smooth(0.2, 0.92, leave),
  };
}

export const tilt = (pitched: number) => pitched - START;
