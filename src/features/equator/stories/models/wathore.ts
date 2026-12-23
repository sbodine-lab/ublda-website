import * as THREE from "three";
import { C, each, armchair, beam, bench, between, box, boxShape, clamp, coins, confetti, cord, cut, ease, enter, fuse, gem, glows, group, hoop, many, mix, noise, paint, person, polygon, poses, range, rider, rod, roller, seated, sheet, sign, sitter, size, solid, turn, walker, WOODS, wood, type Backdrop, type Color, type Look, type Making, type Models, type Mover, type Pose, type V3 } from "./kit";

const PI = Math.PI, BRICK = "#b5674a", OAK = "#a8763b", BARK = "#5b4027", TYRE = "#12283a", LEAF = "#4d8a62", GLOW = "#ffe6b0";
const cube = (w: number, h: number, d: number, color: Color, at?: V3) => box(w, h, d, color, at, 0);
const BALL = new THREE.SphereGeometry(1, 12, 9), orb = (r: number, color: Color, at?: V3) => size(solid(BALL, color, at), r);
/** Pieces that never move, in one drawing. */
const still = (at: V3, ...parts: THREE.Object3D[]) => fuse(group(at, ...parts));
const plant = (s: number, at: V3 = [0, 0, 0], color = LEAF) => size(group(at, ...[[0, 0.2, 0, 0.27], [0.24, 0.15, 0.04, 0.2], [-0.23, 0.14, 0.03, 0.19], [0.05, 0.14, 0.2, 0.17]].map(([x, y, z, r]) => orb(r, color, [x, y, z]))), s);
const pot = (s: number, at: V3) => size(group(at, rod(0.2, 0.15, 0.3, BRICK), plant(1.1, [0, 0.24, 0])), s);
const oak = (s: number, at: V3) => size(group(at, rod(0.05, 0.085, 1.1, BARK), plant(1.7, [0, 0.8, 0], C.pine), plant(1.3, [0, 1.2, 0], C.pine)), s);
/** Low ground with round corners. */
const ground = (w: number, d: number, color: string) => turn(cut((s) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, y], i) => s.absarc(x * (w / 2 - 1.2), y * (d / 2 - 1.2), 1.2, (i * PI) / 2, ((i + 1) * PI) / 2)), 0.2, color, [0, 0.1, 0], 0), 0, -PI / 2);
/** The printed side of a sheet or a sign from the kit, and the whole of it in one drawing. */
const print = (s: ReturnType<typeof sheet>) => (s.material as THREE.Material[])[4];
const flat = (s: ReturnType<typeof sheet>, at: V3) => solid(s.geometry, print(s), at);
/** Someone who moves and what they look like, by number. */
const look = (i: number): Look => ({ seed: i, hair: (["short", "bob", "curls"] as const)[i % 3] });
const who = (i: number, top: string, h: number) => walker(top, wood(i), h, look(i));
const bar = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
/** Paper that curls away from its left edge. Its front and back each show a part of a picture. */
function leaf(w: number, h: number, picture: Color, front: number[], back: number[]) {
  const g = new THREE.BoxGeometry(w, h, 0.012, 12, 1), { position: p, normal: n, uv } = g.attributes, P = p.array.slice(), N = n.array.slice();
  for (let i = 0; i < uv.count; i++) { const [u, v, a, b] = N[i * 3 + 2] < 0 ? back : front; uv.setXY(i, u + uv.getX(i) * a, v + uv.getY(i) * b); }
  const curl = (much: number) => {
    const k = much || 0.001;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], a = k * (x / w + 0.5), co = Math.cos(a), si = Math.sin(a);
      p.setXYZ(i, (w * si) / k - si * z, y, (w * (1 - co)) / k + co * z); n.setXYZ(i, co * N[i * 3] - si * N[i * 3 + 2], N[i * 3 + 1], si * N[i * 3] + co * N[i * 3 + 2]);
    }
    p.needsUpdate = n.needsUpdate = true;
  };
  curl(0);
  return Object.assign(solid(g, picture), { curl });
}
/** Both arms up. The hands sway with `w`. */
const joy = (w = 0): Pose => ({ armL: [0.1, 2.6 + w * 0.12, 0.35, -1.57], armR: [0.1, 2.6 - w * 0.12, 0.35, -1.57], head: [-0.12, w * 0.05] });
/** The one each story follows. */
const lead = (h: number) => walker(C.navy, C.sand, h, { seed: 12, hair: "bob", tint: "#2a1a12", legs: "#a08a5a" });
const grown = (o: THREE.Object3D, s: number) => { o.visible = s > 0.01; o.scale.setScalar(Math.max(s, 0.01)); };

const crouch: Pose = { legL: [0.95, 0.07, 1.62], legR: [0.95, 0.07, 1.62], armL: [-0.75, 0.25, 0.25], armR: [-0.75, 0.25, 0.25], back: [0.5], head: [-0.35], drop: 0.15 };
const leap: Pose = { legL: [1.3, 0.05, 1.15], legR: [-0.65, 0.05, 0.45], armL: [2.2, -0.3, 0.2], armR: [2.2, -0.3, 0.2], back: [0.12] };
/** A jump by keys: wind up, fly, land, stand. */
const jump = (t: number, from: Pose, to: Pose) => (t < 0.2 ? between(from, crouch, ease(t, 0, 0.17)) : t < 0.5 ? between(crouch, leap, ease(t, 0.2, 0.38)) : t < 0.8 ? between(leap, crouch, ease(t, 0.62, 0.79)) : between(crouch, to, ease(t, 0.82, 1)));

