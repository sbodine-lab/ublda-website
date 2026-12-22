import * as THREE from "three";
import { C, box, clamp, coins, cut, ease, group, mix, noise, person, polygon, range, rod, sheet, sign, size, slab, solid, turn, type Backdrop, type Model, type Models } from "./kit";

const hanger = () => { const wire = cut((s) => { s.moveTo(-0.72, -0.34); s.lineTo(0, 0); s.lineTo(0.72, -0.34); s.lineTo(0.72, -0.27); s.lineTo(0, 0.08); s.lineTo(-0.72, -0.27); s.closePath(); }, 0.05, C.navy); const hook = turn(solid(new THREE.TorusGeometry(0.15, 0.025, 8, 24, 4.4), C.navy, [0, 0.27, 0]), 0, 0, -1.3); return group([0, 0, 0], wire, hook); };
const tee = (color: string) => cut((s) => { s.moveTo(-0.28, -0.1); s.quadraticCurveTo(0, -0.38, 0.28, -0.1); s.lineTo(0.68, -0.26); s.lineTo(1.16, -0.92); s.lineTo(0.76, -1.22); s.lineTo(0.55, -0.98); s.lineTo(0.55, -2.4); s.lineTo(-0.55, -2.4); s.lineTo(-0.55, -0.98); s.lineTo(-0.76, -1.22); s.lineTo(-1.16, -0.92); s.lineTo(-0.68, -0.26); s.closePath(); }, 0.18, color, [0, 0, 0], 0.05);
const dress = (color: string) => cut((s) => { s.moveTo(-0.26, -0.1); s.quadraticCurveTo(0, -0.5, 0.26, -0.1); s.lineTo(0.5, -0.24); s.lineTo(0.4, -1.2); s.lineTo(0.98, -3.2); s.quadraticCurveTo(0, -3.42, -0.98, -3.2); s.lineTo(-0.4, -1.2); s.lineTo(-0.5, -0.24); s.closePath(); }, 0.2, color, [0, 0, 0], 0.05);
const hung = (thing: THREE.Object3D) => group([0, 0, 0], hanger(), thing);

