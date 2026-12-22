import * as THREE from "three";
import { C, ball, box, boxShape, clamp, cord, cut, ease, group, many, mix, noise, person, pine, range, rod, sheet, slab, solid, turn, type Backdrop, type Model, type Models, type V3, sign } from "./kit";

/* A logging camp. Trees come down one at a time and the tally goes up. */
function camp(): Model {
  const spots: [number, number][] = [[-3.9, 1.4], [-2.2, 2.4], [-0.5, 1.2], [1.2, 2.3], [2.7, 1.1], [-1.6, 0], [0.9, -0.1]];
  const fallen = spots.map(([x, z], i) => {
    const t = group([0, 0.3, 0], pine(i % 2 ? C.pine : C.teal, 1.05 + noise(i) * 0.25));
    return group([x, 0.24, z], rod(0.16, 0.2, 0.3, "#8a5b2c"), rod(0.13, 0.13, 0.02, C.sand, [0, 0.3, 0]), turn(group([0, 0, 0], t), noise(i, 4) * 0.7 - 0.35));
  });
  const marks = range(7).map((i) => {
    const five = i === 4;
    const m = box(0.13, five ? 1.9 : 1.25, 0.13, C.gold, [i < 4 ? i * 0.36 : five ? 0.54 : 1.72 + (i - 5) * 0.36, five ? 0.62 : 0, five ? 0.12 : 0], 0.04);
    if (five) m.geometry.translate(0, -0.95, 0);
    return five ? turn(m, 0, 0, 1.05) : m;
  });
  const logs = [0, 1, 2, 0.5, 1.5, 1].map((x, i) => {
    const l = rod(0.24, 0.24, 2.3, "#8a5b2c", [4.1 + x * 0.5, 0.48 + (i > 4 ? 0.84 : i > 2 ? 0.42 : 0), 3.9]); l.rotation.x = -Math.PI / 2;
    l.add(rod(0.2, 0.2, 0.02, C.sand, [0, 2.3, 0]), rod(0.2, 0.2, 0.02, C.sand, [0, -0.02, 0])); return l;
  });
  return {
    root: group([0, 0, 0], slab(12, 8.6, C.sand, [0, 0, 0]), ...range(13).map((i) => group([-5.4 + i * 0.9, 0.24, -2.6 - noise(i, 2) * 1.3], pine(i % 3 ? C.pine : C.teal, 1.2 + noise(i, 5) * 0.5))), ...fallen, ...logs,
      group([-4.7, 0.24, 3.5], ...marks), group([3.3, 0.24, 2.6], person(C.navy, C.honey, 0.95)), group([-3.3, 0.24, 0.3], person(C.gold, C.honey, 0.95))),
    views: [{ eye: [-12, 8, 20], at: [-0.4, 1.4, 0.4] }, { eye: [5, 10, 21], at: [0.2, 1.3, 0.4] }],
    update({ p }) {
      fallen.forEach((t, i) => {
        const fall = clamp((p - 0.16 - i * 0.09) / 0.12);
        t.children[2].children[0].rotation.x = fall * fall * 1.36;
        const up = ease(p, 0.24 + i * 0.09, 0.3 + i * 0.09);
        marks[i].scale.y = Math.max(up, 0.0001); marks[i].visible = up > 0.001;
      });
    },
  };
}

/* The ring of answers. Taller is better, and the highest peak is at bar 66. */
const heights = range(96).map((i) => {
  const a = (i / 96) * Math.PI * 2;
  return 0.35 + 0.95 * (0.5 + 0.5 * Math.sin(a * 3 + 0.6)) + 1.9 * Math.exp(-(((i - 66) / 5) ** 2)) + 0.4 * noise(i);
});
const R = 4.5;
const around = (i: number, r = R): [number, number] => { const a = (i / 96) * Math.PI * 2 + 0.6; return [Math.cos(a) * r, Math.sin(a) * r]; };
const ringBars = () => {
  const bars = many(boxShape(0.24, 1, 0.95), 96, (i) => (i === 66 ? C.paper : i % 2 ? C.teal : "#5aa9a5"));
  bars.place((o, i) => { const [x, z] = around(i); o.position.set(x, 0.2, z); o.rotation.y = -((i / 96) * Math.PI * 2 + 0.6) + Math.PI / 2; o.scale.y = heights[i]; });
  return bars;
};
function team(): Model {
  const best = many(new THREE.SphereGeometry(0.21, 24, 16), 10, C.gold), mixed = many(new THREE.BoxGeometry(0.34, 0.34, 0.34), 10, C.paper);
  const spot = (kind: number, i: number, pick: number): V3 => {
    if (pick === 0) { const [x, z] = around(i * 9.6 + kind * 4.8, 3.3); return [x, 0.42, z]; }
    const top = (pick === 1) === (kind === 0), bar = (top ? 66 : 7) + (i % 5) - 2, row = Math.floor(i / 5);
    const [x, z] = around(bar + (row ? 0.4 : 0), R - 0.24 + row * 0.5);
    return [x, 0.42 + heights[bar] + (i % 2) * 0.02, z];
  };
  let from = 0, to = 0;
  return {
    root: group([0, 0, 0], rod(5.3, 5.3, 0.2, C.pine, [0, 0, 0], 96), rod(2.6, 2.6, 0.24, "#0f3f55", [0, 0, 0], 96), ringBars(), best, mixed),
    views: [{ eye: [-9, 12, 19], at: [0, 0.7, 0] }, { eye: [9, 10, 20], at: [0, 0.8, 0] }],
    update({ on, pick }) {
      if (pick !== to) { from = to; to = pick; }
      const t = from === to ? 1 : on(to);
      ([best, mixed] as const).forEach((m, kind) => m.place((o, i) => {
        const a = spot(kind, i, from), b = spot(kind, i, to), k = ease(t, i * 0.03, 0.72 + i * 0.03);
        o.position.set(mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(k * Math.PI) * 1.6, mix(a[2], b[2], k));
      }));
    },
  };
}

