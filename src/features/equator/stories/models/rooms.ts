import * as THREE from "three";
import { press } from "./table";
import { C, between, clamp, ease, group, many, mix, noise, paint, poses, range, roller, seated, solid, walker, walking, type Look, type Mover, type Pose, type V3 } from "./kit";

/* The classrooms at Michigan Ross where our events happened, one unit to a meter. They are drawn from
   photos of the evenings and the floor plan: R1210 and R1240 are twins, with maple walls and three
   screens that drop from the ceiling. B0560 downstairs has a slate wall with two screens set into it. */
const { PI, abs, sin, cos, asin, atan2, hypot, max, min } = Math;
type Finish = "maple" | "slate";
/** How tall people are drawn, and riders, whose wheels need room between the rows. */
export const TALL = 1.35, RIDER = 1.24;

/* ---- The plan ---- */
/* Rows bend around two corners in a U. Each is the one before it, moved out. */
const CX = 1.5, CZ = 0.2, WIDE = 5.25, WALL = -4.5, DOOR = 4.2, DEEP = -5.1, BACK = 5.05, ARM = 1.7;
const ROWS = [1.2, 2.65, 3.85], RISE = 0.3, DESK = 0.5, TOP = 0.7;
/** The two aisles with steps, in degrees around each corner, and half their width. */
const AISLE = 38, GAP = 0.48;
/** A place `r` out from the bend and `q` along the row: 0 is the middle, 1 where the bend starts, 2 where it
    ends and then a meter for each 1. Also gives the way out from the stage. */
function plan(r: number, q: number) {
  const a = abs(q), s = q < 0 ? -1 : 1;
  if (a <= 1) return { x: q * CX, z: CZ + r, u: 0, v: 1 };
  if (a <= 2) { const t = (a - 1) * PI / 2; return { x: s * (CX + sin(t) * r), z: CZ + cos(t) * r, u: s * sin(t), v: cos(t) }; }
  return { x: s * (CX + r), z: CZ - (a - 2), u: s, v: 0 };
}
const bend = (degrees: number) => 1 + degrees / 90;
/** How far the middle of row k runs before the aisle, and where the row goes on after it. */
const open = (k: number) => (asin(GAP / (ROWS[k] + 0.3)) * 180) / PI;
const inner = (k: number) => bend(AISLE - open(k)), outer = (k: number) => bend(AISLE + open(k));
/** The ends of the desks in each row. The last one stops at the aisles, where it meets the walls. */
const DESKS = ROWS.map((_, k): [from: number, to: number][] => [[-inner(k), inner(k)], ...(k < 2 ? [[outer(k), 2 + ARM], [-2 - ARM, -outer(k)]] as [number, number][] : [])]);
export type Spot = { x: number; y: number; z: number; a: number };
/** A seat in row k, facing the stage. `back` moves it away from the desk. */
export function seat(k: number, q: number, back = 0): Spot {
  const { x, z, u, v } = plan(ROWS[k] + DESK + 0.3 + back, q);
  return { x, y: k * RISE, z, a: atan2(-u, -v) };
}
/** Every chair in a row: the middle of it, the right side (1) or the left (-1), counted from left to right. One for every 74 cm of desk. */
export const row = (k: number, part: -1 | 0 | 1 = 0): Spot[] => {
  const span = DESKS[k][part < 0 ? 2 : part];
  if (!span) return [];
  const dots = range(41).map((i) => seat(k, mix(...span, i / 40))), far = dots.map((_, i) => dots.slice(1, i + 1).reduce((s, d, j) => s + hypot(d.x - dots[j].x, d.z - dots[j].z), 0));
  const n = Math.floor(far[40] / 0.74);
  return range(n).map((i) => { const want = ((i + 0.5) / n) * far[40], j = far.findIndex((f) => f >= want); return seat(k, mix(...span, (j - (far[j] - want) / (far[j] - far[j - 1])) / 40)); });
};
export const place = <T extends THREE.Object3D>(o: T, { x, y, z, a }: Spot) => { o.position.set(x, y, z); o.rotation.y = a; return o; };

/* ---- Paint ---- */
const MAPLE = "#dba04c", BLOND = "#dfb877", EDGE = "#c98f45", CREAM = "#eee6d3", STEEL = "#b9bab6", INK = "#17191c", CARPET = "#44444a", SLATE = "#4b565e";
type Pen = CanvasRenderingContext2D;
/** Something drawn by hand, w by h, facing the viewer from its bottom edge. One drawing for all its places. */
export function picture(w: number, h: number, dots: number, draw: (c: Pen) => void, places: V3[] = [[0, 0, 0]], bright = 1) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.width = Math.round(w * dots); canvas.height = Math.round(h * dots);
  c.scale(canvas.width / w, canvas.height / h);
  c.lineCap = c.lineJoin = "round";
  draw(c);
  const map = new THREE.CanvasTexture(canvas), position: number[] = [], uv: number[] = [], normal: number[] = [], index: number[] = [];
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  places.forEach(([x, y, z], i) => {
    position.push(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) normal.push(0, 0, 1);
    index.push(...[0, 1, 2, 0, 2, 3].map((v) => v + i * 4));
  });
  const g = new THREE.BufferGeometry().setIndex(index);
  for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  const paper = paint("#ffffff", { map }), mesh = solid(g, paper);
  paper.color.setScalar(bright);
  mesh.castShadow = false;
  return mesh;
}
export const write = (c: Pen, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", weight = 500) => {
  // Letters under a pixel tall come out squeezed, so they are drawn big and scaled down.
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.font = `${weight} 100px ClubSans, Arial, sans-serif`; c.fillText(text, 0, 0); c.restore();
};
export const block = (c: Pen, color: string | CanvasGradient, x: number, y: number, w: number, h: number, r: number | number[] = 0) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const line = (c: Pen, color: string, width: number, ...points: number[]) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]); c.stroke(); };
/** Long quiet streaks of maple. */
const grain = (c: Pen, x: number, y: number, w: number, h: number, seed: number) => {
  for (let i = 0; i < w * h * 9; i++) {
    const a = x + noise(i, seed) * w, b = y + noise(i, seed + 1) * h, l = 0.2 + noise(i, seed + 2) * 0.7;
    line(c, noise(i, seed + 3) > 0.5 ? "#ffe0a01c" : "#8a50141a", 0.012, max(x, a - l), b, min(x + w, a + l), b + 0.004);
  }
};

