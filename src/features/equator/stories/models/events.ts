import * as THREE from "three";
import { mark } from "./mark";
import { C, ball, box, boxShape, cord, cut, ease, group, hoop, house, many, mix, noise, person, polygon, range, rider, rod, sign, tree, turn, type Model, type Models } from "./kit";

/* Every past event is a small island. They spin out of the middle of the page,
   circle the UBLDA mark and come forward when picked. The order matches `past`
   in pastEvents.ts. */
const island = (top: string, side: string, ...things: THREE.Object3D[]) =>
  group([0, 0, 0], rod(3, 2.9, 0.3, top, [0, -0.3, 0], 72), rod(2.88, 1.5, 0.75, side, [0, -1.05, 0], 72), ...things);

const host = (y: number, h = 0.9) => { const s = sign("BLDA", h, C.navy, C.paper); s.position.y = y; return s; };

/* December panel. Four speakers behind one table. */
function panel() {
  const bubble = (x: number, y: number, color: string) => {
    const b = cut((s) => { s.moveTo(-0.5, 0); s.lineTo(-0.1, 0); s.lineTo(-0.16, -0.26); s.lineTo(0.14, 0); s.lineTo(0.5, 0); s.quadraticCurveTo(0.68, 0, 0.68, 0.2); s.lineTo(0.68, 0.5); s.quadraticCurveTo(0.68, 0.7, 0.5, 0.7); s.lineTo(-0.5, 0.7); s.quadraticCurveTo(-0.68, 0.7, -0.68, 0.5); s.lineTo(-0.68, 0.2); s.quadraticCurveTo(-0.68, 0, -0.5, 0); }, 0.12, color, [0, 0, 0], 0.02);
    return group([x, y, -0.5], b, ...range(3).map((i) => ball(0.065, color === C.paper ? C.navy : C.paper, [(i - 1) * 0.26, 0.35, 0.09])));
  };
  const talk = [bubble(-1.65, 2.45, C.gold), bubble(-0.1, 2.75, C.paper), bubble(1.5, 2.4, C.teal)];
  return {
    root: island("#174a73", C.navy,
      ...[C.teal, C.gold, C.mint, C.paper].map((color, i) => group([-1.8 + i * 1.2, 0, -0.55 - (i === 1 || i === 2 ? 0.25 : 0)], person(color, C.sand, 1.65))),
      box(4.9, 0.14, 1.05, C.paper, [0, 1.02, 0.45]), box(4.7, 1.02, 0.12, C.honey, [0, 0, 0.8], 0.02),
      ...range(4).map((i) => rod(0.07, 0.06, 0.2, C.teal, [-1.7 + i * 1.15, 1.16, 0.5])), ...talk),
    live: (t: number) => talk.forEach((b, i) => { b.scale.setScalar(0.92 + Math.sin(t * 1.7 + i * 2.1) * 0.1); }),
  };
}

/* Lloyd Lewis joined on screen from Colorado. */
function lewis() {
  const ridge = (points: [number, number][], color: string, z: number) => cut(polygon([[-2.1, 0], ...points, [2.1, 0]]), 0.06, color, [0, 0, z], 0);
  const sun = ball(0.3, C.gold, [0.9, 1.75, -0.14]); sun.scale.z = 0.3;
  const screen = group([0, 0.95, -1], box(4.3, 2.5, 0.1, C.sand, [0, 0, -0.24], 0), sun,
    ridge([[-2.1, 0.9], [-1.5, 1.3], [-0.9, 0.9], [-0.1, 1.75], [0.7, 1], [1.4, 1.45], [2.1, 1.1]], C.teal, -0.08), ridge([[-2.1, 0.5], [-1.2, 0.95], [-0.4, 0.55], [0.8, 1.1], [1.6, 0.6], [2.1, 0.8]], C.pine, 0.02),
    box(4.6, 0.18, 0.5, C.navy, [0, -0.16, -0.08], 0.04), box(4.6, 0.18, 0.5, C.navy, [0, 2.42, -0.08], 0.04), ...[-2.22, 2.22].map((x) => box(0.18, 2.7, 0.5, C.navy, [x, -0.12, -0.08], 0.04)));
  return {
    root: island(C.teal, "#2d7a86", screen, ...[-1.3, 1.3].map((x) => box(0.22, 0.85, 0.4, C.navy, [x, 0, -1.1])),
      ...([[-1.7, 0.7, C.gold], [-0.5, 1.15, C.navy], [1.75, 0.7, C.paper]] as const).map(([x, z, color]) => group([x, 0, z], person(color, C.sand, 1.05))), group([0.75, 0, 1.15], turn(rider(C.pine, C.sand, C.navy, 1), Math.PI / 2))),
    live: (t: number) => { sun.position.y = 1.72 + Math.sin(t * 0.7) * 0.14; },
  };
}

