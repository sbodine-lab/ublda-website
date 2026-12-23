import * as THREE from "three";
import { C, each, ball, beam, between, birds, box, boxShape, clamp, cut, dye, ease, enter, glows, grass, group, hoop, join, many, mix, noise, paint, person, polygon, poses, puffs, range, rod, size, solid, turn, walker, wood, type Backdrop, type Color, type Making, type Models, type Pose, type V3 } from "./kit";

/** Boxes and rods that share one shape and are stretched to size, which makes
    them quick to build. They are only for pieces that go into `still`. */
const cube = boxShape(1, 1, 1), stem = new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
const brick = (w: number, h: number, d: number, color: Color, at: V3 = [0, 0, 0]) => { const m = solid(cube, color, at); m.scale.set(w, h, d); return m; };
const bar = (r: number, h: number, color: Color, at: V3 = [0, 0, 0]) => { const m = solid(stem, color, at); m.scale.set(r, h, r); return m; };
/** A round plate that faces the viewer. */
const disc = (front: number, back: number, d: number, color: Color, at: V3 = [0, 0, 0], sides = 24) => solid(new THREE.CylinderGeometry(front, back, d, sides).rotateX(Math.PI / 2), color, at);
/** A shape from lists of corners. */
function shell(index: number[] | Uint32Array, ...lists: (number[] | Float32Array)[]) {
  const g = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1));
  lists.forEach((list, i) => g.setAttribute(["position", "normal", "color"][i], new THREE.BufferAttribute(list instanceof Float32Array ? list : new Float32Array(list), 3)));
  return g;
}
/** Everything that stands still in one drawing, people and trees too, each
    piece a little deeper at its foot. */
function still(...parts: THREE.Object3D[]) {
  const all: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] = [], from = group([0, 0, 0], ...parts), turned = new THREE.Matrix3();
  from.updateMatrixWorld(true);
  from.traverse((o) => { if (o instanceof THREE.Mesh) all.push(o); });
  let points = 0, corners = 0, base = 0, next = 0;
  for (const { geometry: g } of all) { points += g.attributes.position.count; corners += g.index ? g.index.count : g.attributes.position.count; }
  const position = new Float32Array(points * 3), normal = new Float32Array(points * 3), color = new Float32Array(points * 3), index = new Uint32Array(corners);
  for (const m of all) {
    const { position: p, normal: n, color: c } = m.geometry.attributes, order = m.geometry.index?.array, [P, N, Q] = [p.array, n.array, c?.array], e = m.matrixWorld.elements, w = turned.getNormalMatrix(m.matrixWorld).elements, tint = m.material.color, end = (base + p.count) * 3;
    let low = Infinity, high = -Infinity;
    for (let k = base * 3, i = 0; k < end; k += 3, i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], u = N[i], v = N[i + 1], t = N[i + 2], tall = e[1] * x + e[5] * y + e[9] * z + e[13];
      position[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; position[k + 1] = tall; position[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const a = w[0] * u + w[3] * v + w[6] * t, b = w[1] * u + w[4] * v + w[7] * t, d = w[2] * u + w[5] * v + w[8] * t, l = 1 / (Math.sqrt(a * a + b * b + d * d) || 1);
      normal[k] = a * l; normal[k + 1] = b * l; normal[k + 2] = d * l;
      if (tall < low) low = tall;
      if (tall > high) high = tall;
    }
    for (let k = base * 3, i = 0; k < end; k += 3, i += 3) {
      const dim = Q || high - low < 0.1 ? 1 : Math.min(1, 0.86 + (0.2 * (position[k + 1] - low)) / (high - low));
      color[k] = (Q ? Q[i] : tint.r) * dim; color[k + 1] = (Q ? Q[i + 1] : tint.g) * dim; color[k + 2] = (Q ? Q[i + 2] : tint.b) * dim;
    }
    const total = order ? order.length : p.count;
    for (let i = 0; i < total; i++) index[next++] = base + (order ? order[i] : i);
    base += p.count;
  }
  return group([0, 0, 0], solid(shell(index, position, normal, color), dye));
}
/** A flat plate of any rounded outline, seen from above. */
function plate(points: [number, number][], h: number, color: Color, y = 0) {
  const n = points.length, p: number[] = [0, y + h, 0], q: number[] = [0, 1, 0], index: number[] = [];
  points.forEach(([x, z], i) => { const l = Math.hypot(x, z), k = 1 + i * 3, e = 1 + ((i + 1) % n) * 3; p.push(x, y + h, z, x, y + h, z, x, y, z); q.push(0, 1, 0, x / l, 0.2, z / l, x / l, 0, z / l); index.push(0, e, k, k + 1, e + 1, k + 2, e + 1, e + 2, k + 2); });
  return solid(shell(index, p, q), color);
}
/** An uneven round outline, like a clearing. */
const blob = (rx: number, rz: number, seed = 0, x = 0, z = 0) => range(56).map((i): [number, number] => { const a = (i / 56) * Math.PI * 2, r = 1 + 0.035 * Math.sin(a * 3 + seed) + 0.025 * Math.sin(a * 5 + seed * 2); return [x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r]; });
/** Up and down again between a and b. */
const bump = (v: number, a: number, b: number) => Math.sin(Math.PI * clamp((v - a) / (b - a)));
/** A pebble: round, with few sides. */
const pebble = new THREE.SphereGeometry(1, 8, 6), dot = (r: number, color: Color, at: V3) => size(solid(pebble, color, at), r);
/** Both arms up and out. */
const hurrah: Pose = { armL: [0.15, 2.55, 0.25], armR: [0.15, 2.65, 0.3], head: [-0.15] };
const calm = (o: THREE.Object3D) => { o.traverse((m) => { m.castShadow = false; }); return o; };

/* A logging camp in the 1820s. Seven pines stand in front of the cabin. They
   come down one at a time like petals, the tally goes up and the camp comes
   into view. */
