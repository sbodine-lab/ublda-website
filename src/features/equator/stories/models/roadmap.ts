import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, ball, box, clamp, cord, cut, ease, group, many, mix, noise, paint, range, rider, rod, sheet, solid, turn, type Model, type Models, type V3, type View } from "./kit";

/* One ramp, from today at the ground to the roof. It is dotted where nothing
   is built yet and turns solid as the reader climbs. `p` runs over the whole
   page, so part i is on screen from i to i + 1 of LEVELS + 1. The ramp rises
   one unit in twelve, the steepest the ADA allows. */
const LEVELS = 6;
const TURN = (200 / 180) * Math.PI; // from one landing to the next
const FLAT = 0.028; // half a landing, as a share of the climb
const BASE = 0.2;
const RISE = 1.12;
const START = 0.6;

const angle = (s: number) => START + s * LEVELS * TURN;
const inner = (s: number) => 3.45 + s * 0.55;
const outer = (s: number) => 4.95 + s * 0.65;
/** Level across each landing and an even slope between them. */
function height(s: number) {
  const k = clamp(s) * LEVELS, i = Math.floor(k), f = FLAT * LEVELS;
  return BASE + 0.12 + (i + clamp((k - i - f) / (1 - 2 * f))) * RISE;
}
const at = (s: number, r: number, y = height(s)): V3 => [Math.cos(angle(s)) * r, y, Math.sin(angle(s)) * r];

