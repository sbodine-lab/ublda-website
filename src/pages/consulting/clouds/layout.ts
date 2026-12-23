/* Where the clouds stand and how the camera passes them. Heights and widths are
   in half screens at a distance of one; the camera looks along z. */

export type Shape = "tower" | "ridge" | "bank" | "puff" | "topA" | "topB";
/** Each cloud's part of the picture: left, top, width and height. */
export const SHAPES: Record<Shape, readonly [number, number, number, number]> = {
  tower: [0, 0, 683, 512],
  ridge: [683, 0, 683, 512],
  bank: [1366, 0, 682, 512],
  puff: [0, 512, 683, 512],
  topA: [683, 512, 683, 512],
  topB: [1366, 512, 682, 512],
};

export type Cloud = {
  shape: Shape;
  x: number;
  y: number;
  z: number;
  size: number;
  flip: boolean;
  phase: number;
};
/** One cloud as it is drawn: centre, half height, haze and strength. A veil is
    lit air lying between two rows, from clear at `top` to solid at `foot`. */
export type Drawn =
  | { cloud: Cloud; x: number; y: number; size: number; haze: number; alpha: number; soft: number; shade?: boolean }
  | { veil: readonly [top: number, foot: number]; alpha: number };

const LENS = 1.7;

export const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const SIDES: Shape[] = ["tower", "ridge", "bank", "puff"];

/** Clouds the camera flies through, thickest around the middle of the climb. */
const passing: Cloud[] = (() => {
  const r = random(411);
  return Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const deep = i / 33;
    return {
      shape: SIDES[Math.floor(r() * 4)],
      x: side * (0.45 + r() * 1.9) * (1 - deep * 0.3),
      y: 0.1 + r() * 1.5 + deep * 2.6,
      z: 4.2 + deep * 8 + r() * 0.5,
      size: 0.45 + r() * 0.55,
      flip: r() > 0.5,
      phase: r() * 6.3,
    };
  });
})();

/** The sea of cloud the camera comes out above, back row first. `top` is how
    high each row reaches on the screen, from -1 at the bottom to 1. */
const sea = (() => {
  const r = random(97);
  return [
    { z: 9, top: -0.34, size: 0.9, gap: 1.15 },
    { z: 7.4, top: -0.38, size: 0.95, gap: 1.15 },
    { z: 5.9, top: -0.44, size: 1, gap: 1.2 },
    { z: 4.7, top: -0.51, size: 1, gap: 1.2 },
    { z: 3.7, top: -0.6, size: 1, gap: 1.2 },
    { z: 2.9, top: -0.71, size: 0.95, gap: 1.15 },
    { z: 2.2, top: -0.84, size: 0.9, gap: 1.1 },
  ].map(({ z, top, size, gap }, row) => {
    const count = Math.ceil((z * 2.5) / gap);
    return {
      z,
      top,
      clouds: Array.from({ length: count }, (_, i): Cloud => {
        const own = size * (0.72 + r() * 0.5);
        return {
          shape: SIDES[Math.floor(r() * 4)],
          x: (i + 0.5 * (row % 2) - (count - 1) / 2) * gap + (r() - 0.5) * 0.5,
          y: (top * z) / LENS - own + (r() - 0.6) * 0.34,
          z,
          size: own,
          flip: r() > 0.5,
          phase: r() * 6.3,
        };
      }),
    };
  });
})();

/** How far the camera has flown, slow at both ends and fast in the middle. */
const flown = (p: number) => 11.6 * (0.2 * smooth(0, 0.5, p) + 0.8 * smooth(0.16, 0.86, p));
/** How far it has risen. */
const risen = (p: number) => 2.9 * smooth(0.1, 0.8, p);

/** Mist around the camera, from none to nearly solid and back to none. */
export const mist = (p: number) => 0.9 * smooth(0.33, 0.55, p) * (1 - smooth(0.56, 0.78, p));

export function climbing(progress: number, time: number, aspect: number): Drawn[] {
  const out: Drawn[] = [];
  const narrow = Math.min(1, 0.52 + aspect * 0.33);
  const z = flown(progress);
  const y = risen(progress);
  for (const cloud of passing) {
    const away = cloud.z - z;
    if (away < 0.12 || away > 9.5) continue;
    const k = LENS / away;
    out.push({
      cloud,
      x: (cloud.x * narrow + Math.sin(time * 0.05 + cloud.phase) * 0.03) * k,
      y: (cloud.y - y) * k,
      size: cloud.size * k * (0.7 + narrow * 0.3),
      haze: smooth(2, 9, away) * 0.62,
      // They form out of the blue far away and thin out as the camera goes in.
      alpha: smooth(9.5, 6.8, away) * smooth(0.12, 0.7, away) * smooth(0.06, 0.2, progress) * (1 - smooth(0.62, 0.74, progress)),
      soft: 3.2 * (1 - smooth(0.2, 1.5, away)),
    });
  }
  out.sort((a, b) => ("cloud" in b ? b.cloud.z : 0) - ("cloud" in a ? a.cloud.z : 0));
  if (progress < 0.5) return out;
  // Rising settles as the sea of cloud drops into place below.
  const above = smooth(0.5, 0.92, progress);
  const strength = smooth(0.54, 0.66, progress);
  for (const { z: distance, top, clouds } of sea) {
    const k = LENS / (distance + (1 - above) * 1.4);
    const drop = (1 - above) * 0.75;
    for (const cloud of clouds)
      out.push({
        cloud,
        x: (cloud.x * (0.6 + narrow * 0.4) + Math.sin(time * 0.03 + cloud.phase) * 0.05 + time * 0.004) * k,
        y: cloud.y * k + drop,
        size: cloud.size * k,
        haze: smooth(1.5, 9.5, distance) * 0.55,
        alpha: strength,
        soft: 0,
      });
    out.push({ veil: [top + drop - 0.08, top + drop - 0.5], alpha: strength * 0.42 });
  }
  return out;
}

