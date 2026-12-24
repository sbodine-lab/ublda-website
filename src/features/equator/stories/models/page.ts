import * as THREE from "three";
import { C, STRIDE, ball, beam, between, box, boxShape, chair, clamp, crowdShapes, cut, dye, each, ease, enter, glows, grass, group, hoop, join, many, mix, noise, paint, person, polygon, poses, range, rider, rod, roller, seated, size, solid, turn, walker, walking, wood, type Color, type Making, type Models, type Mover, type Pose, type V3 } from "./kit";

/** Boxes and rods that share one shape and are stretched to size, which makes
    them quick to build. They are only for pieces that go into `still`. */
const cube = boxShape(1, 1, 1), stem = new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
const brick = (w: number, h: number, d: number, color: Color, at: V3 = [0, 0, 0]) => { const m = solid(cube, color, at); m.scale.set(w, h, d); return m; };
const bar = (r: number, h: number, color: Color, at: V3 = [0, 0, 0]) => { const m = solid(stem, color, at); m.scale.set(r, h, r); return m; };
/** A round plate that faces the viewer. */
const disc = (front: number, back: number, d: number, color: Color, at: V3 = [0, 0, 0], sides = 24) => solid(new THREE.CylinderGeometry(front, back, d, sides).rotateX(Math.PI / 2), color, at);
const put = (x: number, y: number, z: number, o: THREE.Object3D, yaw = 0) => turn(group([x, y, z], o), yaw);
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
const calm = (o: THREE.Object3D) => { o.traverse((m) => { m.castShadow = false; }); return o; };
/** A tall pine whose skirts of needles hang in points. */
function fir() {
  const under = new THREE.CircleGeometry(1, 12).rotateX(Math.PI / 2);
  const skirts = range(6).map((k) => {
    const g = new THREE.ConeGeometry(0.62 - k * 0.09, 0.86 - k * 0.05, 14, 1, true).translate(0, 0.42, 0), p = g.attributes.position;
    for (let n = 15; n < p.count; n += 2) p.setXYZ(n, p.getX(n) * 0.8, p.getY(n) + 0.12, p.getZ(n) * 0.8);
    g.computeVertexNormals();
    return group([0, 1.08 + k * 0.45, 0], turn(solid(g, "#2f7d72"), k * 0.7), size(solid(under, "#2f7d72", [0, 0.13, 0]), 0.5 - k * 0.075));
  });
  const all = still(rod(0.075, 0.15, 1.5, "#6f4a2a"), bar(0.16, 0.03, C.sand), ...skirts, ...[0.5, 0.75, 0.95].map((y, k) => turn(bar(0.015, 0.22, "#6f4a2a", [0, y, 0]), k * 2, 0, 1.1)));
  return (all.children[0] as THREE.Mesh).geometry;
}

/* Hats. A figure has nowhere to put one, so this works out where a pose takes the head. */
const brow = new THREE.Matrix4(), joint = new THREE.Matrix4(), tip = new THREE.Euler();
function browOf({ back = [], head = [], drop = 0 }: Pose) {
  brow.makeTranslation(0, -drop, 0);
  for (const [y, [nod = 0, lean = 0, twist = 0]] of [[0.6, back], [1.06, head]] as const) brow.multiply(joint.makeTranslation(0, y, 0)).multiply(joint.makeRotationFromEuler(tip.set(nod, twist, -lean, "ZXY"))).multiply(joint.makeTranslation(0, -y, 0));
  return brow;
}
/** Puts a hat on someone who moves. Call the `pose` it gives back in place of theirs. */
function hatted(m: Mover, hat: THREE.Object3D) {
  hat.matrixAutoUpdate = false;
  m.children[0].add(hat);
  return (pose: Pose) => { m.pose(pose); hat.matrix.copy(browOf(pose)); hat.matrixWorldNeedsUpdate = true; };
}
/** Puts a hat on someone who stands still. */
const topped = (o: THREE.Group, pose: Pose, hat: THREE.Object3D) => { hat.applyMatrix4(browOf(pose)); return o.add(hat); };
/** Hair that shows under a hat. Wearers have none of their own. */
const fringe = (hair: string) => solid(new THREE.SphereGeometry(0.162, 12, 5, 0, Math.PI * 2, 0, 1.68).rotateX(-0.78).scale(1, 1.04, 1.02), hair, [0, 1.22, -0.004]);
const knit = (color: string, hair = "#2a1a12") => still(fringe(hair), turn(group([0, 1.245, 0], solid(new THREE.SphereGeometry(0.173, 14, 6, 0, Math.PI * 2, 0, 1.5).scale(1, 1.1, 1.02), color), solid(new THREE.CylinderGeometry(0.183, 0.187, 0.08, 16), color, [0, 0.035, 0]), solid(new THREE.CylinderGeometry(0.189, 0.189, 0.012, 16), "#f7f4ec", [0, 0.06, 0]), dot(0.05, "#f7f4ec", [0, 0.215, 0])), 0, -0.2));
const felt = (color: string, band: string, hair = "#2a1a12") => still(fringe(hair), turn(group([0, 1.3, 0], rod(0.28, 0.285, 0.022, color, [0, 0, 0], 20), rod(0.13, 0.175, 0.15, color, [0, 0.015, 0], 16), rod(0.172, 0.18, 0.035, band, [0, 0.02, 0], 16)), 0, -0.1));

/* A logging camp in the 1820s. Seven pines stand in front of the cabin and come
   down one at a time. Each cutter has a column on the board, under a cap in the
   same color, and red fells the most. */