/* ---- The front of the room ---- */
/** Where the screens hang, in the middle of each. */
export const SCREENS = { maple: [-3.45, -0.65, 2.15], slate: [-3.4, 2.4] };
const LEFT = -WIDE, FRONT = DOOR - LEFT, HIGH = 3.7;
function mapleWall(c: Pen) {
  const up = (y: number) => HIGH - y;
  block(c, CREAM, 0, 0, FRONT, HIGH);
  const glow = c.createLinearGradient(0, 0, 0, 0.42); glow.addColorStop(0, "#fffdf4"); glow.addColorStop(1, CREAM); block(c, glow, 0, 0, FRONT, 0.42);
  // A band of maple over the boards, a lower wall of it, and panels of it by the door
  for (const [x, y, w, h, s] of [[0, 2.98, FRONT, 0.36, 1], [0, 0.14, FRONT, 0.84, 5], [0, 0.98, 0.5, 2.36, 9], [8.72, 0.98, 0.73, 2.36, 13]]) { block(c, MAPLE, x, up(y + h), w, h); grain(c, x, up(y + h), w, h, s); }
  block(c, INK, 0, up(0.14), FRONT, 0.14);
  // White boards slide behind the screens, in frames of steel and cream with mitred corners.
  block(c, "#d9d3bf", 0.5, up(2.98), 8.22, 2);
  for (const x of [0.62, 3.42, 6.22]) {
    block(c, "#8f8d80", x - 0.02, up(2.82), 2.32, 1.84); block(c, "#eceade", x + 0.03, up(2.77), 2.22, 1); block(c, "#e2dfd0", x + 0.03, up(1.71), 2.22, 0.7);
    line(c, "#a9a79a", 0.03, x + 0.03, up(1.74), x + 2.25, up(1.74)); line(c, "#c9c5b4", 0.015, x + 0.07, up(2.73), x + 2.21, up(2.73), x + 2.21, up(1.81), x + 0.07, up(1.81), x + 0.07, up(2.73));
  }
  for (const x of [3.13, 5.93]) { block(c, "#e6dfca", x - 0.17, up(2.86), 0.34, 1.88); line(c, "#a39d89", 0.012, x - 0.29, up(2.97), x - 0.17, up(2.84), x - 0.17, up(0.98)); line(c, "#a39d89", 0.012, x + 0.29, up(2.97), x + 0.17, up(2.84), x + 0.17, up(0.98)); }
  const shade = c.createLinearGradient(0, up(0.96), 0, up(0.72)); shade.addColorStop(0, "#5a360c66"); shade.addColorStop(1, "#5a360c00"); block(c, shade, 0.52, up(0.96), 8.28, 0.24);
  // Dark seams between the panels
  const seam = "#7d4f1a";
  for (const x of [2.55, 5.35, 8.15]) line(c, seam, 0.012, x, up(0.98), x, up(0.14));
  for (const y of [0.98, 1.76, 2.5]) line(c, seam, 0.014, 8.72, up(y), FRONT, up(y));
  line(c, seam, 0.012, 9.12, up(2.5), 9.12, up(0.98)); for (const y of [1.7, 2.4]) line(c, seam, 0.012, 0, up(y), 0.5, up(y));
  // A switch plate, a red alarm and an outlet
  block(c, "#f4f1e8", 8.86, up(2.76), 0.08, 0.12, 0.01); block(c, "#f4f1e8", 9, up(2.76), 0.08, 0.12, 0.01); block(c, "#b3261e", 9.22, up(2.3), 0.13, 0.17, 0.015); block(c, "#fff", 9.245, up(2.2), 0.08, 0.02);
  for (const x of [1.7, 7.2]) block(c, "#f0e6cf", x, up(0.42), 0.07, 0.11, 0.01);
}
function slateWall(c: Pen) {
  const up = (y: number) => HIGH - y;
  block(c, SLATE, 0, 0, FRONT, HIGH);
  // The wall is cloth panels, with a deeper band above and a maple skirting.
  block(c, "#414b53", 0, 0, FRONT, 0.42);
  for (const x of [-4.98, -1.84, 0.86, 3.98]) { const lit = c.createRadialGradient(x - LEFT, 0.4, 0, x - LEFT, 0.4, 0.95); lit.addColorStop(0, "#fff3d090"); lit.addColorStop(1, "#fff3d000"); block(c, lit, x - LEFT - 1, 0, 2, 1.4); }
  for (let i = 0; i < 900; i++) line(c, i % 2 ? "#ffffff08" : "#0000000a", 0.01, noise(i) * FRONT, noise(i, 2) * HIGH, noise(i) * FRONT, noise(i, 2) * HIGH + 0.2);
  for (const x of [0.32, 3.4, 6.1]) line(c, "#334046", 0.014, x, 0.42, x, HIGH);
  line(c, "#334046", 0.014, 3.4, up(0.98), 6.1, up(0.98));
  block(c, BLOND, 0, up(0.2), FRONT, 0.2); grain(c, 0, up(0.2), FRONT, 0.2, 3); line(c, "#8f6a35", 0.01, 0, up(0.2), FRONT, up(0.2));
  // Two outlets, the boxes for the cameras over each screen, and a thermostat
  for (const [x, y] of [[2.5, 0.42], [2.62, 0.42], [6.4, 0.42], [1.6, 3.38], [1.75, 3.38], [7.7, 3.38], [7.85, 3.38], [6.0, 1.5]]) block(c, "#d9dad4", x, up(y), 0.07, 0.11, 0.01);
}
/** The white board in B0560: two panels that slide, with a sketch and someone's notes from the class before. */
function notes(c: Pen) {
  block(c, "#c9cbc4", 0, 0, 2.34, 1.66);
  for (const [y, h] of [[0.03, 0.88], [0.95, 0.68]]) { block(c, "#8d918c", 0.02, y, 2.3, h); block(c, y < 0.5 ? "#f1f2ec" : "#e6e8e1", 0.035, y + 0.015, 2.27, h - 0.03); for (const x of [0.5, 1.72]) block(c, "#8d918c", x, y + h - 0.02, 0.14, 0.02); }
  const pen = "#3c4350";
  for (const k of [0, 0.09, 0.21]) line(c, pen, 0.009, 0.42 + k * 0.3, 0.34 + k, 0.93 + k * 0.3, 0.52 + k);
  for (const t of [0.12, 0.4, 0.68, 0.94]) line(c, pen, 0.007, 0.42 + t * 0.51, 0.34 + t * 0.18, 0.48 + t * 0.51, 0.55 + t * 0.18);
  c.beginPath(); c.arc(0.72, 0.52, 0.045, 0, 7); c.stroke();
  // Handwriting, line by line
  range(8).forEach((i) => { let x = 1.42 + noise(i, 7) * 0.05; const y = 0.16 + i * 0.085, end = x + 0.3 + noise(i, 8) * 0.42; while (x < end) { const w = 0.05 + noise(x * 40, i) * 0.08; line(c, i % 5 ? pen : "#2f6f9c", 0.008, ...range(7).flatMap((k) => [x + (k / 6) * w, y + (k % 2 ? -0.026 : 0.008) * (0.5 + noise(k + x * 90, i))])); x += w + 0.035; } });
}
/** The door to the hallway, in a corner of its own at the level of the stage. */
function doorway(slate: boolean) {
  const m = press(), wall = slate ? "#56666c" : CREAM, jamb = slate ? BLOND : CREAM, w = WIDE - DOOR, mid = (WIDE + DOOR) / 2;
  m.color(jamb).box(0.05, 2.55, WALL - DEEP, DOOR - 0.012, 0, (WALL + DEEP) / 2 + 0.004).color(wall).box(w, HIGH - 2.55, 0.1, mid, 2.55, WALL - 0.05).box(w, 0.45, 0.1, mid, 2.12, DEEP).box(0.06, 2.12, 0.1, DOOR + 0.03, 0, DEEP).box(0.06, 2.12, 0.1, WIDE - 0.03, 0, DEEP);
  // Its frame, and the leaf open against the hallway
  m.color(slate ? BLOND : "#8d8b84").box(0.05, 2.1, 0.13, DOOR + 0.085, 0, DEEP).box(0.05, 2.1, 0.13, WIDE - 0.085, 0, DEEP).box(w - 0.12, 0.06, 0.13, mid, 2.1, DEEP);
  m.color(MAPLE).box(0.05, 2.08, 0.84, WIDE - 0.12, 0.01, DEEP - 0.5).color("#cfe3e4").box(0.056, 0.9, 0.12, WIDE - 0.12, 0.98, DEEP - 0.72).color(STEEL).box(0.1, 0.03, 0.16, WIDE - 0.17, 0.98, DEEP - 0.8);
  // A strip of the hallway, where people come from
  m.color("#cfc9ba").box(7.4, 0.1, 2.2, WIDE - 3.6, -0.1, DEEP - 1.15).color(CREAM).box(2.4, 2.5, 0.08, WIDE - 0.9, 0, DEEP - 2.2).box(0.1, 2.5, 2.2, WIDE + 0.06, 0, DEEP - 1.15);
  const sign = picture(0.36, 0.2, 140, (c) => { block(c, slate ? "#5b1712" : "#fbf8f0", 0, 0, 0.36, 0.2); write(c, "EXIT", 0.18, 0.105, 0.14, slate ? "#ff6b52" : "#c0271d", "center", 700); }, [[mid, 2.62, WALL + 0.02]], slate ? 1.5 : 1);
  return { m, sign };
}
/** Screens on rollers from the ceiling, held tight by cords so their black edges curve. */
function rollers(m: ReturnType<typeof press>) {
  const z = WALL + 0.24, half = (y: number) => 1.16 + (y > 2.6 ? 0.04 : 0.095) * ((y - 2.6) / 1.15) ** 2;
  for (const x of SCREENS.maple) {
    m.color("#0c0d0f");
    range(12).forEach((i) => { const [a, b] = [1.38 + i * 0.193, 1.38 + (i + 1) * 0.193]; m.quad([x - half(a), a, z], [x + half(a), a, z], [x + half(b), b, z], [x - half(b), b, z]).quad([x + half(a), a, z - 0.01], [x - half(a), a, z - 0.01], [x - half(b), b, z - 0.01], [x + half(b), b, z - 0.01]); });
    m.color("#17181b").box(2.62, 0.075, 0.075, x, 1.31, z);
  }
}
/** The teacher's desk, with a monitor that has its back to the class. */
function lectern(m: ReturnType<typeof press>, x: number, z: number, slate: boolean) {
  const h = slate ? 0.86 : 0.96;
  m.color(slate ? "#e4c590" : "#ead2a0").box(2, 0.045, 0.78, x, h, z).color(BLOND).box(1.86, 0.2, 0.66, x, h - 0.2, z).box(0.86, h - 0.3, 0.6, x - 0.42, 0.06, z).color("#c79c58").box(0.012, h - 0.3, 0.61, x - 0.42, 0.06, z);
  m.color(INK).box(0.07, h - 0.2, 0.07, x + 0.84, 0, z - 0.24).box(0.07, h - 0.2, 0.07, x + 0.84, 0, z + 0.24).box(0.07, 0.04, 0.62, x + 0.84, 0, z);
  const y = h + 0.045;
  // Monitor on an arm, a laptop, two control boxes, tissues, a speaker and a sheet of notes
  m.box(0.6, 0.36, 0.035, x - 0.52, y + 0.16, z + 0.12, 0.08).bar([x - 0.52, y + 0.32, z + 0.08], [x - 0.36, y + 0.02, z - 0.08], 0.018).box(0.24, 0.02, 0.18, x - 0.4, y, z - 0.08).box(0.2, 0.07, 0.16, x - 0.1, y, z + 0.18).box(0.2, 0.07, 0.16, x + 0.13, y, z + 0.18);
  m.color("#2f3237").box(0.5, 0.015, 0.02, x - 0.52, y + 0.47, z + 0.142, 0.08).color("#3e4247").box(0.36, 0.015, 0.25, x + 0.12, y, z - 0.16, PI);
  for (const [dx, dz] of slate ? [[0.4, 0.2]] : [[0.38, 0.22], [0.86, 0.16]]) m.color("#2d8f86").box(0.13, 0.1, 0.13, x + dx, y, z + dz, 0.1).color("#fff").plate(0.045, 0.06, x + dx, y + 0.1, z + dz, 7, 0.3);
  m.color("#f6f3ea").box(0.24, 0.006, 0.32, x + 0.62, y, z - 0.05, 0.3).color("#8b93a8").bar([x + 0.56, y + 0.05, z + 0.2], [x + 0.74, y + 0.05, z + 0.12], 0.035);
}

