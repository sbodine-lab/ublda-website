import * as THREE from "three";
import { C, ball, box, clamp, cut, ease, group, house, many, mix, noise, paint, person, polygon, range, rider, rod, size, slab, solid, tree, turn, type Backdrop, type Model, type Models, type V3, cord } from "./kit";

/* Four houses at dusk. The lights come on one by one. */
function four(): Model {
  const panes = range(4).map(() => paint("#24506b", { emissive: "#ff9a3c", emissiveIntensity: 0 }));
  const walls = [C.paper, C.mint, C.honey, C.paper];
  const lamp = (x: number) => group([x, 0.2, 3.2], rod(0.05, 0.07, 2.2, C.deep), ball(0.17, paint("#fff0c4", { emissive: "#ffcf70", emissiveIntensity: 0.8 }), [0, 2.3, 0]));
  return {
    root: group([0, 0, 0], slab(12.8, 3.6, C.pine, [0, 0, -0.8], 0.2), slab(12.8, 0.8, C.paper, [0, 0, 1.5], 0.2), slab(12.8, 1.9, C.deep, [0, 0, 2.95], 0.12), ...range(7).map((i) => box(0.9, 0.02, 0.09, C.sand, [-5.4 + i * 1.8, 0.12, 3], 0)),
      ...range(4).map((i) => group([-4.65 + i * 3.1, 0.2, -0.6], house({ wall: walls[i], roof: ["#134a73", C.teal, "#134a73", "#a8763b"][i], door: [C.gold, C.navy, C.pine, C.teal][i], pane: panes[i] }, 1.42), box(0.7, 0.03, 1.4, C.paper, [0, 0, 1.6], 0))),
      ...range(3).map((i) => group([-3.1 + i * 3.1, 0.2, -1.5], tree([C.teal, "#2d7a6d", C.teal][i], 1.5))), lamp(-3.1), lamp(3.1), group([0.3, 0.2, 1.55], person(C.gold, C.sand)), group([1, 0.2, 1.55], size(rider(C.teal, C.sand, C.paper), 0.95))),
    views: [{ eye: [-12, 6, 19], at: [-0.8, 1.4, 0] }, { eye: [5, 6.4, 21], at: [0, 1.4, 0] }],
    update({ p }) { panes.forEach((m, i) => { const t = ease(p, 0.2 + i * 0.14, 0.28 + i * 0.14); m.emissiveIntensity = t * 0.55; m.color.set("#24506b").lerp(new THREE.Color("#ffd08a"), t); }); },
  };
}