const RED = "#c4513a", BLUE = "#3d7f8c";
/** When each tree goes, where it stands, which way it falls, how big it is and whose column it counts in. */
const FELL = [[0.08, -2, -2.05, -1.85, 0.9, 0], [0.24, -2.3, -0.95, -1.55, 0.98, 0], [0.4, -1.95, 0.15, -1.3, 0.86, 0], [0.56, -1.15, 1.1, -1.12, 0.8, 0], [0.7, 0.55, 0.95, 1.42, 1.12, 2], [0.48, 2.35, -0.5, 1.6, 0.9, 1], [0.16, 2.05, -1.75, 1.95, 0.94, 1]];
function* camp(): Making {
  const needles = fir(), SHADE = "#a2b4ba", dark = paint(SHADE, { vertexColors: true }); // the darker pines are the same tree in another tint
  yield;
  const trees = FELL.map(([at, x, z, a, h, crew], i) => {
    const tree = size(solid(needles, i % 2 ? dark : dye), h), swing = group([0, 0, 0], tree), row = FELL.filter((f) => f[5] === crew && f[0] < at).length;
    return { at, x, z, a, h, crew, row, tree, swing, all: enter(turn(group([x, 0.52, z], swing), a), "stands", 0.2 + i * 0.03) };
  });
  const BIG = 4, fallen = (i: number, p: number) => clamp((p - trees[i].at) / 0.1);

  // Far trees are cut paper, each row paler.
  const leaf = shell(range(18), [-0.07, -0.3, 0, 0.07, -0.3, 0, 0, 1.6, 0, ...range(5).flatMap((k) => [-0.92 + k * 0.16, 0.45 + k * 0.66, 0, 0.92 - k * 0.16, 0.45 + k * 0.66, 0, 0, 1.55 + k * 0.62, 0])], range(18).flatMap(() => [0, 0, 1]));
  const card = (r: number, a: number, h: number, color: string) => { const m = turn(solid(leaf, color, [Math.sin(a) * r, 0.25, -Math.cos(a) * r]), -a * 0.6); m.scale.set(h / 4, h / 4, 1); return m; };
  const far = calm(still(...range(17).map((i) => card(6.1 + (i % 2) * 0.09, -1.14 + i * 0.1425, 4.2 + noise(i, 3) * 1.3, "#a6d3c8")), ...range(15).map((i) => card(5.55 + (i % 2) * 0.09, -1.08 + i * 0.154, 3.1 + noise(i, 4) * 1.2, "#85bdb1"))));
  const woods = many(needles, 13, (i) => (i % 3 === 1 ? "#ffffff" : SHADE));
  woods.place((o, i) => { const a = -1.36 + i * 0.227, r = 4.85 + (i % 2) * 0.35 - noise(i, 6) * 0.2; o.position.set(Math.sin(a) * r, 0.24, -Math.cos(a) * r); o.rotation.y = i; o.scale.setScalar(0.98 + noise(i, 5) * 0.45); });

  yield;
  const log = (l: number, r = 0.13, color = "#8a5b2c") => group([0, 0, 0], turn(bar(r, l, color, [l / 2, 0, 0]), 0, 0, Math.PI / 2), ...[-1, 1].map((s) => turn(bar(r * 0.8, 0.02, C.sand, [s * l / 2 + (s < 0 ? 0 : 0.02), 0, 0]), 0, 0, Math.PI / 2)));
  const shake = "#5d6f5a";
  const cabin = group([0.1, 0.27, -3.25],
    ...range(7).flatMap((i) => [put(0, 0.12 + i * 0.22, 0.95, log(3.3, 0.12, i % 2 ? "#8a5b2c" : "#7b4f26")), ...[-1.45, 1.45].map((x) => put(x, 0.2 + i * 0.22, 0, log(2.3, 0.12, i % 2 ? "#7b4f26" : "#8a5b2c"), Math.PI / 2))]),
    cut(polygon([[-1.45, 0], [1.45, 0], [0, 0.95]]), 0.12, "#8a5b2c", [0, 1.62, 0.9], 0.01), brick(2.8, 1.6, 0.1, "#6b4422", [0, 0, -0.9]),
    ...[-1, 1].flatMap((s) => [turn(brick(2.05, 0.08, 2.5, shake, [s * 0.88, 2.04, 0]), 0, 0, -s * 0.585), ...range(4).map((k) => turn(brick(0.05, 0.05, 2.52, "#4c5d4a", [s * (0.35 + k * 0.42), 2.46 - k * 0.278, 0]), 0, 0, -s * 0.585))]),
    brick(0.66, 1.16, 0.08, "#4a2f18", [0, 0, 1.06]), brick(0.54, 1.06, 0.1, "#b5674a", [0, 0, 1.07]), ball(0.035, C.gold, [0.18, 0.52, 1.14]), brick(0.9, 0.1, 0.4, "#a8763b", [0, -0.03, 1.3]),
    ...[-0.93, 0.93].flatMap((x) => [brick(0.62, 0.56, 0.08, "#4a2f18", [x, 0.6, 1.06]), brick(0.48, 0.42, 0.1, "#ffe3a0", [x, 0.67, 1.07]), brick(0.04, 0.42, 0.13, "#4a2f18", [x, 0.67, 1.07]), brick(0.48, 0.04, 0.13, "#4a2f18", [x, 0.86, 1.07])]),
    ...range(8).map((k) => box(0.36 + noise(k) * 0.05, 0.22, 0.36, k % 2 ? "#8b8b7d" : "#a09f90", [0.98, 1.4 + k * 0.17, -0.45], 0.05)));
  yield;
  const wheel = (x: number, z: number, r: number) => group([x, r, z], solid(new THREE.TorusGeometry(r - 0.04, 0.045, 6, 24), "#4a2f18"), ...range(4).map((i) => turn(group([0, 0, 0], brick(0.04, r * 2 - 0.1, 0.04, "#a8763b", [0, 0.05 - r, 0])), 0, 0, (i * Math.PI) / 4)), turn(bar(0.07, 0.14, "#4a2f18", [0, 0, -0.07]), 0, Math.PI / 2));
  const wagon = turn(group([3.2, 0.24, 3.5], brick(2.2, 0.1, 1.05, "#a8763b", [0, 0.5, 0]), ...[-0.55, 0.55].flatMap((z) => [wheel(-0.7, z * 1.13, 0.36), wheel(0.72, z * 1.13, 0.42), ...[-1, 1].map((x) => brick(0.06, 0.75, 0.06, "#6f4a2a", [x, 0.5, z * 0.92]))]),
    ...[[0, -0.29], [0, 0], [0, 0.29], [0.245, -0.145], [0.245, 0.145], [0.49, 0]].map(([y, z], i) => put(0.05 * (i % 2), 0.75 + y, z, log(2.5 - (i % 3) * 0.12, 0.142))), turn(bar(0.03, 1.1, "#6f4a2a", [-1.1, 0.4, 0]), 0, 0, 1.35)), 0.5);
  yield;
  // A painted cap heads each cutter's column.
  const cap = (x: number, color: string) => group([x, 1.5, 0.07], cut((s) => { s.moveTo(-0.17, 0); s.absarc(0, 0, 0.17, Math.PI, 0, true); s.closePath(); }, 0.03, color, [0, 0.07, 0], 0), brick(0.41, 0.085, 0.045, color, [0, -0.02, 0]), brick(0.41, 0.02, 0.05, C.paper, [0, 0.065, 0]), disc(0.055, 0.055, 0.04, C.paper, [0, 0.27, 0], 12));
  const board = turn(group([-3.25, 0.24, 3.5], ...[-0.95, 0.95].map((x) => rod(0.075, 0.09, 2.06, "#6f4a2a", [x, 0, -0.1])), ...range(4).map((i) => box(2.3, 0.375, 0.1, i % 2 ? "#6b431c" : "#7a4d26", [noise(i) * 0.05, 0.4 + i * 0.385, 0], 0.03)), ...[RED, C.gold, BLUE].map((c, i) => cap((i - 1) * 0.68, c))), 0.22);
  const marks = many(boxShape(0.4, 0.09, 0.05).translate(0.2, 0, 0), 7, C.paper);
  marks.position.copy(board.position); marks.rotation.copy(board.rotation);
  yield;
  const fire = group([0.5, 0.27, -1.2], ...range(9).map((i) => dot(0.075, i % 2 ? "#8b8b7d" : "#a09f90", [Math.cos(i * 0.7) * 0.3, 0.03, Math.sin(i * 0.7) * 0.3])), ...range(4).map((i) => turn(rod(0.035, 0.04, 0.42, "#5b4027", [Math.sin(i * 1.57) * 0.17, 0, Math.cos(i * 1.57) * 0.17]), i * 1.57, -0.5)),
    ...[-0.42, 0.42].map((x) => rod(0.022, 0.025, 0.8, "#4a2f18", [x, 0, 0])), turn(bar(0.02, 0.96, "#4a2f18", [0.48, 0.78, 0]), 0, 0, Math.PI / 2), rod(0.13, 0.1, 0.17, C.deep, [0, 0.42, 0]), hoop(0.12, 0.012, C.deep, [0, 0.6, 0], Math.PI));
  yield;
  const dog = turn(group([0.75, 0.25, 4.25], box(0.24, 0.26, 0.42, "#94613a", [0, 0.2, -0.04], 0.1), box(0.23, 0.34, 0.2, "#94613a", [0, 0.2, 0.12], 0.09), ball(0.13, "#94613a", [0, 0.63, 0.2]), box(0.1, 0.09, 0.15, C.sand, [0, 0.54, 0.29], 0.04), ball(0.026, C.deep, [0, 0.61, 0.37]), ...[-1, 1].flatMap((s) => [brick(0.05, 0.14, 0.09, "#4a2f18", [s * 0.12, 0.58, 0.18]), bar(0.035, 0.24, C.sand, [s * 0.075, 0, 0.16]), rod(0.045, 0.04, 0.24, "#94613a", [s * 0.085, 0, -0.17]), ball(0.017, "#1c1714", [s * 0.05, 0.67, 0.315])]), turn(rod(0.018, 0.03, 0.26, "#94613a", [0, 0.4, -0.23]), 0, -0.6)), 2.6);
  yield;
  const warming: Pose = { ...poses.sit, armL: [0.95, 0.1, 0.5], armR: [0.95, 0.1, 0.6] };
  const sitting = size(group([-0.3, 0.26, -1.15], turn(topped(person("#4f7a5c", wood(3), 1, { pose: warming, seed: 5, hair: "none" }), warming, felt("#a8763b", "#4a2f18")), 1.4), rod(0.2, 0.22, 0.27, "#6f4a2a")), 0.95);
  yield;
  const ground = still(sitting, plate(blob(5.95, 5.75), 0.24, "#86b594"), plate(blob(4.7, 4.1, 1, 0, 0.75), 0.06, C.sand, 0.2),
    ...trees.map((t) => group([t.x, 0.24, t.z], rod(0.17 * t.h, 0.22, 0.27, "#6f4a2a"), rod(0.15 * t.h, 0.15 * t.h, 0.02, C.sand, [0, 0.26, 0]), rod(0.44, 0.46, 0.03, "#e3bd78", [0, 0.012, 0]))),
    ...range(16).map((i) => { const a = i * 2.4, r = 4.7 + noise(i, 8) * 0.9; return dot(0.08 + noise(i) * 0.08, i % 3 ? "#6fa283" : "#a7a99a", [Math.cos(a) * r, 0.25, Math.sin(a) * r]); }), fire,
    dog, group([2.75, 0.26, -2.75], rod(0.27, 0.27, 0.4, "#a8763b"), rod(0.275, 0.275, 0.05, "#4a2f18", [0, 0.07, 0]), rod(0.275, 0.275, 0.05, "#4a2f18", [0, 0.28, 0])), group([-2.35, 0.26, -2.8], put(0, 0.12, 0, log(0.6, 0.11)), put(0, 0.12, 0.24, log(0.6, 0.11)), put(0, 0.31, 0.12, log(0.6, 0.11))));
  yield;

  const axe = () => calm(still(brick(0.045, 0.78, 0.04, "#c08a55", [0, -0.62, 0]), cut(polygon([[-0.05, 0.05], [0.05, 0.06], [0.24, 0.13], [0.24, -0.13], [0.05, -0.03], [-0.05, -0.03]]), 0.05, "#cfd8d4", [0, -0.55, 0], 0.01)));
  const wear = (top: string, tone: number, legs: string, hair: string, seed: number, hat = knit(top, hair)) => { const m = walker(top, wood(tone), 1.13, { legs, hair: "none", shoes: "#3a2a20", seed }); return { m, pose: hatted(m, hat) }; };
  const [red, gold, near, back] = yield* each([[RED, 2, C.navy, "#2a1a12", 3], [C.gold, 9, "#23425a", "#1c1714", 8], [BLUE, 4, "#3f3a2c", "#6b4426", 2], [BLUE, 12, C.deep, "#1c1714", 6]] as [string, number, string, string, number][], (who) => wear(...who));
  const teller = wear(C.navy, 1, "#8a7a5c", "#6b4426", 4, felt("#4a3a2a", C.gold));
  yield;
  [red, gold].forEach(({ m }, c) => m.hands.R.add(turn(axe(), c ? 0 : Math.PI)));
  teller.m.position.set(-1.5, 0.25, 4.15);
  const saw = calm(still(cut(polygon([[-0.78, 0.13], ...range(49).map((i): [number, number] => [-0.77 + i * 0.032, i % 2 ? -0.05 : 0]), [0.78, 0.13]]), 0.02, "#cfd8d4", [0, 0, 0], 0), ...[-0.8, 0.8].map((x) => bar(0.03, 0.34, "#c08a55", [x, -0.06, 0]))));
  yield;
  const chips = many(new THREE.BoxGeometry(0.075, 0.02, 0.05), 30, (i) => (i % 3 ? C.sand : "#e3bd78")), haze = glows(14, "#f4f6f1");
  yield;
  chips.castShadow = false;
  const tufts = grass(36, (i) => { const a = i * 2.4, r = 5.05 + noise(i, 9) * 0.75; return [Math.cos(a) * r, 0.23, Math.sin(a) * r * 0.96]; }, (i) => (i % 3 ? "#5f9a78" : "#79ab7f"), 0.3);
  const raised: Pose = { armL: [2.65, 0.05, 1.05, 0.62], armR: [2.75, 0.05, 1.05, 0.62], back: [-0.14, 0, 0.25], legL: [0.32, 0.12, 0.1], legR: [-0.25, 0.12, 0.2], drop: 0.02 }, struck: Pose = { armL: [0.98, 0.05, 0.3, 0.62], armR: [0.98, 0.05, 0.3, 0.62], back: [0.42, 0, -0.1], legL: [0.4, 0.12, 0.35], legR: [-0.28, 0.12, 0.25], drop: 0.05, head: [-0.1] };
  const resting: Pose = { armL: [0.5, 0.55, 1.9, 0.9], armR: [0.35, 0.16, 0.25], back: [-0.04, 0.05], head: [-0.12] };
  /** Up slowly, down fast. */
  const swing = (t: number) => { const s = ((t % 1) + 1) % 1; return s < 0.62 ? ease(s, 0, 0.6) : 1 - ease(s, 0.62, 0.75) ** 2; };
  const hits = range(2).map(() => ({ x: 0, z: 0, s: 0, on: false }));
  /* Each cutter stands behind a tree as it goes. In the end red comes to see
     the board and gold trims a trunk. The last number bends the way there. */
  const behind = (i: number): [number, number, number] => { const t = trees[i]; return [t.x - Math.sin(t.a) * 0.78, t.z - Math.cos(t.a) * 0.78, 0]; };
  const crews = [{ ...red, own: [0, 1, 2, 3], spots: [...[0, 1, 2, 3].map(behind), [-1.35, 2.75, 0.45]], trims: false }, { ...gold, own: [6, 5], spots: [...[6, 5].map(behind), [4.05, -1.42, -0.5]], trims: true }];
  let counted = -1;
  yield;
  const root = group([0, 0, 0], enter(ground, "ground"), enter(far, "stands", 0.05), enter(woods, "stands", 0.12), enter(still(cabin), "stands", 0.2), enter(still(wagon), "stands", 0.42), enter(still(board), "stands", 0.4), enter(marks, "whole", 0.55), ...trees.map((t) => t.all), ...[red, gold, near, back, teller].map(({ m }) => m), saw, chips, enter(haze, "whole", 0.5), tufts);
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
      const tally = trees.map((t) => ease(p, t.at + 0.085, t.at + 0.115)), sum = tally.reduce((a, b) => a + b, 0);
      if (sum !== counted) {
        counted = sum;
        marks.place((o, i) => { const { crew, row } = trees[i]; o.position.set((crew - 1) * 0.68 - 0.2, 1.24 - row * 0.21, 0.05); o.rotation.z = (noise(i, 2) - 0.5) * 0.1; o.scale.set(tally[i], 1, 1); });
      }
      const making = Math.max(...trees.map((t) => bump(p, t.at + 0.06, t.at + 0.14)));
      teller.m.rotation.y = mix(-0.5, -1.15, making);
      teller.pose(between(poses.relaxed, { armL: [0.05, 0.14, 0.2], armR: [1.65, 0.35, 0.35], head: [-0.05, 0, -0.35], back: [0.03] }, making));

      crews.forEach(({ m, pose, own, spots, trims }, c) => {
        const k = own.filter((i) => p > trees[i].at + 0.075).length, [x1, z1, bend] = spots[k], [x0, z0] = spots[Math.max(0, k - 1)], done = k === own.length, t = trees[own[Math.min(k, own.length - 1)]];
        const gone = k ? clamp((p - trees[own[k - 1]].at - 0.075) / (done ? 0.09 : 0.055)) : 1, w = ease(gone), f = done ? 0 : fallen(own[k], p), beat = time * 0.62 + c * 0.45, l = done ? 1.75 : 0, tx = t.x + Math.sin(t.a) * l, tz = t.z + Math.cos(t.a) * l, side = Math.sin(Math.PI * w) * bend;
        m.position.set(mix(x0, x1, w) + Math.abs(side) * 0.6, 0.26, mix(z0, z1, w) + side);
        m.rotation.y = mix(gone < 1 ? Math.atan2(x1 - x0, z1 - z0) : 0, done && !trims ? -1.1 : Math.atan2(tx - x1, tz - z1), gone < 1 ? ease(gone, 0.8, 1) : 1);
        if (gone < 1) pose(walking((w * Math.hypot(x1 - x0, z1 - z0)) / (STRIDE * 1.13), bump(gone, 0, 1), { armR: [0.5, 0.1, 1.3, 0.3] }));
        else pose(between(between(struck, raised, swing(beat)), resting, done && !trims ? 1 : ease(f, 0, 0.25)));
        Object.assign(hits[c], { x: tx, z: tz, s: ((beat % 1) + 1) % 1, on: gone === 1 && f < 0.05 && !(done && !trims) });
      });
      // The big one in the middle takes two people and the whole time.
      const big = trees[BIG], f = fallen(BIG, p), done = ease(p, 0.79, 0.86), pull = Math.sin(time * 2.6) * (1 - ease(f, 0, 0.2)), ax = Math.cos(big.a), az = -Math.sin(big.a);
      saw.position.set(big.x + ax * pull * 0.14 - done * 0.5, mix(0.53, 0.29, done), big.z + az * pull * 0.14); saw.rotation.set(done * 1.5, big.a, 0);
      ([[back, 1], [near, -1]] as const).forEach(([{ m, pose }, s]) => {
        const pulling = pull * s;
        m.position.set(big.x + ax * s * 1.06, 0.26, big.z + az * s * 1.06); m.rotation.y = mix(big.a - (s * Math.PI) / 2, s > 0 ? 0.35 : 0.9, done);
        pose(between({ back: [0.72 - pulling * 0.13], head: [-0.4], armL: [1.0 - pulling * 0.35, 0.02, 0.25 + pulling * 0.45, 0.3], armR: [1.0 - pulling * 0.35, 0.02, 0.25 + pulling * 0.45, 0.3], legL: [0.75, 0.14, 0.85], legR: [-0.2, 0.14, 0.5], drop: 0.1 }, s > 0 ? { ...poses.hips, head: [-0.05, 0.06] } : resting, done));
      });
      chips.place((o, i) => {
        const c = i % 3, n = Math.floor(i / 3), saws = c === 2, from = saws ? { x: big.x, z: big.z, s: (time * 0.8 + n * 0.1) % 1, on: f < 0.05 } : hits[c];
        const t = saws ? from.s : clamp((from.s + 0.26) % 1 / 0.45), a = noise(i, 2) * 2.4 + (c || n % 2 ? -1 : 2), r = (saws ? 0.3 : 0.75) * t * (0.5 + noise(i, 3));
        if (!from.on || t >= 1) { o.scale.setScalar(0); return; }
        o.position.set(from.x + Math.cos(a) * r, 0.3 + (saws ? 0.22 * (1 - t) : 0.25 + 1.9 * t * (1 - t) * (0.6 + noise(i, 4) * 0.7) - 0.24 * t), from.z + 0.16 + Math.sin(a) * r * 0.6); o.rotation.set(t * 9 + i, i, t * 7); o.scale.setScalar(saws ? 0.6 : 1);
      });
      // Firelight, four soft puffs of smoke and a little dust where a tree lands.
      const flick = 0.75 + Math.sin(time * 6) * 0.06 + Math.sin(time * 9.7) * 0.05;
      haze.set(0, 0.5, 0.55, -1.17, flick, 0.62, "#ff9f45"); haze.set(1, -0.83, 1.15, -2.1, 0.45, 0.6, "#ffc860"); haze.set(2, 1.03, 1.15, -2.1, 0.45, 0.6, "#ffc860");
      range(4).forEach((i) => { const t = (time * 0.09 + i / 4) % 1; haze.set(3 + i, 1.08 + t * t * 0.9 + Math.sin(i * 2.6) * 0.1 * t, 3.05 + t * 1.7, -3.7, 0.42 * ease(t, 0, 0.2) * (1 - ease(t, 0.45, 1)), 0.42 + t * 0.7); });
      const down = trees.find((_, i) => fallen(i, p) > 0.72 && fallen(i, p) < 1), s = down ? clamp((clamp((p - down.at) / 0.1) - 0.72) / 0.28) : 0;
      range(7).forEach((i) => { if (!down) { haze.set(7 + i, 0, 0, 0, 0); return; } const l = 1.1 + i * 0.42, d = (i % 2 ? 1 : -1) * (0.3 + s * 0.4); haze.set(7 + i, down.x + Math.sin(down.a) * l + Math.cos(down.a) * d, 0.35 + s * 0.25, down.z + Math.cos(down.a) * l - Math.sin(down.a) * d, 0.3 * Math.sin(Math.PI * s), 0.4 + s * 0.3, "#efe2bd"); });
    },
  };
}
/** A board with one picture on its front, in one drawing. */
function placard(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: V3 = [0, 0, 0], back: string = C.paper, k = 128, d = 0.05) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.width = w * k; canvas.height = h * k;
  c.scale(k, k); c.fillStyle = back; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = "round";
  draw(c);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), uv = g.attributes.uv;
  // Its sides take the color of a corner.
  range(uv.count).forEach((i) => { if (i < 16 || i > 19) uv.setXY(i, 0.01, 0.99); });
  return Object.assign(solid(g, paint("#ffffff", { map }), at), { redraw(again: (c: CanvasRenderingContext2D) => void) { again(c); map.needsUpdate = true; } });
}
const words = (c: CanvasRenderingContext2D, text: string, x: number, y: number, tall: number, color: string = C.navy, align: CanvasTextAlign = "center") => { c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.font = `500 ${tall}px ClubSans, Arial, sans-serif`; c.fillText(text, x, y); };
/** A smooth walk through points on the floor. */
function path(...points: [number, number][]) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), long = curve.getLength(), here = new THREE.Vector3(), way = new THREE.Vector3();
  return (t: number) => { curve.getPointAt(clamp(t), here); curve.getTangentAt(clamp(t), way); return { x: here.x, z: here.z, yaw: Math.atan2(way.x, way.z), far: clamp(t) * long }; };
}
/** From one heading to another, the short way round. */
const veer = (a: number, b: number, t: number) => a + (((b - a + Math.PI * 5) % (Math.PI * 2)) - Math.PI) * t;