const FELL = [0.12, 0.295, 0.47, 0.63, 0.555, 0.38, 0.205]; // when each tree goes, from left to right
function* camp(): Making {
  // Each skirt of needles hangs in points.
  const skirts = range(6).map((k) => { const g = new THREE.ConeGeometry(0.62 - k * 0.09, 0.86 - k * 0.05, 14, 1, true).translate(0, 0.42, 0), p = g.attributes.position; for (let n = 15; n < p.count; n += 2) p.setXYZ(n, p.getX(n) * 0.8, p.getY(n) + 0.12, p.getZ(n) * 0.8); g.computeVertexNormals(); return g; }), under = new THREE.CircleGeometry(1, 12).rotateX(Math.PI / 2);
  const pine = still(rod(0.075, 0.15, 1.5, "#6f4a2a"), bar(0.16, 0.03, C.sand), ...skirts.map((g, k) => group([0, 1.08 + k * 0.45, 0], turn(solid(g, "#2f7d72"), k * 0.7), size(solid(under, "#2f7d72", [0, 0.13, 0]), 0.5 - k * 0.075))), ...[0.5, 0.75, 0.95].map((y, k) => turn(bar(0.015, 0.22, "#6f4a2a", [0, y, 0]), k * 2, 0, 1.1)));
  yield;
  const needles = (pine.children[0] as THREE.Mesh).geometry, SHADE = "#a2b4ba", dark = paint(SHADE, { vertexColors: true }); // the darker pines are the same tree in another tint
  const trees = FELL.map((at, i) => {
    const a = [-90, -60, -29, 1, 31, 61, 90][i] * Math.PI / 180, r = i === 3 ? 2.5 : 2.05, x = Math.sin(a) * r, z = -1.5 + Math.cos(a) * r, h = [0.9, 0.98, 0.82, 1.1, 0.9, 0.94, 0.9][i];
    const tree = size(solid(needles, i % 2 ? dark : dye), h);
    const swing = group([0, 0, 0], tree);
    return { at, x, z, a, h, tree, swing, all: enter(turn(group([x, 0.52, z], swing), a), "stands", 0.2 + i * 0.03) };
  });
  const fallen = (i: number, p: number) => clamp((p - trees[i].at) / 0.1);

  // Far trees are cut paper, each row paler, with mist lying between them.
  const leaf = shell(range(18), [-0.07, -0.3, 0, 0.07, -0.3, 0, 0, 1.6, 0, ...range(5).flatMap((k) => [-0.92 + k * 0.16, 0.45 + k * 0.66, 0, 0.92 - k * 0.16, 0.45 + k * 0.66, 0, 0, 1.55 + k * 0.62, 0])], range(18).flatMap(() => [0, 0, 1]));
  const card = (r: number, a: number, h: number, color: string) => { const m = turn(solid(leaf, color, [Math.sin(a) * r, 0.25, -Math.cos(a) * r]), -a * 0.6); m.scale.set(h / 4, h / 4, 1); return m; };
  const far = calm(still(...range(17).map((i) => card(6.1 + (i % 2) * 0.09, -1.14 + i * 0.1425, 4.2 + noise(i, 3) * 1.3, "#a6d3c8")), ...range(15).map((i) => card(5.55 + (i % 2) * 0.09, -1.08 + i * 0.154, 3.1 + noise(i, 4) * 1.2, "#85bdb1"))));
  const woods = many(needles, 13, (i) => (i % 3 === 1 ? "#ffffff" : SHADE));
  woods.place((o, i) => { const a = -1.36 + i * 0.227, r = 4.85 + (i % 2) * 0.35 - noise(i, 6) * 0.2; o.position.set(Math.sin(a) * r, 0.24, -Math.cos(a) * r); o.rotation.y = i; o.scale.setScalar(0.98 + noise(i, 5) * 0.45); });
  const mist = glows(9, "#dff1ea", 1.5);

  const log = (l: number, r = 0.13, color = "#8a5b2c") => group([0, 0, 0], turn(bar(r, l, color, [l / 2, 0, 0]), 0, 0, Math.PI / 2), ...[-1, 1].map((s) => turn(bar(r * 0.8, 0.02, C.sand, [s * l / 2 + (s < 0 ? 0 : 0.02), 0, 0]), 0, 0, Math.PI / 2)));
  const at = (x: number, y: number, z: number, o: THREE.Object3D, yaw = 0) => turn(group([x, y, z], o), yaw);
  const shake = "#5d6f5a";
  const cabin = group([0.1, 0.27, -3.25],
    ...range(7).flatMap((i) => [at(0, 0.12 + i * 0.22, 0.95, log(3.3, 0.12, i % 2 ? "#8a5b2c" : "#7b4f26")), ...[-1.45, 1.45].map((x) => at(x, 0.2 + i * 0.22, 0, log(2.3, 0.12, i % 2 ? "#7b4f26" : "#8a5b2c"), Math.PI / 2))]),
    cut(polygon([[-1.45, 0], [1.45, 0], [0, 0.95]]), 0.12, "#8a5b2c", [0, 1.62, 0.9], 0.01), brick(2.8, 1.6, 0.1, "#6b4422", [0, 0, -0.9]),
    ...[-1, 1].flatMap((s) => [turn(brick(2.05, 0.08, 2.5, shake, [s * 0.88, 2.04, 0]), 0, 0, -s * 0.585), ...range(4).map((k) => turn(brick(0.05, 0.05, 2.52, "#4c5d4a", [s * (0.35 + k * 0.42), 2.46 - k * 0.278, 0]), 0, 0, -s * 0.585))]),
    brick(0.66, 1.16, 0.08, "#4a2f18", [0, 0, 1.06]), brick(0.54, 1.06, 0.1, "#b5674a", [0, 0, 1.07]), ball(0.035, C.gold, [0.18, 0.52, 1.14]), brick(0.9, 0.1, 0.4, "#a8763b", [0, -0.03, 1.3]),
    ...[-0.93, 0.93].flatMap((x) => [brick(0.62, 0.56, 0.08, "#4a2f18", [x, 0.6, 1.06]), brick(0.48, 0.42, 0.1, "#ffe3a0", [x, 0.67, 1.07]), brick(0.04, 0.42, 0.13, "#4a2f18", [x, 0.67, 1.07]), brick(0.48, 0.04, 0.13, "#4a2f18", [x, 0.86, 1.07])]),
    ...range(9).map((k) => box(0.36 + noise(k) * 0.05, 0.22, 0.36, k % 2 ? "#8b8b7d" : "#a09f90", [0.98, 1.6 + k * 0.17 - 0.2, -0.45], 0.05)).slice(0, 8));
  yield;
  const wheel = (x: number, z: number, r: number) => group([x, r, z], solid(new THREE.TorusGeometry(r - 0.04, 0.045, 6, 24), "#4a2f18"), ...range(4).map((i) => turn(group([0, 0, 0], brick(0.04, r * 2 - 0.1, 0.04, "#a8763b", [0, 0.05 - r, 0])), 0, 0, (i * Math.PI) / 4)), turn(bar(0.07, 0.14, "#4a2f18", [0, 0, -0.07]), 0, Math.PI / 2));
  const wagon = turn(group([4.0, 0.24, 2.35], brick(2.2, 0.1, 1.05, "#a8763b", [0, 0.5, 0]), ...[-0.55, 0.55].flatMap((z) => [wheel(-0.7, z * 1.13, 0.36), wheel(0.72, z * 1.13, 0.42), ...[-1, 1].map((x) => brick(0.06, 0.75, 0.06, "#6f4a2a", [x, 0.5, z * 0.92]))]),
    ...[[0, -0.29], [0, 0], [0, 0.29], [0.245, -0.145], [0.245, 0.145], [0.49, 0]].map(([y, z], i) => at(0.05 * (i % 2), 0.75 + y, z, log(2.5 - (i % 3) * 0.12, 0.142))), turn(bar(0.03, 1.1, "#6f4a2a", [-1.1, 0.4, 0]), 0, 0, 1.35)), 1.15);
  const board = turn(group([-4.05, 0.24, 2.75], ...[-1.02, 1.02].map((x) => rod(0.075, 0.09, 1.62, "#6f4a2a", [x, 0, -0.1])), ...range(3).map((i) => box(2.36, 0.365, 0.1, i % 2 ? "#74491f" : "#85552b", [noise(i) * 0.06, 0.36 + i * 0.375, 0], 0.03))), 0.2);
  // Four strokes, one across them and two more.
  const marks = many(boxShape(0.13, 1, 0.07).translate(0, -0.5, 0), 7, C.gold);
  marks.position.copy(board.position); marks.rotation.copy(board.rotation);
  const stand = (i: number, side: number, d: number) => { const t = trees[i]; return [t.x + Math.cos(t.a) * side * d, t.z - Math.sin(t.a) * side * d]; };
  const fire = group([-0.35, 0.27, -1.15], ...range(9).map((i) => dot(0.075, i % 2 ? "#8b8b7d" : "#a09f90", [Math.cos(i * 0.7) * 0.3, 0.03, Math.sin(i * 0.7) * 0.3])), ...range(4).map((i) => turn(rod(0.035, 0.04, 0.42, "#5b4027", [Math.sin(i * 1.57) * 0.17, 0, Math.cos(i * 1.57) * 0.17]), i * 1.57, -0.5)),
    ...[-0.42, 0.42].map((x) => rod(0.022, 0.025, 0.8, "#4a2f18", [x, 0, 0])), turn(bar(0.02, 0.96, "#4a2f18", [0.48, 0.78, 0]), 0, 0, Math.PI / 2), rod(0.13, 0.1, 0.17, C.deep, [0, 0.42, 0]), hoop(0.12, 0.012, C.deep, [0, 0.6, 0], Math.PI));
  yield;
  const dog = turn(group([1.75, 0.25, 4.15], box(0.24, 0.26, 0.42, "#94613a", [0, 0.2, -0.04], 0.1), box(0.23, 0.34, 0.2, "#94613a", [0, 0.2, 0.12], 0.09), ball(0.13, "#94613a", [0, 0.63, 0.2]), box(0.1, 0.09, 0.15, C.sand, [0, 0.54, 0.29], 0.04), ball(0.026, C.deep, [0, 0.61, 0.37]), ...[-1, 1].flatMap((s) => [brick(0.05, 0.14, 0.09, "#4a2f18", [s * 0.12, 0.58, 0.18]), bar(0.035, 0.24, C.sand, [s * 0.075, 0, 0.16]), rod(0.045, 0.04, 0.24, "#94613a", [s * 0.085, 0, -0.17]), ball(0.017, "#1c1714", [s * 0.05, 0.67, 0.315])]), turn(rod(0.018, 0.03, 0.26, "#94613a", [0, 0.4, -0.23]), 0, -0.6)), -2.5);
  yield;
  const sitting = size(group([-1.05, 0.26, -1.1], turn(person("#3f6f8a", wood(3), 1, { pose: { ...poses.sit, armL: [0.95, 0.1, 0.5], armR: [0.95, 0.1, 0.6] }, seed: 5, hair: "wrap", tint: C.mint }), 1.4), rod(0.2, 0.22, 0.27, "#6f4a2a")), 0.95);
  yield;
  const ground = still(sitting, plate(blob(5.95, 5.75), 0.24, "#86b594"), plate(blob(4.7, 4.1, 1, 0, 0.75), 0.06, C.sand, 0.2),
    ...trees.map((t) => group([t.x, 0.24, t.z], rod(0.17 * t.h, 0.22, 0.27, "#6f4a2a"), rod(0.15 * t.h, 0.15 * t.h, 0.02, C.sand, [0, 0.26, 0]), rod(0.44, 0.46, 0.03, "#e3bd78", [0, 0.012, 0]))),
    ...range(16).map((i) => { const a = i * 2.4, r = 4.7 + noise(i, 8) * 0.9; return dot(0.08 + noise(i) * 0.08, i % 3 ? "#6fa283" : "#a7a99a", [Math.cos(a) * r, 0.25, Math.sin(a) * r]); }), fire,
    dog, group([2.75, 0.26, -2.2], rod(0.27, 0.27, 0.4, "#a8763b"), rod(0.275, 0.275, 0.05, "#4a2f18", [0, 0.07, 0]), rod(0.275, 0.275, 0.05, "#4a2f18", [0, 0.28, 0])), group([-2.35, 0.26, -2.6], at(0, 0.12, 0, log(0.6, 0.11)), at(0, 0.12, 0.24, log(0.6, 0.11)), at(0, 0.31, 0.12, log(0.6, 0.11))));
  yield;

  const axe = () => { const a = still(brick(0.045, 0.78, 0.04, "#c08a55", [0, -0.62, 0]), cut(polygon([[-0.05, 0.05], [0.05, 0.06], [0.24, 0.13], [0.24, -0.13], [0.05, -0.03], [-0.05, -0.03]]), 0.05, "#cfd8d4", [0, -0.55, 0], 0.01)); return calm(a); };
  const [red, gold, blue, green] = [walker("#b5674a", wood(2), 1.14, { legs: C.navy, hair: "wrap", shoes: C.deep, tint: C.navy, seed: 3 }), walker(C.gold, wood(9), 1.14, { legs: "#23425a", hair: "short", seed: 8 }), walker("#3d7f8c", wood(4), 1.14, { legs: "#3f3a2c", hair: "short", tint: "#1c1714", seed: 2 }), walker("#b5674a", wood(12), 1.12, { legs: C.deep, hair: "wrap", tint: C.gold, seed: 6 })];
  yield;
  [red, gold].forEach((m, c) => m.hands.R.add(turn(axe(), c ? 0 : Math.PI)));
  const teller = walker(C.navy, wood(1), 1.1, { legs: "#8a7a5c", hair: "short", shoes: "#b5674a", seed: 4 });
  teller.position.set(-2.62, 0.25, 3.6);
  const saw = still(cut(polygon([[-0.78, 0.13], ...range(49).map((i): [number, number] => [-0.77 + i * 0.032, i % 2 ? -0.05 : 0]), [0.78, 0.13]]), 0.02, "#cfd8d4", [0, 0, 0], 0), ...[-0.8, 0.8].map((x) => bar(0.03, 0.34, "#c08a55", [x, -0.06, 0])));
  calm(saw);
  const chips = many(new THREE.BoxGeometry(0.075, 0.02, 0.05), 30, (i) => (i % 3 ? C.sand : "#e3bd78")), dust = puffs(10, "#e9dcb4", 0.2), smoke = puffs(9, "#f4f6f1", 0.32), flock = birds(9, C.navy, 0.27), lights = glows(4);
  yield;
  chips.castShadow = false;
  const tufts = grass(36, (i) => { const a = i * 2.4, r = 5.05 + noise(i, 9) * 0.75; return [Math.cos(a) * r, 0.23, Math.sin(a) * r * 0.96]; }, (i) => (i % 3 ? "#5f9a78" : "#79ab7f"), 0.3);
  const crews = [{ m: red, own: [0, 1, 2], side: -1 }, { m: gold, own: [6, 5, 4], side: 1 }];
  const raised: Pose = { armL: [2.65, 0.05, 1.05, 0.62], armR: [2.75, 0.05, 1.05, 0.62], back: [-0.14, 0, 0.25], legL: [0.32, 0.12, 0.1], legR: [-0.25, 0.12, 0.2], drop: 0.02 }, struck: Pose = { armL: [0.98, 0.05, 0.3, 0.62], armR: [0.98, 0.05, 0.3, 0.62], back: [0.42, 0, -0.1], legL: [0.4, 0.12, 0.35], legR: [-0.28, 0.12, 0.25], drop: 0.05, head: [-0.1] };
  const resting: Pose = { armL: [0.5, 0.55, 1.9, 0.9], armR: [0.35, 0.16, 0.25], back: [-0.04, 0.05], head: [-0.12] };
  /** Up slowly, down fast. */
  const swing = (t: number) => { const s = ((t % 1) + 1) % 1; return s < 0.62 ? ease(s, 0, 0.6) : 1 - ease(s, 0.62, 0.75) ** 2; };
  const hits = range(2).map(() => ({ x: 0, z: 0, s: 0, on: false, side: 1 }));
  const spot = (c: number, k: number) => { const { own, side } = crews[c]; if (k < 3) return stand(own[k], side, 0.78); const t = trees[own[1]]; return [t.x + Math.sin(t.a) * 1.95 - Math.cos(t.a) * side * 0.86, t.z + Math.cos(t.a) * 1.95 + Math.sin(t.a) * side * 0.86]; };
  let counted = -1;
  yield;
  const root = group([0, 0, 0], enter(ground, "ground"), enter(far, "stands", 0.05), enter(woods, "stands", 0.12), enter(still(cabin), "stands", 0.2), enter(still(wagon), "stands", 0.42), enter(still(board), "stands", 0.4), enter(marks, "whole", 0.55), ...trees.map((t) => t.all), enter(mist, "whole", 0.3), red, gold, blue, green, teller, saw, chips, dust, enter(smoke, "whole", 0.5), flock, enter(lights, "whole", 0.5), tufts);
  yield;
  return {
    root,
    views: [{ eye: [-7.7, 6.3, 21.8], at: [-0.1, 2, 0.1] }, { eye: [3.4, 7.5, 22], at: [-0.1, 1.75, 0.2] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-13, -5, p), mix(9, 16, p), 12]; light.warm = p < 0.5 ? "#ffe6bd" : "#fff1da"; light.sun = 1.05;
      trees.forEach((t, i) => {
        // It leans and creaks before it goes, and bounces once.
        const f = fallen(i, p), go = clamp((f - 0.3) / 0.5), lean = ease(f, 0, 0.35) * 0.07, rest = f > 0.8 ? Math.abs(Math.sin((f - 0.8) * 15.7)) * 0.05 * (1 - f) * 5 : 0;
        t.swing.rotation.set(lean + go * go * 1.48 - rest, 0, Math.sin(time * 17 + i) * 0.012 * bump(f, 0, 0.4) + Math.sin(time * 0.9 + i) * 0.008 * (1 - go));
        t.swing.position.y = -0.1 * go; t.tree.scale.z = t.h * mix(1, 0.66, go);
      });
      const order = [0, 6, 1, 5, 2, 4, 3], tally = order.map((i) => ease(p, trees[i].at + 0.085, trees[i].at + 0.115)), sum = tally.reduce((a, b) => a + b, 0);
      if (sum !== counted) {
        counted = sum;
        marks.place((o, i) => { const five = i === 4, x = five ? -0.42 : -0.86 + (i > 4 ? i - 1 : i) * 0.31 + (i > 4 ? 0.17 : 0); o.position.set(x, 0.92, five ? 0.16 : 0.09); o.rotation.z = five ? 1.02 : (noise(i, 2) - 0.5) * 0.12; const s = tally[i]; o.scale.set(s ? 1 + 0.6 * (1 - s) : 0, (five ? 1.4 : 0.86) * s, 1); });
      }
      const making = Math.max(...order.map((i) => bump(p, trees[i].at + 0.06, trees[i].at + 0.14)));
      teller.rotation.y = mix(0.35, -0.9, making);
      teller.pose(between(poses.relaxed, { armL: [0.05, 0.14, 0.2], armR: [1.75, 0.35, 0.35], head: [-0.05, 0, -0.35], back: [0.03] }, making));

      crews.forEach(({ m, own, side }, c) => {
        // From tree to tree, and in the end back to the second one to trim it.
        const k = own.filter((i) => p > trees[i].at + 0.075).length, t = trees[own[k]] ?? trees[own[1]], [x1, z1] = spot(c, k), [x0, z0] = spot(c, Math.max(0, k - 1));
        const gone = k ? clamp((p - trees[own[k - 1]].at - 0.075) / 0.055) : 1, w = ease(gone), f = k > 2 ? 0 : fallen(own[k], p), beat = time * 0.62 + c * 0.45, l = k > 2 ? 1.95 : 0, tx = t.x + Math.sin(t.a) * l, tz = t.z + Math.cos(t.a) * l;
        m.position.set(mix(x0, x1, w), 0.26, mix(z0, z1, w));
        m.rotation.y = gone < 1 ? Math.atan2(x1 - x0, z1 - z0) : Math.atan2(tx - x1, tz - z1);
        if (gone < 1) m.walk(w * Math.hypot(x1 - x0, z1 - z0), bump(gone, 0, 1), { armR: [0.5, 0.1, 1.3, 0.3] });
        else m.pose(between(between(struck, raised, swing(beat)), resting, ease(f, 0, 0.25)));
        Object.assign(hits[c], { x: tx, z: tz, s: ((beat % 1) + 1) % 1, on: gone === 1 && f < 0.05, side });
      });
      // The big one in the middle takes two people and the whole time.
      const big = trees[3], f = fallen(3, p), done = ease(p, 0.72, 0.78), pull = Math.sin(time * 2.6) * (1 - ease(f, 0, 0.2)), ax = Math.cos(big.a), az = -Math.sin(big.a);
      saw.position.set(big.x + ax * pull * 0.14, mix(0.53, 0.29, done), big.z + az * pull * 0.14 - bump(done, 0, 1) * 0.1 - done * 0.42); saw.rotation.set(done * 1.5, big.a, 0);
      ([[blue, -1], [green, 1]] as const).forEach(([m, s]) => {
        const pulling = pull * s;
        m.position.set(big.x + ax * s * 1.06, 0.26, big.z + az * s * 1.06); m.rotation.y = mix(big.a - (s * Math.PI) / 2, s * -0.5, done);
        m.pose(between({ back: [0.72 - pulling * 0.13], head: [-0.4], armL: [1.0 - pulling * 0.35, 0.02, 0.25 + pulling * 0.45, 0.3], armR: [1.0 - pulling * 0.35, 0.02, 0.25 + pulling * 0.45, 0.3], legL: [0.75, 0.14, 0.85], legR: [-0.2, 0.14, 0.5], drop: 0.1 }, s > 0 ? hurrah : { ...poses.raise, head: [-0.15] }, done));
      });
      chips.place((o, i) => {
        const c = i % 3, n = Math.floor(i / 3), saws = c === 2, from = saws ? { x: big.x, z: big.z, s: (time * 0.8 + n * 0.1) % 1, on: f < 0.05, side: n % 2 ? 1 : -1 } : hits[c];
        const t = saws ? from.s : clamp((from.s + 0.26) % 1 / 0.45), a = noise(i, 2) * 2.4 + (from.side < 0 ? 2 : -1), r = (saws ? 0.3 : 0.75) * t * (0.5 + noise(i, 3));
        if (!from.on || t >= 1) { o.scale.setScalar(0); return; }
        o.position.set(from.x + Math.cos(a) * r, 0.3 + (saws ? 0.22 * (1 - t) : 0.25 + 1.9 * t * (1 - t) * (0.6 + noise(i, 4) * 0.7) - 0.24 * t), from.z + 0.16 + Math.sin(a) * r * 0.6); o.rotation.set(t * 9 + i, i, t * 7); o.scale.setScalar(saws ? 0.6 : 1);
      });
      const down = order.find((i) => fallen(i, p) > 0.72 && fallen(i, p) < 1);
      dust.visible = down !== undefined;
      if (down !== undefined) { const t = trees[down], s = clamp((fallen(down, p) - 0.72) / 0.28); dust.place((o, i) => { const l = 1.1 + (i / 10) * 2.6, d = (i % 2 ? 1 : -1) * (0.35 + s * 0.45); o.position.set(t.x + Math.sin(t.a) * l + Math.cos(t.a) * d, 0.32 + s * 0.3, t.z + Math.cos(t.a) * l - Math.sin(t.a) * d); const k = Math.sin(Math.PI * s) * (0.7 + noise(i) * 0.8); o.rotation.y = i; o.scale.set(k * 1.5, k * 0.6, k); }); }
      flock.fly(time, (i, at) => {
        const n = i % 7, t = trees[n], up = ease(p, t.at + 0.015, t.at + 0.13), a = time * 0.32 + i * 0.9 + p * 3, r = 3.1 + (i % 3) * 0.7;
        at.set(mix(t.x, Math.cos(a) * r, up), mix(2.2, 4.9 + (i % 4) * 0.42, up) + bump(up, 0, 1) * 0.6, mix(t.z, -0.8 + Math.sin(a) * r * 0.55, up));
        return Math.PI - a;
      });
      smoke.place((o, i) => { const t = (time * 0.13 + i / 9) % 1; o.position.set(1.08 + t * t * 1.5 + (noise(i) - 0.5) * 1.1 * t, 3 + t * 2.1, -3.7 + (noise(i, 2) - 0.5) * 0.9 * t); o.scale.setScalar(ease(t, 0, 0.12) * (1 - ease(t, 0.55, 1)) * (0.45 + t * 1.3) * (0.7 + noise(i, 3) * 0.5)); });
      range(9).forEach((i) => { const a = -1.3 + i * 0.325 + Math.sin(time * 0.09 + i * 2) * 0.1, r = i % 2 ? 5.2 : 5.7; mist.set(i, Math.sin(a) * r, 1.1 + (i % 3) * 0.3, -Math.cos(a) * r, 0.75, 1.5 + noise(i) * 0.5); });
      const flick = 0.75 + Math.sin(time * 6) * 0.06 + Math.sin(time * 9.7) * 0.05;
      lights.set(0, -0.35, 0.55, -1.12, flick, 0.62, "#ff9f45"); lights.set(1, -0.83, 1.15, -2.1, 0.45, 0.6); lights.set(2, 1.03, 1.15, -2.1, 0.45, 0.6); lights.set(3, -0.35, 0.42, -1.05, 0.9, 0.24, "#ffd27a");
    },
  };
}
/* The ring of answers. Taller is better, and the highest peak is at bar 66. */
const heights = range(96).map((i) => {
  const a = (i / 96) * Math.PI * 2;
  return 0.35 + 0.95 * (0.5 + 0.5 * Math.sin(a * 3 + 0.6)) + 1.9 * Math.exp(-(((i - 66) / 5) ** 2)) + 0.4 * noise(i);
});
const R = 4.5, PEAK = 66;
const around = (bar: number, r = R): [number, number] => { const a = (bar / 96) * Math.PI * 2 + 0.6; return [Math.cos(a) * r, Math.sin(a) * r]; };
const height = (bar: number) => 0.2 + heights[((bar % 96) + 96) % 96];
/** The top of the ring between two bars, so nothing jumps on the way past. */
const over = (bar: number) => mix(height(Math.floor(bar)), height(Math.ceil(bar)), bar - Math.floor(bar));
/** Bars between 0 and 96 that are the shorter way round from another one. */
const nearest = (bar: number, from: number) => bar + 96 * Math.round((from - bar) / 96);
type Stop = { bar: number; r: number; y: number };
/* Ten of the best solvers and ten picked at random look for the highest bar.
   The best stop together on the same two hills. The others spread out, and one
   finds the top. After a new puzzle, the team that did better stands there. */
