import * as THREE from "three";
import { C, each, again, ball, between, box, boxShape, bush, chair, clamp, confetti, crowdShapes, cut, ease, enter, fuse, gem, glows, group, join, lamppost, many, mix, noise, paint, polygon, poses, range, rider, rod, sign, size, slab, solid, tree, turn, walker, walking, wood, type Backdrop, type Making, type Model, type Models, type Hair, type Pose, type V3 } from "./kit";

const BRICK = "#b5674a", OAK = "#a8763b", TAN = "#b98a52", CREAM = "#f3e9d0", LAKE = "#2d7a86", SKY = "#cfe6e2", LEAF = "#5f8f63", INK = "#174a73", STONE = "#a9b5ab", TAU = Math.PI * 2;
const bright = [C.teal, C.gold, BRICK, C.paper, C.pine, C.honey, C.navy, C.mint, C.olive, LAKE];
type Thing = THREE.Object3D;
type Points = [number, number][];
const all = (...on: Thing[]) => group([0, 0, 0], ...on);
const both = (make: (side: number) => Thing) => all(make(1), make(-1));
const put = <T extends Thing>(o: T, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const still = <T extends Thing>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const shapeOf = (g: Thing) => (g.children[0] as THREE.Mesh).geometry;
/** A plain block, a disc that faces the reader, a bar from left to right and a flat shape. */
const B = (w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, r = 0) => box(w, h, d, color, [x, y, z], r);
const disc = (r: number, d: number, color: string, x = 0, y = 0, z = 0) => solid(new THREE.CylinderGeometry(r, r, d, 20).rotateX(Math.PI / 2), color, [x, y, z]);
const bar = (long: number, color: string, x: number, y: number, z: number, r = 0.05) => solid(new THREE.CylinderGeometry(r, r, long, 8).rotateZ(Math.PI / 2), color, [x, y, z]);
const shape = (points: Points, color: string, x = 0, y = 0, z = 0, d = 0.05) => cut(polygon(points), d, color, [x, y, z], 0);
const mirror = (points: Points): Points => [...points, ...points.filter(([x]) => x).map(([x, y]): [number, number] => [-x, y]).reverse()];
const lathe = (points: Points, sides: number) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);
const HEART = range(26).map((i): [number, number] => { const a = (i / 26) * TAU; return [0.5 * Math.sin(a) ** 3, 0.42 * Math.cos(a) - 0.18 * Math.cos(2 * a) - 0.06 * Math.cos(3 * a)]; });
const TEE = mirror([[0.13, 0], [0.13, 0.22], [0.2, 0.17], [0.28, 0.27], [0.12, 0.4], [0, 0.35]]);
const heart = (color: string, x: number, y: number, z: number, s = 1) => size(put(again(`heart${color}`, () => shape(HEART, color)), x, y, z), s);
/** Someone in one drawing, for the back of a crowd. */
const extra = (top: string, i: number, h: number, hair: Hair, pose: Pose) => { const parts = crowdShapes("stand", { hair, pose }); return size(all(solid(parts.top, top), solid(parts.legs, C.navy), solid(parts.skin, wood(i)), solid(parts.hair, hair === "short" ? "#4a2f1c" : "#2a1a12"), turn(group([0, 1.06, 0], both((s) => ball(0.017, "#1c1714", [s * 0.052, 0.172, 0.14]))), 0, pose.head?.[0])), h); };
const hooray: Pose = { armL: [0.1, 2.5, 0.2], armR: [0.1, 2.5, 0.2], head: [-0.2] };

/* ---- Clothes ---- */
type Tone = string | ((col: number, row: number) => string);
/** Cloth through rings of height, half width, half depth, ripple, x and z. A tone can color each little square. */
function cloth(rings: number[][], tone: Tone, n = 22, rows = 12, waves = 2.6, seed = 0) {
  const g = new THREE.PlaneGeometry(1, 1, n, rows), at = g.attributes.position, order = g.index!.array, inks: Record<string, number[]> = {};
  for (let i = 0; i < at.count; i++) {
    const j = Math.floor(i / (n + 1)), a = -((i % (n + 1)) / n) * TAU, k = (j / rows) * (rings.length - 1.001), f = Math.floor(k), u = Math.cos(a), v = Math.sin(a), ring = (m: number) => mix(rings[f][m] ?? 0, rings[f + 1][m] ?? 0, k - f);
    at.setXYZ(i, ring(4) + ring(1) * u, ring(0), ring(5) + ring(2) * Math.sign(v) * Math.abs(v) ** 0.7 + ring(3) * Math.sin(u * waves * Math.PI + seed * 2 + j * 0.12));
  }
  g.computeVertexNormals();
  if (typeof tone === "string") return all(solid(g, tone));
  for (let q = 0; q < n * rows; q++) { const ink = inks[tone(q % n, Math.floor(q / n))] ??= []; for (let k = q * 6; k < q * 6 + 6; k++) ink.push(order[k]); }
  return all(...Object.entries(inks).map(([ink, index]) => solid(Object.assign(new THREE.BufferGeometry(), { attributes: g.attributes }).setIndex(index), ink)));
}
const stripes = (a: string, b: string): Tone => (_, row) => (row % 3 ? a : b);
const checks = (a: string, b: string, cross: string): Tone => (col, row) => (row % 2 ? (col % 2 ? cross : a) : col % 2 ? a : b);
const dots = (a: string, b: string): Tone => (col, row) => (row % 2 && (col + row) % 4 === 0 ? b : a);
const top = (tone: Tone, trim: string, seed = 0, long = 0.6, tip = 0.6, rings = [[0, 0.24, 0.1], [-0.26, 0.64, 0.17], [-0.7, 0.62, 0.19], [-1.5, 0.6, 0.18, 0.04], [-2.4, 0.65, 0.18, 0.07]], waves = 2.6) => {
  const neck = turn(solid(new THREE.TorusGeometry(0.25, 0.045, 6, 16), trim, [0, -0.1, 0.02]), 0, 1.9); neck.scale.y = 0.55;
  const sleeve = cloth([[0.1, 0.12, 0.1], [-0.08, 0.2, 0.15], [-long, 0.23, 0.14, 0.02]], tone, 10, long > 1 ? 9 : 5);
  return all(cloth(rings, tone, 18, 12, waves, seed), neck, both((s) => turn(group([s * 0.56, -0.28, 0], sleeve.clone()), 0, 0, s * tip)));
};
const dress = (tone: Tone, trim: string, seed = 0) => all(top(tone, trim, seed, 0.34, 0.75, [[0, 0.22, 0.1], [-0.24, 0.5, 0.15], [-0.7, 0.46, 0.18], [-1.2, 0.36, 0.15], [-2.2, 0.68, 0.2, 0.09], [-3.2, 0.94, 0.24, 0.13]], 4), cloth([[-1.13, 0.41, 0.19], [-1.29, 0.41, 0.19]], trim, 18, 1));
/** A shirt with a collar, buttons, a pocket and sleeves of any length. */
const buttoned = (tone: Tone, trim: string, button: string, long = 0.6, seed = 0) => all(top(tone, trim, seed, long, long > 1 ? 0.16 : 0.6), both((s) => shape([[0, -0.28], [s * 0.34, -0.42], [s * 0.3, 0], [s * 0.18, 0.02]], trim, 0, 0, 0.21)), B(0.13, 2, 0.03, trim, 0, -2.34, 0.215), ...range(4).map((i) => disc(0.036, 0.03, button, 0, -0.62 - i * 0.44, 0.245)), B(0.3, 0.3, 0.03, trim, 0.33, -1.08, 0.19));
const hanger = (color: string, thick = 0.028) => again(`hanger${color}${thick}`, () => all(shape(mirror([[0.6, -0.3], [0.6, -0.24], [0, 0.08]]), color), turn(solid(new THREE.TorusGeometry(0.15, thick, 6, 14, 4.4), color, [0, 0.27, 0]), 0, 0, -1.3)));
/** Clothes on a hanger that hooks over the top of the group. */
const hung = (thing: Thing, s = 1) => fuse(all(size(group([0, 0.083 - 0.42 * s, 0], hanger(C.navy), thing), s)));
/** The secondhand clothes on both rails. */
const garment = (i: number) => again(`garment${i}`, () => hung([() => top(stripes(C.gold, C.honey), C.navy, 4), () => dress(C.teal, C.paper, 5), () => buttoned(checks(C.olive, "#a59f4a", "#6f6b2b"), C.olive, C.paper, 1.7, 3), () => top(stripes(C.paper, C.navy), C.navy, 6),
  () => dress(dots(C.paper, C.gold), C.gold, 2), () => dress(checks(C.gold, C.honey, TAN), BRICK, 7), () => buttoned(C.mint, C.paper, C.navy, 0.6, 8), () => top(C.teal, C.navy, 1)][i](), 0.8));

