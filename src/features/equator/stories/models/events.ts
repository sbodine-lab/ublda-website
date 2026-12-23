import * as THREE from "three";
import { mark } from "./mark";
import { C, box, clamp, cut as carve, ease, group, many, mix, noise, paint, person, polygon, range, rider, sign, size, solid, turn, type Model, type Models, type V3, type View } from "./kit";
import { fuse, glow } from "./shim";

/* Every past event is a small island. Four ribbons in the club's colors spin
   up from a point and fling the islands out, then wind up into the UBLDA mark.
   The islands circle it and come forward when picked. The order matches `past`
   in pastEvents.ts. */

/** The page writes here while someone turns the ring. `by` is in radians and is
    used up by the next frame. */
export const push = { by: 0, held: false };

type Things = THREE.Object3D[];
type Isle = { root: THREE.Group; parts: THREE.Group[]; live: (dt: number, front: number, picked: boolean) => void };

const { sin, cos, PI } = Math;
const UP = new THREE.Vector3(0, 1, 0), aim = new THREE.Vector3();
/** Shapes are made once and stretched, because making hundreds takes long. */
const plain = (g: THREE.BufferGeometry) => { const p = new THREE.BufferGeometry().copy(g); p.deleteAttribute("uv"); p.clearGroups(); return p; };
const block = plain(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), round = plain(new THREE.SphereGeometry(1, 12, 9)), small = plain(new THREE.SphereGeometry(1, 8, 6));
const tubes = new Map<string, THREE.BufferGeometry>();
const tube = (taper: number, sides: number) => {
  const key = `${taper} ${sides}`;
  if (!tubes.has(key)) tubes.set(key, plain(new THREE.CylinderGeometry(taper, 1, 1, sides).translate(0, 0.5, 0)));
  return tubes.get(key)!;
};
const loops = [[0.1, 6, 24], [0.05, 4, 20]].map(([t, a, b]) => plain(new THREE.TorusGeometry(1, t, a, b)));
const LAMP = "#ffdf9e", BARK = "#8a5a3c", LEAF = "#2d7a6d", ORANGE = "#d9702b", SEA = "#2d7a86", TIDE = "#4f9f9e", CLAY = "#b06f35";
const wood = [C.sand, "#c4926a", BARK, "#5f3d2a"], hairs = ["#b57f22", "#5f3d2a", C.deep, C.deep, BARK];
/** Overshoots a little and settles. */
const back = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)) - 1; return Math.max(0.0001, 1 + 2.5 * t ** 3 + 1.5 * t * t); };
const tile = (w: number, h: number, d: number, color: string | THREE.Material, at: V3 = [0, 0, 0]) => { const m = solid(block, color, at); m.scale.set(w, h, d); return m; };
const bead = (r: number, color: string | THREE.Material, at: V3, tall = 1, deep = 1) => { const m = solid(r < 0.1 ? small : round, color, at); m.scale.set(r, r * tall, r * deep); return m; };
const rod = (top: number, bottom: number, h: number, color: string | THREE.Material, at: V3 = [0, 0, 0], sides = 12) => { const m = solid(tube(top / bottom, sides), color, at); m.scale.set(bottom, h, bottom); return m; };
const ring = (r: number, kind: number, color: string, at: V3 = [0, 0, 0]) => size(solid(loops[kind], color, at), r);
const cut: typeof carve = (...all) => { const m = carve(...all); m.geometry = plain(m.geometry); return m; };
/** Card cut along straight lines. */
const card = (points: [number, number][], depth: number, color: string = C.paper, at?: V3) => cut(polygon(points), depth, color, at, 0);
const stick = (a: V3, b: V3, r: number, color: string, end = r, sides = 6) => {
  aim.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const m = rod(end, r, aim.length(), color, a, sides);
  m.quaternion.setFromUnitVectors(UP, aim.normalize());
  return m;
};
const string = (points: V3[]) => points.slice(1).map((p, i) => stick(points[i], p, 0.012, C.navy, 0.012, 4));
/** A line on the ground, `arc` radians long from `from`, or a whole disc when `inner` is 0. */
const band = (inner: number, r: number, color: string, x = 0, z = 0, from = 0, arc = PI * 2) =>
  turn(solid(new THREE.RingGeometry(inner, r, 40, 1, from, arc), color, [x, inner ? 0.03 : 0.015, z]), 0, -PI / 2);
/** Between two points, `lift` higher. */
const along = (a: V3, b: V3, t: number, lift = 0): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) + lift, mix(a[2], b[2], t)];
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { m.castShadow = false; }); return o; };

type Spring = { x: number; v: number };
const spring = (): Spring => ({ x: 0, v: 0 });
/** Moves toward `to` without a jolt, however fast frames come. With no time
    gone by, as in the still pictures, it is there at once. */
function follow(s: Spring, to: number, k: number, dt: number) {
  if (!dt) { s.x = to; s.v = 0; return s.x; }
  const d = s.x - to, w = s.v + k * d, e = Math.exp(-k * dt);
  s.x = to + (d + w * dt) * e; s.v = (s.v - k * w * dt) * e;
  return s.x;
}
/** The same, chasing a point that sets off gently itself. */
const glide = (s: Spring, lead: Spring, to: number, k: number, dt: number) => follow(s, follow(lead, to, k * 2.4, dt), k, dt);

/** Ground of stacked card with lanterns below. Its rim wanders, and each sheet
    is smaller than the one above. */
function ground(top: string, under: string[], seed: number) {
  const layer = (r: number, y: number, h: number, color: string, k = 0.03) => {
    const m = solid(tube(1.05, 44).clone(), color, [0, y - h, 0]), p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + k * (sin(a * 3 + seed) * 0.6 + sin(a * 5 + seed * 2.3) * 0.4);
      p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w);
    }
    m.scale.set(r / 1.05, h, r / 1.05);
    return m;
  };
  return [layer(3, 0, 0.15, top), layer(2.94, -0.14, 0.07, C.paper), ...under.map((c, i) => layer(2.88 - i * 0.16 - i * i * 0.085, -0.2 - i * 0.5, 0.53, c, 0.03 + i * 0.03)),
    ...[-1.6, 0.2, 1.7].flatMap((x, i) => { const z = Math.sqrt(7.4 - x * x), y = -1.05 - noise(i, seed) * 0.3; return [stick([x, -0.7, z], [x, y, z], 0.014, C.navy), bead(0.12, LAMP, [x, y - 0.1, z])]; })];
}
/** A potted plant. */
const plant = (x: number, z: number) => [rod(0.2, 0.15, 0.32, C.paper, [x, 0, z]), ...range(4).map((i) => bead(0.2 - i * 0.03, i % 2 ? LEAF : C.pine, [x + sin(i * 2.4) * 0.09, 0.46 + i * 0.2, z + cos(i * 2.4) * 0.09], 1.25))];