function* team(): Making {
  const huddle = (j: number, row: number, wide: number): [number, number] => [(j - 2) * wide + (row ? wide / 2 : 0), row ? R + 0.25 : R - 0.24];
  const goals = [range(10).map((i) => (i > 1 && i < 7 ? 37 : 6)), [13, 27, 19, 46, PEAK, 31, 54, 80, 93, 86]], place = [3, 4, 0, 1, 2, 3, 4, 0, 1, 2];
  const seat = (bar: number, r: number): Stop => ({ bar, r, y: Math.max(height(Math.floor(bar + 0.2)), height(Math.ceil(bar - 0.2))) });
  const solvers = [0, 1].flatMap((kind) => range(10).map((i) => {
    const from = i * 9.6 + kind * 4.8, goal = nearest(goals[kind][i], from), win = kind === 1 && i === 4, j = place[i];
    const [dx, r] = kind ? [0, R] : huddle(j, j % 2, 1), last = seat(goal + (kind ? 0 : dx), r);
    const stops: Stop[] = [{ bar: from, r: 3.3, y: 0.23 }], hops = Math.max(2, Math.min(win ? 5 : 4, Math.round(Math.abs(goal - from) / 7) + 1));
    // Every hop but the last lands on a good bar near the way there.
    range(hops - 1).forEach((k) => { const b = Math.round(mix(from, goal, (k + 1) / hops)), best = [-2, -1, 0, 1, 2].map((d) => b + d).sort((a, c) => height(c) - height(a))[0]; stops.push(seat(best, R + (noise(i + kind * 10, k) - 0.5) * 0.4)); });
    stops.push(last);
    const start = 0.07 + noise(i, kind + 4) * 0.05, span = ((win ? 0.66 : 0.56) - start) / hops, times = range(hops).map((k): [number, number] => [start + k * span, start + (k + 0.82) * span]);
    const row = i > 4 ? 1 : 0, top = seat(PEAK + ((i % 5) - 2) * 1.55 + (row ? 0.4 : 0), row ? R + 0.27 : R - 0.2), low = goals[0][i], [lx, lr] = huddle(j, j % 2, 1.35);
    const places = [0, 1, 2].map((pick) => { const s = pick === 0 ? last : (pick === 1) === (kind === 0) ? top : kind ? seat(low + lx, lr) : last; return { ...s, bar: nearest(s.bar, last.bar) }; });
    return { kind, i, stops, times, places, half: kind ? 0.17 : 0.21, at: last };
  }));
  const hop = (a: Stop, b: Stop, t: number, out: { bar: number; r: number; y: number }) => {
    const l = Math.abs(b.bar - a.bar), up = 0.45 + l * 0.055;
    out.bar = mix(a.bar, b.bar, t); out.r = mix(a.r, b.r, t); out.y = Math.max(mix(a.y, b.y, t) + up * 4 * t * (1 - t), a.r > 3.4 ? Math.min(over(out.bar), Math.max(a.y, b.y) + 0.2) : 0);
  };
  // Every hop leaves a line behind. The pieces are in the order they are
  // drawn, so showing more of one shape makes them all grow together.
  const pieces: { t: number; a: V3; b: V3; color: THREE.Color }[] = [], at = { bar: 0, r: 0, y: 0 }, tints = [new THREE.Color(C.gold), new THREE.Color("#eef3ea")];
  for (const s of solvers) s.times.forEach(([from, to], k) => {
    const points = range(15).map((n): V3 => { hop(s.stops[k], s.stops[k + 1], n / 14, at); const [x, z] = around(at.bar, at.r); return [x, at.y + s.half, z]; });
    range(14).forEach((n) => pieces.push({ t: mix(from, to, (n + 1) / 14), a: points[n], b: points[n + 1], color: tints[s.kind] }));
  });
  pieces.sort((a, b) => a.t - b.t);
  const put = { p: [] as number[], n: [] as number[], c: [] as number[], i: [] as number[] }, way = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  yield;
  pieces.forEach(({ a, b, color }, k) => {
    way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); side.set(0, 1, 0).cross(way).normalize(); up.crossVectors(way, side);
    for (const e of [a, b]) for (const m of range(4)) { const u = Math.cos(m * 1.571), v = Math.sin(m * 1.571), n = [side.x * u + up.x * v, side.y * u + up.y * v, side.z * u + up.z * v]; put.n.push(...n); put.p.push(...e.map((q, d) => q + n[d] * 0.021)); put.c.push(color.r, color.g, color.b); }
    for (const m of range(4)) { const [q, r] = [k * 8 + m, k * 8 + ((m + 1) % 4)]; put.i.push(q, q + 4, r, r, q + 4, r + 4); }
  });
  yield;
  const g = shell(put.i, put.p, put.n, put.c);
  const trails = calm(solid(g, dye));

  const bars = many(boxShape(0.24, 1, 0.95), 96, () => C.paper), low = new THREE.Color("#3f918f"), high = new THREE.Color("#8fd0c8"), lit = new THREE.Color("#f0c465"), paper = new THREE.Color(C.paper), tint = new THREE.Color();
  bars.place((o, i) => { const [x, z] = around(i); o.position.set(x, 0.2, z); o.rotation.y = -((i / 96) * Math.PI * 2 + 0.6) + Math.PI / 2; o.scale.y = heights[i]; });
  const best = many(new THREE.SphereGeometry(0.21, 24, 16), 10, C.gold), mixed = many(new THREE.BoxGeometry(0.34, 0.34, 0.34), 10, C.paper);
  // A lighthouse in the middle turns its light to wherever the search has got to.
  const LAMP = 1.62, tower = [C.paper, "#b5674a", C.paper, "#b5674a"].map((c, i) => rod(0.36 - (i + 1) * 0.036, 0.36 - i * 0.036, 0.27, c, [0, 0.42 + i * 0.27, 0]));
  yield;
  const floor = calm(still(rod(5.3, 5.3, 0.2, C.pine, [0, 0, 0], 72), rod(2.6, 2.6, 0.24, "#0f3f55", [0, 0, 0], 64), ...[2.6, 1.9, 1.2].map((r) => turn(hoop(r, 0.018, "#3f918f", [0, 0.24, 0]), 0, Math.PI / 2)), ...range(48).map((i) => { const [x, z] = around(i * 2, 2.42); return turn(brick(0.02, 0.02, i % 4 ? 0.1 : 0.24, "#3f918f", [x, 0.235, z]), -((i / 48) * Math.PI * 2 + 0.6) + Math.PI / 2); }),
    ...range(20).map((i) => { const [x, z] = around(i * 4.8, 3.3); return rod(0.27, 0.27, 0.02, i % 2 ? "#cfd9cc" : C.gold, [x, 0.2, z], 20); }), rod(0.62, 0.7, 0.1, "#245f6b", [0, 0.24, 0]), rod(0.46, 0.52, 0.1, "#2f7380", [0, 0.34, 0]), ...tower, rod(0.34, 0.3, 0.05, C.deep, [0, 1.5, 0]), bar(0.14, 0.24, paint("#fff0c4"), [0, 1.55, 0]), rod(0.02, 0.24, 0.17, C.deep, [0, 1.79, 0]), ball(0.035, C.gold, [0, 1.98, 0]), brick(0.13, 0.22, 0.05, C.deep, [0, 0.42, 0.33])));
  yield;
  const ray = beam([0.12, 0, 0], [4.7, height(PEAK) + 0.25 - LAMP, 0], 0.62, "#ffe9ae", 0.55, 0.07), light0 = group([0, LAMP, 0], ray), lamps = glows(3), [px, pz] = around(PEAK);
  let key = "";
  const root = group([0, 0, 0], floor, enter(bars, "stands", 0.1), enter(best, "drop", 0.42), enter(mixed, "drop", 0.5), enter(trails, "whole", 0.5), enter(light0, "whole", 0.4), enter(lamps, "whole", 0.4));
  yield;
  return {
    root,
    views: [{ eye: [-8.4, 10.6, 17.4], at: [0, 0.75, 0] }, { eye: [6.4, 9.2, 18.4], at: [0, 0.95, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const w = [0, 1, 2].map(on), won = Math.max(ease(p, 0.64, 0.74) * w[0], ease(w[1], 0.55, 1), ease(w[2], 0.55, 1));
      const now = [p, ...w].join(), moved = now !== key;
      for (const s of solvers) {
        // Where the search has got to, then on to where a new puzzle ends.
        let n = 0;
        while (n < s.times.length - 1 && p > s.times[n + 1][0]) n += 1;
        const [a, b] = s.times[n], t = clamp((p - a) / (b - a));
        hop(s.stops[n], s.stops[n + 1], t, at);
        const k = w.map((v) => ease(v, s.i * 0.03, 0.72 + s.i * 0.03)), sum = k[0] + k[1] + k[2] || 1, [k0, k1, k2] = k.map((v) => v / sum);
        const bar = at.bar * k0 + s.places[1].bar * k1 + s.places[2].bar * k2, r = at.r * k0 + s.places[1].r * k1 + s.places[2].r * k2;
        let y = at.y * k0 + s.places[1].y * k1 + s.places[2].y * k2;
        const going = Math.min(1, 3 * (k0 * k1 + k1 * k2 + k0 * k2) * 1.4), far = Math.abs(s.places[1].bar - s.places[2].bar) + 6;
        if (going > 0.001) y = Math.max(y, mix(y, r > 3.9 ? over(bar) : 0, Math.min(1, going * 3))) + Math.abs(Math.sin(Math.max(k1, k2, k0) * Math.PI * (far > 20 ? 4 : 2))) * going * 1.1;
        // Someone who is stuck keeps trying, a little.
        const stuck = t >= 1 && n === s.times.length - 1 || k0 < 0.01 ? Math.max(0, Math.sin(time * 1.6 + s.i * 2.1 + s.kind)) ** 8 * 0.11 : 0;
        s.at = { bar, r, y: y + stuck };
      }
      ([best, mixed] as const).forEach((m, kind) => m.place((o, i) => {
        const s = solvers[kind * 10 + i], [x, z] = around(s.at.bar, s.at.r);
        o.position.set(x, s.at.y + s.half, z); o.rotation.y = -((s.at.bar / 96) * Math.PI * 2 + 0.6);
      }));
      const share = Math.min(p, 0.7) * ease(w[0], 0.2, 1);
      let n = 0;
      while (n < pieces.length && pieces[n].t <= share) n += 1;
      g.setDrawRange(0, n * 24); trails.visible = n > 0;
      if (moved) range(96).forEach((i) => {
        const d = Math.abs(nearest(i, PEAK) - PEAK), glow = clamp(won * 1.5 - d / 11) * 0.95, wave = Math.exp(-(((d - won * 54) / 5) ** 2)) * Math.sin(Math.PI * won);
        bars.setColorAt(i, tint.lerpColors(low, high, clamp((heights[i] - 0.4) / 1.9) * 0.85 + (i % 2) * 0.15).lerp(lit, clamp(glow + wave)).lerp(paper, i === PEAK ? 1 - won * 0.3 : 0));
      });
      if (moved) bars.instanceColor!.needsUpdate = true;
      key = now;
      // The light looks at both hills in turn and stays with the winner.
      const aim = mix(mix(mix(-20, 6, ease(p, 0.05, 0.3)), 37, ease(p, 0.34, 0.5)), PEAK, ease(p, 0.54, 0.68)) * w[0] + PEAK * (1 - w[0]);
      light0.rotation.y = -((aim / 96) * Math.PI * 2 + 0.6);
      ray.power(0.6 + won * 0.4 + Math.sin(time * 1.3) * 0.04);
      lamps.set(0, 0, LAMP + 0.05, 0, 0.85, 0.5); lamps.set(1, px, height(PEAK) + 0.35, pz, won * (0.75 + Math.sin(time * 1.7) * 0.07), 1.5, "#ffd684"); lamps.set(2, px, height(PEAK) + 0.3, pz, won * 0.5, 0.7, "#fff0c4");
      light.sun = mix(0.9, 0.72, won); light.sky = 0.9; light.lamp = { at: [px * 0.86, height(PEAK) + 1.3, pz * 0.86], power: won * 9, color: "#ffcf7a" };
      return moved;
    },
  };
}
/* The printer nobody liked. It has a face, a paper tongue and feelings. Each
   slab in the pile is 20,000 sales, and the crowd blows half of them away. */
function* printer(): Making {
  const green = "#8d8839", pale = "#a5a04f", moss = "#6f6c2c";
  const bolt = (x: number, y: number, z: number) => disc(0.05, 0.05, 0.04, "#d8cfa6", [x, y, z], 8);
  const knob = (x: number, y: number, r: number, color: string) => disc(r, r * 1.1, 0.12, color, [x, y, 1.75], 20);
  const rim = (x: number, y: number, r: number) => group([x, y, 1.12], disc(r * 1.2, r * 1.28, 0.16, moss, [0, 0, 0], 32), (() => { const eye = ball(r, "#fbf6e4", [0, 0, 0.04]); eye.scale.z = 0.62; return eye; })());
  const EYES = [{ x: -1.05, y: 2.42, r: 0.46 }, { x: 0.35, y: 2.3, r: 0.33 }];
  const hull = still(box(4.7, 1.6, 3.4, green, [0, 0.22, 0], 0.22), box(4.1, 1.2, 2.6, pale, [-0.1, 1.7, -0.2], 0.28),
    box(3.1, 0.62, 0.3, "#3b3a1a", [-0.1, 0.62, 1.56], 0.1), box(2.7, 0.4, 0.3, C.deep, [-0.1, 0.72, 1.6], 0.06), ...range(9).map((i) => brick(0.2, 0.1, 0.05, i === 5 ? C.gold : "#e9e2c8", [-1.24 + i * 0.285, 1.01, 1.76])),
    turn(box(2.5, 0.09, 1.2, C.sand, [-0.1, 0.5, 2.15], 0.03), 0, 0.16), box(1.05, 0.36, 0.12, C.navy, [-1.3, 1.36, 1.68], 0.05), brick(0.8, 0.05, 0.02, C.teal, [-1.3, 1.54, 1.75]), brick(0.5, 0.05, 0.02, C.teal, [-1.45, 1.45, 1.75]),
    ...[[0.42, C.gold, 0.12], [0.76, C.mint, 0.1], [1.12, "#b5674a", 0.14], [1.5, C.sand, 0.1]].map(([x, c, r]) => knob(x as number, 1.54, r as number, c as string)), ...EYES.map((e) => rim(e.x, e.y, e.r)),
    // Rust, rivets, tape and a tank that doesn't match.
    ...[[-2.2, 0.4], [2.2, 0.4], [-2.2, 1.62], [2.2, 1.62]].map(([x, y]) => bolt(x, y, 1.71)), brick(0.9, 0.5, 0.05, moss, [1.4, 2.1, 1.1]), ...[[1.02, 2.2], [1.78, 2.2], [1.02, 2.5], [1.78, 2.5]].map(([x, y]) => bolt(x, y, 1.14)), turn(brick(0.62, 0.13, 0.03, "#e6d9ad", [1.42, 0.62, 1.71]), 0, 0, 0.5), turn(brick(0.62, 0.13, 0.03, "#efe4bd", [1.42, 0.64, 1.745]), 0, 0, -0.45),
    box(0.7, 1.9, 1.2, C.teal, [2.6, 0.5, -0.4], 0.16), rod(0.2, 0.2, 0.12, C.navy, [2.6, 2.4, -0.4]), brick(0.3, 1.1, 0.03, "#d9efe9", [2.6, 0.85, 0.205]), brick(0.3, 0.5, 0.04, "#b5674a", [2.6, 0.85, 0.215]),
    ...range(6).map((i) => brick(0.05, 0.62, 0.9, moss, [-2.36, 0.62, -0.9 + i * 0.28])).map((s) => { s.scale.z = 0.12; return s; }), brick(2.3, 0.06, 0.5, C.deep, [-0.1, 2.89, -0.75]));
  yield;
  const horn = still(bar(0.05, 1.6, C.navy), ball(0.15, C.gold, [0, 1.68, 0]), ...range(5).map((i) => hoop(0.09, 0.02, C.navy, [0, 0.06 + i * 0.055, 0])).map((h) => turn(h, 0, Math.PI / 2))); horn.position.set(1.55, 2.85, -0.9);
  const page = still(brick(1.9, 2.3, 0.04, C.paper, [0, 0, 0]), ...range(6).map((i) => brick(1.3 - noise(i) * 0.6, 0.09, 0.02, C.teal, [-0.3 - noise(i) * 0.3, 1.9 - i * 0.28, 0.022]))); page.position.set(-0.3, 1.2, -0.75); page.rotation.x = -0.12;
  // Eyelids are half shells, and the brows do most of the talking.
  const lids = many(new THREE.SphereGeometry(1.05, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), 2, pale), brows = many(new THREE.BoxGeometry(1, 0.13, 0.16), 2, "#4a481d"), pupils = many(new THREE.SphereGeometry(0.42, 16, 10), 2, "#1c1714");
  [lids, brows, pupils].forEach((m) => { m.castShadow = false; });
  lids.position.z = 1.16; lids.scale.z = 0.66;
  const body = group([0, 0, 0], hull, enter(horn, "whole"), page, lids, brows, pupils), machine = group([-2.05, 0.42, -0.75], body);
  machine.rotation.y = 0.1;

  // The tongue is striped listing paper that comes out over the tray, down to
  // the floor and on towards the reader.
  const N = 76, STEP = 0.092, W = 1.0, sp = new Float32Array(N * 8 * 3), sn = new Float32Array(N * 8 * 3), sc = new Float32Array(N * 8 * 3), si: number[] = [];
  const path = new THREE.CatmullRomCurve3(([[0, 0.98, 1.1], [0, 0.97, 1.75], [0, 0.86, 2.35], [0.02, 0.62, 2.85], [0.03, 0.22, 3.08], [0, -0.1, 3.3], [-0.05, -0.17, 3.75], [-0.12, 0.02, 4.15], [-0.16, -0.17, 4.55], [-0.12, -0.17, 5.0], [0.0, 0.05, 5.4], [0.1, 0.42, 5.55], [0.15, 0.62, 5.35]] as V3[]).map((v) => new THREE.Vector3(...v)), false, "centripetal").getSpacedPoints(200), LONG = 7;
  range(N).forEach((i) => {
    const c = new THREE.Color(Math.floor(i / 4) % 2 ? "#9fd0c2" : "#fbf8ee"), b = i * 8;
    range(8).forEach((k) => c.toArray(sc, (b + k) * 3));
    si.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 4, b + 5, b + 6, b + 5, b + 7, b + 6);
  });
  const strip = shell(si, sp, sn, sc);
  strip.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 3), 5);
  const tongue = solid(strip, dye), here = new THREE.Vector3(), next = new THREE.Vector3();
  machine.add(tongue);
  const along = (s: number, out: THREE.Vector3) => { const v = clamp(s / LONG) * 200, i = Math.min(199, Math.floor(v)); return out.lerpVectors(path[i], path[i + 1], v - i); };
  const pour = (length: number, wag: number) => {
    range(N).forEach((i) => {
      // Slices are counted from the tip, so the stripes travel with the paper.
      const a = Math.max(0, length - i * STEP), b = Math.max(0, length - (i + 1) * STEP);
      along(a, here); along(b, next);
      const dy = here.y - next.y, dz = here.z - next.z, l = Math.hypot(dy, dz) || 1, ny = dz / l, nz = -dy / l;
      [[here, a], [next, b]].forEach(([v, s], e) => { const { x, y, z } = v as THREE.Vector3, sway = wag * Math.max(0, (s as number) - 2.4) * 0.12; [-W, W].forEach((w, k) => [0, 4].forEach((under) => { const q = (i * 8 + under + e * 2 + k) * 3, d = under ? -0.012 : 0.012; sp.set([x + w + sway, y + ny * d, z + nz * d], q); sn.set(under ? [0, -ny, -nz] : [0, ny, nz], q); })); });
    });
    strip.attributes.position.needsUpdate = strip.attributes.normal.needsUpdate = true;
  };

  const floor = still(box(11, 0.18, 7.4, C.navy, [0, 0, 0.5], 0.09), ...range(5).map((i) => brick(10.8, 0.012, 0.03, "#1c4a6c", [0, 0.18, -2.4 + i * 1.5])), ...range(7).map((i) => brick(0.03, 0.012, 7, "#1c4a6c", [-4.8 + i * 1.6, 0.184, 0.55])),
    ...[-1.8, 1.8].flatMap((x) => [1.2, -1.2].map((z) => rod(0.2, 0.26, 0.5, C.deep, [-2.05 + x, 0.17, -0.75 + z]))),
    // A pallet under the pile.
    ...range(5).map((i) => brick(0.42, 0.06, 2.9, "#c08a55", [1.98 + i * 0.52, 0.34, -0.5])), ...[-1.2, 0, 1.2].map((z) => brick(2.5, 0.16, 0.2, "#94613a", [3.02, 0.18, -0.5 + z])));
  yield;
  const wall = still(box(10.5, 4.7, 0.2, "#a9cfc2", [0, 0.1, -3.1], 0.03), brick(10.5, 1.1, 0.12, "#6fa79c", [0, 0.1, -2.95]), brick(10.6, 0.09, 0.2, C.paper, [0, 1.2, -2.93]), box(10.7, 0.14, 0.34, C.paper, [0, 4.76, -3.08], 0.03),
    // A window, a clock and a shelf of spare parts.
    box(2.3, 1.9, 0.1, C.paper, [3.1, 2.1, -2.98], 0.03), brick(2.06, 1.66, 0.1, "#dff0ec", [3.1, 2.22, -2.95]), ...range(8).map((i) => brick(2.06, 0.05, 0.06, "#f7f4ec", [3.1, 2.98 - i * 0.12 + 0.78, -2.88])), brick(0.05, 1.66, 0.12, C.paper, [3.1, 2.22, -2.93]),
    disc(0.34, 0.34, 0.1, C.navy, [1.0, 3.7, -2.96], 32), disc(0.29, 0.29, 0.12, C.paper, [1.0, 3.7, -2.94], 32), turn(brick(0.03, 0.2, 0.02, C.navy, [1.0, 3.7, -2.87]), 0, 0, -0.9), turn(brick(0.025, 0.25, 0.02, C.navy, [1.0, 3.7, -2.865]), 0, 0, 0.5),
    brick(2.3, 0.08, 0.5, "#c08a55", [-3.9, 3.55, -2.75]), ...[[-4.7, "#b5674a", 0.4], [-4.3, C.gold, 0.55], [-3.95, C.paper, 0.35]].map(([x, c, h]) => box(0.3, h as number, 0.3, c as string, [x as number, 3.63, -2.75], 0.03)), turn(bar(0.12, 0.7, C.deep, [-3.05, 3.75, -2.75]), 0, 0, Math.PI / 2));
  // The statistical model: a desk computer with its forecast going up.
  const desk = still(brick(1.5, 0.07, 0.8, "#c08a55", [0, 0.55, 0]), ...[-0.65, 0.65].flatMap((x) => [-0.32, 0.32].map((z) => brick(0.06, 0.55, 0.06, "#94613a", [x, 0, z]))), box(0.86, 0.66, 0.6, "#e6dfca", [-0.12, 0.68, -0.05], 0.08), box(0.66, 0.44, 0.04, C.deep, [-0.12, 0.8, 0.255], 0.03), brick(0.8, 0.04, 0.26, "#cfc7ae", [-0.12, 0.62, 0.36]), ...range(5).map((i) => brick(0.075, 0.07 + i * 0.062, 0.02, i === 4 ? C.gold : C.teal, [-0.34 + i * 0.11, 0.85, 0.285])), box(0.36, 0.42, 0.55, "#e6dfca", [0.5, 0.05, 0], 0.03), rod(0.06, 0.05, 0.12, "#b5674a", [0.55, 0.62, 0.2]));
  const corner = turn(group([4.45, 0.18, 2.5], desk), -0.62);

  const pile = many(boxShape(2.1, 0.145, 2.7), 20, (i) => (i % 2 ? "#fbf8ee" : "#e4ddc9")), sheets = many(new THREE.BoxGeometry(0.42, 0.012, 0.54), 46, (i) => (i % 5 ? "#fbf8ee" : "#cfe6de")), lights = glows(4), lamp = beam([0, 5.2, 0], [0, 0.4, 0.6], 2.3, "#fff0c0", 0.32, 0.3);
  sheets.castShadow = false;
  const shade = still(rod(0.1, 0.5, 0.36, C.deep), rod(0.42, 0.42, 0.03, "#fff0c4", [0, -0.02, 0]), bar(0.025, 0.14, C.deep, [0, 0.34, 0]), turn(bar(0.035, 3.2, C.deep, [0, 0.47, 0.03]), 0, -Math.PI / 2), brick(0.14, 0.9, 0.08, C.deep, [0, -0.35, -3.16])); shade.position.set(-1.9, 5.15, 0.15);
  lamp.position.x = -1.9;

  // Two rows of people beside the tongue. Each has a way to be polite and a way not to be.
  const horror: Pose = { armL: [2.0, 0.42, 1.5, 0.9], armR: [2.0, 0.42, 1.5, 0.9], back: [-0.2], legL: [-0.12, 0.05, 0.1], legR: [0.3, 0.05, 0.2] }, hide: Pose = { armL: [1.35, 0.1, 1.75, 0.62], armR: [1.35, 0.1, 1.75, 0.62], head: [0.3, 0, 0.35], back: [-0.08, 0, 0.2] }, stop: Pose = { armL: [1.5, 0.15, 0.1], armR: [1.5, 0.15, 0.15], back: [-0.16], head: [0, 0, 0.7], legR: [-0.25, 0.05, 0.1] }, laugh: Pose = { armL: [1.5, 0.2, 0.05], armR: [0.7, 0.1, 1.7, 1.1], back: [0.3], head: [-0.25] }, nose: Pose = { armL: [1.15, 0.12, 2.15, 0.6], armR: [-0.1, 0.4, 0.3], back: [-0.14, 0.08], head: [-0.1, 0.12, 0.25] }, sigh: Pose = { armL: [0.15, 0.12, 0.2], armR: [1.55, 0.02, 1.9, 0.55], head: [0.35], back: [0.1] };
  const crowd = yield* each([[-4.55, 1.5, 1.05, C.gold, 3, poses.relaxed, horror, "bob"], [-4.8, 2.6, 1.2, "#b5674a", 9, poses.crossed, stop, "short"], [-3.95, 3.35, 1.5, C.teal, 4, poses.talk, laugh, "curls"], [0.55, 1.95, -1.0, C.paper, 12, poses.stand, nose, "bun"], [0.75, 3.1, -1.25, "#3d7f8c", 5, poses.hips, hide, "wrap"], [1.95, 2.75, -1.1, C.gold, 7, poses.relaxed, laugh, "short"], [2.2, 3.7, -1.5, C.mint, 2, poses.crossed, sigh, "bob"]] as [number, number, number, string, number, Pose, Pose, "bob"][],
    ([x, z, yaw, top, tone, calmly, rudely, hair], i) => { const m = walker(top, wood(tone), 1.24 + noise(i, 3) * 0.1, { seed: i * 3 + 1, hair, pose: calmly }); m.position.set(x, 0.18, z); m.rotation.y = yaw; return { m, calmly, rudely, yaw, i }; });
  yield;
  const analyst = walker(C.navy, wood(14), 1.26, { seed: 11, hair: "short", legs: "#8a7a5c" }); analyst.position.set(3.3, 0.18, 1.85); analyst.rotation.y = 0.35;
  const root = group([0, 0, 0], enter(floor, "ground"), enter(wall, "stands", 0.05), enter(shade, "drop", 0.3), enter(machine, "whole", 0.15), enter(pile, "stands", 0.4), enter(corner, "stands", 0.5), ...crowd.map(({ m }) => m), analyst, enter(sheets, "whole", 0.4), enter(lights, "whole", 0.6), enter(lamp, "whole", 0.6));
  yield;
  return {
    root,
    views: [{ eye: [-7.4, 6.6, 22.2], at: [0, 2.0, 0.2] }, { eye: [5, 7, 22.4], at: [0, 1.95, 0.2] }],
    alive: true,
    update({ p, step, on, time, mouse, light }) {
      const rude = ease(clamp(on(1))), s = clamp(step);
      // Every few seconds it shudders and spits a page.
      const beat = (time + 1.2) % 3.4, jolt = Math.sin(Math.PI * clamp(beat / 0.55)) * (1 - rude * 0.6), shiver = Math.sin(time * 44) * 0.014 * jolt, sulk = rude * 0.05;
      body.position.set(shiver, jolt * 0.045 + Math.sin(time * 2.1) * 0.006, 0); body.rotation.set(-sulk, 0, Math.sin(time * 39) * 0.006 * jolt); body.scale.set(1 + jolt * 0.008, 1 - jolt * 0.012 - sulk * 0.4, 1);
      horn.rotation.set(rude * 0.35 + Math.sin(time * 9) * 0.05 * jolt, 0, -0.4 - rude * 0.75 + Math.sin(time * 11) * 0.09 * jolt + Math.sin(time * 1.3) * 0.02);
      page.position.y = mix(1.15, 2.3, ease(p, 0.02, 0.5)) - rude * 0.5 + jolt * 0.05;
      const blink = Math.max(bump(time % 4.3, 3.9, 4.15), bump(time % 7.1, 5, 5.2));
      lids.place((o, i) => { const e = EYES[i]; o.position.set(e.x, e.y, 0); o.rotation.x = mix(mix(-0.75, -0.18, rude * (i ? 0.85 : 1)), 0.95, blink); o.scale.setScalar(e.r); });
      brows.place((o, i) => { const e = EYES[i], side = i ? 1 : -1; o.position.set(e.x + side * 0.02, e.y + e.r * mix(1.42, 1.12, rude) + jolt * 0.05, 1.36); o.rotation.z = side * mix(-0.06 - i * 0.12, -0.42, rude); o.scale.x = e.r * 2.1; });
      const look = { x: mix(0.5, mix(-0.55, 0.6, 0.5 + 0.5 * Math.sin(time * 0.9)), rude) + mouse.x * 1.1, y: mix(-0.1, -0.35, rude) - mouse.y * 0.7 };
      pupils.place((o, i) => { const e = EYES[i], x = clamp(look.x, -0.62, 0.62) * 0.62, y = clamp(look.y, -0.5, 0.5) * 0.6; o.position.set(e.x + x * e.r, e.y + y * e.r, 1.16 + 0.62 * e.r * Math.sqrt(Math.max(0, 1 - x * x - y * y))); o.rotation.set(-y * 0.8, x * 0.8, 0); o.scale.set(e.r * 0.95, e.r * 0.95, e.r * 0.36); });
      pour(1.25 + ease(p, 0.04, 0.66) * 5.6 + jolt * 0.12, Math.sin(time * 2.4) * rude);
      pile.place((o, i) => {
        const gone = i < 10 ? 0 : clamp((s * 1.7 - (19 - i) * 0.07)), e = gone * gone;
        o.position.set(3.02 + noise(i) * 0.12 - 0.06 + e * (2.2 - noise(i, 5)), 0.4 + i * 0.165 + e * 2.4, -0.5 + noise(i, 2) * 0.12 - 0.06 - e * 1.2);
        o.rotation.set(e * 1.2, noise(i, 3) * 0.12 - 0.06 + e * 2, e * 0.9); o.scale.setScalar(1 - e);
      });
      sheets.place((o, i) => {
        if (i < 3) {
          // The pages it spits fly out of the top and drift down.
          const t = ((time + i * 3.4 + 1) % 10.2) / 4.4;
          if (t >= 1 || t <= 0) { o.scale.setScalar(0); return; }
          o.position.set(-2.3 + t * (1.5 + i * 0.5) + Math.sin(t * 9 + i) * 0.3 * t, 4.3 + 4.4 * t * (1 - t) - 4.1 * t * t, -1.2 + (5.0 - i * 0.3) * (1 - (1 - t) ** 2));
          o.rotation.set(Math.sin(t * 9) * 0.7 * (1 - t), t * 5, Math.cos(t * 8 + i) * 0.7 * (1 - t)); o.scale.setScalar(Math.min(1, t * 12) * (1 - ease(t, 0.9, 1)));
          return;
        }
        const n = noise(i, 2), t = clamp((s - n * 0.3) / 0.7), a = noise(i, 4) * 6.28 + t * 5, r = 0.6 + t * (1.4 + noise(i, 5) * 2.4);
        if (t <= 0 || t >= 1) { o.scale.setScalar(0); return; }
        o.position.set(Math.min(5.3, 3 + Math.cos(a) * r), 2.2 + noise(i, 6) * 1.4 + t * 2.3, -0.3 + Math.sin(a) * r * 0.8); o.rotation.set(t * 12 + i, t * 9, i); o.scale.setScalar(Math.sin(Math.PI * t) ** 0.5 * 1.15);
      });
      for (const { m, calmly, rudely, yaw, i } of crowd) {
        const k = ease(on(1), i * 0.04, 0.7 + i * 0.04), sway = Math.sin(time * 1.4 + i * 2);
        const now = between(calmly, rudely, k); now.back![1] += sway * 0.025; now.head![2] += Math.sin(time * 5.2 + i) * 0.16 * k * (i % 2); now.head![0] += sway * 0.03;
        m.pose(now); m.rotation.y = yaw + sway * 0.03; m.position.y = 0.18 + Math.abs(Math.sin(time * 6 + i)) * 0.03 * k * (i % 3 === 2 ? 1 : 0);
      }
      analyst.pose(between({ ...poses.show, armL: [0.75, 1.0, 0.3, -0.6], head: [-0.12, 0, 0.1 + Math.sin(time * 0.8) * 0.12] }, { armL: [0.5, 0.75, 1.9, -0.6], armR: [0.5, 0.75, 1.9, -0.6], head: [0.05, 0.18, -0.35] }, rude)); analyst.rotation.y = mix(-0.5, -0.9, rude);
      light.sun = mix(1, 0.78, rude); light.sky = mix(1, 0.86, rude); light.lamp = { at: [-1.9, 5, 1.8], power: rude * 9, color: "#ffd890" };
      lamp.power(0.25 + rude * 0.75); lights.set(0, -1.9, 5.08, 0.15, 0.4 + rude * 0.5, 0.8); lights.set(1, 4.45, 1.18, 2.95, 0.55 * (1 - rude) * (0.9 + Math.sin(time * 3) * 0.1), 0.75, "#8fe0d4"); lights.set(2, -1.25, 1.97, 1.1, 0.25 + 0.6 * jolt, 0.35, "#ffc860"); lights.set(3, -0.3, 1.97, 1.0, 0.15 + 0.7 * jolt * (Math.sin(time * 20) > 0 ? 1 : 0), 0.4, "#ff8d5c");
    },
  };
}
/* Three towers of film cans against the 10 percent line, in a dark cinema.
   Heights are to scale. Fifty cans fly onto the second tower. Two more teams
   walk over for the third and the line lights up when it gets there. */