/* ---- Things a thrift shop has ---- */
const books = (n: number, x: number, seed = 0) => group([x, 0, 0], ...range(n).map((i) => B(0.12, 0.42 + noise(i, seed) * 0.18, 0.42, bright[Math.floor(noise(i, seed + 3) * 10)], i * 0.135)));
const lamp = (color: string, x: number, h = 0.9) => group([x, 0, 0], rod(0.05, 0.2, 0.1, C.navy), rod(0.03, 0.03, h * 0.6, C.gold), rod(0.17, 0.33, h * 0.42, color, [0, h * 0.56, 0], 18));
const pot = (color: string, x: number) => solid(lathe([[0, 0], [0.15, 0], [0.24, 0.16], [0.23, 0.3], [0.1, 0.46], [0.14, 0.56], [0, 0.56]], 14), color, [x, 0, 0]);
const shoes = (color: string, x: number, y = 0, z = 0) => group([x, y, z], ...[-0.13, 0.13].map((k) => all(B(0.17, 0.09, 0.46, color, k, 0.03, 0, 0.04), B(0.17, 0.17, 0.22, color, k, 0.05, -0.12, 0.06), B(0.18, 0.04, 0.48, C.paper, k))));
const trunk = (color: string, x: number, y = 0, w = 1) => group([x, y, 0], B(w, w * 0.6, 0.36, color, 0, 0, 0, 0.07), both((s) => B(0.08, w * 0.62, 0.38, OAK, s * w * 0.3)), B(0.26, 0.07, 0.07, OAK, 0, w * 0.6));
const shelf = (w: number, x: number, y: number, z: number, ...on: Thing[]) => group([x, y, z], B(w, 0.1, 0.6, OAK, 0, -0.1), ...on);
const picture = (w: number, h: number, sky: string, hill: string, x: number, y: number, z: number) => group([x, y, z], B(w, h, 0.07, OAK), B(w - 0.16, h - 0.16, 0.05, sky, 0, 0.08, 0.03), shape([[-0.4, 0], [0.4, 0], [0.4, 0.2], [0.1, 0.45], [-0.2, 0.2], [-0.4, 0.3]].map(([a, b]) => [a * (w - 0.16) * 1.25, b * h]), hill, 0, 0.08, 0.05, 0.02), disc(0.1, 0.02, C.paper, w * 0.24, h * 0.75, 0.07));
const desk = (x: number, y: number, z: number, ry: number) => put(all(B(1.75, 1.1, 0.8, C.pine, 0, 0, 0, 0.03), B(1.95, 0.1, 1, OAK, 0, 1.1, 0, 0.03), ...range(3).map((i) => B(0.46, 0.85, 0.04, "#246b62", -0.55 + i * 0.55, 0.14, 0.4)),
  put(size(all(B(1, 0.34, 0.8, C.navy, 0, 0, 0, 0.05), turn(B(0.86, 0.42, 0.34, C.teal, 0, 0.3, -0.1, 0.05), 0, -0.3), B(0.5, 0.26, 0.1, C.navy, 0, 0.76, -0.26), ...range(9).map((i) => B(0.12, 0.05, 0.08, i % 4 ? C.paper : C.gold, -0.2 + (i % 3) * 0.2, 0.36 + Math.floor(i / 3) * 0.1, 0.14 - Math.floor(i / 3) * 0.035))), 0.72), -0.45, 1.2, 0, 0.2)), x, y, z, ry);
const rail = (half: number, y: number, z: number) => all(both((s) => all(rod(0.06, 0.06, y, C.navy, [s * half, 0.1, z]), ball(0.12, C.gold, [s * half, y + 0.05, z]), B(0.16, 0.12, 1.5, C.navy, s * half, 0.1, z))), bar(half * 2, C.navy, 0, y, z));

/** A navy suit with its shirt, tie and trousers. */
const navySuit = () => all(cloth([[0, 0.3, 0.14], [-0.2, 0.74, 0.22], [-0.45, 0.84, 0.27], [-1.4, 0.74, 0.27], [-2.6, 0.86, 0.26, 0.03]], C.navy, 24, 10),
  shape(mirror([[0.24, 0], [0.06, -1.4]]), C.paper, 0, 0, 0.27), shape(mirror([[0.08, -0.12], [0.06, -0.27], [0.13, -1], [0, -1.2]]), C.gold, 0, 0, 0.32), ...[1.6, 2].map((y) => disc(0.05, 0.05, C.gold, 0.04, -y, 0.28)), shape([[-0.15, 0], [0.15, 0], [0.13, 0.12], [0, 0.05], [-0.13, 0.1]], C.teal, 0.5, -0.9, 0.25),
  both((s) => all(turn(group([s * 0.72, -0.36, 0], cloth([[0.12, 0.08, 0.1], [0, 0.24, 0.2], [-0.9, 0.24, 0.2], [-1.95, 0.2, 0.17]], C.navy, 12, 6), B(0.36, 0.12, 0.3, C.paper, 0, -2.03, 0, 0.04)), 0, 0, s * 0.17), cloth([[-2, 0.24, 0.14, 0, s * 0.25], [-2.9, 0.2, 0.13, 0.03, s * 0.27]], INK, 12, 3),
    shape([[s * 0.2, 0], [s * 0.5, -0.5], [s * 0.34, -0.58], [s * 0.4, -0.74], [0, -1.5], [s * 0.05, -1.15]], INK, 0, 0, 0.3), shape([[0, -0.14], [s * 0.2, -0.32], [s * 0.26, 0.06], [s * 0.14, 0.08]], C.paper, 0, 0, 0.325), B(0.4, 0.13, 0.03, INK, s * 0.46, -2, 0.26))));

/* A finance suit joins a rail of secondhand clothes and pushes them aside. */
function* suit(): Making {
  const H = 2.4, RAIL = 3.8, Z = 0.75;
  // From the middle of the rail to its ends, left and right in turn.
  const clothes = yield* each(range(8), (i) => ({ i, side: i % 2 ? 1 : -1, far: (i >> 1) * 0.54, g: group([0, RAIL, Z], garment(i)) }));
  const one = all(hung(navySuit(), 0.92)), tags = many(new THREE.BoxGeometry(0.19, 0.28, 0.02).translate(0, -0.2, 0), 9, BRICK);
  yield;
  // Each piece folds up on its own when the scene arrives.
  const shop = yield* each([
    () => [B(10, 6.5, 0.2, CREAM, 0, 0, -3.65), B(10, 1.5, 0.1, C.teal, 0, 0, -3.51), B(10, 0.1, 0.18, C.navy, 0, 1.5, -3.49), ...range(13).map((i) => B(0.05, 1.4, 0.05, LAKE, -4.7 + i * 0.78, 0.05, -3.44)), B(10.3, 0.2, 0.4, C.navy, 0, 6.5, -3.62, 0.04),
      B(0.24, 6.5, 3.6, CREAM, -5, 0, -1.75), B(0.4, 0.2, 3.7, C.navy, -5, 6.5, -1.6, 0.04), B(0.2, 4, 2.6, SKY, -4.96, 1.3, -1.7), ...[1.2, 3.3, 5.3].map((y) => B(0.3, 0.1, 2.8, C.navy, -4.93, y, -1.7)), ...[0, 1.35, 2.7].map((k) => B(0.27, 4.1, 0.1, C.navy, -4.93, 1.25, k - 3.05)),
      shelf(6.4, -0.9, 4.5, -3.2, lamp(BRICK, -2.75, 0.8), books(6, -2.2, 1), pot(C.teal, -1.05), trunk(C.navy, 0), trunk(BRICK, 0, 0.67, 0.75), books(8, 0.8, 4), rod(0.05, 0.2, 0.16, OAK, [2.15, 0, 0]), ball(0.31, LAKE, [2.15, 0.45, 0]), pot(C.paper, 2.75)),
      shelf(2.3, -3.5, 5.45, -3.2, shoes(BRICK, -0.75), pot(C.gold, -0.15), books(5, 0.3, 7)), picture(0.9, 0.7, C.mint, C.navy, -1.75, 5.3, -3.5), picture(1.25, 0.9, C.honey, C.pine, 1.15, 5.2, -3.5), picture(0.9, 1.25, C.sand, LAKE, 2.75, 4.7, -3.5)],
    // Where people try things on.
    () => [group([3.93, 0, -2.6], both((s) => B(0.12, 4.1, 1.7, OAK, s)), bar(2, C.navy, 0, 3.95, 0.72), B(2.1, 0.14, 1.8, C.navy, 0, 4.1), cloth([[3.88, 0.94, 0.05, 0.05], [0.2, 0.94, 0.05, 0.1]], (col) => (col % 4 < 2 ? BRICK : "#a35a40"), 40, 3, 7).translateZ(0.72), group([0, 4.24, 0], lamp(C.gold, 0.4), trunk(C.teal, -0.35, 0, 0.8)))],
    () => [rail(3.45, RAIL - 0.16, Z), bar(6.9, C.navy, 0, 0.4, Z, 0.035), ...range(4).map((i) => shoes(bright[(i * 5 + 1) % 8], [-2.5, -1.6, 1.35, 2.2][i], 0.03, 1.1))],
    () => [desk(-3.95, 0, 2.55, 0), ...range(3).map((i) => B(0.7 - i * 0.05, 0.12, 0.6, bright[i * 3], -3.4, 1.21 + i * 0.125, 2.55, 0.05))]], (list, i) => enter(fuse(group([0, 0.16, 0], ...list())), "stands", i * 0.1));
  const boards = fuse(all(slab(10.4, 7.8, C.navy, [0, 0, 0], 0.1), ...range(13).map((i) => B(0.77, 0.06, 7.5, [TAN, "#b08047", "#c0925a"][Math.floor(noise(i, 3) * 3)], -4.74 + i * 0.79, 0.1)), B(6.3, 0.03, 2.5, C.paper, 0, 0.16, 1.05), B(6, 0.045, 2.2, LAKE, 0, 0.16, 1.05)));
  yield;

  const man = walker(C.paper, C.sand, H, { hair: "short", tint: "#8d8579", legs: INK, seed: 11 });
  yield;
  man.add(still(shape(mirror([[0.022, 1.035], [0.034, 0.74], [0, 0.7]]), C.gold, 0, 0, 0.14, 0.015)));
  const reach: Pose = { armL: [2.5, 0.05, 0.12], armR: [0.3, 0.25, 0.5, 0.3], head: [-0.15] }, folding: Pose = { armL: [0.75, 0.1, 0.75, 0.35], armR: [0.75, 0.1, 0.75, 0.35], head: [0.3] };
  const clerk = put(walker(BRICK, wood(2), H, { hair: "bun", seed: 5 }), -3.85, 0.18, 1.72, 0.45);
  const at = new THREE.Vector3();
  const root = all(boards, ...shop, ...clothes.map(({ g }) => g), one, clerk, enter(man, "stands", 0.45), enter(still(tags), "whole", 0.5));
  yield;
  return {
    root,
    views: [{ eye: [-6.5, 5.8, 23.6], at: [0, 3.05, 0.2] }, { eye: [3.4, 5.6, 23.6], at: [0, 3.05, 0.2] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-15, -7, p), mix(11, 17, p), mix(9, 13, p)]; light.warm = "#ffeccb";
      // Walk in, hang it up, step back and look.
      const come = ease(p, 0.02, 0.3), back = ease(p, 0.5, 0.68), hang = ease(p, 0.29, 0.46), x = 4.35 - 1.9 * come;
      put(man, x + 0.75 * back, 0.18, 2.7, mix(mix(-1.45, -1.85, hang), -0.62, back));
      man.pose(between(between(walking(x / 2.6, Math.min(1, 6 * come * (1 - come) + 4 * back * (1 - back)), reach), reach, hang), poses.hips, ease(p, 0.48, 0.64)));
      const swing = (from: number, much: number, rate: number) => (p < from ? 0 : much * Math.exp((from - p) * 8) * Math.sin((p - from) * rate));
      one.position.set(mix(x - 1, 0, hang), RAIL + Math.sin(hang * Math.PI) * 0.22, mix(2.95, Z, hang));
      one.rotation.set(0, mix(-0.6, 0.06, hang), Math.sin(come * 9) * 0.05 * (1 - hang) + swing(0.42, 0.12, 46) + Math.sin(time * 0.9) * 0.006);
      for (const { g, i, side, far } of clothes) {
        const wait = 0.3 + far * 0.045, push = ease(p, wait, wait + 0.09);
        g.position.x = side * mix(0.42 + far * 1.6, 1.42 + far, push);
        g.rotation.set(0, side, side * (far * 0.12 - 0.5) * push * (1 - push) + swing(wait + 0.06, side * (0.17 - far * 0.04), 40 + i * 1.7) + Math.sin(time * 0.8 + i * 1.3) * 0.008);
      }
      tags.place((o, i) => {
        const g = clothes[i]?.g ?? one;
        o.position.copy(at.set(i < 8 ? (i % 2 ? -0.28 : 0.28) : -0.92, i < 8 ? -0.72 : -2, 0.22).applyEuler(g.rotation).add(g.position)); o.rotation.set(0, g.rotation.y, g.rotation.z * -1.8 + Math.sin(time * 1.4 + i * 2) * 0.05);
      });
      // A welcome from the desk.
      clerk.pose(between(folding, { ...folding, armR: [0.1, 2.5, 0.5 + Math.sin(time * 2.6) * 0.2, -1.57], head: [0, 0, 0.25] }, ease(p, 0.46, 0.56)));
    },
  };
}