/* Andrew Parker on homes that fit the people in them. */
function parker() {
  const smoke = range(3).map((i) => ball(0.17, C.paper, [0.85, 3 + i * 0.4, -0.95]));
  return {
    root: island("#5d8f6b", "#8a5a3c",
      group([0, 0, -0.55], box(2.9, 0.24, 2.3, C.paper, [0, 0, 0], 0.02), group([0, 0.24, 0], house({ wall: C.paper, roof: C.teal, door: C.navy, pane: C.honey }, 1.45))),
      box(1.1, 0.24, 0.85, "#b06f35", [0, 0, 1], 0.01), cut(polygon([[0, 0], [1.75, 0], [0, 0.24]]), 0.84, "#b06f35", [0.55, 0, 1], 0.005),
      ...range(3).map((i) => rod(0.03, 0.03, 0.55, C.navy, [0.6 + i * 0.75, 0.2 - i * 0.09, 1.4])), turn(box(1.7, 0.06, 0.06, C.navy, [1.36, 0.68, 1.4], 0.01), 0, 0, -0.12),
      group([-1.35, 0, 1.45], rider(C.gold, C.sand, C.navy, 0.95)), group([-2.15, 0, -0.4], tree(C.pine, 1.25)), group([2.15, 0, -0.6], tree("#2d7a6d", 1.05)), ...smoke),
    live: (t: number) => smoke.forEach((s, i) => { const k = (t * 0.22 + i / 3) % 1; s.position.set(0.72 + k * 0.35, 2.75 + k * 1.1, -0.98); s.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI))); }),
  };
}

/* BLDA hosted the next two, so each island has a BLDA sign.
   The RossAbilities conference. A stage, a speaker and an audience. */
function conference() {
  const line = (t: number) => ({ x: mix(-2.25, 2.25, t), y: 3.05 - Math.sin(t * Math.PI) * 0.5 });
  const flags = range(9).map((i) => { const { x, y } = line((i + 0.5) / 9); return cut(polygon([[-0.17, 0], [0.17, 0], [0, -0.38]]), 0.03, [C.teal, C.gold, C.navy][i % 3], [x, y, -1.05], 0); });
  return {
    root: island(C.gold, "#a8763b", box(4.7, 0.35, 1.7, C.paper, [0, 0, -1.1]), box(4.3, 2.2, 0.12, C.navy, [0, 0.35, -1.7], 0.03),
      ...[-2.25, 2.25].map((x) => rod(0.06, 0.07, 2.75, C.navy, [x, 0.35, -1.05])), cord(range(9).map((i) => { const { x, y } = line(i / 8); return [x, y, -1.05]; }), 0.025, C.navy), ...flags,
      group([0, 2.5, -1.7], ...[-0.7, 0.7].map((x) => rod(0.05, 0.05, 0.25, C.navy, [x, 0, 0])), host(0.1, 0.72)),
      group([0.35, 0.35, -1.05], person(C.teal, C.sand, 1.3)), group([-0.45, 0.35, -0.75], box(0.75, 0.95, 0.45, C.honey, [0, 0, 0], 0.03), turn(box(0.85, 0.07, 0.55, C.navy, [0, 0.95, 0]), 0, 0.2)),
      ...range(9).map((i) => { const r = i < 4 ? 0 : 1, k = r ? i - 4 : i; return group([(k - (r ? 2 : 1.5)) * 0.95, 0, r ? 1.75 : 0.75], person([C.navy, C.paper, C.pine, C.teal][(i * 3) % 4], C.sand, 0.85)); })),
    live: (t: number) => flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 2.2 + i * 0.7) * 0.22; }),
  };
}

