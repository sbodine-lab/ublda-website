import * as THREE from "three";
import { table } from "./table";
import { C, ball, box, clamp, coins, cord, cut, ease, group, many, mix, noise, paint, person, polygon, range, rider, rod, size, slab, solid, tree, turn, type Model, type Models, type V3 } from "./kit";

/* The screen at the front of the room, with Colorado behind it. */
function call(): Model {
  const peaks = (points: [number, number][], color: string, z: number) => cut(polygon([[-4.6, 0], ...points, [4.6, 0]]), 0.1, color, [0, 0, z], 0);
  const layers = [
    peaks([[-4.6, 1.7], [-3.4, 2.7], [-2.4, 1.9], [-0.6, 3.7], [0.8, 2.3], [2.3, 3.3], [3.4, 2.4], [4.6, 2.9]], C.teal, -0.5),
    peaks([[-4.6, 1.5], [-3, 2.2], [-1.9, 1.3], [0.9, 2.5], [2.1, 1.5], [3.6, 2.3], [4.6, 1.6]], "#2d7a86", -0.25),
    peaks([[-4.6, 0.7], [-2.4, 1.3], [0, 0.6], [2.4, 1.2], [4.6, 0.6]], C.pine, 0)];
  const snow = [cut(polygon([[-1.06, 3.24], [-0.6, 3.7], [-0.2, 3.3], [-0.42, 3.12], [-0.62, 3.3], [-0.82, 3.08]]), 0.12, C.paper, [0, 0, -0.48], 0), cut(polygon([[1.86, 3], [2.3, 3.3], [2.68, 3], [2.4, 2.86], [2.2, 3.02]]), 0.12, C.paper, [0, 0, -0.48], 0)];
  layers[0].add(...snow);
  const sun = ball(0.55, paint(C.gold, { emissive: "#ffb02e", emissiveIntensity: 0.4 })); sun.scale.z = 0.3;
  const screen = group([0, 1.5, -2.6], box(9.3, 5.2, 0.12, C.sand, [0, 0, -0.95], 0), sun, ...layers,
    box(9.7, 0.3, 1.3, C.navy, [0, -0.28, -0.3], 0.05), box(9.7, 0.3, 1.3, C.navy, [0, 5.1, -0.3], 0.05), ...[-4.75, 4.75].map((x) => box(0.3, 5.3, 1.3, C.navy, [x, -0.1, -0.3], 0.05)));
  screen.traverse((o) => { o.castShadow = false; });
  const colors = [C.gold, C.navy, C.paper, C.olive, C.pine];
  const desk = (x: number, z: number, i: number) => group([x, 0.14, z], box(1.7, 0.1, 0.7, C.paper, [0, 0.86, -0.75], 0.03), ...[-0.7, 0.7].map((k) => box(0.08, 0.86, 0.5, C.navy, [k, 0, -0.75], 0.01)), i % 6 === 4 ? turn(size(rider(colors[i % 5], C.sand, C.navy), 1.1), Math.PI / 2) : person(colors[i % 5], C.sand, 1.2 + noise(i) * 0.14));
  return {
    root: group([0, 0, 0], slab(12.8, 9, "#7fc4be", [0, 0, 0.6], 0.14), screen, ...[-3.6, 3.6].map((x) => box(0.4, 1.3, 0.8, C.navy, [x, 0.1, -2.9])),
      ...range(4).map((i) => desk(-4 + i * 2.66, 1.4, i)), ...range(5).map((i) => desk(-4.9 + i * 2.45, 3.7, i + 4))),
    views: [{ eye: [-12.6, 8.4, 20.5], at: [-0.2, 2.7, 0] }, { eye: [3, 6.2, 24], at: [0, 3, 0] }],
    update({ p }) {
      const t = ease(p, 0.05, 0.7);
      sun.position.set(mix(-3.2, 2.9, t), mix(1.8, 4.3, t), -0.75);
      layers.forEach((l, i) => { l.scale.y = Math.max(0.0001, ease(p, i * 0.05 - 0.2, 0.3 + i * 0.1)); });
    },
  };
}