/* One gold shirt on a turning stage: into the bin, onto the rail and up over the people it pays for. */
function* shirt(): Making {
  const THIRD = TAU / 3, H = 2.4;
  const star = all(hung(all(buttoned(C.gold, C.honey, C.paper, 0.6, 2), B(0.3, 0.42, 0.03, C.paper, -0.5, -1.6, 0.24)), 1.06));
  yield;
  // Each third of the stage has a floor and two painted walls that meet in the middle.
  const wall = (side: number, color: string, ...on: Thing[]) => turn(group([side * -0.02, 0.2, 0.035], cut((s) => { s.moveTo(0, 0); s.lineTo(side * 4.7, 0); s.lineTo(side * 4.7, 1.1); s.bezierCurveTo(side * 3.3, 1.1, side * 3.7, 5.7, side * 1.9, 5.7); s.lineTo(0, 5.7); }, 0.05, color, [0, 0, 0], 0), ...on), side * -Math.PI / 6);
  const floor = fuse(all(...["#7d9a8c", TAN, C.mint].map((color, k) => solid(new THREE.CylinderGeometry(4.95, 4.95, 0.08, 32, 1, false, (k - 0.5) * THIRD, THIRD), color, [0, 0.16, 0]))));
  const wheel = (x: number, z: number) => [disc(0.28, 0.16, C.deep, x, 0.28, z), disc(0.12, 0.19, C.paper, x, 0.28, z)];
  const sets = yield* each([
    () => [wall(-1, BRICK, ...range(50).map((i) => B(0.4, 0.17, 0.03, i % 3 ? "#a35a40" : "#c4775a", -0.5 - Math.floor(noise(i, 2) * 5) * 0.48, 0.3 + Math.floor(noise(i) * 20) * 0.25, 0.04))), wall(1, SKY, shape([[0.1, 0], [0.1, 2.5], [1.2, 2.9], [2.6, 2], [4.6, 1], [4.6, 0]], "#7fb09a", 0, 0, 0.05), disc(0.42, 0.04, C.honey, 1.55, 4.5, 0.07)),
      // The bin, open at the top.
      group([-1, 0.2, 2.1], B(2.7, 2.6, 0.1, C.navy, 0, 0, 0.7), B(2.7, 3.2, 0.1, C.navy, 0, 0, -0.7), both((s) => B(0.1, 2.6, 1.4, C.navy, s * 1.3)), B(2.8, 0.13, 0.2, C.gold, 0, 2.55, 0.7), heart(C.teal, 0, 1.25, 0.75, 1.5)),
      // The truck that picks things up.
      put(size(all(B(2, 1.5, 1.2, C.paper, -0.45, 0.42, 0, 0.05), B(2.02, 0.2, 1.22, C.gold, -0.45, 0.62), heart(C.teal, -0.45, 1.36, 0.6), B(0.85, 1.05, 1.1, C.teal, 0.98, 0.32, 0, 0.12), B(0.5, 0.42, 1.12, SKY, 1.02, 0.84), B(0.06, 0.4, 0.86, SKY, 1.39, 0.86), B(3, 0.14, 1.05, C.deep, 0, 0.28), both((s) => all(ball(0.08, C.paper, [1.41, 0.5, s * 0.36]), ...wheel(-0.95, s * 0.56), ...wheel(0.9, s * 0.56)))), 1.1), 2.35, 0.2, 2.25, -0.52),
      put(tree(LEAF, 1.7), -3.35, 0.2, 2.5), B(0.8, 0.5, 0.65, TAN, -2.6, 0.2, 3.55), group([-2.6, 0.5, 3.55], pot(C.teal, 0.15), lamp(BRICK, -0.16, 0.75)), B(0.7, 0.42, 0.55, TAN, -1.7, 0.2, 3.95)],
    () => [...range(9).map((i) => B(0.03, 0.01, 4.4, "#8f6336", -2.4 + i * 0.6, 0.2, 2.6)), wall(-1, CREAM, B(4.6, 1, 0.05, C.teal, -2.36, 0, 0.05), shelf(2.4, -1.4, 4.58, 0.35, lamp(BRICK, -0.9), books(7, -0.5, 2), pot(C.gold, 0.7))), wall(1, CREAM, B(4.6, 1, 0.05, C.teal, 2.35, 0, 0.05), B(1.2, 2.5, 0.08, OAK, 2.75, 0.5, 0.08), B(1, 2.3, 0.06, SKY, 2.75, 0.6, 0.11), picture(1, 0.8, C.honey, C.pine, 1.1, 4.3, 0.06)),
      rail(2.3, 4.2, 2.2), ...[7, 3, 1, 6].map((i, k) => put(garment(i), [-1.85, -1.4, 1.85, 1.4][k], 4.2, 2.2, k < 2 ? -1 : 1)), desk(-3, 0.2, 3.1, 0.5)],
    () => [...[-1, 1].map((s) => wall(s, C.pine, ...range(6).map((i) => heart(i % 2 ? C.teal : "#246b62", s * (0.75 + (i % 3) * 0.85 + (i > 2 ? 0.4 : 0)), i > 2 ? 3 : 4.4, 0.05, 0.75)))),
      solid(new THREE.CylinderGeometry(3, 3, 0.4, 30, 1, false, -0.95, 1.9), C.honey, [0, 0.4, 0]), rod(1.5, 1.55, 0.2, C.paper, [0, 0.2, 3.45], 40), rod(0.05, 0.05, 5.8, OAK, [0, 0.6, 1.5]), bar(1.8, OAK, 0, 6.4, 1.5), both((s) => all(ball(0.08, C.gold, [s * 0.9, 6.4, 1.5]), put(extra(s > 0 ? C.teal : C.gold, s > 0 ? 5 : 12, H, s > 0 ? "bun" : "short", hooray), s * 0.72, 0.6, 1.05)))]], (make) => make());
  yield;
  const lid = turn(group([-1, 3.42, 1.4], B(2.7, 0.08, 1.5, C.gold, 0, 0, 0.72)), 0, -1.1);
  const giver = put(walker(C.pine, wood(3), H, { hair: "bun", seed: 4 }), 1.75, 0.2, 3.1, -0.85), buyer = walker(C.navy, wood(6), H, { hair: "curls", seed: 7, legs: "#8a7a5c" });
  yield;
  const fans = [walker(C.paper, wood(2), H, { hair: "short", seed: 2 }), walker(C.navy, wood(9), H, { hair: "curls", seed: 9 })], speaker = put(walker(C.olive, wood(1), H, { hair: "cap", seed: 12 }), 2.75, 0.2, 2.9, -0.8);
  yield;
  speaker.add(turn(group([0, 1.15, 0.17], fuse(all(rod(0.12, 0.035, 0.26, C.gold, [0, 0, 0], 16), rod(0.128, 0.128, 0.02, C.paper, [0, 0.25, 0], 16)))), 0, 1.5));
  const crews = [[lid, giver], [buyer], [...fans, speaker, put(rider(BRICK, wood(8), C.navy, H, { hair: "long", pose: { armL: [0.12, 2.5, 0.2], armR: [0.5, 0.2, 0.9, 0.3], head: [-0.15] } }), -2.75, 0.2, 2.85, -1.2)]];
  yield;
  const thirds = sets.map((set, k) => enter(turn(all(fuse(all(...set)), ...crews[k]), k * THIRD), "stands", 0.05 + k * 0.1));
  yield;
  const money = many(new THREE.CylinderGeometry(0.29, 0.29, 0.095, 20), 41, (i) => (i % 2 ? C.gold : C.honey));
  const at = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), HIGH = new THREE.Vector3(0, 6.4, 3.6), SHOP = new THREE.Vector3(0, 4.2, 2.2), POLE = new THREE.Vector3(0, 6.42, 1.5);
  const root = all(enter(rod(5.1, 5.2, 0.12, C.navy, [0, 0, 0], 72), "ground"), enter(floor, "ground"), ...thirds, enter(star, "drop", 0.4), enter(money, "whole"));
  yield;
  return {
    root,
    views: [{ eye: [-5.5, 6.6, 22], at: [0, 3.25, 0.6] }, { eye: [4.2, 6, 22], at: [0, 3.25, 0.6] }],
    alive: true,
    update({ p, step, time }) {
      const i = Math.min(Math.floor(step), 1), t = 1 - (1 - (step - i)) ** 0.72, angle = -(i + ease(t, 0.15, 0.7)) * THIRD, toss = ease(p, 0.12, 0.66), sold = clamp(1 - Math.abs(step - 1) * 5), land = clamp((t - 0.6) / 0.4);
      floor.rotation.y = angle;
      thirds.forEach((third, k) => { third.rotation.y = k * THIRD + angle; for (const one of crews[k]) one.visible = Math.cos(third.rotation.y) > -0.3; });
      // Tossed into the bin, then up and down again wherever it goes next.
      if (i) at.copy(SHOP); else at.set(mix(0.85, -1, toss), 3.9 + Math.sin(toss * 2.6) * 1.6 - toss * 0.1, mix(3.75, 2.1, toss));
      star.position.copy(at.lerp(HIGH, ease(t, 0.02, 0.4)).lerp(i ? POLE : SHOP, ease(t, 0.56, 0.86)));
      const twist = mix(i ? 0 : -0.5 * (1 - toss), -TAU, ease(t, 0.05, 0.42)), pull = ease(p, 0.2, 0.6) * sold;
      star.rotation.set(0, twist - pull * 0.22, Math.sin(time * 1.3) * 0.02 + Math.sin(toss * TAU) * 0.12 * (1 - Math.min(1, step)) + Math.sin(land * 15) * 0.12 * (1 - land) + pull * 0.05);
      // Coins cover it like sequins and then fall into stacks of 6, 11, 15 and 9.
      money.visible = i > 0 && t > 0.4;
      if (money.visible) money.place((o, n) => {
        const k = n < 6 ? 0 : n < 17 ? 1 : n < 32 ? 2 : 3, m = 40 - n, grow = ease(t, 0.4 + (n % 9) * 0.01, 0.5 + (n % 9) * 0.01), f = ease(t, 0.55 + n * 0.006, 0.73 + n * 0.006), arc = Math.sin(f * Math.PI);
        from.set(((m % 5) - 2) * 0.3, -0.6 - Math.floor(m / 5) * 0.24, 0.3).add(at); to.set(-0.9 + k * 0.6 + noise(n) * 0.03, 0.4 + (n - [0, 6, 17, 32][k]) * 0.1, 3.45);
        o.position.lerpVectors(from, to, f); o.position.y += arc * 0.7; o.position.z += arc * 1.1;
        o.rotation.set((1 - f) * Math.PI / 2 + arc * 5 * (noise(n, 4) - 0.3), 0, arc * 3 * (noise(n, 5) - 0.5)); o.scale.setScalar(grow * mix(0.55, 1, f));
      });
      lid.rotation.x = mix(-1.1, 0.42, i || ease(t, 0.3, 0.45));
      giver.pose(between({ armL: [1.55, 0.05, 0.45, 0.2], armR: [1.55, 0.05, 0.45, 0.2] }, { armL: [2.4, -0.2, 0.15], armR: [2.25, -0.1, 0.2], head: [-0.4] }, ease(p, 0.1, 0.32)));
      const come = i || ease(p, 0.02, 0.4); put(buyer, mix(3.4, 1.75, come), 0.2, mix(3.4, 3.1, come), -0.95);
      buyer.pose(between(between(walking((1 - come) * 0.6, 4 * come * (1 - come)), { armR: [1.75, -0.12, 0.35, 0.2], armL: [0.3, 0.15, 0.9, 0.5], head: [-0.22] }, come), hooray, i * ease(t, 0.02, 0.14)));
      const cheer = (n: number): Pose => ({ armL: [0.1, 2.5 + Math.sin(time * 3 + n) * 0.15, 0.2], armR: [0.1, 2.5 - Math.sin(time * 3 + n) * 0.15, 0.2], head: [-0.15] });
      fans.forEach((fan, n) => { put(fan, n ? 1.6 : -1.6, 0.6 + Math.abs(Math.sin(time * 2.2 + n * 1.3)) * 0.16, 1.8); fan.pose(cheer(n)); });
      speaker.pose({ ...cheer(2), armR: [1.35, 0.1, 1.25, 0.35] });
    },
  };
}

