import * as THREE from "three";
import { models as bernstein } from "./bernstein";
import { table } from "./table";
import { C, ball, box, coins, cord, cut, ease, group, mix, noise, paint, person, polygon, range, rider, rod, sheet, size, slab, solid, turn, type Model, type Models, type V3 } from "./kit";

/* Four chairs at the front of a lecture hall. The rows light up one by one. */
function room(): Model {
  const glows = range(5).map(() => paint("#8b7440", { emissive: "#ffb84a", emissiveIntensity: 0 }));
  const seat = (color: string) => group([0, 0, 0], box(0.66, 0.12, 0.6, color, [0, 0.5, 0]), box(0.66, 0.72, 0.12, color, [0, 0.6, -0.28], 0.06), rod(0.05, 0.07, 0.5, C.deep));
  const row = (r: number) => {
    const y = 0.16 + r * 0.62, z = -0.6 - r * 1.35;
    return group([0, 0, z],
      box(10.4, y + 0.46, 1.36, r % 2 ? "#1a5a86" : "#17507a", [0, 0, 0], 0.02),
      box(10.2, 0.72, 0.12, C.honey, [0, y + 0.46, 0.55], 0.02), box(10.3, 0.08, 0.5, C.paper, [0, y + 1.18, 0.42], 0.02),
      box(10.24, 0.12, 0.05, glows[r], [0, y + 1.03, 0.63], 0),
      ...range(9).map((i) => group([-4.4 + i * 1.1, y + 0.46, -0.2], seat([C.teal, C.mint, C.teal, C.gold][(i * 3 + r) % 4]))));
  };
  const chair = (color: string) => group([0, 0, 0], box(1.1, 0.2, 1, color, [0, 0.7, 0], 0.08), box(1.1, 1.35, 0.2, color, [0, 0.8, 0.45], 0.09), ...[-0.42, 0.42].flatMap((x) => [-0.36, 0.36].map((z) => rod(0.045, 0.045, 0.72, C.paper, [x, 0, z]))));
  return {
    root: group([0, 0, 0], slab(11.4, 4.2, "#0f4468", [0, 0, 2.3], 0.16), ...range(5).map(row),
      ...[C.teal, C.gold, C.mint, C.sand].map((color, i) => group([-3 + i * 2, 0.16, 2.5 - Math.abs(i - 1.5) * 0.4], turn(chair(color), (1.5 - i) * 0.2))),
      group([4.7, 0.16, 1.7], box(1, 1.7, 0.7, C.honey, [0, 0, 0], 0.05), turn(box(1.2, 0.1, 0.9, C.paper, [0, 1.7, 0]), 0, -0.2))),
    views: [{ eye: [-14, 9, 17.5], at: [-0.4, 1.7, -1] }, { eye: [4, 7, 22], at: [0, 2, -0.6] }],
    update({ p }) { glows.forEach((g, r) => { const t = ease(p, 0.12 + r * 0.12, 0.26 + r * 0.12); g.emissiveIntensity = t * 1.1; g.color.set("#8b7440").lerp(new THREE.Color("#ffd98a"), t); }); },
  };
}