/* The printer nobody liked. Each sheet in the pile is 20,000 sales. */
function printer(): Model {
  const page = sheet(1.9, 2.4, (c) => { c.fillStyle = C.teal; range(6).forEach((i) => c.fillRect(0.3, 0.4 + i * 0.28, 1.3 - noise(i) * 0.6, 0.09)); }, [-2.3, 3.1, -0.6]);
  const pile = range(20).map((i) => group([2.9 + noise(i) * 0.12, 0.1 + i * 0.17, 0.6 + noise(i, 2) * 0.12], turn(box(2.1, 0.15, 2.7, i % 2 ? C.paper : "#e6e0d0", [0, 0, 0], 0.02), noise(i, 3) * 0.12 - 0.06)));
  return {
    root: group([0, 0, 0], slab(12, 6.6, C.navy, [0, 0, 0.3], 0.1),
      group([-2.3, 0.1, 0.2], ...[-1.8, 1.8].flatMap((x) => [1.2, -1.2].map((z) => rod(0.2, 0.26, 0.26, C.deep, [x, 0, z]))),
        box(4.7, 1.6, 3.4, C.olive, [0, 0.22, 0], 0.22), box(4.1, 1.1, 2.6, "#a29d4c", [-0.1, 1.7, -0.2], 0.28), box(3, 0.7, 0.4, C.deep, [-0.1, 0.72, 1.62], 0.08), turn(box(2.5, 0.09, 1.5, C.sand, [-0.1, 0.62, 2.2], 0.03), 0, 0.12),
        box(1.1, 0.46, 0.14, C.navy, [-1.2, 1.32, 1.7], 0.05), ...range(4).map((i) => solid(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 20).rotateX(Math.PI / 2), [C.gold, C.mint, C.gold, C.sand][i], [0.4 + i * 0.32, 1.52, 1.74])),
        box(0.7, 1.9, 1.2, C.teal, [2.35, 0.8, -0.4], 0.16), turn(rod(0.05, 0.05, 1.8, C.navy, [2.2, 2.5, -0.9]), 0, 0, -0.4), ball(0.13, C.gold, [2.9, 4.16, -0.9])),
      turn(page, 0, -0.22), ...pile, group([5, 0.1, 2.2], person(C.teal, C.sand, 1.1)), group([-5.2, 0.1, 2.5], person(C.gold, C.sand, 1.1))),
    views: [{ eye: [-9, 7, 21], at: [0, 1.8, 0.2] }, { eye: [7, 7.5, 21], at: [0.1, 1.8, 0.2] }],
    update({ step }) {
      pile.forEach((s, i) => {
        const gone = i < 10 ? 0 : clamp(step * 1.8 - (19 - i) * 0.08);
        s.position.y = 0.1 + i * 0.17 + ease(gone) * 1.2; s.visible = gone < 1; s.scale.setScalar(Math.max(0.0001, 1 - ease(gone)));
      });
    },
  };
}