/* Each figure is one employee. */
const totals = [10, 300, 600];
function hiring(): Model {
  const S = 0.47, wide = 27, deep = 23;
  const order = range(wide * deep).map((i) => ({ x: (i % wide) - (wide - 1) / 2, z: Math.floor(i / wide) - (deep - 1) / 2 })).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 600);
  const at = ({ x, z }: { x: number; z: number }, i: number) => [x * S + (noise(i) - 0.5) * 0.12, z * S + (noise(i, 2) - 0.5) * 0.12];
  const bodyShape = new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.135, 0.02], [0.1, 0.28], [0.085, 0.4], [0, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const bodies = many(bodyShape, 600, (i) => (i < 10 ? C.navy : [C.teal, C.paper, C.pine, C.teal, C.mint, "#2d7a86"][Math.floor(noise(i, 3) * 6)]));
  const heads = many(new THREE.SphereGeometry(0.085, 14, 10), 600, (i) => (i < 10 ? C.gold : ["#8a5a3c", C.sand, "#c4926a", "#5f3d2a"][Math.floor(noise(i, 5) * 4)]));
  let last = -1;
  const model: Model = {
    root: group([0, 0, 0], bodies, heads),
    views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }],
    update({ p, step }) {
      // Close on the first ten, then back until everyone fits.
      const i = Math.min(Math.floor(step), 1), t = ease(step - i), far = mix([5.6, 19, 27][i], [5.6, 19, 27][i + 1], t), a = -0.55 + p * 0.8 + step * 0.12;
      model.views[0] = model.views[1] = { eye: [Math.sin(a) * far * 0.84, far * 0.54, Math.cos(a) * far * 0.84], at: [0, 0.15, 0] };
      if (step === last) return;
      last = step;
      const grown = (n: number) => {
        const from = totals.findIndex((total) => n < total);
        return from ? ease(clamp((step - from + 1 - ((n - totals[from - 1]) / (totals[from] - totals[from - 1])) * 0.8) / 0.2)) : 1;
      };
      [bodies, heads].forEach((m, k) => m.place((o, n) => { const [x, z] = at(order[n], n), s = grown(n) * (0.92 + noise(n, 7) * 0.2); o.position.set(x, k ? 0.5 * s : 0, z); o.scale.setScalar(s); }));
    },
  };
  return model;
}

/* A class at work, with something on the table for each subject. */
function classes(): Model {
  const keys = range(12).map((i) => box(0.2, 0.07, 0.17, i === 11 ? C.gold : i % 4 === 3 ? C.teal : C.paper, [-0.39 + (i % 4) * 0.26, 0.16, -0.12 + Math.floor(i / 4) * 0.28], 0.02));
  const finance = group([0, 0, 0], group([-1.2, 0, 0.1], coins(6, 0.42)), group([-0.35, 0, -0.5], coins(10, 0.42)), turn(group([0.95, 0.35, 0.3], box(1.25, 0.16, 1.6, C.navy, [0, 0, 0.05], 0.05), box(1.02, 0.05, 0.36, C.mint, [0, 0.15, -0.45], 0.02), ...keys), -0.2, 0.55));

  const wheel = (x: number, z: number) => turn(solid(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 28), C.deep, [x, 0.3, z]), 0, Math.PI / 2);
  const bus = group([0, 0, 0], box(2.9, 1.15, 0.95, C.gold, [0, 0.28, 0], 0.12), ...range(4).map((i) => box(0.46, 0.44, 0.99, C.navy, [-1.02 + i * 0.56, 0.78, 0], 0.03)), box(0.34, 0.92, 0.99, C.navy, [1.12, 0.36, 0], 0.03), box(2.94, 0.1, 0.99, C.paper, [0, 0.58, 0], 0.02), ...[-0.85, 0.7].flatMap((x) => [wheel(x, 0.44), wheel(x, -0.44)]));
  const transport = group([0, 0, 0], rod(2.3, 2.3, 0.05, C.navy, [0, 0, 0], 56), turn(bus, -0.35), group([1.75, 0.04, 0.95], rod(0.04, 0.04, 1.3, C.paper), box(0.5, 0.42, 0.06, C.teal, [0, 1.2, 0], 0.04)));

  const lens = turn(group([0, 1.75, 0.2], rod(0.46, 0.5, 0.5, C.deep, [0, 0, 0], 48), rod(0.34, 0.34, 0.04, C.teal, [0, 0.49, 0], 48), rod(0.15, 0.15, 0.02, C.paper, [0.1, 0.525, -0.1], 24)), 0, Math.PI / 2);
  const flash = paint(C.paper, { emissive: "#fff2cf", emissiveIntensity: 0 });
  const camera = group([0, 0, 0], ...[-0.8, 0, 0.8].map((x, i) => cord([[0, 1.1, 0], [x / 2, 0.55, i === 1 ? -0.3 : 0.15], [x, 0, i === 1 ? -0.6 : 0.3]], 0.05, C.gold)), box(1.9, 1.15, 0.6, C.paper, [0, 1.15, 0], 0.12), box(1.92, 0.4, 0.62, C.teal, [0, 1.5, 0], 0.06), box(0.75, 0.3, 0.5, C.paper, [0, 2.26, 0], 0.08), box(0.5, 0.17, 0.05, flash, [0, 2.32, 0.26], 0.02), rod(0.11, 0.11, 0.1, C.gold, [0.68, 2.29, 0]), lens);

  // A hand signing "I love you" in ASL. Thumb, index and little finger are out.
  const skin = "#c4926a";
  const finger = (x: number, y: number, long: number, r: number, lean = 0) => turn(group([x, y, 0], solid(new THREE.CapsuleGeometry(r, long, 8, 20).translate(0, long / 2, 0), skin)), 0, 0, lean);
  const hand = group([0, 0.1, 0], rod(0.33, 0.38, 0.75, C.teal, [0, -0.1, 0]), box(1.02, 1, 0.42, skin, [0, 0.55, 0], 0.2),
    finger(-0.36, 1.4, 0.85, 0.135, 0.06), finger(0.39, 1.35, 0.62, 0.115, -0.12), finger(-0.42, 0.85, 0.72, 0.14, 1.05),
    ...[-0.11, 0.15].map((x) => group([x, 1.45, 0.06], solid(new THREE.CapsuleGeometry(0.135, 0.32, 8, 20), skin, [0, -0.08, 0.19]), ball(0.15, skin, [0, 0.06, 0.02]))));

  const all = table([finance, transport, camera, hand].map((g) => size(g, 1.15)), { top: C.honey, foot: C.teal, people: [C.gold, C.teal, C.paper, C.mint] });
  const board = group([0, 0, -4.4], box(8.6, 3.5, 0.2, C.honey, [0, 1.8, 0], 0.03), box(8.2, 3.1, 0.24, C.pine, [0, 2, 0.02], 0.02), ...range(3).map((i) => box([3.2, 2.4, 2.8][i], 0.07, 0.02, C.mint, [-2, 4.3 - i * 0.45, 0.15], 0)), ...[-3.6, 3.6].map((x) => box(0.18, 1.9, 0.18, C.honey, [x, 0, 0])));
  return {
    root: group([0, 0, 0], slab(12.4, 10, "#0f4468", [0, -0.16, -0.6], 0.16), board, ...all.parts),
    views: [{ eye: [-8, 8, 20], at: [0, 2.3, -0.4] }, { eye: [5, 6.8, 20.5], at: [0, 2.4, -0.4] }],
    alive: true,
    update(frame) {
      all.change(frame);
      bus.position.y = Math.abs(Math.sin(frame.time * 4)) * 0.03;
      hand.rotation.z = Math.sin(frame.time * 1.6) * 0.07;
      flash.emissiveIntensity = Math.max(0, Math.sin(frame.time * 0.9)) ** 24 * 1.2;
    },
  };
}

