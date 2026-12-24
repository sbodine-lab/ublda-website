import * as THREE from "three";
import { C, STRIDE, again, ball, bench, between, box, boxShape, bush, chair, clamp, crowdShapes, cut, each, ease, enter, fuse, gem, glows, group, join, lamppost, many, mix, noise, polygon, poses, pushing, range, rod, roller, sheet, sign, size, slab, solid, tree, turn, walker, walking, wood, type Hair, type Look, type Making, type Model, type Models, type Mover, type Pose, type PoseName } from "./kit";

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
/** A picture on a wall, in one drawing. */
function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, x = 0, y = 0, z = 0, back: string = C.paper) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), sheet(w, h, draw, [0, 0, 0], back).material[4]);
  face.position.set(x, y, z); face.receiveShadow = true;
  return face;
}
/** A board with words on it. */
function plate(text: string, h: number, back: string, x: number, y: number, z: number, ink: string = C.navy, rim = back) {
  const s = sign(text, h, ink, back), w = s.geometry.parameters.width;
  return group([x, y, z], B(w + 0.1, h + 0.1, 0.08, rim, 0, -0.05, 0, 0.02), new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.045), s.material[4]));
}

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
/** A business jacket with a teal lining. */
const jacket = () => all(cloth([[0, 0.3, 0.14], [-0.2, 0.74, 0.22], [-0.45, 0.84, 0.27], [-1.4, 0.74, 0.27], [-2.6, 0.86, 0.26, 0.03]], C.navy, 24, 10), shape(mirror([[0.27, 0], [0, -1.38]]), LAKE, 0, 0, 0.27), ...[1.6, 2].map((y) => disc(0.05, 0.05, C.gold, 0.04, -y, 0.28)), shape([[-0.15, 0], [0.15, 0], [0.13, 0.12], [0, 0.05], [-0.13, 0.1]], C.paper, 0.5, -0.9, 0.25),
  both((s) => all(turn(group([s * 0.72, -0.36, 0], cloth([[0.12, 0.08, 0.1], [0, 0.24, 0.2], [-0.9, 0.24, 0.2], [-1.95, 0.2, 0.17]], C.navy, 12, 6)), 0, 0, s * 0.17), shape([[s * 0.2, 0], [s * 0.5, -0.5], [s * 0.34, -0.58], [s * 0.4, -0.74], [0, -1.5], [s * 0.05, -1.15]], INK, 0, 0, 0.3), B(0.4, 0.13, 0.03, INK, s * 0.46, -2, 0.26))));
/** Clothes on a hanger, for someone 1 unit tall. The top of the hook is where the group is. */
const hung = (thing: Thing) => fuse(all(size(group([0, -0.105, 0], shape(mirror([[0.6, -0.3], [0.6, -0.24], [0, 0.08]]), OAK), turn(solid(new THREE.TorusGeometry(0.15, 0.028, 6, 14, 4.4), C.navy, [0, 0.27, 0]), 0, 0, -1.3), thing), 0.26)));
/** The secondhand clothes on a rail. */
const garment = (i: number, h: number) => size(again(`garment${i}`, () => hung([() => top(stripes(C.gold, C.honey), C.navy, 4), () => dress(C.teal, C.paper, 5), () => buttoned(checks(C.olive, "#a59f4a", "#6f6b2b"), C.olive, C.paper, 1.7, 3), () => top(stripes(C.paper, C.navy), C.navy, 6),
  () => dress(dots(C.paper, C.gold), C.gold, 2), () => dress(checks(C.gold, C.honey, TAN), BRICK, 7), () => buttoned(C.mint, C.paper, C.navy, 0.6, 8), () => top(C.teal, C.navy, 1), () => buttoned(checks(BRICK, "#c4775a", "#8e4c35"), BRICK, C.paper, 1.7, 5)][i]())), h);
/** The gold shirt that everyone passes on. */
const goldShirt = () => hung(buttoned(C.gold, C.honey, C.paper, 1.7, 2));