/** Fuses what stands still. What moves is added after, to the set or to the people. */
function isle(land: Things, set: Things, folk: Things, onSet: Things, withFolk: Things, live: Isle["live"]): Isle {
  const parts = [land, set, folk].map((things) => fuse(group([0, 0, 0], ...things)));
  if (onSet.length) parts[1].add(...onSet);
  if (withFolk.length) parts[2].add(...withFolk);
  return { root: group([0, 0, 0], ...parts), parts, live };
}

/** Pieces that take long are made as the file loads, one at a time, so the page
    never freezes. A second scene on the same visit makes its own. */
const early: (() => void)[] = [];
function ahead<T>(make: () => T) {
  let first: T | undefined;
  early.push(() => { first = make(); });
  return () => { const made = first ?? make(); first = undefined; return made; };
}

const seated = plain(new THREE.LatheGeometry([[0.17, 0], [0.24, 0.05], [0.255, 0.3], [0.21, 0.56], [0.1, 0.68], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)), 12));
const cap = plain(new THREE.SphereGeometry(0.205, 12, 6, 0, PI * 2, 0, 1.7).rotateX(-0.5));
/** Someone on a chair, seen mostly from behind, so it has few corners. */
function guest(i: number, x: number, z: number, coat: string, face = PI, h = 0.82, arms = [-1, 1]) {
  const seat = i % 2 ? C.paper : C.honey;
  return size(turn(group([x, 0, z], solid(seated, coat, [0, 0.46, 0]), bead(0.19, wood[(i * 3 + 1) % 4], [0, 1.32, 0]), solid(cap, hairs[(i * 2) % 5], [0, 1.335, 0]),
    tile(0.4, 0.17, 0.46, C.navy, [0, 0.44, 0.24]), tile(0.36, 0.44, 0.15, C.navy, [0, 0, 0.42]),
    tile(0.52, 0.06, 0.5, seat, [0, 0.38, 0]), tile(0.52, 0.5, 0.06, seat, [0, 0.56, -0.27]), ...[-0.22, 0.22].map((k) => tile(0.05, 0.38, 0.44, C.navy, [k, 0, 0])),
    ...arms.map((k) => stick([k * 0.23, 0.98, 0], [k * 0.19, 0.64, 0.24], 0.07, coat, 0.055))), face), h);
}

/** Someone in a wheelchair, facing right. For sport it is low, with slanted wheels. */
function player(coat: string, skin: string, chair: string, at: V3, face: number, s = 1.1, sport = true) {
  const wheel = (k: number) => turn(group([-0.02, 0.38, k * 0.34], ring(0.36, 0, C.deep), ring(0.29, 1, chair, [0, 0, k * 0.03]), ...range(3).map((i) => { const a = i * 1.047, x = cos(a) * 0.34, y = sin(a) * 0.34; return stick([-x, -y, 0], [x, y, 0], 0.012, chair, 0.012, 4); })), 0, sport ? k * -0.24 : 0);
  const body = group([0, 0, 0], wheel(1), wheel(-1), tile(0.46, 0.08, 0.44, chair, [0.02, 0.4, 0]), tile(0.06, sport ? 0.3 : 0.52, 0.42, chair, [-0.25, 0.42, 0]), ...[-0.17, 0.17].flatMap((z) => [stick([0.2, 0.42, z], [0.5, 0.12, z], 0.024, chair), bead(0.07, C.deep, [0.42, 0.07, z * 1.3], 1, 0.4)]), tile(0.2, 0.03, 0.34, chair, [0.5, 0.08, 0]),
    ...(sport ? [stick([0.55, 0.15, -0.27], [0.55, 0.15, 0.27], 0.032, chair), turn(size(solid(loops[0], coat, [0, 1.38, 0]), 0.194), 0, PI / 2)] : [-0.17, 0.17].map((z) => stick([-0.22, 0.92, z], [-0.38, 0.95, z], 0.025, chair))),
    solid(seated, coat, [0, 0.47, 0]), bead(0.19, skin, [0, 1.33, 0]), turn(solid(cap, hairs[wood.indexOf(skin)], [0, 1.345, 0]), PI / 2),
    box(0.44, 0.18, 0.36, coat, [0.2, 0.46, 0], 0.07), tile(0.14, 0.38, 0.32, C.deep, [0.42, 0.11, 0]));
  const arms = turn(group([0, 1.03, 0], ...[-1, 1].flatMap((k) => [stick([0, 0, k * 0.24], [0.27, -0.03, k * 0.24], 0.07, coat, 0.058), stick([0.27, -0.03, k * 0.24], [0.5, 0.03, k * 0.13], 0.048, skin), bead(0.065, skin, [0.53, 0.04, k * 0.12])])), 0, 0, -0.75);
  if (sport) { fuse(body); flat(fuse(arms)); }
  const ride = group([0, 0, 0], body, arms);
  return { who: size(turn(group(at, ride), face), s), ride, arms };
}

const puff = cut((c) => { c.moveTo(-1.3, 0); [[-1.72, 0.44, -1.02, 0.5], [-0.9, 1.06, -0.28, 0.82], [0.32, 1.24, 0.56, 0.62], [1.02, 0.78, 1.06, 0.34], [1.62, 0.3, 1.3, 0]].forEach(([a, b, x, y]) => c.quadraticCurveTo(a, b, x, y)); }, 0.1, C.paper, [0, 0, 0], 0).geometry;

/** BLDA hosted two of the events, so each of those islands has its sign. It is
    the front of the kit's, and it waits for the club's font. */
await document.fonts.load("500 1px ClubSans").catch(() => []);
const plate = (sign("BLDA", 1).material as THREE.Material[])[4];
function host(w: number, at: V3) {
  const h = w * 0.44;
  return { face: flat(solid(new THREE.PlaneGeometry(w, h), plate, [at[0], at[1] + h / 2, at[2] + 0.06])), board: box(w + 0.1, h + 0.1, 0.1, C.navy, [at[0], at[1] - 0.05, at[2]], 0.03) };
}