/* ---- Desks and seats ---- */
/** One long slab that follows the bend, from r1 to r2 and q1 to q2. */
function strip(m: ReturnType<typeof press>, r1: number, r2: number, [q1, q2]: [number, number], y: number, h: number, ends = true) {
  // Straight parts need no steps in between, so only the bends get them.
  const at = [q1, ...[-2, -1, 1, 2].filter((q) => q > q1 && q < q2), q2].flatMap((q, i, all) => {
    const from = all[i - 1];
    if (!i || abs(abs(q + from) - 3) > 1) return [q];
    const n = Math.ceil(abs(q - from) * 9);
    return range(n).map((k) => mix(from, q, (k + 1) / n));
  });
  const p = at.map((q) => { const a = plan(r1, q), b = plan(r2, q); return [[a.x, a.z], [b.x, b.z]]; });
  for (let i = 1; i < p.length; i++) {
    const [[a, b], [c, d]] = [p[i - 1], p[i]], v = (k: number[], up: number): V3 => [k[0], y + up, k[1]];
    m.quad(v(b, h), v(d, h), v(c, h), v(a, h)).quad(v(b, 0), v(d, 0), v(d, h), v(b, h)).quad(v(c, 0), v(a, 0), v(a, h), v(c, h));
    if (ends && i === 1) m.quad(v(a, 0), v(b, 0), v(b, h), v(a, h));
    if (ends && i === p.length - 1) m.quad(v(d, 0), v(c, 0), v(c, h), v(d, h));
  }
}
/** Carpet over the floor and every step up. The wall cuts the rows off at the sides. */
function carpet(risers: ReturnType<typeof press>, tint: string) {
  const position: number[] = [], uv: number[] = [], normal: number[] = [];
  const quad = (...p: V3[]) => [0, 1, 2, 0, 2, 3].forEach((i) => { const [x, y, z] = p[i]; position.push(x, y, z); uv.push(x / 2, z / 2); normal.push(0, 1, 0); });
  quad([-WIDE, 0, BACK], [WIDE, 0, BACK], [WIDE, 0, DEEP], [-WIDE, 0, DEEP]);
  const corner = bend((atan2(WIDE - CX, BACK - CZ) * 180) / PI);
  ROWS.slice(1).forEach((r, i) => {
    const y = (i + 1) * RISE, end = i ? bend((asin((WIDE - CX) / r) * 180) / PI) : 2 + ARM + 0.08;
    const steps = range(23).map((k) => (k / 22) * end).concat(corner, 1, 2).filter((q) => q <= end).sort((a, b) => a - b), all = [...steps.slice(1).reverse().map((q) => -q), ...steps];
    const p = all.map((q) => { const a = plan(r, q), far = min(a.u ? (WIDE - CX) / abs(a.u) : 99, a.v ? (BACK - CZ) / a.v : 99); return [a.x, a.z, a.x + a.u * (far - r), a.z + a.v * (far - r)]; });
    risers.color("#232427");
    for (let k = 1; k < p.length; k++) {
      const a = p[k - 1], b = p[k];
      quad([a[2], y, a[3]], [b[2], y, b[3]], [b[0], y, b[1]], [a[0], y, a[1]]);
      risers.quad([b[0], y - RISE, b[1]], [a[0], y - RISE, a[1]], [a[0], y, a[1]], [b[0], y, b[1]]);
    }
    if (!i) for (const s of [-1, 1]) { const q = [s * (CX + r), 0, CZ - ARM - 0.08], w = [s * WIDE, 0, q[2]], [a, b] = s < 0 ? [q, w] : [w, q]; risers.quad([a[0], 0, a[2]], [b[0], 0, b[2]], [b[0], y, b[2]], [a[0], y, a[2]]); }
    // One step between each row and the next, with a steel edge that is easy to see
    for (const s of [-1, 1]) {
      const { x, z, u, v } = plan(r - 0.15, s * bend(AISLE)), a = atan2(u, v);
      risers.color("#2c2d31").box(GAP * 1.9, RISE / 2, 0.3, x, y - RISE, z, a).color("#86888b").box(GAP * 1.9, 0.012, 0.03, x - u * 0.135, y - RISE / 2, z - v * 0.135, a);
      const lip = plan(r + 0.015, s * bend(AISLE)); risers.box(GAP * 1.9, 0.012, 0.03, lip.x, y, lip.z, a).color("#2c2d31");
    }
  });
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.width = canvas.height = 128;
  c.fillStyle = tint; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) { c.fillStyle = ["#ffffff12", "#0000002e", "#c8a07814", "#00001c1c"][i % 4]; c.fillRect(Math.floor(noise(i) * 128), Math.floor(noise(i, 2) * 128), 1 + noise(i, 3) * 7, 1); }
  const map = new THREE.CanvasTexture(canvas), g = new THREE.BufferGeometry();
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  g.setIndex(range(position.length / 3));
  const mesh = solid(g, paint("#ffffff", { map }));
  mesh.castShadow = false;
  return mesh;
}
function desks(m: ReturnType<typeof press>, slate: boolean) {
  const top = slate ? "#efebe0" : "#6d7078", wood = slate ? "#dcae6c" : BLOND;
  ROWS.forEach((r, k) => {
    const y = k * RISE;
    for (const span of DESKS[k]) {
      const last = r + DESK;
      m.color(EDGE); strip(m, r, r + 0.02, span, y + TOP - 0.045, 0.045); strip(m, last - 0.02, last, span, y + TOP - 0.045, 0.045);
      m.color(top); strip(m, r + 0.02, last - 0.02, span, y + TOP - 0.045, 0.045);
      m.color(wood); strip(m, r + 0.04, r + 0.065, span, y + TOP - 0.42, 0.375);
      // In B0560 the front row ends in half rounds.
      if (slate && !k) span.forEach((q) => { const { x, z } = plan(r + DESK / 2, q); m.color(EDGE).plate(DESK / 2 - 0.001, 0.043, x, y + TOP - 0.047, z, 22).color(top).plate(DESK / 2 - 0.02, 0.0445, x, y + TOP - 0.0455, z, 22); });
      const long = (() => { const [a, b] = span.map((q) => plan(r, q)); return hypot(a.x - b.x, a.z - b.z); })(), legs = max(2, Math.round(long / 1.5) + 1);
      range(legs).forEach((i) => {
        const e = i === 0 || i === legs - 1, q = mix(span[0], span[1], mix(0.02, 0.98, i / (legs - 1))), { x, z, u, v } = plan(r + 0.27, q), a = atan2(u, v);
        // The ends are closed with a maple panel and stand on a black foot.
        if (e) m.color(wood).box(0.03, 0.375, DESK - 0.1, x, y + TOP - 0.42, z, a);
        m.color(INK).box(0.07, TOP - 0.42, 0.09, x, y, z, a).box(0.08, 0.03, 0.46, x, y, z, a);
      });
      // Outlets under small lids, a few of them flipped up
      range(max(1, Math.round(long / 1.25))).forEach((i, _, all) => {
        const { x, z, u, v } = plan(r + 0.13, mix(span[0], span[1], (i + 0.5) / all.length)), a = atan2(u, v);
        m.color(slate ? "#8d8f8e" : "#26282c").box(0.19, 0.006, 0.09, x, y + TOP, z, a);
        if (noise(i + k * 7, 4) > 0.55) m.color(INK).box(0.13, 0.045, 0.045, x, y + TOP, z, a);
      });
    }
    // Rails up the aisles, black or white posts with a maple grip
    if (k) for (const s of [-1, 1]) {
      const a = plan(r - 0.24, s * inner(k)), b = plan(r + 0.62, s * inner(k)), off = 0.07, tilt = bend(AISLE - open(k)) - 1, dx = cos(tilt * PI / 2) * off * s, dz = -sin(tilt * PI / 2) * off;
      const foot: V3 = [a.x + dx, y - RISE / 2, a.z + dz], head: V3 = [b.x + dx, y, b.z + dz];
      m.color(slate ? "#e8e6df" : INK); for (const [x, low, z] of [foot, head]) m.box(0.035, 0.86, 0.035, x, low, z);
      m.color(BLOND).bar([foot[0], foot[1] + 0.87, foot[2]], [head[0], head[1] + 0.87, head[2]], 0.026);
    }
  });
}
/** Black mesh chairs. Those in the rows swing out from the desk on a fixed arm and the others roll. */
const chairShape = (loose: boolean) => {
  const m = press(), curve = (i: number, y: number, more = 0): V3 => { const t = i / 4 - 0.5, wide = mix(0.42, 0.47, (y - 0.4) / 0.42); return [t * wide, y, -0.235 - (y - 0.4) * 0.16 + t * t * 0.17 + more]; };
  m.color("#3b3e44");
  range(4).forEach((i) => {
    const y = [0.43, 0.6, 0.8];
    for (let k = 1; k < 3; k++) m.quad(curve(i, y[k - 1], 0.012), curve(i + 1, y[k - 1], 0.012), curve(i + 1, y[k], 0.012), curve(i, y[k], 0.012)).quad(curve(i + 1, y[k - 1], -0.012), curve(i, y[k - 1], -0.012), curve(i, y[k], -0.012), curve(i + 1, y[k], -0.012));
  });
  m.color(INK);
  range(4).forEach((i) => m.bar(curve(i, 0.8), curve(i + 1, 0.8), 0.016).bar(curve(i, 0.42), curve(i + 1, 0.42), 0.014));
  for (const i of [0, 4]) m.bar(curve(i, 0.42), curve(i, 0.8), 0.016);
  m.color("#1f2125").box(0.43, 0.05, 0.42, 0, 0.312, 0.01).color(INK).bar([0, 0.33, -0.12], [0, 0.42, -0.262], 0.03).box(0.06, 0.26, 0.06, 0, 0.06, 0);
  if (loose) range(5).forEach((i) => { const a = i * 1.257 + 0.3, x = sin(a) * 0.26, z = cos(a) * 0.26; m.color("#a4a7a9").bar([0, 0.09, 0], [x, 0.055, z], 0.018).color(INK).box(0.03, 0.045, 0.045, x, 0, z, a); });
  else m.box(0.2, 0.02, 0.2, 0, 0, 0).bar([0, 0.12, 0], [0.03, 0.12, 0.42], 0.022);
  return m.mesh().geometry;
};
export function chairs(spots: Spot[], loose: boolean) {
  const all = many(chairShape(loose), spots.length, "#ffffff");
  all.place((o, i) => place(o, spots[i]));
  return all;
}