function* netflix(): Making {
  const SCALE = 0.5, STAGE = 0.5, xs = [-3.2, 0, 3.2], Z = -0.7;
  const can = new THREE.LatheGeometry([[1.09, 0], [1.125, 0.014], [1.15, 0.082], [1.12, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 25);
  const stacks = [{ n: 50, total: 8.43, colors: [C.teal, C.mint] }, { n: 51, total: 10.06, colors: [C.gold, C.teal, C.paper] }].flatMap(({ n, total, colors }, k) => range(n).map((i) => ({ k, i, n, h: (total * SCALE) / n, color: colors[i % colors.length] })));
  const cans = many(can, stacks.length, (i) => stacks[i].color);
  // The first tower is one model, so it is one tall can.
  const tall = 6.58 * SCALE, one = [rod(1.13, 1.13, tall - 0.14, "#efe8d6", [0, 0.07, 0], 48), rod(1.13, 1.08, 0.07, "#d9d0ba", [0, 0, 0], 48), rod(1.15, 1.17, 0.12, C.paper, [0, tall - 0.12, 0], 48), rod(0.95, 0.95, 0.012, "#e3dbc6", [0, tall, 0], 40), ...[0.33, 0.66].map((t) => rod(1.15, 1.15, 0.05, "#d9d0ba", [0, tall * t, 0], 48))];
  yield;
  const reel = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, Math.PI * 2); range(5).forEach((i) => { const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.24, 0, Math.PI * 2, true); s.holes.push(h); }); return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.05).rotateY(Math.PI / 2); })();
  yield;
  const reels = many(reel, 2, (i) => (i ? C.teal : C.gold));

  // An old projector on its stand, aimed over everyone at the screen.
  const HEAD: V3 = [-3.85, 1.25, 3.95], AIM: V3 = [0.6, 4.4, -2.7], yaw = Math.atan2(AIM[0] - HEAD[0], AIM[2] - HEAD[2]), tip = -0.33;
  const projector = turn(group(HEAD, turn(group([0, 0, 0], box(0.52, 0.72, 1.15, "#3f5560", [0, -0.36, -0.1], 0.08), box(0.4, 0.14, 0.9, "#2c3f49", [0, 0.36, -0.1], 0.03), disc(0.17, 0.2, 0.4, C.gold, [0, 0.02, 0.62]), disc(0.21, 0.21, 0.09, C.deep, [0, 0.02, 0.84]), disc(0.14, 0.14, 0.02, paint("#fff3cf"), [0, 0.02, 0.885], 20),
    brick(0.03, 0.4, 0.5, "#24343d", [0.27, -0.2, -0.1]), ...range(3).map((i) => brick(0.03, 0.03, 0.34, "#6d8590", [0.285, -0.1 + i * 0.1, -0.1])), brick(0.1, 0.9, 0.12, "#2c3f49", [0, 0.4, 0.42]), brick(0.1, 0.9, 0.12, "#2c3f49", [0, 0.4, -0.62])), 0, tip)), yaw);
  const legs = [0, 2.1, 4.2].map((a) => turn(group([HEAD[0], 0.9, HEAD[2]], turn((() => { const l = rod(0.045, 0.03, 0.94, "#94613a"); l.geometry.translate(0, -0.94, 0); return l; })(), 0, 0.33)), a + 0.6));
  const drape = (x: number, side: number) => range(6).map((i) => rod(0.17, 0.21, 6.1, i % 2 ? "#a55a3d" : "#b5674a", [x + side * i * 0.235, STAGE, -2.75 + (i % 2) * 0.09], 12));
  const strip = range(26).map((i) => { const x = -5.125 + i * 0.41; return group([x, 0, 2.3], brick(0.4, 0.34, 0.03, C.deep, [0, 0.08, 0]), brick(0.27, 0.17, 0.02, i % 9 === 4 ? C.gold : i % 3 ? "#8fb9b2" : "#cfe0da", [0, 0.165, 0.016]), ...[-0.12, 0, 0.12].flatMap((d) => [0.105, 0.365].map((y) => brick(0.045, 0.03, 0.02, C.paper, [d, y, 0.016])))); });
  yield;
  const seat = (x: number) => turn(group([x, 0, 4.15 - Math.abs(x) * 0.09], box(0.68, 0.5, 0.14, "#b5674a", [0, 0.32, 0.26], 0.07), box(0.62, 0.14, 0.5, "#a55a3d", [0, 0.28, -0.05], 0.06), ...[-0.37, 0.37].map((d) => box(0.08, 0.44, 0.5, C.deep, [d, 0, 0], 0.03))), x * 0.05);
  const set = still(box(11, STAGE, 5, "#123f5f", [0, 0, -0.35], 0.05), brick(11, 0.05, 4.9, "#c08a55", [0, STAGE - 0.02, -0.35]), ...range(10).map((i) => brick(10.95, 0.006, 0.018, "#94613a", [0, STAGE + 0.03, -2.5 + i * 0.48])), box(10.6, 0.1, 3.1, C.navy, [0, -0.02, 3.55], 0.05),
    brick(9.7, 6, 0.12, "#0d3346", [0, STAGE - 0.1, -2.98]), ...drape(-5.45, 1), ...drape(5.45, -1), cut(polygon([[-5.7, 0.95], ...range(65).map((n): [number, number] => [-5.7 + n * 0.178, 0.16 - Math.sin((n % 8) / 8 * Math.PI) * 0.36]), [5.7, 0.95]]), 0.26, "#b5674a", [0, 6.1, -2.55], 0), ...range(9).map((n) => brick(0.09, 0.5, 0.06, C.gold, [-5.66 + n * 1.415, 6.0, -2.38])), box(11.6, 0.14, 0.44, C.gold, [0, 7.05, -2.6], 0.04),
    ...[-5.0, 5.0].map((x) => rod(0.07, 0.1, 10 * SCALE, "#d8d0bb", [x, STAGE, -1.95])), ...[-5.0, 5.0].map((x) => rod(0.2, 0.24, 0.08, C.gold, [x, STAGE + 0.03, -1.95])), group([xs[0], STAGE + 0.03, Z], ...one), ...xs.slice(1).map((x) => rod(1.3, 1.34, 0.05, C.deep, [x, STAGE + 0.02, Z], 48)), rod(1.3, 1.34, 0.05, C.deep, [xs[0], STAGE + 0.01, Z], 48),
    ...strip, projector, ...legs, ...[-2.2, -1.25, -0.3, 0.65, 1.6, 2.55, 3.5, 4.45].map(seat));
  yield;
  const canvas = solid(new THREE.BoxGeometry(9.2, 5.0, 0.04).translate(0, 2.5, 0), paint("#f3e6bf"), [0, STAGE + 0.6, -2.88]); canvas.castShadow = false;
  const screen = canvas.material as THREE.MeshLambertMaterial, dim = new THREE.Color("#2c6470"), warm = new THREE.Color("#f3dfa6");
  const line = solid(new THREE.CylinderGeometry(0.075, 0.075, 10.1, 16).rotateZ(Math.PI / 2), paint(C.gold, { emissive: "#ffb938", emissiveIntensity: 1 }), [0, STAGE + 10 * SCALE + 0.03, -1.95]), hot = line.material as THREE.MeshLambertMaterial;
  // The 10% sign is one box with one picture, which is a sixth of the drawings.
  const face = document.createElement("canvas"), ink = face.getContext("2d")!; face.width = 192; face.height = 112;
  ink.fillStyle = C.honey; ink.fillRect(0, 0, 192, 112); ink.fillStyle = C.navy; ink.textAlign = "center"; ink.textBaseline = "middle"; ink.font = "500 66px ClubSans, Arial, sans-serif"; ink.fillText("10%", 96, 60);
  const map = new THREE.CanvasTexture(face); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const plaque = new THREE.BoxGeometry(1.5, 0.875, 0.08), uv = plaque.attributes.uv; range(uv.count).forEach((i) => { if (i < 16) uv.setXY(i, 0.02, 0.02); });
  const flag = solid(plaque, paint("#ffffff", { map, emissive: "#6b4f1c", emissiveIntensity: 1 }), [-4.75, STAGE + 10 * SCALE + 0.62, -1.86]);

  const ray = beam([HEAD[0] + Math.sin(yaw) * 0.92, HEAD[1] + 0.3, HEAD[2] + Math.cos(yaw) * 0.92], AIM, 1.75, "#fff0c0", 0.5, 0.12), lights = glows(12), paper = many(new THREE.BoxGeometry(0.2, 0.014, 0.12), 100, (i) => [C.gold, C.teal, C.mint, C.paper, C.honey, "#b5674a"][i % 6]);
  paper.castShadow = false;
  /* Who stands where for each choice: BellKor in white, Big Chaos in teal and
     Pragmatic Theory in gold. The last two watch from the side until they join. */
  const F = STAGE + 0.035, crew = yield* each([["#efe8d6", 3, "short", [[-3.75, 1.05], [-1.15, 0.95], [2.2, 1.15]]], ["#efe8d6", 9, "curls", [[-2.5, 1.0], [0.95, 1.05], [4.2, 1.05]]], [C.teal, 1, "bun", [[-4.95, 0.5], [-4.95, 0.5], [1.55, 0.7]]], [C.teal, 12, "short", [[-4.8, 1.35], [-4.8, 1.35], [2.75, 1.6]]], [C.gold, 5, "bob", [[4.95, 1.4], [4.95, 1.4], [3.45, 1.65]]], [C.gold, 8, "wrap", [[4.75, 0.45], [4.75, 0.45], [4.75, 0.35]]]] as [string, number, "short", [number, number][]][],
    ([top, tone, hair, spots], i) => ({ m: walker(top, wood(tone), 1.16 + noise(i) * 0.1, { seed: i * 4 + 2, hair, legs: ["#23425a", C.deep, "#8a7a5c", C.navy, C.deep, "#3f3a2c"][i] }), spots, i }));
  yield;
  const doing: [Pose, Pose, Pose][] = [[poses.hips, poses.raise, hurrah], [{ ...poses.show, armR: [2.2, 0.2, 0.3] }, hurrah, poses.raise], [poses.crossed, poses.crossed, hurrah], [poses.relaxed, poses.talk, poses.wave], [poses.relaxed, poses.hips, hurrah], [poses.crossed, poses.relaxed, poses.clap]];
  let shown = -1;
  const root = group([0, 0, 0], enter(set, "stands", 0), enter(canvas, "stands", 0.1), enter(line, "drop", 0.3), enter(flag, "drop", 0.36), enter(cans, "whole", 0.2), enter(reels, "whole", 0.3), ...crew.map(({ m }, i) => enter(m, "stands", 0.3 + i * 0.03)), enter(ray, "whole", 0.45), enter(lights, "whole", 0.45), enter(paper, "whole", 0.4));
  yield;
  return {
    root,
    views: [{ eye: [-6.2, 6.2, 23.8], at: [0, 3.1, 0] }, { eye: [3.6, 5.4, 24.2], at: [0, 3.15, 0] }],
    alive: true,
    update({ p, step, time, light }) {
      const s = clamp(step, 0, 2), win = ease(s, 1.72, 1.98), moved = s !== shown;
      reels.position.set(HEAD[0], HEAD[1], HEAD[2]); reels.rotation.set(0, yaw, 0);
      reels.place((o, i) => { o.position.set(0, 1.28 + (i ? -0.32 : 0.12), i ? 0.62 : -0.68); o.rotation.x = time * (i ? 0.8 : 0.65) + p * 7; o.scale.setScalar(i ? 0.52 : 0.62); });
      if (moved) cans.place((o, n) => {
        const { k, i, n: all, h } = stacks[n], t = clamp((s - k) * 1.55 - (i / all) * 0.62) / 0.93, e = ease(clamp(t)), y = F + 0.03 + i * h;
        // Each one comes over the seats, spins and lands flat.
        const side = i % 2 ? 1 : -1, a = i * 0.7;
        if (t <= 0) { o.scale.setScalar(0); return; }
        o.position.set(xs[k + 1] + (1 - e) * (side * 1.6 + Math.sin(a) * 0.6), y + Math.sin(Math.PI * e) * 0.9 + (1 - e) * (1.6 + noise(i, 3) * 1.5), Z + (1 - e) * (3 + Math.cos(a) * 0.6));
        o.rotation.set((1 - e) * 0.6, a * (1 - e), (1 - e) * -0.3 * side); const grow = Math.min(1, t * 5); o.scale.set(grow * (n % 2 ? 1 : 0.985), (grow * h) / 0.1, grow * (n % 2 ? 1 : 0.985));
      });
      shown = s;
      for (const { m, spots, i } of crew) {
        const late = clamp((s % 1 || (s ? 1 : 0)) * 1.25 - (i % 3) * 0.06), k = s ? Math.min(1, Math.ceil(s) - 1) : 0, t = s ? ease(late) : 0, [a, b] = [spots[k], spots[k + 1]], dx = b[0] - a[0], dz = b[1] - a[1], far = Math.hypot(dx, dz), go = far > 0.4 ? Math.min(1, 4 * t * (1 - t) * 1.6) : 0;
        const yawTo = (at: [number, number], tower: number) => clamp((xs[tower] - at[0]) * 0.75, -1, 1), out = Math.sin(time * 2 + i * 1.7);
        // Around the front of whatever is standing there.
        m.position.set(mix(a[0], b[0], t), F, mix(a[1], b[1], t) + Math.sin(Math.PI * t) * (far > 2.5 ? 0.55 : 0));
        const look = mix(yawTo(a, k), yawTo(b, k + 1), t), turnTo = Math.atan2(dx, dz);
        m.rotation.y = mix(look, turnTo, go);
        if (go > 0.3) m.walk(t * far, go); else { const pose = between(doing[i][k], doing[i][k + 1], t); pose.back![1] += out * 0.02; pose.head![0] -= 0.12; if (win) { pose.drop = (pose.drop ?? 0) + Math.max(0, out) * 0.03 * win; m.position.y += Math.max(0, Math.sin(time * 5 + i * 1.3)) * 0.09 * win; } m.pose(pose); }
      }
      screen.color.lerpColors(dim, warm, mix(0.05 + ease(p, 0, 0.35) * 0.1, 1, win));
      hot.emissiveIntensity = win * 0.75;
      const flick = 0.93 + Math.sin(time * 13) * 0.03 + Math.sin(time * 7.3) * 0.04;
      ray.power(mix(0.45, 1, ease(p, 0, 0.3)) * flick);
      range(10).forEach((i) => lights.set(i, -4.5 + i, STAGE + 5.03, -1.85, win * (0.62 + Math.sin(time * 2.4 - i * 0.8) * 0.2), 0.75, "#ffcf70"));
      lights.set(10, HEAD[0] + Math.sin(yaw) * 1, HEAD[1] + 0.36, HEAD[2] + Math.cos(yaw) * 1, 0.8 * flick, 0.5, "#fff0c0"); lights.set(11, xs[2], STAGE + 5.2, Z, win * 0.5, 1.9, "#ffdf9a");
      paper.visible = win > 0.01;
      if (paper.visible) paper.place((o, i) => {
        const t = (i / 100 + time * 0.055 + noise(i) * 0.3) % 1, y = 6.7 - t * 6.1; o.position.set(-4.9 + noise(i, 2) * 9.8 + Math.sin(time * 0.9 + i) * 0.16, y, -1.5 + noise(i, 3) * 3.4 + Math.cos(time * 0.8 + i) * 0.1);
        o.rotation.set(time * (0.8 + noise(i, 4)) + i, i, time * 0.7 + i); o.scale.setScalar(win * Math.min(1, (1 - t) * 9, t * 20));
      });
      light.sun = mix(0.62, 0.85, win); light.sky = mix(0.72, 0.9, win); light.from = [-7, 9, 20]; light.lamp = { at: [1.5, 5.2, 1.2], power: 5 + win * 8, color: "#ffdf9f" };
    },
  };
}
/* 214 students, one for every thousand, and one scatter of chalk dots. Three
   lines are drawn through it. Each one finds some of the dots and misses the
   rest, and between them they find all. */
