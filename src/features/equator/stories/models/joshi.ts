import * as THREE from "three";
import { C, box, boxShape, cut, ease, group, hoop, many, mix, person, range, rod, sign, size, slab, solid, turn, type Backdrop, type Model, type Models, type V3 } from "./kit";
import { land } from "./land";

/* A globe that turns from Mumbai to Ann Arbor. */
const onGlobe = (lat: number, lon: number, r: number) => {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(r);
};
function route(): Model {
  const R = 4, spots = land(), up = new THREE.Vector3(0, 0, 1);
  const dots = many(new THREE.CylinderGeometry(0.066, 0.066, 0.07, 10).rotateX(Math.PI / 2), spots.length, C.paper);
  dots.place((o, i) => { const v = onGlobe(...spots[i], R); o.position.copy(v); o.quaternion.setFromUnitVectors(up, v.normalize()); });
  const stops: [string, number, number, number, number][] = [["Mumbai", 19, 72.9, -1, -0.5], ["New Delhi", 28.6, 77.2, 1.1, 0.35], ["New Jersey", 40.5, -74.4, 1.25, -0.25], ["Illinois", 40.1, -88.2, -1.05, -0.5], ["Pennsylvania", 40.8, -77.9, 0.95, 0.75], ["Ann Arbor", 42.3, -83.7, -1.15, 0.7]];
  const pins = stops.map(([name, lat, lon, dx, dy], i) => {
    const pin = group([0, 0, 0], solid(new THREE.SphereGeometry(i === 5 ? 0.17 : 0.11, 20, 14), i === 5 ? C.gold : C.navy, [0, 0, 0.12]));
    const s = sign(name, i === 5 ? 0.58 : 0.46, C.navy, i === 5 ? C.honey : C.paper); s.position.set(dx, dy - 0.2, 0.5); pin.add(s);
    pin.position.copy(onGlobe(lat, lon, R));
    return pin;
  });
  const legs = stops.slice(1).map(([, lat, lon], i) => {
    const a = onGlobe(stops[i][1], stops[i][2], 1), b = onGlobe(lat, lon, 1), angle = a.angleTo(b);
    const path = new THREE.CatmullRomCurve3(range(25).map((k) => { const t = k / 24; return a.clone().multiplyScalar(Math.sin((1 - t) * angle)).add(b.clone().multiplyScalar(Math.sin(t * angle))).divideScalar(Math.sin(angle)).normalize().multiplyScalar(R + 0.07 + Math.sin(t * Math.PI) * angle * 0.42); }));
    const mesh = solid(new THREE.TubeGeometry(path, 72, 0.05, 8), C.gold);
    return { mesh, total: mesh.geometry.index!.count };
  });
  const globe = group([0, 0, 0], solid(new THREE.SphereGeometry(R - 0.03, 72, 48), C.teal), dots, ...pins, ...legs.map((l) => l.mesh));
  const tilt = group([0, 4.7, 0], globe);
  const face = new THREE.Quaternion(), world = new THREE.Quaternion();
  return {
    root: group([0, 0, 0], tilt, rod(1.5, 1.7, 0.22, C.navy), rod(0.16, 0.22, 0.7, C.navy, [0, 0.2, 0]), turn(hoop(4.45, 0.09, C.navy, [0, 4.7, 0], Math.PI * 1.06), 0.9, 0, -Math.PI / 2 - 0.1)),
    views: [{ eye: [0, 6.4, 25], at: [0, 4.4, 0] }, { eye: [0, 7.4, 20.5], at: [0, 4.9, 0] }],
    update({ p }) {
      const go = ease(p, 0.16, 0.62);
      globe.rotation.y = mix((-74 * Math.PI) / 180, (81 * Math.PI) / 180, go);
      tilt.rotation.x = mix(0.28, 0.52, go);
      tilt.updateMatrixWorld(true); globe.getWorldQuaternion(world); face.copy(world).invert();
      const at = [0.02, 0.1, 0.56, 0.68, 0.78, 0.88], leg = [[0.06, 0.14], [0.16, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9]];
      pins.forEach((pin, i) => {
        pin.quaternion.copy(face);
        const far = i < 2 ? 1 - ease(p, 0.26, 0.36) : 1; // the first two turn out of sight
        const s = ease(p, at[i], at[i] + 0.07) * far; pin.children[1].scale.setScalar(Math.max(s, 0.0001)); pin.children[1].visible = s > 0.01;
      });
      legs.forEach((l, i) => l.mesh.geometry.setDrawRange(0, Math.floor((l.total * ease(p, leg[i][0], leg[i][1])) / 48) * 48));
    },
  };
}