/* A house cut open. Each choice brings its own part forward. */
function lease(): Model {
  const set = (colors: string[]) => { const m = Object.fromEntries(colors.map((c) => [c, paint(c)])); return { m, on: (t: number) => Object.entries(m).forEach(([c, x]) => x.color.set(c).lerp(new THREE.Color("#c3ddd3"), (1 - t) * 0.86)) }; };
  const a = set([C.paper, C.navy, C.gold, C.teal, C.sand, "#dfe9df"]), b = set([C.pine, C.navy, C.gold, C.teal, C.sand, C.olive, C.paper]), c = set([C.gold, C.honey, C.navy, C.paper]);
  const A = a.m, B = b.m, G = c.m;
  const shell = group([0, 0, 0], box(7, 0.2, 4, A[C.navy]), box(7, 0.14, 4, A[C.sand], [0, 2.5, 0]), box(7, 5, 0.16, A[C.paper], [0, 0.2, -1.95]), box(0.16, 5, 4, A[C.paper], [-3.45, 0.2, 0]), box(0.16, 5, 4, A[C.paper], [3.45, 0.2, 0]), box(0.12, 4.9, 3.8, A["#dfe9df"], [0.2, 0.2, 0]),
    cut(polygon([[-3.95, 0], [0, 2.3], [3.95, 0], [3.7, -0.12], [0, 2], [-3.7, -0.12]]), 4.2, A[C.navy], [0, 5.25, 0], 0.01), cut(polygon([[-3.5, 0], [3.5, 0], [0, 2]]), 0.14, A[C.paper], [0, 5.2, -1.95], 0.01),
    // Ramp to the door
    turn(cut(polygon([[0, 0], [3, 0], [0, 0.34]]), 1.3, A[C.gold], [3.55, 0, 1], 0.01), 0), ...range(4).map((i) => box(0.06, 0.8, 0.06, A[C.navy], [3.8 + i * 0.75, 0.28 - i * 0.07, 1.6])), turn(box(2.5, 0.07, 0.07, A[C.navy], [4.93, 1, 1.6]), 0, 0, -0.1),
    // Roll-in shower
    box(2.7, 0.04, 3.2, A[C.teal], [1.85, 2.64, -0.1], 0), rod(0.04, 0.04, 1.7, A[C.navy], [2.8, 2.7, -1.6]), turn(rod(0.05, 0.2, 0.16, A[C.navy], [2.55, 4.3, -1.5]), 0, 0, -0.3), box(0.06, 0.06, 1.2, A[C.navy], [3.33, 3.4, -0.6]), ...range(9).map((i) => box(0.03, 0.4, 0.03, A[C.teal], [2.38 + (i % 3) * 0.12, 3.1 + Math.floor(i / 3) * 0.42 - (i % 2) * 0.16, -1.5 + (i % 2) * 0.1], 0)));
  const life = group([0, 0, 0], group([1.5, 2.68, 0.3], rider(B[C.pine], B[C.sand], B[C.navy], 1)),
    group([-1.8, 2.64, -0.5], box(2.3, 0.4, 1.3, B[C.navy], [0, 0, 0]), box(2.2, 0.2, 1.24, B[C.teal], [0, 0.4, 0], 0.08), box(0.5, 0.2, 0.9, B[C.paper], [-0.75, 0.56, 0], 0.08), box(0.1, 1, 1.3, B[C.navy], [-1.15, 0, 0])),
    group([-2.3, 0.2, 0.7], person(B[C.pine], B[C.sand], 1.3)), group([-1.2, 0.2, 0.9], person(B[C.gold], B[C.sand], 1.4)), group([-1.9, 0.2, -1.2], box(1.9, 0.8, 0.7, B[C.olive]), box(1.9, 0.08, 0.76, B[C.paper], [0, 0.8, 0]), rod(0.2, 0.16, 0.24, B[C.gold], [0.4, 0.88, 0])),
    group([1.8, 0.2, 0], rod(0.75, 0.75, 0.08, B[C.navy], [0, 0.78, 0], 40), rod(0.09, 0.12, 0.8, B[C.navy]), rod(0.2, 0.14, 0.14, B[C.gold], [0, 0.86, 0])), group([2.75, 0.2, 0.1], person(B[C.teal], B[C.sand], 1.25)), group([0.85, 0.2, 0.2], person(B[C.pine], B[C.sand], 1.3)));
  const flow = range(9).map((i) => { const g = turn(solid(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 32), i % 2 ? G[C.gold] : G[C.honey]), 0, Math.PI / 2 - 0.2); return g; });
  const money = group([0, 0, 0], group([-5.3, 0, 2.6], box(1.5, 1.1, 1.2, G[C.navy]), box(1.6, 0.12, 1.3, G[C.paper], [0, 1.1, 0]), box(0.7, 0.05, 0.12, G[C.gold], [0, 1.2, 0], 0)), ...flow);
  let time0 = 0;
  return {
    root: group([-0.4, 0, 0], shell, life, money, group([-5.4, 0, -1], tree(C.pine, 1.7)), group([5.4, 0, -1], tree(C.teal, 1.6))),
    views: [{ eye: [-8, 8, 22], at: [0, 2.8, 0] }, { eye: [6, 7, 22], at: [0, 2.9, 0] }],
    alive: true,
    update({ on, time }) {
      a.on(on(0)); b.on(Math.max(on(1), on(2) * 0.75)); c.on(on(2));
      time0 = time * 0.05;
      flow.forEach((f, i) => { const t = (i / 9 + time0) % 1; f.position.set(mix(-5.3, -1.2, t), 1.4 + Math.sin(t * Math.PI) * 1.7 - t * 0.6, mix(2.6, 1.7, t)); f.scale.setScalar(Math.max(0.0001, on(2) * Math.min(1, t * 8, (1 - t) * 8))); f.visible = on(2) > 0.02; });
    },
  };
}

