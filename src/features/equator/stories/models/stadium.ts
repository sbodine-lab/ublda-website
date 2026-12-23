import * as THREE from "three";
import { C, box, clamp, cut, each, ease, group, many, noise, paint, range, sheet, solid, tree, type Making, type V3 } from "./kit";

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

/** The stadium that the December panel’s airliner flies over. Justice Bernstein’s own page has a fuller one. */
export function* stadium(): Making {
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
  const stands = yield* each(range(ROWS), stand);
  yield;
  const rim = rowAt(ROWS);
  const outside = (s: THREE.Shape, x: number, z: number) => round(x, z).ring.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  const wall = cut((s) => {
    outside(s, rim.x + 0.34, rim.z + 0.34);
    const hole = new THREE.Path(); round(rim.x - 0.02, rim.z - 0.02).ring.forEach(([a, b], i) => (i ? hole.lineTo(a, b) : hole.moveTo(a, b))); s.holes.push(hole);
  }, rim.y + 0.1, "#c9a27a", [0, (rim.y + 0.1) / 2, 0], 0.02);
  wall.rotation.x = Math.PI / 2;
  yield;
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
  yield;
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
  (dots.material as THREE.MeshLambertMaterial).emissive.set("#ff9d1a"); (dots.material as THREE.MeshLambertMaterial).emissiveIntensity = 0.3;
  let last = -1;
  const all = group([0, 0, 0], ...stands, wall, turf, field, dots, tower(-(rim.x + 0.6)), tower(rim.x + 0.6));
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
