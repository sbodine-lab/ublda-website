import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, ball, box, boxShape, clamp, cord, cut, ease, group, many, mix, noise, paint, range, rider, rod, sheet, turn, type Model, type Models, type V3, type View } from "./kit";
import { mark } from "./mark";

/* A paper model of Ross with its front open. Each floor is a goal, so the
   building goes up as the reader scrolls. `u` counts floors. Floor i is on
   screen from i to i + 1, and what isn't built yet is a dashed outline. The
   elevator takes everyone to every floor. */
const FLOORS = 6;
const F = 1.95;
const BASE = 0.2;
const level = (i: number) => BASE + i * F;
/** The open rooms, from left to right and back to front. */
const ROOM = { left: -2.5, right: 3.6, back: -1.75, front: 1.75 };
const WIDE = ROOM.right - ROOM.left, MID = (ROOM.left + ROOM.right) / 2;
const WING = -6.1, SHAFT = 5;
const TERRA = "#c9673f", BAKED = "#a94f2c", GLASS = "#dbe8e8", STEEL = "#5e7c8c";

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
const lathe = new THREE.LatheGeometry([[0, 0], [0.29, 0], [0.31, 0.03], [0.3, 0.12], [0.235, 0.62], [0.2, 0.9], [0.13, 0.97], [0, 0.99]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
const COATS = [C.navy, C.teal, C.gold, C.pine, C.olive, C.navy, C.mint, C.gold, C.teal, C.paper];
const WOOD = [C.sand, "#c79a63", "#8a5b2c", "#e3c08c", "#5f3d22", "#b07f49"];
const H = 0.6;
let seat: { lap: THREE.BufferGeometry; chair: THREE.BufferGeometry } | undefined;
/** Someone in a wheelchair, as one shape for the person and one for the chair. */
function seatShapes() {
  const whole = rider("#ff0000", "#00ff00", "#0000ff", 1, false);
  return { lap: merged(whole, (c) => c === "#ff0000"), chair: merged(whole, (c) => c === "#0000ff") };
}
type Spot = { x: number; y?: number; z: number; ry?: number; h?: number };
const FRONT = -Math.PI / 2;
type Look = { coat?: (i: number) => string; sits?: (i: number) => boolean; cane?: (i: number) => boolean };
/** n people. Every ninth uses a wheelchair and a few carry a white cane. */
function crowd(n: number, { coat = (i) => COATS[Math.floor(noise(i, 3) * COATS.length)], sits = (i) => i % 9 === 4, cane = (i) => i % 23 === 7 }: Look = {}) {
  const wood = (i: number) => WOOD[Math.floor(noise(i, 8) * WOOD.length)];
  // Each shape is drawn only for the people who need it.
  const everyone = range(n), standing = everyone.filter((i) => !sits(i)), seated = everyone.filter(sits), canes = everyone.filter((i) => cane(i) && !sits(i));
  const stand = many(lathe, standing.length, (j) => coat(standing[j])), heads = many(new THREE.SphereGeometry(0.19, 16, 12), n, wood);
  if (seated.length) seat ??= seatShapes();
  const lap = seated.length ? many(seat!.lap, seated.length, (j) => coat(seated[j])) : undefined, chair = seated.length ? many(seat!.chair, seated.length, C.navy) : undefined;
  const stick = canes.length ? many(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 8).translate(0, 0.52, 0), canes.length, "#ffffff") : undefined;
  const place = (fn: (i: number) => Spot | undefined) => {
    const spots = everyone.map(fn);
    const put = (m: typeof stand | undefined, who: number[], move: (o: THREE.Object3D, p: Spot, h: number, i: number) => void) => m?.place((o, j) => {
      const p = spots[who[j]], h = (p?.h ?? 1) * H;
      if (!p || h < 0.004) { o.scale.setScalar(0); return; }
      o.scale.setScalar(h);
      move(o, p, h, who[j]);
    });
    const stood = (o: THREE.Object3D, p: Spot) => { o.position.set(p.x, p.y ?? 0, p.z); o.rotation.y = p.ry ?? FRONT; };
    put(stand, standing, stood); put(lap, seated, stood); put(chair, seated, stood);
    put(heads, everyone, (o, p, h, i) => o.position.set(p.x, (p.y ?? 0) + (sits(i) ? 1.33 : 1.15) * h, p.z));
    put(stick, canes, (o, p, h) => {
      const a = p.ry ?? FRONT;
      o.position.set(p.x + Math.cos(a) * 0.62 * h, p.y ?? 0, p.z - Math.sin(a) * 0.62 * h);
      o.rotation.set(0, a, 0.5, "YXZ");
    });
  };
  return { parts: [stand, heads, lap, chair, stick].filter((part) => part !== undefined), place };
}
/** People who arrive one after another, from the left, once their floor is up. */
type Guests = { spots: Spot[]; look?: Look; move?: (i: number, time: number, spot: Spot) => Spot };

/* ---- What happens on each floor. x runs from -3 to 3, z from -1.7 to 1.7. ---- */
type Floor = { wall: string; props?: THREE.Object3D[]; guests?: Guests; update?: (time: number, picks: number[]) => void; busy?: boolean };
const glow = (color = "#ffd98a", k = 0.9) => paint(color, { emissive: color, emissiveIntensity: k });

function lobby(): Floor {
  const door = group([0, 0, -1.6], box(1.5, 1.5, 0.08, C.navy, [0, 0, 0], 0.01), box(0.66, 1.4, 0.1, glow("#ffe2a3", 0.45), [-0.36, 0, 0.01], 0.01), box(0.66, 1.4, 0.1, glow("#ffe2a3", 0.45), [0.36, 0, 0.01], 0.01));
  const plant = (x: number) => group([x, 0, -1.25], rod(0.2, 0.15, 0.3, C.navy), ball(0.3, C.pine, [0, 0.55, 0]));
  return {
    wall: C.paper, props: [door, plant(-1.3), plant(1.3)],
    // The people who started it.
    guests: { spots: [[-1.5, 0.75], [-0.95, 1.2], [-0.4, 0.7], [0.15, 1.15], [0.7, 0.7], [1.3, 1.1], [1.85, 0.6]].map(([x, z]) => ({ x, z })), look: { coat: (i) => [C.gold, C.navy, C.teal, C.pine, C.navy, C.olive, C.teal][i], sits: () => false, cane: () => false } },
  };
}

function together(): Floor {
  return {
    wall: C.sea,
    guests: { spots: range(50).map((i) => { const row = Math.floor(i / 10), k = i % 10; return { x: -2.72 + k * 0.58 + (row % 2) * 0.24 + (noise(i, 2) - 0.5) * 0.12, z: -1.15 + row * 0.64 + (noise(i, 5) - 0.5) * 0.14, ry: FRONT + (noise(i) - 0.5) * 0.9 }; }) },
  };
}

/** Swaps what is on show. The chosen one rises and the others sink away. */
const swap = (items: THREE.Object3D[]) => (picks: number[]) => items.forEach((o, i) => {
  const t = Math.max(picks[i] ?? 0, 0.0001);
  o.scale.set(mix(0.8, 1, t), t, mix(0.8, 1, t)); o.visible = t > 0.01;
});
const board = (draw: (c: CanvasRenderingContext2D) => void) =>
  group([-0.1, 0, -0.75], sheet(2.1, 1.12, draw, [0, 0.42, 0]), box(0.06, 1.56, 0.06, C.navy, [-0.9, 0, -0.06], 0.01), box(0.06, 1.56, 0.06, C.navy, [0.9, 0, -0.06], 0.01));
function careers(): Floor {
  const line = (c: CanvasRenderingContext2D, w: number, color: string, ...p: [number, number][]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const client = board((c) => {
    [[0.2, 0.14, C.gold], [0.2, 0.62, C.teal], [0.85, 0.38, C.navy], [1.5, 0.14, TERRA], [1.5, 0.62, C.olive]].forEach(([x, y, f]) => { c.fillStyle = f as string; c.fillRect(x as number, y as number, 0.4, 0.36); });
    line(c, 0.035, C.navy, [0.62, 0.32], [0.83, 0.5]); line(c, 0.035, C.navy, [0.62, 0.8], [0.83, 0.62]);
    line(c, 0.035, C.navy, [1.27, 0.5], [1.48, 0.32]); line(c, 0.035, C.navy, [1.27, 0.62], [1.48, 0.8]);
  });
  const money = board((c) => {
    line(c, 0.03, C.navy, [0.2, 0.12], [0.2, 0.98], [1.92, 0.98]);
    range(6).forEach((i) => { c.fillStyle = i % 2 ? C.mint : "#d9e9e4"; const h = 0.14 + i * 0.075; c.fillRect(0.32 + i * 0.27, 0.96 - h, 0.18, h); });
    line(c, 0.055, C.gold, [0.32, 0.78], [0.66, 0.66], [0.94, 0.72], [1.26, 0.44], [1.52, 0.5], [1.86, 0.18]);
  });
  const plan = board((c) => {
    range(5).forEach((i) => line(c, 0.012, "#b9c6c4", [0.35 + i * 0.35, 0.08], [0.35 + i * 0.35, 1.04]));
    [[0.2, 0.7, C.navy], [0.5, 0.75, C.teal], [0.85, 0.6, C.gold], [1.05, 0.55, C.olive], [1.45, 0.45, C.pine]].forEach(([x, w, f], i) => { c.fillStyle = f as string; c.beginPath(); c.roundRect(x as number, 0.1 + i * 0.19, w as number, 0.12, 0.06); c.fill(); });
  });
  const desk = group([1.95, 0, 0.35], box(1.35, 0.06, 0.8, C.paper, [0, 0.52, 0], 0.02), ...[-0.55, 0.55].map((x) => box(0.08, 0.52, 0.6, C.navy, [x, 0, 0], 0.01)));
  const on = (...o: THREE.Object3D[]) => group([1.95, 0.58, 0.35], ...o);
  const stacks = on(...range(3).map((i) => group([(i - 1) * 0.34, 0, i === 1 ? 0.1 : -0.05], ...range([4, 8, 6][i]).map((j) => rod(0.13, 0.13, 0.045, j % 2 ? C.gold : C.honey, [0, j * 0.05, 0], 20)))));
  const blocks = on(...range(4).map((i) => box(0.23, 0.23, 0.23, [C.navy, C.teal, C.gold, C.olive][i], [(i % 3) * 0.27 - 0.27 + (i > 2 ? 0.13 : 0), i > 2 ? 0.23 : 0, 0], 0.02)));
  const papers = on(turn(box(0.42, 0.05, 0.55, C.gold, [-0.2, 0, 0]), 0.3), turn(box(0.42, 0.05, 0.55, C.teal, [0.22, 0, 0]), -0.15));
  const items = [group([0, 0, 0], client, papers), group([0, 0, 0], money, stacks), group([0, 0, 0], plan, blocks)];
  const show = swap(items);
  return {
    wall: "#efe3c4", props: [...items, desk], update: (_, picks) => show(picks),
    guests: {
      spots: [[-2.35, -0.35, 0.3], [-1.85, 0.35, 0.6], [-1.15, 0.85, 1.1], [-0.35, 1, 1.6], [0.45, 0.75, 2.1], [1.55, -0.65, FRONT], [2.4, -0.6, FRONT], [2.0, 1.25, Math.PI / 2]].map(([x, z, ry]) => ({ x, z, ry })),
      look: { coat: (i) => [C.teal, C.gold, C.navy, C.olive, C.pine, C.navy, C.teal, C.gold][i], sits: (i) => i === 2, cane: () => false },
    },
  };
}

function social(): Floor {
  const wire = (z: number, y: number): V3[] => range(13).map((i) => [-2.9 + i * 0.483, y - Math.sin(((i % 6) / 6) * Math.PI) * 0.2, z]);
  const lines = [wire(-1.1, 1.72), wire(0.1, 1.76)];
  const bulbs = many(new THREE.SphereGeometry(0.066, 12, 8), 26, "#ffffff");
  bulbs.material = glow();
  bulbs.castShadow = false;
  bulbs.place((o, i) => { const [x, y, z] = lines[i > 12 ? 1 : 0][i % 13]; o.position.set(x, y - 0.07, z); });
  const table = group([0, 0, 0.3], box(4.5, 0.07, 0.8, C.paper, [0, 0.52, 0], 0.02), ...[-2, 0, 2].map((x) => box(0.09, 0.52, 0.6, STEEL, [x, 0, 0], 0.01)),
    ...range(10).map((i) => rod(0.13, 0.13, 0.02, i % 2 ? C.teal : C.gold, [-1.98 + i * 0.44, 0.59, i % 2 ? 0.2 : -0.2], 20)),
    ...range(7).map((i) => rod(0.05, 0.04, 0.13, [C.pine, TERRA, C.olive][i % 3], [-1.7 + i * 0.56, 0.59, i % 2 ? -0.24 : 0.24], 12)));
  return {
    wall: C.navy, props: [...lines.map((l) => cord(l, 0.014, C.paper)), bulbs, table], busy: true,
    guests: {
      spots: [...range(8).map((i) => ({ x: -2.05 + i * 0.58, z: -0.45 })), { x: -2.65, z: 0.35, ry: 0 }, { x: 2.65, z: 0.3, ry: Math.PI }, ...[-1.5, -0.2, 1.3].map((x) => ({ x, z: 1.15, ry: Math.PI / 2 }))],
      look: { sits: (i) => i === 9 || i === 3, coat: (i) => [C.gold, C.teal, TERRA, C.mint, C.gold, C.paper, C.teal][i % 7] },
      move: (i, time, s) => ({ ...s, y: Math.max(0, Math.sin(time * 1.7 + i * 1.9)) * 0.03 }),
    },
  };
}

function wider(): Floor {
  const arch = cut((s) => { s.moveTo(-0.62, 0); s.lineTo(-0.62, 0.95); s.absarc(0, 0.95, 0.62, Math.PI, 0, true); s.lineTo(0.62, 0); s.lineTo(0.44, 0); s.lineTo(0.44, 0.95); s.absarc(0, 0.95, 0.44, 0, Math.PI, false); s.lineTo(-0.44, 0); s.closePath(); }, 0.24, C.gold);
  const n = 11, look = { sits: (i: number) => i % 5 === 2 };
  const plain = crowd(n, { ...look, coat: () => "#ffffff" }), joined = crowd(n, { ...look, coat: (i) => [C.teal, C.navy, C.gold, C.pine, C.olive][i % 5] });
  const settled = crowd(8, { coat: (i) => [C.navy, C.gold, C.teal, C.olive][i % 4], sits: (i) => i === 5 });
  settled.place((i) => ({ x: -2.65 + (i % 4) * 0.95, z: -1.15 + Math.floor(i / 4) * 0.42 }));
  // Out of the elevator, through the arch and across the floor.
  const where = (i: number, time: number): Spot => {
    const t = (i / n + time * 0.018) % 1;
    return { x: mix(2.95, -2.85, t), z: 0.55 + (i % 2) * 0.3, ry: Math.PI, h: Math.min(1, t * 14, (1 - t) * 14) };
  };
  return {
    wall: C.mint, props: [group([0.75, 0, 0.68], turn(arch, 0.95)), ...plain.parts, ...joined.parts, ...settled.parts], busy: true,
    update: (time) => {
      plain.place((i) => { const w = where(i, time); return w.x > 0.75 ? w : undefined; });
      joined.place((i) => { const w = where(i, time); return w.x > 0.75 ? undefined : w; });
    },
  };
}

/* Counts here are real. 67 coins of $10 billion each, 7 of 24 people, and two
   bars where one is 2.6 times the other. */
function numbers(): Floor {
  const money = many(new THREE.CylinderGeometry(0.27, 0.27, 0.085, 28).translate(0, 0.0425, 0), 67, (i) => (i % 2 ? C.gold : C.honey));
  money.place((o, i) => { const k = Math.min(6, Math.floor(i / 10)); o.position.set(-2.1 + k * 0.7, (i - k * 10) * 0.092, k % 2 ? -0.05 : -0.45); });
  const four = crowd(24, { sits: () => false, cane: () => false, coat: (i) => ([2, 5, 8, 12, 15, 17, 22].includes(i) ? C.gold : C.navy) });
  four.place((i) => ({ x: -2.35 + (i % 8) * 0.67, z: -0.95 + Math.floor(i / 8) * 0.72 }));
  const bars = group([0, 0, -0.3], box(1.15, 0.6, 1, C.teal, [-0.95, 0, 0], 0.03), box(1.15, 0.6 * 2.6, 1, C.gold, [0.85, 0, 0], 0.03));
  const items = [group([0, 0, 0], money), group([0, 0, 0], ...four.parts), bars];
  const show = swap(items);
  const people = crowd(4, { coat: (i) => [C.pine, C.navy, C.olive, C.navy][i], sits: (i) => i === 1, cane: () => false });
  people.place((i) => ({ x: [-2.3, -1.55, 1.7, 2.4][i], z: [0.75, 1.1, 1.05, 0.7][i], ry: Math.PI / 2 }));
  const party = group([0, 0, 0], ...people.parts);
  return { wall: C.paper, props: [...items, party], update: (_, picks) => { show(picks.slice(3)); party.visible = (picks[4] ?? 0) < 0.5; } };
}

/* ---- The building. Each storey is one piece that rises from the last. ---- */
function storey(i: number, { wall, props = [] }: Floor) {
  const g = group([0, 0, 0]);
  const air = <T extends THREE.Object3D>(o: T) => { o.castShadow = false; return o; };
  const tall = F - 0.14;
  // The slab lets light through, so every room is bright.
  g.add(air(box(SHAFT - ROOM.left, 0.14, ROOM.front - ROOM.back + 0.1, C.paper, [(ROOM.left + SHAFT) / 2, -0.14, 0], 0.02)));
  g.add(box(WIDE, tall, 0.12, paint(wall, { emissive: wall, emissiveIntensity: 0.14 }), [MID, 0, ROOM.back + 0.06], 0));
  // The closed wing on the left, in terracotta fins with tall windows between.
  const deep = ROOM.front - ROOM.back, wide = ROOM.left - WING;
  g.add(air(box(wide, F, deep, BAKED, [(WING + ROOM.left) / 2, i ? -0.14 : 0, 0], 0)));
  const low = i ? -0.14 : 0;
  const fins = many(boxShape(0.1, i ? F : tall, 0.13), 38, (k) => (k % 3 ? TERRA : "#d97b50"));
  fins.castShadow = false;
  fins.place((o, k) => (k < 21 ? o.position.set(WING + 0.07 + (k / 20) * (wide - 0.14), low, ROOM.front + 0.05) : o.position.set(WING - 0.04, low, ROOM.back + 0.07 + ((k - 21) / 16) * (deep - 0.14))));
  g.add(fins);
  if (i === 0 || i > 3) {
    const panes = many(boxShape(0.24, tall * 0.68, 0.08), 5, (k) => (noise(k + i * 4, 6) > 0.4 ? "#ffe0a0" : "#c5dcdc"));
    panes.castShadow = false;
    panes.place((o, k) => o.position.set(WING + 0.43 + k * 0.69, 0.26, ROOM.front + 0.1));
    g.add(panes);
  } else {
    // The frosted glass box that hangs over the courtyard.
    const w = 2.6, d = 1.3, x = WING + 0.75, z = ROOM.front + d / 2;
    g.add(air(box(w, F, d, STEEL, [x, low, z], 0)));
    const glass = many(boxShape(1, 1, 1), 24, (k) => ["#eaf3f2", GLASS, "#cfe0e1"][Math.floor(noise(k + i * 24, 4) * 3)]);
    glass.castShadow = false;
    const h = F / 3;
    glass.place((o, k) => {
      const row = k % 3, c = Math.floor(k / 3);
      if (c < 5) { o.scale.set(w / 5 - 0.03, h - 0.03, 0.04); o.position.set(x - w / 2 + (c + 0.5) * (w / 5), low + row * h + 0.015, z + d / 2); }
      else { o.scale.set(0.04, h - 0.03, d / 3 - 0.03); o.position.set(x - w / 2, low + row * h + 0.015, z - d / 2 + (c - 4.5) * (d / 3)); }
    });
    g.add(glass);
  }
  // The elevator's glass shaft on the right.
  const pane = paint("#d5ecec", { transparent: true, opacity: 0.28 });
  g.add(box(SHAFT - ROOM.right, tall, 0.12, BAKED, [(SHAFT + ROOM.right) / 2, 0, ROOM.back + 0.06], 0));
  g.add(air(box(SHAFT - ROOM.right - 0.12, tall, 0.03, pane, [(SHAFT + ROOM.right) / 2, 0, CAB + 0.72], 0)), air(box(0.03, tall, 1.6, pane, [SHAFT, 0, CAB - 0.05], 0)));
  const frame = many(boxShape(0.07, tall, 0.07), 4, STEEL);
  frame.place((o, k) => o.position.set(k % 2 ? SHAFT : ROOM.right + 0.06, 0, k > 1 ? CAB + 0.72 : ROOM.back + 0.15));
  g.add(frame);
  // Thin terracotta along the front edge, as on the real one.
  g.add(air(box(ROOM.right - ROOM.left, 0.1, 0.05, TERRA, [MID, -0.12, ROOM.front + 0.05], 0)));
  const inside = group([MID, 0, 0], ...props);
  g.add(inside);
  return { g, inside };
}
/** The elevator runs a little back from the front. */
const CAB = 0.3;

function roof() {
  const w = SHAFT - WING + 0.5, d = ROOM.front - ROOM.back + 0.7, x = (WING + SHAFT) / 2;
  return group([0, 0, 0],
    box(w, 0.16, d, TERRA, [x, -0.14, 0.1], 0.02), box(w - 0.3, 0.1, d - 0.3, "#e9e4d6", [x, 0, 0.1], 0.02),
    box(2.5, 0.1, 2.6, "#8fae62", [WING + 1.75, 0.06, 0], 0.03), box(SHAFT - ROOM.right, 0.75, 1.9, GLASS, [(SHAFT + ROOM.right) / 2, 0.05, CAB - 0.2], 0.02), box(SHAFT - ROOM.right + 0.2, 0.1, 2.1, STEEL, [(SHAFT + ROOM.right) / 2, 0.8, CAB - 0.2], 0.02));
}

/** Short strokes along every edge that isn't built yet. */
function outline() {
  const x0 = WING, x1 = SHAFT, z0 = ROOM.back, z1 = ROOM.front, list: { a: V3; along: "x" | "y" | "z"; floor: number }[] = [];
  const run = (from: number, to: number, n: number) => range(n).map((i) => mix(from, to, (i + 0.5) / n));
  for (let f = 1; f <= FLOORS; f++) {
    const y = level(f);
    if (f < FLOORS) {
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [ROOM.left, z1], [ROOM.right, z1]] as const) run(y, y + F, 5).forEach((v) => list.push({ a: [x, v, z], along: "y", floor: f }));
    }
    if (f > 1) {
      for (const z of f === FLOORS ? [z0, z1] : [z1]) run(x0, x1, 26).forEach((v) => list.push({ a: [v, y, z], along: "x", floor: f - 0.2 }));
      for (const x of [x0, x1]) run(z0, z1, 8).forEach((v) => list.push({ a: [x, y, v], along: "z", floor: f - 0.2 }));
    }
  }
  const dashes = many(new THREE.BoxGeometry(0.2, 0.045, 0.045), list.length, C.gold);
  dashes.material = glow(C.gold, 0.4);
  dashes.castShadow = false;
  return {
    dashes,
    /** `up` is how much of each floor stands, from 0 to 1. */
    clear: (up: (floor: number) => number) => dashes.place((o, i) => {
      const { a, along, floor } = list[i];
      const t = clamp(1 - up(floor) * 2.4);
      if (t < 0.01) { o.scale.setScalar(0); return; }
      o.position.set(...a); o.scale.setScalar(t);
      if (along === "y") o.rotation.z = Math.PI / 2;
      if (along === "z") o.rotation.y = Math.PI / 2;
    }),
  };
}