/* Arc's stores at nightfall. The town fills as the years go by and the first shop is always gold. */
const counts = [1, 17, 22, 30, 37, 40];
/** Shapes on the roofs instead of names: a hanger, a shirt, a lamp and a heart. */
const signs = [[], TEE, mirror([[0.1, 0], [0.1, 0.05], [0.03, 0.05], [0.03, 0.16], [0.21, 0.16], [0.11, 0.4]]), HEART.map(([x, y]) => [x * 0.45, y * 0.45 + 0.2])] as Points[];
const gables = [[[0.5, 0], [0.5, 0.14]], [[0.5, 0], [0.5, 0.1], [0.28, 0.1], [0.28, 0.22]], [[0.5, 0], [0.5, 0.08], [0, 0.26]], [[0.5, 0], [0.5, 0.1], [0.3, 0.1], [0.24, 0.26], [0.1, 0.36]]] as Points[];
function* stores(): Making {
  const shop = (k: number, wall: string, trim: string, stripe: string, sign: string, ...more: Thing[]) => shapeOf(fuse(all(
    B(1.06, 0.05, 0.92, STONE, 0, 0, 0.03), B(1, 0.72, 0.76, wall, 0, 0.05), shape(mirror(gables[k]), wall, 0, 0.77, 0.34, 0.08), B(0.98, 0.03, 0.66, trim, 0, 0.77, -0.04), B(1.06, 0.045, 0.12, trim, 0, 0.75, 0.35), both((s) => B(0.05, 0.2, 0.7, trim, s * 0.48, 0.77)), B(0.2, 0.13, 0.2, STONE, 0.24, 0.8, -0.2),
    B(0.56, 0.5, 0.03, trim, -0.18, 0.13, 0.385), B(0.6, 0.05, 0.1, C.paper, -0.18, 0.1, 0.42), B(0.28, 0.54, 0.03, trim, 0.3, 0.05, 0.385), B(0.2, 0.2, 0.02, stripe, 0.3, 0.08, 0.402),
    // What is in the window.
    solid(new THREE.ConeGeometry(0.075, 0.24, 7), stripe, [-0.33, 0.3, 0.43]), B(0.02, 0.36, 0.025, trim, -0.18, 0.17, 0.425), ...range(3).map((i) => B(0.12 - i * 0.025, 0.05, 0.03, bright[k + i * 3], -0.05, 0.17 + i * 0.055, 0.43)),
    ...range(5).flatMap((i) => [turn(B(0.2, 0.025, 0.24, i % 2 ? C.paper : stripe, -0.4 + i * 0.2, 0.655, 0.47), 0, 0.42), B(0.2, 0.05, 0.015, i % 2 ? C.paper : stripe, -0.4 + i * 0.2, 0.565, 0.577)]),
    put(k ? shape(signs[k], sign) : size(hanger(sign, 0.045), more.length ? 0.75 : 0.5), 0, k ? 0.92 : more.length ? 1.12 : 1.05, 0.2), solid(gem(0.1, 0), LEAF, [0.5, 0.15, 0.47]), ...more)));
  // The first shop is in the front row beside the avenue and the rest spread out from it.
  const lots = range(40).map((i) => { const c = i % 8, r = i >> 3; return { x: (c - 3.5) * 1.18 + (c < 4 ? -0.36 : 0.36), z: 3.05 - r * 1.62, k: i === 3 ? 0 : 1 + ((c + r * 2 + (c > 3 ? 3 : 0)) % 4), n: 0 }; }), away = (o: { x: number; z: number }) => Math.hypot(o.x + 0.95, (o.z - 3.05) * 1.25);
  lots.sort((a, b) => away(a) - away(b));
  const total = [0, 0, 0, 0, 0]; for (const lot of lots) lot.n = total[lot.k]++;
  const white = "#ffffff", keeper = (x: number, ry: number, color: string, i: number) => put(extra(color, i, 0.33, "short", { armL: [0.1, 2.4, 0.3], armR: [0.3, 0.2, 0.9] }), x, 0.05, 0.6, ry);
  const kinds = yield* each([[C.gold, OAK, C.paper, C.honey], [C.paper, C.pine, C.teal, C.gold], [BRICK, C.navy, C.honey, C.paper], [C.mint, LAKE, BRICK, C.gold], [C.sand, C.navy, LAKE, BRICK]], ([a, b, c, d], k) => many(k ? shop(k - 1, a, b, c, d) : shop(0, a, b, c, d, keeper(0.36, 0.2, C.teal, 4), keeper(-0.62, 0.9, BRICK, 6)), total[k], white));
  const panes = many(join([boxShape(0.5, 0.43, 0.02).translate(-0.18, 0.155, 0.405), boxShape(0.2, 0.24, 0.02).translate(0.3, 0.31, 0.405)]), 40, "#ffe3a1"), lit = panes.material as THREE.MeshLambertMaterial, gold = kinds[0].material as THREE.MeshLambertMaterial;
  lit.emissive.set("#ffc65c"); gold.emissive.set(C.gold);

  const cone = (r: number, h: number, color: string, x: number, y: number, z: number, spin: number) => turn(solid(new THREE.ConeGeometry(r, h, 6, 1, true).translate(0, h / 2, 0).toNonIndexed(), color, [x, y, z]), spin), cones = (...on: THREE.Mesh[]) => on.map((o) => { o.geometry.computeVertexNormals(); return o; });
  yield;
  const hills = fuse(all(...range(7).flatMap((i) => { const h = 2.2 + (i % 2) * 1.2 + noise(i, 3) * 0.5, x = i * 1.45 - 4.35, z = -0.5 - noise(i, 4) * 0.7; return cones(cone(1.8, h, i % 2 ? "#3d6f86" : "#34637c", x, 0, z, i), cone(0.65, h * 0.36, SKY, x, h * 0.655, z, i)); }),
    ...range(26).flatMap((i) => { const x = -4.9 + noise(i, 5) * 9.8, z = 1 - noise(i, 6) * 0.3, s = 0.9 + noise(i, 7) * 0.6; return cones(cone(0.24 * s, 0.5 * s, "#2c6353", x, 0, z, i), cone(0.18 * s, 0.42 * s, "#35705c", x, 0.3 * s, z, i)); }), B(10.6, 0.3, 1.2, "#2f6b5c", 0, -0.1, 0.5)));
  yield;
  // The ground comes in pieces, so the town can grow.
  const land = still(B(1, 0.12, 1, "#2b6a5c", 0, 0, 0, 0.02)), shapes = (...on: Thing[]) => shapeOf(fuse(all(...on))), leaf = (r: number, y: number) => solid(gem(r, 1), "#5f9a6c", [0, y, 0]);
  const roads = still(many(shapes(B(1, 0.02, 0.5, "#1d4257"), B(1, 0.035, 0.1, STONE, 0, 0, -0.3), both((s) => B(0.24, 0.008, 0.02, C.honey, s * 0.25, 0.018))), 50, white)), plots = still(many(boxShape(1, 0.012, 1), 45, (i) => (i < 40 ? "#357766" : STONE)));
  const posts = still(many(shapes(B(0.03, 0.62, 0.03, C.deep), solid(gem(0.05, 1), C.honey, [0, 0.66, 0])), 10, white)), trees = many(shapes(B(0.05, 0.16, 0.05, "#5b4027"), leaf(0.17, 0.29), leaf(0.11, 0.44)), 34, white);
  const cars = still(many(shapes(B(0.42, 0.1, 0.19, white, 0, 0.05), B(0.24, 0.1, 0.17, "#7fa3ad", 0, 0.15), both((s) => B(0.09, 0.08, 0.2, C.deep, s * 0.13, 0.01))), 10, (i) => bright[i]));
  const dust = still(many(gem(0.13, 1), 64, STONE)), moon = still(ball(0.62, paint("#fdf1cf", { emissive: "#ffe9b0", emissiveIntensity: 0.7 }))), shine = glows(92, "#ffc860", 0.5);
  yield;
  const o = new THREE.Object3D();
  let last = -1;
  const model: Model = {
    root: all(...[land, roads, plots].map((o) => enter(o, "whole", 0)), enter(hills, "stands", 0.05), ...[posts, trees, moon, cars, shine, dust].map((o) => enter(o, "whole", 0.3)), ...[still(panes), ...kinds].map((o) => enter(o, "drop", 0.2))),
    views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }],
    alive: true,
    update({ p, step, time, light }) {
      // Near the first shop, then back until the whole town fits.
      const era = Math.min(Math.floor(step), 4), t = 1 - (1 - (step - era)) ** 0.7, far = era ? 1 : ease(t, 0, 0.75), k = mix(0.42, 1, far), turned = p * 0.62 - 0.42, D = mix(11, 25.5, far), night = ease(p, 0.08, 0.55);
      const x0 = mix(-3.1, -5.5, far), x1 = mix(1.2, 5.5, far), z0 = mix(-0.35, -7.15, far), middle = (x0 + x1) / 2, sky = z0 + 1.55 * k, high = mix(1.25, 2.1, far), deep = mix(2, -0.9, far);
      model.views[0] = model.views[1] = { at: [middle, high, deep], eye: [Math.sin(turned) * D + middle, D * mix(0.31, 0.39, far) + high, Math.cos(turned) * D + deep] };
      light.sun = mix(0.95, 0.5, night); light.sky = mix(0.95, 0.74, night); light.warm = night > 0.5 ? "#c4d4ff" : "#ffd3a0"; light.cool = night > 0.5 ? "#bccff5" : "#f0e4e8"; light.from = [mix(-15, -8, night), mix(7, 15, night), 7];
      lit.emissiveIntensity = night * 1.1; gold.emissiveIntensity = night * 0.17; shine.power(night);
      moon.position.set(middle + 2.6 * k, mix(1.4, 5.4, ease(p, 0.05, 0.7)) * k, sky - 2.6 * k);
      const inside = (x: number, z: number) => ease(Math.min(x - x0, x1 - x, z - z0 - k) * 1.8);
      cars.place((c, i) => {
        const way = i % 2 ? 1 : -1, x = way * (((time * (0.42 + noise(i) * 0.3) + noise(i, 2) * 10.6) % 10.6) - 5.3), z = 4 - (i >> 1) * 1.62 + way * 0.12, s = inside(x, z);
        put(c, x, 0.135, z, way > 0 ? 0 : Math.PI).scale.setScalar(s); shine.set(50 + i, x + 0.3 * way, 0.24, z, 0.8 * s, 0.25 * s, C.paper);
      });
      if (step === last) return false;
      last = step;
      put(land, middle, 0, (4.45 + z0) / 2).scale.set(x1 - x0, 1, 4.45 - z0); put(hills, middle, 0.12, sky).scale.setScalar(k); moon.scale.setScalar(k);
      roads.place((c, i) => { const x = (i % 10) * 1.1 - 4.95, a = Math.max(x - 0.55, x0), b = Math.min(x + 0.55, x1), z = 4 - Math.floor(i / 10) * 1.62; put(c, (a + b) / 2, 0.115, z).scale.x = z - z0 > 1.3 * k ? Math.max(0, b - a) : 0; });
      plots.place((c, i) => { const { x, z } = lots[i] ?? { x: 0, z: 2.95 - (i - 40) * 1.62 }, s = inside(x, z); put(c, x, 0.115, z).scale.set(s * (i < 40 ? 1.06 : 0.44), 1, s); });
      trees.place((c, i) => { const row = i % 5, side = i % 2 ? 1 : -1, x = side * [0.36, 1.54, 3.9, 2.72][i >> 3 & 3], z = 2.7 - row * 1.62 + (i < 8 ? 0.3 : -0.26); put(c, x, 0.12, z, i).scale.setScalar(inside(x, z) * (0.85 + noise(i, 3) * 0.4)); });
      posts.place((c, i) => { const x = i % 2 ? 0.42 : -0.42, z = 3.58 - (i >> 1) * 1.62, s = inside(x, z); put(c, x, 0.12, z).scale.setScalar(s); shine.set(40 + i, x, 0.12 + 0.66 * s, z + 0.1, s, 0.42 * s, "#ffdc96"); });
      for (let i = 0; i < 32; i++) shine.set(60 + i, middle + (((i * 0.618) % 1) * 10.4 - 5.2) * k, (4.5 + noise(i, 9) * 3.4) * k, sky - 2.4 * k, 0.9, (0.06 + noise(i, 3) * 0.06) * k, C.paper);
      let puff = 0;
      const set = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, w: number, h = w) => { put(o, x, y, z).scale.set(w, h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; };
      lots.forEach(({ x, z, k: kind, n }, i) => {
        // Each drops from the sky in its turn, squashes a little and settles in a puff of dust.
        const from = counts[era], to = counts[era + 1], begin = era ? 0.07 : 0.3, turn = i < from ? 1 : i >= to ? 0 : clamp((t - begin - ((i - from) / (to - from)) * (0.62 - begin)) / 0.38), fall = clamp(turn / 0.55), land = clamp((turn - 0.55) / 0.45), squash = Math.sin(land * 7) * 0.2 * (1 - land), s = (i ? 1 : 1.12) * Math.min(1, turn * 8) || 1e-5;
        for (const [m, at] of [[kinds[kind], n], [panes, i]] as const) set(m, at, x, 0.12 + (1 - fall * fall) * 3.4, z, s * (1 + squash), s * (1 - squash));
        shine.set(i, x - 0.1, 0.34, z + 0.6, 0.65 * ease(turn, 0.6, 1), i ? 0.66 : 1);
        if (land > 0 && land < 1) for (let j = 0; j < 6 && puff < 64; j++) { const wide = 0.45 + land * 0.42; set(dust, puff++, x + Math.cos(j + i) * wide, 0.18 + land * 0.18, z + 0.1 + Math.sin(j + i) * wide * 0.8, Math.sin(Math.PI * land ** 0.6) * (0.5 + noise(j, i) * 0.5)); }
      });
      while (puff < 64) set(dust, puff++, 0, 0, 0, 1e-5);
    },
  };
  return model;
}

