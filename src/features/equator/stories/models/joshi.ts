import * as THREE from "three";
import { C, STRIDE, armchair, ball, between, box, chair, clamp, cut, dye, each, ease, enter, fuse, glows, group, hoop, many, mix, noise, paint, person, polygon, poses, range, rod, seated, sheet, sitter, solid, turn, walker, walking, size, sign, boxShape, type Look, type Making, type Models, type Mover, type Pose, type V3 } from "./kit";
import { land } from "./land";

const BRICK = "#b5674a", WOOD = "#8a5a34", OAK = "#a8763b", BARK = "#6b4426", TAN = "#dcb27c", LEAF = "#5f8f63", SAGE = "#5c9a94", BLUE = "#2f6186", STEEL = "#9fb2b8", INK = "#1d3a4d", SNOW = "#fffdf6", WALL = "#efe8d8", GLASS = "#cfe6e6", GLOW = "#ffd98a";
/** Hair and three of the woods that people are made of. */
const HAIR = "#2a1a12", AMBER = "#c08a55", UMBER = "#94613a", EBONY = "#6a4227";
/** How tall people are here, and the seats and table tops that suit them. */
const H = 1.65, SEAT = H * 0.27, TOP = H * 0.5;
const v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

/* ---- Shared by these models ---- */
/** A box with sharp edges, the cheapest shape there is. */
const block = (wide: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) => box(wide, h, d, color, [x, y, z], 0);
/** Still pieces in one drawing. */
const set = (...parts: THREE.Object3D[]) => fuse(group([0, 0, 0], ...parts));
/** The same for walls, with one even color. */
const bare = (...parts: THREE.Object3D[]) => fuse(group([0, 0, 0], ...parts), 0);
const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, spin = 0) => { o.position.set(x, y, z); o.rotation.y = spin; return o; };
/** On stage before the rest. */
const first = <T extends THREE.Object3D>(o: T) => { o.userData.first = true; return o; };
/** Up and down again as t goes from 0 to 1. */
const arc = (t: number) => Math.sin(clamp(t) * Math.PI);
/** How much each option is chosen, adding up to one. */
const shares = (n: number, on: (i: number) => number) => { const all = range(n).map(on), sum = all.reduce((a, b) => a + b) || 1; return all.map((k) => k / sum); };
const show = (o: THREE.Object3D, s: number) => { o.visible = s > 0.002; o.scale.setScalar(s); };
/** Turns from one angle to another the short way round. */
const aim = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/* Pictures on paper, floors and screens. */
type Ink = CanvasRenderingContext2D;
const fill = (c: Ink, color: string, x: number, y: number, wide: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, wide, h); };
const line = (c: Ink, color: string, thick: number, ...points: [number, number][]) => { c.strokeStyle = color; c.lineWidth = thick; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const words = (c: Ink, text: string, x: number, y: number, h: number, color: string = C.navy, align: CanvasTextAlign = "left") => { c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.font = `500 ${h}px ClubSans, Arial, sans-serif`; c.fillText(text, x, y); };
/** A drawing with no thickness. `fine` gives a small one more dots. */
function print(wide: number, h: number, draw: (c: Ink) => void, [x, y, z]: V3 = [0, 0, 0], fine = 1) {
  const [, , , , face] = sheet(wide * fine, h * fine, (c) => { c.scale(fine, fine); draw(c); }).material as THREE.Material[];
  const m = solid(new THREE.PlaneGeometry(wide, h, 24).translate(0, h / 2, 0), face, [x, y, z]);
  m.castShadow = false;
  return m;
}
/** Shows the left part of a drawing, as if it were still being written. */
const write = (m: THREE.Mesh, t: number) => m.geometry.setDrawRange(0, Math.round(clamp(t) * 24) * 6);
/** What someone sees from an office window. */
const vista = (wide: number, h: number) => (c: Ink) => {
  fill(c, "#dcedee", 0, 0, wide, h); fill(c, "#eef4ea", 0, h * 0.45, wide, h);
  range(6).forEach((i) => { const tall = h * (0.3 + noise(i, 7) * 0.35), x = i * wide / 5 - 0.1; fill(c, ["#a9c6cc", "#bdd2d2", "#93b4bf"][i % 3], x, h - tall, wide / 5.6, tall); range(8).forEach((k) => fill(c, "#e9f1ec", x + 0.05 + (k % 2) * 0.1, h - tall + 0.08 + Math.floor(k / 2) * 0.13, 0.05, 0.06)); });
  range(9).forEach((i) => { c.fillStyle = i % 2 ? "#7fae84" : "#93bd90"; c.beginPath(); c.arc(i * wide / 8, h + 0.05, h * (0.15 + noise(i, 2) * 0.08), 0, 7); c.fill(); });
};
/** A print that is bright by itself, such as a screen or the sky. */
const bright = (m: THREE.Mesh, color: string) => { (m.material as THREE.MeshLambertMaterial).emissive.set(color); return m; };
/** A drawing that lies down, with its near edge at z. */
const lay = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); m.rotation.x = -Math.PI / 2; return m; };
/** Floorboards with grain, running away from the viewer. */
function planks(c: Ink, x: number, y: number, wide: number, h: number, tones: string[]) {
  c.save(); c.beginPath(); c.rect(x, y, wide, h); c.clip();
  range(Math.ceil(wide / 0.32)).forEach((i) => {
    for (let k = 0, at = y - noise(i, 3) * 1.8; at < y + h; k++) {
      const n = i * 9 + k, long = 1.4 + noise(n, 4), left = x + i * 0.32;
      fill(c, tones[Math.floor(noise(n, 5) * tones.length)], left, at, 0.32, long);
      c.globalAlpha = 0.16;
      range(3).forEach((g) => { const gx = left + 0.06 + g * 0.1; line(c, BARK, 0.008, [gx, at + noise(n, g) * 0.4], [gx + 0.02, at + long * 0.5], [gx - 0.01, at + long - noise(n, g + 5) * 0.4]); });
      c.globalAlpha = 0.45; fill(c, BARK, left, at, 0.32, 0.014); fill(c, BARK, left, at, 0.01, long); c.globalAlpha = 1;
      at += long;
    }
  });
  c.restore();
}
const tiles = (c: Ink, x: number, y: number, wide: number, h: number, s: number, a: string, b: string) => { fill(c, a, x, y, wide, h); range(Math.ceil(wide / s) * Math.ceil(h / s)).forEach((i) => { const n = Math.ceil(wide / s), col = i % n, row = Math.floor(i / n); if ((col + row) % 2) fill(c, b, x + col * s, y + row * s, Math.min(s, wide - col * s), Math.min(s, h - row * s)); }); };
/** A woven rug with a border. */
function rug(c: Ink, x: number, y: number, wide: number, h: number, base: string, edge: string, thread: string) {
  fill(c, edge, x, y, wide, h); fill(c, base, x + 0.12, y + 0.12, wide - 0.24, h - 0.24);
  c.strokeStyle = thread; c.lineWidth = 0.025; c.strokeRect(x + 0.2, y + 0.2, wide - 0.4, h - 0.4);
  c.globalAlpha = 0.35; range(Math.floor((wide - 0.6) / 0.22)).forEach((i) => range(Math.floor((h - 0.6) / 0.22)).forEach((k) => fill(c, thread, x + 0.36 + i * 0.22 + (k % 2) * 0.06, y + 0.38 + k * 0.22, 0.05, 0.05))); c.globalAlpha = 1;
}

/* Furniture. */
/** A pot of long leaves. */
const plant = (x: number, y: number, z: number, h = 1, pot: string = BRICK) => group([x, y, z], size(group([0, 0, 0], rod(0.2, 0.15, 0.34, pot), rod(0.18, 0.18, 0.02, BARK, [0, 0.33, 0]), ...range(9).map((i) => turn(group([0, 0.3, 0], turn(solid(new THREE.SphereGeometry(0.5, 8, 6).scale(0.19, 1, 0.06).translate(0, 0.5, 0), i % 2 ? LEAF : C.pine), 0, 0.25 + (i % 3) * 0.2)), i * 2.4))), h));
const mug = (x: number, y: number, z: number, color: string) => group([x, y, z], rod(0.055, 0.048, 0.13, color, [0, 0, 0], 12), hoop(0.036, 0.011, color, [0.065, 0.065, 0]));
const laptop = (x: number, y: number, z: number, spin = 0, color: string = STEEL) => turn(group([x, y, z], block(0.5, 0.02, 0.34, color), block(0.42, 0.005, 0.14, INK, 0, 0.02, -0.05), turn(block(0.5, 0.34, 0.02, color, 0, 0, 0.17), 0, 0.25)), spin);
/** A table top on two pairs of legs. */
const desk = (wide: number, d: number, color: string, leg: string, h = TOP) => group([0, 0, 0], box(wide, 0.07, d, color, [0, h - 0.07, 0], 0.02), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => block(0.07, h - 0.07, 0.07, leg, x * (wide / 2 - 0.09), 0, z * (d / 2 - 0.09)))));
/** An office chair on wheels. */
const swivel = (color: string) => group([0, 0, 0], ...range(5).map((i) => turn(group([0, 0.05, 0], block(0.05, 0.05, 0.34, C.deep, 0, 0, 0.17), ball(0.04, C.deep, [0, -0.01, 0.33])), i * 1.257)), rod(0.035, 0.035, SEAT - 0.12, STEEL, [0, 0.05, 0]), box(0.66, 0.09, 0.62, color, [0, SEAT - 0.09, 0.02], 0.04), box(0.6, 0.72, 0.09, color, [0, SEAT + 0.14, -0.33], 0.04), block(0.08, 0.3, 0.05, C.deep, 0, SEAT - 0.06, -0.36));
/** Books side by side. */
const books = (n: number, x: number, y: number, z: number, seed = 0) => { let at = x; return range(n).map((i) => { const k = i + seed, wide = 0.05 + noise(k, 2) * 0.05; at += wide; return block(wide - 0.006, 0.24 + noise(k) * 0.12, 0.2, [C.navy, C.teal, BRICK, C.pine, C.sand, BLUE, OAK, SNOW][Math.floor(noise(k, 9) * 8)], at - wide / 2, y, z); }); };
/** Open shelves full of books and things, with their foot at y. */
const shelves = (x: number, y: number, z: number, wide: number, rows: number, wood: string, seed = 0) => group([x, y, z], block(wide, rows * 0.46 + 0.06, 0.04, wood, 0, 0, -0.14), ...[-1, 1].map((k) => block(0.05, rows * 0.46 + 0.06, 0.32, wood, k * (wide / 2 - 0.025))), ...range(rows + 1).map((i) => block(wide - 0.1, 0.05, 0.3, wood, 0, i * 0.46)), ...range(rows).flatMap((i) => [...books(Math.floor((wide - 0.4) / 0.082), 0.08 - wide / 2, i * 0.46 + 0.05, 0, seed + i * 40), i % 2 ? ball(0.1, C.sand, [wide / 2 - 0.2, i * 0.46 + 0.15, 0]) : rod(0.07, 0.09, 0.2, SAGE, [wide / 2 - 0.2, i * 0.46 + 0.05, 0])]));
/** Coats on hooks. */
const coats = (x: number, y: number, z: number, ...colors: string[]) => group([x, y, z], block(colors.length * 0.46 + 0.05, 0.09, 0.05, WOOD), ...colors.flatMap((color, i) => { const at = (i - (colors.length - 1) / 2) * 0.46; return [block(0.03, 0.03, 0.12, C.deep, at, 0.03, 0.06), solid(new THREE.LatheGeometry([[0.2, -1.05], [0.175, -0.6], [0.17, -0.2], [0.12, -0.08], [0.05, -0.03], [0, -0.02]].map(([r, h]) => new THREE.Vector2(r, h)), 12).scale(1, 1, 0.5), color, [at, 0.06, 0.13]), ...[-1, 1].map((k) => turn(rod(0.06, 0.05, 0.68, color, [at + k * 0.2, -0.74, 0.14]), 0, 0, k * 0.1))]; }));
/** A picture in a frame, a clock with its hands. */
const frame = (x: number, y: number, z: number, wide: number, h: number, wood: string, draw: (c: Ink) => void) => group([x, y, z], set(block(wide + 0.1, h + 0.1, 0.05, wood, 0, -0.05)), print(wide, h, draw, [0, 0, 0.03], 1.5));
const clock = (x: number, y: number, z: number) => group([x, y, z], turn(rod(0.24, 0.24, 0.05, C.deep), 0, Math.PI / 2), turn(rod(0.21, 0.21, 0.06, SNOW), 0, Math.PI / 2), block(0.02, 0.15, 0.01, C.deep, 0, 0, 0.065), turn(block(0.02, 0.11, 0.01, C.deep, 0, 0, 0.065), 0, 0, -1.2));
/** A wall that faces the viewer, from its left foot. Holes that touch the ground are doorways. */
const wall = (wide: number, h: number, color: string, ...holes: [x: number, y: number, wide: number, h: number][]) => {
  const doors = holes.filter(([, y]) => !y).flatMap(([x, , k, t]): [number, number][] => [[x, 0], [x, t], [x + k, t], [x + k, 0]]);
  return cut((s) => {
    polygon([[0, 0], ...doors, [wide, 0], [wide, h], [0, h]])(s);
    holes.forEach(([x, y, k, t]) => { if (y) s.holes.push(new THREE.Path([[x, y], [x + k, y], [x + k, y + t], [x, y + t]].map(([a, b]) => new THREE.Vector2(a, b)))); });
  }, 0.16, color, [0, 0, 0], 0);
};
/** A window for a hole of this size, with bars and a sill. */
const sash = (x: number, y: number, z: number, wide: number, h: number, spin = 0) => turn(group([x, y, z], ...[-0.5, 0, 0.5].map((k) => block(0.06, h, 0.1, SNOW, k * (wide - 0.06))), ...[0, 0.62, 1].map((k) => block(wide, 0.06, 0.1, SNOW, 0, k * (h - 0.06))), block(wide + 0.2, 0.06, 0.3, OAK, 0, -0.06, 0.1)), spin);