/* BLDA’s wheelchair basketball afternoon. The ball goes in every time. */
function basketball() {
  const shot = ball(0.21, "#d9702b"); shot.add(turn(hoop(0.212, 0.012, C.deep), 0.4), turn(hoop(0.212, 0.012, C.deep), 0.4 + Math.PI / 2));
  const lines = [turn(hoop(1.15, 0.025, C.paper, [0.9, 0.012, 0]), 0, Math.PI / 2), turn(hoop(2.65, 0.025, C.paper, [0, 0.012, 0]), 0, Math.PI / 2)];
  const net = range(10).map((i) => { const a = (i / 10) * Math.PI * 2; return cord([[1.5 + Math.cos(a) * 0.36, 2.6, Math.sin(a) * 0.36], [1.5 + Math.cos(a + 0.35) * 0.26, 2.35, Math.sin(a + 0.35) * 0.26], [1.5 + Math.cos(a) * 0.2, 2.1, Math.sin(a) * 0.2]], 0.014, C.paper); });
  return {
    root: turn(island("#d08f52", "#8a5a3c", ...lines, turn(group([-1.7, 0, -1.75], ...[-0.7, 0.7].map((x) => rod(0.05, 0.05, 1.1, C.navy, [x, 0, 0])), host(1.05)), -0.6), group([2.45, 0, 0], rod(0.09, 0.12, 2.9, C.navy), turn(box(0.5, 0.09, 0.09, C.navy, [-0.22, 2.75, 0]), 0)), box(0.1, 1.15, 1.75, C.paper, [2, 2.35, 0], 0.03), box(0.04, 0.5, 0.66, C.teal, [1.94, 2.55, 0], 0), turn(hoop(0.38, 0.035, "#d9702b", [1.5, 2.6, 0]), 0, Math.PI / 2), ...net,
      group([-1.35, 0, 0.35], rider(C.teal, C.sand, C.navy, 1.3)), group([0.35, 0, -1.6], turn(rider(C.gold, C.sand, C.navy, 1.2), -0.7)), group([0.2, 0, 1.75], turn(rider(C.navy, C.sand, C.paper, 1.15), 0.75)), shot), 0.6),
    live(t: number) {
      const k = (t * 0.42) % 1, up = Math.min(k / 0.5, 1), down = ease(k, 0.5, 0.68), back = ease(k, 0.68, 1);
      if (k < 0.5) shot.position.set(mix(-0.75, 1.5, up), mix(1.75, 2.75, up) + Math.sin(up * Math.PI) * 1.25, mix(0.35, 0, up));
      else if (k < 0.68) shot.position.set(1.5, mix(2.75, 0.22, down ** 1.4), 0);
      else shot.position.set(mix(1.5, -0.75, back), mix(0.22, 1.75, back) + Math.abs(Math.sin(back * Math.PI * 2)) * 0.5, mix(0, 0.35, back));
      shot.rotation.z = -t * 5;
    },
  };
}