/* December panel. Four speakers behind one table, snow at the windows. */
const panel = ahead(() => {
  const colors = [C.gold, C.paper, C.mint, C.honey];
  const talk = cut((s) => range(4).forEach((k) => { s.absarc(k % 3 ? 0.32 : -0.32, k > 1 ? 0.42 : 0.16, 0.16, (k + 2) * PI / 2, (k + 3) * PI / 2); if (!k) { s.lineTo(-0.07, 0); s.lineTo(-0.1, -0.2); s.lineTo(0.12, 0); } }), 0.1, C.paper, [0, 0, 0], 0.015).geometry;
  const bubbles = range(4).map((i) => flat(fuse(group([-1.68 + i * 1.12, 2.12 + (i % 2) * 0.34, -0.42], solid(talk, colors[i], [0, 0.2, 0]), ...range(3).map((k) => bead(0.062, C.navy, [(k - 1) * 0.22, 0.49, 0.07]))))));
  const pane = (x: number, z: number, y: number) => turn(group([x, 0, z], box(1.76, 2.3, 0.1, TIDE, [0, 0, 0], 0.03), tile(1.3, 1.34, 0.05, C.paper, [0, 0.72, 0.06]), tile(1.16, 1.2, 0.05, "#174a73", [0, 0.79, 0.075]),
    ...range(3).map((i) => card([[-0.3 + i * 0.08, 0], [0.3 - i * 0.08, 0], [0, 0.36]], 0.02, i ? C.mint : C.paper, [-0.2, 0.8 + i * 0.2, 0.115 + i * 0.008])), ...range(9).map((i) => bead(0.03, C.paper, [noise(i, x + 9) * 1 - 0.5, 1.15 + noise(i, x + 4) * 0.75, 0.11])),
    tile(0.05, 1.2, 0.03, C.paper, [0.12, 0.79, 0.115])), y);
  const bulb = (i: number): V3 => [-2.34 + i * 0.39, 2.4 - sin(((i % 4) / 4) * PI) * 0.16, (i - 6) ** 2 * 0.015 - 1.5];
  let t = 0;
  return isle(ground("#2c6286", [C.navy, SEA, C.sand, C.navy, C.teal], 1),
    [pane(-1.62, -1.35, 0.42), pane(0, -1.72, 0), pane(1.62, -1.35, -0.42), ...string(range(13).map(bulb)), ...range(13).map((i) => bead(0.055, LAMP, bulb(i))),
      band(0, 2.42, "#174a73", 0, 0.15), band(2.23, 2.28, C.teal, 0, 0.15),
      box(4.7, 0.12, 0.95, C.paper, [0, 1, 0.12], 0.04), tile(4.46, 1, 0.1, C.honey, [0, 0, 0.44]), ...range(8).map((i) => tile(0.05, 0.98, 0.03, C.gold, [-1.96 + i * 0.56, 0, 0.5])),
      ...range(4).flatMap((i) => { const x = -1.68 + i * 1.12; return [rod(0.09, 0.1, 0.03, C.navy, [x, 1.12, 0.22], 12), stick([x, 1.14, 0.22], [x, 1.42, 0.08], 0.018, C.navy), bead(0.06, C.navy, [x, 1.45, 0.06], 1.2)]; }), ...plant(-2.62, 0.1), ...plant(2.62, 0.1)],
    [...[C.teal, C.gold, C.mint, C.paper].map((color, i) => group([-1.68 + i * 1.12, 0, -0.68], person(color, wood[i], 1.42))),
      ...[-1.85, -0.95, 0.95, 1.85].map((x, i) => guest(i, x, 1.98 - Math.abs(x) * 0.18, [C.teal, C.paper, C.gold, C.mint][i])), player(C.gold, wood[2], C.paper, [0, 0, 1.95], PI / 2, 0.86, false).who],
    [], bubbles, (dt, front) => {
      t += dt;
      bubbles.forEach((b, i) => {
        // They take turns. Up close all four are out and the turn is a nudge.
        const k = (t * 0.16 + [0.12, 0.62, 0.37, 0.87][i]) % 1, talk = back(k, 0, 0.07) * (1 - ease(k, 0.5, 0.56)), out = back(front, 0.55 + i * 0.09, 0.72 + i * 0.09);
        const s = Math.max(talk, front > 0.5 ? out : 0);
        b.scale.setScalar(s * (1 + 0.1 * front * sin(clamp(k * 2) * PI) ** 2));
        b.rotation.z = sin(t * 1.3 + i * 2) * 0.05; b.visible = s > 0.01;
      });
    });
});

/* Lloyd Lewis joined on screen from Colorado. The sun comes up for him. */
const lewis = ahead(() => {
  const ridge = (points: [number, number][], color: string, z: number) => card([[-2.1, 0], ...points, [2.1, 0]], 0.05, color, [0, 0, z]);
  const snow = (x: number, y: number) => card([[-0.33, -0.33], [0, 0], [0.33, -0.33], [0.13, -0.24], [0, -0.36], [-0.15, -0.22]], 0.03, C.paper, [x, y, -0.2]);
  const sun = bead(0.34, paint("#ffbe55", { emissive: "#a87830" }), [0.72, 1, -0.37], 1, 0.18), shine = glow(1.2, LAMP, 0.9), day = paint(C.sand), low = new THREE.Color("#dfa77c"), high = new THREE.Color("#d3e6d6");
  shine.position.set(0.72, 1, -0.45);
  const cloud = solid(puff, C.paper); cloud.receiveShadow = false;
  const view = flat(group([0, 0.72, -1.05], tile(4.3, 2.55, 0.06, day, [0, 0, -0.53]), shine, sun, cloud));
  const hand = flat(fuse(group([0.62, 0.8, 1.6], stick([0, 0, 0], [0.02, 0.42, 0], 0.06, C.paper, 0.05), bead(0.07, wood[2], [0.02, 0.47, 0]))));
  let t = 3;
  return isle(ground("#58aaa5", [SEA, C.navy, C.gold, SEA, C.sand], 2.4),
    [group([0, 0.72, -1.05], ridge([[-2.1, 1.05], [-1.55, 1.5], [-0.95, 1.05], [-0.15, 1.95], [0.65, 1.1], [1.4, 1.66], [2.1, 1.2]], "#7fb9bd", -0.24), snow(-0.15, 1.95), snow(-1.55, 1.5), snow(1.4, 1.66),
      ridge([[-2.1, 0.85], [-1.2, 1.05], [-0.4, 0.75], [0.75, 0.98], [2.1, 0.7]], TIDE, -0.15), ridge([[-2.1, 0.5], [-1.1, 0.62], [0, 0.45], [2.1, 0.6]], C.pine, -0.06),
      ...[-1.85, -1.5, 0.7, 1.1, 1.45, 1.85].map((x, i) => rod(0.005, 0.13, 0.4 + noise(i, 7) * 0.22, i % 2 ? C.pine : LEAF, [x, 0.42, -0.02], 5)),
      ...[-0.2, 2.46].map((y) => box(4.7, 0.21, 0.66, C.navy, [0, y, -0.24], 0.06)), ...[-2.24, 2.24].map((x) => box(0.22, 2.8, 0.66, C.navy, [x, -0.18, -0.24], 0.06)), box(0.36, 0.16, 0.2, C.paper, [0, 2.66, 0], 0.04), bead(0.055, C.teal, [0, 2.74, 0.1])),
    ...[-1.5, 1.5].map((x) => box(0.26, 0.6, 0.9, C.navy, [x, 0, -1.2], 0.05)),
    band(0, 2.05, C.sand, 0, 0.95), band(1.9, 1.95, C.gold, 0, 0.95),
    rod(0.2, 0.22, 0.05, C.navy, [2.5, 0, 0.1], 14), stick([2.5, 0.05, 0.1], [2.5, 1.65, 0.1], 0.028, C.navy), rod(0.14, 0.3, 0.36, LAMP, [2.5, 1.5, 0.1], 16),
    ...plant(-2.5, 0)],
    [group([-0.85, 0.74, -0.96], person(C.gold, wood[1], 1.12)), guest(1, -1.6, 0.85, C.teal, PI - 0.4), guest(2, -0.62, 1.5, C.pine, PI - 0.12), guest(3, 0.4, 1.6, C.paper, PI, 0.82, [1]), player(C.navy, wood[3], C.paper, [1.45, 0, 1.05], PI / 2 + 0.35, 0.86, false).who],
    [view], [hand], (dt, front) => {
      t += dt;
      const up = ease(front, 0.45, 1), k = (t * 0.045) % 1, size = mix(0.3, 0.36, up);
      sun.position.y = shine.position.y = mix(1.22, 2.02, up) + sin(t * 0.7) * 0.03;
      sun.scale.set(size, size, 0.06);
      shine.scale.setScalar(mix(0.7, 1.15, up) + sin(t * 1.6) * 0.03);
      day.color.lerpColors(low, high, up);
      cloud.position.set(mix(-1.75, 1.75, k), 2.12 + sin(k * 9) * 0.03, -0.24); cloud.scale.setScalar(0.25 * back(Math.min(k, 1 - k), 0, 0.09));
      hand.rotation.set(mix(-2.35, -0.12, back(front, 0.75, 1)), 0, up * sin(t * 3) * 0.12);
    });
});

