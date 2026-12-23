/** Triangles with a normal, how open each corner is to the sky and what it is
    made of (0 the shell, 1 metal, 2 the stage, 3 the lectern). */
export type Mesh = { data: Float32Array; count: number };
export const STRIDE = 8;

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
type Corner = { p: V; n: V; open: number };

function builder() {
  const out: number[] = [];
  const corner = ({ p, n, open }: Corner, kind: number) => out.push(...p, ...n, open, kind);
  return {
    quad(a: Corner, b: Corner, c: Corner, d: Corner, kind: number) {
      for (const one of [a, b, c, a, c, d]) corner(one, kind);
    },
    /** A flat face from its corners in order. */
    face(points: V[], kind: number, open = 1) {
      const n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
      for (let i = 1; i < points.length - 1; i++) for (const p of [points[0], points[i], points[i + 1]]) corner({ p, n, open }, kind);
    },
    mesh: (): Mesh => ({ data: new Float32Array(out), count: out.length / STRIDE }),
  };
}

/** The side of the shell, from the front of the seat to the top of the back. */
const SIDE: [number, number][] = [
  [-0.262, 0.408], [-0.245, 0.432], [-0.19, 0.442], [-0.06, 0.432], [0.07, 0.424], [0.155, 0.436], [0.208, 0.482], [0.236, 0.56], [0.258, 0.68], [0.278, 0.8], [0.284, 0.845],
];
function along(t: number): [number, number] {
  const x = t * (SIDE.length - 1), i = Math.min(SIDE.length - 2, Math.floor(x)), f = x - i;
  const at = (k: number) => SIDE[Math.min(SIDE.length - 1, Math.max(0, k))];
  return [0, 1].map((k) => {
    const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }) as [number, number];
}

/** A one-piece chair on thin legs, a metre to the unit or so. It faces north. */
export function chair(fine: boolean): Mesh {
  const { quad, mesh } = builder();
  const down = fine ? 26 : 7, over = fine ? 10 : 3, thick = 0.02;
  const place = (t: number, u: number, rounded = true): V => {
    const [z, y] = along(t);
    // Rounded corners at the front of the seat and the top of the back.
    const corner = Math.max(0, 1 - Math.min(t, 1 - t) / 0.11);
    const half = 0.245 * (rounded ? 1 - 0.34 * (1 - Math.sqrt(1 - corner * corner)) : 1);
    const back = Math.min(1, Math.max(0, (t - 0.45) / 0.25));
    // The sides lift a little on the seat and wrap forward on the back.
    return [u * half, y + 0.028 * u * u * (1 - back), z - 0.045 * u * u * back];
  };
  const normal = (t: number, u: number): V => {
    const e = 0.004;
    return unit(cross(sub(place(t, Math.min(1, u + e), false), place(t, Math.max(-1, u - e), false)), sub(place(Math.max(0, t - e), u, false), place(Math.min(1, t + e), u, false))));
  };
  const at = (i: number, j: number, side: 1 | -1): Corner => {
    const t = i / down, u = (j / over) * 2 - 1, n = normal(t, u), p = place(t, u);
    const crease = Math.exp(-Math.pow((t - 0.52) / 0.14, 2));
    return {
      p: [p[0] - (n[0] * thick * (1 - side)) / 2, p[1] - (n[1] * thick * (1 - side)) / 2, p[2] - (n[2] * thick * (1 - side)) / 2],
      n: [n[0] * side, n[1] * side, n[2] * side],
      open: side > 0 ? 1 - 0.34 * crease : t < 0.55 ? 0.42 : 0.86,
    };
  };
  for (let i = 0; i < down; i++)
    for (let j = 0; j < over; j++) {
      quad(at(i, j, 1), at(i + 1, j, 1), at(i + 1, j + 1, 1), at(i, j + 1, 1), 0);
      quad(at(i, j, -1), at(i, j + 1, -1), at(i + 1, j + 1, -1), at(i + 1, j, -1), 0);
    }
  if (fine) {
    // The edge all the way round.
    const rim: [number, number][] = [];
    for (let j = 0; j < over; j++) rim.push([0, j]);
    for (let i = 0; i < down; i++) rim.push([i, over]);
    for (let j = over; j > 0; j--) rim.push([down, j]);
    for (let i = down; i > 0; i--) rim.push([i, 0]);
    rim.forEach(([i, j], k) => {
      const [i2, j2] = rim[(k + 1) % rim.length];
      const a = at(i, j, 1), b = at(i2, j2, 1), c = at(i2, j2, -1), d = at(i, j, -1);
      const n = unit(cross(sub(b.p, a.p), sub(d.p, a.p)));
      const mid: V = [a.p[0], a.p[1] - 0.45, a.p[2]];
      const out = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0 ? (n.map((v) => -v) as V) : n;
      for (const one of [a, b, c, d]) Object.assign(one, { n: out, open: 0.9 });
      quad(a, b, c, d, 0);
    });
  }
  const sides = fine ? 7 : 3, thin = fine ? 0.0125 : 0.018;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const top: V = [x * 0.165, 0.43, z * 0.13 - 0.03], foot: V = [x * 0.225, 0, z * 0.205 - 0.005];
      const ring = (p: V, k: number, open: number): Corner => {
        const a = (k / sides) * Math.PI * 2, n: V = [Math.cos(a), 0, Math.sin(a)];
        return { p: [p[0] + n[0] * thin, p[1], p[2] + n[2] * thin], n, open };
      };
      for (let k = 0; k < sides; k++) quad(ring(top, k, 0.4), ring(top, k + 1, 0.4), ring(foot, k + 1, 0.8), ring(foot, k, 0.8), 1);
    }
  return mesh();
}