/* Three small worlds that wake as someone lands on them. Behind them a ledger is checked off. */
function* path(): Making {
  const spots: V3[] = [[-3.5, 0.8, 0.7], [0, 1.5, 0.5], [3.5, 2.2, 0.3]], R = 1.64;
  const world = (i: number, side: string, top: string, ...more: THREE.Object3D[]) => { const y = spots[i][1]; return still(spots[i], rod(R - 0.03, R, y - 0.07, side, [0, -y, 0], 56), rod(R + 0.03, R + 0.03, 0.08, top, [0, -0.08, 0], 56), ...more); };
  /** Things all round the front of a step. */
  const round = (n: number, y: number, make: (k: number) => THREE.Object3D[]) => range(n).map((k) => { const a = ((k + 0.5) / n - 0.5) * PI * 1.24; return turn(group([Math.sin(a) * R, y, Math.cos(a) * R], ...make(k)), a); });
  // Temple: a chart that grows like plants
  const tall = [2, 3, 3, 4, 5], beds = tall.flatMap((n, c) => range(n).map((r) => [c, r, n - 1]));
  const plants = many(new THREE.SphereGeometry(0.215, 14, 10), beds.length, (i) => (beds[i][1] === beds[i][2] ? C.gold : i % 2 ? C.pine : "#5f8f63"));
  const campus = world(0, C.mint, "#7fae6e", box(2.6, 0.5, 0.55, BRICK, [-0.05, 0, -0.95]), cube(2.4, 0.03, 0.4, BARK, [-0.05, 0.5, -0.95]), plant(0.7, [1.2, 0, 0.5]), plant(0.55, [-0.75, 0, 1.15]),
    ...range(2).flatMap((l) => round(11, -0.7 + l * 0.3, (k) => [cube(0.35 + noise(k, l) * 0.17, 0.22, 0.05, (k + l) % 3 ? "#9ccbbf" : C.sea)])));
  yield;
  // PwC: an office of files
  const piles = [[-1.2, -0.5, 9], [-0.7, -1, 8], [1.3, 0, 12]].flatMap(([x, z, n]) => range(n).map((r) => [x, z, r, r / n]));
  const files = many(boxShape(0.44, 0.1, 0.34), piles.length, (i) => [C.gold, C.paper, C.teal, C.sand, BRICK][Math.floor(noise(i, 4) * 5)]);
  const office = world(1, C.teal, "#c79a5d", ...range(2).flatMap((l) => round(7, -1.4 + l * 0.65, (k) => [box(0.7, 0.55, 0.06, (k + l) % 4 ? "#7fc4be" : C.mint), cube(0.26, 0.13, 0.03, C.paper, [0, 0.3, 0.03]), cube(0.2, 0.05, 0.08, C.navy, [0, 0.14, 0.03])])),
    box(1.5, 0.1, 0.7, OAK, [0.4, 0.5, -0.8]), box(1.2, 0.5, 0.5, BARK, [0.4, 0, -0.8]), cube(0.5, 0.35, 0.04, C.deep, [0.2, 0.6, -0.9]), pot(0.65, [1.2, 0, 0.7]),
    // A calculator
    turn(group([-1.05, 0, 0.4], box(0.6, 0.85, 0.14, C.navy), cube(0.5, 0.2, 0.05, C.mint, [0, 0.6, 0.06]), ...range(12).map((i) => cube(0.1, 0.07, 0.04, i % 4 > 2 ? C.gold : C.paper, [-0.18 + (i % 4) * 0.12, 0.1 + Math.floor(i / 4) * 0.14, 0.08]))), 0.35, -0.2));
  yield;
  // Ross: a hall that fills with light
  const pane = paint("#7fa9ae", { emissive: GLOW, side: THREE.DoubleSide }), glass = solid(new THREE.CylinderGeometry(1.5, 1.5, 1.8, 24, 1, true, PI - 1.25, 2.5), pane, [0, 1, 0]);
  const hall = world(2, C.gold, C.sand, ...round(10, -2.2, () => [cube(0.2, 2.1, 0.09, C.honey), cube(0.3, 0.14, 0.14, C.honey, [0, 2, 0])]), ...range(6).map((i) => { const a = (i - 2.5) * 0.5; return turn(cube(0.07, 1.97, 0.12, C.paper, [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5]), -a); }),
    ...[0.05, 1, 1.95].map((y) => turn(hoop(1.5, 0.035, C.paper, [0, y, 0], 2.5), 0, PI / 2, -PI / 2 - 1.3)), pot(0.75, [-1.4, 0, 0.25]), pot(0.75, [1.4, 0, 0.25]));
  yield;
  const pals = yield* each([C.teal, BRICK], (c, i) => { const h = who(3 + i * 2, c, 1.05); h.position.set(i * 1.5 - 0.75, 0, -0.75); return h; });
  yield;
  const beams = [-0.62, 0.62].map((x) => beam([x, 1.75, -1.15], [x * 1.2, 0, 0.75], 0.5, GLOW, 0.4, 0.2));
  const signs = ["Temple", "PwC", "Ross"].map((n, i) => flat(sign(n, 0.78, i > 1 ? C.gold : C.navy, i > 1 ? C.navy : C.paper), [spots[i][0], 0.22 + i * 0.44, spots[i][2] + R + 0.05]));

  /* The ledger shows a clean page, the same page checked off and a chart. */
  const W = 2.9, H = 3.5, line = (r: number) => 2.57 - r * 0.44;
  const ink = print(sheet(W * 3, H, (c) => {
    range(2).forEach((k) => {
      const x = k * W;
      bar(c, C.navy, x, 0.2, W, 0.4); bar(c, C.gold, x + 0.24, 0.35, 1.1, 0.1);
      range(6).forEach((r) => {
        const y = H - line(r);
        bar(c, C.mint, x + 0.16, y + 0.2, W - 0.32, 0.03); bar(c, C.navy, x + 0.24, y - 0.05, 0.6 + noise(r) * 0.6, 0.1); bar(c, C.teal, x + 1.6, y - 0.05, 0.2 + noise(r, 4) * 0.4, 0.1);
        c.lineWidth = 0.03; c.strokeStyle = C.navy; c.strokeRect(x + 2.4, y - 0.13, 0.26, 0.26);
        if (k) { c.lineWidth = 0.09; c.strokeStyle = BRICK; c.stroke(new Path2D(`M${x + 2.37} ${y - 0.03}l.13 .15 .25 -.34`)); }
      });
    });
    range(6).forEach((i) => { const h = 0.4 + noise(i, 9) * 0.3 + i * 0.14; bar(c, i % 2 ? C.teal : C.gold, W * 2 + 0.34 + i * 0.38, 1.95 - h, 0.26, h); bar(c, C.navy, W * 2 + 0.24, 1.95, 2.4, 0.06); bar(c, C.mint, W * 2 + 0.24, 2.2 + i * 0.2, 1 + noise(i, 3) * 1.3, 0.08); });
  }));
  yield;
  const pages = [2, 0, 1].map((k) => { const m = leaf(W, H, ink, [k / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]); m.position.set(k > 1 ? -W : 0, H / 2, k === 1 ? 0.05 : 0.02); return m; }), page = pages[2];
  const ticks = many(cut(polygon([[0, 0], [0.12, -0.15], [0.4, 0.2], [0.12, -0.05]]), 0.02, BRICK).geometry, 6, BRICK);
  const pen = turn(still([0, 0, 0], rod(0.045, 0.008, 0.26, C.gold), rod(0.12, 0.05, 1.3, C.teal, [0, 0.26, 0]), rod(0.12, 0.12, 0.08, C.gold, [0, 1.5, 0]), rod(0.07, 0.11, 0.5, C.teal, [0, 1.6, 0])), 0, 0.75, -0.6);
  yield;
  const book = turn(group([-1.05, 2.2, -2.5], still([0, 0, 0], ...[-1.5, 1.5].flatMap((x) => [box(3.1, H + 0.24, 0.09, C.navy, [x, -0.12, -0.25]), cube(3, H + 0.02, 0.15, C.sand, [x, -0.01, -0.12]), turn(box(0.16, 5.6, 0.12, OAK, [x * 1.5, -2.2, -0.4]), 0, 0, x * 0.04)]), box(5.6, 0.14, 0.5, OAK, [0, -0.28, -0.08])), ...pages, ticks, pen), 0, -0.17);

  const hero = lead(1.36);
  yield;
  // The move west in a removal van
  const van = still([0, 0.22, 3], box(0.8, 0.6, 0.45, C.paper, [-0.17, 0.12, 0]), box(0.35, 0.4, 0.45, BRICK, [0.4, 0.12, 0], 0.07), cube(0.3, 0.15, 0.5, "#cfe6e2", [0.45, 0.35, 0]), cube(0.6, 0.1, 0.5, C.teal, [-0.2, 0.3, 0]), ...[-0.3, 0.35].map((x) => turn(rod(0.11, 0.11, 0.5, TYRE, [x, 0.11, -0.24]), 0, PI / 2)));
  const street = still([0, 0, 0], ground(10.7, 7.2, "#7fc4be"), cube(9.7, 0.02, 0.6, C.deep, [0, 0.2, 3]), ...range(11).map((i) => cube(0.4, 0.012, 0.05, C.sand, [-4.5 + i * 0.9, 0.22, 3])), oak(1.05, [-4.8, 0.2, -2.3]), oak(1.05, [4.6, 0.2, -2.3]), plant(0.8, [-1.9, 0.2, 1.7]), plant(0.8, [1.8, 0.2, 1.8]));
  yield;
  const hop = (h: number, u: number, o: THREE.Object3D) => { const [a, b] = [spots[h], spots[h + 1]]; o.position.set(mix(a[0], b[0], u) + 0.2, mix(a[1], b[1], u) + 5.4 * u * (1 - u), mix(a[2], b[2], u) + 0.65); };
  // A gold line follows each jump.
  const lines = [0, 1].map((h) => cord(range(6).map((i): V3 => { hop(h, i / 5, hero); const { x, y, z } = hero.position; return [x, y, z]; }), 0.03, C.gold));
  yield;
  const jumps = [0.2, 0.5], ends: Pose[] = [poses.stand, poses.hips, poses.wave];
  let last = -1;
  const root = group([0, 0, 0], enter(street, "ground"), van, group([0, 0, 0], campus, office, hall, group(spots[0], turn(group([-0.95, 0, 0.35], bench(OAK, 0.9)), 0.85), plants), group(spots[1], files), group(spots[2], glass, ...pals, ...beams)), group([0, 0, 0], ...signs), book, enter(hero, "drop", 0.3), ...lines);
  yield;
  return {
    root,
    views: [{ eye: [-8, 7, 21], at: [-0.15, 2.7, 0] }, { eye: [4, 7, 22], at: [0.05, 2.9, 0] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-11, -5, p), mix(11, 17, p), 11];
      const j = p < 0.45 ? 0 : 1, t = clamp((p - jumps[j]) / 0.17), woke = [ease(p, -0.12, 0.2), ease(p, 0.33, 0.48), ease(p, 0.62, 0.76)], w = Math.sin(time * 3);
      hop(j, clamp((t - 0.24) / 0.54), hero);
      hero.rotation.y = (ease(t, 0, 0.2) - ease(t, 0.78, 1)) * 1.05;
      hero.pose(t > 0 && t < 1 ? jump(t, ends[j], ends[j + 1]) : { ...ends[j + t], back: [w * 0.02] });
      pals.forEach((h, i) => h.pose(between(poses.relaxed, joy(i ? w : -w), ease(p, 0.66 + i * 0.03, 0.74))));
      beams.forEach((b) => b.power(woke[2]));
      if (p === last) return false;
      last = p;
      lines.forEach((l, i) => l.grow((p - jumps[i] - 0.05) / 0.09));
      pane.emissiveIntensity = woke[2] * 0.85;
      van.position.x = mix(-1.8, 4.3, ease(p, 0.48, 0.74));
      plants.place((o, i) => { const [c, r] = beds[i], s = ease(clamp(woke[0] * 1.9 - c * 0.12 - r * 0.13)); o.position.set(-0.98 + c * 0.47, 0.72 + r * 0.37 * (0.5 + 0.5 * s), -0.95); o.scale.setScalar(s); });
      files.place((o, i) => { const [x, z, r, k] = piles[i], q = clamp(woke[1] * 1.8 - k * 0.8); o.position.set(x + noise(i, 2) * 0.09, r * 0.105 * mix(0.35, 1, q) + (1 - q) * q * 0.8, z); o.rotation.y = noise(i) * 0.5 + x; });
      // A page turns with each jump and takes its ticks along.
      const u = ease(p, jumps[j] + 0.035, jumps[j] + 0.15), bend = Math.sin(u * PI), k = p > 0.535 ? 2 : p > 0.235 ? 1 : 0, start = 0.02 + k * 0.33, gap = 0.03 - k * 0.0075;
      page.visible = u > 0 && u < 1; page.rotation.y = -u * PI - bend * 0.25; page.curl(-bend * 1.5);
      const done = clamp((p - start) / gap, 0, 6), r = Math.min(5, Math.floor(done)), g = clamp((done - r) / 0.6), next = ease(done - r, 0.6, 1) * (r < 5 ? 1 : 0), away = (k ? 1 - ease(p, start - 0.03, start) : 0) + ease(p, start + gap * 5.6, start + gap * 6 + 0.02);
      ticks.place((o, i) => { o.position.set(2.37, line(i), 0.04); o.scale.setScalar(i < r ? 1 : i > r ? 0 : g); });
      // The pen goes from tick to tick and keeps clear while a page turns.
      pen.position.set(mix(2.37 + g * 0.4 * (1 - next), 3.15, away), mix(line(r) + Math.abs(g - 0.3) * 0.5 - 0.15 - next * 0.64, 2.55, away), 0.09 + Math.sin(next * PI) * 0.18 + away * 0.3);
      return true;
    },
  };
}