/* Andrew Parker on homes that fit the people in them. The lights come on, the
   door opens and someone rolls up the ramp to it. */
const parker = ahead(() => {
  const dark = new THREE.Color(SEA), warm = new THREE.Color(LAMP);
  const slope = 0.658;
  const panes = range(4).map(() => paint(SEA, { emissive: "#ffb648", emissiveIntensity: 0 }));
  const windows = [tile(0.42, 0.46, 0.03, panes[1], [-0.72, 0.76, 0.78]), tile(0.42, 0.46, 0.03, panes[2], [0.72, 0.76, 0.78]), turn(rod(0.15, 0.15, 0.04, panes[3], [0, 1.84, 0.75], 18), 0, PI / 2), tile(0.48, 0.94, 0.02, panes[0], [0, 0.21, 0.735])].map(flat);
  const door = group([-0.24, 0.21, 0.77], tile(0.48, 0.93, 0.045, C.navy, [0.24, 0, 0]));
  const spill = turn(glow(0.85, LAMP, 0.9), 0, -PI / 2), beam = spill.material as THREE.MeshBasicMaterial;
  spill.position.set(0, 0.225, 1.15);
  const smoke = flat(many(round, 4, C.paper));
  const home = fuse(group([0, 0, 0], rider(C.gold, wood[2], C.navy, 0.98, false)));
  const bed = (x: number) => [box(1.15, 0.4, 0.46, BARK, [x, 0, 1.42], 0.03), ...range(6).map((i) => i % 2 ? bead(0.085, i % 4 === 1 ? ORANGE : C.gold, [x - 0.45 + i * 0.18, 0.6 + noise(i, x) * 0.08, 1.47]) : bead(0.12, i % 4 ? LEAF : C.pine, [x - 0.45 + i * 0.18, 0.46, 1.4], 1.5))];
  const tree = (x: number, z: number, h: number, color: string) => size(group([x, 0, z], stick([0, 0, 0], [0.04, 1, 0], 0.08, BARK, 0.05), bead(0.5, color, [0, 1.35, 0], 1.05), bead(0.36, color, [0.3, 1.1, 0.14]), bead(0.34, color, [-0.32, 1.2, -0.05]), ...range(6).map((i) => bead(0.06, ORANGE, [sin(i * 2.2) * 0.44, 1.12 + (i % 3) * 0.2, 0.3 + cos(i * 2.2) * 0.16]))), h);
  const go = spring();
  let t = 0;
  return isle(ground("#6b9d72", [BARK, CLAY, C.pine, BARK, C.sand], 4),
    [box(2.95, 0.2, 2.4, C.honey, [-0.475, 0, -0.75], 0.03),
      group([-0.5, 0, -1.02],
        card([[-1.1, 0], [1.1, 0], [1.1, 1.3], [0, 2.15], [-1.1, 1.3]], 1.45, C.paper, [0, 0.2, 0]),
        ...[-1, 1].flatMap((k) => range(4).map((i) => { const d = 0.24 + i * 0.41; return turn(tile(0.46, 0.06, 1.86, i % 2 ? TIDE : C.teal, [k * d * cos(slope), 2.37 - d * sin(slope) + (3 - i) * 0.022, 0]), 0, 0, -k * slope); })), tile(0.14, 0.05, 1.9, C.pine, [0, 2.43, 0]),
        box(0.3, 0.95, 0.3, CLAY, [0.62, 1.75, -0.3], 0.02), box(0.38, 0.08, 0.38, C.navy, [0.62, 2.68, -0.3], 0.02),
        ...[-0.72, 0.72].flatMap((x) => [tile(0.54, 0.58, 0.05, C.navy, [x, 0.7, 0.745]), tile(0.03, 0.46, 0.02, C.navy, [x, 0.76, 0.805]), tile(0.42, 0.03, 0.02, C.navy, [x, 0.98, 0.807]), tile(0.6, 0.12, 0.15, CLAY, [x, 0.57, 0.81]), ...range(4).map((i) => bead(0.065, [ORANGE, C.gold][i % 2], [x - 0.21 + i * 0.14, 0.73, 0.84]))]),
        turn(rod(0.2, 0.2, 0.04, C.navy, [0, 1.84, 0.725], 18), 0, PI / 2), tile(0.6, 1.02, 0.03, C.teal, [0, 0.2, 0.725]), turn(tile(0.86, 0.05, 0.42, C.teal, [0, 1.32, 0.93]), 0, 0.3)),
      card([[0, 0], [1.7, 0], [0, 0.2]], 0.78, CLAY, [1, 0, 0.03]), ...[-0.35, 0.41].flatMap((z) => [stick([1, 0.78, z], [2.62, 0.58, z], 0.03, C.navy), ...range(3).map((i) => stick([1.05 + i * 0.76, 0, z], [1.05 + i * 0.76, 0.77 - i * 0.094, z], 0.026, C.navy))]),
      ...[[2.62, 0.62], [2.3, 1.25], [1.72, 1.75], [1.02, 2.15], [0.25, 2.45]].map(([x, z]) => band(0, 0.27, C.sand, x, z)), ...bed(-1.55), ...bed(-0.05),
      tree(-2.3, -0.85, 1.15, C.pine), tree(2, -1.35, 1.35, LEAF)],
    [group([-1.55, 0, 0.98], person(C.teal, wood[0], 1.05))], [group([-0.5, 0, -1.02], ...windows, door, spill, smoke)], [home], (dt, front) => {
      t += dt;
      panes.forEach((m, i) => { const on = ease(front, 0.5 + i * 0.1, 0.62 + i * 0.1); m.color.lerpColors(dark, warm, mix(0.35, 1, on)); m.emissiveIntensity = on * 0.4; });
      const open = ease(front, 0.8, 1); door.rotation.y = -open * 2; beam.opacity = open * 0.9; spill.visible = open > 0.01;
      // Up the ramp along x, then a turn toward the door.
      const u = follow(go, front > 0.8 ? 1 : 0, 1.9, dt), x = mix(2.3, 0.62, u) + (1 - u) * sin(t * 0.9) * 0.06, on = clamp((2.7 - x) / 1.7);
      home.position.set(x, 0.01 + on * 0.2, 0.03); home.rotation.set(0, PI - ease(u, 0.7, 1) * 0.75, on < 1 ? -0.117 * (1 - ease(on, 0.9, 1)) : 0);
      smoke.place((o, i) => { const k = (t * 0.17 + i / 4) % 1; o.position.set(0.62 + k * k * 0.5, 2.8 + k * 1.05, -0.3); o.scale.setScalar((0.1 + k * 0.13) * sin(Math.min(1, k * 1.05) * PI)); });
    });
});