/* One snowy mountain at dusk. Ten climbers with the same jacket and the same
   ladder stand on a lower top, looking over at the real summit. Ten with
   different gear stop at a gap too. One of them has a plank, and another
   carries a lantern across it to the summit. */
const LOWER = 3.15, LEDGE = 2.35, PEAK: V3 = [3.6, 4.95, -1.25];
/** Steps up from the far side of the gap. */
const STEPS = new THREE.CatmullRomCurve3(([[2.85, LEDGE, 0.76], [3.45, LEDGE + 0.12, 0.78], [4.1, LEDGE + 0.72, 0.3], [4.2, LEDGE + 1.55, -0.5], PEAK] as V3[]).map((v) => new THREE.Vector3(...v)), false, "centripetal");
/** How far a place lies outside a rectangle with round corners. */
const outside = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, r: number) => Math.max(0, Math.hypot(Math.max(x0 + r - x, x - x1 + r, 0), Math.max(z0 + r - z, z - z1 + r, 0)) - r);
function* team(): Making {
  const trail = STEPS.getSpacedPoints(48);
  /** The snow at any place. It falls away in a curve, and drops straight into the gaps. */
  const curve = (top: number, d: number, wide: number) => (top + 0.6) * Math.exp(-d / wide) - 0.6;
  const height = (x: number, z: number) => {
    const low = curve(LOWER, outside(x, z, -5.0, -2.05, -1.15, 1.15, 0.8), 1.35) - 4.2 * Math.max(0, x + 2.05), ledge = curve(LEDGE, outside(x, z, -0.4, 1.75, -3.5, 1.6, 0.35), 1.35) - 4.2 * Math.max(0, -0.4 - x) - 5 * Math.max(0, x - 1.75), road = LEDGE - 3 * outside(x, z, 0.3, 4.9, -3.5, -2.6, 0.3);
    const edge = 5 * Math.max(0, 2.65 - x), foot = curve(LEDGE, outside(x, z, 2.65, 3.6, 0.35, 1.2, 0.3), 1.2) - edge;
    let peak = curve(PEAK[1], Math.max(0, Math.hypot(x - PEAK[0], z - PEAK[2]) - 0.34), 1.75) - edge, near = Infinity, tall = 0;
    if (x > 1.8) for (const t of trail) { const d = Math.hypot(x - t.x, z - t.z); if (d < near) { near = d; tall = t.y; } }
    if (near < 0.78) peak = mix(tall - 0.05, peak, ease(near, 0.36, 0.78));
    // The gaps are clefts in one mountain, so they have a floor.
    const back = 4.35 - 1.55 * Math.hypot((x + 3.95) * 0.8, z + 1.75), shore = Math.max(0, Math.hypot(x / 5.95, z / 4.6) - 0.84);
    return Math.max(low, ledge, road, foot, peak, back, 1.75 - 0.5 * Math.hypot(x * 0.36, z * 0.56) ** 1.8) - shore * 60 * shore;
  };
  const W = 74, D = 50, STEP = 0.165, grid: V3[] = [], smooth: number[] = [];
  for (const n of range((W + 1) * (D + 1))) {
    const i = n % (W + 1), j = Math.floor(n / (W + 1)), x = (i - W / 2 + (noise(n, 1) - 0.5) * 0.5) * STEP - 0.05, z = (j - D / 2 + (noise(n, 2) - 0.5) * 0.5) * STEP - 0.3, y = height(x, z), flat = Math.abs(y - LOWER) < 0.02 || Math.abs(y - LEDGE) < 0.02;
    grid.push([x, flat ? y : Math.max(-0.1, y + (noise(n, 3) - 0.5) * 0.16), z]); smooth.push(y);
    if (n % 1000 === 999) yield;
  }
  yield;
  // Every face is flat. The steeper the mountain, the more bare rock it shows.
  const p: number[] = [], n: number[] = [], c: number[] = [], [white, rock, color] = ["#f2f6f8", "#6d7f9b", "#ffffff"].map((v) => new THREE.Color(v)), [u, v] = [new THREE.Vector3(), new THREE.Vector3()];
  for (const j of range(D)) {
    for (const i of range(W)) {
      const a = j * (W + 1) + i, [q, r, s, t] = [a, a + 1, a + W + 1, a + W + 2];
      for (const [k, corners] of ((i + j) % 2 ? [[q, s, r], [r, s, t]] : [[q, s, t], [q, t, r]]).entries()) {
        const [e, f, g] = corners.map((o) => grid[o]), [e1, f1, g1] = corners.map((o) => smooth[o]);
        if (Math.max(e[1], f[1], g[1]) < 0.18) continue;
        u.set(f[0] - e[0], f1 - e1, f[2] - e[2]).cross(v.set(g[0] - e[0], g1 - e1, g[2] - e[2])).normalize();
        color.lerpColors(white, rock, ease(Math.hypot(u.x, u.z) / u.y + (noise(a, 4 + k) - 0.5) * 0.5, 1.2, 2.6));
        u.set(f[0] - e[0], f[1] - e[1], f[2] - e[2]).cross(v.set(g[0] - e[0], g[1] - e[1], g[2] - e[2])).normalize();
        for (const at of [e, f, g]) { p.push(...at); n.push(u.x, u.y, u.z); c.push(color.r, color.g, color.b); }
      }
    }
    if (j % 17 === 16) yield;
  }
  const snow = solid(shell(range(p.length / 3), p, n, c), dye);
  yield;

  const wood1 = "#e3bd78", ladder = (l = 1.02) => still(...[-0.12, 0.12].map((x) => brick(0.035, l, 0.045, wood1, [x, 0, 0])), ...range(5).map((i) => brick(0.24, 0.03, 0.03, "#c99a58", [0, 0.1 + i * (l - 0.2) / 4, 0])));
  /** One hand forward on something upright. */
  const HOLD = [0.75, 0.12, 0.9], GRIP: V3 = [-0.215, 0, 0.345], H = 0.8;
  const stand = (x: number, y: number, z: number, yaw: number, h: number, who: THREE.Object3D, ...gear: THREE.Object3D[]) => put(x, y, z, size(group([0, 0, 0], who, ...gear), h), yaw);
  const gold = (i: number) => ({ hair: "cap", shoes: C.gold, legs: C.navy, seed: i } as const);
  const best = yield* each([[-4.6, 0.32], [-4.3, -0.5], [-4.02, 0.72], [-3.78, 0], [-3.5, -0.72], [-3.28, 0.6], [-3.08, -0.16], [-2.72, -0.7]] as const, ([x, z], i) => stand(x, LOWER, z, 1.05 + noise(i, 5) * 0.5, H, person(C.gold, wood(i + 3), 1, { ...gold(i), pose: { armR: HOLD, armL: i % 3 ? [0.06, 0.13, 0.22] : poses.hips.armL, head: [-0.2, 0, (noise(i, 6) - 0.5) * 0.5], legL: [0.02, 0.06], legR: [-0.04, 0.06] } }), put(GRIP[0], 0, GRIP[2] + 0.05, ladder(1.25), Math.PI / 2)));
  const [stuck, sure] = [1, 2].map((i) => walker(C.gold, wood(i * 5), H, gold(20 + i)));
  stuck.position.set(-2.5, LOWER, 0.12); stuck.rotation.y = Math.PI / 2; sure.position.set(-2.52, LOWER, 0.78); sure.rotation.y = 1.25;
  const reach = ladder(); reach.position.set(-2.16, LOWER + 0.04, 0.12);
  sure.add(put(GRIP[0], 0, GRIP[2] + 0.05, ladder(1.25), Math.PI / 2));
  yield;

  /* The mixed ten. Six wait on the ledge and four do the moving. */
  const up = -0.24, pack = (color: string) => group([0, 0.62, -0.2], box(0.27, 0.36, 0.15, color, [0, 0, 0], 0.05), turn(bar(0.055, 0.32, C.paper, [0.16, 0.41, 0]), 0, 0, Math.PI / 2));
  const others = yield* each([
    () => stand(-0.14, LEDGE, 1.22, 1.25, 0.8, person("#7c5f8a", C.sand, 1, { hair: "long", tint: "#8f6234", legs: C.deep, pose: { armR: HOLD, head: [up] } }), ...[-1, 1].map((s) => put(GRIP[0], 0, GRIP[2] + s * 0.035, turn(group([0, 0, 0], brick(0.03, 1.6, 0.065, s > 0 ? "#c4513a" : "#f0e3c4"), turn(brick(0.03, 0.16, 0.065, s > 0 ? "#c4513a" : "#f0e3c4", [0, 1.59, 0]), 0, 0, 0.5)), 0, s * 0.05)))),
    () => stand(0.34, LEDGE, 0.36, 1.15, 0.74, person(C.teal, "#c08a55", 1, { hair: "wrap", tint: "#f0e3c4", cut: "coat", legs: "#23425a", pose: { armL: [1.15, 0.12, 1.85, 0.62], armR: [1.15, 0.12, 1.85, 0.62], head: [up] } }), group([0, 1.24, 0.24], ...[-0.04, 0.04].map((x) => turn(bar(0.034, 0.13, C.deep, [x, 0, -0.05]), 0, Math.PI / 2 - 0.2))), pack("#8a5b2c")),
    () => stand(-0.16, LEDGE, 0.5, 1.3, 0.79, person("#3d7f8c", C.sand, 1, { hair: "short", tint: "#e4e2dc", beard: true, legs: "#6b5a3f", pose: { armR: HOLD, head: [up] } }), put(...GRIP, bar(0.018, 1.25, "#94613a"))),
    () => stand(-0.14, LEDGE, -0.38, 1.45, 0.72, topped(person("#d98f7a", "#94613a", 1, { hair: "none", legs: C.navy, pose: { ...poses.relaxed, head: [up] } }), { ...poses.relaxed, head: [up] }, knit("#f0e3c4", "#1c1714")), pack("#3d7f8c")),
    () => stand(0.1, LEDGE, -1.2, 1.2, 0.78, person(C.mint, "#6a4227", 1, { hair: "curls", tint: "#1c1714", legs: "#3f3a2c", pose: { armR: HOLD, armL: poses.hips.armL, head: [up] } }), put(...GRIP, group([0, 0, 0], bar(0.018, 1.1, "#c08a55"), brick(0.2, 0.26, 0.03, "#8d9aa6", [0, -0.02, 0])))),
    () => stand(0.4, LEDGE, -0.55, 1.35, 0.7, person("#5f8f5a", "#dcb27c", 1, { hair: "bun", tint: "#2a1a12", legs: "#7a5a4a", pose: { ...poses.crossed, head: [up] } }), group([0, 0.72, -0.17], ...[-0.09, 0.09].map((x) => { const shoe = hoop(0.11, 0.012, "#c99a58", [x, 0, 0]); shoe.scale.y = 1.9; return group([0, 0, 0], shoe, ...range(3).map((k) => brick(0.18, 0.01, 0.012, "#c99a58", [x, -0.09 + k * 0.085, 0])))}))),
  ], (who) => who());
  yield;
  const bearer = walker("#efe8d6", wood(9), 0.8, { hair: "bob", tint: "#1c1714", legs: "#23425a" }), roped = walker("#4a6fa5", wood(12), 0.76, { hair: "none", legs: "#6b5a3f" });
  yield;
  const climber = walker("#c4513a", wood(6), 0.76, { hair: "curls", tint: "#1c1714", legs: C.deep });
  yield;
  const driver = roller("#a5614f", wood(4), "#23425a", 0.76, { power: true, hair: "short", tint: "#6b4426", legs: C.navy, glasses: true });
  yield;
  const ropedPose = hatted(roped, knit("#8fc7bd", "#2a1a12"));
  // A coil of rope over one shoulder.
  roped.add(turn(group([0, 0.81, 0], still(...range(3).map((i) => { const loop = turn(hoop(0.262, 0.021, i % 2 ? "#e3bd78" : "#f0e3c4", [0, (i - 1) * 0.036, 0]), 0, Math.PI / 2); loop.scale.y = 0.7; return loop; }))), 0, 0, 0.86));
  yield;
  driver.children[0].add(turn(still(brick(0.4, 0.012, 0.28, "#f7f4ec", [0, 0, 0]), brick(0.02, 0.008, 0.28, "#d8cba9", [-0.07, 0.01, 0]), brick(0.02, 0.008, 0.28, "#d8cba9", [0.07, 0.01, 0]), turn(brick(0.3, 0.008, 0.025, C.teal, [0, 0.012, 0.02]), 0.5), brick(0.06, 0.01, 0.06, "#c4513a", [0.1, 0.012, -0.05])), 0, 0.12).translateY(0.6).translateZ(0.21));
  const STEER: Pose = { armL: [0.16, 0.12, 1.42, -0.1], armR: [0.16, 0.12, 1.42, -0.1] };
  const PLANK = 1.5, plank = still(brick(0.34, PLANK, 0.05, "#c08a55", [0, 0, 0]), ...[0.2, PLANK - 0.26].map((y) => brick(0.34, 0.06, 0.07, "#94613a", [0, y, 0])));
  yield;
  // The lantern hangs from a hand and stays upright.
  const shine = glows(2, "#ffcf7a", 0.5), lantern = group([0, 0, 0], still(bar(0.075, 0.03, C.deep, [0, -0.3, 0]), bar(0.055, 0.15, "#ffe3a0", [0, -0.27, 0]), bar(0.075, 0.03, C.deep, [0, -0.12, 0]), hoop(0.05, 0.01, C.deep, [0, -0.06, 0])), shine);
  climber.hands.R.add(lantern);

  const firs = many(fir(), 11, (i) => (i % 2 ? "#9fb6c8" : "#c3d3df")), places = [[-5.3, 2.35, 0.42], [-4.75, 3.15, 0.6], [-3.95, 3.75, 0.5], [-1.7, 3.7, 0.48], [-0.95, 4.2, 0.4], [2.35, 4.15, 0.42], [3.3, 3.6, 0.58], [4.35, 3.05, 0.5], [5.55, 1.9, 0.6], [5.95, 0.6, 0.45], [-5.95, 1.0, 0.5]];
  firs.place((o, i) => { const [x, z, s] = places[i]; o.position.set(x, Math.max(0.18, height(x, z) - 0.05), z); o.rotation.y = i; o.scale.setScalar(s); });
  yield;
  const tent = (color: string, dark: string) => group([0, 0, 0], cut(polygon([[-0.62, 0], [0.62, 0], [0, 0.82]]), 1.05, color, [0, 0, 0], 0.015), cut(polygon([[-0.24, 0], [0.24, 0], [0, 0.6]]), 0.03, dark, [0, 0, 0.545], 0));
  // The other mountains are paper, a shade paler than the sky.
  const ranges = calm(still(...[[-4.6, 3.3, 3.1], [-1.2, 4.6, 3.6], [2.0, 3.6, 3.2], [5.2, 4.3, 3.0]].flatMap(([x, h, w], i) => [cut(polygon([[-w / 2, 0], [-w * 0.2, h * 0.62], [-w * 0.1, h * 0.6], [0, h], [w * 0.16, h * 0.7], [w * 0.24, h * 0.62], [w / 2, 0]]), 0.03, i % 2 ? "#1a4a7a" : "#1f5486", [x, 0, -5.2 - (i % 2) * 0.12], 0), cut(polygon([[-w * 0.1, h * 0.6], [0, h], [w * 0.16, h * 0.7], [w * 0.05, h * 0.74], [0, h * 0.66], [-w * 0.05, h * 0.72]]), 0.03, "#6f9ccc", [x, 0, -5.16 - (i % 2) * 0.12], 0)])));
  yield;
  const base = still(plate(blob(6.35, 4.95, 2, 0, 0.1), 0.2, "#dce6ee"), put(-2.75, 0.2, 3.75, tent(C.gold, C.navy), 0.3), put(0.75, 0.2, 3.95, tent("#c4513a", C.navy), -0.25), put(1.6, 0.2, 3.7, tent(C.teal, C.navy), -0.5));
  // Snow steps to the summit, and the groomed track that comes round the back.
  const stairs = still(
    ...range(16).map((i) => { const t = (i + 1.8) / 17.2, a = STEPS.getPointAt(t), b = STEPS.getTangentAt(t); return put(a.x, a.y - 0.2, a.z, brick(0.32 + noise(i) * 0.05, 0.2, 0.22, "#e6edf2"), Math.atan2(b.x, b.z) + (noise(i, 2) - 0.5) * 0.3); }),
    ...range(2).map((i) => brick(0.09, 0.008, 3.2, "#cbd8e4", [0.72 + i * 0.4, LEDGE, -1.75])));
  yield;
  const [first, second] = [still(...best.slice(0, 4)), still(...best.slice(4))];
  yield;
  const [third, fourth] = [still(...others.slice(0, 3)), still(...others.slice(3))];
  yield;

  const drive = path([4.6, -3.05], [2.6, -3.05], [1.2, -2.95], [0.95, -2.2], [0.95, -0.1], [0.86, 0.7], [0.58, 1.04]), carry = path([4.6, -3.05], [2.6, -3.05], [1.2, -2.95], [1.0, -2.1], [1.0, -0.3], [1.36, 0.72]), aside = path([1.36, 0.76], [1.26, 1.0], [1.14, 1.3]), cross = path([1.56, 0.2], [1.62, 0.66], [1.95, 0.76], [2.4, 0.76], [2.85, 0.76]), follow = path([1.5, -0.62], [1.5, 0.3], [1.72, 0.72], [2.2, 0.76], [2.95, 0.76]);
  const at = new THREE.Vector3(), way = new THREE.Vector3(), tilt = new THREE.Quaternion(), LIFT = 0.055;
  /** Down or up in height where the plank lies. */
  const deck = (x: number) => LEDGE + LIFT * clamp((x - 1.6) * 8) * clamp((3.1 - x) * 8);
  let before = -1;
  const root = group([0, 0, 0], enter(base, "ground"), enter(ranges, "stands", 0), enter(group([0, 0, 0], snow, stairs, first, second, third, fourth), "stands", 0.08), enter(firs, "stands", 0.3), ...[stuck, sure, bearer, roped, climber, driver, reach, plank].map((o) => enter(o, "whole", 0.45)));
  yield;
  return {
    root,
    views: [{ eye: [-7.2, 8.2, 21.6], at: [0, 2.3, 0] }, { eye: [4.6, 8.2, 21.8], at: [0, 2.4, 0] }],
    alive: true,
    update({ p, time, light }) {
      const lit = ease(p, 0.78, 0.86);
      const look = Math.sin(time * 0.9), moved = p !== before;
      sure.pose({ armR: HOLD, armL: between(poses.stand, { armL: [0.9, 0.35, 2.1, 0.5] }, ease(p, 0.4, 0.5)).armL, head: [-0.15, 0.06, look * 0.18], back: [0, 0, look * 0.05] });
      const flick = 1 + Math.sin(time * 7) * 0.03 + Math.sin(time * 11.3) * 0.02;
      shine.set(0, 0, -0.19, 0, (0.5 + 0.35 * lit) * flick, 0.32 + lit * 0.25); shine.set(1, 0, -0.19, 0, lit * 0.42 * flick, 2.1, "#ffb95e");
      // Everyone else only moves when the page does.
      if (moved) {
        before = p;
        // One lays a ladder across, finds it too short and pulls it back.
        const down = ease(p, 0.12, 0.24) * (1 - ease(p, 0.38, 0.5));
        reach.rotation.set(0, Math.PI / 2, 0); reach.rotateX(down * 1.55);
        stuck.pose(between({ armL: [1.15, 0.05, 0.55, 0.1], armR: [1.15, 0.05, 0.55, 0.1], head: [-0.2] }, { armL: [1.35, 0.05, 0.1, 0.1], armR: [1.35, 0.05, 0.1, 0.1], back: [0.75], legL: [0.5, 0.05, 0.7], legR: [-0.15, 0.05, 0.4], drop: 0.06, head: [-0.45] }, down));

        const d = ease(p, 0, 0.27), { x: dx, z: dz, yaw: dy, far } = drive(d), there = ease(p, 0.23, 0.3), aim = ease(p, 0.3, 0.36) * (1 - ease(p, 0.5, 0.6));
        driver.position.set(dx, LEDGE, dz); driver.rotation.y = veer(dy, 1.35, there) - Math.PI / 2;
        driver.roll(far, 1);
        if (aim || lit) driver.pose(between(STEER, { ...STEER, armL: [1.55, 0.15, 0.1], head: [-0.12] }, Math.max(aim, lit * 0.9)));

        // The plank arrives upright, and comes down like a drawbridge.
        const c1 = ease(p, 0.05, 0.33), low = ease(p, 0.35, 0.44), off = ease(p, 0.44, 0.49), one = off ? aside(off) : carry(c1), turned = off ? mix(Math.PI / 2, 1.9, off) : veer(one.yaw, Math.PI / 2, ease(c1, 0.9, 1));
        bearer.position.set(one.x, LEDGE, one.z); bearer.rotation.y = turned;
        const hug: Pose = { armL: [1.1, 0.02, 0.7, 0.35], armR: [1.1, 0.02, 0.7, 0.35] };
        if (off) bearer.pose(between(walking(one.far / (STRIDE * 0.8), bump(off, 0, 1)), { ...poses.stand, head: [-0.24] }, ease(off, 0.8, 1)));
        else bearer.pose(between(walking(one.far / (STRIDE * 0.8), 1 - ease(c1, 0.92, 1), hug), { armL: [1.2, 0.02, 0.15, 0.25], armR: [1.2, 0.02, 0.15, 0.25], back: [0.8], legL: [0.55, 0.05, 0.7], legR: [-0.15, 0.05, 0.4], drop: 0.07, head: [-0.4] }, bump(low, 0, 1) * 0.4 + low * 0.6));
        const reached = ease(c1, 0.9, 1), lead = 0.27;
        plank.position.set(mix(one.x + Math.sin(turned) * lead, 1.66, off ? 1 : reached), LEDGE + mix(0.12, 0.03, off ? 1 : reached), mix(one.z + Math.cos(turned) * lead, 0.76, off ? 1 : reached));
        plank.rotation.set(0, off ? Math.PI / 2 : turned, 0); plank.rotateX(low * (Math.PI / 2));

        // The lantern goes over the plank and up the steps.
        const over = ease(p, 0.49, 0.58), climb = clamp((p - 0.58) / 0.19), held = [0.55, 0.16, 0.75];
        if (climb > 0) { STEPS.getPointAt(ease(climb) * 0.985, at); STEPS.getTangentAt(ease(climb) * 0.985, way); } else { const q = cross(over); at.set(q.x, deck(q.x), q.z); way.set(Math.sin(q.yaw), 0, Math.cos(q.yaw)); }
        climber.position.set(at.x, at.y, at.z); climber.rotation.y = veer(veer(climb ? Math.PI / 2 : 1.2, Math.atan2(way.x, way.z), over ? 1 : 0), 0.15, ease(p, 0.76, 0.82));
        const stepping = walking((climb ? STEPS.getLength() * ease(climb) : cross(over).far) / (STRIDE * 0.55), climb ? bump(climb, -0.1, 1.05) : bump(over, 0, 1), { armR: held }), proud: Pose = { armR: [0.35, 2.2, 0.25], armL: [0.05, 0.2, 0.25], head: [-0.1, 0, -0.1] };
        if (climb) stepping.back![0] += 0.22 * bump(climb, -0.1, 1.1);
        const raise = ease(p, 0.77, 0.84), stance = between(stepping, proud, raise);
        climber.pose(stance); climber.hands.R.updateWorldMatrix(true, false); lantern.quaternion.copy(climber.hands.R.getWorldQuaternion(tilt).invert());

        const f = ease(p, 0.62, 0.74), two = follow(f), h = 0.76;
        roped.position.set(two.x, deck(two.x), two.z); roped.rotation.y = veer(f ? two.yaw : 1.1, 1.75, ease(f, 0.9, 1));
        ropedPose(between(walking(two.far / (STRIDE * h), bump(f, 0, 1)), { armL: [0.05, 0.14, 0.2], armR: [0.06, 0.14, 0.2], head: [-0.3] }, f ? ease(f, 0.85, 1) : 1));
      }
      light.from = [mix(-12, -9, p), mix(11, 8, p), 12]; light.warm = "#ffc79a"; light.cool = "#a9c3f0"; light.sun = mix(0.72, 0.42, ease(p, 0.2, 0.8)); light.sky = mix(0.85, 0.66, ease(p, 0.2, 0.8));
      light.lamp = { at: [PEAK[0] - 0.9, PEAK[1] + 1.3, PEAK[2] + 1.6], power: lit * 8 * flick, color: "#ffbf6b" };
      return moved;
    },
  };
}