function* students(): Making {
  const ROWS = [11, 13, 14, 16, 18, 20, 21, 23, 25, 26, 27], D0 = 2.75, DEEP = 0.475, RISE = 0.07, WIDE = 0.86, CZ = -3.3;
  const seats = ROWS.flatMap((n, r) => range(n).map((i) => ({ r, i, n, a: WIDE * (-1 + (2 * i) / (n - 1)) })));
  const spot = ({ r, a }: { r: number; a: number }, back = 0): V3 => { const d = D0 + r * DEEP + back; return [Math.sin(a) * d, 0.16 + r * RISE, Math.cos(a) * d + CZ]; };
  // A bent slab between two circles, for tiers, desks and benches.
  const ring = (from: number, to: number, h: number, y: number, color: string, a = 1.0) => {
    const p: number[] = [], n: number[] = [], index: number[] = [], sides: [number, number, number, number, number][] = [[from, y, y + h, -1, 0], [from, to, y + h, 0, 1], [to, y + h, y, 1, 0]];
    sides.forEach(([u, v, w, out, up]) => range(21).forEach((i) => {
      const t = a * (i / 10 - 1), s = Math.sin(t), c = Math.cos(t), ends = up ? [[u, w], [v, w]] : [[u, v], [u, w]], b = p.length / 3;
      ends.forEach(([r, tall]) => { p.push(s * r, tall, c * r); n.push(s * out, up, c * out); });
      if (i) index.push(b - 2, b - 1, b, b, b - 1, b + 1);
    }));
    for (const s of [-1, 1]) { const b = p.length / 3, x = Math.sin(a) * s, z = Math.cos(a); [[from, y], [from, y + h], [to, y + h], [to, y]].forEach(([r, tall]) => { p.push(x * r, tall, z * r); n.push(z * s, 0, -x * s); }); index.push(...(s > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2])); }
    return solid(shell(index, p, n), color, [0, 0, CZ]);
  };
  const tones = [C.navy, C.pine, "#3d7f8c", C.gold, C.paper, "#b5674a", C.teal, "#23425a"], top = (i: number) => tones[Math.floor(noise(i, 7) * 8)];
  const torso = join([new THREE.LatheGeometry([[0.15, 0], [0.155, 0.2], [0.17, 0.4], [0.15, 0.47], [0.07, 0.53]].map(([x, y]) => new THREE.Vector2(x, y)), 8).scale(1, 1, 0.8), new THREE.CylinderGeometry(0.05, 0.045, 0.27, 5, 1, true).rotateX(-0.55).translate(0.185, 0.33, 0.06), new THREE.CylinderGeometry(0.045, 0.04, 0.22, 5, 1, true).rotateX(1.35).translate(0.17, 0.215, 0.2)]);
  const sleeve = new THREE.CylinderGeometry(0.042, 0.05, 0.4, 5, 1, true).translate(0, 0.2, 0), face = new THREE.SphereGeometry(0.15, 7, 5).scale(0.96, 1.08, 1).translate(0, 0.68, 0);
  // Short, long, a bun and a scarf.
  const crown = (r: number, down: number, tall = 1) => new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, down).scale(1, tall, 1).rotateX(-0.3).translate(0, 0.7, -0.015), knot = (r: number, y: number, z: number) => new THREE.SphereGeometry(r, 6, 4).translate(0, y, z);
  const kinds = [crown(0.166, 1.75), crown(0.185, 2.2, 1.25), join([crown(0.166, 1.75), knot(0.085, 0.86, -0.12)]), join([crown(0.178, 1.95), knot(0.06, 0.62, -0.19)])];
  const shades = ["#2a1a12", "#3b2416", "#241d1a", "#6b4426", "#1c1714", "#8f6234", "#b5834a"], scarves = [C.gold, C.mint, "#b5674a", C.paper];
  const bodies = many(torso, 214, top), heads = many(face, 214, wood), arms = many(sleeve, 214, top), cards = many(new THREE.BoxGeometry(0.42, 0.31, 0.02).translate(0, 0.14, 0), 214, (i) => [C.gold, C.teal, "#fffdf4"][i % 3]);
  yield;
  const styles = seats.map((_, i) => { const v = noise(i, 5); return v < 0.42 ? 0 : v < 0.7 ? 1 : v < 0.88 ? 2 : 3; });
  const hair = kinds.map((g, k) => { const own = range(214).filter((i) => styles[i] === k), m = many(g, own.length, (n) => (k === 3 ? scarves[own[n] % 4] : shades[Math.floor(noise(own[n], 4) * 7)])); m.castShadow = false; return { m, own }; });
  [heads, arms, cards].forEach((m) => { m.castShadow = false; });
  const S = 0.92, turned = (i: number) => Math.PI + seats[i].a + (noise(i, 9) - 0.5) * 0.35;
  const sit = (o: THREE.Object3D, i: number) => { o.position.set(...spot(seats[i])); o.position.y += 0.2; o.rotation.y = turned(i); o.scale.setScalar(S * (0.95 + noise(i, 3) * 0.12)); };
  bodies.place(sit); heads.place(sit); hair.forEach(({ m, own }) => m.place((o, n) => sit(o, own[n])));
  yield;

  // The board, its frame and the dots.
  const BZ = -3.3, line = (x: number) => 1.15 + (x + 4.4) * 0.345, wave = (x: number) => 2.55 + Math.sin((x + 5.5) * 0.92 + 1.3) * 1.35, stairs = (x: number) => 1.35 + Math.floor((x + 4.4) / 1.76) * 0.72;
  const LINES: ((x: number) => number)[] = [line, wave, stairs], dots = ([[-3.7, 0], [-2.1, 0], [1.5, 0], [3.9, 0], [-4.1, 1], [-1.3, 1], [2.4, 1], [4.25, 1], [-3.1, 2], [-0.3, 2], [0.6, 2], [3.1, 2]] as const).map(([x, k]) => ({ x, k, y: LINES[k](x) }));
  const spots = still(...dots.map(({ x, y }) => disc(0.13, 0.13, 0.03, "#8fb0bd", [x, y, 0], 20)));
  yield;
  // Three chalk lines in one shape, drawn one after another.
  const chalk = [range(45).map((i): V3 => [-4.4 + i * 0.2, line(-4.4 + i * 0.2), 0.05]), range(45).map((i): V3 => [-4.4 + i * 0.2, wave(-4.4 + i * 0.2), 0.11]), range(45).map((i): V3 => [-4.4 + Math.floor(i / 9) * 1.76 + (i % 9) * 0.2175, 1.35 + Math.floor(i / 9) * 0.72, 0.17])];
  const tube = { p: [] as number[], n: [] as number[], c: [] as number[], i: [] as number[] }, trace: { share: number; k: number }[] = [], SIDES = 7, RAD = 0.075;
  chalk.forEach((points, k) => {
    const color = new THREE.Color([C.gold, C.teal, "#fbf8ee"][k]);
    points.slice(1).forEach((q, i) => {
      const o = points[i], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy), base = tube.p.length / 3;
      for (const [e, cap] of [[o, -1], [q, 1]] as const) range(SIDES).forEach((m) => { const u = Math.cos((m / SIDES) * 6.2832), v = Math.sin((m / SIDES) * 6.2832), n = [(-dy / l) * u, (dx / l) * u, v]; tube.n.push(...n); tube.p.push(e[0] + n[0] * RAD + (dx / l) * cap * RAD * 0.35, e[1] + n[1] * RAD + (dy / l) * cap * RAD * 0.35, e[2] + v * RAD); tube.c.push(color.r, color.g, color.b); });
      range(SIDES).forEach((m) => { const a = base + m, b = base + ((m + 1) % SIDES); tube.i.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); });
      trace.push({ share: (q[0] + 4.4) / 8.8 - 0.004, k });
    });
  });
  const tg = shell(tube.i, tube.p, tube.n, tube.c);
  const drawn = solid(tg, dye); drawn.castShadow = false;
  const wide = WIDE + 0.07, edge = D0 + 10 * DEEP + 0.3;
  yield;
  const hall = still(...range(11).map((r) => ring(D0 + r * DEEP - 0.29, edge, RISE + (r ? 0 : 0.1), r ? 0.09 + r * RISE - RISE + 0.07 : 0, r % 2 ? "#e6dfcc" : C.paper, wide)), ...range(11).flatMap((r) => [ring(D0 + r * DEEP - 0.27, D0 + r * DEEP - 0.14, 0.26, 0.16 + r * RISE, r % 2 ? "#b98650" : "#c39058", wide - 0.02), ring(D0 + r * DEEP - 0.06, D0 + r * DEEP + 0.14, 0.17, 0.16 + r * RISE, "#94613a", wide - 0.02)]),
    // Panels round the back of the hall, and the floor in front of the board.
    ring(edge, edge + 0.07, 0.78, 0, "#b98650", wide), ring(edge - 0.02, edge + 0.12, 0.06, 0.78, "#94613a", wide + 0.01), ring(edge, edge + 0.1, 0.1, 0, "#94613a", wide + 0.005), ...range(29).map((i) => { const a = (-1 + i / 14) * wide; return turn(brick(0.07, 0.68, 0.06, "#94613a", [Math.sin(a) * (edge + 0.08), 0.1, Math.cos(a) * (edge + 0.08) + CZ]), a); }), ring(0.4, D0 - 0.29, 0.12, 0, "#d8cba9", 1.5),
    box(10.3, 5.1, 0.16, "#94613a", [0, 0.5, BZ - 0.12], 0.04), brick(9.9, 4.7, 0.16, C.navy, [0, 0.7, BZ - 0.06]), brick(9.9, 0.08, 0.24, "#c08a55", [0, 0.62, BZ + 0.1]), ...[C.gold, C.teal, C.paper].map((c, i) => turn(bar(0.035, 0.24, c, [-0.5 + i * 0.4, 0.735, BZ + 0.14]), 0, 0, Math.PI / 2)), brick(0.36, 0.09, 0.14, "#6d8590", [1.4, 0.7, BZ + 0.14]),
    ...[-4.7, 4.7].map((x) => brick(0.16, 5.5, 0.16, "#7b4f26", [x, 0, BZ - 0.26])), box(9.4, 0.17, 1.15, "#c08a55", [0, 0, BZ + 0.72], 0.03), box(0.5, 0.85, 0.4, "#94613a", [-4.0, 0.14, BZ + 0.75], 0.03), brick(0.6, 0.05, 0.46, "#c08a55", [-4.0, 0.98, BZ + 0.75]), brick(0.26, 0.02, 0.2, C.paper, [-4.0, 1.03, BZ + 0.75]));
  yield;
  spots.position.z = BZ + 0.06; drawn.position.z = BZ + 0.05;
  const teacher = walker("#3d7f8c", wood(6), 1.2, { legs: C.deep, hair: "short", seed: 21, tint: "#6b4426" }), stick = calm(still(rod(0.012, 0.022, 1.25, C.honey))), hold = group([0, 0, 0], stick), lights = glows(14, "#ffe9b0", 0.4);
  yield;
  teacher.hands.L.add(hold); stick.rotation.x = Math.PI - 0.25; teacher.position.set(0, 0.14, BZ + 1.0);
  const WHEN = [[0.1, 0.29], [0.32, 0.51], [0.54, 0.73]] as const;
  let last = -1;
  const root = group([0, 0, 0], enter(hall, "stands", 0.02), enter(spots, "stands", 0.3), enter(drawn, "whole"), enter(bodies, "whole", 0.25), enter(heads, "whole", 0.25), ...hair.map(({ m }) => enter(m, "whole", 0.25)), enter(arms, "whole", 0.25), enter(cards, "whole", 0.25), teacher, enter(lights, "whole", 0.4));
  yield;
  return {
    root,
    views: [{ eye: [-6, 13.4, 20.8], at: [0, 1.7, -0.3] }, { eye: [2.6, 11.6, 22], at: [0, 1.95, -0.4] }],
    alive: true,
    update({ p, time, light }) {
      const share = WHEN.map(([a, b]) => clamp((p - a) / (b - a)));
      let n = 0;
      while (n < trace.length && share[trace[n].k] >= trace[n].share) n += 1;
      tg.setDrawRange(0, n * SIDES * 6); drawn.visible = n > 0;
      const now = share[2] > 0 ? 2 : share[1] > 0 ? 1 : 0, t = share[now], busy = t > 0 && t < 1, x = -4.4 + t * 8.8 * (now === 2 ? 0.988 : 1), tip = LINES[now](Math.min(x, 4.39));
      if (busy) lights.set(0, x, tip, BZ + 0.2 + now * 0.06, 0.95, 0.55 + Math.sin(time * 9) * 0.04, "#fff0c0"); else lights.set(0, 0, 0, 0, 0);
      lights.set(1, x, tip, BZ + 0.24, busy ? 0.9 : 0, 0.2, "#ffffff");
      dots.forEach((d, i) => {
        // A dot lights up when its line goes through it.
        const hit = clamp((share[d.k] - (d.x + 4.4) / 8.8) * 14 + 0.2), ring = bump(share[d.k], (d.x + 4.4) / 8.8 - 0.02, (d.x + 4.4) / 8.8 + 0.22);
        lights.set(2 + i, d.x, d.y, BZ + 0.3, hit * (0.75 + 0.1 * Math.sin(time * 2 + i)), 0.36 + ring * 0.5, ["#ffcf6b", "#a9f0e6", "#ffffff"][d.k]);
      });
      // The teacher keeps up with the chalk and points at it.
      const at1 = mix(-3.0, 2.6, share[0]), back1 = ease(p, 0.285, 0.33), at2 = mix(-3.0, 2.6, share[1]), back2 = ease(p, 0.505, 0.55), at3 = mix(-3.0, 3.6, share[2]);
      const tx = p < 0.33 ? mix(at1, -3.0, back1) : p < 0.55 ? mix(at2, -3.0, back2) : at3, goes = busy ? 0.75 : Math.max(bump(p, 0.285, 0.33), bump(p, 0.505, 0.55)), away = !busy && goes > 0.01;
      teacher.position.x = tx; const dx = x - tx, dy = tip - 1.3, up = Math.atan2(dy, Math.max(0.5, Math.abs(dx) * 0.6 + 0.6)), done = ease(p, 0.73, 0.78);
      teacher.rotation.y = away ? -1.35 : mix(0.85, 0.15, done);
      teacher.walk(tx, goes, away ? {} : { armL: [mix(1.35 + up * 0.7, 0.5, done), mix(0.25, 0.5, done), mix(0.05, 1.7, done), mix(0, -0.4, done)], head: [mix(-0.3, -0.05, done), 0, mix(0.3, 0, done)] });
      if (p !== last) {
        last = p;
        // A third of the class likes each line, and about half of those say so.
        const lift = seats.map((_, i) => { const k = i % 3, w = noise(i, 12) * 0.05; return noise(i, 13) < 0.38 ? ease(p, WHEN[k][1] - 0.05 + w, WHEN[k][1] + 0.01 + w) : 0; });
        arms.place((o, i) => { sit(o, i); const a = turned(i), k = o.scale.x, s = lift[i]; o.position.x -= Math.cos(a) * 0.19 * k; o.position.z += Math.sin(a) * 0.19 * k; o.position.y += 0.44 * k; o.rotation.set(mix(2.55, 0.08 + noise(i, 2) * 0.15, s), a, noise(i, 6) * 0.2 * s, "YXZ"); });
        cards.place((o, i) => { sit(o, i); const a = turned(i), k = o.scale.x, s = lift[i]; o.position.x -= Math.cos(a) * 0.2 * k; o.position.z += Math.sin(a) * 0.2 * k; o.position.y += (0.3 + 0.52 * s) * k; o.rotation.set(0.1, a, (noise(i, 6) - 0.5) * 0.3, "YXZ"); o.scale.setScalar(s * k); });
      }
      light.sun = 1; light.from = [-7, 15, mix(9, 14, p)];
    },
  };
}
export const models: Models = { camp, team, printer, netflix, class: students };
export const backdrop: Backdrop = { key: "team", p: 1, pick: 0, view: { eye: [-3, 13.6, 23], at: [-0.3, 0.5, 0.4] } };