/* The RossAbilities conference. A stage with a ramp, bunting and an audience
   that claps. */
const conference = ahead(() => {
  const sign = host(1.75, [0.18, 1.95, -1.36]);
  const posts: V3[] = [[-2.5, 2.05, 0.75], [-1.67, 2.62, -1.5], [2.03, 2.62, -1.5], [2.62, 2.05, 0.75]];
  const hang = (i: number, t: number) => along(posts[i], posts[i + 1], t, sin(t * PI) * (i === 1 ? -0.7 : -0.45));
  const flags = flat(many(card([[-0.15, 0], [0.15, 0], [0, -0.34]], 0.02, C.gold, [0, 0, 0]).geometry, 21, (i) => [C.teal, C.paper, C.navy, ORANGE][i % 4]));
  const seats = [[-1.35, 0.3], [-0.45, 0.3], [0.45, 0.3], [1.35, 0.3], [-1.75, 1.3], [-0.88, 1.38], [0.88, 1.38], [1.75, 1.3], [0, 1.42]], h = 0.78;
  const wheeler = player(C.gold, wood[0], C.navy, [0, 0, 1.42], PI / 2, 0.84, false); wheeler.arms.clear();
  const colors = [C.navy, C.paper, C.pine, C.teal, C.teal, C.navy, C.paper, SEA, C.gold];
  const arms = [many(tube(0.75, 6).clone().scale(0.075, 0.62, 0.075), 18, (i) => colors[i >> 1]), many(small.clone().scale(0.085, 0.1, 0.06).translate(0, 0.68, 0), 18, (i) => wood[((i >> 1) * 3 + 1) % 4])].map(flat);
  // Soft at the edges, because the picture of a glow is wrapped around them.
  const light = glow(1, LAMP, 0).material as THREE.MeshBasicMaterial;
  const beams = group([0, 0, 0], ...[[-0.9, 0.35], [1.5, 0.75]].map(([x, to]) => turn(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.62, 2.35, 20, 1, true).rotateY(PI).translate(0, -1.175, 0), light), 0, 0, Math.atan2(to - x, 2.2))));
  beams.children.forEach((b, i) => b.position.set(i * 2.4 - 0.9, 2.58, -1.2));
  let t = 0;
  return isle(ground(C.gold, [CLAY, C.paper, C.navy, CLAY, C.teal], 5.2),
    [box(3.6, 0.3, 1.45, C.paper, [0.18, 0, -1.25], 0.03), tile(3.5, 0.1, 0.03, C.teal, [0.18, 0.12, -0.52]), card([[0, 0], [0, 0.3], [-1.05, 0]], 0.72, C.honey, [-1.62, 0, -0.98]),
      ...range(11).map((i) => rod(0.2, 0.22, 2.25, i % 2 ? TIDE : C.teal, [-1.47 + i * 0.33, 0.29, -1.82], 9)), box(3.84, 0.1, 0.1, C.navy, [0.18, 2.56, -1.5], 0.02), ...posts.flatMap(([x, y, z]) => [rod(0.045, 0.055, y, C.navy, [x, 0, z]), bead(0.075, C.gold, [x, y + 0.04, z])]),
      ...range(3).flatMap((i) => string(range(8).map((k) => hang(i, k / 7)))), sign.board, ...[-0.9, 1.5].map((x) => turn(rod(0.11, 0.08, 0.2, C.deep, [x, 2.44, -1.2], 10), 0, 0, (0.2 - x) * -0.25)),
      box(0.62, 0.82, 0.4, C.honey, [-0.22, 0.3, -0.82], 0.03), turn(box(0.72, 0.06, 0.5, C.navy, [-0.22, 1.12, -0.82], 0.02), 0, 0.22),
      ...plant(2.45, -0.5), band(0, 2.3, "#c2913d", 0, 0.75)],
    [group([0.52, 0.3, -0.98], person(ORANGE, wood[1], 1.18)), ...seats.slice(0, 8).map(([x, z], i) => guest(i, x, z, colors[i], PI, h, [])), wheeler.who],
    [sign.face, flags], [...arms, beams], (dt, front) => {
      t += dt * mix(0.8, 1.15, front);
      flags.place((o, i) => { const n = Math.floor(i / 7); o.position.set(...hang(n, ((i % 7) + 0.5) / 7)); o.rotation.set(sin(t * 2.4 + i * 0.8) * mix(0.16, 0.42, front), (1 - n) * 1.05, 0); });
      const wave = ease(sin(t * 0.55 + 0.6), 0.2, 0.6), up = Math.max(wave, ease(front, 0.75, 1));
      arms.forEach((m) => m.place((o, i) => {
        const n = i >> 1, side = i % 2 ? 1 : -1, [x, z] = seats[n], big = n < 8 ? h : 0.89, late = noise(n, 3) * 0.35, lift = back(up, late, 0.65 + late), beat = Math.abs(sin(t * (4.6 + noise(n) * 0.9) + n * 1.7));
        o.position.set(x + side * 0.23 * big, 0.97 * big, z); o.rotation.set(mix(-2.5, -0.3, lift), 0, side * mix(0.12, mix(0.3, 0.02, beat), lift)); o.scale.setScalar(big);
      }));
      light.opacity = ease(front, 0.7, 1) * 0.5; beams.visible = light.opacity > 0.004;
    });
});