/* A finance suit on a rail of secondhand clothes. */
function suit(): Model {
  const jacket = group([0, 0, 0],
    cut((s) => { s.moveTo(-0.32, -0.06); s.lineTo(0.32, -0.06); s.lineTo(0.86, -0.3); s.quadraticCurveTo(1.08, -0.4, 1.12, -0.7); s.lineTo(1.34, -2.6); s.lineTo(0.94, -2.68); s.lineTo(0.78, -1.3); s.lineTo(0.8, -2.95); s.lineTo(-0.8, -2.95); s.lineTo(-0.78, -1.3); s.lineTo(-0.94, -2.68); s.lineTo(-1.34, -2.6); s.lineTo(-1.12, -0.7); s.quadraticCurveTo(-1.08, -0.4, -0.86, -0.3); s.closePath(); }, 0.32, C.navy, [0, 0, 0], 0.07),
    cut(polygon([[-0.32, -0.04], [0.32, -0.04], [0, -1.35]]), 0.06, C.paper, [0, 0, 0.23], 0.01), cut(polygon([[-0.1, -0.1], [0.1, -0.1], [0.15, -1], [0, -1.24], [-0.15, -1]]), 0.06, C.gold, [0, 0, 0.29], 0.015),
    cut(polygon([[-0.34, -0.02], [-0.5, -0.62], [-0.3, -0.66], [0, -1.42], [-0.12, -0.8]]), 0.06, "#174a73", [0, 0, 0.28], 0.01), cut(polygon([[0.34, -0.02], [0.5, -0.62], [0.3, -0.66], [0, -1.42], [0.12, -0.8]]), 0.06, "#174a73", [0, 0, 0.28], 0.01),
    ...[-1.75, -2.15].map((y) => turn(rod(0.05, 0.05, 0.05, C.gold, [0.1, y, 0.23]), 0, Math.PI / 2)), box(0.42, 0.1, 0.05, C.teal, [0.5, -1.1, 0.24], 0.01));
  const tag = turn(sheet(0.62, 0.86, (c) => { c.fillStyle = C.navy; c.beginPath(); c.arc(0.31, 0.16, 0.06, 0, 7); c.fill(); c.fillRect(0.14, 0.4, 0.34, 0.07); c.fillRect(0.14, 0.56, 0.24, 0.07); }, [1.05, -1.95, 0.42], C.sand), 0, 0, 0.16);
  const one = group([0, 5.05, 0], hung(group([0, 0, 0], jacket, tag))); one.scale.setScalar(1.12);
  const all = ([[-4.4, "tee", C.teal], [-3.5, "dress", C.paper], [-2.6, "tee", C.olive], [-1.75, "tee", C.gold], [1.8, "dress", C.teal], [2.7, "tee", C.paper], [3.6, "dress", C.gold], [4.45, "tee", C.mint]] as const).map(([x, kind, color], i) => ({ x, i, g: turn(group([x, 5.05, 0], hung(kind === "tee" ? tee(color) : dress(color))), 0.9) }));
  return {
    root: group([0, 0, 0], slab(12, 5, C.olive, [0, 0, 0.4], 0.16), ...[-5.3, 5.3].flatMap((x) => [rod(0.09, 0.09, 5.3, C.navy, [x, 0.3, 0]), box(0.24, 0.2, 2.6, C.navy, [x, 0.16, 0])]), turn(rod(0.075, 0.075, 10.6, C.navy, [5.3, 5.5, 0]), 0, 0, Math.PI / 2), ...all.map((a) => a.g), one,
      group([-3.9, 0.16, 2], box(1.7, 0.9, 1.1, C.honey, [0, 0, 0], 0.03), ...range(3).map((i) => box(1.3 - i * 0.1, 0.16, 0.8, [C.teal, C.paper, C.navy][i], [0, 0.9 + i * 0.17, 0], 0.07)))),
    views: [{ eye: [-10, 6, 20], at: [-0.2, 2.8, 0] }, { eye: [4, 5, 19], at: [0, 2.9, 0] }],
    update({ p }) {
      const t = ease(p, 0.1, 0.5); one.position.x = mix(4.6, 0, t); one.position.z = mix(3, 0, t); one.position.y = 5.05 + Math.sin(t * Math.PI) * 0.3; one.rotation.y = mix(-1.2, 0.08, t); one.rotation.z = Math.sin(t * 9) * 0.07 * (1 - t);
      all.forEach(({ g, x, i }) => { const away = ease(p, 0.2, 0.55); g.position.x = x * mix(0.82, 1, away); g.rotation.z = Math.sin(p * 14 + i) * 0.05 * (1 - p); });
    },
  };
}

/* One shirt, from the bin to the shop floor to the people it pays for. */
function shirt(): Model {
  const star = group([0, 0, 0], tee(C.gold));
  const piles = [[-0.9, 6], [-0.3, 11], [0.3, 15], [0.9, 9]].map(([x, n]) => group([4 + x, 0.36, 2.2], size(coins(n), 0.85)));
  const spots = [[-4.1, 4.9, 1.5, 0.62], [0, 3.5, 0.75, 0.86], [4, 2.8, 2.2, 0.05]];
  return {
    root: group([0, 0, 0], slab(12.6, 6.4, C.olive, [0, 0, 0], 0.16),
      group([-4.1, 0.16, 0.6], box(2.5, 3, 1.9, C.navy, [0, 0, 0], 0.16), turn(box(1.9, 0.75, 0.2, C.gold, [0, 1.95, 1.02], 0.06), 0, -0.25), box(1.7, 0.4, 0.1, C.deep, [0, 2.1, 0.94]), cut((s) => { s.moveTo(0, -0.42); s.bezierCurveTo(-0.95, 0.2, -0.4, 0.75, 0, 0.32); s.bezierCurveTo(0.4, 0.75, 0.95, 0.2, 0, -0.42); }, 0.08, C.teal, [0, 1.05, 0.98])),
      group([0, 0.16, 0], ...[-1.8, 1.8].flatMap((x) => [rod(0.07, 0.07, 3.6, C.navy, [x, 0, 0]), box(0.18, 0.12, 1.6, C.navy, [x, 0, 0])]), turn(rod(0.06, 0.06, 3.6, C.navy, [1.8, 3.6, 0]), 0, 0, Math.PI / 2), ...([[-1.3, C.teal], [-0.75, C.paper], [0.8, C.mint], [1.35, C.navy]] as const).map(([x, color], i) => turn(size(group([x, 3.3, 0], hung(i % 2 ? dress(color) : tee(color))), 0.82), 0.95))),
      ...range(5).map((i) => group([2.7 + i * 0.68, 0.16, -0.5 + (i % 2) * 0.7], person([C.pine, C.gold, C.navy, C.teal, C.paper][i], C.sand, 1.25 + noise(i) * 0.25))), rod(1.65, 1.65, 0.2, C.paper, [4, 0.16, 2.2], 48), ...piles, star),
    views: [{ eye: [-9, 7, 21], at: [0, 2.1, 0.4] }, { eye: [5, 7, 21], at: [0, 2.1, 0.4] }],
    update({ step }) {
      const i = Math.min(Math.floor(step), 1), t = ease(step - i), a = spots[i], b = spots[i + 1];
      star.position.set(mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(t * Math.PI) * 1.7, mix(a[2], b[2], t)); star.scale.setScalar(mix(a[3], b[3], t)); star.rotation.set(0, t * Math.PI * 2, 0); star.visible = step < 1.98;
      piles.forEach((g, k) => g.children[0].children.forEach((c, n) => { c.visible = step - 1.15 > (n + k * 2) / 26; }));
    },
  };
}