/* A showroom. The printer on the table is only plain and clumsy, and that is
   the whole problem. Each carton is 50,000 sales: the company's model has eight
   by its chart. When the crowd is asked, up go the cards and someone wheels in
   its four. */
function* printer(): Making {
  const F = 0.18, BEIGE = "#cbbb90", OLIVE = "#8f8a52", BROWN = "#6f6a45", SEAM = "#4c4830", GRAY = "#8a8c80";
  const slot = (w: number, x: number, y: number, z = 0.425) => brick(w, 0.045, 0.03, SEAM, [x, y, z]);
  const machine = still(...[-0.4, 0.4].flatMap((x) => [-0.3, 0.3].map((z) => rod(0.05, 0.06, 0.05, C.deep, [x, 0, z]))),
    // Two paper trays, a body with a door that doesn't match, and a lump on top.
    box(1.0, 0.36, 0.8, OLIVE, [0, 0.04, 0], 0.035), ...[0.07, 0.235].flatMap((y) => [box(0.9, 0.135, 0.04, BEIGE, [0, y, 0.395], 0.015), slot(0.34, 0, y + 0.055)]), brick(1.02, 0.02, 0.82, SEAM, [0, 0.4, 0]),
    box(1.06, 0.4, 0.84, BEIGE, [0, 0.42, 0], 0.045), box(0.52, 0.28, 0.03, OLIVE, [-0.2, 0.47, 0.415], 0.012), slot(0.2, -0.2, 0.68, 0.43), brick(0.012, 0.36, 0.86, SEAM, [0.12, 0.44, 0]), brick(1.08, 0.02, 0.86, SEAM, [0, 0.82, 0]),
    box(0.33, 0.3, 0.04, GRAY, [0.32, 0.48, 0.415], 0.015), brick(0.24, 0.09, 0.02, SEAM, [0.32, 0.665, 0.432]), brick(0.2, 0.055, 0.02, "#aeb8a4", [0.32, 0.683, 0.436]), ...range(6).map((i) => brick(0.05, 0.03, 0.02, i === 5 ? "#b5674a" : "#d8d4c4", [0.25 + (i % 3) * 0.07, 0.6 - Math.floor(i / 3) * 0.05, 0.436])),
    box(1.02, 0.12, 0.8, BROWN, [0, 0.84, 0], 0.03), box(0.5, 0.2, 0.74, BEIGE, [-0.24, 0.94, -0.01], 0.05), box(0.32, 0.13, 0.42, GRAY, [0.3, 0.95, -0.15], 0.03), brick(0.4, 0.02, 0.4, SEAM, [0.27, 0.955, 0.12]), ...range(3).map((i) => brick(0.3, 0.012, 0.03, SEAM, [-0.24, 1.138, -0.2 + i * 0.12])),
    // Vents, a feeder that sticks out at one side and a cable.
    ...range(6).map((i) => brick(0.02, 0.2, 0.035, SEAM, [0.53, 0.52, -0.3 + i * 0.09])), turn(box(0.44, 0.03, 0.54, OLIVE, [-0.68, 0.56, 0.02], 0.012), 0, 0, -0.42), turn(brick(0.36, 0.014, 0.42, "#fbf8ee", [-0.67, 0.6, 0.02]), 0, 0, -0.42), brick(0.09, 0.2, 0.6, BROWN, [-0.55, 0.48, 0.02]),
    turn(turn(bar(0.018, 0.5, C.deep), 0, 0.5), 0.9).translateX(0.45).translateZ(-0.36));
  const sheet1 = calm(still(brick(0.3, 0.012, 0.42, "#fffdf6", [0, 0, 0]), ...range(4).map((i) => brick(0.2 - noise(i) * 0.08, 0.004, 0.02, "#9fb9bb", [-0.02, 0.012, -0.12 + i * 0.07]))));
  yield;
  const T: V3 = [-0.9, F, 1.35], TOP = 0.56;
  const stand1 = still(group(T, rod(0.98, 1.02, 0.06, C.paper, [0, TOP - 0.06, 0], 48), rod(0.9, 0.92, 0.05, C.gold, [0, TOP - 0.11, 0], 48), rod(0.8, 0.84, TOP - 0.11, "#e6dcc4", [0, 0, 0], 48)));
  const product = turn(group([T[0] + 0.05, F + TOP, T[2] - 0.05], machine, sheet1), 0.16);
  yield;
  const wallZ = -3, DOOR = [0.95, 3.25], WALL = "#a9cfc2", LOW = "#6fa79c", part = (a: number, b: number) => [brick(b - a, 1.05, 0.05, LOW, [(a + b) / 2, F, wallZ + 0.1]), brick(b - a, 0.07, 0.1, C.paper, [(a + b) / 2, F + 1.05, wallZ + 0.11]), brick(b - a, 0.1, 0.09, C.paper, [(a + b) / 2, F, wallZ + 0.14])];
  const sleek = (x: number, w: number, lid: string) => group([x, 2.44, wallZ + 0.34], box(w, 0.2, 0.42, "#fbf8ee", [0, 0, 0], 0.05), box(w * 0.94, 0.035, 0.38, lid, [0, 0.2, 0], 0.015), brick(w * 0.7, 0.03, 0.02, "#5f7680", [0, 0.07, 0.205]));
  const room = still(box(10.9, F, 6.5, "#2f5d6b", [0, 0, 0.1], 0.05), ...range(5).map((i) => brick(10.7, 0.008, 0.025, "#3d6e7b", [0, F, -2.1 + i * 1.2])), ...range(9).map((i) => brick(0.025, 0.008, 6.3, "#3d6e7b", [-4.8 + i * 1.2, F + 0.001, 0.1])), brick(2.7, F, 2.8, "#33474c", [2.1, 0, -4.5]), brick(2.7, 2.9, 0.1, "#33474c", [2.1, 0, -5.85]), ...[0.8, 3.4].map((x) => brick(0.1, 2.9, 2.7, "#2c3f44", [x, 0, -4.5])),
    ...part(-5.35, DOOR[0]), ...part(DOOR[1], 5.35), cut(polygon([[-5.35, 0], [DOOR[0], 0], [DOOR[0], 2.66], [DOOR[1], 2.66], [DOOR[1], 0], [5.35, 0], [5.35, 4.62], [-5.35, 4.62]]), 0.16, WALL, [0, 0, wallZ], 0), box(10.85, 0.14, 0.32, C.paper, [0, 4.6, wallZ], 0.03),
    ...DOOR.map((x) => brick(0.1, 2.5, 0.24, C.paper, [x, F, wallZ])), brick(2.4, 0.1, 0.24, C.paper, [2.1, 2.66, wallZ]),
    // Newer printers on a shelf show what people expect.
    box(3.5, 0.07, 0.6, "#c08a55", [-3.3, 2.36, wallZ + 0.36], 0.02), ...[-4.7, -1.9].map((x) => brick(0.06, 0.24, 0.42, "#94613a", [x, 2.12, wallZ + 0.3])), sleek(-4.4, 0.8, C.teal), sleek(-3.3, 0.72, C.gold), sleek(-2.25, 0.8, C.mint),
    disc(0.34, 0.34, 0.1, C.navy, [2.1, 3.6, wallZ + 0.12], 32), disc(0.29, 0.29, 0.12, C.paper, [2.1, 3.6, wallZ + 0.13], 32), turn(brick(0.03, 0.2, 0.02, C.navy, [2.1, 3.6, wallZ + 0.2]), 0, 0, -0.9), turn(brick(0.025, 0.25, 0.02, C.navy, [2.1, 3.6, wallZ + 0.205]), 0, 0, 0.5),
    // A plant and an easel.
    rod(0.24, 0.18, 0.4, "#b5674a", [-4.75, F, 2.55]), ...range(11).map((i) => put(-4.75, F + 0.36, 2.55, turn(rod(0.01, 0.055, 0.85 - i * 0.03, i % 2 ? "#4f8a5b" : "#3f7650"), 0, 0.06 + i * 0.055), i * 2.4)),
    group([-4.05, F, -0.55], ...[-0.45, 0.45].map((x) => turn(brick(0.05, 2.45, 0.05, "#94613a", [x, 0, 0]), 0, -0.08, x * -0.2)), turn(brick(0.05, 2.3, 0.05, "#94613a", [0, 0, -0.65]), 0, 0.2), brick(1.35, 0.05, 0.12, "#94613a", [0, 0.86, 0.06])));
  yield;
  // The model's forecast goes up and up.
  const chart = turn(placard(1.6, 1.25, (c) => {
    c.strokeStyle = "#b9c9c6"; c.lineWidth = 0.018; range(3).forEach((i) => { c.beginPath(); c.moveTo(0.22, 0.32 + i * 0.26); c.lineTo(1.42, 0.32 + i * 0.26); c.stroke(); });
    range(5).forEach((i) => { c.fillStyle = i === 4 ? C.gold : C.teal; const h = 0.18 + i * 0.17; c.fillRect(0.28 + i * 0.23, 1.08 - h, 0.16, h); });
    c.strokeStyle = C.navy; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.2, 0.16); c.lineTo(0.2, 1.08); c.lineTo(1.44, 1.08); c.stroke();
    c.strokeStyle = "#c4513a"; c.lineWidth = 0.045; c.beginPath(); c.moveTo(0.34, 0.8); c.lineTo(0.82, 0.5); c.lineTo(1.05, 0.38); c.lineTo(1.3, 0.13); c.stroke();
  }), 0, -0.08); chart.position.set(-4.05, F + 0.92, -0.42);
  const count = (text: string, y: number) => placard(1.55, 0.5, (c) => words(c, text, 0.775, 0.27, 0.33), [0, y, 0.12]);
  yield;

  const CW = 0.94, CH = 0.7, CD = 0.8, carton = (x: number, y: number, i: number) => group([x + (noise(i) - 0.5) * 0.03, y, (noise(i, 2) - 0.5) * 0.05], brick(CW, CH - 0.012, CD, i % 3 ? "#c99a62" : "#bf8f57"), brick(0.1, CH - 0.008, CD + 0.008, "#e3c99a", [0, 0, 0]), brick(CW + 0.006, 0.012, CD + 0.006, "#94683a", [0, CH - 0.014, 0]),
    // The same printer, drawn on the box.
    brick(0.26, 0.1, 0.012, "#6b4a28", [-0.25, 0.14, CD / 2]), brick(0.3, 0.1, 0.012, "#6b4a28", [-0.25, 0.25, CD / 2]), brick(0.16, 0.05, 0.012, "#6b4a28", [-0.28, 0.36, CD / 2]), ...[0.2, 0.32].map((d) => group([d, 0.2, CD / 2], brick(0.025, 0.2, 0.012, "#6b4a28"), brick(0.09, 0.025, 0.012, "#6b4a28", [0, 0.2, 0]))));
  const load = (rows: number) => range(rows * 2).map((i) => carton(i % 2 ? 0.485 : -0.485, 0.17 + Math.floor(i / 2) * CH, i + rows));
  yield;
  const model = group([4.2, F, -1.15], still(...range(5).map((i) => brick(0.3, 0.05, 0.9, "#94683a", [-0.8 + i * 0.4, 0.12, 0])), ...[-0.35, 0.35].map((z) => brick(1.95, 0.12, 0.12, "#7b532c", [0, 0, z])), ...load(4)), count("400,000", 0.17 + CH * 4));
  yield;
  const dolly = group([2.1, F, 0], still(brick(2.0, 0.06, 0.9, C.navy, [0, 0.11, 0]), ...[-0.82, 0.82].flatMap((x) => [-0.32, 0.32].map((z) => turn(bar(0.055, 0.06, C.deep, [x + 0.03, 0.055, z]), 0, 0, Math.PI / 2))), ...[-0.6, 0.6].map((x) => brick(0.045, 0.95, 0.045, C.gold, [x, 0.14, -0.47])), brick(1.24, 0.045, 0.045, C.gold, [0, 1.06, -0.47]), ...load(2)), count("200,000", 0.17 + CH * 2));
  yield;
  const leaf = () => still(box(1.14, 2.46, 0.07, "#c08a55", [0, F, 0], 0.015), box(0.86, 0.9, 0.09, "#a8743f", [0, F + 0.2, 0], 0.015), box(0.86, 0.9, 0.09, "#a8743f", [0, F + 1.28, 0], 0.015)), leaves = [leaf(), leaf()];
  const lampshade = still(group([T[0], 4.15, T[2]], rod(0.1, 0.5, 0.36, C.deep), rod(0.42, 0.42, 0.03, "#fff0c4", [0, -0.02, 0]), bar(0.022, 0.3, C.deep, [0, 0.34, 0])), brick(0.06, 0.06, 4.4, C.deep, [T[0], 4.78, -0.82]));
  const ray = beam([T[0], 4.1, T[2]], [T[0], F + TOP, T[2]], 1.15, "#fff0c0", 0.3, 0.3);
  yield;

  // A white card with a thumb pointing down, on a short stick.
  const card = () => still(brick(0.035, 0.34, 0.03, "#c08a55", [0, -0.06, 0]), box(0.52, 0.5, 0.025, "#fffdf6", [0, 0.24, 0], 0.01), cut(polygon([[-0.1, 0.17], [0.11, 0.17], [0.155, 0.135], [0.175, 0.02], [0.15, -0.03], [0.035, -0.035], [0.055, -0.11], [0.045, -0.185], [0.0, -0.2], [-0.03, -0.12], [-0.075, -0.02], [-0.1, -0.01]]), 0.02, "#c4513a", [0.015, 0.5, 0.02], 0), brick(0.075, 0.2, 0.02, C.navy, [-0.14, 0.48, 0.02]));
  const lift = (a: number, b: number) => [a, 0.3, b, 0.1];
  const people = yield* each([[-2.95, 2.2, 1.35, "#b5674a", "#94613a", "short", 0.32, true, -1], [-2.15, 0.6, 0.8, C.gold, "#dcb27c", "bob", -0.3, false, 1], [-1.55, -0.4, 0.3, "#3d7f8c", "#6a4227", "curls", 0.3, false, -1], [-0.42, -0.75, -0.15, "#7c5f8a", "#c08a55", "wrap", -0.34, false, 1], [0.7, 1.5, -1.2, C.mint, "#dcb27c", "short", -0.3, false, 1]] as [number, number, number, string, string, "bob" | "wrap", number, boolean, number][],
    ([x, z, yaw, top, skin, hair, tilt, ride, side], i) => {
      const h = [1.24, 1.2, 1.28, 1.3, 1.3][i], m = ride ? roller(top, skin, C.navy, h, { hair, legs: C.deep }) : walker(top, skin, h, { hair, seed: i * 3 + 1, tint: hair === "wrap" ? C.gold : undefined, glasses: i === 3, cut: i === 3 ? "coat" : undefined }), hold = group([0, 0, 0], card());
      m.position.set(x, F, z); m.rotation.y = yaw - (ride ? Math.PI / 2 : 0); (side > 0 ? m.hands.L : m.hands.R).add(hold);
      return { m, hold, tilt, side, yaw, i, ride };
    });
  yield;
  const analyst = walker(C.navy, "#dcb27c", 1.28, { seed: 11, hair: "short", legs: "#8a7a5c", tint: "#2a1a12" }), clerk = walker("#3d7f8c", "#94613a", 1.26, { hair: "short", tint: "#1c1714", legs: C.navy, seed: 5 });
  analyst.position.set(-2.9, F, -0.75);
  const calmly: Pose[] = [{ armL: [0.35, 0.2, 1.25, 0.6] }, poses.relaxed, { armL: poses.hips.armL }, { armL: [0.4, 0.15, 1.5, 0.9] }, { armL: [0.1, 0.14, 0.25] }];
  const root = group([0, 0, 0], enter(room, "stands", 0), enter(stand1, "stands", 0.2), enter(product, "whole", 0.3), enter(chart, "whole", 0.3), enter(model, "stands", 0.4), enter(dolly, "whole", 0.3), ...leaves.map((l) => enter(l, "stands", 0)), enter(lampshade, "whole", 0.3), enter(ray, "whole", 0.5), ...people.map(({ m }) => m), analyst, enter(clerk, "whole", 0.3));
  yield;
  return {
    root,
    views: [{ eye: [-5.6, 6.3, 20.0], at: [0, 1.95, 0] }, { eye: [4.0, 6.5, 20.2], at: [0, 1.95, 0] }],
    alive: true,
    update({ p, on, step, time, light }) {
      const asked = ease(clamp(on(1))), s = clamp(step), open = ease(s, 0, 0.35), roll = ease(s, 0.2, 0.9), z = mix(-4.05, -1.15, roll);
      leaves.forEach((l, i) => l.position.set(2.1 + (i ? 1 : -1) * (0.575 + open * 1.12), 0, wallZ - 0.14));
      dolly.position.z = z;
      const push: Pose = { armL: [1.0, 0.08, 0.4], armR: [1.0, 0.08, 0.4], back: [0.12] }, much = bump(roll, 0, 1);
      clerk.position.set(mix(2.1, 0.72, ease(s, 0.82, 1)), F, z - 0.95); clerk.pose(between(walking((z + 4.05) / (STRIDE * 1.26), much, push), poses.stand, ease(roll, 0.9, 1)));
      // A page slides out of the top.
      sheet1.position.set(0.27, 0.985, mix(-0.12, 0.2, ease(p, 0.1, 0.45))); sheet1.rotation.x = 0.14;
      for (const { m, hold, tilt, side, yaw, i, ride } of people) {
        const k = ease(asked, i * 0.05, 0.75 + i * 0.05), sway = Math.sin(time * 1.3 + i * 2), base = ride ? { armL: [0.42, 0.34, 0.62, 0.25], armR: [0.42, 0.34, 0.62, 0.25] } : { ...poses.stand, ...calmly[i] }, free = side > 0 ? "armR" : "armL", busy = side > 0 ? "armL" : "armR";
        const low = [0.12, 0.16, 0.3], high = lift(ride ? 1.8 : 2.05 + (i % 3) * 0.12, 0.45);
        const now = between({ ...base, [busy]: ride ? base[busy] : low, [free]: base[free as "armL"], head: [0.22, 0, sway * 0.06] }, { ...base, [busy]: high, [free]: i % 2 ? poses.hips.armL : low, head: [0.12, tilt, sway * 0.08], back: [-0.03, tilt * 0.12] }, k), arm = now[busy as "armL"]!;
        m.pose(now);
        // The card comes from behind a leg and is held up for everyone to see.
        hold.rotation.set(arm[0] + arm[2] + Math.PI * (1 - k), 0, 0); hold.rotateY(-yaw * 0.75 * k); hold.scale.setScalar(ease(k, 0.02, 0.4) || 0.0001); hold.visible = k > 0.02;
      }
      analyst.rotation.y = mix(-0.35, 0.55, asked);
      analyst.pose(between({ armL: [0.1, 0.14, 0.3], armR: [1.35, 0.75, 0.15], head: [-0.05, 0, 0.35 + Math.sin(time * 0.8) * 0.1] }, { armL: [0.62, 0.12, 1.65, 1.1], armR: [0.95, 0.1, 2.0, 0.55], head: [0.12, 0.05, 0.05] }, asked));
      light.sun = 0.92; light.sky = 0.92; light.lamp = { at: [T[0], 3.6, T[2] + 0.5], power: 5, color: "#ffe0a0" }; ray.power(0.9);
    },
  };
}