/* ---- What people brought ---- */
export type Thing = "laptop" | "notes" | "bottle" | "cup" | "phone" | "coat" | "bag" | "pizza" | "papers";
const TINTS = ["#e39a8f", "#24476b", "#2f6b57", "#d6c6a2", "#1c1f24", "#c4704a", "#5b8fb0", "#d2a54b"];
/** Puts something on the desk in front of a seat, over its back or on the floor beside it. */
function bring(m: ReturnType<typeof press>, thing: Thing, at: Spot, i: number) {
  const s = sin(at.a), c = cos(at.a), tint = TINTS[i % TINTS.length], top = at.y + TOP;
  /** Steps to someone's left and forward. */
  const go = (side: number, on: number): [number, number] => [at.x + c * side + s * on, at.z - s * side + c * on];
  const box = (w: number, h: number, d: number, side: number, y: number, on: number, a = 0) => { const [x, z] = go(side, on); m.box(w, h, d, x, y, z, at.a + a); };
  const post = (r: number, h: number, side: number, y: number, on: number, tip = 1) => { const [x, z] = go(side, on); m.plate(r, h, x, y, z, 12, tip); };
  if (thing === "laptop") {
    m.color(i % 2 ? "#c3c6c9" : "#3a3d42"); box(0.32, 0.014, 0.22, 0, top, 0.5);
    const tilt = (side: number, y: number, on: number): V3 => { const [x, z] = go(side, on + y * 0.25); return [x, top + 0.01 + y, z]; };
    m.quad(tilt(-0.16, 0, 0.62), tilt(0.16, 0, 0.62), tilt(0.16, 0.21, 0.62), tilt(-0.16, 0.21, 0.62));
    m.color("#dfeef5").quad(tilt(0.15, 0.012, 0.615), tilt(-0.15, 0.012, 0.615), tilt(-0.15, 0.2, 0.615), tilt(0.15, 0.2, 0.615));
    m.color("#7fa9c4").quad(tilt(0.12, 0.13, 0.61), tilt(-0.02, 0.13, 0.61), tilt(-0.02, 0.17, 0.61), tilt(0.12, 0.17, 0.61));
  } else if (thing === "notes") { m.color("#f8f5ec"); box(0.21, 0.012, 0.28, 0, top, 0.5, 0.12); m.color(tint); box(0.02, 0.016, 0.28, 0.11, top, 0.487, 0.12); m.color("#8b9aa6"); range(4).forEach((k) => box(0.14, 0.002, 0.008, 0, top + 0.012, 0.42 + k * 0.045, 0.12)); }
  else if (thing === "papers") { m.color("#fbf8f0"); box(0.21, 0.006, 0.28, 0.02, top, 0.5, -0.2); box(0.21, 0.006, 0.28, -0.05, top + 0.006, 0.52, 0.15); }
  else if (thing === "bottle") { m.color(tint); post(0.042, 0.2, 0.33, top, 0.58); m.color(INK); post(0.03, 0.045, 0.33, top + 0.2, 0.58); }
  else if (thing === "cup") { m.color("#f7f4ec"); post(0.034, 0.11, -0.3, top, 0.55, 1.25); m.color("#b7664a"); post(0.0415, 0.05, -0.3, top + 0.035, 0.55); }
  else if (thing === "phone") { m.color(INK); box(0.075, 0.01, 0.15, -0.26, top, 0.46, 0.3); }
  else if (thing === "bag") {
    // A backpack on the floor, soft at the corners, with a pocket and a loop to carry it by
    const soft = (w: number, d: number) => (a: number) => 1 / (abs(sin(a - at.a) / w) ** 3 + abs(cos(a - at.a) / d) ** 3) ** (1 / 3), [x, z] = go(0.43, -0.06), [px, pz] = go(0.43, -0.17), y = at.y;
    m.color(tint).plate(soft(0.16, 0.1), 0.3, x, y, z, 18, 0.94).plate(soft(0.15, 0.094), 0.07, x, y + 0.3, z, 18, 0.55).plate(soft(0.12, 0.05), 0.18, px, y + 0.03, pz, 14, 0.9);
    m.color("#22252a").plate(soft(0.162, 0.102), 0.02, x, y, z, 18); const loop = [-0.05, -0.03, 0.03, 0.05].map((k, i): V3 => { const [u, v] = go(0.43 + k, -0.06); return [u, y + 0.35 + (i % 3 ? 0.06 : 0), v]; }); range(3).forEach((i) => m.bar(loop[i], loop[i + 1], 0.01));
  } else if (thing === "coat") {
    // Over the back of the chair, in folds, with the sleeves hanging down
    const hang = [[0.6, -0.2, 0.2], [0.79, -0.23, 0.235], [0.84, -0.29, 0.245], [0.8, -0.345, 0.25], [0.56, -0.375, 0.25], [0.26, -0.395, 0.262]], n = 9;
    const fold = (k: number, i: number): V3 => { const [y, on, w] = hang[k], t = (i / n) * 2 - 1, deep = (k < 2 ? k - 2 : k - 3) * 0.009, [x, z] = go(t * w, on + sin(i * 2.3) * deep + (1 - t * t) * -0.045 + 0.02); return [x, at.y + y - (k === 5 ? cos(i * 2.3) * 0.006 : 0), z]; };
    m.color(tint); for (let k = 1; k < hang.length; k++) for (let i = 0; i < n; i++) m.quad(fold(k - 1, i), fold(k - 1, i + 1), fold(k, i + 1), fold(k, i));
    for (const k of [-1, 1]) { const [a, b, c] = [[0.24, 0.79, -0.3], [0.29, 0.55, -0.33], [0.27, 0.34, -0.32]].map(([u, y, on]): V3 => { const [x, z] = go(u * k, on); return [x, at.y + y, z]; }); m.bar(a, b, 0.05).bar(b, c, 0.042); }
    m.color(new THREE.Color(tint).multiplyScalar(0.6).getStyle()); box(0.3, 0.02, 0.05, 0, at.y + 0.838, -0.28);
  } else { m.color("#f4efe2"); box(0.4, 0.045, 0.4, 0, top, 0.55); box(0.4, 0.045, 0.4, 0.03, top + 0.047, 0.56, 0.1); m.color("#4d8f4f"); box(0.2, 0.004, 0.12, 0.03, top + 0.092, 0.56, 0.1); m.color("#c8433a"); box(0.4, 0.012, 0.012, 0, top + 0.03, 0.352); }
}