/* 900 homes, each one drawn. The camera rises as the count does. */
const totals = [4, 65, 750, 900];
function homes(): Model {
  const order = range(900).map((i) => ({ x: i % 30, z: Math.floor(i / 30) })).sort((a, b) => Math.hypot(a.x - 14.5, a.z - 14.5) - Math.hypot(b.x - 14.5, b.z - 14.5));
  const S = 0.4, at = ({ x, z }: { x: number; z: number }): [number, number] => [(x - 14.5) * S + (x % 2 ? -0.035 : 0.035), (z - 14.5) * S + (z % 2 ? -0.05 : 0.05)];
  const roofShape = new THREE.CylinderGeometry(0.001, 0.215, 0.13, 4, 1).rotateY(Math.PI / 4).translate(0, 0.065, 0);
  const color = (i: number) => (i < 4 ? C.gold : [C.teal, C.teal, C.mint, "#2d7a86", C.sand, C.teal][Math.floor(noise(i, 3) * 6)]);
  const walls = many(new THREE.BoxGeometry(0.25, 0.17, 0.25).translate(0, 0.085, 0), 900, (i) => (i < 4 ? C.sand : C.paper)), roofs = many(roofShape, 900, color);
  let last = -1;
  const model: Model = {
    root: group([0, 0, 0], walls, roofs),
    views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }],
    update({ step, p }) {
      // Close on the first four, then back until all 900 fit.
      const i = Math.min(Math.floor(step), 2), t = ease(step - i), far = mix([3.4, 8, 22, 25][i], [3.4, 8, 22, 25][i + 1], t), turnBy = -0.7 + p * 0.9 + step * 0.12;
      const eye: V3 = [Math.sin(turnBy) * far * 0.8, far * 0.62, Math.cos(turnBy) * far * 0.8];
      model.views[0] = model.views[1] = { eye, at: [0, -far * 0.035, 0] };
      if (step === last) return;
      last = step;
      const grown = (n: number) => {
        const from = totals.findIndex((t) => n < t); // the choice that adds this home
        if (!from) return 1;
        return ease(clamp((step - from + 1 - ((n - totals[from - 1]) / (totals[from] - totals[from - 1])) * 0.8) / 0.2));
      };
      [walls, roofs].forEach((m, k) => m.place((o, n) => { const [x, z] = at(order[n]), s = grown(n); o.position.set(x, k ? 0.17 * s : 0, z); o.scale.setScalar(s); }));
    },
  };
  return model;
}