/* BLDA’s wheelchair basketball afternoon. The ball goes in every time. */
const basketball = ahead(() => {
  const rim: V3 = [1.445, 2.42, -0.337], top: V3 = [1.445, 2.54, -0.337], floor: V3 = [1.445, 0.19, -0.337];
  const shot = fuse(group([0, 0, 0], solid(plain(new THREE.SphereGeometry(0.175, 18, 13)), ORANGE), ...[0.4, 2].map((y) => turn(ring(0.172, 1, C.deep), y))));
  const net = flat(fuse(group(rim, ...range(18).flatMap((i) => { const way = i % 2 ? 1 : -1, a = Math.floor(i / 2) * 0.698, at = (v: number): V3 => { const r = 0.31 - 0.14 * sin(v * 1.5), b = a + way * v * 0.75; return [cos(b) * r, -v * 0.52, sin(b) * r]; }; return range(3).map((k) => stick(at(k / 3), at((k + 1) / 3), 0.011, C.paper, 0.011, 3)); }))));
  const sign = host(1.5, [-1.55, 1.1, -1.72]);
  const team = [player(C.teal, wood[2], C.navy, [-1.55, 0, 0.62], 0.31), player(C.navy, wood[0], C.paper, [-0.12, 0, -0.25], 0.5 + PI), player(C.teal, wood[3], C.navy, [0.55, 0, -1.9], -0.5), player(C.navy, wood[1], C.paper, [1, 0, 1.55], 1.6)];
  const lap: V3 = [-1.11, 0.86, 0.48], high: V3 = [-1.32, 1.86, 0.55];
  const raise = [0, 0, 0, 0], at = shot.position;
  let k = 0.34;
  return isle(ground("#d08f52", [BARK, "#d08f52", BARK, C.navy, C.gold], 3.1),
    [band(2.71, 2.76, C.paper), turn(group([2.3, 0, -0.75], tile(1.95, 0.016, 1.3, CLAY, [-1.2, 0, 0]), ...[-0.67, 0.67].map((z) => tile(1.95, 0.03, 0.05, C.paper, [-1.2, 0, z])), tile(0.05, 0.03, 1.39, C.paper, [-2.17, 0, 0]), band(0.57, 0.62, C.paper, -2.17, 0, PI / 2, PI), band(2.37, 2.42, C.paper, -0.95, 0, 1.95, 2.45),
      box(0.95, 0.16, 0.8, C.navy, [0.02, 0, 0], 0.04), rod(0.07, 0.08, 2.5, C.navy, [0, 0.1, 0], 14), box(0.3, 1, 0.3, C.teal, [0, 0.16, 0], 0.08), stick([0, 2.45, 0], [-0.46, 2.72, 0], 0.055, C.navy),
      box(0.07, 1.06, 1.56, C.navy, [-0.49, 2.25, 0], 0.03), box(0.05, 0.94, 1.44, C.paper, [-0.52, 2.31, 0], 0.02), tile(0.02, 0.46, 0.6, C.teal, [-0.55, 2.42, 0]), tile(0.02, 0.36, 0.5, C.paper, [-0.56, 2.47, 0]), tile(0.12, 0.05, 0.12, ORANGE, [-0.6, 2.38, 0])), 0.45),
    turn(ring(0.31, 0, ORANGE, rim), 0, PI / 2), ...[-0.6, 0.6].map((x) => rod(0.04, 0.045, 1.2, C.navy, [-1.55 + x, 0, -1.76], 8)), sign.board],
    [], [sign.face, net], [...team.map((p) => p.who), shot], (dt, front, picked) => {
      // Picked, the shot waits until everyone is looking.
      if (!(picked && front < 0.86 && k > 0.02 && k < 0.09)) k = (k + dt * 0.19) % 1;
      const up = ease(k, 0.09, 0.19), fly = clamp((k - 0.19) / 0.23), drop = clamp((k - 0.42) / 0.12), roll = ease(k, 0.54, 0.86);
      if (k < 0.19) at.set(...along(lap, high, up));
      else if (k < 0.42) at.set(...along(high, top, fly, 4.2 * fly * (1 - fly)));
      else if (k < 0.54) at.set(...along(top, floor, drop ** 1.5));
      else {
        // It bounces back around the defender.
        at.set(...along(floor, lap, roll)); at.z += sin(roll * PI) * 0.9;
        at.y = mix(0.19 + Math.abs(sin(roll * PI * 3)) * (0.6 - roll * 0.3), 0.86, ease(roll, 0.8, 1));
      }
      shot.rotation.set(0, 0.4, k < 0.19 ? 0 : (k - 0.19) * 26 * (1 - ease(k, 0.86, 0.95)));
      const s = k > 0.41 && k < 0.7 ? Math.exp(-(k - 0.41) * 16) * sin((k - 0.41) * 62) : 0;
      net.scale.set(1 + s * 0.22, 1 + s * 0.42, 1 + s * 0.22);
      // The shooter, a raised hand in front of the shot, and two who cheer.
      raise[0] = mix(up, 1 - ease(k, 0.56, 0.84), ease(k, 0.19, 0.24)); raise[1] = ease(k, 0.08, 0.18) * (1 - ease(k, 0.42, 0.55)); raise[2] = ease(k, 0.47, 0.54) * (1 - ease(k, 0.7, 0.8)); raise[3] = ease(k, 0.3, 0.45) * (1 - ease(k, 0.55, 0.7));
      team.forEach(({ ride, arms }, i) => {
        arms.rotation.z = mix(-0.55, 1.25, raise[i]) + (i && sin(k * 60) * 0.1 * raise[i]);
        ride.position.x = sin(k * PI * 2 + i * 1.9) * (i ? 0.12 : 0.02); ride.rotation.y = ride.position.x;
      });
    });
});

const emblem = ahead(() => fuse(mark()));
for (const make of early) { make(); await new Promise((done) => setTimeout(done)); }