/* Looking back down at Ross as the page ends. Distances are in half heights of
   the drawing. A bank stays behind the words and the rest parts over the roof. */
type Lid = Cloud & { stays: number };
const lid = (upright: boolean): Lid[] => {
  const r = random(upright ? 733 : 257);
  const put = (x: number, y: number, size: number, stays: number): Lid => ({
    shape: r() > 0.5 ? "topA" : "topB",
    x: x + (r() - 0.5) * 0.12,
    y: y + (r() - 0.5) * 0.1,
    z: 1,
    size: size * (0.88 + r() * 0.3),
    flip: r() > 0.5,
    phase: r() * 6.3,
    stays,
  });
  const all: Lid[] = [];
  if (upright) {
    // Phones keep cloud behind the words, down to where the picture starts.
    for (const [row, y] of [0.92, 0.76, 0.6, 0.45, 0.3, 0.16, 0.04].entries())
      for (let i = 0; i < 6; i++) all.push(put((i - 2.5 + (row % 2) * 0.5) * 0.2, y, 0.26, 1));
    for (let row = 0; row < 6; row++)
      for (let i = 0; i < 5; i++) all.push(put((i - 2 + (row % 2) * 0.5) * 0.2, -0.08 - row * 0.18, 0.25, 0));
    return all;
  }
  // Over the whole view, from the page's edge down.
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 6; i++) all.push(put((i - 2.5 + (row % 2) * 0.5) * 0.6, 0.8 - row * 0.34, 0.36, 0));
  // Along the top, where the page turns into cloud.
  for (let i = 0; i < 8; i++) all.push(put((i - 3.5) * 0.46, 0.86, 0.36, 1));
  for (let i = 0; i < 7; i++) all.push(put((i - 3) * 0.5, 0.7, 0.32, 1));
  // Behind the words.
  for (const [x, y, size] of [[-1.2, 0.42, 0.44], [-0.8, 0.46, 0.4], [-0.44, 0.5, 0.32], [-1.25, 0.12, 0.42], [-0.85, 0.16, 0.38], [-0.52, 0.24, 0.26], [-1.25, -0.16, 0.34], [-0.95, -0.1, 0.28]])
    all.push(put(x, y, size, 1));
  return all;
};
const lids = { upright: lid(true), wide: lid(false) };

export function lookingDown(progress: number, time: number, aspect: number): Drawn[] {
  const upright = aspect < 0.9;
  const [fx, fy] = upright ? [0, -0.5] : [aspect * 0.36, 0];
  const part = smooth(0.3, 1, progress);
  const wide = upright ? aspect / 0.4 : aspect / 1.2;
  const shadows: Drawn[] = [];
  const out: Drawn[] = [];
  for (const cloud of upright ? lids.upright : lids.wide) {
    const x0 = cloud.x * wide + Math.sin(time * 0.05 + cloud.phase) * 0.025 + (cloud.stays ? 0 : time * 0.002);
    let [x, y, size, alpha] = [x0, cloud.y + Math.cos(time * 0.04 + cloud.phase) * 0.015, cloud.size, 1];
    if (!cloud.stays) {
      // They slide off the roof and grow as the camera comes down between them.
      const dx = x - fx;
      const dy = y - fy;
      const away = Math.hypot(dx, dy) || 0.01;
      const push = part * (0.55 + 0.35 / (away + 0.35)) * (upright ? 0.6 : 1);
      x += (dx / away) * push * 1.5;
      y += (dy / away) * push;
      size *= 1 + part * 0.55;
      alpha = 1 - smooth(0.55, 1, part) * smooth(0.9, 0.2, away) * 0.9;
    } else {
      size *= 1 + part * 0.06;
      y += (1 - part) * -0.04;
    }
    shadows.push({ cloud, x: x + 0.09, y: y - 0.11, size: size * 0.96, haze: 1, alpha: alpha * 0.3, soft: 3.4, shade: true });
    out.push({ cloud, x, y, size, haze: cloud.stays ? 0.12 : 0.06, alpha, soft: 0 });
  }
  return [...shadows, ...out];
}