/* A design studio. Twelve loose notes sort themselves into three ideas and a string ties each to something on the table. */
function* ross(): Making {
  const S = 1.2, F = -2.02, T = 1.06, Z = 2.05;
  // Four about technology, four about questions and four about ventures
  const icons = ["M4 2v8h4V2H4", "M4 4 2 6l2 2M8 4l2 2-2 2M7 3 5 9", "M2 5q4-4 8 0M4 7q2-2 4 0M6 9v.1", "M3 3v.1M9 3v.1M3 3l3 6 3-6", "M2 3h8v5H5l-2 2V8H2z", "M4 6v3h4V6M6 3l4 2-4 2-4-2z", "M2 4h8M2 6h6M2 8h4", "M2 3h5v3H4L2 8zM6 7h4v3H6z", "M4 6 3 9M8 6l1 3M6 2q3 3 1 7H5q-2-4 1-7z", "M3 9V7M6 9V5M9 9V3", "M6 3a2 2 0 1 0 .1 0M5 9h2", "M3 8l6-4M6 4h3v3"];
  const ink = print(sheet(S * 4, S * 3, (c) => icons.forEach((d, i) => {
    const x = (i % 4) * S, y = Math.floor(i / 4) * S, way = new Path2D(d);
    bar(c, [C.gold, C.teal, C.paper][Math.floor(i / 4)], x, y, S, S); bar(c, "#0a365818", x, y, 0.15, S);
    // Notes hang from their left edge, so the pictures lie on their side.
    c.save(); c.translate(x, y + S); c.rotate(-PI / 2); c.scale(0.1, 0.1); c.lineWidth = 0.85; c.strokeStyle = c.fillStyle = C.navy; c.stroke(way); if (d.endsWith("z")) c.fill(way); c.restore();
  })));
  const notes = icons.map((_, i) => { const [u, v] = [(i % 4) / 4, 1 - Math.floor(i / 4 + 1) / 3]; return leaf(S, S, ink, [u, v, 1 / 4, 1 / 3], [u + 0.05, v + 0.02, 0.01, 0.01]); });
  yield;
  const board = still([0, 0, 0], cube(9.3, 4.2, 0.16, C.navy, [0, 1.3, -2.1]), ...[1.2, 5.5].map((y) => box(9.5, 0.14, 0.26, OAK, [0, y, -2.1])), ...[-4.7, 4.7].flatMap((x) => [box(0.16, 5.7, 0.26, OAK, [x, 0.2, -2.1]), box(0.2, 0.12, 1.5, OAK, [x, 0.2, -2])]), ...range(3).map((k) => orb(0.09, BRICK, [k * 3.1 - 3.1, 5.4, F + 0.05])),
    // Early drafts in a bin and a plant
    ground(10.9, 6.9, C.honey), ...range(9).map((i) => cube(10.3, 0.01, 0.02, "#d3ab62", [0, 0.2, -2.9 + i * 0.7])), rod(0.3, 0.24, 0.55, C.teal, [-4.5, 0.2, 2.5]), ...[[-4.5, 0.85, 2.5], [-3.8, 0.35, 2.8], [-3.2, 0.3, 2.4]].map((at) => solid(gem(0.15), C.paper, at as V3)), pot(1.6, [-5, 0.2, -1.5]));
  yield;
  const top = still([1.6, T, Z], box(4.9, 0.09, 1.3, C.paper, [0, -0.09, 0]), ...[-2.2, 2.2].flatMap((x) => [-0.5, 0.5].map((z) => cube(0.09, 0.8, 0.09, OAK, [x, -0.85, z]))), cube(1.2, 0.018, 0.85, C.pine, [0.7, 0, 0.06]), rod(0.4, 0.4, 0.05, C.navy, [1.7, 0, 0]), rod(0.05, 0.05, 0.5, BARK, [0.9, -0.85, -1.3]), rod(0.3, 0.3, 0.07, OAK, [0.9, -0.4, -1.3]));
  // Something for each idea: an app, two speech bubbles and a rocket
  const app = turn(group([-0.2, T, Z], box(0.65, 1.05, 0.07, C.navy, [0, 0, -0.05]), flat(sheet(0.5, 0.9, (c) => { bar(c, C.gold, 0, 0, 0.5, 0.22); range(3).forEach((i) => bar(c, [C.teal, C.navy, BRICK][i], 0.08, 0.35 + i * 0.18, 0.35 - i * 0.08, 0.09)); }, [0, 0, 0], C.mint), [0, 0.08, -0.03])), 0.2);
  const talk = [C.teal, C.gold].map((c, i) => still([0.7 + i * 0.6, T, Z + i * 0.2], cube(0.03, 0.4, 0.03, OAK), cube(0.24, 0.07, 0.2, OAK), box(0.75, 0.45, 0.07, c, [0, 0.4, 0]), turn(cube(0.15, 0.15, 0.05, c, [0.2, 0.3, 0]), 0, 0, PI / 4), ...range(3).map((k) => orb(0.045, C.navy, [k * 0.17 - 0.17, 0.65, 0.03]))));
  yield;
  const rocket = still([0, 0, 0], rod(0.001, 0.2, 0.35, BRICK, [0, 0.7, 0]), rod(0.2, 0.24, 0.6, C.paper, [0, 0.12, 0]), rod(0.21, 0.21, 0.07, C.gold, [0, 0.5, 0]), rod(0.14, 0.2, 0.1, C.navy), orb(0.09, C.teal, [0, 0.4, 0.17]), ...range(4).map((i) => turn(cut(polygon([[0.17, 0.4], [0.4, 0.02], [0.4, -0.12], [0.19, 0.1]]), 0.03, BRICK, [0, 0, 0], 0), (i * PI) / 2 + 0.4)));
  const trail = cord([[3.2, 1.1, Z], [3.3, 2.4, Z], [4.5, 4, 1], [4.2, 5.2, 0], [3.3, 6.2, 0]], 0.028, C.gold), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
  yield;
  const strings = [-0.2, 0.72, 2.95].map((x, k) => cord([[k * 3.05 - 3.05, 5.38, F + 0.05], [k * 3 - 3, 2.6, -1.6], [x, 1.8, 0.4], [x, k < 2 ? 2 : 1.12, Z - 0.1]], 0.022, BRICK));
  const crew = yield* each([() => who(2, C.teal, 1.62), () => lead(1.6), () => who(9, C.pine, 1.68), () => roller(C.gold, wood(5), C.navy, 1.5, look(7)), () => who(10, BRICK, 1.5)], (make) => make());
  yield;
  [[-4.3, 0.1, 2.5], [-2.75, 1.1, 0.75], [4.55, 0.1, -2.35], [-1.75, Z, 0], [2.45, 0.8, -0.1]].forEach(([x, z, y], i) => { crew[i].position.set(x, i === 4 ? 0.36 : 0.2, z); crew[i].rotation.y = y; });
  let last = -1;
  const root = group([0, 0, 0], enter(board, "ground"), group([0, 0, 0], ...notes), group([0, 0, 0], top, app, ...talk), group([0, 0, 0], rocket, trail, ...strings), group([0, 0, 0], ...crew));
  yield;
  return {
    root,
    views: [{ eye: [-8, 7, 21], at: [0, 2.9, 0] }, { eye: [4, 6, 22], at: [0.1, 3, 0] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-11, -5, p), mix(11, 17, p), 11];
      const fly = ease(p, 0.63, 0.78), glad = ease(p, 0.68, 0.78), work = Math.sin(clamp((p - 0.1) / 0.45) * PI * 6) * 0.2;
      if (p !== last || glad) crew.forEach((h, i) => { const w = joy(Math.sin(time * 2.6 + i * 2)), busy: Pose = { armL: [1 + work, 0.05, 0.75, 0.3], armR: [1 - work, 0.05, 0.75, 0.3], head: [0.2], back: [0.08] }; h.pose(i > 2 ? between(seated(busy), seated(w), glad) : between([poses.point, poses.show, poses.point][i], w, glad)); });
      // Out into the room in three layers, then onto the board one from each idea in turn.
      if (p !== last || p < 0.6) notes.forEach((n, i) => {
        const kind = Math.floor(i / 4), k = i % 4, order = k * 3 + kind, m = (i * 5) % 12, layer = m % 3, start = 0.16 + order * 0.023;
        const a = ease(p, 0.01 + order * 0.007, 0.14 + order * 0.007), b = ease(p, start, start + 0.18), air = a * (1 - b), drift = Math.sin(time * 1.3 + i * 1.7) * air, go = (from: number, out: number, to: number) => mix(mix(from, out, a), to, b);
        n.position.set(go(-3.9 + (m % 6) * 1.55, -3.7 + (Math.floor(m / 3) + layer * 0.28) * 2.05, kind * 3.05 - 3.05 + (k % 2 ? 0.66 : -0.66)), go(5.2 - Math.floor(m / 6) * 1.5 - noise(i, 8) * 0.3, 6.1 - layer * 1.2, 5.2 - Math.floor(k / 2) * 1.34) + drift * 0.06, go(F, -0.7 + layer * 0.75, F) + Math.sin(b * PI) * 0.3);
        n.rotation.set(air * -0.35 + drift * 0.08, air * (noise(i) - 0.5) * 1.2, go((noise(i, 5) - 0.5) * 1.1, (noise(i, 2) - 0.5) * 1.6, 0) - PI / 2);
        n.curl(0.2 + air * (1.1 + noise(i, 7) * 0.7) + drift * 0.2);
      });
      if (p === last) return p < 0.6;
      last = p;
      // Each idea gets a string down to the table when its last note lands.
      strings.forEach((s, k) => s.grow(ease(p, 0.53 + k * 0.03, 0.63 + k * 0.03)));
      app.rotation.x = ease(p, 0.58, 0.65) - 1;
      talk.forEach((b, i) => { b.rotation.x = ease(p, 0.61 + i * 0.03, 0.67 + i * 0.03) * 1.3 - 1.3; });
      trail.grow(fly); trail.curve.getPoint(fly, rocket.position); trail.curve.getTangent(fly, way); rocket.quaternion.setFromUnitVectors(up, way.lerp(up, 0.35).normalize());
      return true;
    },
  };
}