const R = 4.6, SLOT = (PI * 2) / 5, HIGH = 5.5, SEGS = 64, TAIL = 28;
function swirl(): Model {
  const events = [panel(), lewis(), parker(), conference(), basketball()].map((e, i) => {
    const holder = group([0, 0, 0], e.root);
    holder.userData.pick = i + 1;
    return { ...e, holder, out: spring(), lead: spring() };
  });
  const logo = emblem(), logoHolder = group([0, 0, 0], logo);
  const moon = glow(3.4, C.paper, 0), moonlight = moon.material as THREE.MeshBasicMaterial;
  logoHolder.add(moon); moon.position.z = -0.6;

  // Bands of paper whose points move: four ribbons in the colors of the mark,
  // and streamers behind each island.
  const strip = (n: number, segs: number, color: string) => {
    const pairs = n * (segs + 1), index: number[] = [];
    for (let j = 0; j < pairs; j++) if ((j + 1) % (segs + 1)) index.push(...[0, 1, 2, 2, 1, 3].map((k) => j * 2 + k));
    const [at, normal] = [3, 3].map((size) => new THREE.BufferAttribute(new Float32Array(pairs * 6), size));
    const mesh = solid(new THREE.BufferGeometry().setIndex(index).setAttribute("position", at).setAttribute("normal", normal), paint(color, { side: THREE.DoubleSide }));
    mesh.frustumCulled = mesh.receiveShadow = false;
    const put = (j: number, p: THREE.Vector3, half: THREE.Vector3, up: THREE.Vector3) => {
      for (let k = 0; k < 2; k++) {
        const v = j * 2 + k, w = 1 - k * 2;
        at.setXYZ(v, p.x + half.x * w, p.y + half.y * w, p.z + half.z * w); normal.setXYZ(v, up.x, up.y, up.z);
      }
      at.needsUpdate = normal.needsUpdate = true;
    };
    return { mesh, put };
  };
  const bands = [C.teal, C.navy, C.gold, C.olive].map((c) => strip(1, SEGS, c)), ribbons = group([0, 0, 0], ...bands.map((b) => b.mesh));
  const trails = strip(10, TAIL, C.paper); flat(trails.mesh);

  // Small things that follow the islands out and stay in the air.
  const colors = [C.paper, C.teal, C.paper, C.gold, C.navy, C.paper, ORANGE, C.mint];
  const bits = flat(many(block.clone().scale(0.28, 0.025, 0.36), 28, (i) => colors[i % 8]));
  const wing = card([[0, -0.34], [0.12, -0.2], [0.78, -0.12], [0.2, 0.22], [0, 0.42]], 0.015, C.paper, [0, 0, 0]).geometry.rotateX(-PI / 2);
  const birds = flat(many(wing, 10, (i) => (i > 5 ? C.mint : C.paper)));
  const haze = paint(C.paper, { transparent: true, opacity: 0.55 }), clouds = flat(group([0, 0, 0], ...range(6).map(() => solid(puff, haze))));

  const wrap = group([0, 0, 0], logoHolder, ...events.map((e) => e.holder), ribbons, trails.mesh, bits, birds, clouds);
  wrap.userData.first = true;
  const theta = spring(), aimed = spring(), twist = spring(), rest = spring(), resting = spring();
  let last = 0;

  /** Where an island is on its way out, at any moment of the opening. */
  const way = { a: 0, r: 0, y: 0, e: 0, t: 0 };
  const fly = (i: number, p: number) => {
    // From the back all the way around, in the direction the ribbons turn.
    const t = clamp((p - 0.13 - ((i + 3) % 5) * 0.095) / 0.46), e = 1 - (1 - t ** 1.3) ** 2.6;
    way.t = t; way.e = e; way.a = i * SLOT - (1 - e) * 1.8; way.r = R * (e + 0.16 * sin(e * PI) * e); way.y = 2.5 + (1 - e) * 1.2 + sin(e * PI) * 1.9;
    return way;
  };
  const view: View = { eye: [0, 9, 26], at: [0, 2, 0] };
  const here = new THREE.Vector3(), next = new THREE.Vector3(), side = new THREE.Vector3();

  function unroll(p: number) {
    ribbons.visible = p < 0.82;
    if (!ribbons.visible) return;
    const open = ease(p, -0.05, 0.27), wide = mix(3.6, 2.4, ease(p, 0.25, 0.42)), circle = ease(p, 0.33, 0.56), pull = ease(p, 0.5, 0.73), thin = 1 - ease(p, 0.68, 0.82), spin = 9.5 * (1 - (1 - p) ** 2.2) + pull * 3;
    // A funnel, then hoops that lean toward us, then a tight bud for the mark.
    const point = (j: number, v: number, out: THREE.Vector3) => {
      const u = 0.5 + (v - 0.5) * thin, a = (j * PI) / 2 + u * mix(4.4, 3.2, circle) + spin;
      const r = mix(mix(open * (0.06 + wide * u ** 1.3), 2.2 + sin(j * 2.1) * 0.25, circle), (0.25 + 0.6 * sin(u * PI)) * thin, pull);
      out.set(sin(a) * r, mix(mix(0.15 + open * 5.2 * u ** 0.75, HIGH + 0.9 - cos(a) * 0.9 + sin(a + j * 1.57) * 0.6, circle), HIGH + (u - 0.5) * 3.6, pull), cos(a) * r);
      return a;
    };
    bands.forEach(({ put }, j) => { for (let k = 0; k <= SEGS; k++) {
      const u = k / SEGS, a = point(j, u, here), roll = 0.35 + sin(u * 5 + p * 7 + j) * 0.75;
      point(j, u + 0.01, next);
      side.set(sin(a) * sin(roll), cos(roll), cos(a) * sin(roll));
      next.sub(here).cross(side).normalize();
      put(k, here, side.multiplyScalar(0.36 * sin(u * PI) ** 0.55 * open * thin + 0.002), next);
    } });
  }
  function streak(p: number) {
    trails.mesh.visible = p > 0.1 && p < 0.99;
    if (!trails.mesh.visible) return;
    // Two thin streamers behind each island, one a little longer than the other.
    for (let i = 0; i < 10; i++) for (let k = 0; k <= TAIL; k++) {
      const u = k / TAIL, odd = i % 2, { a, r, y, t } = fly(i >> 1, p - 0.01 - u * (odd ? 0.17 : 0.24)), far = r + (odd ? 0.5 : -0.45) * u;
      here.set(sin(a + theta.x) * far, y - 0.5 + (odd ? 0.25 : -0.2) + sin(u * 7 + i) * 0.22 * u, cos(a + theta.x) * far);
      trails.put(i * (TAIL + 1) + k, here, side.set(0, (odd ? 0.05 : 0.08) * sin(t * PI) * Math.min(1, u * 8) * (1 - u), 0), UP);
    }
  }

  const model: Model = {
    root: group([0, 0, 0], wrap),
    views: [view, view],
    alive: true,
    update({ p, time, pick }) {
      const dt = clamp(time - last, 0, 0.05); last = time;
      const picked = pick > 0 && p > 0.8, by = push.by, held = push.held;
      push.by = 0;
      const q = glide(rest, resting, picked ? 1 : 0, 3.8, dt);
      if (picked) {
        // The ring turns until the picked island's place is in front.
        const goal = (1 - pick) * SLOT;
        glide(theta, aimed, goal + Math.round((theta.x - goal) / 6.2832) * 6.2832, 3.5, dt);
        if (held && dt) { twist.x += by; twist.v = by / dt; } else follow(twist, 0, 2.4, dt);
      } else {
        follow(twist, 0, 2.4, dt);
        if (held && dt) { theta.x += by; theta.v += (clamp(by / dt, -4, 4) - theta.v) * (1 - Math.exp(-dt * 14)); }
        else { theta.v += (0.13 * ease(p, 0.8, 1) - theta.v) * (1 - Math.exp(-dt * 1.4)); theta.x += theta.v * dt; }
        aimed.x = theta.x; aimed.v = theta.v;
      }
      const calm = 1 - q * 0.6, rush = clamp(theta.v, -3, 3) * (1 - q), settle = ease(p, 0, 0.94), wide = ease(p, 0, 0.62);
      const turned = settle * 0.75 - 0.75, tilt = mix(0.2, 0.384, settle), far = mix(19, 27.5, wide), look = mix(mix(2.4, 2.7, settle), 4.2, q);
      view.at[1] = look; view.eye = [sin(turned) * cos(tilt) * far, look + sin(tilt) * far, cos(turned) * cos(tilt) * far];

      const lead = pick - 1, busy = events.some((e, i) => i !== lead && e.out.x > 0.3);
      events.forEach(({ holder, root: isle, parts, live, out, lead: before }, i) => {
        const { a: slot, r, y, e, t } = fly(i, p), a = slot + theta.x;
        holder.visible = t > 0;
        if (!t) return;
        // The one in front leaves before the next one comes.
        const o = glide(out, before, picked && i === lead && (!busy || !dt) && Math.abs(sin(a / 2)) < 0.68 ? 1 : 0, i === lead ? 4.4 : 5.4, dt);
        const bank = 4 * e * (1 - e) * 0.42, swing = 6 * o * (1 - o);
        const x = sin(a) * (mix(r, 5.5, q) * (1 - o) + swing), z = (cos(a) * mix(r, 5.2, q) - 4 * q) * (1 - o) + 4.2 * o;
        holder.position.set(x, mix(y + (2.3 - cos(a) * 0.5) * q, 3.9, o) + sin(time * 0.9 + i * 1.3) * 0.14 * calm - out.v * 0.3, z);
        const near = 1 + 0.12 * cos(a) * (1 - q);
        holder.scale.setScalar(ease(t, 0, 0.8) * mix(mix(0.66, 0.47, q) * near, 1.24, o) + 0.0001);
        holder.rotation.x = -cos(a) * bank + sin(time * 0.7 + i * 2) * 0.035 * calm - out.v * 0.09;
        holder.rotation.z = sin(a) * bank + sin(time * 0.62 + i * 1.7) * 0.04 * calm - rush * 0.05;
        isle.rotation.y = (1 - e) * -5 + sin(a) * 0.35 * (1 - o) + (sin(time * 0.4) * 0.12 - 0.1) * o + twist.x * o;
        // The ground first, then what stands on it, then the people.
        [[0.22, 0.62], [0.42, 0.8]].forEach(([from, to], n) => { const part = parts[n + 1], pop = back(t, from, to); part.visible = t > from; part.scale.set(mix(0.7, 1, pop), pop, mix(0.7, 1, pop)); });
        // Those at the back hold still.
        const awake = Math.max(1 - q, o);
        if (!dt || awake > 0.02) live(dt * awake, o, picked && i === lead);
      });

      const grow = back(p, 0.68, 0.96), face = ease(p, 0.66, 1);
      const ly = mix(HIGH, 7.6, q), lz = -6 * q;
      logoHolder.visible = p > 0.68;
      logoHolder.position.set(0, ly + sin(time * 0.8) * 0.08, lz);
      logoHolder.scale.setScalar(grow * mix(1, 0.62, q));
      logo.rotation.y = (1 - face) * -1.3 + sin(time * 0.45) * 0.26 + rush * 0.08;
      // The navy half needs light behind it on the navy page.
      moonlight.opacity = events[3].out.x * 0.55; moon.visible = moonlight.opacity > 0.01;
      unroll(p); streak(p);

      bits.place((o, i) => {
        const { a, r, y, t } = fly(i % 5, p - 0.03 - noise(i, 3) * 0.13), free = ease(p, 0.55, 0.98), dx = (noise(i, 9) - 0.5) * (0.3 + t), dz = (noise(i, 8) - 0.5) * (0.3 + t);
        const b = noise(i, 5) * 6.283 + theta.x * (0.5 + noise(i, 6) * 0.4) + time * 0.05, far = 2.7 + noise(i, 7) * 1.2;
        o.position.set(mix(sin(a + theta.x) * r + dx, sin(b) * far, free), mix(y + dx * dz * 5, ly - 0.3 + noise(i, 8) * 2.6, free) + sin(time * 0.8 + i) * 0.12, mix(cos(a + theta.x) * r + dz, cos(b) * far + lz, free));
        o.rotation.set(time * 0.5 + i + p * 8, time * 0.35 + i * 2, i); o.scale.setScalar(ease(t, 0, 0.2) * mix(1, ease(-cos(b), 0, 0.35), free));
      });
      birds.visible = p > 0.7;
      birds.place((o, i) => {
        const n = i >> 1, k = i % 2 ? -1 : 1, b = -time * 0.33 - n * 1.35 + (1 - face) * 3, far = 3.3 * ease(p, 0.7, 1), beat = sin(time * 6.5 + n * 2) * (0.35 + 0.3 * sin(time * 0.7 + n));
        o.position.set(sin(b) * far, ly + (2.1 + cos(b) * 1.2 + (n % 3) * 0.3) * mix(1, 0.7, q) + sin(time * 0.6 + n * 2) * 0.15, cos(b) * far + lz);
        o.rotation.set(0, b + PI / 2, k > 0 ? 0.3 + beat : PI - 0.3 - beat, "YXZ"); o.scale.setScalar(p < 0.72 ? 0 : 0.62);
      });
      clouds.children.forEach((o, i) => {
        const b = i * 1.05 + 0.5, far = 4.4 + noise(i, 2) * 1.6;
        o.position.set(sin(b) * far + sin(time * 0.12 + i * 2) * 0.35, 0.5, cos(b) * far * 0.85 - 0.6); o.scale.setScalar(ease(p, 0.2 + i * 0.05, 0.6 + i * 0.05) * (0.75 + noise(i) * 0.45));
      });
    },
  };
  return model;
}
export const models: Models = { swirl };
