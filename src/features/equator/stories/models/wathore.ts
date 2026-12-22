import { C, box, clamp, cut, ease, group, hoop, mix, noise, person, range, rod, sheet, sign, slab, turn, type Backdrop, type Model, type Models, type V3 } from "./kit";

/* Three stops, with the audit behind them. */
function path(): Model {
  const ledger = sheet(5.4, 4, (c) => {
    c.fillStyle = C.navy; c.fillRect(0, 0, 5.4, 0.55); c.fillStyle = C.mint; range(6).forEach((i) => c.fillRect(0, 1.1 + i * 0.55, 5.4, 0.03)); [2.2, 3.3, 4.4].forEach((x) => c.fillRect(x, 0.55, 0.03, 3.5));
    range(6).forEach((r) => { c.fillStyle = C.navy; c.fillRect(0.3, 0.8 + r * 0.55, 0.9 + noise(r) * 0.7, 0.1); c.fillStyle = C.teal; [2.45, 3.55].forEach((x, k) => c.fillRect(x, 0.8 + r * 0.55, 0.3 + noise(r, k + 2) * 0.4, 0.1)); });
  }, [-1.2, 0.2, -2.6]);
  const ticks = range(6).map((r) => { const t = cut((s) => { s.moveTo(-0.2, 0.02); s.lineTo(-0.12, 0.1); s.lineTo(-0.03, 0.01); s.lineTo(0.18, 0.24); s.lineTo(0.26, 0.16); s.lineTo(-0.03, -0.14); s.closePath(); }, 0.06, C.gold, [1.0, 3.26 - r * 0.55, -2.5]); return t; });
  const names = ["Temple", "PwC", "Ross"], spots: V3[] = [[-3.7, 0.9, 1.9], [0, 1.35, 1.1], [3.7, 1.8, 0.3]];
  const stones = spots.map(([x, y, z], i) => { const s = sign(names[i], 0.62, i === 2 ? C.navy : C.paper, i === 2 ? C.gold : C.navy); s.position.set(0, 0.12, 1.33); return group([x, 0, z], rod(1.28, 1.36, y, [C.mint, C.teal, C.gold][i], [0, 0, 0], 64), rod(1.3, 1.3, 0.06, C.paper, [0, y, 0], 64), s); });
  const walker = group([0, 0, 0], person(C.navy, C.sand, 1.35));
  return {
    root: group([0, 0, 0], slab(12, 7.6, "#7fc4be", [0, 0, 0], 0.2), ledger, ...ticks, ...stones, walker, rod(0.32, 0.36, 0.7, C.navy, [3.9, 0.2, -2.6]), ...range(4).map((i) => turn(rod(0.05, 0.05, 1.2, [C.gold, C.paper, C.teal, C.gold][i], [3.8 + i * 0.09, 0.5, -2.6], 6), 0, 0, 0.18 - i * 0.13))),
    views: [{ eye: [-10, 8, 20], at: [-0.4, 1.9, 0] }, { eye: [6, 7.6, 20], at: [0.3, 2, 0] }],
    update({ p }) {
      ticks.forEach((t, i) => { const s = ease(p, 0.08 + i * 0.05, 0.14 + i * 0.05); t.scale.setScalar(Math.max(s, 0.0001)); t.visible = s > 0.01; });
      const hop = (a: V3, b: V3, t: number) => walker.position.set(mix(a[0], b[0], t), mix(a[1], b[1], t) + 0.06 + Math.sin(t * Math.PI) * 1.3, mix(a[2], b[2], t));
      if (p < 0.55) hop(spots[0], spots[1], ease(p, 0.3, 0.46)); else hop(spots[1], spots[2], ease(p, 0.6, 0.78));
    },
  };
}