/* Arc's stores. The street fills as the years go by. */
const counts = [1, 17, 22, 30, 37, 40];
function stores(): Model {
  const shop = (i: number) => {
    const a = [C.gold, C.teal, C.gold, C.mint][i % 4];
    return group([0, 0, 0], box(1.05, 0.86, 0.8, C.paper, [0, 0, 0], 0.02), box(1.13, 0.16, 0.88, i ? C.pine : C.gold, [0, 0.86, 0], 0.02), box(0.5, 0.38, 0.05, C.teal, [-0.2, 0.2, 0.4], 0.01), box(0.24, 0.54, 0.05, C.navy, [0.31, 0, 0.4], 0.01), ...range(5).map((k) => turn(box(0.21, 0.04, 0.36, k % 2 ? C.paper : a, [-0.42 + k * 0.21, 0.66, 0.54], 0), 0, 0.42)));
  };
  const shops = range(40).map((i) => ({ i, g: group([-5 + (i % 8) * 1.43, 0.12, 3.5 - Math.floor(i / 8) * 1.9], shop(i)) }));
  return {
    root: group([0, 0, 0], slab(13, 10.4, "#0d4166", [0, 0, -0.2], 0.12), ...range(5).map((i) => box(12.6, 0.02, 0.5, C.navy, [0, 0.12, 4.3 - i * 1.9], 0)), group([0, 0, 0], ...shops.map((s) => s.g))),
    views: [{ eye: [-9, 8, 18], at: [-0.6, 0.4, 0.6] }, { eye: [7, 14, 19], at: [0, 0.2, 0] }],
    update({ step }) {
      const i = Math.min(Math.floor(step), 4), now = mix(counts[i], counts[i + 1], step - i);
      shops.forEach(({ g, i: n }) => { const t = clamp((now - n) / 1.6 + (step === Math.round(step) && n < now ? 1 : 0)), s = ease(t); g.scale.set(mix(0.5, 1, s), Math.max(s, 0.0001), mix(0.5, 1, s)); g.visible = s > 0.01; });
    },
  };
}