/* 214 students, one for every thousand, and three lines through one problem. */
function students(): Model {
  const seats = range(11).flatMap((r) => { const n = 14 + Math.round(r * 1.1); return range(n).map((i) => ({ r, a: -0.95 + (1.9 * i) / (n - 1) })); }).slice(0, 214);
  const place = (m: ReturnType<typeof many>, y: number) => m.place((o, i) => { const { r, a } = seats[i]; const d = 2.6 + r * 0.55; o.position.set(Math.sin(a) * d, 0.16 + y, Math.cos(a) * d - 3.4); o.scale.setScalar(1.3); });
  const color = (i: number) => [C.navy, C.pine, C.navy, C.gold, C.paper, C.navy, C.teal][Math.floor(noise(i, 7) * 7)];
  const bodies = many(new THREE.CylinderGeometry(0.09, 0.15, 0.42, 16).translate(0, 0.21, 0), 214, color), heads = many(new THREE.SphereGeometry(0.105, 16, 12), 214, C.sand);
  place(bodies, 0); place(heads, 0.67);
  const hall = cut((s) => { s.absarc(0, 0, 9, Math.PI / 2 - 1.08, Math.PI / 2 + 1.08); s.lineTo(-1.2, 0); s.lineTo(1.2, 0); s.closePath(); }, 0.12, C.paper, [0, 0.08, -3.4], 0.02);
  hall.rotation.x = Math.PI / 2;
  const straight = cord([[-4.6, 1.2, -3], [0, 2.6, -3], [4.6, 4, -3]], 0.09, C.gold), curve = cord([[-4.6, 3.4, -3], [-2.8, 1.5, -3], [-0.6, 2, -3], [1, 3.6, -3], [3, 3, -3], [4.6, 1.3, -3]], 0.09, C.teal);
  const stair = cord(range(6).flatMap((i): V3[] => [[-4.6 + i * 1.6, 1.1 + i * 0.6, -3], [-3.1 + i * 1.6, 1.1 + i * 0.6, -3]]).slice(0, 11), 0.09, C.paper);
  return {
    root: group([0, 0, 0], hall, bodies, heads, box(10.4, 4.9, 0.2, C.navy, [0, 0.2, -3.3]), group([0, 0, 0], straight, curve, stair), rod(1.7, 1.7, 0.12, C.gold, [0, 0, -2]), group([0, 0.12, -2], person(C.navy, C.sand, 1.1))),
    views: [{ eye: [-4, 13, 22], at: [0, 1.6, -0.6] }, { eye: [2.5, 9.6, 21], at: [0, 2, -0.8] }],
    update({ p }) { straight.grow(ease(p, 0.12, 0.42)); curve.grow(ease(p, 0.34, 0.66)); stair.grow(ease(p, 0.56, 0.9)); },
  };
}
/* Three towers of film cans against the 10 percent line. Heights are to scale. */
function netflix(): Model {
  const scale = 0.5, disc = (h: number, color: string, y: number) => rod(1.15, 1.15, h * 0.93, color, [0, y, 0], 48);
  const stack = (total: number, n: number, colors: string[]) => { const h = (total * scale) / n; return group([0, 0, 0], ...range(n).map((i) => disc(h, colors[i % colors.length], i * h))); };
  const towers = [stack(6.58, 1, [C.paper]), stack(8.43, 50, [C.teal, C.mint]), stack(10.06, 51, [C.gold, C.teal, C.paper])];
  const reel = (color: string) => { const r = cut((s) => { s.absarc(0, 0, 1, 0, Math.PI * 2); range(5).forEach((i) => { const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.24, 0, Math.PI * 2, true); s.holes.push(h); }); }, 0.12, color); return r; };
  const flag = sign("10%", 0.95, C.navy, C.honey); flag.position.set(-5.3, 5.5, -1.7);
  return {
    root: group([0, 0, 0], slab(12.6, 6.4, C.navy, [0, 0, 0], 0.2),
      ...[-5.3, 5.3].map((x) => rod(0.08, 0.1, 5.2, C.paper, [x, 0.2, -1.7])), turn(rod(0.07, 0.07, 10.7, C.gold, [5.35, 5.2, -1.7]), 0, 0, Math.PI / 2), flag,
      ...towers.map((t, i) => group([-3.2 + i * 3.2, 0.2, -0.6], t)),
      group([-3.2, 0.2, 1.7], person(C.paper, C.sand, 1.05)), group([-0.35, 0.2, 1.7], person(C.teal, C.sand, 1.05)), group([0.4, 0.2, 2.1], person(C.mint, C.sand, 1.05)),
      ...[C.gold, C.teal, C.paper].map((c, i) => group([2.45 + i * 0.75, 0.2, 1.7 + (i % 2) * 0.35], person(c, C.sand, 1.05))),
      group([-5.2, 1.2, 1.9], turn(reel(C.gold), 0.5, -0.12)), group([5.4, 1.2, 1.2], turn(reel(C.teal), -0.5, -0.12))),
    views: [{ eye: [-9, 7, 22], at: [0, 2.7, 0] }, { eye: [5, 5.6, 22], at: [0.1, 2.8, 0] }],
    update({ step }) { towers.forEach((t, i) => { const s = i ? ease(clamp(step - i + 1)) : 1; t.scale.y = Math.max(s, 0.0001); t.visible = s > 0.01; }); },
  };
}
export const models: Models = { camp, team, printer, netflix, class: students };
export const backdrop: Backdrop = { key: "team", p: 1, pick: 0, view: { eye: [0, 16, 20], at: [0, -1.5, 1.5] } };