/** Where the class looks: a low round stage with a lectern on it. */
export function stage(): Mesh {
  const { quad, face, mesh } = builder();
  const wide = 0.92, high = 0.09, around = 64;
  const rim = (k: number, r: number, y: number): V => [Math.cos((k / around) * Math.PI * 2) * r, y, Math.sin((k / around) * Math.PI * 2) * r];
  for (let k = 0; k < around; k++) {
    face([rim(k + 1, wide - 0.012, high), rim(k, wide - 0.012, high), [0, high, 0]], 2);
    const n = (i: number): V => [Math.cos((i / around) * Math.PI * 2), 0.15, Math.sin((i / around) * Math.PI * 2)];
    quad({ p: rim(k, wide - 0.012, high), n: n(k), open: 1 }, { p: rim(k + 1, wide - 0.012, high), n: n(k + 1), open: 1 }, { p: rim(k + 1, wide, 0), n: n(k + 1), open: 0.7 }, { p: rim(k, wide, 0), n: n(k), open: 0.7 }, 2);
  }
  // A box with its own size at the top and the bottom, and a slope across the top.
  const block = (y0: number, y1: number, w0: number, w1: number, d0: number, d1: number, slope = 0, z = 0) => {
    const b = (x: number, k: number, up: boolean): V => {
      const [w, d] = up ? [w1, d1] : [w0, d0];
      return [(x * w) / 2, (up ? y1 : y0) + slope * k, z + (k * d) / 2];
    };
    face([b(-1, 1, true), b(1, 1, true), b(1, -1, true), b(-1, -1, true)], 3);
    face([b(-1, -1, false), b(1, -1, false), b(1, 1, false), b(-1, 1, false)], 3, 0.5);
    face([b(-1, 1, false), b(1, 1, false), b(1, 1, true), b(-1, 1, true)], 3, 0.92);
    face([b(1, -1, false), b(-1, -1, false), b(-1, -1, true), b(1, -1, true)], 3, 0.92);
    face([b(1, 1, false), b(1, -1, false), b(1, -1, true), b(1, 1, true)], 3, 0.92);
    face([b(-1, -1, false), b(-1, 1, false), b(-1, 1, true), b(-1, -1, true)], 3, 0.92);
  };
  block(high, high + 0.03, 0.44, 0.44, 0.34, 0.34);
  block(high + 0.03, 1.04, 0.26, 0.34, 0.16, 0.2);
  block(1.04, 1.075, 0.56, 0.56, 0.42, 0.42, -0.055);
  return mesh();
}