/* One hill, four ways up. */
const R = 5.6, TOP = 4.4;
const height = (r: number) => (TOP * (1 + Math.cos((Math.PI * Math.min(r, R)) / R))) / 2;
function opening(): Model {
  const hill = solid(new THREE.LatheGeometry(range(41).map((i) => new THREE.Vector2(R * (1 - i / 40), height(R * (1 - i / 40)))), 96), paint("#4f7a58"));
  const way = (from: number, twist: number, color: string) => cord(range(24).map((i): V3 => {
    const t = i / 23, r = mix(R * 0.94, 0.62, t), a = from + twist * t;
    return [Math.sin(a) * r, height(r) + 0.03, Math.cos(a) * r];
  }), 0.09, color);
  const ways = [way(-1.25, 0.75, C.gold), way(-0.3, 0.12, C.paper), way(0.95, -0.7, C.navy), way(1.5, -7.2, C.sand)];
  const climbers = [person(C.gold, C.sand, 1.05), person(C.paper, C.sand, 1.15), person(C.navy, C.sand, 1.1), rider(C.teal, C.sand, C.navy, 0.95)].map((who) => group([0, 0, 0], who));
  const flag = group([0, TOP - 0.05, 0], rod(0.045, 0.055, 2, C.navy), cut(polygon([[0, 0], [1.3, 0.36], [0, 0.76]]), 0.05, C.gold, [0.04, 1.2, 0]));
  const starts = [0, 0.06, 0.03, 0];
  const trail = ways.flatMap((w) => w.curve.getSpacedPoints(60));
  const greens = range(44).map((i) => ({ a: noise(i) * Math.PI * 2, r: 2.6 + noise(i, 2) * 2.6, s: 0.16 + noise(i, 3) * 0.2 }))
    .filter(({ a, r }) => trail.every((v) => Math.hypot(v.x - Math.sin(a) * r, v.z - Math.cos(a) * r) > 0.55));
  return {
    root: group([0, 0, 0], hill, group([0, 0, 0], ...ways), ...climbers, flag,
      ...greens.map(({ a, r, s }, i) => ball(s, i % 3 ? C.pine : C.olive, [Math.sin(a) * r, height(r) + s * 0.4, Math.cos(a) * r]))),
    views: [{ eye: [-11, 7, 20], at: [0, 2.1, 0] }, { eye: [7.4, 10, 20], at: [0, 2.5, 0] }],
    update({ p }) {
      climbers.forEach((who, i) => {
        const t = mix(0.02, 0.93, ease(p, starts[i], 0.86)), v = ways[i].curve.getPointAt(t), d = ways[i].curve.getTangentAt(t);
        ways[i].grow(ease(p, starts[i] - 0.05, 0.8) * 0.85 + 0.15);
        who.position.set(v.x, v.y + 0.05, v.z);
        who.rotation.y = Math.atan2(-d.z, d.x);
        if (i === 3) who.rotation.z = Math.asin(d.y) * 0.9;
      });
    },
  };
}

/* The panel's table. */
function topics(): Model {
  const resume = turn(sheet(1.7, 2.3, (c) => {
    c.fillStyle = C.teal; c.beginPath(); c.arc(0.45, 0.46, 0.24, 0, 7); c.fill();
    c.fillStyle = C.navy; c.fillRect(0.85, 0.3, 0.6, 0.12); c.fillRect(0.85, 0.52, 0.42, 0.07);
    range(3).forEach((i) => { c.fillStyle = C.gold; c.fillRect(0.22, 0.95 + i * 0.44, 0.34, 0.08); c.fillStyle = C.navy; c.fillRect(0.22, 1.1 + i * 0.44, 1.24, 0.05); c.fillRect(0.22, 1.2 + i * 0.44, 1, 0.05); });
  }), 0, -0.1);
  const hired = group([0, 0, 0], resume, turn(group([1, 0.12, 0.9], rod(0.07, 0.07, 1.3, C.navy, [0, 0, 0], 6), rod(0, 0.07, 0.2, C.sand, [0, 1.3, 0], 6)), 0, 0, Math.PI / 2 - 0.01));

  const link = (x: number) => cord([[0, 1.75, 0], [x / 2, 1.45, 0], [x, 0.75, 0]], 0.05, C.navy);
  const managers = group([0, 0, 0], ...[-1.25, 0, 1.25].map((x, i) => group([x, 0, 0], person([C.teal, C.paper, C.mint][i], C.sand, 0.9))), group([0, 1.35, 0], person(C.navy, C.sand, 1)), ...[-1.25, 1.25].map(link));

  const page = (side: number) => turn(cut((s) => { s.moveTo(0, 0); s.quadraticCurveTo(side * 0.6, 0.3, side * 1.45, 0.06); s.lineTo(side * 1.45, -0.04); s.lineTo(0, -0.1); s.closePath(); }, 1.9, C.paper, [0, 0.22, 0], 0.01), 0);
  const book = group([0, 0.35, 0], turn(group([0, 0, 0], page(1), page(-1), box(3.1, 0.08, 2.1, C.navy, [0, 0.02, 0], 0.03), box(0.12, 0.02, 1.5, C.gold, [0.3, 0.42, 0.45], 0)), 0, 0.42));

  // An envelope. The flap opens behind the letter as it slides out.
  const flap = group([0, 1.5, -0.06], cut(polygon([[-1.15, 0], [1.15, 0], [0, -0.85]]), 0.04, C.teal, [0, 0, 0], 0));
  const letter = sheet(1.95, 1.4, (c) => { c.fillStyle = C.navy; range(4).forEach((i) => c.fillRect(0.25, 0.25 + i * 0.22, i === 3 ? 0.8 : 1.45, 0.06)); }, [0, 0.06, 0], C.sand);
  const disclosure = group([0, 0, 0], box(2.3, 1.5, 0.04, "#8fc7bd", [0, 0, -0.1], 0), letter, flap,
    cut(polygon([[-1.15, 0], [1.15, 0], [1.15, 1.5], [0, 0.6], [-1.15, 1.5]]), 0.05, C.mint, [0, 0, 0.07], 0), cut(polygon([[-1.15, 0], [1.15, 0], [0, 0.85]]), 0.04, C.teal, [0, 0, 0.12], 0));

  const pan = (x: number, load: THREE.Object3D) => group([x, 1.85, 0], ...[-0.42, 0.42].map((k) => cord([[0, 0, 0], [k / 2, -0.45, 0], [k, -0.9, 0]], 0.02, C.navy)), rod(0.6, 0.42, 0.13, C.navy, [0, -1.02, 0], 40), group([0, -0.89, 0], load));
  const pans = [pan(-1.25, size(coins(5), 0.85)), pan(1.25, person(C.teal, C.sand, 0.62))];
  const beam = group([0, 1.85, 0], box(2.7, 0.1, 0.1, C.navy, [0, -0.05, 0]));
  const scale = group([0, 0, 0], rod(0.6, 0.7, 0.14, C.navy, [0, 0, 0], 40), rod(0.06, 0.08, 1.9, C.navy), ball(0.12, C.paper, [0, 1.95, 0]), beam, ...pans);

  const all = table([hired, managers, book, disclosure, scale].map((g) => size(g, 1.35)), { top: C.paper, foot: C.navy, people: [C.teal, C.navy, C.pine, C.olive] });
  return {
    root: group([0, 0, 0], rod(5.2, 5.2, 0.12, "#d9b066", [0, -0.12, -0.4], 80), ...all.parts),
    views: [{ eye: [-8, 8.5, 20], at: [0, 2, -0.2] }, { eye: [5, 6.8, 20], at: [0, 2.1, -0.2] }],
    alive: true,
    update(frame) {
      all.change(frame);
      const open = ease(frame.on(3), 0.6, 1);
      flap.rotation.x = -open * 3.25; letter.position.y = 0.06 + open * 0.95;
      const tip = Math.sin(frame.time * 1.1) * 0.09;
      beam.rotation.z = tip; pans.forEach((q, i) => { q.position.y = 1.85 + (i ? 1 : -1) * Math.sin(tip) * 1.25; });
    },
  };
}