/** A plate with words on it. */
function plate(text: string, h: number, back: string, x: number, y: number, z: number) {
  const s = sign(text, h, C.navy, back), w = s.geometry.parameters.width;
  return group([x, y, z], B(w + 0.08, h + 0.08, 0.08, back, 0, -0.04, 0, 0.02), new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.045), s.material[4]));
}
/* A closed shop, three jars of pay and everyone at home on a call. */
function* pay(): Making {
  const LAYER = 0.1, FOOT = 0.42, JAR = 1.55, H = 1.55, STOP = 1e-4, X = [0.1, 2.02, 3.98];
  const jars = ["Lewis", "Salaried", "Ambassadors"].map((name, i) => ({ n: 112 + i * 56, name: plate(name, 0.4, C.paper, X[i], 0.2, JAR + 1.02), level: plate(`${50 + i * 25}%`, 0.58, i > 1 ? C.gold : C.teal, X[i], 1.2 + i * 0.7, JAR + 0.86) }));
  yield;
  const glass = still(solid(join(X.map((x) => lathe([[0.7, 0], [0.82, 0.1], [0.82, 2.96], [0.66, 3.2], [0.66, 3.36]], 36).translate(x, 0.3, JAR))), paint("#ffffff", { transparent: true, opacity: 0.26, depthWrite: false })));
  glass.renderOrder = 1;
  // Each layer is one coin with seven around it.
  const heap = jars.flatMap(({ n }, j) => range(n).map((i) => ({ i, j, up: i >> 3, a: ((i % 8) / 7) * TAU + (i >> 3) * 0.45, r: i % 8 === 7 ? 0 : 0.51 })));
  const money = still(many(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), heap.length, (i) => [C.gold, C.honey, "#c8963c"][Math.floor(noise(i, 6) * 3)]));
  yield;

  // Three homes side by side. Their windows line up like the faces on a call.
  const floors = [4.86, 3.42], homes = X.map((x, i) => { const wall = [BRICK, C.honey, LAKE][i], roof = i === 1 ? BRICK : C.navy, tall = i === 1 ? 0.8 : 1.2; return group([x, 0.16, -1.1],
    cut((s) => { polygon([[-0.95, 0], [0.95, 0], [0.95, 6], [0, 6 + tall], [-0.95, 6]])(s); for (const y of floors) { const hole = new THREE.Path(); polygon([[-0.7, y], [-0.7, y + 1.1], [0.7, y + 1.1], [0.7, y]])(hole as THREE.Shape); s.holes.push(hole); } }, 0.12, wall, [0, 0, 0], 0),
    B(1.9, 6, 0.1, wall, 0, 0, -1.45), both((s) => all(B(0.1, 6, 1.4, wall, s * 0.9, 0, -0.75), turn(B(Math.hypot(1.2, tall), 0.12, 1.75, roof, s * 0.5, 5.9 + tall / 2, -0.65), 0, 0, -s * Math.atan2(tall, 1)))), B(0.3, 1.05, 0.3, CREAM, 0.55, 5.15 + tall, -0.9), B(0.36, 0.08, 0.36, C.navy, 0.55, 6.2 + tall, -0.9),
    ...floors.flatMap((y) => [both((s) => B(0.08, 1.2, 0.1, C.paper, s * 0.73, y - 0.05, 0.08)), B(1.54, 0.08, 0.1, C.paper, 0, y + 1.1, 0.08), B(1.62, 0.09, 0.26, C.paper, 0, y - 0.08, 0.14), B(1.7, 0.05, 1.3, OAK, 0, y - 0.2, -0.75), B(0.5, 0.32, 0.03, C.navy, 0, y + 0.02, -0.16), disc(0.035, 0.02, C.mint, 0, y + 0.19, -0.14)])); });
  yield;
  const callers = yield* each(range(6), (i) => still(put(walker(bright[(i * 7) % 10], wood([4, 1, 7, 9, 2, 12][i]), H, { hair: (["curls", "short", "bob", "bun", "short", "long"] as const)[i], seed: i }), X[i % 3], floors[i < 3 ? 0 : 1] - 0.96, -1.72)));
  const rooms = still(many(boxShape(1.62, 1.3, 0.04), 7, () => "#ffffff")); rooms.receiveShadow = false;
  rooms.place((o, i) => { if (i < 6) put(o, X[i % 3], floors[i < 3 ? 0 : 1] + 0.04, -2.46); else put(o, -3.62, 0.62, 0.36).scale.set(1.12, 1.52, 1); });

  const street = fuse(all(slab(10.5, 6.9, C.navy, [0, 0, 0.35], 0.12), B(10.3, 0.05, 6.7, "#c3cfc2", 0, 0.11, 0.35), ...range(9).map((i) => B(0.02, 0.01, 3.4, STONE, -4.4 + i * 1.1, 0.158, 2)), B(10.3, 0.012, 0.02, STONE, 0, 0.158, 2.3)));
  yield;
  const tall = put(tree(LEAF, 1), -2.35, 0.16, -2.5); tall.scale.set(2.2, 3, 2.2);
  // Each piece folds up on its own when the scene arrives.
  const pieces = yield* each<() => THREE.Object3D[], THREE.Object3D>([() => [group([-3.15, 0.16, -0.75], B(3.7, 4.05, 2.1, C.paper, 0, 0, -0.05), B(3.9, 0.26, 2.4, C.navy, 0, 4.05, 0, 0.04), B(3.5, 0.5, 0.1, C.pine, 0, 3.3, 1.02), shape(TEE, C.gold, 0, 3.35, 1.09), both((s) => heart(C.teal, s * 1.3, 3.55, 1.08, 0.24)), B(3.72, 0.4, 0.12, STONE, 0, 0, 1),
      ...range(9).map((k) => { const color = k % 2 ? C.paper : C.teal, x = k * 0.42 - 1.68; return all(turn(B(0.42, 0.05, 0.95, color, x, 2.62, 1.4), 0, 0.5), B(0.42, 0.14, 0.03, color, x, 2.27, 1.83)); }),
      ...[-1.46, 0.52, 1.7].map((x) => B(0.1, 2.2, 0.16, C.navy, x, 0.38, 1.05)), B(1.9, 0.1, 0.3, C.navy, -0.48, 0.34, 1.1), B(3.3, 0.2, 0.34, C.navy, 0.1, 2.42, 1.12),
      // A door with a mail slot and the letters that came through it.
      B(0.98, 2, 0.06, C.pine, 1.11, 0.38, 1.02), B(0.66, 0.8, 0.05, SKY, 1.11, 1.38, 1.04), B(0.5, 0.12, 0.05, C.gold, 1.11, 1, 1.05), ball(0.05, C.gold, [0.76, 1.1, 1.1]), turn(B(0.3, 0.2, 0.03, C.paper, 1.05, 1.02, 1.12), 0.1, 0.5), B(1, 0.03, 0.5, BRICK, 1.12, 0, 1.5), ...range(2).map((i) => turn(B(0.32, 0.02, 0.22, bright[5 - i * 2], 1 + i * 0.3, 0.035, 1.5 + i * 0.1), i - 0.5)))], () => [tall], ...homes.map((home) => () => [home]),
    () => [put(lamppost(2.7), -1.1, 0.16, 2.3), group([-4.15, 0.16, 2.35], rod(0.62, 0.62, 0.07, OAK, [0, 0.72, 0], 28), rod(0.05, 0.05, 0.72, C.navy), rod(0.32, 0.36, 0.05, C.navy)), group([-4.8, 0.16, 0.8], rod(0.24, 0.17, 0.34, BRICK), bush(LEAF, 1.1).translateY(0.3))],
    () => X.flatMap((x, i) => [rod(0.98, 1.02, 0.16, C.navy, [x, 0.16, JAR], 40), ...[1, 2, 3, 4].map((k) => turn(solid(new THREE.TorusGeometry(0.83, 0.011, 4, 10, 0.9), C.navy, [x, FOOT + k * 0.7 - 0.04, JAR]), 0, Math.PI / 2, 0.35)), solid(new THREE.TorusGeometry(0.67, 0.045, 6, 40).rotateX(Math.PI / 2), C.paper, [x, 3.66, JAR]), jars[i].name])], (list, i) => enter(fuse(all(...list())), "stands", i * 0.06));
  yield;
  const shutter = many(new THREE.BoxGeometry(1.92, 0.2, 0.07), 11, (i) => (i % 2 ? C.olive : "#9c964a")), closed = group([-3.62, 1.98, 0.58], plate("Closed", 0.48, C.gold, 0, -0.72, 0), both((s) => turn(B(0.02, 0.26, 0.02, C.navy, s * 0.5, -0.24), 0, 0, s * 0.15)));
  const seats = [BRICK, C.teal].map((color) => { const c = chair(color, 1.45); c.rotation.order = "YXZ"; return c; });
  const leaves = still(many(new THREE.OctahedronGeometry(0.07, 0).scale(1, 0.25, 0.6), 16, (i) => (i % 3 ? LEAF : C.honey))), shine = glows(8, "#ffd27a", 0.95), tint = new THREE.Color(), dark = new THREE.Color("#3a5566"), warm = new THREE.Color("#fff0c8");
  // Someone at a window has no need of legs, and the floor below has no room for them.
  const tucked: Pose = { legL: [2.9, 0, 2.9], legR: [2.9, 0, 2.9] };
  let last = -1;
  const root = all(street, ...pieces, ...seats, ...[...callers, rooms, shutter, closed, money, leaves, glass, shine].map((o) => enter(o, "whole", 0.4)), ...jars.map(({ level }) => enter(level, "grow", 0.3)));
  yield;
  return {
    root,
    views: [{ eye: [-6.2, 5.2, 23.8], at: [0, 3.3, 0.2] }, { eye: [4.2, 5, 23.8], at: [0, 3.35, 0.2] }],
    alive: true,
    update({ p, time, light }) {
      const dusk = ease(p, 0.15, 0.7), shut = ease(p, 0.04, 0.3);
      light.sun = mix(1, 0.74, dusk); light.sky = mix(1, 0.86, dusk); light.warm = dusk > 0.5 ? "#ffd9ae" : "#fff1da"; light.from = [mix(-7, -13, dusk), mix(17, 11, dusk), 12];
      callers.forEach((who, i) => {
        const wave = Math.sin(time * 2.6 + i * 1.7) * 0.28, on = ease(p, 0.16 + i * 0.06, 0.24 + i * 0.06), arm = (up: boolean, s: number): Pose["armL"] => (up ? [0.1, 2.4, 0.4 + wave * s, -1.57] : [0.35, 0.2, 1.2, 0.5]);
        rooms.setColorAt(i, tint.copy(dark).lerp(warm, on)); shine.set(i, X[i % 3], floors[i < 3 ? 0 : 1] + 0.7, -2.3, on * 0.5);
        who.pose(between({ ...poses.read, ...tucked }, { armL: arm(i % 2 < 1 || i === 1, 1), armR: arm(i % 2 > 0 || i === 4, -1), head: [0, wave * 0.3, 0.08], ...tucked }, ease(p, 0.24 + i * 0.06, 0.34 + i * 0.06)));
      });
      leaves.place((o, i) => { const t = (time * 0.07 + noise(i, 2)) % 1, a = noise(i) * TAU; o.position.set(-1.35 + Math.cos(a) * (0.5 + t * 0.4) + Math.sin(t * 9 + i) * 0.14, 0.2 + (1 - t) * (3.2 + noise(i, 3)), -1.1 + Math.sin(a) * 0.3 + t * 1.6); o.rotation.set(t * 9 + i, t * 7, t * 5); o.scale.setScalar(Math.min(1, t * 10, (1 - t) * 10)); });
      closed.rotation.z = 0.35 * Math.exp(Math.min(0, 0.3 - p) * 9) * Math.cos((p - 0.3) * 34) - 0.05; closed.scale.setScalar(ease(p, 0.24, 0.32) || STOP);
      shine.set(6, -1.1, 3, 2.3, 0.85 * ease(p, 0.35, 0.5), 0.75); shine.set(7, -3.6, 1.5, 0.75, 0.3 * (1 - shut), 1);
      if (p === last) return false;
      last = p;
      rooms.setColorAt(6, tint.copy(warm).lerp(dark, shut)); rooms.instanceColor!.needsUpdate = true;
      shutter.place((o, i) => { o.position.set(-3.62, Math.min(2.68, 0.64 + i * 0.2 + (1 - shut) * 2.3), 0.44); if (o.position.y > 2.67) o.scale.set(0.98, 0.4, 0.5); });
      // The chairs hop up onto the table for the night.
      seats.forEach((c, i) => { const t = ease(p, 0.08 + i * 0.08, 0.22 + i * 0.08), side = i ? 1 : -1; c.position.set(-4.15 + side * mix(0.78, 0.36, t), mix(0.16, 1.44, t) + Math.sin(t * Math.PI) * 0.6, mix(2.6, 2.35, t)); c.rotation.set(0, -side * Math.PI / 2, t * Math.PI); });
      money.place((o, n) => { const { i, j, up, a, r } = heap[n], t = clamp((ease(p, 0.02 + j * 0.06, 0.4 + j * 0.13) * (jars[j].n + 26) - i) / 26), f = t * t, tip = up > jars[j].n / 8 - 3 ? 0.05 : 0.26; o.position.set(X[j] + Math.cos(a) * r * f, mix(4.6, FOOT + up * LAYER, f), JAR + Math.sin(a) * r * f); o.rotation.set((noise(n, 2) - 0.5) * tip + (1 - f) * 5 * noise(n), 0, (noise(n, 3) - 0.5) * tip); o.scale.setScalar(t ? 1 : 0); });
      jars.forEach(({ level }, j) => { const t = clamp((p - 0.37 - j * 0.13) / 0.09); level.scale.setScalar(t ? 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2 : STOP); });
    },
  };
}