/** One of the two rooms, empty but for its chairs and what the class brought.
    `empty` are places without a chair, for people who bring their own, `loose` is for chairs on the floor and
    `tint` is the color of the carpet. */
export function* classroom(look: Finish, { empty = [], brought = [], loose = [], tint = CARPET }: { empty?: Spot[]; brought?: [Thing, Spot][]; loose?: Spot[]; tint?: string }) {
  const slate = look === "slate", m = press(), root = group([0, 0.1, 0]);
  // The room is cut open at the back and on the left, just above the floor. The wall on the right slopes down.
  m.color("#2a2c30").box(WIDE * 2 + 0.24, 0.09, BACK - DEEP + 0.12, 0, -0.1, (BACK + DEEP) / 2 + 0.06);
  const wall = slate ? "#dcdcd6" : CREAM, cut = slate ? "#c4c6c1" : "#d8ccae", high = [[DEEP, HIGH], [-1.2, HIGH], [BACK + 0.12, 1.25]];
  for (const [from, to, h] of [[WALL, 1.1, 0.42], [1.1, BACK, 0.72]]) m.color(cut).box(0.12, h - 0.03, to - from, -WIDE - 0.06, 0, (from + to) / 2).color(EDGE).box(0.12, 0.03, to - from, -WIDE - 0.06, h - 0.03, (from + to) / 2);
  m.color(cut).box(WIDE * 2 + 0.12, 0.69, 0.12, -0.06, 0, BACK + 0.06).color(EDGE).box(WIDE * 2 + 0.12, 0.03, 0.12, -0.06, 0.69, BACK + 0.06);
  for (let i = 1; i < high.length; i++) {
    const [[a, h], [b, g]] = [high[i - 1], high[i]], x = WIDE, y = WIDE + 0.12;
    m.color(wall).quad([x, 0, a], [x, 0, b], [x, g, b], [x, h, a]).quad([y, 0, b], [y, 0, a], [y, h, a], [y, g, b]).color("#fbf7ec").quad([x, h, a], [y, h, a], [y, g, b], [x, g, b]);
  }
  m.color(wall).quad([WIDE, 0, BACK + 0.12], [WIDE + 0.12, 0, BACK + 0.12], [WIDE + 0.12, 1.25, BACK + 0.12], [WIDE, 1.25, BACK + 0.12]);
  // A white board on the side wall, over a maple rail
  const side = WIDE - 0.02;
  m.color(STEEL).box(0.03, 1.16, 2.9, side, 1.12, -1.5).color("#f6f5ef").box(0.034, 1.1, 2.84, side - 0.002, 1.15, -1.5).color(STEEL).box(0.08, 0.025, 2.9, side - 0.03, 1.1, -1.5).color(EDGE).box(0.02, 0.025, BACK - DEEP - 3.6, side + 0.01, 2.62, (DEEP + BACK) / 2 - 1.8).box(0.03, 0.06, 4.6, side, 0.98, 2.35);
  if (slate) {
    // A round clock, a quarter past seven
    const cy = 2.35, cz = 1.05; for (const [r, x, ink] of [[0.17, side - 0.02, INK], [0.145, side - 0.024, "#fbf9f2"]] as const) { m.color(ink); range(24).forEach((i) => { const [a, b] = [i, i + 1].map((k) => (k * PI) / 12); m.quad([x, cy, cz], [x, cy + sin(a) * r, cz + cos(a) * r], [x, cy + sin(b) * r, cz + cos(b) * r]); }); }
    m.color(INK).bar([side - 0.03, cy, cz], [side - 0.03, cy - 0.01, cz + 0.12], 0.005).bar([side - 0.03, cy, cz], [side - 0.03, cy - 0.065, cz - 0.045], 0.007);
  }
  yield;
  const floor = carpet(m, tint);
  yield;
  const door = doorway(slate);
  const front = picture(FRONT, HIGH, 104, slate ? slateWall : mapleWall, [[(LEFT + DOOR) / 2, 0, WALL]]);
  m.color(slate ? "#39474d" : "#d8cfba").box(FRONT + 0.12, HIGH, 0.12, (LEFT + DOOR) / 2 - 0.06, 0, WALL - 0.07).color("#fbf7ec").box(WIDE * 2 + 0.24, 0.05, 0.3, 0, HIGH, WALL - 0.02);
  yield;
  if (slate) {
    // Screens set into the wall, a maple shelf under each and a board that slides in a maple frame
    for (const x of SCREENS.slate) m.color("#0b0c0e").box(2.86, 1.76, 0.07, x, 1.4, WALL + 0.03).color(BLOND).box(2.86, 0.05, 0.18, x, 1.3, WALL + 0.09).color("#2d8f86").box(0.12, 0.09, 0.1, x + 1.05, 1.35, WALL + 0.115).color("#f0d774").plate(0.035, 0.05, x + 1.22, 1.35, WALL + 0.125, 10).color("#f6f3ea").plate(0.035, 0.09, x - 1.2, 1.35, WALL + 0.125, 10);
    m.color(BLOND).box(2.5, 0.08, 0.1, -0.5, 2.62, WALL + 0.05).box(0.08, 1.7, 0.1, -1.71, 0.92, WALL + 0.05).box(0.08, 1.7, 0.1, 0.71, 0.92, WALL + 0.05).color(STEEL).box(2.34, 0.035, 0.12, -0.5, 0.93, WALL + 0.06);
    // Long lights hang from what is left of the ceiling, each with a short one across its end.
    for (const x of [-4.98, -1.84, 0.86, 3.98]) {
      door.m.color("#e4e5e0").box(0.07, 0.05, 1.7, x, HIGH, WALL + 0.95); for (const z of [0.4, 1.6]) door.m.box(0.014, 0.42, 0.014, x, 3.3, WALL + z);
      door.m.color("#fffdf2").box(0.11, 0.07, 1.75, x, 3.24, WALL + 0.98).box(0.5, 0.05, 0.11, x, 3.25, WALL + 1.91);
    }
    // A camera over each screen, a stool with a round back and a gray bin
    for (const x of SCREENS.slate) m.color("#e9e9e4").box(0.13, 0.1, 0.1, x + 0.25, 3.3, WALL + 0.06).color(INK).box(0.05, 0.05, 0.03, x + 0.25, 3.325, WALL + 0.12);
    m.color(EDGE).plate(0.2, 0.035, 2.35, 0.66, -3.6, 16); range(4).forEach((i) => { const a = i * PI / 2 + 0.78; m.color(INK).bar([2.35 + sin(a) * 0.12, 0.66, -3.6 + cos(a) * 0.12], [2.35 + sin(a) * 0.21, 0, -3.6 + cos(a) * 0.21], 0.014); });
    m.color(EDGE); range(5).forEach((i) => { const a = PI + (i - 2) * 0.38, b = a + 0.38; m.quad(...([[a, 0.76], [b, 0.76], [b, 1.04], [a, 1.04]].map(([t, y]): V3 => [2.35 + sin(t - 0.19) * 0.2, y, -3.6 + cos(t - 0.19) * 0.2]) as [V3, V3, V3, V3])).quad(...([[b, 0.76], [a, 0.76], [a, 1.04], [b, 1.04]].map(([t, y]): V3 => [2.35 + sin(t - 0.19) * 0.21, y, -3.6 + cos(t - 0.19) * 0.21]) as [V3, V3, V3, V3])); });
    m.color("#6f9ab3").box(0.4, 0.68, 0.36, 3.75, 0, -4.1).color("#5b849c").box(0.42, 0.04, 0.38, 3.75, 0.68, -4.1);
  } else {
    // The chalk tray with sanitizer and wipes, a camera and a stool beside the desk
    door.m.color("#a8a59a").box(8.3, 0.035, 0.12, LEFT + 4.62, 0.97, WALL + 0.06).color("#7e7b70").box(8.3, 0.03, 0.02, LEFT + 4.62, 0.955, WALL + 0.12);
    for (const x of [-4.55, 0.78, 3.3]) m.color("#7fc99b").box(0.05, 0.11, 0.05, x, 1.005, WALL + 0.07).color("#fff").box(0.02, 0.04, 0.02, x, 1.11, WALL + 0.07);
    m.color("#f0ead8").plate(0.045, 0.16, -4.42, 1.005, WALL + 0.07, 10).color(INK).box(0.09, 0.09, 0.12, 3.72, 2.78, WALL + 0.07).color(STEEL).box(0.03, 0.03, 0.02, 3.72, 2.81, WALL + 0.14);
    rollers(m);
    range(4).forEach((i) => { const a = i * PI / 2 + 0.78; m.color("#a8743b").bar([1.68 + sin(a) * 0.1, 0.62, -3.45 + cos(a) * 0.1], [1.68 + sin(a) * 0.17, 0, -3.45 + cos(a) * 0.17], 0.018); });
    m.color("#2b3f63").plate(0.17, 0.05, 1.68, 0.62, -3.45, 16);
  }
  lectern(m, slate ? 0.98 : 0.55, -3.7, slate);
  yield;
  desks(m, slate);
  yield;
  brought.forEach(([thing, at], i) => bring(m, thing, at, i + (thing === "coat" ? 3 : 0)));
  yield;
  const spots = ROWS.flatMap((_, k) => ([0, 1, -1] as const).flatMap((part) => row(k, part))).filter((s) => !empty.some((e) => hypot(e.x - s.x, e.z - s.z) < 0.5));
  // Thin edges by the wall throw only specks of shadow, so theirs is painted.
  const trim = door.m.mesh(); trim.castShadow = false;
  yield;
  if (slate) root.add(picture(2.34, 1.66, 150, notes, [[-0.5, 0.95, WALL + 0.04]]));
  root.add(m.mesh(), trim, door.sign, floor, front, chairs(spots, slate), ...(loose.length ? [chairs(loose, true)] : []));
  return root;
}

