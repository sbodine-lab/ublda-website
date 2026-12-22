import * as THREE from "three";
import { C, ball, box, clamp, cord, cut, ease, group, hoop, many, noise, paint, person, polygon, range, rider, rod, sheet, size, slab, solid, tree, turn, type Backdrop, type Model, type Models, type V3 } from "./kit";

/* A law school with its door opening, and the test left outside. */
function law(): Model {
  const exam = sheet(2.6, 3.5, (c) => {
    c.strokeStyle = c.fillStyle = C.navy; c.lineWidth = 0.05;
    for (const [x, y] of [[0.75, 0.75], [1.2, 0.75], [0.975, 1.12]]) { c.beginPath(); c.arc(x, y, 0.36, 0, 7); c.stroke(); }
    c.fillRect(1.75, 0.5, 0.5, 0.06); c.fillRect(1.75, 0.75, 0.5, 0.06); c.fillRect(1.75, 1, 0.34, 0.06);
    c.lineWidth = 0.035;
    range(5).forEach((r) => {
      c.fillRect(0.3, 1.79 + r * 0.32, 0.12, 0.05);
      range(5).forEach((k) => { c.beginPath(); c.ellipse(0.75 + k * 0.38, 1.81 + r * 0.32, 0.13, 0.09, 0, 0, 7); c.stroke(); });
    });
  });
  const test = group([-4.1, 0, 3], turn(exam, 0.5, -0.24));
  const pencil = turn(group([-1.6, 0.13, 4.3], rod(0.12, 0.12, 2.2, C.gold, [0, 0, 0], 6), rod(0, 0.12, 0.34, C.sand, [0, 2.2, 0], 6), rod(0.125, 0.125, 0.22, C.teal, [0, -0.22, 0], 6)), 0, 0, -1.57);
  pencil.rotation.set(Math.PI / 2, 0, -1.2);

  const wall = cut((s) => {
    polygon([[-3.4, 0], [3.4, 0], [3.4, 4.1], [-3.4, 4.1]])(s);
    const door = new THREE.Path();
    door.moveTo(-0.85, 0); door.lineTo(-0.85, 2.1); door.absarc(0, 2.1, 0.85, Math.PI, 0, true); door.lineTo(0.85, 0);
    s.holes.push(door);
  }, 0.5, C.paper, [0, 0.72, -1.4], 0.01);
  const leaf = cut((s) => { s.moveTo(0, 0); s.lineTo(0, 2.1); s.absarc(0.83, 2.1, 0.83, Math.PI, 0, true); s.lineTo(1.66, 0); s.closePath(); }, 0.1, C.teal, [-0.83, 0.72, -1.2], 0.01);
  leaf.add(ball(0.07, C.gold, [1.4, 1.35, 0.12]));
  const glow = paint(C.sand, { emissive: "#ffe9b8", emissiveIntensity: 0.55 });
  const light = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: "#fff3cf", transparent: true, depthWrite: false }));
  const fan = new THREE.BufferGeometry();
  fan.setAttribute("position", new THREE.Float32BufferAttribute([-0.8, 0, 0, 0.8, 0, 0, 2.7, 0, 6.4, -2.7, 0, 6.4], 3));
  fan.setAttribute("color", new THREE.Float32BufferAttribute([1, 1, 1, 0.95, 1, 1, 1, 0.95, 1, 1, 1, 0, 1, 1, 1, 0], 4));
  fan.setIndex([0, 2, 1, 0, 3, 2]);
  light.geometry = fan; light.material.vertexColors = true; light.material.side = THREE.DoubleSide;
  light.position.set(0, 0.03, 0.9);
  const hall = group([0.9, 0, -0.6],
    slab(8.6, 5.4, C.olive, [0, 0, -0.4], 0.24), slab(7.8, 4.4, C.honey, [0, 0.24, -0.5], 0.24), slab(7.2, 3.6, C.paper, [0, 0.48, -0.6], 0.24),
    wall, box(2, 3.2, 0.1, glow, [0, 0.72, -1.72], 0), leaf,
    ...[-2.9, -1.55, 1.55, 2.9].map((x) => group([x, 0.72, 0.4], box(0.72, 0.16, 0.72, C.paper), rod(0.21, 0.26, 3.5, C.paper, [0, 0.16, 0]), box(0.7, 0.2, 0.7, C.paper, [0, 3.64, 0]))),
    box(7.3, 0.5, 2.5, C.navy, [0, 4.56, -0.5]), cut(polygon([[-3.9, 0], [3.9, 0], [0, 1.5]]), 2.4, C.navy, [0, 5.06, -0.5]),
    cut(polygon([[-2.9, 0], [2.9, 0], [0, 1.1]]), 0.1, C.teal, [0, 5.2, 0.76]));
  return {
    root: group([0, 0, 0], hall, light, test, pencil, group([6, 0, -0.6], tree(C.pine, 1.7)), group([-4.7, 0, -1.8], tree(C.teal, 2)), group([5.6, 0, 1.7], tree(C.teal, 1.2))),
    views: [{ eye: [-11, 7.5, 22], at: [0.2, 2.7, 0] }, { eye: [2.5, 4.4, 19], at: [0.4, 2.7, 0] }],
    update({ p }: { p: number }) {
      const open = ease(p, 0.15, 0.75);
      leaf.rotation.y = -open * 1.75;
      light.position.x = 0.9; light.scale.set(1, 1, Math.max(0.01, open)); light.material.opacity = open;
    },
  };
}