/* Raised beds behind a group home. */
function garden(): Model {
  const sprouts: { g: THREE.Group; i: number }[] = [];
  const bed = (x: number, z: number, w: number, k: number) => group([x, 0.2, z], box(w, 0.62, 1.15, "#a8763b", [0, 0, 0], 0.04), box(w - 0.2, 0.05, 0.95, "#4b3622", [0, 0.6, 0], 0),
    ...range(Math.floor(w / 0.5)).flatMap((i) => [0.24, -0.24].map((dz, r) => {
      const n = i * 2 + r + k * 9, kind = Math.floor(noise(n) * 3), h = 0.5 + noise(n, 2) * 0.6;
      const leaf = (y: number, s: number) => { const l = ball(0.15, kind === 2 ? C.teal : "#5f9a5a", [s * 0.12, y, 0]); l.scale.set(1.2, 0.5, 0.8); return l; };
      const g = group([-w / 2 + 0.35 + i * 0.5, 0.64, dz], rod(0.025, 0.03, h, C.pine), leaf(h * 0.4, 1), leaf(h * 0.62, -1), ...(kind === 0 ? [ball(0.15, C.gold, [0, h, 0])] : kind === 1 ? [ball(0.09, "#c4552d", [0.12, h * 0.8, 0.1]), ball(0.09, "#c4552d", [-0.1, h * 0.6, 0.1]), leaf(h, 1)] : [leaf(h * 0.9, 1), leaf(h, -1)]));
      sprouts.push({ g, i: n }); return g;
    })));
  return {
    root: group([0, 0, 0], slab(12.4, 9, "#4f7a58", [0, 0, 0], 0.2), group([1.6, 0.2, -3], house({ wall: C.paper, roof: C.navy, door: C.gold, pane: C.teal }, 2.1)), group([-3.8, 0.2, -3.1], tree(C.pine, 2.2)), group([5.3, 0.2, -2.9], tree(C.teal, 1.7)),
      ...range(9).map((i) => group([-5.8 + i * 0.56, 0.2, -1.5], box(0.42, 1.15, 0.08, C.honey, [0, 0, 0], 0.02))), box(5, 0.1, 0.06, "#a8763b", [-3.6, 0.95, -1.56], 0),
      bed(-3.3, 0.5, 4, 0), bed(3.2, 0.7, 3.6, 1), bed(-2.5, 2.9, 4.6, 2), bed(3.4, 3, 3.2, 3),
      group([0, 0.2, 1.5], turn(size(rider(C.gold, C.sand, C.navy), 1.15), 0.3)), group([0.6, 0.2, 3.5], person(C.teal, C.sand, 1.2)), group([-5.6, 0.2, 1.8], person(C.navy, C.sand, 1.2)), group([0.3, 0.2, -0.3], rod(0.26, 0.2, 0.42, C.teal), turn(rod(0.03, 0.05, 0.5, C.teal, [0.18, 0.18, 0]), 0, 0, -0.9))),
    views: [{ eye: [-11, 9, 19], at: [-0.2, 1.1, 0.4] }, { eye: [6, 8.4, 19], at: [0, 1.1, 0.4] }],
    update({ p }) { sprouts.forEach(({ g, i }) => { const t = ease(p, 0.08 + (i % 11) * 0.03, 0.5 + (i % 7) * 0.05); g.scale.setScalar(Math.max(0.0001, mix(0.12, 1.25, t))); }); },
  };
}
/* The stairs in one house, and a way to another with no stairs. */
function stairs(): Model {
  const wall = "#fbf8ef", steps = range(9).map((i) => box(0.36, 0.28 * (i + 1), 1.3, i % 2 ? C.gold : C.honey, [-0.9 + i * 0.34, 0.2, -0.9], 0.01));
  const old = group([-3, 0, -0.4], box(5.4, 0.2, 3.4, C.navy), box(5.4, 5.2, 0.16, wall, [0, 0.2, -1.65]), box(0.16, 5.2, 3.4, wall, [-2.65, 0.2, 0]), box(0.16, 5.2, 3.4, wall, [2.65, 0.2, 0]), box(1.7, 0.14, 3.2, C.teal, [-1.8, 2.72, 0]), box(0.55, 0.14, 3.2, C.teal, [2.35, 2.72, 0]),
    cut(polygon([[-3.1, 0], [0, 1.9], [3.1, 0], [2.9, -0.12], [0, 1.62], [-2.9, -0.12]]), 3.6, C.navy, [0, 5.45, 0], 0.01), cut(polygon([[-2.7, 0], [2.7, 0], [0, 1.6]]), 0.14, wall, [0, 5.4, -1.65], 0.01),
    ...steps, turn(box(3.7, 0.09, 0.09, C.navy, [0.45, 2.35, -0.25]), 0, 0, 0.69), group([-1.8, 2.86, -0.6], box(1.4, 0.36, 1.5, C.navy), box(1.34, 0.18, 1.44, C.mint, [0, 0.36, 0], 0.07), box(0.8, 0.16, 0.4, C.paper, [0, 0.52, -0.5], 0.06)));
  const way = cord([[-3.4, 0.09, 2.2], [-1, 0.09, 3], [1.6, 0.09, 2.9], [3.7, 0.09, 1.1]], 0.09, C.navy);
  const home = house({ wall: C.paper, roof: C.teal, door: C.gold, pane: "#ffd79a" }, 2.1);
  return {
    root: group([0, 0, 0], slab(12.8, 7.6, "#d5a956", [0, 0, 0.2], 0.05), old, group([-3.9, 0.2, 1.3], person(C.pine, C.sand, 1.3)), group([-4.8, 0.2, 0.9], person(C.teal, C.sand, 1.2)), group([-2.8, 0.05, 2], size(rider(C.navy, C.sand, C.pine), 1.15)),
      group([0, 0, 0], way), group([3.9, 0.05, -0.9], home), group([5.9, 0.05, -2.4], tree(C.pine, 1.9)), group([1.2, 0.05, -2.2], tree(C.teal, 1.6)), group([2.2, 0.05, 1.2], person(C.navy, C.sand, 1.35))),
    views: [{ eye: [-9, 7.5, 21], at: [-0.4, 2.7, 0] }, { eye: [5, 6.6, 21.5], at: [0.1, 2.7, 0] }],
    update({ p }) { way.grow(ease(p, 0.25, 0.7)); },
  };
}
export const models: Models = { four, lease, stairs, homes, garden };
export const backdrop: Backdrop = { key: "four", p: 1, pick: 0, view: { eye: [-1, 4.6, 14.5], at: [0.2, -0.2, 0] } };