/* Two halves click into one circle. A ring rolls in for each year with something from it on board, and more people join. */
function* blda(): Making {
  const Y = 4.72, R = 1.82;
  // The halves share one wavy edge, so they fit like a puzzle.
  const halves = yield* each([-1, 1], (s, i) => group([0, Y, 0], cut((o) => { o.moveTo(0, -R); o.absarc(0, -1.12, 0.24, -PI / 2, PI / 2); o.absarc(0, 1.12, 0.24, -PI / 2, PI / 2, true); o.absarc(0, 0, R, PI / 2, PI * (i ? -0.5 : 1.5), !!i); }, 0.5, i ? C.gold : C.navy), flat(sign(i ? "UBLDA" : "BLDA", 0.76, i ? C.navy : C.paper, i ? C.gold : C.navy), [s * 0.92, -0.38, 0.25])));
  yield;
  // Each ring is a flat hoop with its own trim. What rides on it stays upright.
  const wide = [2.3, 2.78, 3.26, 3.74], bands = wide.map((r, i) => {
    const w = 0.16, n = 12 + i * 4;
    return still([0, 0, 0], turn(solid(new THREE.LatheGeometry(range(8).map((k) => new THREE.Vector2(r + (k > 0 && k < 5 ? w : -w), k > 2 && k < 7 ? w : -w)), 80), [C.teal, C.paper, C.pine, C.gold][i]), 0, PI / 2), ...range(n).map((k) => turn(cube(i % 2 ? 0.2 : 0.09, 0.09, 0.05, [C.paper, C.gold, C.mint, C.navy][i], [Math.cos((k / n) * PI * 2) * r, Math.sin((k / n) * PI * 2) * r, 0.17]), 0, 0, (k / n) * PI * 2 + PI / 2)));
  });
  yield;
  const load = yield* each([
    () => range(3).map((i) => group([i * 0.33 - 0.33, 0, 0], person([C.navy, C.gold, C.pine][i], wood(i + 3), 0.57, { ...look(i + 2), pose: "hips" }))),
    () => [box(0.4, 0.16, 0.3, C.navy), rod(0.035, 0.12, 0.2, C.gold, [0, 0.16, 0]), rod(0.25, 0.07, 0.35, C.gold, [0, 0.35, 0]), hoop(0.24, 0.025, C.gold, [0, 0.55, 0])],
    () => [cube(0.8, 0.13, 0.4, C.honey, [-0.18, 0, 0]), cut(polygon([[0, 0], [0.4, 0], [0, 0.13]]), 0.4, C.gold, [0.22, 0, 0], 0), cube(0.8, 0.6, 0.04, C.navy, [-0.18, 0.13, -0.2]), cube(0.4, 0.05, 0.02, C.paper, [-0.18, 0.55, -0.17]), group([-0.3, 0.13, 0], person(BRICK, wood(4), 0.4, { ...look(5), pose: "talk" }))],
    () => [box(1, 0.7, 0.07, C.deep, [0, 0.1, -0.05]), cube(0.9, 0.55, 0.02, C.sea, [0, 0.18, -0.01]), orb(0.12, "#2a1a12", [0, 0.55, 0.02]), orb(0.12, wood(7), [0, 0.5, 0.05]), orb(0.2, C.navy, [0, 0.2, 0]), cube(0.95, 0.1, 0.4, C.deep)],
  ], (things, i) => still([0, 0, 0], box(1.2, 0.3, 0.5, [BRICK, C.navy, C.teal, C.pine][i], [0, -0.32, 0], 0.14), cube(1.3, 0.04, 0.6, C.paper, [0, -0.04, 0]), ...things()));
  const rings = bands.map((b, i) => group([0, 0, 0], b, load[i]));
  // The first three are there from the start of the club. Each year brings more.
  const crowd = yield* each(range(14), (i) => {
    const x = Math.ceil(i / 2) * (i % 2 ? 0.66 : -0.6) + 0.3, z = 2.6 + (i % 3) * 0.7, top = [C.pine, BRICK, C.teal, C.gold, C.navy, C.mint, C.paper][i % 7], wheels = i % 5 === 1;
    return { x, z, wheels, year: i < 3 ? 0 : i < 6 ? 1 : i < 10 ? 2 : 3, h: (wheels ? roller(top, wood(i + 20), C.navy, 1.1, look(i + 3)) : who(i + 20, top, 1)), tall: 1.08 };
  });
  const chief = lead(1.16), paper = size(confetti(110), 1.7);
  chief.position.set(-4.15, 0.2, 2.5);
  yield;
  const floor = still([0, 0, 0], ground(11, 8.4, "#9ccbbf"), ...[-1, 1].map((s) => turn(box(0.26, 5.1, 0.24, C.navy, [s * 1.4, 0.3, -1.4]), 0, 0.16, s * 0.27)), box(1.7, 0.2, 0.2, C.navy, [0, 2.4, -1]), box(4.2, 0.4, 1.7, C.gold, [0, 0.2, -1.3]), turn(rod(0.3, 0.35, 0.5, C.navy, [0, Y, -0.8]), 0, PI / 2), oak(1.4, [4.5, 0.2, -0.9]), oak(1.15, [-5, 0.2, -1.9]), plant(1.2, [3.8, 0.2, -1.7]),
    // The treasurer's table with a cash box and coins
    group([-4.2, 0.2, 3.2], box(1.5, 0.1, 0.8, OAK, [0, 0.6, 0]), box(1.2, 0.6, 0.6, BARK), box(0.5, 0.26, 0.35, BRICK, [-0.35, 0.7, -0.05]), turn(cube(0.5, 0.05, 0.35, BRICK, [-0.35, 1.1, -0.26]), 0, -1.1), ...range(3).map((i) => size(coins(3 + i).translateX(0.12 + i * 0.21).translateY(0.7), 0.3))));
  yield;
  let last = -1;
  const root = group([0, 0, 0], enter(floor, "ground"), enter(group([0, 0, 0], ...halves), "drop", 0.2), ...rings, group([0, 0, 0], chief, ...crowd.map(({ h }) => h)), paper);
  yield;
  return {
    root,
    views: [{ eye: [-8, 7, 23], at: [0, 4.2, 0] }, { eye: [4, 6, 24], at: [0, 4.25, 0] }],
    alive: true,
    update({ p, step, time, on, light }) {
      light.from = [mix(-11, -5, p), mix(11, 17, p), 11];
      const open = 1 - ease(p, 0.02, 0.2), happy = on(3) * ease(p, 0.3, 0.42), came = (i: number) => Math.min(clamp(step - i + 1), clamp((p - 0.17 - i * 0.04) / 0.2));
      halves.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * (open * 1.5 + 0.01), Y + open * 0.25 * s, 0); h.rotation.z = -s * open * 0.5; });
      rings.forEach((g, i) => {
        // It rolls along the front, grows, rises, slips over the others and settles like a coin.
        const t = came(i), r = wide[i], roll = ease(t, 0, 0.5), lock = ease(t, 0.5, 1), s = mix(0.12, 1, ease(t, 0, 0.45)), a = [2.23, 0.91, 4.03, 5.39][i] + (1 - roll) * (3.4 - i * 0.4) + (1 - lock) * 0.55 + Math.sin(time * 0.35 + i) * 0.03 * lock;
        grown(g, t && s);
        g.position.set(mix(-5.1, 0, roll), mix(0.2 + r * s + 0.17 * s, Y, ease(t, 0.42, 0.7)), mix(1.35, 0, ease(t, 0.62, 0.84)));
        g.rotation.y = Math.sin(lock * PI * 3) * (1 - lock) * 0.6;
        bands[i].rotation.z = a; load[i].position.set(Math.cos(a) * (r - 0.58), Math.sin(a) * (r - 0.58) - 0.3, 0.52);
      });
      const now = step + p, stir = now !== last;
      last = now;
      crowd.forEach(({ x, z, wheels, year, h, tall }, i) => {
        if (!stir && !happy) return;
        const t = year ? clamp(came(year) * 1.7 - 0.4 - (i % 4) * 0.08) : 1, side = Math.sign(x), go = (1 - ease(t)) * Math.min(1.4, 5 - Math.abs(x)), w = Math.sin(time * (2.6 + noise(i) * 0.8) + i * 1.9);
        grown(h, tall * ease(clamp(t * 2.5)));
        if (!t) return;
        h.position.set(x + side * go, 0.2 + (wheels ? 0 : Math.max(0, w) * 0.09 * happy), z - go * 0.3); h.rotation.y = (wheels ? -PI / 2 : 0) - x * 0.09 - go * side;
        if (go > 0.01) h[wheels ? "roll" : "walk"](go * (wheels ? -side : 1)); else h.pose(between(wheels ? poses.sit : [poses.relaxed, poses.hips, poses.talk, poses.crossed][i % 4], joy(w), happy));
      });
      const count = Math.sin(time * 1.4) * 0.2;
      chief.pose(between({ armL: [0.75, 0.05, 0.75 + count, 0.3], armR: [0.6, 0.06, 1.1, 0.4], head: [0.25 - count * 0.3] }, joy(Math.sin(time * 2.7)), happy));
      paper.fall(happy > 0.5 ? ((time + 1.9) % 6) / 5 : 0, [0, 2.5, 0.9], 3.6, 1.7);
      return true;
    },
  };
}