/* A city bus whose lift carries a rider up to the door. */
function buses(): Model {
  const rail = (z: number) => box(0.06, 1.1, 0.06, C.gold, [0.62, 0.1, z], 0.02);
  const lift = group([4.05, 0, 0.4], box(1.5, 0.1, 1.3, C.gold), rail(0.58), rail(-0.58), box(0.06, 0.06, 1.2, C.gold, [0.62, 1.15, 0], 0.02), turn(size(group([0, 0.1, 0], rider(C.pine, C.sand, C.navy)), 1.12), Math.PI));
  const wheel = (x: number, z: number) => group([x, 0.56, z], turn(solid(new THREE.CylinderGeometry(0.56, 0.56, 0.34, 36), C.deep), 0, Math.PI / 2), turn(solid(new THREE.CylinderGeometry(0.26, 0.26, 0.38, 28), C.mint), 0, Math.PI / 2));
  const bus = group([-0.5, 0, 0.4],
    box(7.6, 2.75, 2.1, C.paper, [-0.6, 0.55, 0], 0.22), box(7.64, 0.3, 2.14, C.gold, [-0.6, 1.3, 0], 0.05), box(5, 0.3, 1.5, C.mint, [-1, 3.26, 0], 0.1),
    ...range(5).map((i) => box(1.14, 1.05, 2.16, C.navy, [-3.55 + i * 1.28, 1.82, 0], 0.06)),
    box(0.1, 1.35, 1.8, C.navy, [-4.4, 1.6, 0], 0.03), box(0.1, 2.3, 1.36, C.deep, [3.18, 0.72, 0], 0.03),
    ...[0.72, -0.72].map((z) => ball(0.13, C.sand, [-4.4, 1, z])),
    ...[-2.9, 1.7].flatMap((x) => [wheel(x, 0.98), wheel(x, -0.98)]));
  const windows = (w: number, h: number, seed: number) => (c: CanvasRenderingContext2D) => {
    for (let y = 0.3; y < h - 0.4; y += 0.55) for (let x = 0.22; x < w - 0.3; x += 0.44) {
      c.fillStyle = noise(x * 9 + y * 5, seed) > 0.62 ? C.sand : C.teal; c.fillRect(x, y, 0.24, 0.32);
    }
  };
  const block = (x: number, z: number, w: number, h: number, color: string, i: number) => group([x, 0, z], box(w, h, 1.5, color, [0, 0, -0.76], 0.02), sheet(w - 0.02, h - 0.02, windows(w, h, i), [0, 0.01, 0], color));
  return {
    root: group([0, 0, 0], slab(12.6, 2.5, C.navy, [0, 0, 0.6], 0.06), ...range(7).map((i) => box(0.9, 0.02, 0.09, C.sand, [-5.4 + i * 1.8, 0.06, 1.62], 0)),
      slab(12.6, 1.4, C.paper, [0, 0, -1.7], 0.16),
      block(-5, -3, 1.9, 4.4, C.pine, 1), block(-2.9, -3.3, 1.8, 6.2, C.navy, 2), block(-0.8, -3, 1.9, 3.6, C.mint, 3), block(1.5, -3.4, 2.1, 7, C.pine, 4), block(3.6, -3, 1.7, 4.6, C.navy, 5), block(5.5, -3.2, 1.6, 3.2, C.mint, 6),
      bus, lift, group([-5.8, 0.16, -1.6], tree(C.pine, 1.1)), group([5.9, 0.16, -1.6], tree(C.pine, 1.2))),
    views: [{ eye: [15, 6, 20], at: [1.2, 2.2, 0] }, { eye: [8, 5, 23], at: [0.5, 2.4, 0] }],
    update({ p }: { p: number }) { lift.position.y = 0.06 + ease(p, 0.2, 0.8) * 0.62; },
  };
}