/* Closed shop, and who kept how much pay. */
function pay(): Model {
  const bars = ([["Lewis", 0.5, C.teal], ["Salaried", 0.75, C.teal], ["Ambassadors", 1, C.gold]] as const).map(([name, share, color], i) => {
    const s = sign(name, 0.46, C.navy, C.paper), n = sign(`${share * 100}%`, 0.66, C.navy, color);
    s.position.set(0, 0.02, 1); n.position.set(0, 4.4 * share - 0.86, 0.56);
    const glass = solid(new THREE.BoxGeometry(1.24, 4.4, 1.04).translate(0, 2.2, 0), new THREE.MeshStandardMaterial({ color: C.paper, transparent: true, opacity: 0.3, depthWrite: false })); glass.castShadow = false;
    return { share, n, bar: box(1.2, 4.4 * share, 1, color, [0, 0, 0], 0.03), g: group([-0.1 + i * 1.95, 0.16, 0.3], glass, s, n) };
  });
  bars.forEach((b) => b.g.add(b.bar));
  const shut = range(9).map((i) => box(3, 0.22, 0.1, i % 2 ? C.olive : "#9c964a", [0, i * 0.24, 1.22], 0.02));
  const closed = sign("Closed", 0.62, C.navy, C.gold); closed.position.set(0, 0.95, 1.32); closed.rotation.z = -0.07;
  return {
    root: group([0, 0, 0], slab(12.6, 5.4, C.navy, [0, 0, 0.3], 0.16), group([-3.75, 0.16, -0.2], box(3.9, 3.7, 2.4, C.paper, [0, 0, 0], 0.04), box(4.1, 0.3, 2.6, C.navy, [0, 3.7, 0]), ...shut, closed, ...range(8).map((k) => turn(box(0.5, 0.06, 1, k % 2 ? C.paper : C.teal, [-1.75 + k * 0.5, 2.55, 1.6], 0.01), 0, 0.5))), ...bars.map((b) => b.g)),
    views: [{ eye: [-9, 6, 20], at: [-0.4, 2, 0] }, { eye: [5, 5.6, 20], at: [0.1, 2.1, 0] }],
    update({ p }) { bars.forEach(({ bar, n }, i) => { const t = ease(p, 0.12 + i * 0.13, 0.4 + i * 0.13); bar.scale.y = Math.max(t, 0.0001); n.visible = t > 0.97; }); },
  };
}

/* Caps in the air, each for about a hundred degrees. */
function caps(): Model {
  const cap = (i: number) => group([0, 0, 0], rod(0.24, 0.27, 0.22, C.navy, [0, -0.2, 0]), turn(box(0.78, 0.05, 0.78, i % 4 ? C.navy : C.paper, [0, 0, 0], 0.01), Math.PI / 4), rod(0.04, 0.04, 0.04, C.gold, [0, 0.05, 0]), box(0.45, 0.025, 0.025, C.gold, [0.2, 0.06, 0], 0), box(0.04, 0.34, 0.04, C.gold, [0.43, -0.27, 0], 0.01));
  const spots = range(23).map((i) => { const row = i < 7 ? 0 : i < 15 ? 1 : 2, k = i - [0, 7, 15][row], n = [7, 8, 8][row]; return { x: (k - (n - 1) / 2) * 1.32, z: 2.5 - row * 1.4, y: 0.16 + row * 0.4 }; });
  const all = spots.map((_, i) => ({ i, g: group([0, 0, 0], cap(i)) }));
  return {
    root: group([0, 0, 0], slab(11.6, 1.5, C.gold, [0, 0, 2.5], 0.16), slab(12, 1.5, C.honey, [0, 0, 1.1], 0.56), slab(12, 1.5, C.gold, [0, 0, -0.3], 0.96), ...spots.map(({ x, y, z }, i) => group([x, y, z], person([C.teal, C.pine, C.navy, C.mint][(i * 5) % 4], C.sand, 1.15))), group([0, 0, 0], ...all.map((a) => a.g))),
    views: [{ eye: [-8, 4.6, 20], at: [0, 2.3, 0.6] }, { eye: [5, 4, 22], at: [0, 3.3, 0.6] }],
    alive: true,
    update({ p, time }) {
      all.forEach(({ g, i }) => { const s = spots[i], t = ease(p, 0.18 + noise(i) * 0.14, 0.62 + noise(i, 2) * 0.2); g.position.set(s.x + (noise(i, 3) - 0.5) * 1.4 * t, s.y + 1.62 + t * (1.3 + noise(i, 4) * 2.7) + Math.sin(time * 0.8 + i) * 0.07 * t, s.z); g.rotation.set(t * (noise(i, 5) - 0.5) * 1.5, t * noise(i, 6) * 5, t * (noise(i, 7) - 0.5) * 1.5); });
    },
  };
}
export const models: Models = { suit, shirt, stores, pay, caps };
export const backdrop: Backdrop = { key: "suit", p: 0.16, pick: 0, view: { eye: [0, 4.4, 15], at: [0, 2.1, 0] } };