/* Sticky notes sort themselves into three ideas. */
function ross(): Model {
  const draw: ((c: CanvasRenderingContext2D) => void)[] = [
    (c) => { range(3).forEach((i) => c.fillRect(0.22, 0.3 + i * 0.22, 0.75 - i * 0.16, 0.09)); },
    (c) => { range(3).forEach((i) => c.fillRect(0.26 + i * 0.26, 0.9 - 0.25 * (i + 1), 0.16, 0.25 * (i + 1))); },
    (c) => { c.lineWidth = 0.09; c.beginPath(); c.arc(0.6, 0.6, 0.27, 0, 7); c.stroke(); },
    (c) => { c.lineWidth = 0.09; c.beginPath(); c.moveTo(0.28, 0.6); c.lineTo(0.9, 0.6); c.moveTo(0.68, 0.38); c.lineTo(0.9, 0.6); c.lineTo(0.68, 0.82); c.stroke(); },
  ];
  const colors = [C.gold, C.teal, C.paper];
  const notes = range(12).map((i) => {
    const kind = i % 3, row = Math.floor(i / 3), n = sheet(1.2, 1.2, (c) => { c.fillStyle = c.strokeStyle = C.navy; draw[(i * 3 + row) % 4](c); }, [0, 0, 0], colors[kind]);
    return { n, from: [-4.3 + noise(i, 3) * 8.4, 1 + noise(i, 8) * 3.6, (noise(i, 5) - 0.5) * 0.9] as V3, to: [-3.6 + kind * 3 + (row % 2) * 1.32 - 0.05, 3.3 - Math.floor(row / 2) * 1.35, 0] as V3 };
  });
  return {
    root: group([0, 0, 0], slab(12, 5.6, C.honey, [0, 0, 0.6], 0.16), box(10.6, 5, 0.22, C.navy, [0, 0.66, -1.9], 0.05), box(10.9, 0.2, 0.4, C.paper, [0, 0.5, -1.85]), ...[-4.6, 4.6].map((x) => box(0.24, 5.6, 0.24, "#a8763b", [x, 0.16, -2.1])), ...notes.map((n) => n.n),
      group([-4, 0.16, 1.6], person(C.teal, C.sand, 1.5)), group([-2.6, 0.16, 2.1], person(C.navy, C.sand, 1.4)), group([3.9, 0.16, 1.9], person(C.pine, C.sand, 1.5))),
    views: [{ eye: [-11, 6, 20], at: [0, 2.5, 0] }, { eye: [4, 5, 20.5], at: [0, 2.6, 0] }],
    update({ p }) {
      notes.forEach(({ n, from, to }, i) => { const t = ease(p, 0.14 + i * 0.035, 0.42 + i * 0.035); n.position.set(mix(from[0], to[0], t), mix(from[1], to[1], t), -1.74 + Math.sin(t * Math.PI) * 1.6 + i * 0.004 * (1 - t)); n.rotation.z = from[2] * (1 - t); });
    },
  };
}

/* Two halves of one circle. A ring joins for every milestone. */
function blda(): Model {
  const half = (side: number, color: string, name: string, ink: string) => {
    const h = cut((s) => { s.absarc(0, 0, 2, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); s.closePath(); }, 0.8, color, [0, 0, 0], 0.06);
    const s = sign(name, 0.62, ink, color); s.position.set(side * 0.92, -0.32, 0.48); h.add(s); return h;
  };
  const left = half(-1, C.navy, "BLDA", C.paper), right = half(1, C.gold, "UBLDA", C.navy);
  const core = group([0, 4.6, 0.2], left, right);
  const rings = range(4).map((i) => hoop(2.52 + i * 0.52, 0.19, [C.teal, C.paper, C.pine, C.gold][i], [0, 4.6, 0.2]));
  return {
    root: group([0, 0, 0], core, ...rings, box(3.2, 0.5, 2, C.navy, [0, 0, 0], 0.1), ...range(6).map((i) => group([[-5, -4, -3, 3, 4.1, 5.1][i], 0, 2 + (i % 2) * 0.5], person([C.navy, C.gold, C.teal, C.gold, C.navy, C.pine][i], C.sand, 1.1)))),
    views: [{ eye: [-10, 6, 21], at: [0, 4, 0] }, { eye: [6, 5.4, 22], at: [0, 4, 0] }],
    update({ p, step }) {
      const t = 1 - ease(p, 0.05, 0.4); left.position.x = -0.06 - t * 1.6; right.position.x = 0.06 + t * 1.6;
      rings.forEach((r, i) => { const s = ease(clamp(step - i + 1)); r.scale.setScalar(Math.max(0.0001, s)); r.visible = s > 0.01; r.rotation.y = (1 - s) * 2.4; });
    },
  };
}
export const models: Models = { path, ross, blda };
export const backdrop: Backdrop = { key: "ross", p: 1, pick: 0, view: { eye: [0, 4, 15], at: [0, 1.4, 0] } };