/* ---- People ---- */
export type Clothes = { top: string; legs?: string; draw?: (c: Pen, arm: boolean) => void };
/* A figure has one color for its whole top. Here each has a strip of paper with their clothes on it: across, it
   runs from the middle of the chest around to the back, and up it is as tall as they are. */
const CELL = 128, ACROSS = 8, LOW = 0.3, SPAN = 0.8;
const MARKS = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#1c1714", C.navy, "#12283a"], NAMES = ["top", "legs", "skin", "hair", "shoes", "ink", "chair", "tyre"] as const;
/** One sheet with everyone's clothes. `wear` makes the people. */
export function wardrobe(n: number) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!, wide = ACROSS * CELL, tall = Math.ceil(n / ACROSS) * CELL;
  canvas.width = wide; canvas.height = tall;
  const map = new THREE.CanvasTexture(canvas), cloth = paint("#ffffff", { map }), keys = MARKS.map((k) => { const { r, g, b } = new THREE.Color(k), l = hypot(r, g, b); return [r / l, g / l, b / l]; });
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  let used = 0;
  return (h: number, skin: string, clothes: Clothes, look: Look & { ride?: boolean } = {}): Mover => {
    const i = used++, x0 = (i % ACROSS) * CELL, y0 = Math.floor(i / ACROSS) * CELL, { ride, tint = "#2a1a12", shoes = "#2b211b", ...rest } = look;
    const marked: Look = { ...rest, legs: MARKS[1], tint: MARKS[3], shoes: MARKS[4], pose: {} }, who = ride ? roller(MARKS[0], MARKS[2], C.navy, h, marked) : walker(MARKS[0], MARKS[2], h, marked);
    const colors = { top: clothes.top, legs: clothes.legs ?? "#2c3440", skin, hair: tint, shoes, ink: "#1c1714", chair: "#3f4a52", tyre: "#1d2124" };
    // The chest, an arm, and a swatch for everything of one color
    for (const arm of [false, true]) {
      const [x, w] = arm ? [x0 + 64, 32] : [x0, 64];
      c.save(); c.beginPath(); c.rect(x, y0, w, CELL); c.clip(); c.setTransform(w, 0, 0, -CELL / SPAN, x, y0 + (CELL * (LOW + SPAN)) / SPAN);
      c.fillStyle = clothes.top; c.fillRect(0, 0, 1, 2); clothes.draw?.(c, arm); c.restore();
    }
    NAMES.slice(1).forEach((name, k) => { c.fillStyle = colors[name]; c.fillRect(x0 + 96 + (k % 4) * 8, y0 + (k >> 2) * 64, 8, 64); });
    let mesh!: THREE.Mesh; who.traverse((o) => { if (o instanceof THREE.Mesh) mesh = o; });
    const { position: p, color } = mesh.geometry.attributes, uv = new Float32Array(p.count * 2);
    let chest = true;
    for (let v = 0; v < p.count; v++) {
      const r = color.getX(v), g = color.getY(v), b = color.getZ(v);
      let k = 0, most = 0;
      for (let j = 0; j < keys.length; j++) { const d = keys[j][0] * r + keys[j][1] * g + keys[j][2] * b; if (d > most * 1.0001) { most = d; k = j; } }
      if (k) chest = false;
      let u = 100 + ((k - 1) % 4) * 8, w = ((k - 1) >> 2) * 64 + 32;
      if (!k) {
        const x = p.getX(v), z = p.getZ(v), y = p.getY(v) + (ride ? 0.115 : 0), around = chest ? atan2(abs(x), z / 0.8) : atan2(abs(abs(x) - 0.178), z);
        u = (chest ? 1 : 65) + (around / PI) * (chest ? 62 : 30); w = clamp(((LOW + SPAN - y) / SPAN) * CELL, 1, CELL - 1);
      }
      uv[v * 2] = (x0 + u) / wide; uv[v * 2 + 1] = 1 - (y0 + w) / tall;
    }
    mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    mesh.material = cloth;
    return who;
  };
}
export const area = (c: Pen, color: string, ...points: number[]) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]); c.fill(); };
/* Clothes, seen from the middle of the chest outward. */
export const clothes = {
  plain: (top: string, legs?: string): Clothes => ({ top, legs }),
  /** A jacket over a shirt, with or without a tie. */
  jacket: (top: string, shirt: string, tie?: string, legs = top): Clothes => ({ top, legs, draw: (c, arm) => {
    if (arm) { c.fillStyle = shirt; c.fillRect(0, 0.6, 1, 0.045); return; }
    area(c, shirt, 0, 0.7, 0.07, 0.8, 0.2, 0.97, 0.3, 1.06, 0, 1.06);
    if (tie) area(c, tie, 0, 0.7, 0.045, 0.74, 0.05, 0.8, 0.03, 0.98, 0.055, 1.02, 0, 1.03);
    c.fillStyle = "#00000040"; c.beginPath(); c.moveTo(0.07, 0.78); c.lineTo(0.22, 0.97); c.lineTo(0.33, 1.05); c.lineTo(0.42, 1.0); c.lineTo(0.31, 0.93); c.lineTo(0.35, 0.9); c.lineTo(0.09, 0.72); c.fill();
    c.fillStyle = "#00000055"; c.fillRect(0, 0.4, 0.012, 0.31); c.fillStyle = "#0008"; c.fillRect(0.03, 0.66, 0.02, 0.014);
  } }),
  /** A sweater with a zip at the neck and a collar. */
  zip: (top: string, trim: string, legs?: string, under?: string): Clothes => ({ top, legs, draw: (c, arm) => {
    if (arm) { c.fillStyle = "#0000002a"; c.fillRect(0, 0.6, 1, 0.05); return; }
    c.fillStyle = trim; c.fillRect(0, 0.84, 0.03, 0.22); c.fillStyle = "#00000026"; c.fillRect(0, 1.005, 1, 0.07); c.fillRect(0, 0.5, 1, 0.06);
    if (under) area(c, under, 0, 0.92, 0.12, 1.03, 0.2, 1.06, 0, 1.06);
  } }),
  /** A shirt with a collar, plain or checked. */
  shirt: (top: string, check?: string, legs?: string): Clothes => ({ top, legs, draw: (c, arm) => {
    if (check) { c.fillStyle = check; range(20).forEach((i) => c.fillRect(0, 0.45 + i * 0.034, 1, 0.012)); range(arm ? 5 : 14).forEach((i) => c.fillRect((i + 0.5) / (arm ? 5 : 14), 0, arm ? 0.07 : 0.02, 2)); }
    if (arm) return;
    c.fillStyle = "#00000030"; c.fillRect(0, 0.5, 0.012, 0.5); area(c, "#ffffff66", 0.02, 0.97, 0.16, 1.0, 0.3, 1.06, 0, 1.06);
  } }),
  /** A hood down the back and a pocket. */
  hoodie: (top: string, legs?: string, word?: string): Clothes => ({ top, legs, draw: (c, arm) => {
    c.fillStyle = "#00000030";
    if (arm) { c.fillRect(0, 0.6, 1, 0.05); return; }
    c.fillRect(0, 0.5, 1, 0.055); c.fillRect(0, 0.6, 0.22, 0.012); area(c, "#00000038", 1, 0.83, 0.85, 0.86, 0.66, 0.99, 0.6, 1.06, 1, 1.06); c.fillStyle = "#fff9"; c.fillRect(0.06, 0.88, 0.014, 0.14);
    if (word) { c.fillStyle = word; c.fillRect(0.8, 0.74, 0.2, 0.035); c.fillRect(0.86, 0.69, 0.14, 0.02); }
  } }),
  stripes: (top: string, band: string, legs?: string): Clothes => ({ top, legs, draw: (c) => { c.fillStyle = band; range(8).forEach((i) => c.fillRect(0, 0.5 + i * 0.066, 1, 0.026)); } }),
  /** Zigzags on an open cardigan over a black top. */
  zigzag: (top: string, band: string, legs?: string): Clothes => ({ top, legs, draw: (c, arm) => {
    c.strokeStyle = band; c.lineWidth = 0.022;
    const n = arm ? 6 : 16;
    range(13).forEach((i) => { c.beginPath(); range(n + 1).forEach((k) => c.lineTo(k / n, 0.4 + i * 0.054 + (k % 2) * 0.024)); c.stroke(); });
    if (!arm) { c.fillStyle = "#17171a"; c.fillRect(0, 0.4, 0.2, 0.7); c.fillStyle = "#e8e4da"; range(5).forEach((i) => c.fillRect(0.02 + i * 0.022, 0.93 + i * 0.024, 0.02, 0.012)); }
  } }),
  /** Small dark bows on a light top. */
  bows: (top: string, ink: string, legs?: string): Clothes => ({ top, legs, draw: (c, arm) => {
    const n = arm ? 3 : 7;
    c.fillStyle = ink;
    range(12).forEach((i) => range(n).forEach((k) => { const x = (k + 0.3 + (i % 2) * 0.5) / n, y = 0.52 + i * 0.047, w = arm ? 0.09 : 0.036; area(c, ink, x, y, x + w, y + 0.012, x + w, y - 0.01); area(c, ink, x, y, x - w, y + 0.012, x - w, y - 0.01); c.fillRect(x - w * 0.5, y - 0.018, w * 0.3, 0.014); }));
  } }),
};