/* The two cases together. Seats light up as a plane goes over. */
function cases(): Model {
  const ground = bernstein.stadium();
  const wing = (side: number) => turn(cut(polygon([[0.5, 0], [-0.35, 0], [-1.25, 2.5], [-0.85, 2.5]]), 0.09, C.paper, [0.1, 0, side * 0.3]), 0, (side * Math.PI) / 2);
  const tail = (side: number) => turn(cut(polygon([[0.2, 0], [-0.25, 0], [-0.6, 0.9], [-0.35, 0.9]]), 0.06, C.gold, [-1.9, 0.12, side * 0.2]), 0, (side * Math.PI) / 2);
  const plane = group([0, 0, 0], group([0, 0, 0],
    turn(solid(new THREE.CapsuleGeometry(0.42, 3.5, 12, 32), C.paper), 0, 0, Math.PI / 2), box(3.9, 0.08, 0.87, C.gold, [0, -0.12, 0], 0.03),
    wing(1), wing(-1), tail(1), tail(-1), cut(polygon([[0.45, 0], [-0.4, 0], [-0.75, 1.15], [-0.35, 1.15]]), 0.1, C.navy, [-1.6, 0.3, 0]),
    ...range(8).flatMap((i) => [0.4, -0.4].map((z) => box(0.12, 0.15, 0.06, C.navy, [-1.2 + i * 0.34, 0.06, z], 0.02))), box(0.26, 0.14, 0.42, C.navy, [1.86, 0.12, 0], 0.05),
    ...[1, -1].map((s) => turn(solid(new THREE.CapsuleGeometry(0.16, 0.42, 8, 20), C.navy, [0.05, -0.2, s * 0.95]), 0, 0, Math.PI / 2))));
  return {
    root: group([0, 0, 0], ...ground.root.children.slice(), plane),
    views: [{ eye: [-9.5, 13, 24.5], at: [0, 1.8, 0.2] }, { eye: [5.6, 18, 22], at: [0, 1.7, 0.2] }],
    update(frame) {
      const { p } = frame;
      ground.update!({ ...frame, step: Math.round(ease(p, 0.1, 0.7) * 160) / 80 });
      const t = ease(p, 0, 1);
      plane.position.set(mix(-4.4, 2.6, t), 4.3 + t * 0.9, mix(2.6, -1.6, t));
      plane.rotation.set(-0.1, 0.42, 0.08);
    },
  };
}