/* People. */
const someone = (top: string, skin: string, look: Look, h = 1) => walker(top, skin, H * h, look);
/** Lets `hand` find an empty hand, as people only keep count of hands that hold something. */
const track = (who: Mover, ...sides: ("L" | "R")[]) => sides.forEach((side) => who.hands[side].add(new THREE.Group()));
/** Where someone's hand is. */
const hand = (who: Mover, side: "L" | "R", to: THREE.Vector3) => { who.updateMatrix(); return to.setFromMatrixPosition(who.hands[side].matrix).applyMatrix4(who.matrix); };
/** Takes a pose only when `now` has changed since the last one. */
const strike = (who: Mover, now: number, pose: () => Pose) => { if (who.userData.now !== now) who.pose(pose()); who.userData.now = now; };
const trail = (...points: [x: number, z: number][]) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
/** Someone gets up, walks along a trail and settles at its end. Gives back their pose. */
function stroll(who: Mover, way: THREE.CatmullRomCurve3, t: number, from: [spin: number, pose: Pose], to: [spin: number, pose: Pose]): Pose {
  const out = ease(t, 0, 0.14), end = ease(t, 0.86, 1);
  way.getPointAt(clamp(t), v); way.getTangentAt(clamp(t), w);
  who.position.x = v.x; who.position.z = v.z;
  who.rotation.y = aim(aim(from[0], Math.atan2(w.x, w.z), out), to[0], end);
  return between(between(from[1], walking((t * way.getLength()) / (STRIDE * H)), out), to[1], end);
}

/* Joshi turns a big globe in a study, from Mumbai round to Ann Arbor. A thread runs from pin to pin, and at each stop a small building stands on its pin. */
function* route(): Making {
  const R = 2.5, MID = 3.3, F = 0.2, TAG = 0.36, RAD = Math.PI / 180, STONE = "#e3d3a8", RED = "#a9573c";
  const gable = (wide: number, h: number, d: number, color: string, x: number, y: number, z = 0) => cut(polygon([[-wide / 2, 0], [wide / 2, 0], [0, h]]), d, color, [x, y, z], 0);
  const panes = (n: number, rows: number, x: number, y: number, wide: number, z: number, color: string = INK) => range(n * rows).map((i) => block(0.045, 0.075, 0.02, color, x + ((i % n) - (n - 1) / 2) * wide / n, y + Math.floor(i / n) * 0.13, z));
  const shrub = (x: number, z: number, s = 1) => group([x, 0, z], rod(0.014, 0.018, 0.12 * s, BARK), ball(0.085 * s, LEAF, [0, 0.17 * s, 0]), ball(0.06 * s, "#6fa072", [0.03, 0.25 * s, 0.01]));
  const stops: [name: string, lat: number, lon: number, x: number, y: number, build: () => THREE.Object3D[]][] = [
    // The Gateway of India, an arch between two halls with four turrets.
    ["Mumbai", 19, 73, -1.3, -0.5, () => [cut((s) => { polygon([[-0.42, 0], [-0.33, 0], [-0.33, 0.2], [-0.27, 0.27], [-0.21, 0.2], [-0.21, 0], [-0.12, 0], [-0.12, 0.3], [0, 0.43], [0.12, 0.3], [0.12, 0], [0.21, 0], [0.21, 0.2], [0.27, 0.27], [0.33, 0.2], [0.33, 0], [0.42, 0], [0.42, 0.44], [0.2, 0.44], [0.2, 0.58], [-0.2, 0.58], [-0.2, 0.44], [-0.42, 0.44]])(s); }, 0.28, TAN, [0, 0, 0], 0), block(0.88, 0.03, 0.32, STONE, 0, 0.44), block(0.44, 0.03, 0.32, STONE, 0, 0.58), ...[-0.18, 0.18].flatMap((x) => [0.1, -0.1].flatMap((z) => [rod(0.03, 0.035, 0.18, TAN, [x, 0.6, z], 8), ball(0.04, STONE, [x, 0.8, z])]))]],
    // The Qutb Minar, five storeys of red sandstone that narrow to the top.
    ["New Delhi", 29, 77, 1.25, 0.25, () => { let y = 0; return [...[[0.17, 0.145, 0.34], [0.14, 0.122, 0.26], [0.116, 0.1, 0.21], [0.092, 0.08, 0.17], [0.072, 0.056, 0.15]].flatMap(([a, b, h], i) => { const at = y; y += h; return [rod(b, a, h, i === 3 ? "#eadfc8" : RED, [0, at, 0], 14), ...range(10).map((k) => rod(b * 0.16, a * 0.16, h, i > 2 ? STONE : "#c0694a", [Math.sin(k * 0.628) * a * 0.93, at, Math.cos(k * 0.628) * a * 0.93], 5)), rod(b * 1.45, b * 1.1, 0.035, STONE, [0, y - 0.02, 0], 14)]; }), ball(0.05, STONE, [0, y + 0.01, 0]), shrub(-0.3, 0.02, 1.1), shrub(0.32, -0.04, 0.9)]; }],
    // A brown stone hall with a white bell tower on its roof.
    ["New Jersey", 40.5, -74.4, 1.45, -0.98, () => [block(0.86, 0.36, 0.3, "#a77f5e"), ...panes(6, 2, 0, 0.07, 0.82, 0.155, SNOW), gable(0.36, 0.13, 0.34, "#a77f5e", 0, 0.36), block(0.92, 0.04, 0.36, SNOW, 0, 0.36), block(0.7, 0.07, 0.22, INK, 0, 0.4), block(0.17, 0.2, 0.17, SNOW, 0, 0.46), rod(0.06, 0.07, 0.13, SNOW, [0, 0.66, 0], 8), rod(0, 0.08, 0.1, SAGE, [0, 0.79, 0], 8), block(0.1, 0.17, 0.03, INK, 0, 0, 0.155), shrub(-0.52, 0.06), shrub(0.52, 0.06)]],
    // A brick hall with white columns and a copper dome.
    ["Illinois", 40.1, -88.2, -1.5, -0.6, () => [block(0.84, 0.32, 0.3, RED), ...[-0.31, 0.31].flatMap((x) => panes(2, 2, x, 0.06, 0.2, 0.155, SNOW)), block(0.9, 0.04, 0.35, SNOW, 0, 0.32), block(0.36, 0.03, 0.14, SNOW, 0, 0, 0.2), ...range(4).map((i) => rod(0.02, 0.022, 0.27, SNOW, [i * 0.095 - 0.1425, 0.03, 0.23], 8)), gable(0.4, 0.12, 0.14, SNOW, 0, 0.3, 0.2), rod(0.17, 0.17, 0.09, SNOW, [0, 0.36, 0], 16), solid(new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), SAGE, [0, 0.45, 0]), rod(0.012, 0.02, 0.1, SNOW, [0, 0.61, 0], 6), shrub(-0.52, 0.05, 1.2), shrub(0.52, 0.05)]],
    // A long pale hall with a row of columns and a clock tower.
    ["Pennsylvania", 40.8, -77.9, 1.36, 0.6, () => [block(0.96, 0.3, 0.26, STONE), ...[-0.38, 0.38].flatMap((x) => panes(2, 2, x, 0.05, 0.16, 0.135)), block(0.5, 0.04, 0.4, SNOW, 0, 0.28, 0.04), ...range(6).map((i) => rod(0.018, 0.02, 0.28, SNOW, [i * 0.09 - 0.225, 0, 0.21], 8)), block(1, 0.035, 0.3, "#8f7f66", 0, 0.32), block(0.18, 0.36, 0.18, STONE, 0, 0.32), turn(rod(0.055, 0.055, 0.02, SNOW, [0, 0.55, 0.085], 16), 0, Math.PI / 2), rod(0.07, 0.08, 0.12, SNOW, [0, 0.68, 0], 8), rod(0, 0.09, 0.12, SAGE, [0, 0.8, 0], 8), shrub(-0.56, 0.05), shrub(0.56, 0.05, 1.1)]],
    // The bell tower, a brick hall and an elm.
    ["Ann Arbor", 42.3, -83.7, -0.5, 0.92, () => [block(0.27, 0.86, 0.27, STONE), ...range(3).map((i) => block(0.035, 0.6, 0.02, "#a88f5f", i * 0.08 - 0.08, 0.1, 0.135)), turn(rod(0.085, 0.085, 0.02, SNOW, [0, 0.75, 0.125], 20), 0, Math.PI / 2), block(0.22, 0.2, 0.22, STONE, 0, 0.86), ...range(3).map((i) => block(0.03, 0.14, 0.02, INK, i * 0.06 - 0.06, 0.89, 0.105)), rod(0, 0.17, 0.2, SAGE, [0, 1.06, 0], 4).rotateY(Math.PI / 4), block(0.52, 0.3, 0.26, RED, 0.42, 0, 0), ...panes(4, 2, 0.43, 0.05, 0.46, 0.135, SNOW), block(0.56, 0.035, 0.3, SNOW, 0.42, 0.3), block(0.44, 0.08, 0.2, INK, 0.42, 0.33), shrub(-0.42, 0.02, 2.1), shrub(-0.24, 0.1, 0.9)]],
  ];
  yield;
  const cards = yield* each(stops, ([name, , , , , build], i) => {
    const back = i > 4 ? C.honey : SNOW, { geometry, material } = sign(name, TAG, C.navy, back), { width } = geometry.parameters, face = solid(new THREE.PlaneGeometry(width, TAG), (material as THREE.Material[])[4], [0, TAG / 2, 0.262]);
    face.castShadow = false;
    return group([0, 0, 0], set(block(width + 0.05, TAG + 0.04, 0.5, back, 0, -0.02), block(Math.max(width + 0.12, 1.16), 0.05, 0.56, LEAF, 0, TAG + 0.02), group([0, TAG + 0.07, 0], ...build())), face);
  });
  yield;
  const onGlobe = (lat: number, lon: number, r: number, to = new THREE.Vector3()) => to.setFromSphericalCoords(r, (90 - lat) * RAD, lon * RAD);
  const spots = land().filter(([lat, lon]) => { const k = Math.cos(lat * RAD), n = lon / 2.5 + 72; return Math.floor((n + 1) * k) > Math.floor(n * k); });
  const dots = many(new THREE.CylinderGeometry(0.043, 0.05, 0.1, 7), spots.length, (i) => { const a = Math.abs(spots[i][0]); return a > 64 ? SNOW : a > 45 || a < 12 ? "#84b596" : C.sand; });
  yield; dots.place((o, i) => o.quaternion.setFromUnitVectors(up, v.copy(onGlobe(...spots[i], R, o.position)).normalize()));
  yield;
  const sea = solid(new THREE.SphereGeometry(R, 56, 36), "#4f9fa3");
  yield;
  // The thread goes to New Delhi, back to Mumbai for another degree and on to America. It lies close to the globe.
  const ROUTE = [0, 1, 0, 2, 3, 4, 5], REACHED = [0.11, 0.17, 0.53, 0.61, 0.69, 0.77];
  const thread = Object.assign(new THREE.CatmullRomCurve3(), { getUtoTmapping: (t: number) => t, getPoint: (t: number) => { const leg = Math.min(5, Math.floor(t * 6)), k = t * 6 - leg, [, a, b] = stops[ROUTE[leg]], [, c, d] = stops[ROUTE[leg + 1]], far = leg === 2 ? arc(k) : 0; return onGlobe(mix(a, c, k) + far * 24, mix(b, d, k), R + 0.085); } });
  const wire = solid(new THREE.TubeGeometry(thread, 192, 0.024, 6), "#c44f36"), globe = group([0, 0, 0], sea, dots, wire);
  yield;
  const ring = set(cut((s) => { s.absarc(0, 0, R + 0.42, 0, Math.PI * 2); s.holes.push(new THREE.Path().absarc(0, 0, R + 0.24, 0, Math.PI * 2, true)); }, 0.12, "#b98a3c"), rod(0.05, 0.05, 0.42, "#8a6529", [0, R + 0.02, 0]), ball(0.09, "#8a6529", [0, R + 0.48, 0]));
  yield;
  const ticks = many(boxShape(0.014, 0.06, 0.01), 72, C.deep); ticks.place((o, i) => { const a = i * 5 * RAD; o.position.set(Math.sin(a) * (R + 0.29), Math.cos(a) * (R + 0.29), 0.082); o.rotation.z = -a; o.scale.y = i % 6 ? 1 : 1.7; });
  // The flight from Mumbai to New Jersey. Its nose points along z.
  const wing = (tip: number, deep: number, sweep: number) => polygon([[0, deep], [tip, -sweep], [tip, -sweep - deep * 0.5], [0, -deep * 0.55], [-tip, -sweep - deep * 0.5], [-tip, -sweep]]);
  const plane = set(turn(rod(0.052, 0.052, 0.4, SNOW, [0, 0, 0], 12), 0, Math.PI / 2), ball(0.052, SNOW, [0, 0, 0.4]), turn(rod(0.052, 0.018, 0.17, SNOW, [0, 0, 0], 12), 0, Math.PI / 2).translateY(-0.17),
    turn(cut(wing(0.4, 0.13, 0.12), 0.018, SNOW, [0, -0.02, 0.17], 0), 0, Math.PI / 2), turn(cut(wing(0.16, 0.05, 0.04), 0.014, SNOW, [0, 0.015, -0.13], 0), 0, Math.PI / 2), turn(cut(polygon([[0.17, 0], [0.12, 0.17], [0.05, 0.17], [0.02, 0]]), 0.018, C.gold, [0, 0.03, 0], 0), Math.PI / 2),
    ...[-0.15, 0.15].map((x) => turn(rod(0.024, 0.024, 0.09, C.navy, [x, -0.05, 0.12], 8), 0, Math.PI / 2)));
  const ahead = new THREE.Vector3(), away = new THREE.Vector3(), side = new THREE.Vector3(), frame = new THREE.Matrix4();
  const tilt = group([0, MID, 0], globe, ring, ticks), pins = many(rod(0.013, 0.013, 1, C.navy).geometry, 6, C.navy), heads = many(new THREE.SphereGeometry(0.055, 12, 8), 6, "#c44f36");
  yield;
  // The study: a rug, a low bookcase, a suitcase and boxes still to unpack.
  const ground = lay(print(7.6, 5, (c) => {
    planks(c, 0, 0, 7.6, 5, ["#c4935c", "#bb8952", "#cd9f69"]);
    [[2.05, "#2f6370"], [1.92, "#e6d6b0"], [1.86, "#34717c"], [1.4, "#e6d6b0"], [1.36, "#2f6370"]].forEach(([r, color]) => { c.fillStyle = color as string; c.beginPath(); c.ellipse(3.8, 2.6, (r as number) * 1.25, r as number, 0, 0, 7); c.fill(); });
    range(36).forEach((i) => { const a = i * 10 * RAD; c.fillStyle = i % 2 ? "#d98f78" : "#e8c57e"; c.beginPath(); c.arc(3.8 + Math.cos(a) * 1.63 * 1.25, 2.6 + Math.sin(a) * 1.63, 0.06, 0, 7); c.fill(); });
  }), 0, F, 2.5);
  yield;
  const cases = [-2.6, 0, 2.6].map((x, i) => shelves(x, F, -2.25, 2.3, 2, OAK, i * 90 + 3));
  yield;
  const study = set(...cases, block(7.76, 0.19, 5.16, WOOD), rod(0.95, 1.1, 0.12, WOOD, [0, F, 0], 40), rod(0.72, 0.9, 0.12, BARK, [0, F + 0.12, 0], 40), rod(0.14, 0.42, 0.26, WOOD, [0, F + 0.24, 0]),
    plant(-3.1, F + 0.98, -2.25, 0.75, SNOW), ...books(7, 2.2, F + 0.98, -2.25, 60), mug(3.3, F + 0.98, -2.2, BRICK),
    // The suitcase.
    box(0.78, 0.92, 0.32, BRICK, [-3.2, F + 0.06, 1.75], 0.06), ...[-0.24, 0.24].map((x) => block(0.07, 0.93, 0.335, BARK, x - 3.2, F + 0.06, 1.75)), hoop(0.11, 0.022, BARK, [-3.2, F + 0.98, 1.75], Math.PI), ...[-0.3, 0.3].map((x) => ball(0.045, INK, [x - 3.2, F + 0.045, 1.75])),
    turn(group([2.95, F, 1.35], box(1.05, 0.68, 0.78, "#c59a66", [0, 0, 0], 0.02), block(0.16, 0.69, 0.79, "#b0834f", 0, 0), turn(box(0.8, 0.5, 0.62, "#cfa671", [-0.05, 0.68, 0], 0.02), 0.25), turn(block(0.14, 0.51, 0.63, "#b0834f", -0.05, 0.68), 0.25)), -0.35), turn(group([2.2, F, 2.05], ...[C.navy, SNOW, C.pine].map((color, i) => turn(block(0.6 - i * 0.05, 0.09, 0.42, color, 0, i * 0.09), Math.sin(i * 2 + 1) * 0.3))), 0.3));
  yield;
  const joshi = someone(C.gold, AMBER, { hair: "long", tint: "#1c1310", legs: C.navy });
  [dots, ticks, wire, pins, heads].forEach((o) => { o.castShadow = false; });
  const root = group([0, 0, 0], first(study), first(ground), first(tilt), pins, heads, plane, ...cards, joshi);
  yield;
  return {
    root,
    views: [{ eye: [-2.4, 6.5, 17], at: [0, 3, 0] }, { eye: [1.7, 6.7, 16.8], at: [0, 3.2, 0] }],
    alive: true,
    update({ p, time, light }) {
      const go = ease(p, 0.2, 0.55), spin = globe.matrixWorld, done = ease(p, 0.76, 0.88);
      light.from = [-10, 15, 13];
      globe.rotation.y = mix(-74, 82, go) * RAD; tilt.rotation.x = mix(0.2, 0.42, go); tilt.updateMatrixWorld();
      // Legs of the thread, one after another. The way back to Mumbai lies on top of the way there.
      const u = REACHED.reduce((n, end, i) => n + ease(p, i ? REACHED[i - 1] : 0.03, end), 0);
      wire.geometry.setDrawRange(0, Math.floor(u * 32) * 36);
      const out = stops.map((_, i) => { const from = i ? [0, 0.06, 0.51, 0.59, 0.67, 0.75][i] : -1; return ease(p, from, from + 0.07) * (i < 2 ? 1 - ease(p, 0.24, 0.33) : 1); });
      // The plane takes off in Mumbai, flies at the front of the thread and lands in New Jersey.
      const k = clamp(u - 2), high = Math.min(1, arc(k) * 2.4);
      show(plane, high);
      if (k > 0 && k < 1) {
        plane.position.copy(thread.getPoint((2 + k) / 6)); away.copy(plane.position).normalize();
        ahead.copy(thread.getPoint((2 + Math.min(k + 0.01, 1)) / 6)).sub(plane.position); if (k > 0.99) ahead.negate();
        side.crossVectors(away, ahead).normalize(); ahead.crossVectors(side, away);
        plane.position.addScaledVector(away, high * 0.22).applyMatrix4(spin);
        plane.quaternion.setFromRotationMatrix(frame.makeBasis(side, away, ahead).premultiply(spin));
      }
      const place = (i: number, to: THREE.Vector3) => onGlobe(stops[i][1], stops[i][2], R + 0.1, to).applyMatrix4(spin);
      heads.place((o, i) => { place(i, o.position); o.scale.setScalar(out[i]); });
      pins.place((o, i) => {
        const [, , , x, y] = stops[i], card = cards[i];
        place(i, o.position); v.set(x, y, 0.62).multiplyScalar(out[i]);
        card.position.copy(o.position).add(v); card.rotation.y = -x * 0.1; show(card, out[i] * (i > 4 ? 1.08 : 1));
        o.scale.set(out[i], v.length(), out[i]); o.quaternion.setFromUnitVectors(up, v.normalize());
      });
      // One hand turns the globe with a few pushes, then Joshi steps back to look.
      const push = go > 0 && go < 1 ? Math.sin(go * Math.PI * 5) * 0.16 : 0;
      joshi.position.set(mix(-1.86, -2.45, done), F, mix(1.32, 1.6, done)); joshi.rotation.y = mix(1.5, 0.75, done);
      strike(joshi, p + time, () => between({ armL: [0.06, 0.13, 0.25], armR: [1.42, -0.05 - push, 0.12, 0], back: [0.05, 0, push * 0.5], head: [-0.16, 0, 0.12], legL: [0.12, 0.03, 0.08], legR: [-0.1, 0.03, 0.06] }, { ...poses.relaxed, head: [-0.26 + Math.sin(time * 0.7) * 0.02, 0, 0.35] }, done));
    },
  };
}