/* The first conference with the house lights low. Someone rolls up the ramp and each choice lights one more way to take part. */
function* conference(): Making {
  const F = 0.2, S = 0.7, X = -2.8, DARK = "#0a2c47", wall = (w: number, h: number, x: number, y: number) => cube(w, h, 0.16, "#0e3a5c", [x, y, -3.1]);
  const stage = still([0, 0, 0], box(6.4, S - F, 2.8, OAK, [-0.95, F, -2.1]), cube(6.5, 0.09, 0.05, C.gold, [-0.95, S - 0.13, -0.7]), ...range(6).map((i) => cube(6.3, 0.01, 0.02, BARK, [-0.95, S, -3.1 + i * 0.4])),
    // Ramp and rails
    cut(polygon([[0, 0], [3, 0], [0, S - F]]), 1.1, C.gold, [2.3, F, -1.6], 0), ...[-1.05, -2.2].flatMap((z) => [...range(4).map((i) => cube(0.05, 0.7, 0.05, C.paper, [2.4 + i * 0.85, F + 0.5 - i * 0.14, z])), turn(cube(2.7, 0.05, 0.05, C.paper, [3.7, F + 1, z]), 0, 0, -0.17)]),
    // The wall has a window for the interpreter
    wall(5.5, 1.6, -0.95, S), wall(0.24, 2.6, -3.58, 2.32), wall(3.88, 2.6, -0.14, 2.32), cube(1.5, 2.6, 0.05, C.teal, [X, 2.3, -3.4]), cube(3.5, 1.9, 0.05, DARK, [-0.05, 2.5, -3]),
    ...range(6).map((i) => rod(0.15, 0.15, 4.8, i % 2 ? BRICK : "#9c5840", [(i > 2 ? 1.3 : -4.6) + i * 0.24, F, -3.4 + (i % 2) * 0.08])), box(7.7, 0.24, 1.6, BARK, [-0.95, 4.9, -2.7]), ...[X, -0.4].map((x) => rod(0.13, 0.17, 0.3, TYRE, [x, 4.7, -2])),
    box(0.6, 0.85, 0.35, BARK, [-0.35, S, -1.3]), turn(box(0.8, 0.06, 0.5, OAK, [-0.35, S + 0.85, -1.3]), 0, 0.2), pot(0.9, [2, S, -2.8]), pot(0.9, [-3.9, S, -2.8]));
  yield;
  // Live captions. Words come one at a time and lines move up.
  const ink = paint(C.paper, { emissive: GLOW }), words = many(new THREE.BoxGeometry(1, 0.17, 0.03).translate(0.5, 0, 0), 20, C.paper);
  words.material = ink; words.castShadow = false;
  const speaker = who(3, C.mint, 1.42);
  yield;
  const guest = roller(C.gold, wood(12), C.paper, 1.38, look(8));
  yield;
  speaker.position.set(-0.42, S, -1.85); guest.rotation.order = "ZYX";
  // The interpreter on the stage and once more, close up in the window
  const signer = [1.45, 2.5].map((h) => walker(C.navy, WOODS[2], h, { seed: 3, hair: "bob" }));
  signer[0].position.set(X, S, -1.35); signer[1].position.set(X, 0.86, -3.28); signer[1].scale.z = 0.6;
  const blind = cube(1.5, 1, 0.04, DARK, [X, 2.3, -3.1]);
  const signs = [[0.75, 0.22, 1.5, 0.55], [1.05, 0.5, 1.25, -0.25], [0.55, 0.65, 1.95, -0.55], [0.8, 0.75, 0.9, -0.3], [0.6, 0.2, 1.25, 0.6]];
  yield;
  // The house. Four people clap by waving raised hands.
  const seats = range(12).map((i) => {
    const row = Math.floor(i / 4), x = -2.1 + (i % 4) * 1.25 + (row % 2) * 0.3, top = [C.teal, C.gold, C.mint, BRICK, C.paper][i % 5], wheels = i === 0 || i === 2;
    const one = wheels ? turn(rider(top, wood(i + 41), C.paper, 1.2, look(i)), PI / 2) : i % 3 ? turn(sitter(top, wood(i + 30), 1.2, look(i)), PI) : turn(who(i + 30, top, 1.2), PI);
    one.children[0].castShadow = false; one.position.set(x, F, 0.75 + row);
    return { one, x, row, wheels, glad: !wheels && i % 3 === 0 };
  });
  yield;
  const floor = still([0, 0, 0], ground(10.9, 7.9, "#134a73"), ...seats.filter((s) => !s.wheels).flatMap(({ x, row }) => [cube(0.5, 0.06, 0.5, OAK, [x, 0.5, 0.75 + row]), cube(0.5, 0.29, 0.05, OAK, [x, 0.85, 1 + row]), ...[-0.2, 0.2].map((d) => cube(0.05, 0.9, 0.05, TYRE, [x + d, F, 0.95 + row])), ...[-0.2, 0.2].map((d) => cube(0.05, 0.3, 0.05, TYRE, [x + d, F, 0.5 + row]))]));
  yield;
  // A quiet corner
  const bulb = paint(GLOW, { emissive: "#ffcf70" }), rest = who(22, BRICK, 1.24); rest.position.set(-0.06, 0.03, -0.22); rest.rotation.y = -0.35;
  const corner = group([4.1, F, 2], still([0, 0, 0], rod(1.3, 1.3, 0.03, C.teal, [0, 0, 0.1], 48), rod(1.1, 1.1, 0.045, C.mint, [0, 0, 0.1], 48), ...range(5).map((i) => { const a = -0.35 + i * 0.5; return turn(group([Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3], box(0.7, 1.6, 0.09, C.pine), cube(0.7, 0.05, 0.12, OAK, [0, 1.6, 0]), ...range(4).map((k) => cube(0.025, 1.4, 0.02, "#23705f", [-0.24 + k * 0.16, 0.12, 0.05]))), -a); }),
    pot(1.4, [0.95, 0.03, 0.25]), rod(0.02, 0.03, 1.8, C.deep, [-0.8, 0.03, -0.7])), turn(armchair(C.gold, 1.3).translateY(0.03).translateZ(-0.2), -0.35), solid(new THREE.CylinderGeometry(0.14, 0.3, 0.3, 20), bulb, [-0.8, 1.9, -0.7]), rest);
  yield;
  // A laptop shows the whole stage again in small.
  const twins = [speaker, guest, signer[0]].map((o) => Object.assign(o.clone(), { matrix: o.matrix, matrixAutoUpdate: false })), text = words.clone(); text.instanceMatrix = words.instanceMatrix;
  const small = group([-0.12, 0.17, 0.2], stage.clone(), ...twins, text); small.scale.set(0.262, 0.262, 0.03);
  const lid = group([0, 0.65, -0.3], still([0, 0, 0], box(2.8, 1.7, 0.09, C.paper), cube(2.6, 1.5, 0.02, DARK, [0, 0.11, 0.045])), small);
  const laptop = size(group([-4, F, 2.3], still([0, 0, 0], box(3, 0.08, 1.8, OAK, [0, 0.45, 0.22]), ...[-1.4, 1.4].map((x) => cube(0.09, 0.45, 1.5, BARK, [x, 0, 0.22])), box(2.8, 0.08, 1.15, C.paper, [0, 0.55, 0.24]), ...range(44).map((k) => cube(0.18, 0.018, 0.12, C.navy, [-1.05 + (k % 11) * 0.21, 0.63, -0.16 + Math.floor(k / 11) * 0.15]))), lid), 0.9);
  const spots = [X, -0.4].map((x) => beam([x, 4.68, -1.9], [x, S, -1.5], 0.82, GLOW, 0.45, 0.13)), shine = glows(1, "#ffcf70", 1);
  yield;
  let last = -1;
  const root = group([0, 0, 0], enter(floor, "ground"), enter(stage, "stands", 0.03), group([0, 0, 0], words, speaker, guest), enter(group([0, 0, 0], ...signer, blind), "stands", 0.03), group([0, 0, 0], ...seats.map((s) => s.one)), corner, laptop, ...spots, shine);
  yield;
  return {
    root,
    views: [{ eye: [-8, 7, 21], at: [0, 1.95, 0] }, { eye: [4, 7, 22], at: [0, 2, 0] }],
    alive: true,
    update({ p, step, on, time, light }) {
      const [s1, s2, s3] = [step, step - 1, step - 2].map((s) => clamp(s)), low = ease(p, 0, 0.22), w = Math.sin(time * 1.6);
      // One lamp follows the choice.
      light.sun = mix(0.8, 0.42, low); light.sky = mix(0.85, 0.6, low); light.warm = GLOW; light.from = [-7, 15, 13];
      light.lamp.at = [mix(mix(mix(0.2, -2.6, s1), 3.4, s2), -3.9, s3), 3.3 - s2, s1 + s2 * 2 + s3 - 1.2]; light.lamp.power = 14 * low; light.lamp.color = GLOW;
      const typed = 3003 + time * 2.3, row = Math.floor(typed / 5), slide = ease((typed % 5) / 0.7), long = (n: number, i: number) => 0.28 + noise(n % 17, i + 2) * 0.46;
      words.place((o, i) => { const l = Math.floor(i / 5), k = i % 5; o.position.set(-1.6 + range(k).reduce((n, j) => n + long(row - l, j) + 0.1, 0), 2.95 + (l - 1 + slide) * 0.42, -2.965); const s = l > 2 ? 1 - slide : 1; o.scale.set(long(row - l, k) * (l ? s : ease(clamp((typed % 5) - k))), s, 1); });
      ink.emissiveIntensity = 0.1 + on(0) * 0.6; bulb.emissiveIntensity = 0.35 + on(2) * 0.6;
      spots[0].power(s1 * (0.35 + on(1) * 0.65) * low); spots[1].power(0.55 * low);
      // Up the ramp, across the stage, then round to face the hall
      const x = mix(5, 1.3, ease(p, 0.05, 0.62)), round = ease(p, 0.6, 0.7), hi = ease(p, 0.68, 0.76), talk = Math.sin(time * 1.3) * 0.2;
      guest.position.set(x, mix(S, F, clamp((x - 2.25) / 2.95)), -1.6); guest.rotation.set(0, PI + round * 1.45, -0.168 * ease(x, 5.2, 4.9) * (1 - ease(x, 2.5, 2.1)));
      guest.roll(5 - x, p > 0.05 && p < 0.62 ? 1 : 0); if (hi) guest.pose(between(poses.sit, { ...poses.sit, armL: [0.1, 2.5 + w * 0.12, 0.5, -1.57] }, hi));
      speaker.pose({ armL: [0.8 + talk, 0.4, 1 - talk, -0.25], armR: [0.6 - talk, 0.25, 1.3 + talk, 0.2], head: [0.03 + w * 0.03, 0.04, 0.4 - hi * 0.2] });
      seats.forEach(({ one, glad }, i) => { if (glad && (hi || p !== last)) (one as Mover).pose(between(seated("relaxed"), seated(joy(Math.sin(time * 7 + i))), hi)); });
      const beat = time * 1.55, n = Math.floor(beat), t = ease(beat % 1, 0.1, 0.75), arm = (k: number) => signs[(n * k) % 5].map((v, i) => mix(v, signs[((n + 1) * k) % 5][i], t));
      if (s1) signer.forEach((h) => h.pose({ armL: arm(1), armR: arm(2), head: [0.02, w * 0.07, w * 0.1] }));
      grown(signer[0], s1 * 1.45); signer[1].visible = s1 > 0.01; blind.scale.y = 2.6 * (1 - s1) + 0.001; blind.position.y = 4.9 - blind.scale.y;
      grown(corner, ease(s2)); grown(laptop, ease(s3) * 0.92); lid.rotation.x = mix(PI / 2, -0.16, ease(s3, 0.35, 1));
      if (s2) rest.pose(seated({ armL: [0.45, 0.12, 0.95, 0.75], armR: [0.45, 0.12, 0.95, 0.75], head: [-0.2 + w * 0.02, 0.12], back: [-0.13] }));
      shine.set(0, 3.27, F + 1.95, 1.28, s2 * (0.35 + on(2) * 0.4));
      last = p;
      return true;
    },
  };
}

export const models: Models = { path, ross, blda, conference };
/** Mid-sort, with the notes in the air around the portrait. */
export const backdrop: Backdrop = { key: "ross", p: 0.3, pick: 0, view: { eye: [-0.5, 3.4, 12], at: [-0.4, 3.6, 0] } };