/* Dinner. Talk rises from around the table. */
function dinner(): Model {
  const colors = [C.teal, C.navy, C.pine, C.olive, C.teal, C.gold];
  const far = range(5).map((i) => group([-3.8 + i * 1.9, 0, -1.75], person(colors[i], C.paper, 1.75 + noise(i) * 0.2)));
  const near = [-2.9, 0.9, 2.9].map((x, i) => group([x, 0, 1.9], person(colors[i + 2], C.paper, 1.6 + noise(i, 4) * 0.15)));
  const place = (x: number, z: number, i: number) => group([x, 1.32, z], rod(0.42, 0.34, 0.06, C.teal, [0, 0, 0], 40), ball(0.17, [C.gold, "#c4552d", C.olive][i % 3], [-0.09, 0.12, 0]), ball(0.13, [C.olive, C.gold, C.sand][i % 3], [0.13, 0.1, 0.05]), rod(0.1, 0.08, 0.26, C.mint, [0.52, 0, 0.05]));
  const bubble = (x: number, y: number, z: number, color: string, flip: number, w: number) => {
    const b = cut((s) => { s.moveTo(-w + 0.3, 0); s.lineTo(-0.2, 0); s.lineTo(-0.3, -0.42); s.lineTo(0.18, 0); s.lineTo(w - 0.3, 0); s.quadraticCurveTo(w, 0, w, 0.3); s.lineTo(w, 0.7); s.quadraticCurveTo(w, 1, w - 0.3, 1); s.lineTo(-w + 0.3, 1); s.quadraticCurveTo(-w, 1, -w, 0.7); s.lineTo(-w, 0.3); s.quadraticCurveTo(-w, 0, -w + 0.3, 0); }, 0.14, color, [0, 0, 0], 0.03);
    b.scale.x = flip;
    return group([x, y, z], group([0, 0, 0], b, ...range(3).map((i) => ball(0.09, color === C.paper ? C.navy : C.paper, [(i - 1) * 0.36, 0.5, 0.1]))));
  };
  const talk = [bubble(-3.7, 2.95, -1.75, C.navy, 1, 0.85), bubble(0.1, 3.05, -1.75, C.paper, -1, 0.95), bubble(3.8, 3.1, -1.75, C.teal, 1, 0.85), bubble(-1.8, 4.5, -2.1, C.teal, 1, 0.8), bubble(2, 4.6, -2.1, C.navy, -1, 0.9)];
  return {
    root: group([0, 0, 0], slab(12.6, 6.6, "#dcc07c", [0, -0.14, 0], 0.14),
      group([0, 0, 0], box(9.6, 0.18, 2.4, C.paper, [0, 1.14, 0], 0.06), box(9.62, 0.5, 2.42, C.paper, [0, 0.74, 0], 0.02), box(9.66, 0.1, 0.9, C.navy, [0, 1.235, 0], 0.02), ...[-4.2, 4.2].flatMap((x) => [-0.8, 0.8].map((z) => box(0.2, 0.8, 0.2, C.navy, [x, 0, z])))),
      ...range(5).map((i) => place(-3.9 + i * 1.9, -0.78, i)), ...range(4).map((i) => place(-3 + i * 1.95, 0.8, i + 1)),
      ...[-2, 2].map((x) => group([x, 1.33, 0], rod(0.5, 0.3, 0.26, C.gold, [0, 0, 0], 40), ...range(6).map((i) => ball(0.17, i % 2 ? "#5f9a5a" : C.olive, [Math.sin(i) * 0.26, 0.3, Math.cos(i) * 0.26])))),
      ...far, ...near, group([-5.6, 0, 0.2], rider(C.pine, C.paper, C.navy, 1.65)), group([5.7, 0, 0.1], person(C.navy, C.paper, 1.7)), ...talk),
    views: [{ eye: [-11.5, 8.6, 21], at: [-0.2, 2.1, 0] }, { eye: [5, 7.4, 24], at: [0, 2.4, 0] }],
    alive: true,
    update({ p, time }) {
      talk.forEach((b, i) => { const t = ease(p, 0.1 + i * 0.12, 0.24 + i * 0.12); b.visible = t > 0.01; b.scale.setScalar(Math.max(t, 0.0001)); b.children[0].position.y = Math.sin(time * 1.3 + i * 1.7) * 0.07; });
    },
  };
}
export const models: Models = { room, opening, topics, cases, dinner };