/* ---- People and what they wear ---- */
const SHIRT = "#ebe7f0", TIE = "#6f5ea8", GRAY = "#dcd9d2", HIP = 0.6;
/** Half the width of a body at each height, as people.ts has it, and the same under a coat. */
const SLIM: Points = [[0.53, 0.15], [0.55, 0.163], [0.66, 0.158], [0.76, 0.152], [0.92, 0.168], [0.985, 0.16], [1.03, 0.115], [1.05, 0.06]], COAT: Points = [[0.4, 0.18], [0.42, 0.195], [0.6, 0.175], [0.74, 0.158], ...SLIM.slice(4)];
const along = (list: number[][], y: number, k = 1) => { let j = 1; while (j < list.length - 1 && list[j][0] < y) j++; const [a, b] = [list[j - 1], list[j]]; return mix(a[k], b[k], clamp((y - a[0]) / (b[0] - a[0]))); };
/** A piece of cloth that lies on someone's front. Each row is a height with its left and right edge, from the bottom up. */
function worn(rows: number[][], color: string, lift = 0.008, body = SLIM) {
  const n = 6, ys = [...rows.map(([y]) => y), ...body.map(([y]) => y).filter((y) => y > rows[0][0] && y < rows[rows.length - 1][0])].sort((a, b) => a - b), at: number[] = [], index: number[] = [];
  ys.forEach((y, j) => range(n + 1).forEach((i) => {
    const r = along(body, y), x = mix(along(rows, y), along(rows, y, 2), i / n), k = (j - 1) * (n + 1) + i;
    at.push(x, y, 0.8 * Math.sqrt(Math.max(0, r * r - x * x)) + lift);
    if (j && i < n) index.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
  }));
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
  g.computeVertexNormals();
  return solid(g, color);
}
const wornPair = (rows: number[][], color: string, lift?: number, body?: Points) => both((s) => worn(rows.map(([y, a, b]) => (s > 0 ? [y, a, b] : [y, -b, -a])), color, lift, body));
const necktie = (body = SLIM) => all(worn([[0.72, 0, 0.001], [0.75, -0.022, 0.022], [0.99, -0.013, 0.013]], TIE, 0.013, body), worn([[0.99, -0.014, 0.014], [1.03, -0.021, 0.021]], TIE, 0.017, body));
const collar = (color: string, body = SLIM) => wornPair([[0.975, 0.03, 0.036], [1.045, 0.008, 0.066]], color, 0.014, body);
/** A shirt front, a tie and lapels, for someone in a coat. */
const suited = () => again("suited", () => still(fuse(all(worn([[0.7, 0, 0.001], [0.99, -0.062, 0.062], [1.045, -0.055, 0.055]], SHIRT, 0.006, COAT), necktie(COAT), collar(SHIRT, COAT), wornPair([[0.67, 0, 0.012], [0.87, 0.036, 0.096], [0.885, 0.04, 0.076], [1.035, 0.062, 0.1]], INK, 0.012, COAT), worn([[0.9, 0.09, 0.125], [0.915, 0.09, 0.125]], C.paper, 0.01, COAT), ...[0.56, 0.64].map((y) => ball(0.009, C.gold, [0.008, y, 0.8 * along(COAT, y) + 0.008]))))));
/** A placket, a pocket, a collar and buttons for a figure in the gold shirt. */
const goldFront = () => again("goldFront", () => still(fuse(all(worn([[0.545, -0.02, 0.02], [1.02, -0.02, 0.02]], C.honey), wornPair([[0.955, 0.02, 0.06], [1.045, 0.006, 0.075]], C.honey, 0.013), worn([[0.79, 0.055, 0.115], [0.86, 0.055, 0.115]], C.honey), ...range(4).map((i) => ball(0.008, C.paper, [0, 0.62 + i * 0.1, 0.8 * along(SLIM, 0.62 + i * 0.1) + 0.012]))))));
/** A shop apron. Its skirt hangs from the waist, so a knee can push it. */
const apron = (color: string) => ({
  on: again(`bib${color}`, () => still(fuse(all(worn([[0.75, -0.115, 0.115], [0.945, -0.085, 0.085], [0.955, -0.078, 0.078]], color, 0.018), worn([[0.93, -0.086, 0.086], [0.95, -0.082, 0.082]], C.paper, 0.021), wornPair([[0.95, 0.058, 0.076], [1.04, 0.034, 0.05]], color, 0.018), solid(lathe([[0.166, 0.735], [0.166, 0.765]], 18).scale(1, 1, 0.84), color))))),
  skirt: again(`skirt${color}`, () => fuse(all(solid(new THREE.LatheGeometry([[0.215, -0.33], [0.186, -0.1], [0.169, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 14, -1.35, 2.7).scale(1, 1, 0.86), color), B(0.17, 0.09, 0.012, C.paper, 0, -0.2, 0.169, 0.005)))),
});
/** Someone who moves, with clothes that lean with their back. Their hands can be found with `grip`. */
function actor(top: string, skin: string, h: number, look: Look, on?: Thing, skirt?: Thing, chair?: string): Mover {
  const who = chair ? roller(top, skin, chair, h, look) : walker(top, skin, h, look), { pose, hands } = who, body = group([0, HIP, 0]);
  body.rotation.order = "ZXY";
  if (on) body.add(put(on, 0, -HIP, 0));
  if (skirt) body.add(put(skirt, 0, 0.752 - HIP, 0));
  hands.L.parent!.add(body); hands.L.add(all()); hands.R.add(all());
  return Object.assign(who, { pose(next: Pose | PoseName) {
    pose(next);
    const { back = [], drop = 0, legL = [], legR = [] }: Pose = typeof next === "string" ? poses[next] : next;
    body.position.y = HIP - (chair ? 0.115 : drop); body.rotation.set(back[0] ?? 0, back[2] ?? 0, -(back[1] ?? 0));
    if (skirt) skirt.rotation.x = -0.85 * Math.max(0, legL[0] ?? 0, legR[0] ?? 0);
  } });
}
/** Where a hand is. */
function grip(who: Mover, side: "L" | "R") {
  const at = new THREE.Vector3().setFromMatrixPosition(who.hands[side].matrix);
  for (let o = who.hands[side].parent; o; o = o === who ? null : o.parent) { o.updateMatrix(); at.applyMatrix4(o.matrix); }
  return at;
}
const aproned = (top: string, skin: string, h: number, look: Look, color: string = C.teal, ...more: Thing[]) => { const { on, skirt } = apron(color); return actor(top, skin, h, look, all(on, ...more), skirt); };
/** Lloyd Lewis, in a navy suit unless told otherwise. */
const lewis = (h: number, top: string = C.navy, on: Thing = suited(), more: Look = { cut: "coat" }, skirt?: Thing) => actor(top, C.sand, h, { hair: "short", tint: GRAY, beard: true, legs: C.navy, seed: 11, ...more }, on, skirt);
/** Someone who stays put, in plain colors that can be part of the room. */
function folk(color: string, i: number, h: number, look: Look = {}, kind: "stand" | "sit" | "ride" = "stand") {
  const hair = look.hair ?? (["short", "bob", "curls", "bun", "long"] as Hair[])[i % 5], parts = crowdShapes(kind, { ...look, hair }, false), [nod = 0, tilt = 0, side = 0] = (typeof look.pose === "object" && look.pose.head) || [];
  const eyes = group([0, 1.06 - { stand: 0, sit: 0.25, ride: 0.115 }[kind], 0], both((s) => ball(0.0155, "#1c1714", [s * 0.052, 0.172, 0.139]))); eyes.rotation.set(nod, side, -tilt, "ZXY");
  return size(all(solid(parts.top, color), solid(parts.legs, look.legs ?? [C.navy, "#6e8a93", "#8a7a5c", "#23425a"][i % 4]), solid(parts.skin, wood(i)), solid(parts.hair, look.tint ?? ["#4a2f1c", "#2a1a12", "#1c1714", "#6b4426"][i % 4]), ...(parts.chair ? [solid(parts.chair, C.navy)] : []), kind === "ride" ? turn(all(eyes), Math.PI / 2) : eyes), h);
}
/** A walk from stop to stop. Each stop has when to set off, when to be there, where that is and which way to face. */
const stroll = (h: number, ...stops: number[][]) => (p: number) => {
  let [, , x, z, ry] = stops[0], far = 0, much = 0;
  const swing = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  for (const [from, to, nx, nz, faces] of stops.slice(1)) {
    const t = ease(p, from, to), d = Math.hypot(nx - x, nz - z);
    if (t <= 0) break;
    ry = swing(swing(ry, d > 0.1 ? Math.atan2(nx - x, nz - z) : faces, ease(t, 0, 0.2)), faces, ease(t, 0.75, 1));
    far += d * t; much = Math.max(much, Math.min(1, 5 * t * (1 - t)) * Math.min(1, d)); x = mix(x, nx, t); z = mix(z, nz, t);
  }
  return { x, z, ry, much, turns: far / (STRIDE * h) };
};

/* ---- Things a thrift shop has ---- */
const books = (n: number, x: number, seed = 0) => group([x, 0, 0], ...range(n).map((i) => B(0.12, 0.42 + noise(i, seed) * 0.18, 0.42, bright[Math.floor(noise(i, seed + 3) * 10)], i * 0.135)));
const lamp = (color: string, x: number, h = 0.9) => group([x, 0, 0], rod(0.05, 0.2, 0.1, C.navy), rod(0.03, 0.03, h * 0.6, C.gold), rod(0.17, 0.33, h * 0.42, color, [0, h * 0.56, 0], 18));
const pot = (color: string, x: number) => solid(lathe([[0, 0], [0.15, 0], [0.24, 0.16], [0.23, 0.3], [0.1, 0.46], [0.14, 0.56], [0, 0.56]], 14), color, [x, 0, 0]);
const shoes = (color: string, x: number, y = 0, z = 0) => group([x, y, z], ...[-0.13, 0.13].map((k) => all(B(0.17, 0.09, 0.46, color, k, 0.03, 0, 0.04), B(0.17, 0.17, 0.22, color, k, 0.05, -0.12, 0.06), B(0.18, 0.04, 0.48, C.paper, k))));
const trunk = (color: string, x: number, y = 0, w = 1) => group([x, y, 0], B(w, w * 0.6, 0.36, color, 0, 0, 0, 0.07), both((s) => B(0.08, w * 0.62, 0.38, OAK, s * w * 0.3)), B(0.26, 0.07, 0.07, OAK, 0, w * 0.6));
const shelf = (w: number, x: number, y: number, z: number, ...on: Thing[]) => group([x, y, z], B(w, 0.1, 0.6, OAK, 0, -0.1), ...on);
const picture = (w: number, h: number, sky: string, hill: string, x: number, y: number, z: number) => group([x, y, z], B(w, h, 0.07, OAK), B(w - 0.16, h - 0.16, 0.05, sky, 0, 0.08, 0.03), shape([[-0.4, 0], [0.4, 0], [0.4, 0.2], [0.1, 0.45], [-0.2, 0.2], [-0.4, 0.3]].map(([a, b]) => [a * (w - 0.16) * 1.25, b * h]), hill, 0, 0.08, 0.05, 0.02), disc(0.1, 0.02, C.paper, w * 0.24, h * 0.75, 0.07));
const folded = (n: number, x: number, seed = 0) => group([x, 0, 0], ...range(n).map((i) => B(0.66 - noise(i, seed) * 0.08, 0.1, 0.5, bright[Math.floor(noise(i, seed + 1) * 10)], 0, i * 0.105, 0, 0.045)));
/** A counter with a till on it. */
const counter = (w: number, h: number, till: number, ...on: Thing[]) => all(B(w, h - 0.1, 0.85, C.pine, 0, 0, 0, 0.03), B(w + 0.2, 0.1, 1.05, OAK, 0, h - 0.1, 0, 0.03), ...range(3).map((i) => B(w * 0.27, h - 0.4, 0.04, "#246b62", (i - 1) * w * 0.31, 0.16, 0.43)), group([0, h, 0], ...on,
  size(group([till, 0, 0], B(1, 0.3, 0.8, C.navy, 0, 0, 0, 0.05), turn(B(0.86, 0.4, 0.34, C.teal, 0, 0.27, -0.1, 0.05), 0, -0.3), B(0.5, 0.26, 0.1, C.navy, 0, 0.72, -0.26), ...range(9).map((i) => B(0.12, 0.05, 0.08, i % 4 ? C.paper : C.gold, -0.2 + (i % 3) * 0.2, 0.33 + Math.floor(i / 3) * 0.1, 0.14 - Math.floor(i / 3) * 0.035))), 0.72)));
const rail = (half: number, y: number, z: number) => all(both((s) => all(rod(0.05, 0.05, y, C.navy, [s * half, 0.1, z]), ball(0.1, C.gold, [s * half, y + 0.05, z]), B(0.14, 0.1, 1.1, C.navy, s * half, 0.06, z), ...[-0.45, 0.45].map((k) => ball(0.07, C.deep, [s * half, 0.05, z + k])))), bar(half * 2, C.navy, 0, y, z, 0.035));
const planks = (w: number, d: number, z = 0) => all(...range(Math.round(w / 0.79)).map((i, _, { length: n }) => B(w / n - 0.02, 0.06, d, [TAN, "#b08047", "#c0925a"][Math.floor(noise(i, 3) * 3)], (i - (n - 1) / 2) * (w / n), 0.1, z)));

/* A finance executive hangs up the jacket, puts on a shop apron and learns the till. */
function* suit(): Making {
  const H = 2.4, FLOOR = 0.16, RAIL = 3.1, BACK = -1.35, HOOK = 0.85;
  yield* each(range(9), (i) => garment(i, H));
  yield;
  const clothes = yield* each([[[4, -2.5], [2, -2.05], [0, -1.6], [1, -1.15], [8, -0.7], [3, -0.25]], [[6, 1.45], [5, 1.72]]], (list, k) => fuse(group([0, RAIL, BACK], ...list.map(([i, x]) => put(garment(i, H), x, 0, 0, k ? 0.95 : -0.95)))));
  const coat = size(hung(jacket()), H);
  yield;
  const booth = 3.55, curtain = group([booth + 0.94, FLOOR, -1.8], cloth([[3.78, 0.94, 0.05, 0.05, -0.94], [0.72, 0.94, 0.05, 0.1, -0.94]], (col) => (col % 4 < 2 ? BRICK : "#a35a40"), 40, 3, 7)), spare = put(size(all(apron(C.teal).on.clone(), put(apron(C.teal).skirt.clone(), 0, 0.752, 0)), H), booth - 0.35, FLOOR + 0.55, -3.55);
  yield;
  // Each piece folds up on its own when the scene arrives.
  const shop = yield* each([
    () => [B(10, 6.3, 0.2, CREAM, 0, 0, -3.65), B(10, 1.5, 0.1, C.teal, 0, 0, -3.51), B(10, 0.1, 0.18, C.navy, 0, 1.5, -3.49), ...range(13).map((i) => B(0.05, 1.4, 0.05, LAKE, -4.7 + i * 0.78, 0.05, -3.44)), B(10.3, 0.2, 0.4, C.navy, 0, 6.3, -3.62, 0.04),
      B(0.24, 6.3, 3.6, CREAM, -5, 0, -1.75), B(0.4, 0.2, 3.7, C.navy, -5, 6.3, -1.6, 0.04), B(0.2, 4, 2.6, SKY, -4.96, 1.3, -1.7), ...[1.2, 3.3, 5.3].map((y) => B(0.3, 0.1, 2.8, C.navy, -4.93, y, -1.7)), ...[0, 1.35, 2.7].map((k) => B(0.27, 4.1, 0.1, C.navy, -4.93, 1.25, k - 3.05))],
    () => [put(group([0, 0, 0], rod(0.34, 0.26, 0.62, BRICK), rod(0.3, 0.3, 0.02, "#4a3423", [0, 0.62, 0]), ...range(9).map((i) => { const leaf = solid(gem(0.2, 1), LEAF, [0, 0.5, 0]); leaf.scale.set(0.55, 2.6, 0.35); return turn(group([0, 0.62, 0], leaf), i * 2.4, 0, 0.25 + noise(i, 2) * 0.6); })), -4.5, 0, 1.9), picture(1, 0.75, C.mint, C.navy, 1.05, 4.85, -3.5)],
    () => [shelf(5.9, -1.3, 3.95, -3.2, lamp(BRICK, -2.6, 0.8), books(6, -2.1, 1), pot(C.teal, -0.95), trunk(C.navy, 0.05), trunk(BRICK, 0.05, 0.67, 0.75), books(8, 0.85, 4), pot(C.paper, 2.25)), shelf(1.9, -3.75, 5.05, -3.2, shoes(BRICK, -0.6), pot(C.gold, 0), books(4, 0.35, 7))],
    // Where people try things on.
    () => [group([booth, 0, -2.65], both((s) => B(0.12, 4.1, 1.7, OAK, s)), B(1.9, 4, 0.05, "#c9a067", 0, 0, -0.82), bar(2, C.navy, 0, 3.92, 0.85), B(2.12, 0.14, 1.85, C.navy, 0, 4.1, 0.05), group([0, 4.24, 0], lamp(C.gold, 0.55), trunk(C.teal, -0.35, 0, 0.8)), ball(0.05, C.navy, [-0.35, 3.05, -0.76]), B(0.7, 0.08, 0.6, OAK, 0.5, 0.75, -0.45), both((s) => B(0.06, 0.75, 0.5, OAK, 0.5 + s * 0.28, 0, -0.45)))],
    () => [group([-0.4, 0, 0], rail(2.35, RAIL - 0.03, BACK), bar(4.6, C.navy, 0, 0.45, BACK, 0.03)), ...range(5).map((i) => shoes(bright[(i * 5 + 1) % 8], [-2.3, -1.6, -0.9, 0.7, 1.4][i], 0.03, BACK + 0.2))],
    () => [put(counter(2.7, 1.6, 0.72, folded(4, -0.75, 3), group([0.1, 0, 0.25], rod(0.13, 0.11, 0.26, C.honey), ...range(4).map((i) => turn(rod(0.012, 0.012, 0.3, bright[i * 2], [i * 0.04 - 0.06, 0.14, 0]), 0, 0, 0.3 - i * 0.2)))), -2.75, 0, 1.6)],
    // A looking glass on its own feet.
    () => [put(all(B(1, 2.9, 0.09, OAK, 0, 0.12, 0, 0.03), B(0.8, 2.66, 0.04, SKY, 0, 0.24, 0.04), ...[-0.15, 0.1].map((x, i) => shape([[x, 1.5], [x + 0.09 - i * 0.05, 1.5], [x + 0.39 - i * 0.05, 2.5], [x + 0.3, 2.5]], C.paper, 0, 0, 0.065, 0.005)), both((s) => B(0.1, 0.12, 0.8, OAK, s * 0.42, 0, 0))), 4.35, 0, 0.35, -0.75)]], (list, i) => enter(fuse(group([0, FLOOR, 0], ...list())), "stands", 0.1 + i * 0.07));
  const boards = fuse(all(slab(10.4, 7.8, C.navy, [0, 0, 0], 0.1), planks(10.27, 7.5), B(4.7, 0.03, 2.3, C.paper, 1.3, FLOOR, 1.75), B(4.4, 0.045, 2, LAKE, 1.3, FLOOR, 1.75)));
  const words = [plate("Arc Thrift", 0.62, C.pine, -1.35, 5.3, -3.5, C.paper, C.gold), plate("Fitting room", 0.36, C.paper, booth, 3.62 + FLOOR, -1.68)];
  yield;

  const boss = lewis(H);
  yield;
  const { on, skirt } = apron(C.teal), learner = lewis(H, SHIRT, all(on, still(fuse(all(necktie(), collar(C.paper))))), {}, skirt);
  yield;
  const clerk = aproned(BRICK, "#94613a", H, { hair: "bun", tint: "#1c1714", glasses: true, seed: 5 });
  const comes = stroll(H, [0, 0, 4, 2.7, -0.5], [0.06, 0.16, booth - 0.1, -0.7, Math.PI], [0.155, 0.205, booth - 0.05, -2.45, Math.PI]);
  const goes = stroll(H, [0, 0, booth - 0.05, -2.45, 0], [0.3, 0.4, 2.7, -0.6, -1.2], [0.39, 0.47, 1.8, -0.3, -2.3], [0.58, 0.74, -0.5, 1.75, -0.9]);
  const hold: Pose = { armL: [0.05, 0.13, 0.2], armR: [1.05, 0.1, 1.2, 0.2] }, reach: Pose = { armL: [0.6, 0.2, 0.7, 0.4], armR: [2.05, 0.05, 0.2], head: [-0.2] };
  const root = all(boards, ...shop, ...clothes, ...words, enter(curtain, "stands", 0.2), enter(spare, "stands", 0.2), enter(clerk, "stands", 0.35), enter(boss, "stands", 0.4), learner, coat);
  yield;
  return {
    root,
    views: [{ eye: [-5.6, 5.6, 23.6], at: [0, 3.05, 0] }, { eye: [2.6, 5.2, 22.8], at: [-0.2, 3, 0] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-14, -8, p), 13, 12]; light.warm = "#ffeccb";
      // In with the jacket, then out with the apron.
      const changed = p > 0.25, idle = Math.sin(time * 0.9) * 0.03;
      boss.visible = !changed; learner.visible = coat.visible = changed; spare.visible = p < 0.22;
      const shut = ease(p, 0.17, 0.22) * (1 - ease(p, 0.26, 0.32));
      curtain.scale.x = mix(0.26, 1, shut);
      if (!changed) { const w = comes(p); put(boss, w.x, FLOOR, w.z, w.ry); boss.pose(between({ ...poses.relaxed, head: [0, 0, -0.25] }, walking(w.turns, w.much), Math.min(1, w.much * 1.5 + ease(p, 0, 0.05)))); }
      else {
        const w = goes(p), hang = ease(p, 0.47, 0.55), done = ease(p, 0.54, 0.6), learn = ease(p, 0.72, 0.8);
        put(learner, w.x, FLOOR, w.z, w.ry);
        learner.pose(between(between(walking(w.turns, w.much, done ? {} : hold), reach, hang * (1 - done)), { armL: [0.3, 0.25, 1.55, 0.6], armR: [0.95, 0.12, 0.5, 0.2], legR: [0.02, 0.09], back: [0.05, 0, 0.1], head: [0.24 + Math.max(0, Math.sin(time * 1.7)) * 0.1, 0.05, -0.12] }, learn));
        // From the hand to the rail.
        const from = grip(learner, "R"), set = ease(p, 0.5, 0.56);
        coat.position.set(mix(from.x, HOOK, set), mix(from.y + 0.05, RAIL, set) + FLOOR * set, mix(from.z, BACK, set));
        coat.rotation.set(0, mix(w.ry + 0.9, 0.12, set), Math.sin(p * 60) * 0.05 * w.much * (1 - set) + (p > 0.55 ? 0.12 * Math.exp((0.55 - p) * 30) * Math.sin((p - 0.55) * 70) : 0) + idle * 0.3 * set);
      }
      // The others make room for it.
      const part = ease(p, 0.46, 0.52); clothes[0].position.x = 0.3 * (1 - part); clothes[1].position.x = -0.3 * (1 - part);
      put(clerk, -2.35, FLOOR, 0.55, mix(0.35, 0.8, ease(p, 0.62, 0.72)));
      const tap = Math.max(0, Math.sin(time * 2.1)) * 0.12;
      clerk.pose(between({ ...poses.stand, armL: [0.75, 0.1, 0.75, 0.35], armR: [0.75, 0.1, 0.75, 0.35], head: [0.12, 0, 0.35 + idle] }, { armL: [1.05 - tap, 0.05, 0.6, 0.1], armR: [0.35, 0.3, 1.5, 0.2], head: [0.08, 0, 0.1 + idle], back: [0.05] }, ease(p, 0.66, 0.76)));
    },
  };
}
/* One gold shirt goes from hand to hand: a donor's bag, the till and a hearing at the statehouse. */
function* shirt(): Making {
  const H = 2.1, FLOOR = 0.16, WIDE = 15, RAIL = 2.85;
  yield* each(range(9), (i) => garment(i, H));
  const star = size(goldShirt(), H), sold = star.clone();
  yield;
  const site = (i: number, ...on: Thing[]) => group([i * WIDE, 0, 0], ...on), ground = (color: string, d = 7.6, z = 0) => all(slab(10.4, d, C.navy, [0, 0, z], 0.1), B(10.2, 0.06, d - 0.2, color, 0, 0.1, z));

  /* Donate: the back door of a store, with a truck that came to unload. */
  const brick = (w: number, h: number, x: number, y: number, z: number, seed: number) => all(B(w, h, 0.2, BRICK, x, y, z), ...range(Math.round(w * h * 1.6)).map((i) => B(0.36, 0.15, 0.03, ["#a35a40", "#c4775a", "#a8604a"][i % 3], x + (Math.floor(noise(i, seed) * Math.floor(w / 0.42)) + 0.5) * 0.42 - (Math.floor(w / 0.42) * 0.42) / 2, y + 0.1 + Math.floor(noise(i, seed + 1) * (h / 0.2 - 1)) * 0.2, z + 0.1)));
  const carton = (w: number, x: number, y: number, z: number, ry = 0) => put(all(B(w, w * 0.7, w * 0.8, TAN, 0, 0, 0, 0.02), B(w * 0.16, w * 0.71, w * 0.81, "#cfa66e", 0, 0)), x, y, z, ry);
  const yard = yield* each([
    () => [brick(1.1, 5, -4.55, 0, -1.6, 1), brick(1, 5, 0.1, 0, -1.6, 4), brick(3.6, 1.55, -2.2, 3.45, -1.6, 7), B(5.9, 0.2, 0.44, C.navy, -2.2, 5, -1.58, 0.03), both((s) => B(0.14, 3.45, 0.3, C.navy, -2.2 + s * 1.87, 0, -1.55)), B(3.7, 0.34, 0.36, C.navy, -2.2, 3.3, -1.5, 0.05)],
    () => [B(4.2, 3.6, 0.1, "#e3cf9f", -2.2, 0, -3.5), B(4.2, 0.02, 2, "#8d7a5a", -2.2, 0, -2.6), both((s) => B(0.1, 3.6, 1.9, "#d8c391", -2.2 + s * 2.05, 0, -2.6)), ...[1.25, 2.4].map((y) => B(3.8, 0.08, 0.7, OAK, -2.2, y, -3.1)), ...[-3.9, -2.2, -0.5].map((x) => B(0.08, 3.2, 0.6, OAK, x, 0, -3.1)),
      ...range(9).map((i) => carton(0.6 + noise(i, 3) * 0.2, -3.45 + (i % 3) * 1.15 + noise(i, 5) * 0.1, [0, 1.33, 2.48][Math.floor(i / 3)], -3.05, noise(i, 2) * 0.3 - 0.15)), group([-1.4, 1.33, -3.05], lamp(BRICK, 0.35, 0.8)), group([-3.2, 2.48, -3.05], pot(C.teal, 0.35))],
    // A box truck from behind, with its door rolled up.
    () => [put(all(both((s) => put(turn(all(rod(0.42, 0.42, 0.34, C.deep, [0, -0.17, 0], 22), rod(0.2, 0.2, 0.36, STONE, [0, -0.18, 0], 14)), 0, 0, Math.PI / 2), s * 1.12, 0.42, -0.9)), B(2.7, 0.2, 3.5, C.deep, 0, 0.6, -1.6), B(2.7, 2.7, 0.08, C.paper, 0, 0.8, -3.3), both((s) => all(B(0.1, 2.7, 3.4, C.paper, s * 1.33, 0.8, -1.6), B(0.02, 0.34, 3.3, C.teal, s * 1.39, 1.3, -1.6), B(0.16, 2.86, 0.16, C.navy, s * 1.32, 0.72, 0.06), B(0.18, 0.3, 0.1, "#b0402f", s * 1.1, 0.44, 0.14, 0.03))), B(2.76, 0.12, 3.5, C.paper, 0, 3.5, -1.6), B(2.8, 0.34, 0.22, C.navy, 0, 3.36, 0.06), B(2.5, 0.16, 0.24, STONE, 0, 0.4, 0.2), B(2.3, 1.4, 1, C.teal, 0, 0.5, -3.9, 0.2),
      carton(0.85, -0.75, 0.8, -0.7), carton(0.7, -0.72, 1.4, -0.75, 0.2), carton(0.8, 0.8, 0.8, -1.6), carton(0.75, 0.78, 1.36, -1.6, -0.2), group([0.25, 0.8, -0.65], lamp(C.gold, 0.1, 1.15)), group([0.85, 0.8, -0.6], trunk(BRICK, 0, 0, 0.7)), group([-0.7, 1.9, -0.75], books(4, -0.2, 6))), 3.15, 0, -0.5, -0.24)],
    () => [group([-3.3, 0, 0.4], rail(1.05, RAIL - 0.03, 0), bar(2, C.navy, 0, 0.5, 0, 0.03), ...[[3, -0.75], [6, -0.45], [1, -0.12]].map(([i, x]) => put(garment(i, H), x, RAIL, 0, -0.9))), carton(0.9, -1.05, 0, -0.35, 0.1), carton(0.7, -4.6, 0, 1.6, 0.3), group([-4.62, 0.49, 1.6], pot(C.gold, 0)), put(size(bush(LEAF, 1), 1.5), 4.75, 0, 2.2), ...range(7).map((i) => B(0.03, 0.012, 3.3, STONE, -4.4 + i * 1.5, -0.002, 1.9))]], (list) => fuse(group([0, FLOOR, 0], ...list())));
  const donate = site(0, fuse(ground("#c3cfc2", 7.8, -0.1)), ...yard, plate("Donations", 0.62, C.gold, -2.2, 4.12, -1.36));
  yield;

  /* Sell: the shop floor. */
  const store = yield* each([
    () => [B(10, 5.4, 0.2, CREAM, 0, 0, -3.3), B(10, 1.4, 0.1, C.teal, 0, 0, -3.16), B(10, 0.1, 0.18, C.navy, 0, 1.4, -3.14), ...range(13).map((i) => B(0.05, 1.3, 0.05, LAKE, -4.7 + i * 0.78, 0.05, -3.09)), B(10.3, 0.2, 0.4, C.navy, 0, 5.4, -3.27, 0.04), B(0.2, 5.4, 3, CREAM, 5, 0, -1.7), B(0.4, 0.2, 3.1, C.navy, 5, 5.4, -1.55, 0.04)],
    () => [shelf(4, 2.6, 3.55, -2.85, lamp(BRICK, -1.6, 0.8), books(6, -1.1, 2), pot(C.gold, 0.1), trunk(C.navy, 0.95), pot(C.paper, 1.7)), shelf(4, 2.6, 2.45, -2.85, folded(4, -1.5, 5), folded(3, -0.6, 8), shoes(C.gold, 0.25), shoes(BRICK, 0.85), pot(C.teal, 1.6)), picture(1.1, 0.85, C.honey, C.pine, 1.2, 4.35, -3.15), picture(0.8, 1, C.mint, C.navy, 3.9, 4.3, -3.15)],
    () => [group([-2.4, 0, 0], rail(2.2, RAIL - 0.03, -1.7), bar(4.3, C.navy, 0, 0.45, -1.7, 0.03), ...[4, 2, 0, 1, 8, 3, 5, 6, 7].map((i, k) => put(garment(i, H), -1.9 + k * 0.45, RAIL, -1.7, k < 5 ? -0.95 : 0.95))), ...range(4).map((i) => shoes(bright[(i * 5 + 1) % 8], -4 + i * 0.95, 0.03, -1.5))],
    () => [put(all(rod(0.95, 0.95, 0.09, OAK, [0, 0.95, 0], 32), rod(0.07, 0.07, 0.95, C.navy), rod(0.4, 0.45, 0.06, C.navy), group([-0.35, 1.04, 0], folded(5, 0, 2)), group([0.4, 1.04, -0.25], lamp(BRICK, 0, 0.85)), group([0.35, 1.04, 0.35], shoes(C.navy, 0))), -3.1, 0, 1.7, 0.3), put(counter(3, 1.42, 0.55, folded(3, -0.95, 3)), 2.35, 0, 1.15)]], (list) => fuse(group([0, FLOOR, 0], ...list())));
  const sell = site(1, fuse(all(slab(10.4, 7.6, C.navy, [0, 0, 0.1], 0.1), planks(10.27, 7.3, 0.1))), ...store, plate("Arc Thrift", 0.6, C.pine, -2.4, 4, -3.15, C.paper, C.gold));
  yield;

  /* Fund: a hearing room, with the people who came along to listen. */
  const panel = "#8a5a35", column = (x: number) => group([x, 0, -2.75], B(0.7, 0.3, 0.7, C.paper, 0, 0, 0, 0.02), solid(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 16), C.paper, [0, 2.4, 0]), ...range(8).map((i) => rod(0.02, 0.02, 4.1, STONE, [Math.sin(i * 0.785) * 0.255, 0.4, Math.cos(i * 0.785) * 0.255], 5)), B(0.62, 0.12, 0.62, C.gold, 0, 4.55, 0, 0.02), B(0.74, 0.18, 0.74, C.paper, 0, 4.67, 0, 0.02));
  const committee = yield* each([[C.navy, 3, "short", "#8d8579"], ["#6d3f4d", 7, "bob", "#2a1a12"], ["#3f4d4a", 1, "none", "#2a1a12"], [C.pine, 12, "long", "#6b4426"]] as [string, number, Hair, string][], ([color, i, hair, tint], k) => put(all(B(0.86, 1.5, 0.12, "#5b4027", 0, 0.3, -0.42, 0.05), folk(color, i, 1.95, { hair, tint, pose: { armL: [0.6, 0.1, 1.1, 0.5], armR: [0.6, 0.1, 1.1, 0.5], head: [0.05, k === 2 ? 0.1 : 0, 0.42 - k * 0.09] } }, "sit").translateY(0.42)), (k - 1.5) * 1.22, 0, -0.45));
  yield;
  const listeners = yield* each([[BRICK, 4, 2.15, -1.2, "curls"], [C.mint, 9, 3.3, -1.5, "short"], [C.navy, 6, 4.45, -1.15, "bun"], [C.paper, 2, 2.95, 0.05, "bob"]] as [string, number, number, number, Hair][], ([color, i, x, z, hair], k) => put(all(chair(LAKE, H), folk(color, i, H, { hair, pose: { ...(k === 1 ? { armL: [0.95, 0.05, 1.2, 0.75], armR: [0.95, 0.05, 1.2, 0.75] } : { armL: [0.55, 0.12, 0.75, 0.25], armR: [0.55, 0.12, 0.75, 0.25] }), head: [0, 0.05 * (k % 2), -0.1] } }, "sit")), x, 0, z, -0.62));
  yield;
  const hall = yield* each([
    () => [B(10, 5.6, 0.2, CREAM, 0, 0, -3.3), B(10, 1.7, 0.1, panel, 0, 0, -3.16), ...range(12).map((i) => B(0.66, 1.3, 0.04, "#9c6a41", -4.58 + i * 0.833, 0.2, -3.1)), B(10, 0.1, 0.18, OAK, 0, 1.7, -3.14), B(10.3, 0.5, 0.75, C.paper, 0, 4.85, -2.95, 0.03), ...range(24).map((i) => B(0.2, 0.14, 0.12, "#e3dcc8", -4.8 + i * 0.417, 4.98, -2.54)), B(10.3, 0.16, 0.95, C.gold, 0, 5.35, -2.9, 0.03), column(-4.4), column(-1.35), column(1.7), column(4.6)],
    // Where the committee sits.
    () => [put(all(B(5, 0.3, 1.9, panel, 0, 0, -0.5, 0.03), B(5, 1.45, 0.16, panel, 0, 0, 0.42, 0.02), B(5.2, 0.1, 0.62, OAK, 0, 1.45, 0.26, 0.03), ...range(4).map((i) => all(B(1.02, 1, 0.05, "#9c6a41", (i - 1.5) * 1.22, 0.25, 0.52), B(0.5, 0.16, 0.05, C.gold, (i - 1.5) * 1.22, 1.55, 0.46), turn(rod(0.014, 0.014, 0.34, C.deep, [(i - 1.5) * 1.22 + 0.36, 1.55, 0.3]), 0, 0, 0.2), ball(0.04, C.deep, [(i - 1.5) * 1.22 + 0.29, 1.9, 0.3]))),
      ...committee), -2.75, 0, -0.6, 0.62)],
    // The Colorado flag beside the bench.
    () => [group([1, 0, -2.1], rod(0.3, 0.34, 0.1, C.gold), rod(0.03, 0.03, 4, OAK), ball(0.08, C.gold, [0, 4.05, 0]))],
    () => listeners], (list) => fuse(group([0, FLOOR, 0], ...list())));
  const flagCloth = drawn(1.5, 1, (c) => { const w = 1.5; c.fillStyle = "#1f4e8c"; c.fillRect(0, 0, w, 1); c.fillStyle = "#fff"; c.fillRect(0, 1 / 3, w, 1 / 3); c.lineWidth = 0.17; c.strokeStyle = "#b5312f"; c.beginPath(); c.arc(0.6, 0.5, 0.25, 0.6, -0.6); c.stroke(); c.fillStyle = "#e0b04a"; c.beginPath(); c.arc(0.6, 0.5, 0.165, 0, 7); c.fill(); }, 1.8, 3.1, -2.06);
  const capitol = drawn(1.7, 1.25, (c) => { c.fillStyle = SKY; c.fillRect(0, 0, 1.7, 1.25); c.fillStyle = "#7fb09a"; c.fillRect(0, 1.02, 1.7, 0.3); c.fillStyle = "#efe9da"; c.fillRect(0.25, 0.72, 1.2, 0.33); c.fillRect(0.66, 0.42, 0.38, 0.35); c.fillStyle = "#d2a54b"; c.beginPath(); c.ellipse(0.85, 0.42, 0.2, 0.24, 0, Math.PI, 0); c.fill(); c.fillRect(0.835, 0.1, 0.03, 0.1); c.fillStyle = "#b9b09b"; for (const i of range(10)) c.fillRect(0.31 + i * 0.12, 0.78, 0.03, 0.27); for (const i of range(5)) c.fillRect(0.7 + i * 0.07, 0.48, 0.02, 0.22); }, -2.9, 2.9 + FLOOR, -3.05);
  const fund = site(2, fuse(all(slab(10.4, 7.6, C.navy, [0, 0, 0.1], 0.1), B(10.2, 0.06, 7.4, "#7b2f35", 0, 0.1, 0.1), ...[0.2, 0.36].map((k) => all(both((s) => B(0.05, 0.01, 7.4 - k * 2, C.gold, s * (5.1 - k), 0.157, 0.1)), ...[-1, 1].map((s) => B(10.2 - k * 2, 0.01, 0.05, C.gold, 0, 0.157, 0.1 + s * (3.7 - k))))))), ...hall, fuse(group([-2.9, 2.82 + FLOOR, -3.1], B(1.86, 1.41, 0.06, C.gold))), capitol, flagCloth);
  yield;

  const giver = actor(C.mint, C.sand, H, { hair: "bun", tint: "#6b4426", seed: 4, legs: INK });
  yield;
  const taker = aproned(INK, "#6a4227", H, { hair: "short", tint: "#1c1714", seed: 3 }), bag = fuse(all(B(1, 0.95, 0.4, C.paper, 0, 0, 0, 0.02), B(1.01, 0.2, 0.41, C.teal, 0, 0.2, 0, 0.02), B(1.02, 0.06, 0.42, "#ddd6c4", 0, 0.9), both((s) => solid(new THREE.TorusGeometry(0.16, 0.018, 6, 14, Math.PI), C.navy, [0, 0.94, s * 0.2]))));
  yield;
  const till = aproned(LAKE, wood(9), H, { hair: "bun", tint: "#8d8d88", glasses: true, seed: 8 });
  yield;
  const me = { hair: "curls" as const, tint: "#2a1a12", legs: "#23425a", seed: 7 }, buyer = actor(C.paper, "#94613a", H, me);
  yield;
  const speaker = actor(C.gold, "#94613a", H, me, goldFront());
  yield;
  const friend = actor(C.teal, wood(8), H * 0.98, { hair: "short", seed: 21, power: true }, undefined, undefined, C.navy);
  const stand = put(fuse(all(rod(0.3, 0.34, 0.05, C.deep), rod(0.022, 0.022, 1.95, C.deep), turn(rod(0.018, 0.018, 0.42, C.deep, [0, 1.93, 0]), 0, 0.9), turn(rod(0.055, 0.045, 0.2, C.deep, [0, 2.17, 0.3]), 0, 0.9), ball(0.075, STONE, [0, 2.31, 0.47]))), 0, 0, 0);
  const sites = [donate, sell, fund];
  donate.add(giver, taker, bag, star); sell.add(buyer, till, sold); fund.add(put(speaker, 0.75, FLOOR, 1.35), put(stand, 0.2, FLOOR, 1.75, 2.4), friend);
  const root = all(...sites.map((s, i) => enter(s, i ? "whole" : "stands", 0.1)));
  yield;
  const arrives = stroll(H, [0, 0, 4.2, 2.9, -1.3], [0.04, 0.34, 0.55, 1.35, -1.15], [0.54, 0.66, 0.6, 1.4, -0.45]), stores = stroll(H, [0, 0, -1.4, 1.5, 0.3], [0.62, 0.76, -1.72, 0.85, -1.75]), pays = stroll(H, [0, 0, -2.6, -0.4, 0.6], [0.1, 0.75, 0.02, 1.5, 0.85]);
  const model: Model = {
    root,
    views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }],
    alive: true,
    update({ p, step, time, light }) {
      // The view moves along to the next place while it folds up.
      const x = step * WIDE, idle = Math.sin(time * 0.9) * 0.03;
      model.views[0] = { eye: [x - 4.6, 5.6, 21.9], at: [x, 2.75, 0] }; model.views[1] = { eye: [x + 2.8, 5.2, 21.9], at: [x, 2.75, 0] };
      light.from = [-9, 15, 12]; light.warm = "#fff0d6";
      sites.forEach((s, i) => { const near = clamp(1.35 - Math.abs(step - i) * 1.5); s.visible = near > 0.01; s.scale.set(mix(0.8, 1, ease(near)), Math.max(ease(near), 0.001), mix(0.8, 1, ease(near))); });
      /** How long ago the view got to a place, from 0 to 1. It goes on evenly while the view slows down. */
      const since = (i: number) => clamp(-Math.log(1 - clamp(step - i + 1) + 5e-4) / 7.6);
      if (step < 1) {
        const w = arrives(p), v = stores(p), pass = ease(p, 0.4, 0.52), down = ease(p, 0.56, 0.64), lift = ease(p, 0.66, 0.74), hook = ease(p, 0.76, 0.86);
        put(giver, w.x, FLOOR, w.z, w.ry); put(taker, v.x, FLOOR, v.z, v.ry);
        const offer: Pose = { armL: [0.95, 0.02, 0.75, 0.2], armR: [0.95, 0.02, 0.75, 0.2] };
        giver.pose(between(between(walking(w.turns, w.much, offer), { ...offer, back: [0.08] }, ease(p, 0.36, 0.42)), { ...poses.wave, armL: [0.1, 2.35, 0.7 + Math.sin(time * 4) * 0.2, -1.57] }, ease(p, 0.54, 0.64)));
        taker.pose(between(between(between(walking(v.turns, v.much), { ...offer, back: [0.08] }, ease(p, 0.3, 0.42)), poses.stand, down), { armL: [0.2, 0.15, 0.6, 0.4], armR: [mix(0.9, 1.75, hook), 0.1, 0.5], head: [-0.05 * hook, 0, 0] }, lift));
        const hold = (who: Mover) => grip(who, "L").add(grip(who, "R")).multiplyScalar(0.5), b = hold(giver).lerp(hold(taker), pass).add(new THREE.Vector3(0, -0.45, 0)).lerp(new THREE.Vector3(-1.05, 0.63 + FLOOR, -0.35), down);
        bag.position.copy(b); bag.rotation.y = mix(-0.5, 0.1, down);
        // The shirt looks out of the bag until the worker takes it to the rail.
        const s = b.clone().add(new THREE.Vector3(0, 1.62, 0)).lerp(grip(taker, "R"), lift).lerp(new THREE.Vector3(-2.72, RAIL + FLOOR, 0.4), hook);
        star.position.copy(s); star.scale.set(H * mix(0.8, 1, lift), H, H); star.rotation.set(0, mix(bag.rotation.y, 0.15, lift), idle * 0.5);
      }
      if (step > 0) {
        const t = since(1), w = pays(t), show = ease(t, 0.7, 0.95);
        put(buyer, w.x, FLOOR, w.z, w.ry); put(till, 2.55, FLOOR, 0.3, -0.6);
        buyer.pose(between(walking(w.turns, w.much, { armL: [1.2, 0.2, 0.9, 0.1] }), { armL: [1.25, 0.12, 0.55, 0.1], armR: [0.25, 0.2, 1.2, 0.5], head: [0.03, 0, 0.1 + idle] }, show));
        till.pose(between({ ...poses.stand, head: [0, 0, 0.1] }, { armL: [0.5, 0.25, 1.2, 0.3], armR: [1.2 + idle, 0.15, 0.45], back: [0.08], head: [0.05, 0, -0.1] }, show));
        const g = grip(buyer, "L"); sold.position.set(g.x, g.y + 0.04, g.z); sold.rotation.set(0, mix(w.ry - 0.6, 0.1, show), Math.sin(t * 30) * 0.05 * w.much + idle * 0.5);
      }
      if (step > 1) {
        const t = since(2), talk = ease(t, 0.6, 0.9), beat = Math.sin(time * 1.9);
        speaker.rotation.y = -0.62;
        speaker.pose(between(poses.stand, { armL: [0.75 + beat * 0.12, 0.35, 1, -0.2], armR: [0.35, 0.25, 1.45, 0.4], head: [-0.06 + beat * 0.03, 0, -0.1 + Math.sin(time * 0.7) * 0.12] }, talk));
        put(friend, mix(4.6, 4.05, ease(t, 0.3, 0.9)), FLOOR, mix(1.3, 1.7, ease(t, 0.3, 0.9)), -Math.PI / 2 - 0.62); friend.roll(-ease(t, 0.3, 0.9) * 0.6, 0);
      }
    },
  };
  return model;
}
/* A map of Arc's stores at nightfall. Each one lights up where it is, and the first is always gold. */
const counts = [1, 17, 22, 30, 37, 40];
/** Shapes on the roofs instead of names: a hanger, a shirt, a lamp and a book. */
const signs = [[], mirror([[0.13, 0], [0.13, 0.22], [0.2, 0.17], [0.28, 0.27], [0.12, 0.4], [0, 0.35]]), mirror([[0.1, 0], [0.1, 0.05], [0.03, 0.05], [0.03, 0.16], [0.21, 0.16], [0.11, 0.4]]), mirror([[0, 0.05], [0.26, 0], [0.26, 0.27], [0, 0.33]])] as Points[];
const gables = [[[0.5, 0], [0.5, 0.14]], [[0.5, 0], [0.5, 0.1], [0.28, 0.1], [0.28, 0.22]], [[0.5, 0], [0.5, 0.08], [0, 0.26]], [[0.5, 0], [0.5, 0.1], [0.3, 0.1], [0.24, 0.26], [0.1, 0.36]]] as Points[];
/** Every store by longitude and latitude, from Arc's store finder. Stores in one city share its place. */
const DENVER: Points = [[-105, 39.71], [-105, 39.71], [-105, 39.71], [-105, 39.71], [-105, 39.71]], CITIES: Points = [[-104.83, 39.69], [-105.1, 39.71], [-104.79, 38.87], [-105.03, 39.6], [-105.11, 39.8], [-104.72, 40.39], [-104.98, 39.91], [-104.83, 39.69], [-104.65, 38.25], [-105.06, 39.85], [-104.93, 39.58], [-105.08, 40.55], [-104.79, 38.87], [-105.1, 39.71], [-105.03, 39.6], [-104.98, 39.86], [-104.83, 39.69],
  [-105.1, 40.2], [-108.53, 39.08], [-105.1, 39.71], [-104.79, 38.87], [-105.07, 39.91], [-104.83, 39.97], [-104.93, 39.58], [-105.08, 40.42], [-104.83, 39.69], [-105.13, 39.99], [-105.08, 39.77], [-104.79, 38.87], [-104.76, 39.52], [-105.03, 39.6]];