function oak(): THREE.Object3D {
  const crown = range(13).map((i) => {
    const a = i * 2.4, k = i / 12, r = 1.15 * Math.sin(Math.PI * (0.18 + k * 0.72)) * (i % 2 ? 1 : 0.6);
    return ball(0.62 + noise(i, 4) * 0.3, i % 3 ? C.pine : "#2f756c", [Math.cos(a) * r, 1.75 + k * 1.75, Math.sin(a) * r]);
  });
  return group([0, 0, 0], rod(0.13, 0.24, 1.8, "#6d4524", [0, 0, 0], 16), turn(rod(0.06, 0.1, 1.1, "#6d4524", [0.05, 1.2, 0], 12), 0, 0, -0.8), turn(rod(0.06, 0.1, 1.1, "#6d4524", [-0.05, 1.1, 0], 12), 0, 0, 0.8), ...crown);
}

type Way = { eye: V3; at: V3 };
/** The view of each part, one after another. The first shows the whole plan. */
const WHOLE: Way = { eye: [9.5, 11.5, 34], at: [-0.1, 6.35, 0] };
const near = (i: number): Way => ({ eye: [MID + 2.5, level(i) + 2.9, 17], at: [MID - 0.45, level(i) + 0.95, 0] });
const VIEWS: Way[] = [
  { eye: [MID + 2.5, 4, 17.5], at: [MID - 0.45, 1.5, 0] },
  near(1), near(2), near(3), near(4), near(5),
  { eye: [10.5, 16, 41], at: [0, 6.1, -2] },
];