/* The contest in a cinema, where the screen keeps the score. One team works at
   one desk, then all fifty of its screens come on. Two more teams push their
   desks up to it, the bar passes the flag and the seven of them get the check. */
function* netflix(): Making {
  const S = 0.72, SZ = -2.78, BOTTOM = 2.95, WIDE = 7.7, TALL = 3.5, SCORES = [6.58, 8.43, 10.06], BAR = { x: -2.95, y: 0.52, w: 5.3, full: 11 };
  // Stars, the score, and a bar with a flag at 10 percent.
  const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.beginPath(); range(10).forEach((i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.42 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }); c.closePath(); c.fill(); };
  const FLAG = WIDE / 2 + BAR.x + (BAR.w * 10) / BAR.full, BAR_Y = TALL - BAR.y;
  const picture = (c: CanvasRenderingContext2D, score: number) => {
    c.fillStyle = "#fbf4df"; c.fillRect(0, 0, WIDE, TALL);
    c.fillStyle = C.gold; range(5).forEach((i) => star(c, WIDE / 2 - 1.5 + i * 0.75, 0.55, 0.33));
    words(c, score.toFixed(2) + "% better", WIDE / 2, 1.42, 0.72);
    c.fillStyle = "#d9d3bf"; c.beginPath(); c.roundRect(WIDE / 2 + BAR.x, BAR_Y - 0.21, BAR.w, 0.42, 0.21); c.fill();
    c.fillStyle = score >= 10 ? C.gold : "#3f9a95"; c.beginPath(); c.roundRect(WIDE / 2 + BAR.x, BAR_Y - 0.21, Math.max(0.42, (BAR.w * score) / BAR.full), 0.42, 0.21); c.fill();
    c.fillStyle = C.navy; c.fillRect(FLAG - 0.025, BAR_Y - 0.82, 0.05, 1.08);
    c.fillStyle = "#c4513a"; c.beginPath(); c.moveTo(FLAG + 0.025, BAR_Y - 0.84); c.lineTo(FLAG + 0.95, BAR_Y - 0.84); c.lineTo(FLAG + 0.95, BAR_Y - 0.38); c.lineTo(FLAG + 0.025, BAR_Y - 0.38); c.fill();
    words(c, "10%", FLAG + 0.49, BAR_Y - 0.6, 0.34, "#ffffff");
  };
  const canvas = placard(WIDE, TALL, (c) => picture(c, SCORES[0]), [0, BOTTOM, SZ], "#fbf4df", 100); canvas.castShadow = canvas.receiveShadow = false;
  const screen = canvas.material as THREE.MeshLambertMaterial;
  yield;

  const RED = "#a8483a", DARK = "#8f3b30";
  const folds = (x0: number, x1: number, z: number, y: number, h: number) => { const n = Math.round((x1 - x0) / 0.24); return range(n).map((i) => rod(0.15, 0.17, h, i % 2 ? DARK : RED, [x0 + ((i + 0.5) * (x1 - x0)) / n, y, z + (i % 2) * 0.08], 10)); };
  const curtains = [...folds(-5.5, -4.1, SZ + 0.12, S + 0.03, 5.8), ...folds(4.1, 5.5, SZ + 0.12, S + 0.03, 5.8), ...folds(-5.65, -4.75, 0.35, S + 0.03, 5.9), ...folds(4.75, 5.65, 0.35, S + 0.03, 5.9)];
  yield;
  const set = still(...curtains, box(11.3, S, 5.1, "#123f4a", [0, 0, -0.42], 0.05), brick(11.3, 0.05, 5.0, "#b98550", [0, S - 0.02, -0.42]), ...range(10).map((i) => brick(11.25, 0.006, 0.018, "#94613a", [0, S + 0.03, -2.65 + i * 0.5])), box(11.3, 0.1, 3.6, "#17324a", [0, -0.02, 3.9], 0.05),
    brick(11, 6.5, 0.12, "#0d3338", [0, S - 0.1, SZ - 0.18]), brick(WIDE + 0.24, TALL + 0.24, 0.1, "#08201f", [0, BOTTOM - 0.12, SZ - 0.06]),
    cut(polygon([[-5.75, 0.8], ...range(65).map((n): [number, number] => [-5.75 + n * 0.1797, 0.12 - Math.sin((n % 8) / 8 * Math.PI) * 0.3]), [5.75, 0.8]]), 0.24, RED, [0, 6.55, 0.45], 0), box(11.7, 0.16, 0.4, C.gold, [0, 7.33, 0.42], 0.04), ...range(9).map((n) => brick(0.07, 0.42, 0.05, C.gold, [-5.72 + n * 1.43, 6.6, 0.6])),
    ...range(12).map((i) => rod(0.06, 0.06, 0.03, "#ffe3a0", [-5.0 + i * 0.909, S + 0.03, 1.98])));
  yield;

  // Fifty small screens. One is on at first.
  const mini = (() => { const parts = [boxShape(0.31, 0.23, 0.05), ...range(4).map((i) => boxShape(0.035, 0.05 + ((i * 3) % 4) * 0.032, 0.012).translate(-0.09 + i * 0.06, 0.045, 0.029))], g = join(parts), n = g.attributes.position.count, tint = new Float32Array(n * 3).fill(0.22); tint.fill(1, 0, 24 * 3); g.setAttribute("color", new THREE.BufferAttribute(tint, 3)); return g; })();
  const RX = 0, RZ = -1.55, screens = many(mini, 50, () => "#ffffff"), on = new THREE.Color(), lit = new THREE.Color("#a9f0e6").multiplyScalar(1.5), off = new THREE.Color("#2b4a52");
  screens.castShadow = false;
  screens.place((o, i) => { o.position.set(RX - 1.62 + (i % 10) * 0.36, S + 0.55 + Math.floor(i / 10) * 0.28, RZ); });
  const order = range(50).sort((a, b) => noise(a, 7) - noise(b, 7)).filter((i) => i !== 33), turnOn = range(50).map((i) => (i === 33 ? -1 : order.indexOf(i) / 49));
  const rack = still(brick(3.72, 1.48, 0.06, "#22363c", [RX, S + 0.51, RZ - 0.05]), ...range(6).map((i) => brick(3.72, 0.025, 0.12, "#3f5560", [RX, S + 0.515 + i * 0.28, RZ - 0.01])), ...[-1.86, 1.86].map((x) => brick(0.06, 2.0, 0.12, "#3f5560", [RX + x, S + 0.03, RZ - 0.02])), ...[-1.86, 1.86].map((x) => brick(0.1, 0.06, 0.6, "#3f5560", [RX + x, S + 0.03, RZ])));
  yield;

  /* BellKor in cream, Big Chaos in teal and Pragmatic Theory in gold. */
  const DW = 1.62, desk = (color: string, seed: number) => still(box(DW - 0.02, 0.06, 0.74, "#c99a62", [0, 0.6, 0], 0.015), brick(DW - 0.1, 0.42, 0.04, color, [0, 0.17, 0.3]), ...[-1, 1].flatMap((x) => [brick(0.05, 0.54, 0.66, "#94613a", [x * (DW / 2 - 0.06), 0.07, 0]), ...[-0.27, 0.27].map((z) => dot(0.045, C.deep, [x * (DW / 2 - 0.06), 0.045, z]))]),
    ...[-0.4, 0.34].map((x, i) => group([x, 0.66, -0.06], brick(0.4, 0.02, 0.28, "#cfd8d4", [0, 0, 0]), turn(brick(0.4, 0.27, 0.018, "#aebcbc", [0, 0.01, 0.14]), 0, 0.3), noise(seed + i) > 0.5 ? brick(0.05, 0.05, 0.02, color, [0, 0.13, 0.19]) : group([0, 0, 0]))), rod(0.045, 0.04, 0.1, "#c4513a", [-0.04, 0.66, 0.2]), brick(0.2, 0.015, 0.26, "#fffdf6", [0.68, 0.66, 0.04]));
  const desks = yield* each([["#e9dfc6", 1], ["#3f9a95", 4], [C.gold, 6]] as const, ([color, seed]) => desk(color, seed));
  yield;
  const easel = still(...[-0.75, 0.75].map((x) => turn(brick(0.055, 2.0, 0.055, "#94613a", [x, 0, 0]), 0, -0.1, x * -0.12)), turn(brick(0.055, 1.9, 0.055, "#94613a", [0, 0, -0.62]), 0, 0.22), brick(1.7, 0.05, 0.14, "#94613a", [0, 0.6, 0.03]));
  easel.position.set(3.15, S + 0.03, 1.0); easel.rotation.y = -0.2;
  yield;
  const check = placard(2.75, 1.08, (c) => {
    c.strokeStyle = "#3f9a95"; c.lineWidth = 0.05; c.strokeRect(0.08, 0.08, 2.59, 0.92);
    words(c, "$1,000,000", 1.375, 0.52, 0.45); c.fillStyle = "#9fb9b4"; c.fillRect(0.24, 0.2, 0.8, 0.035); c.fillRect(1.9, 0.2, 0.6, 0.035); c.fillRect(0.24, 0.86, 0.95, 0.025); c.fillRect(1.6, 0.86, 0.9, 0.025);
  }, [0, 0, 0], "#eaf4ea", 160, 0.04);
  yield;

  /* The projector stands behind the audience and points at the middle of the screen. */
  const LENS = new THREE.Vector3(-4.55, 2.45, 4.35), AIM = new THREE.Vector3(0, BOTTOM + TALL / 2, SZ), way = AIM.clone().sub(LENS), yaw = Math.atan2(way.x, way.z), pitch = -Math.atan2(way.y, Math.hypot(way.x, way.z));
  const reel = (r: number, color: string) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); range(5).forEach((i) => { const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.57, Math.sin(a) * r * 0.57, r * 0.25, 0, Math.PI * 2, true); s.holes.push(h); }); const m = solid(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.045).rotateY(Math.PI / 2), color); m.rotation.order = "YXZ"; return m; };
  const head = group([LENS.x, LENS.y, LENS.z], box(0.42, 0.56, 0.86, "#3f5560", [0, -0.32, -0.62], 0.07), disc(0.12, 0.15, 0.3, C.gold, [0, 0, -0.1]), disc(0.15, 0.15, 0.07, C.deep, [0, 0, 0.03]), brick(0.07, 0.62, 0.09, "#2c3f49", [0, 0.2, -0.3]), brick(0.07, 0.62, 0.09, "#2c3f49", [0, 0.2, -0.98]), ...range(3).map((i) => brick(0.02, 0.025, 0.3, "#6d8590", [0.215, -0.14 + i * 0.08, -0.62])));
  head.rotation.set(pitch, yaw, 0, "YXZ");
  yield;
  const stand2 = still(head, ...[0, 2.1, 4.2].map((a) => { const l = rod(0.045, 0.03, 2.1, "#94613a"); l.geometry.translate(0, -2.1, 0); return turn(group([LENS.x - Math.sin(yaw) * 0.62, 2.1, LENS.z - Math.cos(yaw) * 0.62], turn(l, 0, 0.26)), a + 0.4); }));
  yield;
  const reels = [reel(0.42, C.gold), reel(0.36, "#3f9a95")]; reels.forEach((r, i) => { r.position.set(0, i ? 0.98 : 1.02, i ? -0.3 : -0.98).applyEuler(head.rotation).add(LENS); r.rotation.set(0, yaw, 0); });
  const ray = beam([LENS.x + way.x * 0.02, LENS.y + way.y * 0.02, LENS.z + way.z * 0.02], [AIM.x, AIM.y, AIM.z], 1.9, "#fff0c0", 0.42, 0.1), lights = glows(1, "#fff0c0", 0.42);
  lights.set(0, LENS.x + way.x * 0.02, LENS.y + way.y * 0.02, LENS.z + way.z * 0.02, 0.8);
  yield;

  // A full house, seen from behind, with a place for a wheelchair in the row.
  const seats = [[3.35, 8, -3.2], [4.55, 9, -3.05]].flatMap(([z, n, x0]) => range(n).map((i) => { const x = x0 + i * 0.93; return { x, z: z - Math.abs(x - 0.6) * 0.07, yaw: Math.PI + (x - 0.4) * 0.035 }; })).filter((_, i) => i !== 7);
  const chairShape = join([boxShape(0.66, 0.6, 0.12).translate(0, 0.3, -0.27), boxShape(0.6, 0.12, 0.48).translate(0, 0.19, 0.02), ...[-0.35, 0.35].map((x) => boxShape(0.07, 0.42, 0.46).translate(x, 0.05, 0))]), rows = many(chairShape, seats.length, (i) => (i % 2 ? RED : DARK));
  yield;
  const who = crowdShapes("sit", { pose: { armL: [0.5, 0.1, 0.8, 0.3], armR: [0.5, 0.1, 0.8, 0.3], head: [-0.15] } }), tops = [C.navy, "#3f9a95", C.gold, C.paper, "#7c5f8a", "#5f8f5a", C.mint, "#c4513a"], tints = ["#2a1a12", "#3b2416", "#1c1714", "#6b4426", "#8f6234", "#e4e2dc"];
  const crowd = [many(who.top, seats.length, (i) => tops[Math.floor(noise(i, 3) * 8)]), many(who.legs, seats.length, C.deep), many(who.skin, seats.length, (i) => wood(i * 3)), many(who.hair, seats.length, (i) => tints[Math.floor(noise(i, 4) * 6)])];
  yield;
  rows.place((o, i) => { const s = seats[i]; o.position.set(s.x, 0.08, s.z); o.rotation.y = s.yaw; });
  crowd.slice(1).forEach((m) => { m.castShadow = false; });
  const guest = put(3.5, 0.08, 3.2, turn(rider("#5f8f5a", "#94613a", C.navy, 1.12, { hair: "curls", tint: "#1c1714" }), Math.PI / 2 + 0.05));
  yield;

  const F = S + 0.03;
  type Part = { top: string; skin: string; look: object; from: [number, number][]; at: number; first: [Pose, Pose]; end: Pose };
  const holdUp: Pose = { armL: [0.62, 0.02, 1.35, 0.25], armR: [0.62, 0.02, 1.35, 0.25] }, cream = "#efe6cf";
  const cast: Part[] = [
    { top: cream, skin: C.sand, look: { hair: "short", tint: "#3b2416", glasses: true }, from: [[-0.3, -0.62], [-1.15, -0.62], [-1.2, 1.0]], at: 1, first: [seated({ armL: [0.75, 0.05, 0.9, 0.2], armR: [0.75, 0.05, 0.9, 0.2], head: [0.2] }), seated({ armL: [0.75, 0.05, 0.9, 0.2], armR: [0.55, 0.1, 1.9, 0.4], head: [-0.25] })], end: holdUp },
    { top: cream, skin: "#dcb27c", look: { hair: "curls", tint: "#1c1714" }, from: [[-2.35, -0.95], [-2.2, 0.6]], at: 2, first: [{ armL: [1.25, 0.55, 0.15], armR: poses.hips.armR, head: [0, 0, 0.35] }, { armL: [1.55, 0.35, 0.1], armR: poses.stand.armR, head: [-0.1, 0, 0.3] }], end: holdUp },
    { top: cream, skin: C.sand, look: { hair: "short", tint: "#e4e2dc", beard: true }, from: [[1.42, -0.55], [1.5, 0.6]], at: 4, first: [poses.crossed, { armL: [0.3, 0.2, 0.9, 0.5], armR: [1.5, 0.45, 0.2], head: [-0.05, 0, -0.35] }], end: holdUp },
    { top: "#3f9a95", skin: C.sand, look: { hair: "short", tint: "#6b4426" }, from: [[-5.2, -1.5], [-2.9, -0.55], [-2.75, 0.8]], at: 0, first: [poses.stand, poses.stand], end: { armL: [0.62, 0.02, 1.35, 0.25], armR: [0.15, 2.45, 0.2], head: [-0.1] } },
    { top: "#3f9a95", skin: "#dcb27c", look: { hair: "short", tint: "#2a1a12", glasses: true }, from: [[-5.35, -0.8], [-3.0, 0.45], [-0.8, 1.15]], at: 3, first: [poses.stand, poses.stand], end: holdUp },
    { top: C.gold, skin: C.sand, look: { hair: "none", beard: true, tint: "#3b2416" }, from: [[5.35, -0.8], [3.3, -0.55], [2.75, 0.75]], at: 6, first: [poses.stand, poses.stand], end: { armR: [0.62, 0.02, 1.35, 0.25], armL: [0.9, 0.35, 0.9, -0.2], head: [0, 0.05] } },
    { top: C.gold, skin: "#c08a55", look: { hair: "short", tint: "#1c1714" }, from: [[5.2, -1.5], [2.9, -0.2], [2.2, 0.75]], at: 5, first: [poses.stand, poses.stand], end: holdUp },
  ];
  const crew = yield* each(cast, (c, i) => ({ ...c, i, m: walker(c.top, c.skin, 1.13 + noise(i) * 0.08, { ...c.look, legs: ["#23425a", "#3f3a2c", "#6b5a3f", C.deep, "#3f3a2c", C.navy, "#23425a"][i], seed: i }), route: path(...c.from, [-1.83 + c.at * 0.61, 1.18]) }));
  const paper = many(new THREE.BoxGeometry(0.17, 0.014, 0.1), 90, (i) => [C.gold, C.teal, C.mint, C.paper, C.honey, "#c4513a"][i % 6]);
  paper.castShadow = false;
  let shown = -1, written = "";
  const stool = put(-0.3, F, -0.66, chair("#94613a", 1.13), 0);
  const root = group([0, 0, 0], enter(set, "stands", 0), enter(canvas, "stands", 0.1), enter(rack, "stands", 0.2), enter(screens, "stands", 0.2), enter(stand2, "stands", 0.35), ...reels.map((r) => enter(r, "whole", 0.4)), ...desks.map((d) => enter(d, "whole", 0.3)), enter(stool, "whole", 0.3), enter(easel, "stands", 0.35), enter(check, "whole", 0.35), ...crew.map(({ m }) => enter(m, "whole", 0.3)), enter(group([0, 0, 0], rows, ...crowd), "stands", 0.3), enter(guest, "stands", 0.3), enter(ray, "whole", 0.45), enter(lights, "whole", 0.45), enter(paper, "whole", 0.4));
  yield;
  return {
    root,
    views: [{ eye: [-6.2, 6.6, 23.6], at: [0, 3.35, 0] }, { eye: [3.8, 6.2, 24], at: [0, 3.4, 0] }],
    alive: true,
    update({ step, time, light }) {
      const s = clamp(step, 0, 2), more = clamp(s), join3 = clamp(s - 1), win = ease(join3, 0.75, 1), score = s < 1 ? mix(SCORES[0], SCORES[1], ease(s, 0.1, 1)) : mix(SCORES[1], SCORES[2], ease(join3, 0.1, 0.75)), text = score.toFixed(2);
      if (text !== written) { written = text; canvas.redraw((c) => picture(c, score)); }
      if (s !== shown) { range(50).forEach((i) => screens.setColorAt(i, on.lerpColors(off, lit, ease(more, turnOn[i] * 0.8, turnOn[i] * 0.8 + 0.12)))); screens.instanceColor!.needsUpdate = true; }
      shown = s;
      const flick = 0.95 + Math.sin(time * 13) * 0.02 + Math.sin(time * 7.3) * 0.03;
      screen.color.setScalar(mix(1.15, 1.25, win) * (0.985 + flick * 0.015)); ray.power(mix(0.75, 1, win) * flick);
      reels.forEach((r, i) => { r.rotation.x = time * (i ? 0.8 : 0.65); });

      // Desks roll in from both sides and meet in the middle.
      const roll = ease(join3, 0, 0.55);
      [[0, -0.05, 0, 0, -0.05], [-5.15, -1.1, 0.5, -DW, -0.05], [5.15, -1.1, -0.5, DW, -0.05]].forEach(([x, z, a, x1, z1], i) => { desks[i].position.set(mix(x, x1, roll), F, mix(z, z1, roll)); desks[i].rotation.y = mix(a, 0, roll); });
      const gather = ease(join3, 0.12, 0.95), take = ease(join3, 0.3, 1), lift = Math.sin(Math.PI * take) * 0.12;
      check.position.set(mix(3.15, 0, take), F + mix(0.66, 0.025, take) + lift, mix(1.08, 1.42, take) + lift * 3); check.rotation.set(mix(-0.1, 0, take), mix(-0.2, 0, take), 0);
      for (const { m, i, at, route, first, end } of crew) {
        const t = clamp(gather * 1.12 - (at % 3) * 0.05), r = route(t), much = t > 0 && t < 1 ? bump(t, -0.05, 1.05) : 0, stand = i === 0 ? ease(t, 0, 0.12) : 1, sway = Math.sin(time * 1.6 + i * 1.7);
        m.position.set(r.x, F, r.z);
        m.rotation.y = veer(veer([0, 0.9, -0.75, 0.9, 0.9, -0.9, -0.9][i], r.yaw, ease(t, 0, 0.12)), (3 - at) * 0.06, ease(t, 0.85, 1));
        const pose = between(between(first[0], first[1], ease(more, i * 0.1, 0.7 + i * 0.1)), end, ease(t, 0.8, 1)), step1 = walking(r.far / (STRIDE * 1.16), much), now = between(pose, step1, much * stand);
        now.back![1] += sway * 0.02; now.head![2] += Math.sin(time * 0.8 + i * 2) * 0.12; m.pose(now);
      }
      crowd.forEach((m) => m.place((o, i) => { const { x, z, yaw } = seats[i]; o.position.set(x, 0.1 + win * Math.max(0, Math.sin(time * 5 + i * 1.9)) * 0.05, z); o.rotation.y = yaw; o.scale.setScalar(1.02 + noise(i, 9) * 0.12); }));
      paper.visible = win > 0.01;
      if (paper.visible) paper.place((o, i) => {
        const t = (i / 90 + time * 0.055 + noise(i) * 0.3) % 1; o.position.set(-4.6 + noise(i, 2) * 9.2 + Math.sin(time * 0.9 + i) * 0.16, 6.9 - t * 6.1, -1.4 + noise(i, 3) * 3.4 + Math.cos(time * 0.8 + i) * 0.1);
        o.rotation.set(time * (0.8 + noise(i, 4)) + i, i, time * 0.7 + i); o.scale.setScalar(win * Math.min(1, (1 - t) * 9, t * 20));
      });
      light.sun = mix(0.6, 0.8, win); light.sky = mix(0.62, 0.82, win); light.from = [-6, 12, 18]; light.lamp = { at: [0, 4.4, 0.6], power: 6 + win * 4, color: "#ffe3b0" };
    },
  };
}