/* Ways to sit in class. Hands on a desk reach a little up and forward. `hand` puts the left one up and `right` the right. */
const both = (arm: number[]) => ({ armL: arm, armR: arm });
export const sits = {
  listen: { ...both([0.62, 0.1, 0.95, 0.75]), back: [0.06], head: [-0.04] },
  lap: { ...both([0.28, 0.1, 1.05, 0.6]), head: [-0.02] },
  type: { ...both([0.62, 0.08, 0.98, 0.3]), back: [0.08], head: [0.2] },
  write: { armL: [0.62, 0.14, 1, 0.85], armR: [0.72, 0.05, 0.86, 0.3], back: [0.16], head: [0.32, 0.06] },
  chin: { armL: [0.62, 0.1, 0.95, 0.9], armR: [0.86, 0.02, 2.05, 0.7], back: [0.12], head: [0.04, -0.08] },
  crossed: { armL: [0.6, 0.12, 1.6, 1.15], armR: [0.7, 0.12, 1.45, 1.15], back: [-0.05], head: [-0.03] },
  hand: { armL: [2.95, -0.1, 0.12], armR: [0.62, 0.1, 0.95, 0.75], back: [0.04], head: [-0.08] },
  right: { armL: [0.62, 0.1, 0.95, 0.75], armR: [2.95, -0.1, 0.12], back: [0.04], head: [-0.08] },
  mic: { armL: [0.3, 0.1, 1.05, 0.6], armR: [0.72, 0.1, 2.02, 0.62], head: [-0.03] },
  talk: { armL: [0.62, 0.42, 1.2, -0.2], armR: [0.72, 0.1, 2.02, 0.62], head: [-0.04, 0.04] },
} satisfies Record<string, Pose>;
/** Someone in a seat, who turns their head, and their shoulders a little, toward a place. */
export function guest(who: Mover, at: Spot, ride = false) {
  place(who, { ...at, a: at.a - (ride ? PI / 2 : 0) });
  let shown = "";
  return Object.assign(who, {
    at,
    face(pose: Pose, tx: number, tz: number, nod = 0, lean = 0, sit = 1) {
      const to = atan2(tx - who.position.x, tz - who.position.z) - (ride ? who.rotation.y + PI / 2 : who.rotation.y), side = clamp(atan2(sin(to), cos(to)), -1.35, 1.35);
      const now: Pose = { ...pose, head: [(pose.head?.[0] ?? 0) + nod, pose.head?.[1] ?? 0, side * 0.66], back: [(pose.back?.[0] ?? 0) + lean, pose.back?.[1] ?? 0, side * 0.3] };
      // Bending a body is slow, so it waits for a change that is big enough to see.
      const key = [sit, ...Object.values(now).flat()].map((v) => Math.round((v as number) * 160)).join();
      if (key !== shown) who.pose(ride ? now : sit >= 1 ? seated(now) : between(poses.stand, seated(now), sit));
      shown = key;
    },
    /** Forget the last pose, after a walk. */
    stir() { shown = ""; },
  });
}
type Guest = ReturnType<typeof guest>;

/** A way across the floor with round corners. `at` gives where someone is after `far` meters, and which way they go. */
export function route(points: [x: number, z: number][]) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal", 0.5), dots = curve.getSpacedPoints(80), long = curve.getLength();
  return { long, at(far: number): Spot { const t = clamp(far / long) * 80, i = min(79, Math.floor(t)), p = dots[i], q = dots[i + 1], k = t - i, j = min(79, i + 2), o = max(0, i - 2); return { x: mix(p.x, q.x, k), y: 0, z: mix(p.z, q.z, k), a: atan2(dots[j].x - dots[o].x, dots[j].z - dots[o].z) }; } };
}
/** From one way of facing to another, the short way around. */
export const veer = (a: number, b: number, t: number) => a + atan2(sin(b - a), cos(b - a)) * t;
/** Comes in along a route, turns around in front of the seat and sits down. `t` is 0 at the door and 1 in the seat.
    `arms` changes how the arms go on the way. Gives how far they have sat down. */
export function arrive(who: Guest, way: ReturnType<typeof route>, t: number, height = TALL, arms?: (steps: number, much: number) => Pose, stand: Pose = poses.stand, sitting: Pose = sits.lap) {
  const far = clamp(t / 0.78) * way.long, on = way.at(far), round = ease(t, 0.76, 0.88), down = ease(t, 0.84, 1), { x, z, a } = who.at, ahead = 0.3;
  // They stop just in front of the seat and sit back into it.
  place(who, { x: mix(on.x, x, down), y: 0, z: mix(on.z, z, down), a: veer(on.a, a, round) });
  if (t >= 1) return 1;
  const much = min(ease(far, 0, 0.3), 1 - ease(far, way.long - 0.55, way.long)), steps = far / (1.1 * height), walk = walking(steps, much, arms?.(steps, much));
  who.stir();
  who.pose(between(between(stand, walk, max(much, 1 - ease(t, 0.72, 0.8))), { ...seated(sitting), back: [ahead * sin(down * PI) + (sitting.back?.[0] ?? 0)] }, down));
  return down;
}
/** Where to stop in front of a seat before sitting down. */
export const before = ({ x, z, a }: Spot, d = 0.34): [number, number] => [x + sin(a) * d, z + cos(a) * d];