const R = 5.3;
function swirl(): Model {
  const events = [panel(), lewis(), parker(), conference(), basketball()].map((e, i) => {
    const holder = group([0, 0, 0], e.root);
    holder.userData.pick = i + 1;
    return { ...e, holder };
  });
  const logo = mark(), logoHolder = group([0, 0, 0], logo);
  // Small things from the events drift around with them.
  const bits = [
    { mesh: many(new THREE.SphereGeometry(0.17, 18, 12), 16, (i) => ["#d9702b", C.teal, C.navy][i % 3]), k: 1 },
    { mesh: many(boxShape(0.36, 0.03, 0.48), 16, (i) => (i % 3 ? C.paper : C.mint)), k: 2 },
    { mesh: many(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 28), 14, (i) => (i % 2 ? C.gold : "#b57f22")), k: 3 },
  ];
  const wrap = group([0, 0, 0], logoHolder, ...events.map((e) => e.holder), ...bits.map((b) => b.mesh));
  wrap.userData.first = true;
  let spin = -0.5, last = 0;
  const model: Model = {
    root: group([0, 0, 0], wrap),
    views: [{ eye: [0, 10, 26], at: [0, 2.2, 0] }, { eye: [0, 10, 26], at: [0, 2.2, 0] }],
    alive: true,
    update({ p, time, on }) {
      const dt = Math.min(Math.max(time - last, 0), 0.05); last = time;
      const one = 1 - on(0), rest = ease(one);
      spin += dt * mix(0.2, 0.09, one);
      const settle = ease(p, 0, 1), turned = (1 - ease(p, 0, 0.95)) * 10;
      model.views[0] = model.views[1] = { eye: [0, mix(20, 10.5, settle), mix(20, 26, settle)], at: [0, mix(1, 2.1, settle), 0] };
      events.forEach(({ holder, live }, i) => {
        const t = ease(p, 0.04 + i * 0.06, 0.62 + i * 0.09), a = spin + (i / 5) * Math.PI * 2 - turned;
        const r = mix(0.4, R, t), mine = ease(on(i + 1));
        // Behind the chosen one, the others keep circling.
        const x = Math.sin(a) * r * mix(1, 1.12, rest), z = Math.cos(a) * r * mix(1, 0.5, rest) - rest * 4.2;
        const y = 1.15 + (1 - t) * 4.5 + Math.sin(time * 0.9 + i * 1.3) * 0.13 + rest * 0.6;
        holder.position.set(mix(x, 0, mine), mix(y, 1.85, mine) + Math.sin(mine * Math.PI) * 1.4, mix(z, 4.6, mine));
        holder.scale.setScalar(Math.max(0.0001, ease(p, i * 0.05, 0.22 + i * 0.06) * mix(mix(0.62, 0.5, rest), 1.12, mine)));
        holder.rotation.y = (1 - t) * 7 + Math.sin(a) * 0.35 * (1 - mine) + (Math.sin(time * 0.5) * 0.22 - 0.12) * mine;
        live(time);
      });
      const grow = ease(p, 0.5, 0.92);
      logoHolder.position.set(0, mix(3.1, 5.2, rest) + Math.sin(time * 0.8) * 0.08, rest * -4.5);
      logoHolder.scale.setScalar(Math.max(0.0001, grow * mix(1, 0.62, rest)));
      logo.rotation.y = (1 - grow) * 6 + Math.sin(time * 0.45) * 0.3;
      bits.forEach(({ mesh, k }) => mesh.place((o, i) => {
        const t = ease(p, 0.05 + noise(i, k) * 0.25, 0.6 + noise(i, k + 4) * 0.35), a = noise(i, k + 8) * 6.283 + spin * (0.7 + noise(i, k + 12) * 0.7) - turned * 1.15;
        const r = mix(0.3, 3.4 + noise(i, k + 16) * 4.4, t);
        o.position.set(Math.sin(a) * r, 0.5 + noise(i, k + 20) * 4.6 + (1 - t) * 3 + Math.sin(time + i) * 0.1, Math.cos(a) * r * mix(1, 0.6, rest) - rest * 4.4);
        o.rotation.set(time * 0.5 + i, time * 0.35 + i * 2, k === 1 ? 0 : i); o.scale.setScalar(ease(p, 0, 0.2));
      }));
    },
  };
  return model;
}
export const models: Models = { swirl };