/* One scientist, seen by eight colleagues at eight different sizes. */
function raters(): Model {
  const sizes = [1.35, 0.55, 1.1, 0.42, 1.25, 0.72, 0.95, 0.5];
  const colors = [C.teal, C.paper, C.pine, C.teal, C.paper, C.pine, C.paper, C.teal];
  const seen = sizes.map((s) => size(group([0, 0.3, 0], person(C.navy, C.navy)), s * 0.86));
  const peers = sizes.map((_, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const lens = group([0, 0, 1.65], rod(0.045, 0.06, 0.34, C.gold, [0, -0.02, 0]), hoop(0.86, 0.06, C.gold, [0, 1.12, 0]), solid(new THREE.CylinderGeometry(0.84, 0.84, 0.03, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#fff8e2", transparent: true, opacity: 0.42, roughness: 0.3 }), [0, 1.12, -0.1]), seen[i]);
    lens.children[2].castShadow = false;
    return turn(group([Math.sin(a) * 5, 0.2, Math.cos(a) * 5], person(colors[i], C.sand, 1.1), lens), a + Math.PI);
  });
  return {
    root: group([0, 0, 0], rod(6.1, 6.1, 0.2, "#c58f39", [0, 0, 0], 96), rod(1.5, 1.6, 0.36, C.paper, [0, 0.1, 0], 64), group([0, 0.46, 0], person(C.navy, C.navy, 1.7)), ...peers),
    views: [{ eye: [-15, 10, 17], at: [0, 0.9, 0] }, { eye: [10, 12.5, 18], at: [0, 0.8, 0] }],
    update({ p }) { seen.forEach((g, i) => g.scale.setScalar(mix(0.8, sizes[i], ease(p, 0.15 + i * 0.05, 0.42 + i * 0.05)) * 0.86)); },
  };
}

/* The CEO's chair, and where the last CEO goes. */
function ceo(): Model {
  const her = group([0, 0, 0], person(C.gold, C.sand, 1.65)), him = group([0, 0, 0], person(C.pine, C.sand, 1.75));
  const leaf = box(1.5, 2.9, 0.12, C.gold, [0.75, 0, 0], 0.02), hinge = group([3.55, 0.2, -2.3], leaf);
  const seat = group([0, 0.2, -0.5], ...range(5).map((i) => { const leg = box(0.8, 0.1, 0.14, C.navy, [0.4, 0.05, 0]); return turn(group([0, 0, 0], leg), (i / 5) * Math.PI * 2); }), rod(0.08, 0.08, 0.7, C.navy), box(1.35, 0.26, 1.25, C.navy, [0, 0.7, 0], 0.12), box(1.3, 1.9, 0.26, C.navy, [0, 1.05, -0.6], 0.12), box(0.16, 0.5, 0.9, C.navy, [-0.72, 0.9, 0]), box(0.16, 0.5, 0.9, C.navy, [0.72, 0.9, 0]));
  const bars = range(6).map((i) => box(0.72, 1, 0.5, C.teal, [-4.9 + i * 0.95, 0.2, -2.3], 0.01));
  const levels = [[1.5, 1.9, 2.2, 2.6, 3, 3.4], [1.5, 1.8, 1.9, 2.2, 2.6, 3], [2.6, 2, 1.3, 1, 1.8, 2.7]];
  const spots: V3[][] = [[[1.5, 0.2, 1], [4.3, 0.2, -1.3]], [[-1.5, 0.2, 1.4], [1.9, 0.2, 1.4]], [[0, 0.2, 1.5], [-2.2, 0.2, 1.2]]];
  const table = group([0.2, 0.2, 2.6], box(5.4, 0.16, 1.1, C.olive, [0, 0.86, 0]), ...[-2.3, 2.3].map((x) => box(0.2, 0.86, 0.8, C.navy, [x, 0, 0])));
  return {
    root: group([0, 0, 0], slab(12, 8, C.gold, [0, 0, 0], 0.2), box(12, 4.5, 0.2, C.paper, [0, 0, -3.1]), ...bars, box(6, 0.08, 0.6, C.navy, [-2.5, 0.2, -2.3]), box(1.7, 3.05, 0.1, C.deep, [4.3, 0.2, -2.98], 0.02), hinge, seat, her, him, table),
    views: [{ eye: [-9, 8, 21], at: [0, 1.7, 0] }, { eye: [5, 7.4, 21], at: [0.1, 1.7, 0] }],
    update({ on }) {
      const blend = (get: (i: number) => number) => { const w = [on(0), on(1), on(2)], sum = w[0] + w[1] + w[2] || 1; return (get(0) * w[0] + get(1) * w[1] + get(2) * w[2]) / sum; };
      her.position.set(blend((i) => spots[i][0][0]), 0.2, blend((i) => spots[i][0][2]));
      him.position.set(blend((i) => spots[i][1][0]), 0.2, blend((i) => spots[i][1][2]));
      hinge.rotation.y = -blend((i) => (i === 0 ? 1.7 : 0));
      const t = on(1); table.scale.set(1, Math.max(t, 0.0001), 1); table.visible = t > 0.01;
      bars.forEach((b, k) => { b.scale.y = blend((i) => levels[i][k]); });
    },
  };
}

/* Three ways across one dance floor. */
type Step = [x: number, z: number, turn: number];
const alone: Step[] = [[-0.3, 3.4, 0], [0.3, 2.3, 0], [-0.3, 1.2, 0], [0.3, 0.1, 0], [-0.3, -1, 0], [0.3, -2.1, 0]];
const copied: Step[] = [[-2.8, 2.8, 0.4], [-1.9, 1.8, 0.7], [-0.6, 1.3, 1.3], [0.6, 0.5, 0.7], [0.7, -0.8, -0.2], [-0.2, -2, -0.6]];
const fitted: Step[] = [[-1.3, 1.2, -0.3], [-0.4, 1.8, 0.4], [0.9, 1.4, 1], [1.5, 0.2, 2], [0.6, -0.8, 3.2], [-0.9, -0.5, 4.3]];
const lead: Step[] = copied.map(([x, z, t]) => [x + 1.6, z + 0.5, t]);
const print = (color: string) => {
  const flat = (draw: (s: THREE.Shape) => void) => { const m = cut(draw, 0.05, color, [0, 0, 0], 0.01); m.rotation.x = -Math.PI / 2; return m; };
  return group([0, 0, 0], flat((s) => { s.moveTo(-0.2, 0); s.bezierCurveTo(-0.34, 0.5, -0.22, 0.84, 0.03, 0.84); s.bezierCurveTo(0.32, 0.84, 0.32, 0.4, 0.2, 0); s.quadraticCurveTo(0, -0.12, -0.2, 0); }), flat((s) => { s.moveTo(-0.17, -0.12); s.quadraticCurveTo(0, -0.22, 0.17, -0.12); s.bezierCurveTo(0.24, -0.5, -0.24, -0.5, -0.17, -0.12); }));
};
function dance(): Model {
  const floor = many(boxShape(1.55, 0.2, 1.55), 49, (i) => (i % 2 ? "#0f456c" : "#1a5a86"));
  floor.place((o, i) => o.position.set(((i % 7) - 3) * 1.57, 0, (Math.floor(i / 7) - 3) * 1.57));
  const steps = range(6).map((i) => { const g = print(i % 2 ? C.gold : C.sand); g.children.forEach((c) => { c.scale.x = i % 2 ? 1 : -1; }); return g; });
  const other = lead.map(([x, z, t], i) => { const g = turn(group([x, 0.24, z], print(C.teal)), -t); g.children.forEach((c) => c.children.forEach((m) => { m.scale.x = i % 2 ? 1 : -1; })); return g; });
  const ring = rod(2.9, 2.9, 0.05, C.pine, [0, 0.2, 0.4], 72), self = group([0, 0.2, 0], person(C.gold, C.sand, 1.35)), partner = group([0, 0.2, 0], person(C.teal, C.sand, 1.35));
  return {
    root: group([0, 0, 0], floor, ring, ...steps, ...other, self, partner),
    views: [{ eye: [-10, 14, 18], at: [0, 0.4, 0.2] }, { eye: [8, 15, 18], at: [0, 0.4, 0.2] }],
    update({ on }) {
      const all = [alone, copied, fitted], w = [on(0), on(1), on(2)], sum = w[0] + w[1] + w[2] || 1;
      const at = (i: number) => [0, 1, 2].map((k) => all.reduce((s, d, n) => s + d[i][k] * w[n], 0) / sum);
      steps.forEach((g, i) => { const [x, z, t] = at(i); g.position.set(x, 0.27, z); g.rotation.y = -t; });
      const [x, z] = at(5); self.position.set(x, 0.2, z - 0.9);
      const together = w[1] / sum;
      other.forEach((g) => { g.scale.setScalar(Math.max(ease(together, 0.4, 1), 0.0001)); g.visible = together > 0.4; });
      partner.position.set(mix(4.6, lead[5][0], ease(together)), 0.2, mix(-3.6, lead[5][1] - 0.9, ease(together)));
      const r = w[2] / sum; ring.scale.set(Math.max(r, 0.0001), 1, Math.max(r, 0.0001)); ring.visible = r > 0.01;
    },
  };
}
/* One life in five steps. The diagnosis arrives early or late, then is shared at work. */
function disclose(): Model {
  const envelope = (s = 1) => size(group([0, 0, 0], box(1.1, 0.74, 0.07, C.paper, [0, 0, 0], 0.02), cut((k) => { k.moveTo(-0.52, 0.71); k.lineTo(0, 0.28); k.lineTo(0.52, 0.71); k.closePath(); }, 0.03, C.gold, [0, 0, 0.05], 0.005)), s);
  const heights = [0.72, 0.98, 1.22, 1.45, 1.6], at = (i: number): V3 => [-5 + i * 1.35, 0.32 + i * 0.22, -0.5];
  const years = heights.map((h, i) => { const [x, y, z] = at(i); return group([x, 0.2, z], box(1.25, y - 0.2, 1.6, i % 2 ? C.mint : C.paper, [0, 0, 0], 0.03), group([0, y - 0.2, 0], person(i === 4 ? C.gold : C.teal, C.sand, h))); });
  const letter = envelope(), shared = envelope(0.8);
  const spot = (i: number): V3 => { const [x, y, z] = at(i); return [x, y + heights[i] * 1.4 + 0.25, z]; };
  const early = spot(1), late = spot(4);
  return {
    root: group([0, 0, 0], slab(12.8, 6.4, "#7fc4be", [0, 0, 0.3], 0.2), ...years,
      group([4.3, 0.2, 0.3], box(3, 0.12, 1.5, C.paper, [0, 1, 0]), ...[-1.3, 1.3].map((x) => box(0.14, 1, 1.2, C.navy, [x, 0, 0])), box(0.9, 0.62, 0.08, C.navy, [0.75, 1.12, 0.1]), rod(0.13, 0.11, 0.28, C.gold, [-1.1, 1.12, 0.3])),
      group([4.4, 0.2, -1.1], person(C.navy, C.sand, 1.7)), group([5.7, 0.2, 2.2], person(C.pine, C.sand, 1.5)), group([0, 0, 0], letter, shared)),
    views: [{ eye: [-10, 7, 21], at: [-0.2, 1.7, 0] }, { eye: [5, 6, 21.5], at: [0.2, 1.8, 0] }],
    alive: true,
    update({ p, on, time }) {
      const w = on(1) / (on(0) + on(1) || 1);
      letter.position.set(mix(early[0], late[0], w), mix(early[1], late[1], w) + Math.sin(w * Math.PI) * 0.8 + Math.sin(time * 1.1) * 0.06, early[2]);
      const go = ease(p, 0.3, 0.6); // from the grown person to the desk
      shared.position.set(mix(late[0] + 0.5, 3.8, go), mix(1.6, 1.38, go) + Math.sin(go * Math.PI) * 1.2, mix(0.4, 0.5, go));
      shared.rotation.x = -go * 1.2; shared.scale.setScalar(Math.max(0.0001, 0.8 * ease(p, 0.24, 0.34))); shared.visible = p > 0.25;
    },
  };
}
export const models: Models = { route, raters, disclose, ceo, dance };
export const backdrop: Backdrop = { key: "raters", p: 1, pick: 0, view: { eye: [2, 13, 20], at: [0, -2, 1] } };