const DOWN = new THREE.Vector3(0, -1, 0);
/** A cane or a crutch in someone's hand. Give it a point on the floor, in their own space, and it reaches there. */
export function pole(who: Mover, hand: "L" | "R", look: THREE.Mesh, long: number) {
  const grip = new THREE.Vector3(), tip = new THREE.Vector3(), other = who.hands[hand === "L" ? "R" : "L"];
  for (const h of [who.hands[hand], other]) h.add(new THREE.Group());
  who.add(look);
  return Object.assign(look, {
    /** `over` from 0 to 1 hands it to the other side. */
    reach(x: number, z: number, over = 0, dx = 0) {
      grip.setFromMatrixPosition(who.hands[hand].matrix); if (over) grip.lerp(tip.setFromMatrixPosition(other.matrix), over);
      grip.x += dx; tip.set(x, 0.012, z).sub(grip);
      look.position.copy(grip); look.quaternion.setFromUnitVectors(DOWN, tip.clone().normalize()); look.scale.set(1, tip.length() / long, 1);
    },
  });
}
/** A long white cane with a dark grip and a red end, 1 long from the hand down. */
export const caneShape = () => press().color(INK).bar([0, 0.09, 0], [0, -0.1, 0], 0.017).color("#ffffff").bar([0, -0.1, 0], [0, -0.78, 0], 0.012).color("#c8372f").bar([0, -0.78, 0], [0, -0.96, 0], 0.012).color("#ffffff").bar([0, -0.96, 0], [0, -1, 0], 0.018).mesh();
/** A forearm crutch, 0.6 from the grip down, with the cuff above. */
export const crutchShape = () => {
  const m = press().color("#23262b").bar([0, 0.02, 0], [0, -0.57, 0], 0.015).bar([0, 0.02, 0], [0, 0.17, -0.035], 0.015).color("#b3332c").bar([0, -0.2, 0], [0, -0.23, 0], 0.018).color("#17191c").bar([0, 0, -0.03], [0, 0, 0.09], 0.016).plate(0.028, 0.04, 0, -0.6, 0, 8);
  range(6).forEach((i) => { const a = i * 0.75 - 2.25 + PI, b = a + 0.75; m.bar([sin(a) * 0.055, 0.18, 0.02 + cos(a) * 0.055], [sin(b) * 0.055, 0.18, 0.02 + cos(b) * 0.055], 0.013); });
  return m.mesh();
};
/** A microphone to put in a hand. An arm hangs down in its own space, so what a fist holds up points down there. */
export const micShape = () => { const mic = press().color("#26282d").plate(0.017, 0.15, 0, -0.03, 0, 10, 1.3).color("#b4b8bc").plate(0.03, 0.055, 0, 0.12, 0, 12, 0.8).mesh(); mic.geometry.rotateX(PI - 0.55); return mic; };

/* ---- On the screen ---- */
/** A person on a video call: a figure pressed flat against each screen, from the chest up. All screens share one
    body. They shine, so whoever is on them needs a wardrobe of their own. */
export function onScreen(who: Mover, places: V3[], scale: number, low = 0.5, bright = 1.2) {
  let mesh!: THREE.Mesh; who.traverse((o) => { if (o instanceof THREE.Mesh) mesh = o; });
  (mesh.material as THREE.MeshLambertMaterial).color.setScalar(bright);
  // Only what the camera of their laptop sees: the body from the chest up, and both arms. Sleeves and skin
  // have places of their own on the sheet.
  const { geometry } = mesh, high = geometry.attributes.position.array, across = geometry.attributes.uv.array, order = geometry.index!.array, kept: number[] = [];
  const seen = (v: number) => { const u = across[v * 2] * ACROSS * CELL; return high[v * 3 + 1] > low || (u > 64 && u < 96) || (u > 104 && u < 112); };
  for (let i = 0; i < order.length; i += 3) if (seen(order[i]) && seen(order[i + 1]) && seen(order[i + 2])) kept.push(order[i], order[i + 1], order[i + 2]);
  geometry.setIndex(kept);
  const all = places.map(([x, y, z]) => { const m = new THREE.Mesh(geometry, mesh.material); m.position.set(x, y - 0.74 * scale, z); m.scale.set(scale, scale, scale * 0.06); m.frustumCulled = false; return m; });
  return group([0, 0, 0], ...all);
}
/** The bar along the bottom of a call, with its buttons. */
export function callBar(c: Pen, x: number, y: number, w: number, h: number, back: string, ink: string) {
  block(c, back, x, y, w, h);
  const s = h * 0.2, my = y + h * 0.4;
  c.lineWidth = s * 0.16; c.strokeStyle = ink;
  [0.06, 0.15, 0.38, 0.47, 0.56, 0.65, 0.74].forEach((t, i) => {
    const mx = x + w * t;
    c.beginPath();
    if (i === 0) { c.roundRect(mx - s * 0.3, my - s, s * 0.6, s * 1.2, s * 0.3); c.moveTo(mx, my + s * 0.5); c.lineTo(mx, my + s); }
    else if (i === 1) { c.roundRect(mx - s, my - s * 0.6, s * 1.3, s * 1.2, s * 0.2); c.moveTo(mx + s * 0.4, my); c.lineTo(mx + s, my - s * 0.5); c.lineTo(mx + s, my + s * 0.5); c.closePath(); }
    else if (i === 2) { c.arc(mx, my - s * 0.4, s * 0.4, 0, 7); c.moveTo(mx + s * 0.8, my + s * 0.8); c.arc(mx, my + s * 0.8, s * 0.8, 0, PI, true); }
    else if (i === 3) c.roundRect(mx - s, my - s * 0.8, s * 2, s * 1.4, s * 0.3);
    else if (i === 4) { c.arc(mx, my, s * 0.9, 0, 7); c.moveTo(mx + s * 0.45, my + s * 0.15); c.arc(mx, my + s * 0.15, s * 0.45, 0, PI); }
    else if (i === 5) { c.roundRect(mx - s, my - s * 0.7, s * 2, s * 1.4, s * 0.2); c.moveTo(mx, my + s * 0.4); c.lineTo(mx, my - s * 0.4); c.lineTo(mx - s * 0.3, my); c.moveTo(mx, my - s * 0.4); c.lineTo(mx + s * 0.3, my); }
    else { c.arc(mx, my, s * 0.9, 0, 7); for (const k of [-0.4, 0, 0.4]) { c.moveTo(mx + k * s, my); c.lineTo(mx + k * s + 0.001, my); } }
    c.stroke();
    block(c, ink, mx - s * 1.1, y + h * 0.76, s * 2.2, h * 0.07, h * 0.03);
  });
  block(c, "#d0342c", x + w * 0.9, my - s * 0.9, s * 3, s * 1.8, s * 0.5);
}
/** A face for a slide, cut from a few plain shapes. */
export function portrait(c: Pen, x: number, y: number, s: number, skin: string, hair: string, top: string, long: boolean, extra?: string, glasses?: boolean) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.roundRect(-0.5, -0.56, 1, 1.12, 0.04); c.clip();
  block(c, "#e3ecef", -0.5, -0.56, 1, 1.12);
  if (long) block(c, hair, -0.31, -0.42, 0.62, 0.86, 0.3);
  block(c, top, -0.42, 0.26, 0.84, 0.5, 0.22); if (extra) area(c, extra, -0.12, 0.26, 0.12, 0.26, 0, 0.52);
  block(c, skin, -0.075, 0.06, 0.15, 0.27, 0.07); block(c, skin, -0.19, -0.32, 0.38, 0.52, 0.19);
  if (hair) { c.fillStyle = hair; c.beginPath(); c.ellipse(0, -0.25, 0.215, 0.16, 0, PI, 0); c.quadraticCurveTo(0.1, -0.27, 0, -0.24); c.quadraticCurveTo(-0.12, -0.27, -0.215, -0.25); c.fill(); }
  c.fillStyle = "#2a1f1a"; for (const k of [-0.075, 0.075]) { c.beginPath(); c.arc(k, -0.07, 0.02, 0, 7); c.fill(); }
  if (glasses) { c.strokeStyle = "#1d1f24"; c.lineWidth = 0.014; for (const k of [-0.075, 0.075]) { c.beginPath(); c.arc(k, -0.07, 0.055, 0, 7); c.stroke(); } }
  c.strokeStyle = "#8a3f35"; c.lineWidth = 0.022; c.beginPath(); c.arc(0, 0.03, 0.07, 0.35, 2.8); c.stroke();
  c.restore();
}