/* Michigan Stadium. Rows climb outwards from a field below. */
type Round = { at: (share: number) => readonly [number, number]; ring: (readonly [number, number])[] };
const rounds = new Map<string, Round>();
const round = (rx: number, rz: number, n = 200): Round => {
  const key = [rx, rz, n].join(), made = rounds.get(key);
  if (made) return made;
  const pow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / 3.1);
  const edge = range(1441).map((i) => { const t = (i / 1440) * Math.PI * 2 - Math.PI / 2; return [rx * pow(Math.cos(t)), rz * pow(Math.sin(t))] as const; });
  const far = [0];
  for (let i = 1; i < edge.length; i++) far.push(far[i - 1] + Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]));
  const at = (share: number) => {
    const goal = (((share % 1) + 1) % 1) * far[1440];
    let low = 0, high = 1440;
    while (low < high) { const mid = (low + high) >> 1; if (far[mid] >= goal) high = mid; else low = mid + 1; }
    return edge[low];
  };
  const it = { at, ring: range(n + 1).map((i) => at((i % n) / n)) };
  rounds.set(key, it);
  return it;
};
const ROWS = 15, X0 = 2.05, Z0 = 3.15, STEP = 0.19, RISE = 0.088;
const rowAt = (r: number) => ({ x: X0 + r * STEP, z: Z0 + r * STEP, y: 0.2 + r * RISE });
function stadium(): Model {
  const stand = (r: number) => {
    const { x, z, y } = rowAt(r);
    const [inner, outer] = [round(x, z).ring, round(x + STEP, z + STEP).ring];
    const pos: number[] = [];
    const quad = (a: V3, b: V3, c: V3, d: V3) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    inner.slice(0, -1).forEach((_, i) => {
      const [a, b, c, d] = [inner[i], inner[i + 1], outer[i + 1], outer[i]];
      quad([a[0], y - RISE - (r ? 0 : 0.2), a[1]], [b[0], y - RISE - (r ? 0 : 0.2), b[1]], [b[0], y, b[1]], [a[0], y, a[1]]);
      quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return solid(g, paint(r % 5 === 4 ? C.teal : "#134a73", { side: THREE.DoubleSide }));
  };
  const rim = rowAt(ROWS);
  const outside = (s: THREE.Shape, x: number, z: number) => round(x, z).ring.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  const wall = cut((s) => {
    outside(s, rim.x + 0.34, rim.z + 0.34);
    const hole = new THREE.Path(); round(rim.x - 0.02, rim.z - 0.02).ring.forEach(([a, b], i) => (i ? hole.lineTo(a, b) : hole.moveTo(a, b))); s.holes.push(hole);
  }, rim.y + 0.1, "#c9a27a", [0, (rim.y + 0.1) / 2, 0], 0.02);
  wall.rotation.x = Math.PI / 2;
  const turf = box(4.5, 0.05, 6.8, "#6f7d3a", [0, 0, 0], 0);
  const field = sheet(3.5, 6, (c) => {
    c.fillStyle = "#6f7d3a"; c.fillRect(0, 0, 3.5, 6); c.fillStyle = "#7f8d45"; range(5).forEach((i) => c.fillRect(0.5, 0.6 + i * 0.96, 2.5, 0.48));
    c.fillStyle = C.navy; c.fillRect(0.5, 0.12, 2.5, 0.48); c.fillRect(0.5, 5.4, 2.5, 0.48);
    c.strokeStyle = C.paper; c.lineWidth = 0.035; c.strokeRect(0.5, 0.12, 2.5, 5.76);
    range(11).forEach((i) => { c.beginPath(); c.moveTo(0.5, 0.6 + i * 0.48); c.lineTo(3, 0.6 + i * 0.48); c.stroke(); });
  }, [0, 0.06, 3], "#6f7d3a");
  field.rotation.x = -Math.PI / 2;
  // Press box and stands of suites, on the two long sides
  const tower = (x: number) => group([x, 0, 0], box(0.75, 3.5, 6.4, C.navy, [0, 0, 0], 0.05), ...range(3).map((i) => box(0.79, 0.3, 6, C.sand, [0, 1.95 + i * 0.48, 0], 0.01)), box(0.95, 0.14, 6.7, C.paper, [0, 3.5, 0]));
  // One marker for each pair of accessible seats, by section and season
  const seats: { x: number; y: number; z: number; from: number; order: number }[] = [];
  const add = (from: number, n: number, a: number, b: number, r: number) => {
    const { x, z, y } = rowAt(r), line = round(x + STEP / 2, z + STEP / 2);
    range(n).forEach((i) => { const [sx, sz] = line.at(a + ((b - a) * (i + 0.5)) / n); seats.push({ x: sx, y, z: sz, from, order: i / n }); });
  };
  add(0, 41, -0.09, 0.09, 9); add(0, 40, 0.41, 0.59, 9);
  add(1, 48, 0.14, 0.36, 6); add(1, 48, 0.14, 0.36, 7);
  add(2, 56, 0.14, 0.36, 11); add(2, 24, 0.86, 0.905, 9);
  add(2, 36, 0.65, 0.85, 7); add(2, 36, 0.65, 0.85, 11);
  const dots = many(new THREE.SphereGeometry(0.072, 14, 10), seats.length, C.gold);
  (dots.material as THREE.MeshStandardMaterial).emissive.set("#ff9d1a"); (dots.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3;
  let last = -1;
  const all = group([0, 0, 0], ...range(ROWS).map(stand), wall, turf, field, dots, tower(-(rim.x + 0.6)), tower(rim.x + 0.6));
  all.userData.first = true;
  return {
    root: group([0, 0, 0], all, ...range(8).map((i) => group([6.7 + noise(i) * 0.5, 0, -5 + i * 1.5], tree(i % 3 ? C.pine : C.teal, 0.62 + noise(i, 3) * 0.3)))),
    views: [{ eye: [7, 9, 21], at: [0, 0.8, 0.3] }, { eye: [-3, 23.5, 12.5], at: [0, 0.3, 0.2] }],
    update({ step }: { step: number }) {
      if (step === last) return;
      last = step;
      dots.place((o, i) => {
        const s = seats[i], t = s.from ? clamp((step - s.from + 1) * 1.7 - s.order * 0.7) : 1;
        o.position.set(s.x, s.y + 0.07 + (1 - t) * 0.5, s.z); o.scale.setScalar(ease(t));
      });
    },
  };
}

/* One route from the garage to the plane. */
function airport(): Model {
  const route = cord([[-5.6, 0.12, 3.6], [-4, 0.12, 3.6], [-2.6, 0.12, 3.1], [-1, 0.12, 3.1], [0.4, 0.12, 2.9], [1.6, 0.12, 2], [2.4, 0.12, 0.8]], 0.08, C.gold);
  const stops = [[-4.8, 3.6], [-2.6, 3.1], [0.4, 2.9], [2.4, 0.8]].map(([x, z]) => group([x, 0.08, z], rod(0.26, 0.26, 0.1, C.gold), rod(0.12, 0.12, 0.13, C.navy)));
  const wing = (side: number) => cut(polygon([[0, 0], [0.95, 0], [-0.5, 3], [-0.95, 3]]), 0.09, C.paper, [-0.1, 0, side * 0.3]);
  const [left, right] = [wing(1), wing(-1)];
  left.rotation.x = Math.PI / 2; right.rotation.x = -Math.PI / 2;
  const hull = solid(new THREE.CapsuleGeometry(0.5, 4.1, 12, 32), C.paper); hull.rotation.z = Math.PI / 2;
  const jet = group([0, 0, 0], hull, left, right,
    cut(polygon([[0, 0], [0.9, 0], [0, 1.35], [-0.45, 1.35]]), 0.1, C.teal, [-2.2, 0.35, 0]),
    ...[1, -1].map((s) => { const f = cut(polygon([[0, 0], [0.5, 0], [-0.2, 1], [-0.5, 1]]), 0.06, C.teal, [-2.1, 0.12, s * 0.2]); f.rotation.x = (s * Math.PI) / 2; return f; }),
    ...[1, -1].map((s) => turn(solid(new THREE.CapsuleGeometry(0.19, 0.5, 8, 20), C.navy, [0.35, -0.22, s * 1.05]), 0, 0, Math.PI / 2)),
    ...range(9).flatMap((i) => [0.47, -0.47].map((z) => box(0.13, 0.16, 0.06, C.navy, [-1.6 + i * 0.36, 0.08, z], 0.02))),
    box(0.3, 0.16, 0.5, C.navy, [2.22, 0.14, 0], 0.05), box(4.6, 0.09, 1.03, C.gold, [0, -0.13, 0], 0.03));
  const plane = group([0.6, 1, -3.6], jet);
  const roof = cut((s) => { s.moveTo(-3.4, 0); s.quadraticCurveTo(0, 1.7, 3.7, 0.5); s.lineTo(3.7, 0.72); s.quadraticCurveTo(0, 1.95, -3.4, 0.22); s.closePath(); }, 3, C.navy, [2.7, 2.1, 0]);
  return {
    root: group([0, 0, 0], slab(13, 3, C.pine, [0, 0, -3.8], 0.08), slab(13, 2.6, C.navy, [0, 0, 3.4], 0.06), route, ...stops,
      group([2.7, 0, -0.2], box(6.4, 2.35, 2.2, C.teal), ...range(8).map((i) => box(0.1, 2.5, 2.3, C.paper, [-3.15 + i * 0.9, 0, 0], 0.02)), box(6.6, 0.24, 2.5, C.paper)), roof,
      group([-4.4, 0, 0.3], ...range(3).map((i) => group([0, i * 0.92, 0], box(3.2, 0.2, 2.6, C.paper, [0, 0.72, 0]), ...[-1.4, 1.4].flatMap((x) => [1.1, -1.1].map((z) => box(0.18, 0.74, 0.18, C.olive, [x, 0, z], 0.02))), ...range(3).map((k) => (noise(i * 3 + k) > 0.3 ? group([-0.95 + k * 0.95, i ? 0 : 0.02, 0.6], box(0.7, 0.26, 0.9, [C.gold, C.teal, C.navy][(i + k) % 3], [0, 0.06, 0], 0.09), box(0.56, 0.2, 0.5, C.mint, [0, 0.3, 0], 0.08)) : group([0, 0, 0])))))),
      group([-1.5, 0.06, 4], box(1.9, 0.9, 0.85, C.teal, [0, 0.16, 0], 0.12), ...range(3).map((i) => box(0.46, 0.38, 0.88, C.navy, [-0.6 + i * 0.56, 0.52, 0], 0.03)), ...[-0.55, 0.55].map((x) => turn(solid(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 24), C.deep, [x, 0.2, 0]), 0, Math.PI / 2))),
      group([1.9, 0.06, 3.4], size(rider(C.gold, C.sand, C.mint), 1.05)), group([-5.5, 0.06, 4.1], person(C.mint, C.sand, 0.95)), group([4, 0, 1.7], person(C.pine, C.sand)), group([4.8, 0, 1.9], person(C.gold, C.sand, 0.92)),
      plane),
    views: [{ eye: [-15, 9.5, 20], at: [-0.8, 1.2, 0.6] }, { eye: [-7, 10.5, 23], at: [0, 1.7, 0] }],
    update({ p }: { p: number }) {
      route.grow(ease(p, 0.08, 0.6));
      stops.forEach((s, i) => { const t = ease(p, 0.1 + i * 0.14, 0.2 + i * 0.14); s.position.y = 0.08 + Math.sin(t * Math.PI) * 0.3; });
      const go = ease(p, 0.55, 1);
      plane.position.set(0.6 + go * 2.2, 1 + go * go * 3.4, -3.6); jet.rotation.z = go * 0.2;
    },
  };
}

/* A loop through the park, with a post for each marathon. */
function park(): Model {
  const loop: V3[] = [[-3.6, 0.3, 3], [-4.4, 0.3, 0.8], [-3.5, 0.3, -1.4], [-1.4, 0.3, -2.4], [0.8, 0.3, -1.9], [2.8, 0.3, -2.6], [4.4, 0.3, -1.3], [4.2, 0.3, 0.8], [2.6, 0.3, 1.8], [1.8, 0.3, 3.2], [-0.8, 0.3, 3.7]];
  const road = cord(loop, 0.42, C.sand, true); road.scale.y = 0.12; road.position.y = 0.24;
  const lake = cut((s) => { s.moveTo(-2.2, 0); s.bezierCurveTo(-2.4, -1.6, 0.2, -1.2, 1, -0.9); s.bezierCurveTo(2.6, -0.3, 2, 1.1, 0.6, 1.1); s.bezierCurveTo(-0.6, 1.1, -2, 1.5, -2.2, 0); }, 0.05, C.teal, [-0.4, 0.25, 0.5]);
  lake.rotation.x = -Math.PI / 2;
  const on = paint(C.gold, { emissive: "#ffae25", emissiveIntensity: 0.25 }), off = paint(C.paper);
  const posts = range(25).map((i) => { const v = road.curve.getPointAt(i / 25), t = road.curve.getTangentAt(i / 25); return group([v.x - t.z * 0.56, 0.24, v.z + t.x * 0.56], rod(0.035, 0.035, 0.42, C.navy), ball(0.12, off, [0, 0.48, 0])); });
  const limb = (h: number, at: V3, color: string = C.navy) => { const g = new THREE.CapsuleGeometry(0.075, h, 6, 14).translate(0, -h / 2, 0); return solid(g, color, at); };
  const legs = [limb(0.5, [0, 0.62, 0.09]), limb(0.5, [0, 0.62, -0.09])], arms = [limb(0.34, [0, 1.06, 0.22], C.gold), limb(0.34, [0, 1.06, -0.22], C.gold)];
  const torso = turn(solid(new THREE.CapsuleGeometry(0.17, 0.34, 8, 20), C.gold, [0.04, 0.9, 0]), 0, 0, -0.14);
  const runner = group([0, 0, 0], group([0, 0.02, 0], torso, ball(0.17, C.sand, [0.12, 1.36, 0]), ...legs, ...arms));
  runner.scale.setScalar(1.15);
  const trees = range(46).map((i): V3 => [-5.6 + noise(i, 4) * 11.2, 0.24, -3.4 + noise(i, 9) * 7.6]).filter(([x, , z]) => {
    const near = Math.min(...road.curve.getSpacedPoints(60).map((v) => Math.hypot(v.x - x, v.z - z)));
    return near > 0.95 && !(Math.abs(x + 0.4) < 2.6 && Math.abs(z - 0.4) < 1.6);
  });
  return {
    root: group([0, 0, 0], slab(12.4, 8.6, "#4f7a58", [0, 0, 0.2]), road, lake, ...posts, ...trees.map((v, i) => group(v, tree([C.pine, C.teal, C.olive][i % 3], 0.75 + noise(i, 6) * 0.45))), runner,
      ...range(9).map((i) => box(0.95, 2 + noise(i, 8) * 3.4, 0.9, [C.navy, C.mint, C.pine, C.paper][i % 4], [-5.5 + i * 1.37, 0, -5.1]))),
    views: [{ eye: [-13, 10, 18], at: [-0.6, 0.6, 0.2] }, { eye: [4, 15.5, 20], at: [0, 0.6, 0] }],
    update({ p }: { p: number }) {
      const far = ease(p, 0, 1) * 0.985, v = road.curve.getPointAt(far), t = road.curve.getTangentAt(far), stride = Math.sin(far * 190);
      runner.position.set(v.x, 0.3, v.z); runner.rotation.y = Math.atan2(-t.z, t.x);
      legs[0].rotation.z = stride * 0.75; legs[1].rotation.z = -stride * 0.75; arms[0].rotation.z = -stride * 0.8 + 0.4; arms[1].rotation.z = stride * 0.8 + 0.4;
      posts.forEach((o, i) => { (o.children[1] as THREE.Mesh).material = i / 25 <= far ? on : off; });
    },
  };
}

/* Seven chairs behind the bench. Sound carries the argument to one of them. */
function court(): Model {
  const arc = (i: number) => { const a = ((i - 3) / 3) * 0.62; return { x: Math.sin(a) * 7.4, z: 3.6 - Math.cos(a) * 7.4, a }; };
  const chair = (i: number) => {
    const { x, z, a } = arc(i), his = i === 4;
    const back = cut((s) => { s.moveTo(-0.5, 0); s.lineTo(-0.5, 1.5); s.quadraticCurveTo(-0.5, 2, 0, 2.06); s.quadraticCurveTo(0.5, 2, 0.5, 1.5); s.lineTo(0.5, 0); s.closePath(); }, 0.2, his ? C.gold : C.mint, [0, 1.3, -0.35], 0.05);
    const pad = cut((s) => { s.moveTo(-0.34, 0); s.lineTo(-0.34, 1.3); s.quadraticCurveTo(-0.3, 1.66, 0, 1.7); s.quadraticCurveTo(0.3, 1.66, 0.34, 1.3); s.lineTo(0.34, 0); s.closePath(); }, 0.1, his ? C.honey : C.teal, [0, 1.45, -0.22], 0.03);
    return turn(group([x, 0, z], back, pad, box(1, 0.2, 0.8, his ? C.gold : C.mint, [0, 1.2, 0])), -a);
  };
  const bench = range(7).map((i) => { const { x, z, a } = arc(i); return turn(group([x * 0.86, 0, z + 1.5 - Math.abs(i - 3) * 0.12], box(1.52, 1.75, 0.5, "#a8763b", [0, 0, 0], 0.03), box(1.62, 0.14, 0.86, C.paper, [0, 1.75, 0]), box(1.16, 1.15, 0.06, "#c08c49", [0, 0.3, 0.25], 0.02)), -a * 0.92); });
  const { x: hx, z: hz } = arc(4);
  const waves = range(4).map((i) => { const w = hoop(1, 0.045, paint(C.gold, { transparent: true, emissive: "#ffb62e", emissiveIntensity: 0.5 }), [hx, 2.9, hz - 0.1], Math.PI); w.castShadow = false; w.userData.i = i; return w; });
  return {
    root: group([0, 0, 0], slab(13, 9, "#8f6a37", [0, 0, 0], 0.16), slab(12, 3.4, C.pine, [0, 0.16, -2.6], 0.3),
      box(13, 6.4, 0.3, C.pine, [0, 0, -4.7]), ...range(8).map((i) => group([-5.7 + i * 1.63, 0.16, -4.35], rod(0.2, 0.24, 5.5, C.teal), box(0.62, 0.2, 0.62, C.paper, [0, 5.5, 0]), box(0.62, 0.2, 0.62, C.paper))), box(13.2, 0.5, 0.9, C.paper, [0, 5.9, -4.4]),
      ...range(7).map(chair), ...bench, group([0, 0, 0], ...waves),
      group([-1.3, 0.16, 2.9], box(1.2, 1.35, 0.7, "#a8763b"), turn(box(1.3, 0.1, 0.8, C.paper, [0, 1.36, 0]), 0, 0.16)), group([-1.3, 0.16, 3.7], person(C.teal, C.sand, 1.35))),
    views: [{ eye: [-7, 8.4, 24], at: [0, 2.7, -0.6] }, { eye: [2.4, 5.6, 18.4], at: [0.9, 2.7, -1.2] }],
    alive: true,
    update({ time, p }: { time: number; p: number }) {
      waves.forEach((w, i) => { const t = ((time * 0.22 + i / 4) % 1); w.scale.setScalar(0.5 + t * 2.4); (w.material as THREE.MeshStandardMaterial).opacity = Math.sin(t * Math.PI) * ease(p, 0.1, 0.35); });
    },
  };
}
export const models: Models = { law, buses, stadium, airport, park, court };

/* Behind the portrait. */
export const backdrop: Backdrop = { key: "stadium", p: 1, pick: 2, view: { eye: [-1, 15, 21], at: [0, -1.6, 2] } };