/* Graduates throw 23 caps, each for about a hundred degrees. */
function* caps(): Making {
  const H = 1.5, N = 23, FRONT = 3, inks = ["#2a1a12", "#3b2416", "#6b4426", "#1c1714", "#8f6234"];
  const orb = (r: number, x: number, y: number, z: number, color = "#ffffff", h = 5) => solid(new THREE.SphereGeometry(r, h * 1.5, h), color, [x, y, z]);
  // Seven in front, one of whom steps forward, and two rows of eight behind.
  const grads = range(N).map((i) => { const row = i < 7 ? 0 : i < 15 ? 1 : 2, u = i - [3, 10.5, 18.5][row], star = i === FRONT, x = u * 1.14; return { i, star, x, y: 0.3 + row * 0.5, z: 0.95 - row * 1.15, toX: star ? 0.15 : u * 1.26, toY: star ? 7.35 : 4.15 + row * 1.1 - 0.06 * u * u, wait: star ? 0.17 : 0.2 + noise(i) * 0.1, wear: star ? C.paper : [LAKE, BRICK, INK][row], h: H * (0.95 + noise(i, 9) * 0.1) }; });
  const gown = fuse(all(cloth([[1.05, 0.05, 0.045], [1.02, 0.12, 0.09], [0.96, 0.172, 0.135], [0.7, 0.18, 0.145], [0.4, 0.215, 0.17, 0.012], [0.07, 0.26, 0.2, 0.022]], "#ffffff", 18, 8, 3)));
  yield;
  const stole = fuse(both((s) => all(turn(B(0.062, 0.48, 0.02, C.gold, s * 0.075, 0.54, 0.155), 0, 0, s * 0.05), B(0.066, 0.05, 0.022, C.paper, s * 0.066, 0.585, 0.157), orb(0.06, s * 0.09, 0.04, 0.09, "#2a1f18"))));
  const face = fuse(all(rod(0.048, 0.055, 0.12, "#ffffff", [0, -0.03, 0], 10), orb(0.152, 0, 0.155, 0, "#ffffff", 9), orb(0.024, 0, 0.14, 0.155), both((s) => all(orb(0.028, s * 0.148, 0.15, 0), orb(0.017, s * 0.052, 0.172, 0.142, "#1c1714")))), 0);
  yield;
  const people = [many(shapeOf(gown), N, (i) => grads[i].wear), still(many(shapeOf(stole), N, "#ffffff"))], heads = still(many(shapeOf(face), N, (i) => wood(i + 3))), sleeve = (points: Points) => many(lathe(points, 8), N * 2, (i) => grads[i >> 1].wear);
  const arms = sleeve([[0, -0.23], [0.075, -0.225], [0.072, -0.1], [0.058, 0], [0, 0.055]]), hands = [sleeve([[0.06, -0.12], [0.112, -0.135], [0.085, -0.04], [0.066, 0.02], [0, 0.04]]), many(new THREE.SphereGeometry(0.045, 8, 6).translate(0, -0.17, 0), N * 2, (i) => wood((i >> 1) + 3))].map(still);
  const styles = yield* each(["short", "bob", "curls", "long"] as const, (hair, s) => { const who = grads.filter(({ i }) => +"01023001020310201302103"[i] === s); return { who, mop: still(many(crowdShapes("stand", { hair }, false).hair.translate(0, -1.06, 0), who.length, (k) => inks[Math.floor(noise(who[k].i, 6) * 5)])) }; });
  yield;
  const boards = [many(join([new THREE.CylinderGeometry(0.15, 0.158, 0.11, 18).translate(0, -0.045, 0), new THREE.BoxGeometry(0.5, 0.028, 0.5).rotateY(Math.PI / 4).translate(0, 0.02, 0)]), N, (i) => (i % 4 ? C.navy : C.paper)),
    still(many(join([new THREE.BoxGeometry(0.24, 0.014, 0.016).translate(0.12, 0.042, 0), new THREE.BoxGeometry(0.014, 0.14, 0.014).translate(0.238, -0.03, 0), new THREE.CylinderGeometry(0.012, 0.03, 0.12, 7).translate(0.238, -0.14, 0)]), N, C.gold))];
  const crowd = [...people, heads, arms, ...hands, ...styles.map(({ mop }) => mop), ...boards];

  const pole = (s: number) => group([s * 4.35, 0.12, -2.15], rod(0.06, 0.08, 6.3, C.navy), ball(0.13, C.gold, [0, 6.35, 0]), bar(1.5, C.navy, 0, 6.05, 0.1), cloth([[6.02, 0.62, 0.02, 0.02, 0, 0.12], [3.1, 0.6, 0.02, 0.08, 0, 0.12]], (_, row) => (row < 1 || row > 10 ? C.gold : s < 0 ? C.teal : BRICK), 26, 12, 1.6, s), shape(mirror([[0, -0.2], [0.42, 0], [0, 0.2]]), C.paper, 0, 4.75, 0.24, 0.03), shape(mirror([[0, -0.26], [0.24, -0.14], [0.24, -0.3], [0, -0.42]]), C.paper, 0, 4.75, 0.24, 0.03), put(tree("#6fae86", 2.3), s * -1.15, 0, -0.2));
  const snap: Pose = { armL: [1.5, 0.1, 1.3, 0.4], armR: [1.5, 0.1, 1.3, 0.4], head: [-0.2] };
  // Each piece folds up on its own when the scene arrives.
  const pieces = yield* each<() => THREE.Object3D[], THREE.Object3D>([() => range(3).flatMap((i) => [B(9.5 - i * 0.1, 0.14 + i * 0.5, 1.15, i % 2 ? C.honey : C.gold, 0, 0.16, 0.95 - i * 1.15, 0.03), B(9.3 - i * 0.1, 0.05, 0.05, C.paper, 0, 0.2 + i * 0.5, 1.52 - i * 1.15)]), () => [pole(-1), pole(1)],
    () => [rod(0.95, 1, 0.14, C.paper, [0.15, 0.17, 2.75], 40), rod(0.8, 0.8, 0.02, C.teal, [0.15, 0.31, 2.75], 40),
      // The lectern, with flowers around it.
      put(all(B(0.95, 0.1, 0.75, C.navy), B(0.62, 1.15, 0.42, OAK, 0, 0.1, 0, 0.03), heart(C.gold, 0, 0.72, 0.22, 0.36), turn(B(0.86, 0.07, 0.6, "#8f6336", 0, 1.24, 0.02), 0, 0.25), turn(rod(0.012, 0.012, 0.36, C.deep, [0.16, 1.28, -0.05]), 0, 0.3), ball(0.045, C.deep, [0.16, 1.63, 0.06])), -2.2, 0.17, 2.95, 0.3),
      ...[-3.15, 1.65, 2.45].map((x, i) => group([x, 0.16, i ? 2 : 2.95], rod(0.22, 0.15, 0.3, BRICK), ...range(7).map((k) => orb(0.1, Math.cos(k * 2.4) * 0.15, 0.38 + noise(k, i) * 0.16, Math.sin(k * 2.4) * 0.15, bright[(k % 3) + 1]))))],
    // Families, with their backs half turned.
    ...[-1, 1].map((s) => () => [put(extra(s < 0 ? C.gold : C.teal, 31, 1.5, s < 0 ? "long" : "short", hooray), s * 4.5, 0.17, 3.2, s * -2.5), put(extra(s < 0 ? BRICK : C.paper, 24, 1.42, s < 0 ? "short" : "bun", snap), s * 3.85, 0.17, 3.75, s * -2.75), put(extra(bright[2 + s], 26, 1, "curls", hooray), s * 4.65, 0.17, 2.4, s * -2.1)])], (list, i) => enter(fuse(all(...list())), "stands", i * 0.09));
  yield;
  const boss = put(walker(C.navy, C.sand, H * 1.06, { hair: "short", tint: "#8d8579", legs: C.navy, cut: "coat", seed: 11 }), -1.45, 0.17, 2.3, 0.35);
  boss.add(still(fuse(all(shape(mirror([[0.06, 1.035], [0, 0.78]]), C.paper, 0, 0, 0.14, 0.012), shape(mirror([[0.016, 1.02], [0.022, 0.82], [0, 0.79]]), C.gold, 0, 0, 0.155, 0.012)))));
  yield;
  const rain = confetti(150, bright), whole = new THREE.Matrix4(), part = new THREE.Matrix4(), bit = new THREE.Matrix4(), o = new THREE.Object3D(), spin = new THREE.Euler();
  /** Moves on from `part` by a step and a turn. */
  const joint = (x: number, y: number, a: number, b: number, c: number, order: THREE.EulerOrder = "XYZ") => part.multiply(bit.makeRotationFromEuler(spin.set(a, b, c, order)).setPosition(x, y, 0));
  const root = all(fuse(all(slab(10.3, 7.2, C.navy, [0, 0, 0.75], 0.12), B(10.1, 0.06, 7, "#79b5a0", 0, 0.11, 0.75))), ...pieces, enter(boss, "stands", 0.3), ...[...crowd, rain].map((m) => enter(m, "whole", 0.25)));
  yield;
  return {
    root,
    views: [{ eye: [-6, 3.6, 24.4], at: [0, 3.55, 0.4] }, { eye: [4.2, 3.2, 24.4], at: [0, 3.75, 0.4] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-12, -6, p), 16, 12]; light.warm = "#fff0d2";
      const forth = ease(p, 0, 0.16);
      for (const { i, star, x, y, z, wait, h, toX, toY } of grads) {
        const lift = ease(p, wait - 0.13, wait - 0.02), go = ease(p, wait - 0.02, wait + 0.05), glee = clamp((p - wait) * 6), t = clamp((p - wait) / 0.4), jump = Math.abs(Math.sin(time * 2.3 + i * 1.9)) * 0.07 * glee + Math.sin(Math.PI * clamp((p - wait + 0.03) / 0.16)) * 0.2;
        const gx = star ? mix(x, 0.15, forth) : x, gz = star ? mix(z, 2.95, forth) : z, gy = jump + (star ? mix(y, 0.33, forth) + Math.abs(Math.sin(forth * 9)) * 0.04 : y), sway = Math.sin(time * 0.9 + i * 2) * 0.03;
        o.position.set(gx, gy, gz); o.rotation.set(0, x * -0.035 + sway, sway * 0.4); o.scale.setScalar(h); o.updateMatrix(); whole.copy(o.matrix);
        for (const m of people) m.setMatrixAt(i, whole);
        // Up to the cap, then up with it.
        part.copy(whole); joint(0, 1.06, 0.1 * lift * (1 - go) - 0.42 * glee, sway * 2, (gx - toX) * 0.1 * glee); heads.setMatrixAt(i, part);
        for (const { who, mop } of styles) { const k = who.findIndex((g) => g.i === i); if (k >= 0) mop.setMatrixAt(k, part); }
        for (const side of [1, -1]) {
          const n = i * 2 + (side > 0 ? 0 : 1), out = mix(mix(0.13, 2.05, lift), 2.62 + (noise(n, 5) - 0.5) * 0.5 + Math.sin(time * 3.1 + n) * 0.12 * glee, go);
          part.copy(whole); joint(side * 0.168, 0.965, -0.1, 0, side * out, "ZXY"); arms.setMatrixAt(n, part);
          joint(0, -0.21, -mix(mix(0.2, 1.75, lift), 0.18, go), side * 1.57 * lift, 0, "YXZ"); for (const m of hands) m.setMatrixAt(n, part);
        }
        // Fast at first, then it hangs there turning.
        const up = 1 - (1 - t) ** 2.4, down = 1 - up, from = gy + 1.355 * h, odd = (k: number) => noise(i, k) - 0.5;
        o.position.set(mix(gx, toX, up) + Math.sin(time * 0.5 + i) * 0.03 * t, mix(from, toY + odd(4) * 0.2, up) + Math.sin(t * Math.PI) * 0.35 + Math.sin(time * 0.8 + i) * 0.06 * t, mix(gz - 0.012, gz * 0.5 + 0.7, up));
        o.rotation.set((0.55 + odd(5) * 0.7) * up - 0.08 * down, down * t * 9 * Math.sign(odd(6)) + odd(6) * 1.2 * up + Math.sin(time * 0.35 + i * 2) * 0.2 * t, odd(7) * 0.9 * up + down * t * 3 * odd(8)); o.scale.setScalar(h * mix(1, star ? 1.4 : 1.2, up)); o.updateMatrix();
        for (const m of boards) m.setMatrixAt(i, o.matrix);
      }
      for (const m of crowd) m.instanceMatrix.needsUpdate = true;
      rain.fall(clamp((p - 0.2) / 1.25), [0.1, 2.4, 0.8], 5.6, 3.6);
      const praise = 0.05 + Math.sin(time * 5) * 0.12, clap: V3 = [0.95, praise, 0.95];
      boss.pose(between({ armL: [...clap, 0.75], armR: [...clap, 0.75] }, { armL: [0.55, 1.05, 0.3, -0.6], armR: [0.1, 2.4, 0.3], head: [-0.28] }, ease(p, 0.2, 0.34)));
    },
  };
}
export const models: Models = { suit, shirt, stores, pay, caps };
export const backdrop: Backdrop = { key: "suit", p: 0.02, pick: 0, view: { eye: [0, 3.4, 12], at: [0, 2.2, 0] } };