/** A band that follows the ramp. `grow` builds it from the bottom up. */
function band(from: number, to: number, r0: (s: number) => number, r1: (s: number) => number, low: number, high: number, color: string) {
  const n = Math.max(2, Math.ceil((to - from) * 420));
  const points: number[] = [], index: number[] = [];
  range(n + 1).forEach((i) => {
    const s = mix(from, to, i / n), y = height(s);
    // Each corner is there twice, so the edges stay crisp.
    const a = at(s, r0(s), y + high), b = at(s, r1(s), y + high), c = at(s, r1(s), y + low), d = at(s, r0(s), y + low);
    points.push(...a, ...b, ...b, ...c, ...c, ...d, ...d, ...a);
    if (i < n) [0, 2, 4, 6].forEach((k) => { const v = i * 8 + k; index.push(v, v + 8, v + 1, v + 1, v + 8, v + 9); });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = solid(g, paint(color, { side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return { mesh, grow: (s: number) => g.setDrawRange(0, Math.floor(clamp((s - from) / (to - from)) * n) * 24) };
}

/* ---- People. Everyone is one of a few merged shapes, drawn many times. ---- */
const merged = (o: THREE.Object3D, keep: (color: string) => boolean) => {
  const parts: THREE.BufferGeometry[] = [];
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh) || !keep("#" + (m.material as THREE.MeshStandardMaterial).color.getHexString())) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()) as THREE.BufferGeometry;
    Object.keys(g.attributes).forEach((k) => { if (k !== "position" && k !== "normal") g.deleteAttribute(k); });
    parts.push(g.applyMatrix4(m.matrixWorld));
  });
  return mergeGeometries(parts);
};
const lathe = new THREE.LatheGeometry([[0, 0], [0.29, 0], [0.31, 0.03], [0.3, 0.12], [0.235, 0.62], [0.2, 0.9], [0.13, 0.97], [0, 0.99]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
const COATS = [C.navy, C.teal, C.gold, C.pine, C.olive, C.navy, C.mint, C.gold, C.teal, C.paper];
const WOOD = [C.sand, "#c79a63", "#8a5b2c", "#e3c08c", "#5f3d22", "#b07f49"];
const H = 0.42;
let seat: { lap: THREE.BufferGeometry; chair: THREE.BufferGeometry } | undefined;
/** Someone in a wheelchair, as one shape for the person and one for the chair. */
function seatShapes() {
  const whole = rider("#ff0000", "#00ff00", "#0000ff", 1, false);
  return { lap: merged(whole, (c) => c === "#ff0000"), chair: merged(whole, (c) => c === "#0000ff") };
}
type Spot = { x: number; y: number; z: number; ry?: number; h?: number };
/** n people. Every ninth uses a wheelchair and a few carry a white cane. */
function crowd(n: number, coat: (i: number) => string = (i) => COATS[Math.floor(noise(i, 3) * COATS.length)], mixed = true) {
  const sits = (i: number) => mixed && i % 9 === 4;
  const cane = (i: number) => mixed && i % 23 === 7;
  const wood = (i: number) => WOOD[Math.floor(noise(i, 8) * WOOD.length)];
  // Each shape is drawn only for the people who need it.
  const everyone = range(n), standing = everyone.filter((i) => !sits(i)), seated = everyone.filter(sits), canes = everyone.filter(cane);
  const stand = many(lathe, standing.length, (j) => coat(standing[j])), heads = many(new THREE.SphereGeometry(0.19, 14, 10), n, wood);
  if (seated.length) seat ??= seatShapes();
  const lap = seated.length ? many(seat!.lap, seated.length, (j) => coat(seated[j])) : undefined, chair = seated.length ? many(seat!.chair, seated.length, C.navy) : undefined;
  const stick = canes.length ? many(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 8).translate(0, 0.52, 0), canes.length, "#ffffff") : undefined;
  const place = (fn: (i: number) => Spot | undefined) => {
    const spots = everyone.map(fn);
    const put = (m: typeof stand | undefined, who: number[]) => m?.place((o, j) => {
      const p = spots[who[j]], h = (p?.h ?? 1) * H;
      if (!p || h < 0.004) { o.scale.setScalar(0); return; }
      o.position.set(p.x, p.y, p.z); o.rotation.y = p.ry ?? 0; o.scale.setScalar(h);
    });
    put(stand, standing); put(lap, seated); put(chair, seated);
    heads.place((o, i) => {
      const p = spots[i], h = (p?.h ?? 1) * H;
      if (!p || h < 0.004) { o.scale.setScalar(0); return; }
      o.position.set(p.x, p.y + (sits(i) ? 1.33 : 1.15) * h, p.z); o.scale.setScalar(h);
    });
    stick?.place((o, j) => {
      const p = spots[canes[j]], h = (p?.h ?? 1) * H;
      if (!p || h < 0.004) { o.scale.setScalar(0); return; }
      const a = p.ry ?? 0;
      o.position.set(p.x + Math.cos(a) * 0.62 * h, p.y, p.z - Math.sin(a) * 0.62 * h);
      o.rotation.set(0, a, 0.5, "YXZ"); o.scale.setScalar(h);
    });
  };
  return { parts: [stand, heads, lap, chair, stick].filter((part) => part !== undefined), place };
}
const still = (spots: Spot[], coat?: (i: number) => string, mixed = true) => {
  const c = crowd(spots.length, coat, mixed);
  c.place((i) => spots[i]);
  return group([0, 0, 0], ...c.parts);
};
/** People spread over a disc without touching. */
const scatter = (n: number, r: number, k = 1): Spot[] => range(n).map((i) => {
  const a = i * 2.39996 + k, d = r * Math.sqrt((i + 0.5) / n);
  return { x: Math.cos(a) * d, y: 0, z: Math.sin(a) * d, ry: noise(i, k) * 6.3 };
});

/* ---- What stands on each landing. Local z points out, toward the reader. ---- */
type Landing = { group: THREE.Group; update?: (time: number, picks: number[], here: number) => void };
const glow = (color = "#ffd98a", k = 0.9) => paint(color, { emissive: color, emissiveIntensity: k });

function together(): Landing {
  const flag = group([-1.15, 0, -0.3], rod(0.03, 0.03, 2.1, C.navy), sheet(1.3, 0.62, (c) => {
    c.fillStyle = C.navy; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 0.36px ClubSans, Arial, sans-serif"; c.letterSpacing = "-0.02px";
    c.fillText("UBLDA", 0.65, 0.33);
  }, [0.68, 1.44, 0], C.gold));
  return { group: group([0, 0, 0], still(scatter(30, 1.38, 2)), flag) };
}

/** Swaps what is on show. The chosen one rises and the others sink away. */
const swap = (items: THREE.Object3D[]) => (picks: number[]) => items.forEach((o, i) => {
  const t = Math.max(picks[i] ?? 0, 0.0001);
  o.scale.set(mix(0.8, 1, t), t, mix(0.8, 1, t)); o.visible = t > 0.01;
});
const board = (draw: (c: CanvasRenderingContext2D) => void) =>
  group([0, 0, -0.45], sheet(2.1, 1.25, draw, [0, 0.42, 0]), box(0.06, 1.7, 0.06, C.navy, [-0.9, 0, -0.06], 0.01), box(0.06, 1.7, 0.06, C.navy, [0.9, 0, -0.06], 0.01));
function careers(): Landing {
  const line = (c: CanvasRenderingContext2D, w: number, color: string, ...p: [number, number][]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const client = board((c) => {
    [[0.2, 0.18, C.gold], [0.2, 0.7, C.teal], [0.85, 0.44, C.navy], [1.5, 0.18, C.mint], [1.5, 0.7, C.olive]].forEach(([x, y, f]) => { c.fillStyle = f as string; c.fillRect(x as number, y as number, 0.4, 0.36); });
    line(c, 0.035, C.navy, [0.62, 0.36], [0.83, 0.56]); line(c, 0.035, C.navy, [0.62, 0.88], [0.83, 0.68]);
    line(c, 0.035, C.navy, [1.27, 0.56], [1.48, 0.36]); line(c, 0.035, C.navy, [1.27, 0.68], [1.48, 0.88]);
  });
  const money = board((c) => {
    line(c, 0.03, C.navy, [0.2, 0.15], [0.2, 1.08], [1.92, 1.08]);
    range(6).forEach((i) => { c.fillStyle = i % 2 ? C.mint : "#d9e9e4"; const h = 0.16 + i * 0.08; c.fillRect(0.32 + i * 0.27, 1.06 - h, 0.18, h); });
    line(c, 0.055, C.gold, [0.32, 0.86], [0.66, 0.74], [0.94, 0.8], [1.26, 0.5], [1.52, 0.56], [1.86, 0.22]);
  });
  const plan = board((c) => {
    range(5).forEach((i) => line(c, 0.012, "#b9c6c4", [0.35 + i * 0.35, 0.1], [0.35 + i * 0.35, 1.15]));
    [[0.2, 0.7, C.navy], [0.5, 0.75, C.teal], [0.85, 0.6, C.gold], [1.05, 0.55, C.olive], [1.45, 0.45, C.pine]].forEach(([x, w, f], i) => { c.fillStyle = f as string; c.beginPath(); c.roundRect(x as number, 0.14 + i * 0.205, w as number, 0.13, 0.06); c.fill(); });
  });
  const stacks = group([0.92, 0, 0.62], ...range(3).map((i) => group([(i - 1) * 0.3, 0, i === 1 ? 0.12 : 0], ...range([4, 8, 6][i]).map((j) => rod(0.12, 0.12, 0.04, j % 2 ? C.gold : C.honey, [0, j * 0.046, 0], 20)))));
  const blocks = group([0.9, 0, 0.62], ...range(4).map((i) => box(0.22, 0.22, 0.22, [C.navy, C.teal, C.gold, C.olive][i], [(i % 3) * 0.25 - 0.25 + (i > 2 ? 0.12 : 0), i > 2 ? 0.22 : 0, 0], 0.02)));
  const papers = group([0.9, 0, 0.62], turn(box(0.42, 0.05, 0.55, C.paper), 0.3), turn(box(0.42, 0.05, 0.55, C.teal, [0.05, 0.05, 0]), -0.15));
  const items = [group([0, 0, 0], client, papers), group([0, 0, 0], money, stacks), group([0, 0, 0], plan, blocks)];
  const show = swap(items);
  const team: Spot[] = [[-1.2, 0.15], [-0.75, 0.6], [-0.2, 0.85], [0.35, 0.75], [-1.05, 0.85]].map(([x, z], i) => ({ x, y: 0, z, ry: i * 0.4 + 1.2 }));
  return { group: group([0, 0, 0], ...items, still(team, (i) => [C.teal, C.gold, C.navy, C.olive, C.navy][i])), update: (_, picks) => show(picks) };
}
/** The partners next door, joined on by a bridge. */
function partners() {
  const block = (w: number, h: number, d: number, wall: string, x: number, z: number) => {
    const lit = many(new THREE.BoxGeometry(0.17, 0.2, 0.04), 60, (i) => (noise(i, 6) > 0.45 ? "#ffdf9c" : C.deep));
    const cols = Math.floor((w - 0.2) / 0.3), rows = Math.floor((h - 0.3) / 0.4);
    lit.place((o, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      if (r >= rows) { o.scale.setScalar(0); return; }
      o.position.set((c - (cols - 1) / 2) * 0.3, 0.35 + r * 0.4, d / 2 + 0.01);
    });
    return group([x, 0, z], box(w, h, d, wall, [0, 0, 0], 0.03), lit);
  };
  return { near: block(1.7, 4.4, 1.5, "#c8785a", 4.3, 0.1), far: block(1.5, 3.1, 1.4, C.teal, 5.7, 1.1), bridge: group([1.5, 0, 0.2], box(2.2, 0.1, 0.8, C.paper, [1.0, -0.1, 0], 0.02), box(2.2, 0.2, 0.04, C.gold, [1.0, 0, 0.4], 0.01), box(2.2, 0.2, 0.04, C.gold, [1.0, 0, -0.4], 0.01)) };
}

function social(): Landing {
  const post = (x: number) => rod(0.025, 0.03, 1.75, C.navy, [x, 0, -0.55]);
  const wire = (z: number, y: number): V3[] => range(9).map((i) => [-1.4 + i * 0.35, y - Math.sin((i / 8) * Math.PI) * 0.32, z]);
  const bulbs = many(new THREE.SphereGeometry(0.062, 12, 8), 18, "#ffffff");
  bulbs.material = glow();
  bulbs.castShadow = false;
  const lines = [wire(-0.55, 1.72), wire(-0.55, 1.36)];
  bulbs.place((o, i) => { const [x, y, z] = lines[i > 8 ? 1 : 0][i % 9]; o.position.set(x, y - 0.06, z); });
  const table = group([0, 0, 0.25], box(2.2, 0.06, 0.55, C.paper, [0, 0.36, 0], 0.02), ...[-0.95, 0.95].map((x) => box(0.08, 0.36, 0.4, C.navy, [x, 0, 0], 0.01)),
    ...range(6).map((i) => rod(0.09, 0.09, 0.015, i % 2 ? C.teal : C.gold, [-0.9 + i * 0.36, 0.42, i % 2 ? 0.13 : -0.13], 20)),
    ...range(5).map((i) => rod(0.035, 0.03, 0.09, [C.pine, C.navy, C.olive][i % 3], [-0.72 + i * 0.36, 0.42, i % 2 ? -0.16 : 0.16], 12)));
  const guests: Spot[] = [...range(6).map((i) => ({ x: -0.95 + i * 0.38, y: 0, z: -0.22, ry: -1.57 })), ...range(3).map((i) => ({ x: -0.85 + i * 0.85, y: 0, z: 0.82, ry: 1.57 })), { x: 1.35, y: 0, z: 0.35, ry: 3.1 }, { x: -1.4, y: 0, z: 0.4, ry: 0 }];
  const people = crowd(guests.length);
  return {
    group: group([0, 0, 0], post(-1.4), post(1.4), ...lines.map((l) => cord(l, 0.012, C.navy)), bulbs, table, ...people.parts),
    update: (time) => people.place((i) => ({ ...guests[i], y: Math.max(0, Math.sin(time * 2.4 + i * 1.9)) * 0.035 })),
  };
}

function wider(): Landing {
  const arch = cut((s) => { s.moveTo(-0.62, 0); s.lineTo(-0.62, 1.1); s.absarc(0, 1.1, 0.62, Math.PI, 0, true); s.lineTo(0.62, 0); s.lineTo(0.42, 0); s.lineTo(0.42, 1.1); s.absarc(0, 1.1, 0.42, 0, Math.PI, false); s.lineTo(-0.42, 0); s.closePath(); }, 0.26, C.gold);
  const n = 12, plain = crowd(n, () => "#ffffff"), joined = crowd(n, (i) => [C.teal, C.navy, C.gold, C.pine, C.olive][i % 5]);
  // In from a path on the right, through the arch and on to the ramp.
  const where = (i: number, time: number): Spot & { t: number } => {
    const t = (i / n + time * 0.022) % 1;
    const x = mix(3.4, -1.35, t), h = Math.min(1, t * 14, (1 - t) * 12);
    return { t, x, y: 0, z: 0.42 + (i % 2) * 0.24 - (x < -0.4 ? (-0.4 - x) * 0.55 : 0), ry: Math.PI, h };
  };
  return {
    group: turn(group([0, 0, 0], group([0, 0, 0.5], turn(arch, Math.PI / 2)), box(2.4, 0.1, 0.9, "#ffffff", [2.4, -0.1, 0.52], 0.02), ...plain.parts, ...joined.parts), -0.7),
    update: (time) => {
      plain.place((i) => { const w = where(i, time); return w.x > 0 ? w : undefined; });
      joined.place((i) => { const w = where(i, time); return w.x > 0 ? undefined : w; });
    },
  };
}

/* Counts here are real. 67 coins of $10 billion each, 7 of 24 people, and two
   bars where one is 2.6 times the other. */
function numbers(): Landing {
  const money = many(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24).translate(0, 0.025, 0), 67, (i) => (i % 2 ? C.gold : C.honey));
  money.place((o, i) => { const k = Math.min(6, Math.floor(i / 10)); o.position.set(-1.05 + k * 0.35, (i - k * 10) * 0.054, k % 2 ? 0.1 : -0.12); });
  const four = still(range(24).map((i) => ({ x: -1.1 + (i % 8) * 0.31, y: 0, z: -0.45 + Math.floor(i / 8) * 0.42, ry: 0 })), (i) => ([2, 5, 8, 12, 15, 17, 22].includes(i) ? C.gold : C.navy), false);
  const bars = group([0, 0, -0.1], box(0.62, 0.7, 0.62, C.teal, [-0.5, 0, 0], 0.03), box(0.62, 0.7 * 2.6, 0.62, C.gold, [0.45, 0, 0], 0.03));
  const items = [group([0, 0, 0], money), group([0, 0, 0], four), bars];
  const show = swap(items);
  const people = still([[-1.25, 0.72], [-0.75, 0.95], [1.3, 0.55], [0.95, 0.95]].map(([x, z]) => ({ x, y: 0, z, ry: 1.57 })), (i) => [C.pine, C.navy, C.olive, C.navy][i], false);
  return { group: group([0, 0, 0], ...items, people), update: (_, picks) => { show(picks.slice(3)); people.visible = (picks[4] ?? 0) < 0.5; } };
}

function roof(): Landing {
  return { group: still(scatter(24, 1.6, 5)) };
}

/* ---- The whole building ---- */
function tower(turned?: number): Model {
  const spin = group([0, 0, 0]);
  const add = (...o: THREE.Object3D[]) => { spin.add(...o); return o; };
  add(rod(7.6, 7.7, BASE, "#dfe9e2", [0, 0, 0], 120), rod(3.1, 3.1, 0.05, C.pine, [0, BASE, 0], 80));

  // The ramp, with a colored edge for every level and gaps at the landings.
  const deck = band(0, 1, inner, outer, -0.12, 0, C.paper);
  const edges = range(LEVELS).flatMap((i) => {
    const color = [C.gold, C.teal, "#c8785a", C.olive, C.teal, C.gold][i];
    const a = i / LEVELS + (i ? FLAT : 0.008), b = (i + 1) / LEVELS - FLAT;
    return [band(a, b, (s) => outer(s), (s) => outer(s) + 0.07, -0.24, 0.17, color), band(i / LEVELS, (i + 1) / LEVELS, (s) => inner(s) - 0.05, inner, -0.2, 0.17, color)];
  });
  add(deck.mesh, ...edges.map((e) => e.mesh));
  const posts = range(26).map((i) => {
    const s = (i + 1.5) / 27.5, [x, y, z] = at(s, outer(s) - 0.12);
    return { s, o: rod(0.055, 0.055, y - BASE - 0.12, C.navy, [x, BASE, z], 14) };
  });
  add(...posts.map((p) => p.o));
  // What is still only planned.
  const dots = many(new THREE.SphereGeometry(0.055, 10, 8), 300, C.gold);
  dots.material = glow(C.gold, 0.35);
  dots.castShadow = false;
  add(dots);

  // A tree in the middle grows with it.
  const leaves = range(17).map((i) => {
    const k = i / 16, a = i * 2.4, r = (0.6 + 1.25 * Math.sin(Math.PI * (0.16 + k * 0.8))) * (i % 2 ? 1 : 0.55);
    const b = ball(0.8 + noise(i, 4) * 0.45, i % 3 ? C.pine : "#2f756c", [Math.cos(a) * r, 0, Math.sin(a) * r]);
    return { b, k };
  });
  const trunk = rod(0.13, 0.3, 1, "#6d4524", [0, BASE, 0], 20);
  add(trunk, ...leaves.map((l) => l.b));

  // Landings.
  const sets = [together(), careers(), social(), wider(), numbers(), roof()];
  const places = sets.map((set, i) => {
    const s = (i + 1) / LEVELS, r = outer(s) + 0.95, [x, y, z] = at(s, r), last = i === LEVELS - 1;
    const wide = last ? 2 : 1.72;
    const color = [C.gold, "#c8785a", C.olive, C.teal, C.gold, C.navy][i];
    const plate = group([0, 0, 0], rod(wide, wide - 0.05, 0.12, C.paper, [0, -0.12, 0], 72), rod(wide - 0.05, wide - 0.3, 0.12, color, [0, -0.24, 0], 72));
    const g = group([x, y, z], plate, set.group);
    g.rotation.y = Math.PI / 2 - angle(s);
    const leg = group([x, BASE, z], rod(0.12, 0.16, y - BASE - 0.2, C.navy, [0, 0, 0], 20));
    add(g, leg);
    return { g, leg, set, u: i + 1 };
  });
  const side = partners(), home = places[1].g;
  const next = group([home.position.x, 0, home.position.z], side.near, side.far);
  next.rotation.y = home.rotation.y;
  home.add(side.bridge);
  add(next);

  // The people who started it, then everyone who joins them on the ground.
  const founders: Spot[] = range(7).map((i) => { const a = START - 0.05 + (i - 3) * 0.075, r = 6.35 + (i % 2) * 0.36; return { x: Math.cos(a) * r, y: BASE, z: Math.sin(a) * r, ry: -a }; });
  add(still(founders, (i) => [C.gold, C.navy, C.teal, C.gold, C.navy, C.olive, C.teal][i], false));
  const plaza = crowd(110), ramp = crowd(230);
  const ground = range(110).map((i) => { const a = i * 2.39996, r = 5.75 + noise(i, 9) * 1.65; return { x: Math.cos(a) * r, y: BASE, z: Math.sin(a) * r, ry: noise(i) * 6.3 }; });
  add(...plaza.parts, ...ramp.parts);

  // Thirty company towers on the horizon, and a line to each from the roof.
  const top = at(1, outer(1) + 0.95), final = angle(1);
  const city = range(30).map((i) => {
    const a = (i / 30) * Math.PI * 2 + 0.05, off = Math.cos(a - final), r = 10.6 + noise(i, 2) * 1.9;
    const h = 1.1 + noise(i, 5) * 1.6 + (off < 0 ? -off * 2.4 : 0), w = 0.75 + noise(i, 7) * 0.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const o = turn(group([x, 0, z], box(w, h, w, [C.navy, "#c8785a", C.pine, C.teal, C.olive][i % 5], [0, 0, 0], 0.03), box(w * 0.55, 0.12, w * 0.55, glow("#ffd57a", 0.8), [0, h, 0], 0.02)), -a);
    const from = new THREE.Vector3(top[0], top[1] + 0.2, top[2]), to = new THREE.Vector3(x, h + 0.15, z);
    const mid = from.clone().lerp(to, 0.5); mid.y = Math.max(from.y, to.y) + 1.1 + from.distanceTo(to) * 0.13;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const line = solid(new THREE.TubeGeometry(curve, 40, 0.028, 6), glow(C.gold, 0.25)); line.castShadow = false;
    return { o, curve, line, wait: noise(i, 11) * 0.3 };
  });
  add(...city.flatMap((c) => [c.o, c.line]));
  const away = many(new THREE.SphereGeometry(0.1, 12, 8), 30, C.paper);
  add(away);

  const chosen = [1, 0, 0, 1, 0, 0];
  let before = -1, met = -1, laid = -1;
  const grow = (o: THREE.Object3D, t: number) => { o.visible = t > 0.002; o.scale.setScalar(Math.max(t, 0.0001)); };
  const pop = (t: number) => { const v = clamp(t); return v >= 1 ? 1 : 1 - (1 - v) ** 3 * Math.cos(v * 4.2); };

  /** Where the reader is, resting on each landing before moving on. */
  const stand = (u: number) => { const k = clamp(u - 0.5, 0, LEVELS), i = Math.floor(k); return i + ease(k - i, 0.24, 0.72); };
  const CLOSE: { d: number; up: number; at: V3; off: number }[] = [
    { d: 25, up: 7.4, at: [0, 2.7, 0], off: 0.1 },
    { d: 12.5, up: 3.2, at: [-0.1, 0.35, 5], off: 0.12 },
    { d: 12.5, up: 2.6, at: [0.55, 0.35, 5], off: 0.12 },
    { d: 11, up: 4.1, at: [0, 0.35, 5.4], off: -0.12 },
    { d: 12, up: 2.7, at: [0.3, 0.3, 5.4], off: -0.1 },
    { d: 11, up: 2.4, at: [0, 0.5, 5.6], off: 0.12 },
    { d: 37, up: 13, at: [0, 2.4, 0], off: 0.35 },
  ];
  const between = (k: number) => {
    const i = Math.min(LEVELS - 1, Math.floor(k)), t = k - i, a = CLOSE[i], b = CLOSE[i + 1];
    // Step back a little on the way, so the climb can be seen.
    const back = i && i < LEVELS - 1 ? Math.sin(t * Math.PI) * 6 : 0;
    const y = (n: number) => (n === 0 || n === LEVELS ? 0 : height(n / LEVELS));
    return { d: mix(a.d, b.d, t) + back, up: mix(a.up + y(i), b.up + y(i + 1), t), off: mix(a.off, b.off, t), at: [mix(a.at[0], b.at[0], t), mix(a.at[1] + y(i), b.at[1] + y(i + 1), t), mix(a.at[2], b.at[2], t) - back * 0.4] as V3 };
  };
  const look = (p: number): View => {
    if (turned !== undefined) return { eye: [0, 10, 31], at: [0, 2.9, 0] };
    const v = between(stand(p * (LEVELS + 1)));
    return { eye: [v.at[0], v.up, v.at[2] + v.d], at: v.at };
  };

  return {
    root: group([0, 0, 0], spin), views: [look(0), look(1)], look, alive: true,
    update({ p, time, pick }) {
      const u = p * (LEVELS + 1), k = stand(u);
      const dt = before < 0 || time === before ? 1 : Math.min(0.1, time - before) * 3.6;
      before = time;
      const wanted = [pick % 3, Math.floor(pick / 3) % 3];
      chosen.forEach((v, i) => { chosen[i] = mix(v, wanted[Math.floor(i / 3)] === i % 3 ? 1 : 0, Math.min(1, dt)); });

      spin.rotation.y = turned ?? angle(k / LEVELS) - Math.PI / 2 + between(k).off;
      const built = clamp(0.03 + (u - 0.66) / 5.4);
      deck.grow(built);
      edges.forEach((e) => e.grow(built));
      posts.forEach((q) => { const t = ease(built, q.s - 0.015, q.s + 0.01); q.o.visible = t > 0.01; q.o.scale.y = Math.max(t, 0.0001); });
      if (built !== laid) dots.place((o, i) => { const s = i / 299; if (s < built + 0.004) { o.scale.setScalar(0); return; } o.position.set(...at(s, outer(s))); });

      laid = built;

      const tall = mix(2, 7.2, ease(u, 0.4, 6.1));
      trunk.scale.set(mix(0.6, 1, tall / 7.6), tall * 0.62, mix(0.6, 1, tall / 7.6));
      const wide = mix(0.45, 0.86, tall / 7.6);
      leaves.forEach(({ b, k: up }, i) => { b.position.set(Math.cos(i * 2.4) * (0.5 + 1.2 * Math.sin(Math.PI * (0.16 + up * 0.8))) * wide, BASE + tall * mix(0.42, 1, up), Math.sin(i * 2.4) * (0.5 + 1.2 * Math.sin(Math.PI * (0.16 + up * 0.8))) * wide); b.scale.setScalar(wide); });

      places.forEach(({ g, leg, set, u: when }) => {
        const t = pop((u - when + 0.32) / 0.42);
        grow(g, t);
        leg.visible = u > when - 0.32; leg.scale.y = Math.max(0.0001, ease(u, when - 0.4, when - 0.1));
        if (Math.abs(u - when - 0.5) < 1.4 || dt >= 1) set.update?.(time, chosen, u - when);
      });
      const rise = (o: THREE.Object3D, a: number, b: number) => { const t = ease(u, a, b); o.visible = t > 0.002; o.scale.y = Math.max(t, 0.0001); };
      rise(side.near, 1.55, 2.1); rise(side.far, 1.65, 2.2);
      side.bridge.rotation.z = (1 - ease(u, 1.75, 2.15)) * 1.5;

      const joined = ease(u, 0.75, 1.42);
      if (joined !== met) plaza.place((i) => { const t = clamp(joined * 3 - noise(i, 12) * 2); return t > 0.01 ? { ...ground[i], h: t } : undefined; });
      met = joined;
      const share = clamp((u - 0.9) / 4.6), span = Math.max(0, built - 0.012);
      ramp.place((i) => {
        const h = clamp(share * 5 - (i / 230) * 4);
        if (h < 0.01) return undefined;
        const f = (noise(i, 21) + time * 0.0035 * (0.7 + noise(i, 22) * 0.6)) % 1, s = f * span;
        const [x, y, z] = at(s, mix(inner(s) + 0.28, outer(s) - 0.3, noise(i, 23)));
        return { x, y, z, ry: -(angle(s) + Math.PI / 2), h: h * Math.min(1, f * 30, (1 - f) * 30) };
      });

      city.forEach(({ o, line, wait }) => {
        const t = ease(u, 5.5 + wait, 5.95 + wait);
        o.visible = t > 0.002; o.scale.y = Math.max(t, 0.0001);
        const drawn = ease(u, 5.9 + wait, 6.3 + wait);
        line.visible = drawn > 0.01;
        line.geometry.setDrawRange(0, Math.floor(40 * drawn) * 36);
      });
      const out = new THREE.Vector3();
      away.place((o, i) => {
        const on = ease(u, 6.2 + city[i].wait, 6.45 + city[i].wait);
        if (on < 0.01) { o.scale.setScalar(0); return; }
        const t = (noise(i, 31) + time * 0.07) % 1;
        city[i].curve.getPoint(t, out);
        o.position.copy(out); o.scale.setScalar(on * Math.min(1, t * 8, (1 - t) * 8));
      });
    },
  };
}
/** `poster` is the same building from one fixed spot, for the home page. */
export const models: Models = { world: () => tower(), poster: () => tower(1.2) };