/* A scientist at work and five colleagues who saw the same thing. One after another they turn their cards round, and the scores differ. */
function* raters(): Making {
  const F = 0.2, BACK = -2.6, SIDE = 4, TALL = 3.2, T = F + 1.06;
  const ground = lay(print(8, 5.2, (c) => {
    tiles(c, 0, 0, 8, 5.2, 0.8, "#d3dcd6", "#c3cfca"); c.globalAlpha = 0.5; range(11).forEach((i) => fill(c, "#aebdb8", i * 0.8 - 0.006, 0, 0.012, 5.2)); range(7).forEach((i) => fill(c, "#aebdb8", 0, i * 0.8 - 0.006, 8, 0.012)); c.globalAlpha = 1;
    c.fillStyle = SAGE; c.beginPath(); c.roundRect(1.75, 1.2, 4.5, 2.8, 0.3); c.fill(); c.strokeStyle = "#8fc4ba"; c.lineWidth = 0.05; c.beginPath(); c.roundRect(1.9, 1.35, 4.2, 2.5, 0.22); c.stroke();
  }), 0, F, 2.6);
  yield;
  const shell = bare(block(8.16, 0.19, 5.36, "#8f9d97"), put(wall(8, TALL, "#e6ebe3", [4.75, 1.15, 2.2, 1.6]), -4, F, BACK - 0.08), turn(group([SIDE + 0.08, F, BACK], wall(5.2, TALL, "#e6ebe3", [3.3, 0, 1.05, 2.4])), -Math.PI / 2), sash(1.85, F + 1.15, BACK - 0.08, 2.2, 1.6),
    block(8, 0.14, 0.04, SAGE, 0, F, BACK + 0.02), block(0.04, 0.14, 3.3, SAGE, SIDE - 0.02, F, BACK + 1.65),
    // The door in the side wall, with a small window.
    ...[3.3, 4.35].map((z) => block(0.22, 2.45, 0.08, C.pine, SIDE + 0.06, F, BACK + z)), block(0.22, 0.08, 1.13, C.pine, SIDE + 0.06, F + 2.4, BACK + 3.825), block(0.08, 2.4, 1, C.teal, SIDE + 0.08, F, BACK + 3.825), block(0.1, 0.7, 0.42, INK, SIDE + 0.08, F + 1.4, BACK + 3.825), ball(0.045, SNOW, [SIDE, F + 1.05, BACK + 3.45]));
  yield;
  const bottle = (x: number, y: number, z: number, i: number) => { const color = ["#7fb7b2", BRICK, "#d9b45f", BLUE, SNOW, "#8fae5f"][i % 6], h = 0.16 + noise(i) * 0.12; return group([x, y, z], rod(0.055, 0.055, h, color, [0, 0, 0], 10), rod(0.025, 0.045, 0.05, color, [0, h, 0], 10), rod(0.03, 0.03, 0.04, INK, [0, h + 0.05, 0], 8)); };
  const rows = [1.75, 2.35].flatMap((y, k) => [block(2.2, 0.05, 0.3, OAK, -2.6, F + y, BACK + 0.16), ...range(15).map((i) => bottle(-3.55 + i * 0.135, F + y + 0.05, BACK + 0.15, i * 5 + k))]);
  yield;
  const shelf = set(...rows, ...[-3.5, -1.7].map((x) => block(0.04, 0.72, 0.24, OAK, x, F + 1.7, BACK + 0.13)),
    turn(coats(SIDE - 0.05, F + 2.1, BACK + 1.7, SNOW, SNOW, C.sand), -Math.PI / 2), put(plant(0, 0, 0, 1.05, C.navy), 3.6, F, BACK + 0.45), clock(-0.05, F + 2.7, BACK + 0.03));
  yield;
  const flask = (x: number, y: number, z: number, color: string, s = 1) => group([x, y, z], size(group([0, 0, 0], rod(0.075, 0.13, 0.13, color, [0, 0, 0], 16), rod(0.032, 0.075, 0.1, GLASS, [0, 0.13, 0], 16), rod(0.03, 0.03, 0.09, GLASS, [0, 0.23, 0], 12), rod(0.04, 0.04, 0.015, GLASS, [0, 0.32, 0], 12)), s));
  const tubes = range(6).flatMap((i) => [rod(0.026, 0.026, 0.16, ["#d2694f", "#e0b04a", "#5fa8a0"][i % 3], [i * 0.09 - 1.275, T + 0.06, 0.16], 8), rod(0.027, 0.027, 0.1, GLASS, [i * 0.09 - 1.275, T + 0.22, 0.16], 8)]);
  yield;
  // A bench with drawers, a microscope, a rack of tubes and glassware.
  const lab = set(block(3.1, 0.92, 0.8, SAGE, 0, F + 0.06, 0.1), block(2.9, 0.06, 0.7, INK, 0, F, 0.1), box(3.3, 0.08, 0.96, SNOW, [0, T - 0.08, 0.1], 0.02), ...range(4).flatMap((i) => [block(0.68, 0.22, 0.02, "#6faaa3", i * 0.75 - 1.125, F + 0.7, 0.51), block(0.68, 0.5, 0.02, "#6faaa3", i * 0.75 - 1.125, F + 0.14, 0.51), ...[0.8, 0.55].map((y) => block(0.2, 0.025, 0.03, SNOW, i * 0.75 - 1.125, F + y, 0.53))]),
    put(group([0, 0, 0], box(0.34, 0.06, 0.4, INK), block(0.07, 0.5, 0.09, INK, 0, 0.06, -0.14), block(0.26, 0.03, 0.24, STEEL, 0, 0.2, 0.03), turn(rod(0.055, 0.055, 0.3, SNOW, [0, 0.36, 0.06]), 0, -0.3), turn(rod(0.035, 0.03, 0.1, INK, [0, 0.27, 0.05]), 0, -0.3), turn(rod(0.045, 0.045, 0.06, INK, [0, 0.64, -0.03]), 0, -0.3)), 1.15, T, 0.12, 2.6),
    block(0.62, 0.04, 0.16, OAK, -1.05, T + 0.05, 0.16), block(0.62, 0.03, 0.16, OAK, -1.05, T + 0.17, 0.16), ...[-0.29, 0.29].map((x) => block(0.03, 0.22, 0.16, OAK, x - 1.05, T, 0.16)), ...tubes,
    flask(0.62, T, -0.02, "#d2694f", 1.15), flask(0.42, T, 0.3, "#e0b04a", 0.85), flask(-0.55, T, 0.32, "#8fae5f", 0.8), turn(block(0.36, 0.03, 0.26, C.navy, 0.05, T, 0.36), 0.1),
    ...[[-0.75, 1], [0.55, 1.12]].map(([x, z]) => group([x, F, z], ...range(3).map((i) => turn(rod(0.022, 0.022, 0.72, STEEL, [Math.sin(i * 2.1) * 0.12, 0, Math.cos(i * 2.1) * 0.12], 8), 0)), hoop(0.13, 0.014, STEEL, [0, 0.25, 0]).rotateX(Math.PI / 2), rod(0.21, 0.2, 0.07, BRICK, [0, 0.7, 0]))));
  yield;
  const scene = bright(print(2.2, 1.6, vista(2.2, 1.6), [1.85, F + 1.15, BACK - 0.12]), "#4f6468");
  const chart = frame(0.02 - 0.55, F + 1.35, BACK + 0.03, 1.15, 0.86, OAK, (c) => { fill(c, SNOW, 0, 0, 1.15, 0.86); range(72).forEach((i) => { const col = i % 12, row = Math.floor(i / 12); if ((row < 2 && col > 1 && col < 8) || (!row && col === 1)) return; fill(c, ["#d98f78", "#e4c37a", "#8fc4bc", "#8fb0c9", "#b5cf9a"][Math.floor(col / 2.5)], 0.08 + col * 0.084, 0.1 + row * 0.112, 0.072, 0.098); }); });
  yield;
  /* Everyone's card has the same form and another number of stars. */
  const star = (c: Ink, x: number, y: number, r: number, full: boolean) => { c.beginPath(); range(10).forEach((i) => { const a = i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k); }); c.closePath(); c.fillStyle = full ? "#e0a02c" : "#e9e6da"; c.fill(); c.strokeStyle = full ? "#a87314" : "#b9b7ab"; c.lineWidth = 0.012; c.stroke(); };
  const crew = yield* each<[x: number, z: number, spin: number, stars: number, top: string, skin: string, h: number, look: Look], { x: number; z: number; spin: number; who: Mover; card: THREE.Group }>([
    [-2.95, 1.05, 0.72, 5, BLUE, C.sand, 1.04, { hair: "short", tint: "#7a5230", glasses: true, legs: "#6e6a5c" }], [-2.3, -1, 0.55, 2, BRICK, EBONY, 0.98, { hair: "bun", tint: HAIR, legs: C.deep }], [0.95, -1.55, -0.3, 4, C.teal, AMBER, 0.97, { hair: "wrap", tint: "#d9c9a3", legs: C.navy, cut: "coat" }], [2.35, -0.75, -0.6, 1, "#7c5a78", TAN, 1.05, { hair: "short", tint: HAIR, legs: "#8a7a5c" }], [2.95, 1.15, -0.75, 3, C.pine, UMBER, 1, { hair: "curls", tint: HAIR, legs: "#7b8f86" }],
  ], ([x, z, spin, stars, top, skin, h, look]) => {
    const who = put(someone(top, skin, look, h), x, F, z, spin);
    return { x, z, spin, who, card: group([0, 0, 0], set(block(0.96, 0.54, 0.03, C.navy, 0, -0.27)), print(0.9, 0.48, (c) => { fill(c, SNOW, 0, 0, 0.9, 0.48); words(c, "Expertise", 0.45, 0.12, 0.12, C.navy, "center"); range(5).forEach((i) => star(c, 0.13 + i * 0.16, 0.32, 0.078, i < stars)); }, [0, -0.24, 0.018], 2)) };
  });
  yield;
  const chemist = someone(SNOW, UMBER, { hair: "bun", tint: HAIR, legs: C.navy, cut: "coat" }, 1), full = set(flask(0, 0, 0, "#5fa8a0")), tube = set(rod(0.03, 0.03, 0.2, "#d2694f", [0, -0.08, 0], 10), rod(0.032, 0.032, 0.09, GLASS, [0, 0.12, 0], 10));
  put(chemist, -0.3, F, -0.68); track(chemist, "L", "R");
  const root = group([0, 0, 0], first(shell), first(ground), first(scene), shelf, chart, lab, chemist, full, tube, ...crew.map(({ x, who, card }) => enter(group([0, 0, 0], who, card), "stands", 0.35 + x * 0.05)));
  yield;
  const NOTE: Pose = { armL: [0.75, 0.05, 1.15, 0.45] }, HOLD: Pose = { armL: [0.78, 0.18, 0.86, 0.1], armR: [0.78, 0.18, 0.86, 0.1] };
  return {
    root,
    views: [{ eye: [2.2, 7.6, 16], at: [0, 1.4, 0] }, { eye: [-2.9, 7.4, 16], at: [0, 1.4, 0] }],
    alive: true,
    update({ p, time, light }) {
      light.sun = 0.62; light.sky = 0.78; light.from = [-9, 14, 12];
      let lit = 0; v.set(0, 0, 0);
      crew.forEach(({ x, z, spin, who, card }, i) => {
        // From left to right, each looks up from their notes and turns the card to the reader.
        const from = 0.08 + i * 0.13, t = ease(p, from, from + 0.12), near = 0.12 + ease(p, from - 0.03, from + 0.06) * (i < 4 ? 1 - ease(p, from + 0.13, from + 0.2) * 0.88 : 1);
        lit += near; v.x += x * near; v.z += z * near;
        const look = Math.atan2(-0.3 - x, -0.6 - z) - spin, glance = 0.5 + 0.5 * Math.sin(time * 0.5 + i * 2);
        strike(who, t < 1 ? p + time : time, () => ({ ...between({ ...NOTE, armR: [0.7 + Math.sin(time * 6 + i) * 0.04, 0.05, 1.3, 0.55] }, HOLD, t), head: [mix(0.32 * (1 - glance), 0.02, t), 0, clamp(aim(0, look, 1), -0.95, 0.95) * mix(glance, 0.35, t)] }));
        const face = aim(spin + Math.PI, spin * 0.7, t), out = mix(0.56, 0.77, t) + arc(t) * 0.16;
        card.position.set(x + Math.sin(spin) * out, F + mix(1.18, 1.33, t), z + Math.cos(spin) * out); card.rotation.set(mix(0.75, -0.12, t), face, 0, "YXZ");
      });
      strike(chemist, p + time, () => ({ armL: [0.8, 0.1, 0.95, 0.3], armR: [1.12, 0.12, 0.95, 0.5], head: [0.28 - ease(p, 0.72, 0.85) * 0.26, 0, ease(p, 0.72, 0.85) * Math.sin(time * 0.6) * 0.5], legL: [0, 0.05], legR: [0, 0.05] }));
      // A few drops from the tube into the flask, and again.
      hand(chemist, "L", full.position); full.position.x -= 0.09; full.position.y -= 0.24; full.position.z += 0.05; hand(chemist, "R", tube.position); tube.position.x += 0.06; tube.position.z += 0.05; tube.rotation.set(0.2, 0, -1.25 - Math.sin(time * 0.9) * 0.22);
      light.lamp = { at: [v.x / lit, F + 3, v.z / lit + 1.7], power: 15, color: "#ffe2ae" };
    },
  };
}