/* One laptop, reaching people one line at a time. */
function question(): Model {
  const glow = paint(C.sand, { emissive: "#ffe0a0", emissiveIntensity: 0.35 });
  const laptop = group([0, 0.1, 0], box(3.4, 0.18, 2.2, C.navy, [0, 0, 0.6], 0.07), ...range(4).flatMap((r) => range(10).map((k) => box(0.22, 0.03, 0.2, C.teal, [-1.27 + k * 0.28, 0.18, 0 + r * 0.27], 0))),
    turn(group([0, 0.12, -0.5], box(3.4, 2.3, 0.14, C.navy, [0, 0, 0], 0.06), box(3.1, 2, 0.05, glow, [0, 0.15, 0.07], 0.01), cut(polygon([[0, 0.55], [1.15, 0.95], [0, 1.35], [-1.15, 0.95]]), 0.05, C.navy, [0, 0.35, 0.12], 0.01), box(1.1, 0.38, 0.05, C.navy, [0, 0.78, 0.1], 0.02), box(0.04, 0.5, 0.04, C.gold, [0.95, 0.72, 0.14], 0)), 0, -0.2));
  const spots = ([[-5, 2.7], [-5.5, -0.4], [-4, -3.4], [-1.2, -4.6], [1.9, -4.5], [4.5, -3], [5.6, 0], [4.8, 3], [-2.6, 4.3], [2.4, 4.4]] as const).map(([x, z], i) => {
    const line = cord([[0, 1.6, -0.3], [x * 0.35, 3.1, z * 0.35], [x * 0.75, 2.5, z * 0.75], [x, 0.32, z]] as V3[], 0.045, i % 2 ? C.navy : "#b57f22");
    const base = [C.paper, C.teal, C.honey][i % 3], look = [C.navy, C.gold, C.pine, C.teal][(i * 3) % 4];
    const who = i % 4 === 1 ? turn(rider(look, C.sand, C.navy, 1.1), x > 0 ? Math.PI : 0) : person(look, C.sand, 1.2);
    return { line, g: group([x, 0, z], rod(0.85, 0.9, 0.2, base, [0, 0, 0], 40), group([0.1, 0.2, 0], who)) };
  });
  return {
    root: group([0, 0, 0], laptop, ...spots.map((s) => s.g), group([0, 0, 0], ...spots.map((s) => s.line)), ...[[-3.2, -5.6], [3.6, -5.4]].map(([x, z]) => group([x, 0, z], tree(C.pine, 1.2)))),
    views: [{ eye: [-9.5, 11, 21], at: [0, 1, 0] }, { eye: [6, 13, 22], at: [0, 0.9, 0] }],
    update({ p }) {
      spots.forEach(({ line, g }, i) => {
        const t = ease(p, 0.05 + i * 0.045, 0.28 + i * 0.045), hop = ease(p, 0.24 + i * 0.045, 0.36 + i * 0.045);
        line.grow(t); line.visible = t > 0.01;
        g.children[1].position.y = 0.2 + Math.sin(hop * Math.PI) * 0.5;
      });
    },
  };
}
export const models: Models = { call, hiring, classes, question };