/* 214 students, one for every thousand, in a hall with three screens. Page
   shows them one traffic jam as a map, a chart and a network. */
function* students(): Making {
  const ROWS = [11, 13, 14, 16, 18, 20, 21, 23, 25, 26, 27], D0 = 2.75, DEEP = 0.475, RISE = 0.07, WIDE = 0.86, CZ = -3.3;
  const seats = ROWS.flatMap((n, r) => range(n).map((i) => ({ r, i, n, a: WIDE * (-1 + (2 * i) / (n - 1)) })));
  const spot = ({ r, a }: { r: number; a: number }): V3 => { const d = D0 + r * DEEP; return [Math.sin(a) * d, 0.16 + r * RISE, Math.cos(a) * d + CZ]; };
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
  const bodies = many(torso, 214, top), heads = many(face, 214, wood), arms = many(sleeve, 214, top);
  yield;
  const styles = seats.map((_, i) => { const v = noise(i, 5); return v < 0.42 ? 0 : v < 0.7 ? 1 : v < 0.95 ? 2 : 3; });
  const hair = kinds.map((g, k) => { const own = range(214).filter((i) => styles[i] === k), m = many(g, own.length, (n) => (k === 3 ? scarves[own[n] % 4] : shades[Math.floor(noise(own[n], 4) * 7)])); m.castShadow = false; return { m, own }; });
  [heads, arms].forEach((m) => { m.castShadow = false; });
  const turned = (i: number) => Math.PI + seats[i].a + (noise(i, 9) - 0.5) * 0.35;
  const sit = (o: THREE.Object3D, i: number) => { o.position.set(...spot(seats[i])); o.position.y += 0.2; o.rotation.y = turned(i); o.scale.setScalar(0.92 * (0.95 + noise(i, 3) * 0.12)); };
  yield;
  bodies.place(sit); heads.place(sit); hair.forEach(({ m, own }) => m.place((o, n) => sit(o, own[n])));
  yield;

  // The jam is the red spot in every picture.
  const BZ = -3.3, W = 3.12, H = 2.5, JAM = "#d0412f", label = (c: CanvasRenderingContext2D, text: string) => { c.fillStyle = C.navy; c.fillRect(0, 0, W, 0.44); words(c, text, W / 2, 0.235, 0.29, "#ffffff"); };
  const line = (c: CanvasRenderingContext2D, color: string, wide: number, ...points: [number, number][]) => { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
  const round = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const map = (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#dfe8d3"; c.fillRect(0, 0, W, H); line(c, "#9ccfd8", 0.3, [-0.2, 2.1], [0.7, 1.95], [1.6, 2.3], [2.4, 2.2], [3.4, 2.45]);
    c.fillStyle = "#c9d3bd"; range(6).forEach((i) => range(3).forEach((j) => c.fillRect(0.1 + i * 0.52, 0.55 + j * 0.5, 0.34, 0.3)));
    range(7).forEach((i) => line(c, "#ffffff", 0.09, [0.01 + i * 0.52, 0.4], [0.01 + i * 0.52, 2.6])); range(4).forEach((j) => line(c, "#ffffff", 0.09, [0, 0.45 + j * 0.5], [W, 0.45 + j * 0.5]));
    line(c, "#f2c14e", 0.17, [0, 1.45], [W, 1.45]); line(c, "#f2c14e", 0.17, [1.57, 0.4], [1.57, 2.6]); line(c, JAM, 0.17, [0.75, 1.45], [2.0, 1.45]); round(c, "#ffffff", 1.57, 1.45, 0.25); round(c, JAM, 1.57, 1.45, 0.19); label(c, "Map");
  };
  const chart = (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#fbf8ee"; c.fillRect(0, 0, W, H); range(3).forEach((i) => line(c, "#d9d6c8", 0.02, [0.4, 0.85 + i * 0.42], [2.85, 0.85 + i * 0.42]));
    const curve = range(50).map((i): [number, number] => { const x = i / 49; return [0.45 + x * 2.3, 1.98 - 0.12 - 1.05 * Math.exp(-(((x - 0.68) / 0.13) ** 2)) - 0.42 * Math.exp(-(((x - 0.24) / 0.1) ** 2))]; });
    line(c, "#2f7f8a", 0.085, ...curve); line(c, C.navy, 0.04, [0.35, 0.6], [0.35, 2.05], [2.9, 2.05]); round(c, JAM, 0.45 + 0.68 * 2.3, 0.81, 0.17); range(5).forEach((i) => line(c, C.navy, 0.03, [0.6 + i * 0.5, 2.05], [0.6 + i * 0.5, 2.13])); label(c, "Chart");
  };
  const network = (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#fbf8ee"; c.fillRect(0, 0, W, H);
    const dots: [number, number][] = [[0.4, 0.85], [0.35, 1.6], [0.95, 2.15], [1.0, 1.05], [2.15, 0.8], [2.75, 1.25], [2.3, 1.75], [2.8, 2.15], [1.7, 2.2]], hub: [number, number] = [1.6, 1.42];
    [[0, 3], [1, 3], [1, 2], [2, 8], [4, 5], [5, 6], [6, 7], [6, 8]].forEach(([a, b]) => line(c, "#a9bfc4", 0.045, dots[a], dots[b])); [1, 3, 2, 4, 6, 8].forEach((i) => line(c, "#c98a80", 0.075, dots[i], hub));
    dots.forEach(([x, y]) => round(c, "#2f7f8a", x, y, 0.13)); round(c, JAM, ...hub, 0.25); label(c, "Network");
  };
  const screens = yield* each([map, chart, network], (draw, i) => { const s = placard(W, H, draw, [(i - 1) * 3.42, 1.72, BZ + 0.04], "#fbf8ee", 128, 0.04); s.castShadow = s.receiveShadow = false; return s; });
  yield;
  const title = placard(10.1, 0.66, (c) => words(c, "Why is traffic stuck?", 5.05, 0.35, 0.46, "#fbf8ee"), [0, 4.42, BZ + 0.02], "#1f4a45", 100, 0.05);
  yield;
  const wide = WIDE + 0.07, edge = D0 + 10 * DEEP + 0.3;
  const tiers = [...range(11).map((r) => ring(D0 + r * DEEP - 0.29, edge, RISE + (r ? 0 : 0.1), r ? 0.09 + r * RISE - RISE + 0.07 : 0, r % 2 ? "#e6dfcc" : C.paper, wide)), ...range(11).flatMap((r) => [ring(D0 + r * DEEP - 0.27, D0 + r * DEEP - 0.14, 0.26, 0.16 + r * RISE, r % 2 ? "#b98650" : "#c39058", wide - 0.02), ring(D0 + r * DEEP - 0.06, D0 + r * DEEP + 0.14, 0.17, 0.16 + r * RISE, "#94613a", wide - 0.02)])];
  yield;
  const hall = still(...tiers,
    // Panels round the back of the hall, and the floor in front of the screens.
    ring(edge, edge + 0.07, 0.78, 0, "#b98650", wide), ring(edge - 0.02, edge + 0.12, 0.06, 0.78, "#94613a", wide + 0.01), ring(edge, edge + 0.1, 0.1, 0, "#94613a", wide + 0.005), ...range(29).map((i) => { const a = (-1 + i / 14) * wide; return turn(brick(0.07, 0.68, 0.06, "#94613a", [Math.sin(a) * (edge + 0.08), 0.1, Math.cos(a) * (edge + 0.08) + CZ]), a); }), ring(0.4, D0 - 0.29, 0.12, 0, "#d8cba9", 1.5),
    box(10.7, 5.3, 0.16, "#efe7d3", [0, 0, BZ - 0.14], 0.03), brick(10.7, 1.42, 0.06, "#c99a5c", [0, 0.1, BZ - 0.04]), ...range(8).map((i) => brick(0.025, 1.42, 0.07, "#a8763b", [-4.7 + i * 1.343, 0.1, BZ - 0.036])), brick(10.7, 0.06, 0.12, "#94613a", [0, 1.52, BZ - 0.02]), box(10.9, 0.14, 0.34, "#c99a5c", [0, 5.26, BZ - 0.1], 0.03),
    ...[-1, 0, 1].flatMap((i) => [brick(W + 0.1, H + 0.1, 0.05, "#1c2a30", [i * 3.42, 1.67, BZ - 0.02]), brick(W + 0.24, 0.12, 0.16, "#24343d", [i * 3.42, 1.72 + H, BZ + 0.04])]),
    box(9.8, 0.17, 1.35, "#a8763b", [0, 0, BZ + 0.8], 0.03), box(1.5, 0.07, 0.55, "#c08a55", [-3.75, 0.85, BZ + 0.62], 0.02), ...[-4.4, -3.1].map((x) => brick(0.07, 0.7, 0.45, "#94613a", [x, 0.17, BZ + 0.62])), brick(1.3, 0.5, 0.04, "#b98650", [-3.75, 0.34, BZ + 0.84]), brick(0.36, 0.02, 0.24, "#cfd8d4", [-3.6, 0.92, BZ + 0.62]), brick(0.36, 0.24, 0.016, "#aebcbc", [-3.6, 0.93, BZ + 0.74]), bar(0.035, 0.17, C.teal, [-4.15, 0.92, BZ + 0.6]), brick(0.28, 0.03, 0.2, "#c4513a", [-3.2, 0.92, BZ + 0.6]));
  yield;
  const teacher = walker("#26282c", C.sand, 1.32, { legs: "#4a5560", hair: "none", glasses: true, seed: 21 }), stick = calm(still(rod(0.012, 0.022, 0.95, "#94613a")));
  yield;
  teacher.hands.R.add(stick); stick.rotation.x = Math.PI - 0.1; teacher.position.set(0, 0.17, BZ + 1.05);
  const WHEN = [0.1, 0.36, 0.62], STOPS = [-1.72, 1.7, 4.75];
  let last = -1;
  const root = group([0, 0, 0], enter(group([0, 0, 0], hall, title), "stands", 0.02), ...screens.map((s) => enter(s, "stands", 0.1)), enter(bodies, "whole", 0.25), enter(heads, "whole", 0.25), ...hair.map(({ m }) => enter(m, "whole", 0.25)), enter(arms, "whole", 0.25), teacher);
  yield;
  return {
    root,
    views: [{ eye: [-5.6, 10.8, 21.2], at: [0, 1.9, -0.3] }, { eye: [3.2, 9.6, 21.8], at: [0, 2.05, -0.4] }],
    alive: true,
    update({ p, time, light }) {
      // The screens come on one after another, and Page walks to each.
      screens.forEach((s, i) => (s.material as THREE.MeshLambertMaterial).color.setScalar(mix(0.2, 1.12, ease(p, WHEN[i], WHEN[i] + 0.08))));
      const go = [ease(p, 0.27, 0.36), ease(p, 0.53, 0.62)], x = mix(mix(STOPS[0], STOPS[1], go[0]), STOPS[2], go[1]), walks = Math.max(bump(p, 0.27, 0.36), bump(p, 0.53, 0.62)), done = ease(p, 0.84, 0.92);
      const shows = Math.max(...WHEN.map((w, i) => ease(p, w + 0.01, w + 0.07) * (1 - (go[i] ?? 0)))) * (1 - done);
      teacher.position.x = x; teacher.rotation.y = mix(-0.15, Math.PI / 2, walks);
      const talk: Pose = { armL: [0.55, 0.3, 1.2, -0.2], armR: [0.4, 0.25, 1.35 + Math.sin(time * 1.7) * 0.12, 0.1], head: [0.05, 0, Math.sin(time * 0.7) * 0.25] }, point: Pose = { armL: [0.35, 0.2, 1.3, 0.3], armR: [0.1, 2.05, 0.1], head: [-0.12, 0, -0.4] };
      const now = between(between(talk, point, shows), walking((x - STOPS[0]) / (STRIDE * 1.32), 1), walks);
      teacher.pose(now);
      if (p !== last) {
        last = p;
        // Every so often a few hands go up.
        arms.place((o, i) => {
          sit(o, i);
          const k = i % 3, w = noise(i, 12) * 0.05, s = noise(i, 13) < 0.16 ? ease(p, WHEN[k] + 0.09 + w, WHEN[k] + 0.13 + w) * (1 - ease(p, WHEN[k] + 0.24 + w, WHEN[k] + 0.29 + w)) : 0, a = turned(i), g = o.scale.x;
          o.position.x -= Math.cos(a) * 0.19 * g; o.position.z += Math.sin(a) * 0.19 * g; o.position.y += 0.44 * g; o.rotation.set(mix(2.55, 0.08 + noise(i, 2) * 0.15, s), a, noise(i, 6) * 0.2 * s, "YXZ");
        });
      }
      light.sun = 1; light.from = [-7, 15, mix(9, 14, p)];
    },
  };
}
export const models: Models = { camp, team, printer, netflix, class: students };