/** Gives a room its own paint, so that it can go dark while the one next door is lit. */
function dimmer(...parts: THREE.Object3D[]) {
  const coat = paint("#ffffff", { vertexColors: true }), all = [coat], dark = new THREE.Color("#838d99"), light = new THREE.Color("#ffffff");
  parts.forEach((part) => part.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; if (o.material === dye) o.material = coat; else if (o.material.map) all.push(o.material); }));
  return (t: number) => all.forEach((m) => { m.color.copy(dark).lerp(light, t); m.emissiveIntensity = 0.15 + t * 0.85; });
}
const floorLamp = (x: number, y: number, z: number, h: number, color: string) => group([x, y, z], rod(0.16, 0.2, 0.05, INK), rod(0.018, 0.018, h, INK), rod(0.14, 0.24, 0.3, color, [0, h - 0.05, 0]));

/* Two rooms side by side: a child and a parent see a doctor, and an adult talks with a manager. The one that is chosen has its lights on. */
function* disclose(): Making {
  const F = 0.2, BACK = -2.4, EDGE = 4.2, TALL = 3.1, MINT = "#dfeadd", CREAM = WALL;
  const clinicFloor = lay(print(4.16, 4.8, (c) => {
    fill(c, "#cfdcd4", 0, 0, 4.16, 4.8); range(9).forEach((i) => range(10).forEach((k) => { if (noise(i, k) > 0.5) fill(c, "#c4d3ca", i * 0.5, k * 0.5, 0.49, 0.49); }));
    [[C.honey, 1.25], ["#e58f70", 1.05], [SNOW, 0.98], ["#6fb0ab", 0.72], [C.honey, 0.36]].forEach(([color, r]) => { c.fillStyle = color as string; c.beginPath(); c.arc(2.2, 3.2, r as number, 0, 7); c.fill(); });
  }), -2.1, F, 2.4), officeFloor = lay(print(4.16, 4.8, (c) => { planks(c, 0, 0, 4.16, 4.8, ["#c08d57", "#b9854f", "#c99862"]); rug(c, 0.65, 1.95, 2.9, 2.3, "#4b6f8c", "#e3d3ae", "#a8c3d0"); }), 2.1, F, 2.4);
  yield;
  // Each room has a back wall, an outer wall and half of the wall between them.
  const clinic = bare(block(4.24, 0.19, 4.96, SAGE, -2.12), put(wall(EDGE, TALL, MINT, [1.35, 1.2, 1.7, 1.4]), -EDGE, F, BACK - 0.08), block(0.12, TALL, 4.8, MINT, -EDGE - 0.02, F, 0), block(0.06, TALL, 3.5, MINT, -0.03, F, BACK + 1.75), block(4.1, 0.14, 0.04, C.teal, -2.1, F, BACK + 0.02), sash(-2, F + 1.2, BACK - 0.08, 1.7, 1.4)),
    office = bare(block(4.24, 0.19, 4.96, WOOD, 2.12), put(wall(EDGE, TALL, CREAM, [1.05, 1, 2, 1.7]), 0, F, BACK - 0.08), block(0.12, TALL, 4.8, CREAM, EDGE + 0.02, F, 0), block(0.06, TALL, 3.5, CREAM, 0.03, F, BACK + 1.75), block(4.1, 0.14, 0.04, OAK, 2.1, F, BACK + 0.02), sash(2.05, F + 1, BACK - 0.08, 2, 1.7));
  yield;
  const TABLE: V3 = [-1.95, F, 1.05], things = [...range(6).map((i) => block(0.12, 0.12, 0.12, [BRICK, C.honey, C.teal, BLUE][i % 4], -2.95 + (i % 3) * 0.13 + (i > 2 ? 0.07 : 0), F + 0.6 + (i > 2 ? 0.12 : 0), BACK + 0.2)), ball(0.12, "#b98a5c", [-1.95, F + 0.7, BACK + 0.2]), ball(0.09, "#b98a5c", [-1.95, F + 0.88, BACK + 0.2]), ...[-1, 1].map((k) => ball(0.035, "#b98a5c", [-1.95 + k * 0.07, F + 0.95, BACK + 0.2])), put(chair(C.teal, 1.05), TABLE[0], F, 0.3), put(chair(OAK, H), -1, F, 0.2, -0.5)];
  yield;
  const care = set(
    // A couch to lie on, a sink, toys on a low shelf and a table to draw at.
    box(0.85, 0.5, 1.9, C.teal, [-3.6, F, -1.3], 0.03), box(0.88, 0.14, 1.94, "#3f7d84", [-3.6, F + 0.5, -1.3], 0.05), block(0.6, 0.012, 1.7, SNOW, -3.6, F + 0.64, -1.24), box(0.62, 0.12, 0.36, SNOW, [-3.6, F + 0.65, -1.95], 0.05),
    block(0.95, 0.95, 0.5, SNOW, -0.62, F, BACK + 0.27), block(1, 0.05, 0.54, OAK, -0.62, F + 0.95, BACK + 0.28), ...[-0.85, -0.39].map((x) => block(0.42, 0.74, 0.02, "#d5e4dc", x, F + 0.12, BACK + 0.53)), rod(0.16, 0.12, 0.07, "#e6efec", [-0.75, F + 1, BACK + 0.28]), rod(0.015, 0.015, 0.26, STEEL, [-0.75, F + 1, BACK + 0.12]), rod(0.05, 0.05, 0.16, "#6fb0ab", [-0.36, F + 1, BACK + 0.25]),
    block(1.35, 0.05, 0.32, OAK, -2.35, F + 0.55, BACK + 0.2), block(1.35, 0.05, 0.32, OAK, -2.35, F + 0.03, BACK + 0.2), ...[-3, -2.35, -1.7].map((x) => block(0.05, 0.57, 0.32, OAK, x, F, BACK + 0.2)), ...things, ...books(12, -2.95, F + 0.08, BACK + 0.2, 5), ...books(6, -2.3, F + 0.08, BACK + 0.2, 31),
    rod(0.52, 0.52, 0.05, C.honey, [TABLE[0], F + 0.47, TABLE[2]], 40), ...range(3).map((i) => rod(0.03, 0.03, 0.47, SNOW, [TABLE[0] + Math.sin(i * 2.1) * 0.36, F, TABLE[2] + Math.cos(i * 2.1) * 0.36])), ...range(5).map((i) => turn(block(0.02, 0.02, 0.12, [BRICK, BLUE, C.honey, LEAF, "#7c5a78"][i], TABLE[0] + 0.28, F + 0.52, TABLE[2] - 0.12 + i * 0.05), 0.4 + i * 0.3)),
    floorLamp(-0.4, F, -1.3, 1.75, "#ffe9b8"), rod(0.26, 0.24, 0.08, INK, [-3.15, F + SEAT - 0.08, 0.75]), rod(0.03, 0.03, SEAT - 0.08, STEEL, [-3.15, F, 0.75]), ...range(5).map((i) => turn(group([-3.15, F + 0.03, 0.75], block(0.05, 0.04, 0.26, INK, 0, 0, 0.13)), i * 1.257)));
  yield;
  const [mx, , mz]: V3 = [2.05, F, 0.6], archive = shelves(0.55, F, BACK + 0.2, 0.86, 4, WOOD, 7);
  yield;
  const work = set(
    // A desk, shelves, coats and two easy chairs at a small table.
    put(desk(1.7, 0.75, OAK, INK), 2.9, F, -1.55), put(group([0, 0, 0], block(0.3, 0.02, 0.2, INK), block(0.05, 0.18, 0.04, INK), box(0.8, 0.5, 0.045, INK, [0, 0.12, 0.02], 0.02)), 3.05, F + TOP, -1.7), block(0.46, 0.02, 0.16, STEEL, 3, F + TOP, -1.35), mug(2.35, F + TOP, -1.5, C.teal), ...books(4, 2.12, F + TOP, -1.75, 12),
    archive, coats(0, 0, 0, C.navy, BRICK).translateX(EDGE - 0.08).translateY(F + 2.1).translateZ(0.2).rotateY(-Math.PI / 2), plant(3.8, F, 1.75, 1.2, C.navy), rod(0.45, 0.45, 0.05, OAK, [mx, F + 0.62, mz + 0.1], 40), rod(0.04, 0.04, 0.62, INK, [mx, F, mz + 0.1]), rod(0.24, 0.27, 0.04, INK, [mx, F, mz + 0.1]), mug(mx - 0.16, F + 0.67, mz + 0.2, SNOW), mug(mx + 0.2, F + 0.67, mz + 0.05, C.teal),
    ...[[-1, 0.95], [1, -0.95]].map(([k, spin]) => put(chair(k < 0 ? C.honey : BLUE, H), mx + k * 0.92, F, mz - 0.12, spin)), floorLamp(3.75, F, -0.55, 1.85, "#ffe9b8"));
  yield;
  const views = [bright(print(1.7, 1.4, (c) => { fill(c, "#dcedee", 0, 0, 1.7, 1.4); range(7).forEach((i) => { c.fillStyle = i % 2 ? "#7fae84" : "#96c094"; c.beginPath(); c.arc(i * 0.29, 1.25 - noise(i) * 0.3, 0.36, 0, 7); c.fill(); }); }, [-2, F + 1.2, BACK - 0.12]), "#4f6468"), bright(print(2, 1.7, vista(2, 1.7), [2.05, F + 1, BACK - 0.12]), "#4f6468")];
  // A ruler to measure children, their paintings and today's drawing.
  const ruler = print(0.26, 1.7, (c) => { fill(c, C.honey, 0, 0, 0.26, 1.7); range(17).forEach((i) => fill(c, C.navy, 0, 0.05 + i * 0.1, i % 5 ? 0.07 : 0.14, 0.014)); range(3).forEach((i) => { c.fillStyle = [BRICK, "#6fb0ab", LEAF][i]; c.beginPath(); c.arc(0.18, 0.35 + i * 0.5, 0.045, 0, 7); c.fill(); }); }, [-3.2, F + 0.75, BACK + 0.02], 1.5);
  const paintings = [-0.98, -0.4].map((x, i) => frame(x, F + 1.65, BACK + 0.03, 0.42, 0.52, i ? BLUE : BRICK, (c) => { fill(c, SNOW, 0, 0, 0.42, 0.52); if (i) { [BRICK, C.honey, LEAF, BLUE].forEach((color, k) => { c.strokeStyle = color; c.lineWidth = 0.035; c.beginPath(); c.arc(0.21, 0.4, 0.17 - k * 0.036, Math.PI, 0); c.stroke(); }); } else { fill(c, "#6fb0ab", 0.12, 0.26, 0.2, 0.18); c.fillStyle = BRICK; c.beginPath(); c.moveTo(0.08, 0.27); c.lineTo(0.22, 0.12); c.lineTo(0.36, 0.27); c.fill(); c.fillStyle = C.honey; c.beginPath(); c.arc(0.33, 0.09, 0.04, 0, 7); c.fill(); } }));
  const drawing = lay(print(0.42, 0.3, (c) => { fill(c, SNOW, 0, 0, 0.42, 0.3); [BRICK, C.honey, BLUE].forEach((color, k) => { c.strokeStyle = color; c.lineWidth = 0.022; c.beginPath(); c.arc(0.21, 0.08, 0.05 + k * 0.045, 0, Math.PI); c.stroke(); }); }, [0, 0, 0], 2), TABLE[0] - 0.02, F + 0.526, TABLE[2] + 0.02);
  yield;
  const [child, parent, doctor] = yield* each([
    () => put(someone("#e58f70", TAN, { hair: "curls", tint: "#5b3a22", legs: BLUE, child: true }, 0.62), TABLE[0], F, 0.32), () => put(someone("#7c5a78", TAN, { hair: "long", tint: "#5b3a22", legs: C.navy }, 0.98), -1, F, 0.2, -0.5), () => put(someone(SNOW, EBONY, { hair: "bun", tint: HAIR, legs: "#6e8a93", glasses: true }, 1), -3.15, F, 0.75, 1.05),
  ], (make) => make());
  yield;
  const [adult, boss] = yield* each([() => put(someone(LEAF, UMBER, { hair: "short", tint: HAIR, legs: C.navy }, 1), mx - 0.92, F, mz - 0.12, 0.95), () => put(someone("#3f5f7a", C.sand, { hair: "short", tint: "#8d8f8c", legs: "#6e6a5c" }, 1.03), mx + 0.92, F, mz - 0.12, -0.95)], (make) => make());
  const chart = group([0, 0, 0], set(block(0.3, 0.4, 0.02, OAK, 0, -0.2)), print(0.26, 0.34, (c) => { fill(c, SNOW, 0, 0, 0.26, 0.34); range(6).forEach((i) => fill(c, "#9fb4bb", 0.04, 0.05 + i * 0.045, 0.12 + noise(i) * 0.06, 0.014)); }, [0, -0.17, 0.013], 2)), glow = glows(2, GLOW, 1);
  chart.rotation.x = -0.9; doctor.hands.L.add(chart);
  yield;
  const dims = [dimmer(clinic, clinicFloor, care, views[0], ruler, ...paintings, drawing, child, parent, doctor), dimmer(office, officeFloor, work, views[1], adult, boss)];
  const root = group([0, 0, 0], ...[clinic, office, clinicFloor, officeFloor, ...views, ruler].map(first), enter(care, "stands", 0.1), enter(work, "stands", 0.1), ...paintings, drawing, child, parent, doctor, adult, boss, glow);
  yield;
  return {
    root,
    views: [{ eye: [-2.6, 7.6, 16.4], at: [0, 1.4, 0] }, { eye: [2.8, 7.6, 16.4], at: [0, 1.4, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const [early, late] = shares(2, on), s = Math.sin(time * 0.9), nod = Math.max(0, Math.sin(time * 1.5)) * 0.09, talk = late * ease(p, 0.12, 0.3), back = late * ease(p, 0.55, 0.7);
      light.sun = 0.86; light.sky = 0.9; light.from = [mix(-9, 6, late), 15, 11];
      [early, late].forEach((k, i) => dims[i](k));
      // The doctor talks with the parent while the child draws, then all three look at the drawing.
      const see = early * ease(p, 0.5, 0.65);
      strike(child, time * early + see, () => seated({ armL: [0.75, 0.1, 0.7, 0.3], armR: [0.85 + Math.sin(time * 5) * 0.05 * early * (1 - see), 0.05 + Math.sin(time * 3.1) * 0.05 * early * (1 - see), 0.7, 0.3], head: [mix(0.35, -0.08, see), 0, see * -0.5], back: [0.08] }));
      strike(parent, time * early + see, () => seated({ armL: [0.5, 0.05, 0.9, 0.5], armR: [mix(0.5, 0.85, see), mix(0.05, 0.35, see), mix(0.9, 0.35, see), mix(0.5, 0, see)], back: [0.06], head: [mix(nod, 0.24, see), 0, mix(-0.55, -0.1, see)] }));
      strike(doctor, time * early + see, () => seated({ armL: [0.6, 0.05, 1.15, 0.5], armR: [0.6 + s * 0.06, 0.25, mix(1.15, 0.75, see) + s * 0.1, -0.1], back: [0.12], head: [mix(0.02, 0.2, see), 0, mix(0.1, -0.05, see)] }));
      // The adult tells the manager, who listens and then leans back with folded arms.
      strike(adult, p + late * 3 + time * late, () => seated(between(between({ armL: [0.45, 0.05, 0.95, 0.5], armR: [0.45, 0.05, 0.95, 0.5], head: [0.1] }, { armL: [0.6, 0.2, 1.1 + s * 0.14, 0.05], armR: [0.65, 0.2, 1.2 - s * 0.14, 0.1], head: [0, 0.04, 0.1], back: [0.08] }, talk), { armL: [0.45, 0.05, 0.95, 0.5], armR: [0.45, 0.05, 0.95, 0.5], head: [0.2] }, back)));
      strike(boss, p + late * 3 + time * late, () => seated(between({ armL: [0.5, 0.08, 0.9, 0.45], armR: [0.5, 0.08, 0.9, 0.45], back: [0.06], head: [nod * talk, 0, 0] }, { ...poses.crossed, back: [-0.1], head: [0, 0, 0.12] }, back)));
      light.lamp = { at: [mix(-2, 2.1, late), F + 2.9, 2], power: 9, color: "#ffdca0" };
      glow.set(0, -0.4, F + 1.85, -1.25, 0.75 * early, 1.1); glow.set(1, 3.75, F + 1.95, -0.5, 0.75 * late, 1.1);
    },
  };
}

/* One boardroom and three ways to take over. The last CEO hands over the key and leaves, plans with the new one at the same table or holds the ladder while a leak is mended. The screen shows how the company does. */
function* ceo(): Making {
  const F = 0.2, BACK = -2.5, EDGE = 4.2, TALL = 3.5, T = F + TOP, PIPE = F + TALL - 0.25, LX = 1.85, LZ = -1.42, DOOR = 3.3;
  const ground = lay(print(8.4, 5, (c) => { planks(c, 0, 0, 8.4, 5, ["#b98450", "#b07b47", "#c28f5a"]); rug(c, 0.5, 1.75, 5.1, 2.85, "#2f5f66", "#dfcda2", "#8dbab2"); }), 0, F, 2.5);
  yield;
  const shell = bare(block(8.56, 0.19, 5.16, WOOD), put(wall(8.4, TALL, WALL, [3.35, 0.95, 1.75, 1.85], [7, 0, 1, 2.4]), -EDGE, F, BACK - 0.08), block(0.12, TALL, 5, WALL, -EDGE - 0.02, F, 0), sash(0.025, F + 0.95, BACK - 0.08, 1.75, 1.85), block(7, 0.16, 0.05, OAK, -0.7, F, BACK + 0.02), block(0.4, 0.16, 0.05, OAK, 4, F, BACK + 0.02),
    ...[2.8, 3.8].map((x) => block(0.1, 2.45, 0.22, OAK, x, F, BACK - 0.06)), block(1.1, 0.1, 0.22, OAK, DOOR, F + 2.4, BACK - 0.06),
    // The ceiling over the back of the room, with a copper pipe below it. A corridor lies behind the door.
    block(8.56, 0.16, 1.1, "#e6dcc6", 0, F + TALL, BACK + 0.39), block(8.56, 0.2, 0.06, OAK, 0, F + TALL - 0.02, BACK + 0.97), block(1.9, 0.02, 1.4, "#a97c50", DOOR, F - 0.02, BACK - 0.82), block(1.9, 2.9, 0.08, "#cfdcd6", DOOR, F, BACK - 1.5));
  const plumbing = set(...[[-4.15, LX - 0.09], [LX + 0.09, 4.15]].map(([a, b]) => turn(rod(0.045, 0.045, b - a, "#b9744a", [b, PIPE, -1.78], 10), 0, 0, Math.PI / 2)), turn(rod(0.075, 0.075, 0.2, "#c98a58", [LX + 0.1, PIPE, -1.78], 6), 0, 0, Math.PI / 2), ...[-3.2, -0.8, 1.1, 3.2].map((x) => block(0.05, 0.26, 0.03, INK, x, PIPE, -1.78)));
  yield;
  const CORNER = 0.95, furniture = set(
    box(3.5, 0.09, 1.35, OAK, [-1.25, T - 0.09, 0.75], 0.04), ...[-2.5, 0].map((x) => box(0.34, TOP - 0.09, 0.8, WOOD, [x, F, 0.75], 0.03)), put(swivel(INK), CORNER, F, 0.75, -Math.PI / 2), ...[-2.2, -0.88, 0.24].map((x) => put(swivel(BLUE), x, F, -0.42)), put(swivel(BLUE), -3.45, F, 0.75, Math.PI / 2),
    laptop(-2.75, T, 0.85, Math.PI / 2 + Math.PI), turn(block(0.3, 0.012, 0.42, SNOW, -2.15, T, 0.4), 0.2), turn(block(0.3, 0.012, 0.42, "#dfe9e6", -1.75, T, 1.05), -0.3), ...[[-2.45, 0.35], [-2.9, 1.2], [0.1, 1.2]].map(([x, z]) => rod(0.045, 0.038, 0.13, GLASS, [x, T, z], 12)), rod(0.09, 0.11, 0.26, "#bcd9dc", [-1.3, T, 1.1], 16),
    // A low cabinet under the screen.
    block(2.9, 0.62, 0.46, WOOD, -2.45, F + 0.06, BACK + 0.26), block(3, 0.06, 0.5, OAK, -2.45, F + 0.68, BACK + 0.28), ...range(4).map((i) => block(0.66, 0.5, 0.02, "#9a673c", -3.5 + i * 0.7, F + 0.12, BACK + 0.5)), ...range(4).map((i) => block(0.03, 0.14, 0.03, C.sand, -3.24 + i * 0.7, F + 0.3, BACK + 0.52)), plant(-1.25, F + 0.74, BACK + 0.28, 0.62, SNOW), ...books(5, -3.75, F + 0.74, BACK + 0.3, 21), plant(3.85, F, 1.9, 1.15, C.pine),
    turn(coats(-EDGE + 0.06, F + 2.15, 1.5, C.navy, "#9a8a6a"), Math.PI / 2),
    block(2.72, 1.62, 0.06, C.deep, -2.45, F + 1.32, BACK + 0.04));
  yield;
  const city = bright(print(1.75, 1.85, vista(1.75, 1.85), [0.025, F + 0.95, BACK - 0.12]), "#4f6468");
  const screen = bright(print(2.6, 1.5, (c) => { fill(c, "#123c56", 0, 0, 2.6, 1.5); words(c, "Return on assets", 0.14, 0.17, 0.15, SNOW); c.globalAlpha = 0.25; range(4).forEach((i) => fill(c, SNOW, 0.14, 0.42 + i * 0.29, 2.32, 0.008)); c.globalAlpha = 1; fill(c, SNOW, 0.14, 1.34, 2.32, 0.014); c.setLineDash([0.05, 0.05]); line(c, SNOW, 0.014, [1.3, 0.34], [1.3, 1.34]); }, [-2.45, F + 1.38, BACK + 0.075]), "#0f2a3a");
  const picture = turn(frame(-EDGE + 0.07, F + 1.45, -0.9, 1.25, 0.85, OAK, (c) => { fill(c, "#cfe3e0", 0, 0, 1.25, 0.85); c.fillStyle = C.honey; c.beginPath(); c.arc(0.92, 0.26, 0.1, 0, 7); c.fill(); [["#8fb7b5", 0.5], ["#5f938d", 0.62], [C.pine, 0.74]].forEach(([color, y], k) => { c.fillStyle = color as string; c.beginPath(); c.moveTo(0, 0.85); range(6).forEach((i) => c.lineTo(i * 0.25, (y as number) - (i % 2 === k % 2 ? 0.14 : 0) - noise(i, k) * 0.06)); c.lineTo(1.25, 0.85); c.fill(); }); }), Math.PI / 2);
  const bars = many(boxShape(0.27, 1, 0.012), 6, (i) => (i < 3 ? "#7cc3bd" : "#f0bd55")); (bars.material as THREE.MeshLambertMaterial).emissive.set("#2b2b22"); bars.castShadow = false;
  const plan = lay(print(1.45, 0.92, (c) => { fill(c, BLUE, 0, 0, 1.45, 0.92); c.strokeStyle = "#e8f1f2"; c.lineWidth = 0.018; c.strokeRect(0.06, 0.06, 1.33, 0.8); c.lineWidth = 0.028; c.strokeRect(0.16, 0.16, 0.8, 0.6); line(c, "#e8f1f2", 0.022, [0.56, 0.16], [0.56, 0.42]); line(c, "#e8f1f2", 0.022, [0.16, 0.5], [0.4, 0.5]); line(c, "#e8f1f2", 0.022, [0.56, 0.58], [0.56, 0.76]); line(c, "#e8f1f2", 0.022, [0.72, 0.42], [0.96, 0.42]); c.beginPath(); c.lineWidth = 0.012; c.arc(0.4, 0.5, 0.16, -1.57, 0); c.stroke(); range(6).forEach((i) => fill(c, i % 3 ? "#a9c8d4" : "#f0bd55", 1.05, 0.2 + i * 0.09, 0.2 + noise(i, 3) * 0.1, 0.028)); }, [0, 0, 0], 1.5), -0.32, T + 0.012, 1.16);
  yield;
  const door = group([3.75, F, BACK + 0.02], set(block(0.92, 2.38, 0.07, C.teal, -0.46), ...[0.25, 1.3].map((y) => block(0.62, 0.88, 0.09, SAGE, -0.46, y)), ball(0.05, C.sand, [-0.82, 1.08, 0.08])));
  // Rungs on the side that is climbed, legs on the other.
  const RUNG = 0.32, LEAN = 0.62 / 2.3, ladder = set(...[-1, 1].flatMap((k) => [-0.21, 0.21].map((z) => turn(block(0.07, 2.4, 0.045, "#e0b25a", k * 0.62, 0, z), 0, 0, k * Math.atan(LEAN)))), ...range(6).map((i) => block(0.12, 0.035, 0.4, "#f0e3c0", (i + 1) * RUNG * LEAN - 0.62, (i + 1) * RUNG - 0.035)), block(0.3, 0.05, 0.5, "#e0b25a", 0, 2.3), block(0.03, 0.03, 0.4, STEEL, 0.42, 0.75), block(0.78, 0.025, 0.02, STEEL, 0, 0.8, -0.24)),
    bucket = set(solid(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 20, 1).translate(0, 0.17, 0), STEEL), rod(0.185, 0.185, 0.01, "#7fb9cf", [0, 0.335, 0]), hoop(0.2, 0.014, "#dfe6e6", [0, 0.34, 0]).rotateX(Math.PI / 2)), puddle = solid(new THREE.CircleGeometry(0.36, 28).scale(1.25, 0.8, 1).rotateX(-Math.PI / 2), "#8fb3b5", [LX, F + 0.006, -1.72]);
  puddle.castShadow = false; ladder.position.set(LX, F, LZ); bucket.position.set(LX, F, -1.78);
  const drops = many(new THREE.SphereGeometry(0.035, 8, 6).scale(1, 1.6, 1), 5, "#7fc0dc");
  yield;
  const she = someone(BRICK, EBONY, { hair: "bob", tint: HAIR, legs: C.deep }), he = someone("#46637a", C.sand, { hair: "short", tint: "#c9c8c2", legs: "#5c5a50" }, 1.05), wrench = set(block(0.036, 0.24, 0.02, INK, 0, -0.14), block(0.13, 0.05, 0.04, INK, 0, 0.1), ...[-0.05, 0.05].map((x) => block(0.03, 0.07, 0.04, INK, x, 0.15))), pencil = set(block(0.02, 0.22, 0.02, "#e9b949", 0, -0.12, 0.03));
  she.hands.R.add(wrench, pencil); track(he, "L"); wrench.rotation.set(Math.PI, 0.6, 0); wrench.scale.setScalar(0.8);
  yield;
  const board = yield* each([() => put(sitter(C.teal, TAN, H * 0.98, { hair: "bun", tint: "#5b3a22", legs: C.navy, pose: { ...poses.sit, head: [0, 0, 0.5] } }), -2.2, F, -0.42, 0.1), () => put(sitter(C.pine, UMBER, H * 1.02, { hair: "short", tint: HAIR, legs: "#8a7a5c", glasses: true, pose: { ...poses.talk, head: [0, 0, 0.1] } }), -3.45, F, 0.75, 1.5)], (make) => make());
  const key = set(hoop(0.04, 0.011, "#d9a93f"), block(0.018, 0.13, 0.014, "#d9a93f", 0, -0.17), ...[-0.165, -0.125].map((y) => block(0.045, 0.018, 0.014, "#d9a93f", 0.02, y)));
  const carton = set(block(0.56, 0.36, 0.4, "#c59a66"), block(0.5, 0.02, 0.34, "#8f6a42", 0, 0.35), plant(-0.12, 0.3, 0, 0.42, BRICK), turn(block(0.2, 0.26, 0.03, OAK, 0.14, 0.28, 0.02), 0.3, -0.15), block(0.14, 0.05, 0.42, "#a57d4d", 0, 0.2));
  const away = trail([2.44, 1.75], [2.8, 0.8], [3.2, -0.6], [DOOR, -1.5], [DOOR, -2.15]), at = new THREE.Vector3();
  const root = group([0, 0, 0], ...[shell, ground, city, screen].map(first), plumbing, enter(furniture, "stands", 0.1), picture, bars, plan, door, ladder, bucket, puddle, drops, she, he, ...board, key, carton);
  yield;
  // The last three bars are the years after the handover.
  const LEVEL = [[0.42, 0.5, 0.6, 0.7, 0.8, 0.9], [0.42, 0.5, 0.53, 0.62, 0.74, 0.86], [0.7, 0.48, 0.28, 0.24, 0.5, 0.78]];
  return {
    root,
    views: [{ eye: [-2.2, 7.7, 16.6], at: [0, 1.55, 0] }, { eye: [2.9, 7.5, 16.6], at: [0, 1.55, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const [a, b, c] = shares(3, on), busy = clamp((1 - Math.max(a, b, c)) * 3), wet = 1 - ease(p, 0.3, 0.92), s = Math.sin(time * 1.1);
      light.from = [-9, 14, 11]; light.sun = 0.85 - c * wet * 0.2; light.sky = 0.9;
      bars.place((o, i) => { const grown = i < 3 ? 1 : ease(p, 0.2 + (i - 3) * 0.16 + c * 0.08, 0.36 + (i - 3) * 0.17 + c * 0.08); o.position.set(-3.44 + i * 0.36 + (i > 2 ? 0.17 : 0), F + 1.545, BACK + 0.085); o.scale.y = Math.max(0.001, (LEVEL[0][i] * a + LEVEL[1][i] * b + LEVEL[2][i] * c) * grown); });
      write(plan, b * 1.02); plan.visible = b > 0.02; show(ladder, c); show(bucket, c); show(puddle, c * (0.55 + wet * 0.45));
      // She takes the key and her seat, bends over the plan or climbs three rungs.
      const pass = ease(p, 0.12, 0.3), sit = ease(p, 0.36, 0.5), climb = ease(c, 0.72, 1), step3 = RUNG * 3;
      she.position.set(mix(1.16, CORNER, sit) * a - 0.88 * b + (LX - 0.62 + step3 * LEAN - 0.07) * c + 4.6 * a * b + 2.6 * a * c, F + step3 * climb, mix(1.75, 0.75, sit) * a - 0.32 * b + LZ * c - 2.6 * a * b);
      she.rotation.y = aim(aim(mix(Math.PI / 2, -Math.PI / 2, sit), 0.08, b), 1.85, ease(c, 0.4, 0.8));
      const turned = Math.sin(time * 1.6) * 0.09 * c * wet;
      strike(she, p + b * 3 + c * 9 + (b + c > 0.5 ? time : 0), () => between(c > 0.5 ? { armL: [2.62, 0.08, 0.3, 0.2], armR: [2.45 + turned, 0.12, 0.45 + turned, 0.35], head: [-0.42], legL: [1.06, 0.03, 1.66], back: [0.02] } : b > 0.5 ? seated({ armL: [0.85, 0.02, 0.4, 0.25], armR: [0.95 + s * 0.05, -0.12 + s * 0.05, 0.45, 0.35], back: [0.2], head: [0.14, 0, 0.3 + s * 0.12] }) : between({ ...poses.stand, armR: [mix(1.05, 0.05, ease(p, 0.3, 0.4)), 0.05, 0.3, 0.1] }, seated({ armL: [0.62, 0.15, 0.9, 0.35], armR: [0.62, 0.15, 0.9, 0.35], head: [0, 0, ease(p, 0.6, 0.7) * 0.4] }), sit), walking(b * 1.6 + c * 1.4), busy));
      wrench.visible = c > 0.9; pencil.visible = b > 0.9;
      // The last CEO goes with a box of things, points at the plan or steadies the ladder.
      const go = ease(p, 0.34, 0.66), bye = ease(p, 0.68, 0.8), stride = arc(go) ** 0.4;
      away.getPointAt(go, at); away.getTangentAt(go, w);
      he.position.set(at.x * a + 0.24 * b + (LX + 0.98) * c + 1.6 * a * b + 1.2 * a * c, F, at.z * a - 0.32 * b + LZ * c - 1.6 * a * b);
      he.rotation.y = aim(aim(aim(-Math.PI / 2, Math.atan2(w.x, w.z), ease(p, 0.33, 0.42)) + bye * 3.4, -0.1, b), -Math.PI / 2, c);
      const CARRY: Pose = { armL: [0.62, 0.16, 0.95, 0.1], armR: [0.62, 0.16, 0.95, 0.1] };
      strike(he, p + b * 3 + c * 9 + (b > 0.5 ? time : 0), () => between(c > 0.5 ? { armL: [1.15, 0.02, 0.35], armR: [1.35, 0.02, 0.2], head: [-0.4 * wet - 0.1], legL: [0.25, 0.06, 0.1], legR: [-0.2, 0.06, 0.1], back: [0.06] } : b > 0.5 ? seated({ armL: [0.7, 0.1, 0.75, 0.45], armR: [1.0 - s * 0.05, 0.02 - s * 0.05, 0.3, 0.2], back: [0.18], head: [0.12, 0, -0.4 - s * 0.1] }) : between(between({ ...CARRY, armL: [mix(1.08, 0.62, pass), mix(0.05, 0.16, pass), mix(0.25, 0.95, pass), 0.1] }, CARRY, ease(p, 0.3, 0.36)), { ...walking(go * 2.6), ...CARRY }, stride * (1 - bye)), walking(b * 1.6 + c * 1.4), busy));
      // The key goes from hand to hand and the box is held in front.
      hand(he, "L", v); hand(she, "R", key.position); key.position.lerp(v, 1 - pass); key.position.z += 0.1; show(key, a > 0.95 && p < 0.42 ? 1 : 0);
      carton.position.set(he.position.x + Math.sin(he.rotation.y) * 0.56, F + 1.02, he.position.z + Math.cos(he.rotation.y) * 0.56); carton.rotation.y = he.rotation.y; show(carton, a > 0.95 ? 1 : 0);
      door.rotation.y = a * ease(p, 0.42, 0.54) * 1.9;
      // Drops fall into the bucket, fewer and fewer as the joint is tightened.
      drops.visible = c > 0.9 && wet > 0.01;
      drops.place((o, i) => { const t = (time * 0.9 + i / 5 + 0.12) % 1, fall = t < 0.25 ? 0 : ((t - 0.25) / 0.6) ** 2, on = i < wet * 5.5 && t < 0.86; o.position.set(LX, mix(PIPE - 0.1, F + 0.36, fall), -1.78); o.scale.setScalar(on ? Math.min(1, t * 5) : 0); });
      light.lamp = { at: [she.position.x + 0.4, F + 3.1, she.position.z + 2], power: 6, color: "#ffe0a8" };
    },
  };
}

/* One office and three ways to handle its social side. The same person works on their own by the window, copies people at lunch with notes to go by or tells a manager what helps and gets it. */
function* dance(): Making {
  const F = 0.2, LAMP: V3 = [-2.62, 2.42, 0.08], BACK = -2.7, SIDE = -4, TALL = 3.2, GATE = 0.35, TABLE: V3 = [2.2, F, 0.15];
  const ground = lay(print(8, 5.4, (c) => {
    planks(c, 0, 0, 4.4, 5.4, ["#c99f68", "#c2965e", "#d0a872", "#bd9058"]); rug(c, 0.5, 1.75, 2.95, 2.5, "#3f7583", "#e6d6b0", "#9cc3c0");
    tiles(c, 4.4, 0, 3.6, 5.4, 0.5, "#dfe5dc", "#c5d3cb");
  }), 0, F, 2.7);
  yield;
  const shell = bare(block(8.16, 0.19, 5.56, WOOD), put(wall(8, TALL, WALL, [2.65, 0, 1, 2.35]), SIDE, F, BACK - 0.08), turn(group([SIDE - 0.08, F, 2.7], wall(5.4, TALL, WALL, [0.55, 0.8, 1.85, 1.95], [2.85, 0.8, 1.85, 1.95])), Math.PI / 2),
    ...[1.23, -1.08].map((z) => sash(SIDE - 0.08, F + 0.8, z, 1.85, 1.95, Math.PI / 2)), block(2.65, 0.16, 0.05, OAK, SIDE + 1.32, F, BACK + 0.02), block(0.7, 0.16, 0.05, OAK, 0, F, BACK + 0.02), block(0.05, 0.16, 5.4, OAK, SIDE + 0.02, F),
    // The quiet room behind its door: an armchair, a lamp and a plant.
    block(2, 2.75, 0.1, "#4d7f86", -0.9, F, -4.55), block(1.9, 0.04, 1.8, "#8a6a4a", -0.9, F - 0.03, -3.7), put(armchair(C.sand, 1.15), -0.95, F, -3.85, 0.15), rod(0.018, 0.018, 1.25, C.deep, [-0.35, F, -4.1]), rod(0.1, 0.17, 0.2, "#fff0c4", [-0.35, F + 1.2, -4.1]),
    ...[-1.35, -0.35].map((x) => block(0.09, 2.4, 0.22, OAK, x, F, BACK - 0.06)), block(1.09, 0.09, 0.22, OAK, -0.85, F + 2.35, BACK - 0.06),
    // Shelves and coats by the door, a counter and a fridge for lunch.
    block(1.62, 1.22, 0.05, OAK, -2.85, F + 1.32, BACK + 0.02), block(1.5, 1.1, 0.01, "#fbfcf8", -2.85, F + 1.38, BACK + 0.045), block(1.5, 0.05, 0.1, STEEL, -2.85, F + 1.3, BACK + 0.07));
  yield;
  const kitchen = set(block(2.7, 1, 0.55, SAGE, 1.83, F, BACK + 0.28), ...range(4).map((i) => block(0.61, 0.78, 0.02, "#6faaa3", 0.82 + i * 0.67, F + 0.12, BACK + 0.565)), ...range(4).map((i) => block(0.24, 0.03, 0.03, STEEL, 0.82 + i * 0.67, F + 0.82, BACK + 0.585)), block(2.72, 0.07, 0.62, SNOW, 1.83, F + 1, BACK + 0.31),
    box(0.75, 2.3, 0.66, "#e4e9e6", [3.58, F, BACK + 0.34], 0.05), block(0.71, 0.02, 0.02, STEEL, 3.58, F + 1.45, BACK + 0.68), ...[0.75, 1.65].map((y) => block(0.03, 0.45, 0.05, STEEL, 3.3, F + y, BACK + 0.7)), ...[[0, 1.8, C.honey], [0.18, 1.95, BRICK], [0.12, 1.62, SNOW]].map(([x, y, color]) => block(0.15, 0.18, 0.012, color as string, 3.55 + (x as number), F + (y as number), BACK + 0.675)),
    box(0.62, 0.36, 0.42, INK, [0.85, F + 1.07, BACK + 0.3], 0.03), block(0.4, 0.24, 0.02, "#5d7f8c", 0.79, F + 1.13, BACK + 0.51), box(0.36, 0.46, 0.38, BRICK, [1.6, F + 1.07, BACK + 0.28], 0.04), block(0.22, 0.2, 0.05, C.deep, 1.6, F + 1.12, BACK + 0.47), rod(0.2, 0.12, 0.12, OAK, [2.65, F + 1.07, BACK + 0.32]), ...[[-0.07, "#c9503f"], [0.08, "#8fae4f"], [0, "#d98b3a"]].map(([x, color], i) => ball(0.075, color as string, [2.65 + (x as number), F + 1.2, BACK + 0.29 + i * 0.05])),
    block(1.9, 0.06, 0.28, OAK, 1.85, F + 2.05, BACK + 0.15), ...range(6).map((i) => mug(1.1 + i * 0.27, F + 2.11, BACK + 0.15, [C.teal, SNOW, BRICK, C.sand, BLUE, SNOW][i])), plant(2.66, F + 2.11, BACK + 0.16, 0.5, SNOW), mug(1.48, F + 1.36, BACK + 1, BRICK));
  const extra = put(bare(person("#e7e0cf", UMBER, H * 0.98, { hair: "bun", tint: HAIR, legs: C.deep, pose: { armL: [0.95, 0.1, 0.9, 0.2], armR: [0.7, 0.15, 1.2, 0.3], head: [0.15, 0, -0.5] } })), 0.92, F, BACK + 0.95, 1.9);
  yield;
  // The glass wall, a round table with four chairs and lunch.
  const [tx, , tz] = TABLE, chairs = [[200, 1.24], [150, 1.24], [95, 1.24], [265, 1.24]].map(([a, r]): [x: number, z: number, spin: number] => { const k = a * Math.PI / 180; return [tx + Math.sin(k) * r, tz + Math.cos(k) * r, k + Math.PI]; });
  const seats = chairs.map(([x, z, spin], i) => put(chair(i % 2 ? C.teal : C.honey, H), x, F, z, spin)), meals = chairs.map(([x, z], i) => { const k = 0.52, px = mix(x, tx, k), pz = mix(z, tz, k); return group([px, F + TOP, pz], rod(0.19, 0.15, 0.025, i ? BLUE : C.teal, [0, 0, 0], 20), rod(0.14, 0.14, 0.05, i % 2 ? "#d8a860" : "#8fae5f", [0, 0.025, 0], 6), rod(0.12, 0.12, 0.04, i % 2 ? "#8fae5f" : "#e8dcae", [0, 0.07, 0], 6)); });
  yield;
  const lunch = set(...[BACK + 0.03, -1.05, 0.6].map((z) => block(0.07, TALL, 0.07, INK, GATE, F, z)), ...[0, 1.05, TALL - 0.07].map((y) => block(0.07, 0.07, 3.3, INK, GATE, F + y, -1.05)), rod(0.9, 0.9, 0.06, SNOW, [tx, F + TOP - 0.06, tz], 48), rod(0.07, 0.07, TOP - 0.06, INK, [tx, F, tz]), rod(0.12, 0.42, 0.05, INK, [tx, F, tz]), ...seats, ...meals, rod(0.22, 0.13, 0.13, OAK, [tx + 0.05, F + TOP, tz + 0.12]), ...range(6).map((i) => ball(0.07, i % 3 ? "#7fa653" : "#c9503f", [tx + 0.05 + Math.sin(i * 1.1) * 0.12, F + TOP + 0.14, tz + 0.12 + Math.cos(i * 1.1) * 0.1])));
  yield;
  // The desk by the window, with everything in its place.
  const DESK: V3 = [-2.4, F, 0.55], T = F + TOP;
  const bay = set(put(desk(1.95, 0.95, OAK, WOOD), ...DESK), block(1.7, 0.36, 0.03, WOOD, DESK[0], F + 0.38, DESK[2] + 0.38), turn(group([-3.07, T, 0.62], block(0.3, 0.02, 0.2, C.deep), block(0.05, 0.2, 0.04, C.deep), box(0.82, 0.52, 0.045, C.deep, [0, 0.14, 0.02], 0.02)), 1.0), ...range(4).map((i) => block(0.02, 0.012, 0.2, [BRICK, BLUE, LEAF, C.honey][i], -1.67 + i * 0.05, T, 0.78)), rod(0.07, 0.07, 0.14, SAGE, [-1.63, T, 0.36]), block(0.03, 0.012, 0.6, C.honey, -1.88, T, 0.55), mug(-2.85, T, 0.28, C.teal), put(chair(C.teal, H), -0.87, F, 0.25, -1.45), plant(-3.36, F, 2.15, 0.9), shelves(-3.5, F, -2.5, 0.8, 2, WOOD),
    // A lamp on an arm that swings out from between the windows.
    block(0.06, 0.4, 0.2, INK, SIDE + 0.03, LAMP[1] - 0.05, 0.08), turn(rod(0.022, 0.022, LAMP[0] - SIDE, INK, [SIDE, LAMP[1] + 0.25, 0.08], 8), 0, 0, -Math.PI / 2), rod(0.012, 0.012, 0.16, INK, [LAMP[0], LAMP[1] + 0.1, LAMP[2]], 6));
  const office = set(swivel(BLUE));
  yield;
  const screen = bright(turn(print(0.76, 0.46, (c) => { fill(c, "#f3f7f4", 0, 0, 0.76, 0.46); fill(c, BLUE, 0, 0, 0.76, 0.06); range(8).forEach((r) => range(5).forEach((k) => fill(c, k ? ["#b9d0cf", "#d5e2dc"][(k + r) % 2] : "#6fae8a", 0.05 + k * 0.14, 0.1 + r * 0.044, k ? 0.12 : 0.03, 0.028))); }, [-3.07, T + 0.17, 0.62], 2), 1.0), "#26343a");
  screen.position.add(v.set(Math.sin(1) * 0.046, 0, Math.cos(1) * 0.046));
  const sheets = lay(print(0.95, 0.62, (c) => { fill(c, SNOW, 0, 0, 0.95, 0.62); range(12).forEach((i) => { const x = i < 6 ? 0.06 : 0.51, y = 0.07 + (i % 6) * 0.09; c.strokeStyle = C.navy; c.lineWidth = 0.008; c.strokeRect(x, y, 0.05, 0.05); fill(c, "#9fb4bb", x + 0.09, y + 0.014, 0.18 + noise(i) * 0.12, 0.022); }); }, [0, 0, 0], 2), DESK[0], T + 0.012, 0.86), ticks = many(cut(polygon([[0, 0], [0.03, -0.03], [0.1, 0.06], [0.03, 0]]), 0.006, LEAF, [0, 0, 0], 0).geometry, 12, "#2f8f5b");
  ticks.castShadow = false;
  yield;
  const views = [1.23, -1.08].map((z) => { const m = bright(turn(print(1.85, 1.95, vista(1.85, 1.95), [SIDE - 0.12, F + 0.8, z]), Math.PI / 2), "#4f6468"); return m; });
  const plan = ["Plan", "Softer light", "Quiet room"].map((text, i) => print(1.3, 0.3, (c) => { fill(c, "#fbfcf8", 0, 0, 1.3, 0.3); if (!i) { words(c, text, 0.05, 0.13, 0.2); line(c, C.teal, 0.022, [0.05, 0.26], [0.47, 0.26]); return; } words(c, text, 0.3, 0.15, 0.18, BLUE); line(c, "#2f8f5b", 0.036, [0.07, 0.15], [0.12, 0.21], [0.21, 0.07]); }, [-2.8, F + 2.14 - i * 0.33, BACK + 0.055], 1.5));
  const notice = print(0.92, 0.2, (c) => { fill(c, INK, 0, 0, 0.92, 0.2); words(c, "Quiet room", 0.46, 0.105, 0.13, SNOW, "center"); }, [-0.85, F + 2.5, BACK + 0.03], 2);
  yield;
  const notes = lay(print(0.44, 0.3, (c) => { fill(c, SNOW, 0, 0, 0.44, 0.3); fill(c, "#c9d3cf", 0.215, 0, 0.01, 0.3); range(5).forEach((i) => line(c, BLUE, 0.009, [0.03, 0.05 + i * 0.045], [0.12 + noise(i) * 0.07, 0.05 + i * 0.045])); c.strokeStyle = BRICK; c.lineWidth = 0.011; c.beginPath(); c.arc(0.32, 0.1, 0.055, 0, 7); c.moveTo(0.35, 0.115); c.arc(0.32, 0.105, 0.032, 0.3, 2.8); c.stroke(); range(3).forEach((i) => line(c, BLUE, 0.009, [0.26, 0.2 + i * 0.035], [0.35 + noise(i, 2) * 0.05, 0.2 + i * 0.035])); }, [0, 0, 0], 3), 0, 0.03, 0.15), book = turn(group([1.67, T, -0.39], block(0.47, 0.025, 0.33, C.navy), notes), 0.3);
  const pane = solid(new THREE.PlaneGeometry(3.3, TALL).translate(0, TALL / 2, 0), paint(GLASS, { transparent: true, opacity: 0.2, side: THREE.DoubleSide }), [GATE, F, -1.05]); pane.rotation.y = Math.PI / 2; pane.castShadow = false;
  const door = group([-0.37, F, BACK + 0.02], set(block(0.96, 2.33, 0.07, SAGE, -0.49), ...[0.25, 1.3].map((y) => block(0.66, 0.85, 0.09, "#6faaa3", -0.49, y)), ball(0.05, C.sand, [-0.85, 1.05, 0.08])));
  const shade = solid(new THREE.CylinderGeometry(0.1, 0.36, 0.24, 24, 1), INK), tube = solid(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24), paint("#ffffff", { emissive: "#ffffff" }));
  yield;
  const LOOK: Look = { hair: "bob", tint: "#6b4426", legs: C.navy };
  const self = someone(BRICK, TAN, LOOK), [pal, boss, mate] = yield* each([
    () => someone(C.teal, EBONY, { hair: "short", legs: "#8a7a5c" }, 1.04), () => someone(C.navy, C.sand, { hair: "short", tint: "#8d8f8c", legs: "#6e8a93", glasses: true }, 1.06), () => someone(C.pine, AMBER, { hair: "wrap", tint: C.honey, legs: C.deep }, 0.97)
  ], (make) => make());
  yield;
  // A mug is upright while its hand rests on the table, and tips as it is raised.
  const cup = () => turn(group([0, 0, 0], set(mug(0, -0.05, 0.05, SNOW))), -0.29, 1.424, 0.415), own = cup(), pencil = set(turn(block(0.018, 0.2, 0.018, C.honey, 0, -0.1, 0.03), 0, -0.6)), marker = set(block(0.03, 0.16, 0.03, C.navy, 0, -0.06, 0.03)); pal.hands.R.add(cup()); self.hands.R.add(own, pencil); mate.hands.R.add(marker);
  const lamp = glows(2, "#ffffff", 0.9), warm = new THREE.Color();
  const [seatL, seatA, seatB, seatC] = chairs, HOME: [number, number] = [-2.4, -0.18], VISIT: [number, number] = [-0.94, 0.24];
  const toLunch = trail(HOME, [-1.9, -0.8], [-0.2, -0.7], [0.05, 0.9], [0.6, 0.95], [0.66, -1], [1.2, -1.42], [seatL[0], seatL[1]]), toDesk = trail([seatB[0], seatB[1]], [3.4, 0.9], [2.3, 1.65], [0.2, 1.6], [-0.5, 0.95], VISIT), toBoard = trail([seatC[0], seatC[1]], [0.8, 0.9], [0.1, 0.95], [-0.3, -0.6], [-1.0, -1.65], [-1.74, -2.12]);
  const root = group([0, 0, 0], first(shell), first(ground), ...views.map(first), kitchen, lunch, bay, office, screen, sheets, ticks, ...plan, notice, book, door, shade, tube, self, pal, boss, mate, extra, first(pane), lamp);
  yield;
  // Lifts a cup, laughs and puts it down again.
  const sip = (u: number): Pose => { const k = ease(u % 1, 0.05, 0.25) - ease(u % 1, 0.45, 0.65), laugh = ease(u % 1, 0.68, 0.76) - ease(u % 1, 0.88, 0.98); return seated({ armL: [0.62, 0.12, 0.85, 0.3], armR: [mix(0.7, 0.95, k), 0.2, mix(0.75, 1.75, k), 0.35], back: [mix(0.06, -0.06, laugh)], head: [mix(0.02, -0.16, Math.max(k * 0.6, laugh)), 0.05, 0.1] }); };
  return {
    root,
    views: [{ eye: [-2.3, 7.9, 15.9], at: [0, 1.35, 0] }, { eye: [3.1, 7.7, 15.8], at: [-0.05, 1.35, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const [a, b, c] = shares(3, on), here = ease(c, 0.85, 1), soft = here * ease(p, 0.18, 0.32), open = here * ease(p, 0.34, 0.5), sway = Math.sin(time * 1.1);
      light.from = [-12, 13, 8]; light.sun = 0.86 - soft * 0.1; light.sky = 0.86 - soft * 0.1;
      const beat = time / 6 + 0.32;
      // At the desk, at the table or turned to the manager.
      const done = ease(p, 0.05, 0.75) * 12, row = done % 1, work: Pose = seated({ armL: [0.7, 0.05, 0.7, 0.35], armR: [0.82 + Math.sin(row * 6) * 0.03, 0.02, 0.62, 0.35 + row * 0.06], back: [0.12], head: [0.26, 0, 0.05] }), tell = seated({ armL: [0.55, 0.22, 1.05 + sway * 0.12, 0.1], armR: [0.6, 0.2, 1.2 - sway * 0.12, 0.2], head: [0, 0.04, 0.12] });
      self.position.y = F;
      strike(self, a > 0.999 ? p : p + b * 3 + c * 9 + time, () => stroll(self, toLunch, b, [0.95 * c, between(work, tell, c)], [seatL[2], { ...sip(beat - 0.12), head: [0.04, 0.06, 0.62] }]));
      own.visible = b > 0.9; show(book, b * 1.05); pencil.visible = c < 0.5 && b < 0.1; put(office, HOME[0], F, HOME[1], 0.95 * c);
      ticks.place((o, i) => { o.position.set(DESK[0] - 0.475 + (i < 6 ? 0.075 : 0.525), T + 0.02, 0.86 - 0.62 + 0.1 + (i % 6) * 0.09); o.rotation.x = -Math.PI / 2; o.scale.setScalar(clamp(done - i)); });
      // The others have lunch. Two of them come over in the third choice.
      strike(pal, time, () => sip(beat)); put(pal, seatA[0], F, seatA[1], seatA[2]);
      boss.position.y = mate.position.y = F;
      const nod = Math.max(0, Math.sin(time * 1.7)) * 0.1;
      strike(boss, c * 9 + (c ? time : 0), () => stroll(boss, toDesk, ease(c, 0.25, 1), [seatB[2], seated({ ...poses.talk, head: [0, 0, 0.3] })], [-1.5, seated({ armL: [0.5, 0.05, 0.95, 0.55], armR: [0.5, 0.05, 0.95, 0.55], back: [0.12], head: [0.06 + nod, 0.05, 0.1] })]));
      const hand = Math.sin(p * 90) * 0.05, rest = ease(p, 0.52, 0.62);
      strike(mate, c * 9 + (c ? p : 0), () => stroll(mate, toBoard, ease(c, 0.55, 1), [seatC[2], seated({ ...poses.sit, head: [0, 0, -0.35] })], [-1.5 + rest * 0.35, between({ armL: [0.1, 0.12, 0.25], armR: [1.85 - open * 0.45 + hand, 0.3 + hand, 0.3], head: [0, 0, -0.25] }, { ...poses.relaxed, head: [0.1, 0, 0.45] }, rest)]));
      marker.visible = c > 0.9;
      plan.forEach((m, i) => { const t = [here * ease(p, 0.08, 0.16), soft, open][i]; write(m, t); m.visible = t > 0.03; });
      door.rotation.y = open * 1.75;
      // The lamp over the desk goes from white to soft.
      shade.position.set(...LAMP); tube.position.set(LAMP[0], LAMP[1] - 0.12, LAMP[2]);
      ((tube as THREE.Mesh).material as THREE.MeshLambertMaterial).emissive.set("#ffffff").lerp(warm.set("#b57a35"), soft);
      lamp.set(0, LAMP[0], LAMP[1] - 0.2, LAMP[2] + 0.1, mix(0.75, 0.3, soft), mix(1.1, 0.6, soft), soft > 0.5 ? GLOW : "#ffffff"); lamp.set(1, -0.35, F + 1.3, -4, open, 1.1, GLOW);
      light.lamp = { at: [self.position.x + 0.5, F + 2.6, self.position.z + 1.5], power: mix(8, 5, soft), color: c > 0.5 ? "#ffcf8a" : "#fff0d6" };
    },
  };
}
export const models: Models = { route, raters, disclose, ceo, dance };