/** `home` is the building on the home page. It is seen from one spot and goes
    up at an even pace as `p` runs from 0 to 1. */
function ross(home = false): Model {
  const root = group([0, 0, 0]), site = group([0, 0, 0]);
  root.add(site);
  const add = (...o: THREE.Object3D[]) => site.add(...o);

  // The courtyard, with the old oak and level paths up to the door.
  add(box(18, BASE, 11, "#e6eee6", [0, 0, 1.4], 0.08), box(5.2, 0.05, 3.3, "#8fae62", [-5.6, BASE, 4.6], 0.03), box(3.4, 0.05, 3.3, "#8fae62", [6.6, BASE, 4.6], 0.03));
  const tree = oak(); tree.position.set(-5.9, BASE, 4.4); tree.scale.setScalar(0.95);
  add(tree, group([7, BASE, 4.6], ...range(3).map((i) => ball(0.42 - i * 0.05, i % 2 ? "#2f756c" : C.pine, [i * 0.62 - 0.6, 0.3, (i % 2) * 0.4]))));

  const sets = [lobby(), together(), careers(), social(), wider(), numbers()];
  const floors = sets.map((set, i) => {
    const { g, inside } = storey(i, set);
    g.position.y = level(i);
    const people = set.guests && crowd(set.guests.spots.length, set.guests.look);
    if (people) inside.add(...people.parts);
    add(g);
    return { g, inside, set, people, up: -1, met: -1 };
  });
  const lid = roof(); lid.position.y = level(FLOORS); add(lid);
  const logo = mark(), stand = group([MID - 0.3, 0, -0.2], box(4.4, 0.12, 0.9, C.paper, [0, 0, 0], 0.03), logo); logo.scale.setScalar(1.05); logo.position.y = 2.06; logo.rotation.y = home ? 0.2 : 0.18;
  add(stand);
  const plan = outline(), ink = plan.dashes.material as THREE.MeshStandardMaterial, gold = new THREE.Color(C.gold), blue = new THREE.Color("#2f5d7d");
  add(plan.dashes);

  // The elevator, with two people on their way up.
  const riders = crowd(2, { coat: (i) => [C.teal, C.navy][i], sits: (i) => i === 0, cane: () => false });
  riders.place((i) => ({ x: [-0.18, 0.32][i], z: [0.2, -0.3][i], ry: i ? FRONT : FRONT - 0.3 }));
  const cab = group([(SHAFT + ROOM.right) / 2, 0, CAB], box(1.12, 0.08, 1.2, C.gold, [0, 0, 0], 0.02), box(1.12, 0.08, 1.2, C.gold, [0, 1.5, 0], 0.02), box(1.04, 1.44, 0.05, glow("#ffe2a3", 0.5), [0, 0.07, -0.56], 0), ...[-0.52, 0.52].flatMap((x) => [-0.55, 0.55].map((z) => box(0.07, 1.46, 0.07, C.gold, [x, 0.06, z], 0))), group([0, 0.08, 0], ...riders.parts));
  add(cab);

  // At the end the courtyard and the roof are full, and leaders set off.
  const yard = crowd(home ? 46 : 60), top = crowd(10);
  const ground = range(60).map((i): Spot => { const row = Math.floor(i / 12), k = i % 12; return { x: -2.7 + k * 0.63 + (row % 2) * 0.3 + (noise(i, 9) - 0.5) * 0.4, z: 2.75 + row * 0.78 + (noise(i, 10) - 0.5) * 0.4, y: BASE, ry: noise(i) * 6.3 }; });
  const up = range(10).map((i): Spot => ({ x: [-3.1, -2.5, -2.75, -2.05, -1.95, 1.7, 2.25, 2.35, 2.9, 3.1][i], y: level(FLOORS) + 0.1, z: [0.5, 0.95, 1.55, 1.45, 0.65, 1.4, 0.7, 1.5, 1.1, 0.4][i], ry: FRONT + (noise(i) - 0.5) }));
  add(...yard.parts, ...top.parts);

  // Thirty companies on the skyline, each with someone from Michigan on top.
  const city = home ? [] : range(30).map((i) => {
    const a = Math.PI * (0.035 + (i / 29) * 0.93), r = 14.5 + noise(i, 2) * 6.5, w = 1.5 + noise(i, 7) * 0.7;
    const x = Math.cos(a) * r * 1.12, z = -Math.sin(a) * r * 0.85 - 1;
    const h = 2.6 + noise(i, 5) * 3.6 + Math.sin(a) * 6.4;
    const rows = Math.floor(h / 0.75), panes = many(boxShape(0.26, 0.4, 0.05), rows * 3, "#eef3ea");
    panes.castShadow = false;
    panes.place((q, j) => q.position.set(((j % 3) - 1) * w * 0.29, 0.3 + Math.floor(j / 3) * 0.75, w / 2));
    const o = group([x, 0, z], panes, box(w, h, w, ["#8fb3b5", "#a9c4c1", "#c6d3c6", "#7e9fab", "#d9cda6"][i % 5], [0, 0, 0], 0.03));
    return { o, x, z, h, wait: noise(i, 11) * 0.35 };
  });
  if (city.length) add(...city.map((c) => c.o));
  const heads = city.length ? crowd(30, { coat: (i) => [C.gold, C.navy, TERRA, C.pine, C.gold][i % 5] }) : undefined;
  if (heads) add(...heads.parts);

  const chosen = [1, 0, 0, 1, 0, 0];
  let before = -1, drawn = -1, filled = -1;
  const span = FLOORS + 1;
  /** Where the reader is, resting on each floor before moving on. */
  const rest = (u: number) => { const k = clamp(u - 0.5, 0, FLOORS), i = Math.floor(k); return i + ease(k - i, 0.2, 0.76); };
  const look = (p: number): View => {
    if (home) return { eye: [mix(13.5, 9.5, ease(p)), 9.8, 38], at: [-0.2, 6.9, 0.6] };
    const u = p * span, k = rest(u), i = Math.min(FLOORS - 1, Math.floor(k)), t = k - i, in0 = ease(u, 0, 0.42);
    const blend = (a: V3, b: V3, s: number) => a.map((v, n) => mix(v, b[n], s)) as V3;
    if (u < 0.5) return { eye: blend(WHOLE.eye, VIEWS[0].eye, in0), at: blend(WHOLE.at, VIEWS[0].at, in0) };
    const eye = blend(VIEWS[i].eye, VIEWS[i + 1].eye, t);
    // Step back a little on the way up, so the new floor can be seen arriving.
    eye[2] += Math.sin(t * Math.PI) * 3.4;
    return { eye, at: blend(VIEWS[i].at, VIEWS[i + 1].at, t) };
  };

  return {
    root, views: [look(0), look(1)], look, alive: true,
    update({ p, time, pick }) {
      const u = home ? mix(0.55, 6.75, p) : p * span, k = home ? clamp(u - 0.35, 0, FLOORS - 1) : Math.min(rest(u), FLOORS - 1);
      const dt = before < 0 || time === before ? 1 : Math.min(0.1, time - before) * 3.6;
      before = time;
      const wanted = [pick % 3, Math.floor(pick / 3) % 3];
      chosen.forEach((v, i) => { chosen[i] = mix(v, wanted[Math.floor(i / 3)] === i % 3 ? 1 : 0, Math.min(1, dt)); });

      const rise = (i: number) => (i < 1 ? 1 : home ? ease(u, i - 0.42, i + 0.32) : ease(u, i - 0.34, i + 0.14));
      floors.forEach((f, i) => {
        const t = rise(i);
        f.g.visible = t > 0.002;
        if (!f.g.visible) return;
        f.g.scale.y = t;
        // Furniture and people come once the walls are up.
        const met = i ? clamp((u - i - (home ? 0.1 : -0.02)) / (home ? 0.62 : 0.4)) : 1;
        f.inside.visible = met > 0.001;
        const settle = ease(met, 0, 0.5);
        f.inside.scale.set(1, Math.max(settle, 0.0001), 1);
        const { guests } = f.set;
        const watched = home || Math.abs(u - i - 0.5) < 1.6 || dt >= 1;
        if (guests && f.people && (f.met !== met || (guests.move && watched))) {
          const n = guests.spots.length;
          f.people.place((j) => {
            const h = ease(met * 1.9 - (guests.spots[j].x + 3) / 6 * 0.8, 0.1, 0.9);
            if (h < 0.01) return undefined;
            const s = guests.move ? guests.move(j, time, guests.spots[j]) : guests.spots[j];
            return { ...s, h: h * (n > 20 ? 0.94 : 1) };
          });
        }
        f.met = met;
        if (watched) f.set.update?.(time, chosen);
      });
      const capped = rise(FLOORS);
      lid.visible = capped > 0.002; lid.scale.set(mix(0.86, 1, capped), Math.max(capped, 0.0001), 1);
      // The mark comes down onto the roof last.
      const set = home ? ease(u, 6.12, 6.72) : ease(u, 6.02, 6.4);
      stand.visible = set > 0.002;
      stand.position.y = level(FLOORS) + 0.08 + (1 - set) * 3; stand.scale.setScalar(mix(0.35, 1, ease(set, 0, 0.6)));

      if (u !== drawn) {
        // Gold lines on the dark grounds and blue ones on the light.
        ink.color.lerpColors(gold, blue, home ? 1 : ease(u, 1.5, 2));
        ink.emissive.copy(ink.color);
        plan.clear((f) => rise(Number.isInteger(f) ? f : Math.ceil(f) - 1));
      }
      drawn = u;
      cab.position.y = level(k) - 0.02;

      const full = home ? clamp((u - 1.2) / 5.2) : ease(u, 5.7, 6.35);
      if (full !== filled) {
        yard.place((i) => { const h = clamp(full * 4 - noise(i, 12) * 3); return h > 0.01 ? { ...ground[i], h: ease(h) } : undefined; });
        const late = home ? ease(u, 6.3, 6.75) : ease(u, 6.1, 6.45);
        top.place((i) => { const h = clamp(late * 3 - noise(i, 13) * 2); return h > 0.01 ? { ...up[i], h } : undefined; });
      }
      filled = full;
      if (city.length) {
        city.forEach(({ o, wait }) => { const t = ease(u, 5.6 + wait, 6.1 + wait); o.visible = t > 0.002; o.scale.y = Math.max(t, 0.0001); });
        heads!.place((i) => { const { x, z, h, wait } = city[i], t = ease(u, 6.05 + wait, 6.25 + wait); return t > 0.01 ? { x, z, y: h, h: t * 1.9 } : undefined; });
      }
    },
  };
}
export const models: Models = { world: () => ross(), home: () => ross(true) };