/** From the outline of Texas, corner by corner. */
const TEXAS: Points = [[-103.04, 36.5], [-100, 36.5], [-100, 34.56], [-99.2, 34.3], [-98.1, 34.1], [-97.2, 33.8], [-95.5, 33.9], [-94.04, 33.5], [-94.04, 32], [-93.55, 31.2], [-93.85, 29.7], [-94.7, 29.35], [-95.6, 28.6], [-96.6, 28.3], [-97.2, 27.6], [-97.35, 26.9], [-97.15, 25.95], [-98.2, 26.05], [-99.1, 26.4], [-99.5, 27.5], [-100.3, 28.3], [-100.7, 29.1], [-101.4, 29.77], [-102.3, 29.88], [-102.7, 29.7], [-103.15, 28.98], [-104.5, 29.65], [-104.9, 30.6], [-106, 31.4], [-106.62, 32], [-103.06, 32]];
const NEW_MEXICO: Points = [[-109.05, 37], [-103, 37], [-103.06, 32], [-106.62, 32], [-106.53, 31.78], [-108.21, 31.78], [-108.21, 31.33], [-109.05, 31.33]];
function* stores(): Making {
  const TOP = 0.3, S = 0.42;
  // Three boards, each at a scale of its own. Colorado is large, because that is where most stores are.
  const board = (x: number, z: number, west: number, north: number, wide: number, high: number) => ([lon, lat]: number[]): [number, number] => [x + (lon - west) * wide, z + (north - lat) * high];
  const colorado = board(-5, -4.3, -109.05, 41, 1.3, 1.62), newMexico = board(-5, 2.65, -109.05, 37, 0.64, 0.66), texas = board(-0.75, 2.65, -106.62, 36.5, 0.42, 0.47);
  const outline = (points: Points, on: (at: number[]) => [number, number], color: string, rim: string) => { const flat = points.map((at) => on(at)).map(([x, z]): [number, number] => [x, -z]), lie = (grow: number, h: number, y: number, ink: string) => { const m = cut(polygon(flat), h, ink, [0, y + h / 2, 0], grow); m.rotation.x = -Math.PI / 2; return m; }; return all(lie(0.07, 0.1, 0.07, rim), lie(0, 0.13, TOP - 0.13, color)); };
  const strip = (points: Points, w: number, y: number, color: string) => all(...points.slice(1).map(([x, z], i) => { const [a, b] = points[i], d = Math.hypot(x - a, z - b); return turn(B(w, 0.02, d + w * 0.5, color, (x + a) / 2, y, (z + b) / 2), Math.atan2(x - a, z - b)); }));
  const north = [[-105, 41], [-105, 39.71], [-104.8, 38.85], [-104.6, 38.25], [-104.5, 37]].map(colorado), west = [[-109.05, 39.2], [-108.5, 39.12], [-107.33, 39.55], [-106.2, 39.6], [-105, 39.71], [-103.7, 39.27], [-102.05, 39.3]].map(colorado), highways = [north, west];

  // Stores in a crowded city move apart until each has room, and off the highway.
  const spots = [...DENVER.slice(0, 1), ...CITIES.slice(0, 16), ...DENVER.slice(1, 3), ...CITIES.slice(16, 19), ...DENVER.slice(3), ...CITIES.slice(19)].map((at, i) => { const [x, z] = colorado(at); return { home: [x, z], x: x + (noise(i, 2) - 0.5) * 0.3, z: z + (noise(i, 3) - 0.5) * 0.3 }; });
  for (let n = 0; n < 160; n++) {
    spots.forEach((a, i) => {
      a.x += (a.home[0] - a.x) * 0.015; a.z += (a.home[1] - a.z) * 0.015;
      for (const [k, b] of spots.slice(0, i).entries()) {
        // The first store is larger, so it gets more room.
        const w = k ? 0.51 : 0.62, h = k ? 0.68 : 0.78, dx = (a.x - b.x) / w, dz = (a.z - b.z) / h, d = Math.max(Math.abs(dx), Math.abs(dz));
        if (d < 1) { const push = (1 - d) * 0.25, aside = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * w * push : 0, away = aside ? 0 : Math.sign(dz) * h * push; a.x += aside; a.z += away; b.x -= aside; b.z -= away; }
      }
      for (const road of highways) for (let k = 1; k < road.length; k++) {
        const [[px, pz], [qx, qz]] = [road[k - 1], road[k]], ux = qx - px, uz = qz - pz, t = clamp(((a.x - px) * ux + (a.z - pz) * uz) / (ux * ux + uz * uz)), dx = a.x - px - ux * t, dz = a.z - pz - uz * t, d = Math.hypot(dx, dz) || 1e-3;
        if (d < 0.35) { a.x += (dx / d) * (0.35 - d) * 0.5; a.z += (dz / d) * (0.35 - d) * 0.5; }
      }
      a.x = clamp(a.x, -4.65, 3.75); a.z = clamp(a.z, -3.95, 2);
    });
    if (n % 10 === 9) yield;
  }
  // Albuquerque was the 37th, then came Glenwood Springs, Rio Rancho and San Antonio.
  const [glenwood, albuquerque, rioRancho, sanAntonio] = [colorado([-107.33, 39.33]), newMexico([-106.35, 35]), newMexico([-107.1, 35.45]), texas([-98.6, 29.48])];
  const lots = [...spots.map(({ x, z }) => [x, z]), albuquerque, glenwood, rioRancho, sanAntonio].map(([x, z], i) => ({ x, z, k: i ? 1 + (i * 3 + (i >> 2)) % 4 : 0, n: 0 })), total = [0, 0, 0, 0, 0];
  for (const lot of lots) lot.n = total[lot.k]++;

  const shop = (k: number, wall: string, trim: string, stripe: string, sign: string) => shapeOf(fuse(all(
    B(1.06, 0.05, 0.92, STONE, 0, 0, 0.03), B(1, 0.72, 0.76, wall, 0, 0.05), shape(mirror(gables[k]), wall, 0, 0.77, 0.34, 0.08), B(0.98, 0.03, 0.66, trim, 0, 0.77, -0.04), B(1.06, 0.045, 0.12, trim, 0, 0.75, 0.35), both((s) => B(0.05, 0.2, 0.7, trim, s * 0.48, 0.77)), B(0.2, 0.13, 0.2, STONE, 0.24, 0.8, -0.2),
    B(0.56, 0.5, 0.03, trim, -0.18, 0.13, 0.385), B(0.6, 0.05, 0.1, C.paper, -0.18, 0.1, 0.42), B(0.28, 0.57, 0.03, trim, 0.3, 0.05, 0.385), B(0.2, 0.2, 0.02, stripe, 0.3, 0.08, 0.402),
    // What is in the window.
    solid(new THREE.ConeGeometry(0.075, 0.24, 7), stripe, [-0.33, 0.3, 0.43]), B(0.02, 0.36, 0.025, trim, -0.18, 0.17, 0.425), ...range(3).map((i) => B(0.12 - i * 0.025, 0.05, 0.03, bright[k + i * 3], -0.05, 0.17 + i * 0.055, 0.43)),
    ...range(5).flatMap((i) => [turn(B(0.2, 0.025, 0.24, i % 2 ? C.paper : stripe, -0.4 + i * 0.2, 0.655, 0.47), 0, 0.42), B(0.2, 0.05, 0.015, i % 2 ? C.paper : stripe, -0.4 + i * 0.2, 0.565, 0.577)]),
    k ? shape(signs[k], sign, 0, 0.92, 0.2) : size(put(all(shape(mirror([[0.6, -0.3], [0.6, -0.24], [0, 0.08]]), sign), turn(solid(new THREE.TorusGeometry(0.15, 0.045, 6, 14, 4.4), sign, [0, 0.27, 0]), 0, 0, -1.3)), 0, 1.12, 0.2), 0.75))));
  const kinds = yield* each([[C.gold, OAK, C.paper, C.honey], [C.paper, C.pine, C.teal, C.gold], [BRICK, C.navy, C.honey, C.paper], [C.mint, LAKE, BRICK, C.gold], [C.sand, C.navy, LAKE, BRICK]], ([a, b, c, d], k) => many(shop(Math.max(0, k - 1), a, b, c, d), total[k], "#ffffff"));
  const panes = still(many(join([boxShape(0.5, 0.43, 0.02).translate(-0.18, 0.155, 0.405), boxShape(0.2, 0.24, 0.02).translate(0.3, 0.31, 0.405)]), 40, "#ffe3a1")), lit = panes.material as THREE.MeshLambertMaterial, gold = kinds[0].material as THREE.MeshLambertMaterial;
  lit.emissive.set("#ffc65c"); gold.emissive.set(C.gold);
  yield;

  const cone = (r: number, h: number, color: string, x: number, y: number, z: number, spin: number, sides = 6) => { const g = new THREE.ConeGeometry(r, h, sides, 1, true).translate(0, h / 2, 0).toNonIndexed(); g.computeVertexNormals(); return turn(solid(g, color, [x, y, z]), spin); };
  const clear = (x: number, z: number, room: number) => lots.every((lot) => Math.hypot(lot.x - x, lot.z - z) > room) && highways.every((road) => road.every(([a, b], i) => !i || Math.min(...range(9).map((k) => Math.hypot(mix(road[i - 1][0], a, k / 8) - x, mix(road[i - 1][1], b, k / 8) - z))) > room * 0.75));
  const tall = (n: number, i: number, x: number, z: number, color: string) => cone(0.09 * n, 0.3 * n, color, x, TOP, z, i, 5);
  const sign = (text: string, x: number, z: number) => group([x, TOP, z], both((s) => B(0.05, 0.5, 0.05, C.deep, s * 0.5, 0, -0.03)), plate(text, 0.56, C.paper, 0, 0.36, 0, C.navy, OAK));
  // The Rockies, with fields to the east of them.
  const rockies = yield* each([
    () => [B(9.24, 0.1, 6.62, C.gold, -0.42, 0.07, -1.06, 0.03), B(9.1, 0.13, 6.48, "#4c8a6b", -0.42, TOP - 0.13, -1.06), ...range(24).map((i) => [1.1 + (i % 4) * 0.72, -3.85 + Math.floor(i / 4) * 1.12]).filter(([x, z]) => clear(x, z, 0.55)).map(([x, z], i) => B(0.62, 0.012, 0.9, ["#6d9c62", "#a59a55", "#5d9470", "#b8a662"][Math.floor(noise(i, 4) * 4)], x, TOP, z)), strip(north, 0.17, TOP, "#1d4257"), strip(west, 0.17, TOP, "#1d4257"), strip(north, 0.022, TOP + 0.008, C.honey), strip(west, 0.022, TOP + 0.008, C.honey)],
    () => range(70).map((i) => [-4.75 + noise(i, 5) * 3.9, -4 + noise(i, 6) * 5.9]).filter(([x, z]) => clear(x, z, 0.6) && clear(x, z - 0.55, 0.6)).flatMap(([x, z], i) => { const h = 0.5 + noise(i, 3) * 0.75 * (1 - Math.abs(x + 2.6) / 3.4), r = 0.32 + h * 0.22; return [cone(r, h, i % 2 ? "#3d6f86" : "#46788c", x, TOP, z, i), cone(r * 0.4, h * 0.41, "#e4efec", x, TOP + h * 0.602, z, i)]; }),
    () => range(130).map((i) => [-4.85 + noise(i, 7) * (i < 95 ? 4.4 : 8.8), -4.2 + noise(i, 8) * 6.3]).filter(([x, z]) => clear(x, z, 0.33) && clear(x, z - 0.35, 0.33)).map(([x, z], i) => tall(0.75 + noise(i, 9) * 0.6, i, x, z, i % 2 ? "#2c6353" : "#35705c"))], (list) => fuse(all(...list())));
  const signed = all(sign("Colorado", 2.7, 1.75));
  // Flat hills of red rock and the Rio Grande.
  const mesa = (x: number, z: number, r: number, h: number) => group([x, TOP, z], rod(r * 0.72, r, h * 0.62, "#a85f41", [0, 0, 0], 9), rod(r * 0.68, r * 0.74, h * 0.38, "#c17b56", [0, h * 0.62, 0], 9));
  const south = all(fuse(all(outline(NEW_MEXICO, newMexico, "#c79a66", C.gold), strip([[-105.9, 37], [-106, 36.2], [-106.7, 35.2], [-106.75, 34.2], [-107.1, 33.3], [-106.7, 32.4], [-106.55, 32]].map(newMexico), 0.09, TOP, "#5fa3ad"), ...[[-108.2, 36.3, 0.34, 0.42], [-107.9, 33.9, 0.3, 0.32], [-104, 36, 0.36, 0.46], [-105, 33.5, 0.3, 0.36], [-108.5, 35.2, 0.24, 0.28]].map(([lon, lat, r, h]) => mesa(...newMexico([lon, lat]), r, h)),
    ...range(30).map((i) => newMexico([-108.8 + noise(i, 3) * 5.5, 36.7 - noise(i, 4) * 4.4])).filter(([x, z]) => clear(x, z, 0.4)).map(([x, z], i) => { const b = solid(gem(0.07 + noise(i) * 0.04, 1), "#5d7d4f", [x, TOP + 0.04, z]); b.scale.y = 0.8; return b; }))), sign("New Mexico", -2.5, 5.75));
  yield;
  const east = all(fuse(all(outline(TEXAS, texas, "#8fa463", C.gold), ...range(10).map((i) => texas([-102.4 + (i % 5) * 1.5, 33.3 - Math.floor(i / 5) * 1.4])).map(([x, z], i) => B(0.52, 0.012, 0.5, ["#a9ad68", "#7c9a5c", "#bdb271"][i % 3], x, TOP, z)), strip([[-97.1, 33.8], [-97.4, 31.5], [-98.5, 29.45], [-99.5, 27.6]].map(texas), 0.12, TOP, "#1d4257"),
    ...range(46).map((i) => texas([-101.4 + noise(i, 3) * 7, 33.5 - noise(i, 4) * 3.6])).filter(([x, z], i) => clear(x, z, 0.45) && noise(i, 9) > 0.15).map(([x, z], i) => { const r = 0.09 + noise(i) * 0.05, crown = solid(gem(r, 1), i % 2 ? "#4f7f4d" : "#5f8f57", [x, TOP + r * 1.5, z]); crown.scale.y = 0.75; return all(rod(0.018, 0.024, r * 1.2, "#5b4027", [x, TOP, z], 5), crown); }))), sign("Texas", 3.64, 6.05));
  yield;
  const cars = still(many(shapeOf(fuse(all(B(0.42, 0.12, 0.19, "#ffffff", 0, 0.05), B(0.24, 0.1, 0.17, "#7fa3ad", 0, 0.17), both((s) => B(0.09, 0.08, 0.2, C.deep, s * 0.13, 0.01))))), 8, (i) => bright[i])), shine = glows(40, "#ffc860", 0.3);
  yield;

  const o = new THREE.Object3D(), roads = [north, west].map((road) => { const line = new THREE.CatmullRomCurve3(road.map(([x, z]) => new THREE.Vector3(x, TOP + 0.02, z)), false, "centripetal", 0.01); line.arcLengthDivisions = 60; line.getLengths(); return line; });
  // Where the view is for each year: across, away from the reader, how high it looks and how far off it is.
  const seats = [[-0.45, -1.05, 0.45, 20], [-0.45, -1.05, 0.45, 20], [-0.45, -1.05, 0.45, 20], [-0.45, -1.05, 0.45, 20], [-0.45, 0.75, 0.3, 22.6], [-0.35, 1.55, 0.2, 24.4]];
  let last = -1;
  const model: Model = {
    root: all(...rockies.map((o, i) => enter(o, i ? "stands" : "ground", i * 0.1)), enter(signed, "stands", 0.3), enter(south, "whole", 0), enter(east, "whole", 0), enter(cars, "whole", 0.35), enter(shine, "whole", 0.35), ...[panes, ...kinds].map((o) => enter(o, "whole", 0.3))),
    views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }],
    alive: true,
    update({ p, step, time, light }) {
      const era = Math.min(Math.floor(step), 4), part = step - era, go = clamp(-Math.log(1 - part + 5e-4) / 7.6), [x, z, y, far] = range(4).map((k) => mix(seats[era][k], seats[era + 1][k], ease(part))), turned = p * 0.5 - 0.32, night = ease(p, 0.05, 0.45), tilt = 0.64;
      model.views[0] = model.views[1] = { at: [x, y, z], eye: [x + Math.sin(turned) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(turned) * Math.cos(tilt) * far] };
      light.sun = mix(1, 0.62, night); light.sky = mix(1, 0.8, night); light.warm = night > 0.5 ? "#cfdcff" : "#ffd9ac"; light.cool = night > 0.5 ? "#bccff5" : "#f0e4e8"; light.from = [mix(-15, -9, night), mix(9, 15, night), 8];
      lit.emissiveIntensity = night * 1.1; gold.emissiveIntensity = night * 0.2; shine.power(night);
      cars.place((c, i) => { const line = roads[i % 2], way = i % 4 < 2 ? 1 : -1, t = ((((time * (0.02 + noise(i) * 0.012) + i * 0.19) * way) % 1) + 1) % 1, at = line.getPointAt(t), to = line.getTangentAt(t); put(c, at.x - to.z * 0.045 * way, at.y, at.z + to.x * 0.045 * way, Math.atan2(-to.z * way, to.x * way)).scale.setScalar(0.42 * Math.min(1, t * 25, (1 - t) * 25)); });
      if (step === last) return false;
      last = step;
      // The next states roll out before their first stores open.
      for (const [land, on] of [[south, ease(step, 3.05, 3.7)], [east, ease(step, 4.05, 4.7)]] as const) { land.visible = on > 0.002; land.scale.set(1, mix(0.05, 1, on), Math.max(on, 0.001)); land.position.z = 2.55 * (1 - on); }
      lots.forEach(({ x, z, k, n }, i) => {
        const from = counts[era], to = counts[era + 1], grow = i < from ? 1 : i >= to ? 0 : ease(go, 0.35 + ((i - from) / (to - from)) * 0.4, 0.6 + ((i - from) / (to - from)) * 0.4), s = (i ? S : S * 1.45) * mix(0.6, 1, grow);
        for (const [m, at] of [[kinds[k], n], [panes, i]] as const) { put(o, x, TOP, z).scale.set(s, Math.max(1e-5, (s * grow) / mix(0.6, 1, grow)), s); if (!grow) o.scale.setScalar(1e-5); o.updateMatrix(); m.setMatrixAt(at, o.matrix); m.instanceMatrix.needsUpdate = true; }
        shine.set(i, x - 0.04, TOP + 0.14, z + 0.25, 0.7 * ease(grow, 0.6, 1), i ? 0.32 : 0.75);
      });
    },
  };
  return model;
}
/* The shop is shut. At home, everyone opens the door with a pay slip in hand. */
function* pay(): Making {
  const H = 2.1, FLOOR = 0.16, FRONT = -0.6, DOOR = 3.05;
  /** A home with an open hall behind its door. `door` and `pane` say how wide those are and how far from the middle. */
  const home = (w: number, wall: string, roof: string, tall: number, door: number[], pane: number[], above: number[], i: number) => {
    const hole = (at: number, y: number, wide: number, high: number) => { const h = new THREE.Path(); polygon([[at - wide / 2, y], [at - wide / 2, y + high], [at + wide / 2, y + high], [at + wide / 2, y]])(h as THREE.Shape); return h; }, half = w / 2 - 0.01;
    const frame = (at: number, y: number, wide: number, high: number) => all(both((s) => B(0.08, high + 0.1, 0.1, C.paper, at + s * (wide / 2 + 0.03), y - 0.05, 0.1)), B(wide + 0.22, 0.09, 0.12, C.paper, at, y + high, 0.1), B(wide + 0.26, 0.08, 0.24, C.paper, at, y - 0.08, 0.14));
    const curtains = (at: number, y: number, wide: number, high: number) => all(B(wide + 0.1, high + 0.1, 0.04, "#f6dfa6", at, y - 0.05, -0.3), both((s) => B(wide * 0.24, high, 0.05, [C.teal, C.paper, BRICK][i], at + s * wide * 0.38, y, -0.12)), B(0.04, high, 0.05, C.paper, at, y, -0.02), B(wide, 0.04, 0.05, C.paper, at, y + high * 0.55, -0.02));
    return all(cut((s) => { polygon([[-half, 0], [half, 0], [half, 5.3], [0, 5.3 + tall], [-half, 5.3]])(s); s.holes.push(hole(door[0], 0.02, door[1], DOOR), hole(pane[0], 1.15, pane[1], 1.45), ...above.map((x) => hole(x, 3.85, 0.62, 1))); }, 0.16, wall, [0, 0, 0], 0),
      both((s) => all(B(0.12, 5.3, 2.2, wall, s * (half - 0.06), 0, -1.16), turn(B(Math.hypot(half + 0.16, tall), 0.13, 2.5, roof, s * half * 0.54, 5.25 + tall / 2, -1.05), 0, 0, -s * Math.atan2(tall, half)))), B(w * 0.98, 5.3, 0.1, wall, 0, 0, -2.2), B(0.34, 1, 0.34, CREAM, half * 0.55, 5.3 + tall * 0.35, -1.3), B(0.42, 0.09, 0.42, C.navy, half * 0.55, 6.3 + tall * 0.35, -1.3),
      frame(pane[0], 1.15, pane[1], 1.45), curtains(pane[0], 1.15, pane[1], 1.45), ...above.flatMap((x) => [frame(x, 3.85, 0.62, 1), curtains(x, 3.85, 0.62, 1)]), both((s) => B(0.1, DOOR + 0.06, 0.12, C.paper, door[0] + s * (door[1] / 2 + 0.04), 0, 0.09)), B(door[1] + 0.34, 0.14, 0.2, C.paper, door[0], DOOR + 0.03, 0.11),
      // The hall: a warm wall, a picture and coats on hooks.
      B(w - 0.3, 3.5, 0.06, ["#e9c98f", "#e6d3a8", "#efcf96"][i], 0, 0, -1.9), B(w - 0.3, 0.03, 1.9, OAK, 0, 0.005, -1), B(w - 0.3, 0.1, 0.08, C.paper, 0, 0.03, -1.85), picture(0.5, 0.4, C.mint, C.navy, door[0] - 0.14, 2.3, -1.85), B(0.5, 0.06, 0.05, OAK, door[0] + 0.3, 1.85, -1.84), B(0.2, 0.75, 0.12, bright[i * 3], door[0] + 0.24, 1.1, -1.78, 0.05), B(0.2, 0.68, 0.12, bright[i + 5], door[0] + 0.44, 1.17, -1.76, 0.05),
      // A letterbox, a lamp, a mat and flowers under the window.
      B(0.3, 0.34, 0.14, C.navy, door[0] - door[1] / 2 - 0.27, 1.5, 0.16, 0.03), B(0.2, 0.03, 0.02, C.gold, door[0] - door[1] / 2 - 0.27, 1.72, 0.24), rod(0.07, 0.1, 0.22, "#ffeec2", [door[0] + door[1] / 2 + 0.2, 2.5, 0.2], 10), rod(0.03, 0.11, 0.07, C.navy, [door[0] + door[1] / 2 + 0.2, 2.72, 0.2], 10), B(door[1] * 0.95, 0.03, 0.55, [BRICK, C.pine, LAKE][i], door[0], 0, 0.5),
      B(pane[1] + 0.1, 0.22, 0.24, OAK, pane[0], 0.82, 0.22, 0.02), ...range(14).map((k) => solid(gem(k % 2 ? 0.075 : 0.05, 1), k % 2 ? LEAF : [C.gold, BRICK, C.paper][(k + i) % 3], [pane[0] + (k / 13 - 0.5) * (pane[1] - 0.05), (k % 2 ? 1.05 : 1.12) + noise(k, i) * 0.06, 0.2 + noise(k, 4) * 0.06])));
  };
  const homes: [number, number[], number][] = [[-1.22, [-0.42, 1], 0], [1, [-0.42, 1], 1], [3.62, [-0.6, 1.25], 2]];
  const street = fuse(all(slab(10.6, 6.2, C.navy, [0, 0, -0.1], 0.12), B(10.4, 0.05, 6, "#c3cfc2", 0, 0.11, -0.1), ...range(9).map((i) => B(0.02, 0.01, 3.3, STONE, -4.4 + i * 1.1, 0.158, 1.2)), B(10.4, 0.012, 0.02, STONE, 0, 0.158, 1.5)));
  yield;
  // Each piece folds up on its own when the scene arrives.
  const pieces = yield* each<() => THREE.Object3D[], THREE.Object3D>([
    () => [group([-3.78, FLOOR, FRONT], B(2.66, 4.1, 2.1, C.paper, 0, 0, -1.02), B(2.8, 0.26, 2.4, C.navy, 0, 4.1, -1, 0.04), B(2.68, 0.4, 0.12, STONE, 0, 0, 0.03),
      ...range(7).map((k) => { const color = k % 2 ? C.paper : C.teal, x = (k - 3) * 0.37; return all(turn(B(0.37, 0.05, 0.85, color, x, 2.72, 0.4), 0, 0.5), B(0.37, 0.14, 0.03, color, x, 2.4, 0.785)); }),
      ...[-1.2, 0.36, 1.24].map((x) => B(0.1, 2.3, 0.16, C.navy, x, 0.38, 0.06)), B(1.6, 0.1, 0.3, C.navy, -0.42, 0.34, 0.1), B(2.5, 0.2, 0.3, C.navy, 0.02, 2.56, 0.12), B(1.5, 2.1, 0.04, "#46616b", -0.42, 0.42, 0.04),
      B(0.8, 2.12, 0.06, C.pine, 0.8, 0.38, 0.05), B(0.54, 1, 0.05, SKY, 0.8, 1.32, 0.07), B(0.44, 0.1, 0.05, C.gold, 0.8, 1.06, 0.08), ball(0.045, C.gold, [0.5, 1.2, 0.12]), B(0.8, 0.03, 0.45, BRICK, 0.8, 0, 0.5))],
    () => [group([homes[0][0], FLOOR, FRONT], home(2.2, LAKE, C.navy, 1, homes[0][1], [0.62, 0.6], [-0.5, 0.5], 0))], () => [group([homes[1][0], FLOOR, FRONT], home(2.2, C.honey, BRICK, 0.8, homes[1][1], [0.62, 0.6], [-0.5, 0.5], 1))], () => [group([homes[2][0], FLOOR, FRONT], home(3, "#c4775a", C.navy, 1.15, homes[2][1], [0.78, 0.95], [-0.95, 0, 0.95], 2))],
    () => [put(lamppost(3), -2.55, FLOOR, 1.35), group([-4.95, FLOOR, 0.35], rod(0.28, 0.2, 0.4, BRICK), bush(LEAF, 1.25).translateY(0.34)), put(tree(LEAF, 2.9), -4.3, FLOOR, -3.2), group([0.05, FLOOR, 0.1], rod(0.2, 0.15, 0.3, C.navy), bush("#6f9a5c", 0.85).translateY(0.26)), put(bench(OAK, 1.6), -4.1, FLOOR, 1.5, 0.1)]], (list, i) => enter(fuse(all(...list())), "stands", 0.1 + i * 0.07));
  const shutter = many(new THREE.BoxGeometry(1.5, 0.2, 0.07), 11, (i) => (i % 2 ? C.olive : "#9c964a")), closed = group([-4.2, 2.18, FRONT + 0.26], plate("Closed", 0.42, C.gold, 0, -0.68, 0), both((s) => turn(B(0.02, 0.26, 0.02, C.navy, s * 0.42, -0.24), 0, 0, s * 0.15))), name = plate("Arc Thrift", 0.5, C.pine, -3.78, 3.55, FRONT + 0.12, C.paper);
  yield;
  /** A pay slip with its share in large figures and as a bar. */
  const slip = (share: number) => { const w = 0.7, h = 0.86, paper = drawn(w, h, (c) => { c.fillStyle = share < 1 ? "#4f9d98" : "#c08d2e"; c.fillRect(0, 0, w, 0.22); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "500 0.15px ClubSans, Arial"; c.fillText("Pay", w / 2, 0.165); c.fillStyle = C.navy; c.font = `500 ${share < 1 ? 0.3 : 0.25}px ClubSans, Arial`; c.fillText(`${share * 100}%`, w / 2, 0.52); c.fillStyle = "#d9d3c2"; c.fillRect(0.08, 0.63, w - 0.16, 0.12); c.fillStyle = share < 1 ? "#4f9d98" : "#d2a54b"; c.fillRect(0.08, 0.63, (w - 0.16) * share, 0.12); }, 0, -h / 2, 0.012, "#fffdf6"); return group([0, 0, 0], B(w, h, 0.015, "#fffdf6", 0, -h / 2, 0), paper); };
  const neat = (color: string, ...more: Thing[]) => still(fuse(all(collar(color), ...more)));
  const people = yield* each([
    () => ({ who: lewis(H, INK, neat(SHIRT), { legs: "#8a7a5c" }), share: 0.5, x: -1.72, from: 0.17 }), () => ({ who: actor(C.olive, "#dcb27c", H, { hair: "curls", tint: "#3b2416", seed: 6, legs: "#23425a" }, neat(C.paper)), share: 0.75, x: 0.5, from: 0.24 }),
    () => ({ who: actor(C.gold, "#94613a", H, { hair: "bun", tint: "#1c1714", seed: 13, legs: INK }, neat(C.honey, worn([[0.6, -0.08, 0.08], [0.7, -0.065, 0.065]], C.honey))), share: 1, x: 2.5, from: 0.31 }), () => ({ who: actor(C.teal, C.sand, H, { hair: "short", tint: "#6b4426", glasses: true, power: true, seed: 17, legs: "#3f3a2c" }, neat(C.paper), undefined, C.navy), share: 1, x: 4.12, from: 0.41 })], (make) => { const one = make(); one.who.hands.R.add(still(fuse(all(B(0.02, 0.13, 0.19, "#efe6d0", 0, -0.15, 0.02), B(0.024, 0.02, 0.19, STONE, 0, -0.06, 0.02))))); return { ...one, slip: still(slip(one.share)) }; });
  const doors = homes.map(([x, [at, w], i]) => ({ i, leaf: group([x + at - w / 2, FLOOR + 0.02, FRONT - 0.04], fuse(all(B(w, DOOR - 0.02, 0.09, [C.gold, C.pine, C.teal][i], w / 2, 0, 0, 0.02), B(w * 0.55, 0.8, 0.11, SKY, w / 2, 1.95), ...[0.3, 1.1].map((y) => B(w * 0.6, 0.62, 0.11, [C.honey, "#246b62", LAKE][i], w / 2, y)), ball(0.05, C.navy, [w * 0.88, 1.45, 0.08])))) }));
  const shine = glows(12, "#ffcf78", 0.9);
  yield;
  const root = all(street, ...pieces, ...doors.map(({ leaf }, i) => enter(leaf, "stands", 0.17 + i * 0.07)), ...[shutter, closed, name, shine, ...people.flatMap(({ who, slip }) => [who, slip])].map((o) => enter(o, "whole", 0.4)));
  yield;
  return {
    root,
    views: [{ eye: [-5.2, 5, 22.6], at: [0, 3.05, 0] }, { eye: [3, 4.6, 22.2], at: [0.1, 3, 0] }],
    alive: true,
    update({ p, time, light }) {
      const dusk = ease(p, 0.1, 0.6), shut = ease(p, 0.03, 0.2), swing = clamp((p - 0.18) * 8);
      light.sun = mix(1, 0.72, dusk); light.sky = mix(1, 0.86, dusk); light.warm = dusk > 0.5 ? "#ffd9ae" : "#fff1da"; light.from = [mix(-7, -12, dusk), mix(17, 12, dusk), 12];
      light.lamp = { at: [3.2, 4.2, 3.6], power: 7 * ease(p, 0.45, 0.7), color: "#ffcf86" };
      doors.forEach(({ leaf, i }) => { leaf.rotation.y = 1.75 * ease(p, 0.13 + i * 0.06, 0.22 + i * 0.06); });
      people.forEach(({ who, slip, x, from }, i) => {
        const ride = i === 3, out = ease(p, from, from + 0.17), lift = ease(p, from + 0.17, from + 0.26), idle = Math.sin(time * 0.9 + i * 2) * 0.03, z = mix(FRONT - (ride ? 1.15 : 1.3), ride ? 1.05 : 0.95, ease(out, 0.3, 1)), hall = homes[Math.min(i, 2)], door = hall[0] + hall[1][0], px = mix(mix(door + (i > 1 ? 1.35 : 0.95), door, ease(out, 0, 0.45)), x, ease(out, 0.6, 1)), face = [0.12, 0.06, 0, -0.08][i];
        const show = [0.5 + idle, 0.42, 1.85, -0.35], read = between({ armL: [0.3, 0.05, 1.7, 0.6] }, { armL: [0.85, 0.02, 1.05, 0.5] }, ease(out, 0.35, 0.7)).armL, low = ride ? [0.5, 0.15, 0.9, 0.3] : [0.1, 0.2, 0.35];
        // Nobody shows before the door opens.
        who.visible = slip.visible = p > 0.13 + Math.min(i, 2) * 0.06;
        put(who, px, FLOOR + 0.01, z, face - (ride ? Math.PI / 2 : 0));
        const arms: Pose = between({ armL: read, armR: low, head: [0.32] }, { armL: show, armR: low, head: [Math.max(0, Math.sin(time * 1.3 + i * 1.7)) * 0.08, 0.06, 0.32 + idle] }, lift);
        if (ride) { who.roll(out * 2, 0); who.pose(arms); } else { const t = 5 * out * (1 - out); who.pose({ ...walking((out * 2) / (STRIDE * H), Math.min(1, t)), ...arms, back: [] }); }
        // The slip is read first and then held up to the side.
        const hand = grip(who, "L"), aside = mix(-0.2, 0.26, lift);
        slip.position.set(hand.x + Math.cos(face) * aside + Math.sin(face) * 0.07, hand.y + mix(0.12, 0.34, lift), hand.z - Math.sin(face) * aside + Math.cos(face) * 0.07); slip.rotation.set(mix(-0.9, -0.06, lift), mix(face, 0.02, lift), -0.06 * lift, "YXZ");
      });
      closed.rotation.z = 0.35 * Math.exp(Math.min(0, 0.2 - p) * 12) * Math.cos((p - 0.2) * 40) * swing - 0.04; closed.scale.setScalar(Math.max(1e-4, ease(p, 0.16, 0.22)));
      const halls = [...homes.map(([x, [at], i]) => [x + at, 2, FRONT - 0.7, 0.55 * ease(p, 0.13 + i * 0.06, 0.24 + i * 0.06), 1.3]), ...homes.map(([x, [at, w]]) => [x + at + w / 2 + 0.2, FLOOR + 2.6, FRONT + 0.3, 0.9 * dusk, 0.55]), [-2.55, FLOOR + 3.17, 1.35, 0.9 * dusk, 0.75], ...[0.78, -0.95, 0, 0.95].map((x, k) => [homes[2][0] + x, k ? 4.5 : 2, FRONT + 0.1, 0.4 * dusk, 0.75]), [0, 0, 0, 0, 0.1]];
      halls.forEach(([x, y, z, power, r], i) => shine.set(i, x, y, z, power, r));
      shutter.place((o, i) => { o.position.set(-4.2, Math.min(2.62, 0.66 + i * 0.2 + (1 - shut) * 2.3), FRONT + 0.12); if (o.position.y > 2.61) o.scale.set(0.98, 0.4, 0.5); });
    },
  };
}
/* Graduation at work: a handshake, a ramp up to the stage and caps that people throw and catch. */
function* caps(): Making {
  const H = 1.9, N = 12, STAGE = 0.42, FLOOR = 0.16, WEAR = LAKE, inks = ["#2a1a12", "#3b2416", "#6b4426", "#1c1714", "#8f6234"], ramp = { from: -4.65, to: -1.5 };
  const orb = (r: number, x: number, y: number, z: number, color = "#ffffff", h = 5) => solid(new THREE.SphereGeometry(r, h * 1.5, h), color, [x, y, z]);
  const robe = (color: string) => cloth([[1.05, 0.05, 0.045], [1.02, 0.12, 0.09], [0.96, 0.172, 0.135], [0.7, 0.18, 0.145], [0.4, 0.215, 0.17, 0.012], [0.07, 0.26, 0.2, 0.022]], color, 18, 8, 3);
  const cap = (color: string, tassel: string) => all(solid(new THREE.CylinderGeometry(0.168, 0.176, 0.12, 18).translate(0, -0.045, 0), color), solid(new THREE.BoxGeometry(0.47, 0.024, 0.47).rotateY(Math.PI / 4).translate(0, 0.02, 0), color), B(0.22, 0.012, 0.016, tassel, 0.11, 0.034), B(0.014, 0.14, 0.014, tassel, 0.218, -0.1), rod(0.012, 0.028, 0.1, tassel, [0.218, -0.19, 0], 7));

  // The class stands in two rows behind the stage front. Each one is a few shapes that all of them share.
  const grads = range(N).map((i) => { const row = i < 6 ? 0 : 1, x = (i % 6) * 1.02 - 0.45 + row * 0.5; return { i, x, y: STAGE + row * 0.52, z: -1.15 - row * 1.05, h: H * (0.95 + noise(i, 9) * 0.1), high: 1.5 + noise(i, 4) * 0.9, wait: noise(i, 7) * 1.25 + 0.2, spin: i % 2 ? 1 : -1 }; });
  const gowns = many(shapeOf(fuse(robe("#ffffff"))), N, WEAR);
  yield;
  const stoles = still(many(shapeOf(fuse(both((s) => all(turn(B(0.062, 0.48, 0.02, C.gold, s * 0.075, 0.54, 0.155), 0, 0, s * 0.05), B(0.066, 0.05, 0.022, C.paper, s * 0.066, 0.585, 0.157), orb(0.06, s * 0.09, 0.04, 0.09, "#2a1f18"))))), N, "#ffffff"));
  const heads = still(many(shapeOf(fuse(all(rod(0.048, 0.055, 0.12, "#ffffff", [0, -0.03, 0], 10), orb(0.152, 0, 0.155, 0, "#ffffff", 9), orb(0.024, 0, 0.14, 0.155), both((s) => all(orb(0.028, s * 0.148, 0.15, 0), orb(0.017, s * 0.052, 0.172, 0.142, "#1c1714")))), 0)), N, (i) => wood(i + 3)));
  yield;
  const sleeves = many(lathe([[0, -0.23], [0.075, -0.225], [0.072, -0.1], [0.058, 0], [0, 0.055]], 8), N * 2, WEAR), hands = [many(lathe([[0.06, -0.12], [0.112, -0.135], [0.085, -0.04], [0.066, 0.02], [0, 0.04]], 8), N * 2, WEAR), many(new THREE.SphereGeometry(0.045, 8, 6).translate(0, -0.17, 0), N * 2, (i) => wood((i >> 1) + 3))].map(still);
  const styles = yield* each(["short", "bob", "curls", "long"] as const, (hair, s) => { const who = grads.filter(({ i }) => +"013020120312"[i] === s); return { who, mop: still(many(crowdShapes("stand", { hair }, false).hair.translate(0, -1.06, 0), who.length, (k) => inks[Math.floor(noise(who[k].i, 6) * 5)])) }; });
  yield;
  const hats = many(shapeOf(fuse(cap(C.navy, C.gold), 0)), N, "#ffffff"), crowd = [gowns, stoles, heads, sleeves, ...hands, ...styles.map(({ mop }) => mop), hats];

  const tall = (x: number, z: number) => group([x, FLOOR, z], rod(0.3, 0.22, 0.5, BRICK), ...range(9).map((i) => { const leaf = solid(gem(0.19, 1), LEAF, [0, 0.5, 0]); leaf.scale.set(0.5, 2.7, 0.35); return turn(group([0, 0.5, 0], leaf), i * 2.4, 0, 0.25 + noise(i, 2) * 0.6); }));
  const steps = (ramp.to - ramp.from) / 5, slope = Math.atan2(STAGE - FLOOR, ramp.to - ramp.from);
  // The first of them takes a picture.
  const family = yield* each([[C.gold, 5, 2.85, 2.75, "bun"], [C.pine, 9, 3.85, 2.6, "short"], [BRICK, 3, 4.75, 2.3, "curls"]] as [string, number, number, number, Hair][], ([color, i, x, z, hair], k) => put(all(chair(C.honey, H), folk(color, i, H, { hair, tint: k === 1 ? GRAY : undefined, pose: k ? poses.clap : { armL: [1.5, 0.02, 0.75, 0.5], armR: [1.5, 0.02, 0.75, 0.5] } }, "sit"), ...(k ? [] : [B(0.42, 0.24, 0.03, C.deep, 0, 1.5, 0.8), B(0.36, 0.18, 0.02, SKY, 0, 1.53, 0.785)])), x, FLOOR, z, Math.PI + 0.45));
  yield;
  // Each piece folds up on its own when the scene arrives.
  const pieces = yield* each<() => THREE.Object3D[], THREE.Object3D>([
    () => [B(6.7, STAGE - FLOOR, 4.1, C.navy, 1.88, FLOOR, -1.25, 0.03), planks(6.6, 4, 0).translateX(1.88).translateY(STAGE - 0.155).translateZ(-1.25), B(5.9, 0.52, 1.05, OAK, 2.15, STAGE, -2.3, 0.02), B(6.72, 0.06, 0.05, C.gold, 1.88, STAGE - 0.07, 0.81)],
    // One step up for every twelve along, with an edge and a rail on both sides.
    () => [cut(polygon([[ramp.from, FLOOR], [ramp.to, FLOOR], [ramp.to, STAGE]]), 1.6, C.navy, [0, 0, -0.2], 0), turn(B((ramp.to - ramp.from) / Math.cos(slope), 0.02, 1.44, "#7d9a8c", (ramp.from + ramp.to) / 2, (FLOOR + STAGE) / 2, -0.2), 0, 0, slope), ...[-0.98, 0.58].flatMap((z) => [turn(B((ramp.to - ramp.from) / Math.cos(slope), 0.09, 0.07, C.gold, (ramp.from + ramp.to) / 2, (FLOOR + STAGE) / 2, z), 0, 0, slope), ...range(6).map((i) => rod(0.028, 0.028, 1.12, C.deep, [ramp.from + i * steps, FLOOR + (i / 5) * (STAGE - FLOOR), z])), ...[0.6, 1.12].map((y) => turn(bar((ramp.to - ramp.from) / Math.cos(slope) + 0.1, y > 1 ? OAK : C.deep, 0, 0, 0, y > 1 ? 0.045 : 0.022), 0, 0, slope)).map((o, k) => put(o, (ramp.from + ramp.to) / 2, (FLOOR + STAGE) / 2 + [0.6, 1.12][k], z))])],
    () => [cloth([[5.3, 3.45, 0.06, 0.06, 1.88, -3.45], [STAGE, 3.45, 0.06, 0.09, 1.88, -3.45]], (col) => (col % 4 < 2 ? "#7b2f35" : "#8c3a40"), 90, 3, 26), B(7.2, 0.26, 0.4, C.navy, 1.88, 5.3, -3.45, 0.04), both((s) => ball(0.13, C.gold, [1.88 + s * 3.6, 5.43, -3.45]))],
    () => [B(3.74, 4.4, 0.16, CREAM, -3.41, FLOOR, -3.3), B(3.74, 1.3, 0.1, C.teal, -3.41, FLOOR, -3.2), B(3.74, 0.09, 0.16, C.navy, -3.41, FLOOR + 1.3, -3.18), B(3.8, 0.18, 0.34, C.navy, -3.44, FLOOR + 4.4, -3.26, 0.03), picture(0.95, 0.75, C.mint, C.navy, -4.45, 2.15, -3.18), picture(0.95, 0.75, C.honey, C.pine, -3.35, 2.15, -3.18), picture(0.7, 0.9, C.sand, LAKE, -2.35, 2.05, -3.18), tall(-4.9, -2.5), tall(-2.3, -2.5)],
    () => [-1.05, 0.3, 1.65].map((x, i) => group([x, FLOOR, 1.12], rod(0.17, 0.12, 0.24, BRICK), ...range(7).map((k) => orb(0.085, Math.cos(k * 2.4) * 0.12, 0.3 + noise(k, i) * 0.13, Math.sin(k * 2.4) * 0.12, k % 3 ? [C.gold, C.paper, BRICK][k % 3] : LEAF)))),
    // Families in the front seats.
    () => family], (list, i) => enter(fuse(all(...list())), "stands", 0.08 + i * 0.06));
  const banner = plate("Arc University", 0.8, C.gold, -3.5, 3.35, -3.16, C.navy, C.navy);
  yield;

  /** A graduate who moves, with a cap that turns with the head. */
  const graduate = (color: string, skin: string, look: Look, chair?: string) => {
    const hat = group([0, 1.06 - (chair ? 0.115 : 0), 0], fuse(size(put(cap(C.navy, C.gold), 0, 0.335, 0), 1.1))), band = wornPair([[0.6, 0.05, 0.112], [1.0, 0.045, 0.1]], C.gold, chair ? 0.012 : 0.03), who = actor(color, skin, H, { ...look, legs: color }, fuse(chair ? band : all(robe(color), band)), undefined, chair), { pose } = who;
    hat.rotation.order = "ZXY"; who.hands.L.parent!.add(hat);
    for (const hand of [who.hands.L, who.hands.R]) hand.add(put(solid(lathe([[0.1, 0.03], [0.078, 0.1], [0.058, 0.17]], 10), color), 0, 0.02, 0));
    return Object.assign(who, { pose(next: Pose) { pose(next); const [a = 0, b = 0, c = 0] = next.head ?? []; hat.rotation.set(a, c, -b); } });
  };
  const star = graduate(C.paper, "#c08a55", { hair: "short", tint: "#2a1a12", seed: 3 });
  star.hands.L.add(turn(fuse(all(rod(0.026, 0.026, 0.26, C.paper, [0, -0.13, 0], 10), rod(0.029, 0.029, 0.03, BRICK, [0, -0.015, 0], 10))), 0, 1.2));
  yield;
  const guest = graduate(WEAR, "#dcb27c", { hair: "bob", tint: "#6b4426", seed: 8 }, C.navy);
  yield;
  const boss = lewis(H * 1.03);
  yield;
  const whole = new THREE.Matrix4(), part = new THREE.Matrix4(), bit = new THREE.Matrix4(), o = new THREE.Object3D(), spin = new THREE.Euler();
  /** Moves on from `part` by a step and a turn. */
  const joint = (x: number, y: number, a: number, b: number, c: number, order: THREE.EulerOrder = "XYZ") => part.multiply(bit.makeRotationFromEuler(spin.set(a, b, c, order)).setPosition(x, y, 0));
  const floor = fuse(all(slab(10.8, 7.6, C.navy, [0, 0, 0], 0.12), B(10.6, 0.05, 7.4, "#79b5a0", 0, 0.11, 0), B(0.6, 0.012, 1.5, "#7d9a8c", -4.96, 0.158, -0.2)));
  const root = all(floor, ...pieces, enter(banner, "stands", 0.4), enter(boss, "stands", 0.3), enter(star, "stands", 0.3), enter(guest, "whole", 0.3), ...crowd.map((m) => enter(m, "whole", 0.25)));
  yield;
  const crosses = stroll(H, [0, 0, 3.3, -0.25, -0.5], [0.08, 0.28, 2.2, 0.2, -0.85]);
  return {
    root,
    views: [{ eye: [-5, 4.8, 22.6], at: [0, 2.95, 0] }, { eye: [3, 4.4, 22.2], at: [0, 3.05, 0] }],
    alive: true,
    update({ p, time, light: day }) {
      day.from = [mix(-12, -7, p), 16, 12]; day.warm = "#fff0d2"; day.sun = mix(1, 0.86, ease(p, 0.15, 0.35)); day.lamp = { at: [1.6, 3.6, 3.2], power: 9 * ease(p, 0.2, 0.4), color: "#ffdca0" };
      const idle = Math.sin(time * 0.9) * 0.03, meet = ease(p, 0.27, 0.36), shake = Math.sin(time * 5) * 0.05 * (0.5 + 0.5 * Math.sin(time * 0.7)), w = crosses(p);
      const give: Pose["armR"] = [0.95 + shake, -0.02, 0.32, 0];
      put(boss, 0.85, STAGE, 0.12, mix(0.5, 0.95, meet));
      boss.pose(between({ armL: [0.95, 0.05, 0.95, 0.75], armR: [0.95, 0.05 + Math.sin(time * 5) * 0.08, 0.95, 0.75], head: [0, 0, 0.3] }, { armL: [0.12, 0.16, 0.3], armR: give, head: [0.04, 0, 0.28 + idle], back: [0.06] }, meet));
      put(star, w.x, STAGE, w.z, w.ry);
      star.pose({ ...between(walking(w.turns, w.much * 0.6), { armL: [0.5, 0.1, 1, 0.3], armR: give, head: [0.02, 0, -0.25 + idle] }, meet), back: [0.04 * meet] });
      // Two right hands in one place.
      const reach = grip(boss, "R").sub(grip(star, "R")).multiplyScalar(meet); star.position.x += reach.x; star.position.z += reach.z;
      const far = ease(p, 0, 0.3), x = mix(-4.35, -0.55, far), up = clamp((x - ramp.from) / (ramp.to - ramp.from)), tip = slope * ease(x, ramp.to + 0.35, ramp.to - 0.35), there = ease(p, 0.28, 0.4);
      put(guest, x, mix(FLOOR, STAGE, up) + 0.012, -0.2, -0.45 * there); guest.rotation.z = tip;
      guest.roll(x + 4.4, 1 - there);
      const row = Math.sin(time * 5.4) * 0.1; guest.pose(between(pushing((x + 4.4) / (1.6 * H), Math.min(1, 12 * far * (1 - far))), { armL: [0.95, 0.05 + row, 0.95, 0.75], armR: [0.95, 0.05 + row, 0.95, 0.75], head: [-0.02, 0, 0.2] }, there));
      const ready = ease(p, 0.42, 0.52), throws = ease(p, 0.5, 0.6);
      for (const { i, x, y, z, h, high, wait, spin } of grads) {
        // Every few seconds a cap goes up and comes back to the hands that threw it.
        const t = clamp(((time + wait) % 5.4) / 1.6), go = Math.sin(Math.PI * clamp((((time + wait + 0.35) % 5.4)) / 2.3)) ** 0.5 * throws || 0, rise = 4 * t * (1 - t) * high * throws, sway = Math.sin(time * 0.9 + i * 2) * 0.03;
        o.position.set(x, y, z); o.rotation.set(0, (1.4 - x) * 0.08 + sway, sway * 0.4); o.scale.setScalar(h); o.updateMatrix(); whole.copy(o.matrix);
        for (const m of [gowns, stoles]) m.setMatrixAt(i, whole);
        part.copy(whole); joint(0, 1.06, -0.26 * go, sway * 2, 0); heads.setMatrixAt(i, part);
        for (const { who, mop } of styles) { const k = who.findIndex((g) => g.i === i); if (k >= 0) mop.setMatrixAt(k, bit.makeScale(1, mix(0.84, 1, go), 1).premultiply(part)); }
        const worn = part.clone();
        for (const side of [1, -1]) {
          const n = i * 2 + (side > 0 ? 0 : 1);
          part.copy(whole); joint(side * 0.168, 0.965, -0.1, 0, side * mix(mix(0.13, 2.05, ready), 2.62, go), "ZXY"); sleeves.setMatrixAt(n, part);
          joint(0, -0.21, -mix(mix(0.2, 1.75, ready), 0.35, go), side * 1.57 * ready, 0, "YXZ"); for (const m of hands) m.setMatrixAt(n, part);
        }
        part.copy(worn); joint(0, 0.325, 0, 0, 0); o.position.setFromMatrixPosition(part);
        o.position.y += go * 0.2 * h + rise; o.position.z += go * 0.1; o.rotation.set(-0.3 * go + Math.sin(TAU * t) * 0.6 * throws, sway * 2 + spin * TAU * t * t * (3 - 2 * t), Math.sin(TAU * t + i) * 0.3 * throws * Math.sin(Math.PI * t)); o.scale.setScalar(h); o.updateMatrix(); hats.setMatrixAt(i, o.matrix);
      }
      for (const m of crowd) m.instanceMatrix.needsUpdate = true;
    },
  };
}
export const models: Models = { suit, shirt, stores, pay, caps };
