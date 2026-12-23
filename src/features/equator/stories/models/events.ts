import * as THREE from "three";
import { mark } from "./mark";
import { C, WOODS, beam, between, birds, box, boxShape, clamp, crowdShapes, cut, ease, fuse, glow, glows, group, many, mix, noise, paint, polygon, poses, puffs, pushing, range, rod, roller, seated, sign, size, solid, tree, turn, walker, type Hair, type Model, type Models, type Pose, type V3, type View } from "./kit";

/* Every past event is a small island. Four ribbons in the club's colors spin
   up from a point and fling the islands out, then wind up into the UBLDA mark.
   The islands circle it and come forward when picked. The order matches `past`
   in pastEvents.ts. */

/** The page writes here while someone turns the ring. `by` is in radians and is
    used up by the next frame. */
export const push = { by: 0, held: false };

type Things = THREE.Object3D[];
/** `front` is how far an island has come forward, and `busy` how much its people do. */
type Live = (dt: number, front: number, busy: number, picked: boolean) => void;
type Isle = { root: THREE.Group; parts: THREE.Group[]; dolls: THREE.Object3D; cast: THREE.Group; live: Live };

const { sin, cos, PI } = Math;
const UP = new THREE.Vector3(0, 1, 0), aim = new THREE.Vector3();
/** Round shapes are made once and stretched, because making hundreds takes long. */
const round = new THREE.SphereGeometry(1, 12, 9), small = new THREE.SphereGeometry(1, 8, 6);
const LAMP = "#ffdf9e", BARK = "#8a5a3c", LEAF = "#2d7a6d", ORANGE = "#d9702b", SEA = "#2d7a86", TIDE = "#4f9f9e", CLAY = "#b06f35";
/** Overshoots a little and settles. */
const back = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)) - 1; return Math.max(0.0001, 1 + 2.5 * t ** 3 + 1.5 * t * t); };
const tile = (w: number, h: number, d: number, color: string | THREE.Material, at?: V3) => box(w, h, d, color, at, 0);
const bead = (r: number, color: string | THREE.Material, at: V3, tall = 1, deep = 1) => { const m = solid(r < 0.1 ? small : round, color, at); m.scale.set(r, r * tall, r * deep); return m; };
const ring = (r: number, thick: number, color: string, at?: V3) => solid(new THREE.TorusGeometry(r, thick, 5, 24), color, at);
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

/** Where the lanterns below an island hang. */
const lanterns = (seed: number) => [-1.6, 0.2, 1.7].map((x, i): V3 => [x, -1.15 - noise(i, seed) * 0.3, Math.sqrt(7.4 - x * x)]);
/** Soft light at each of these points. A click goes through it. */
const shine = (points: V3[], r: number) => { const all = glows(points.length, LAMP, r); points.forEach((at, i) => all.set(i, ...at)); all.raycast = () => {}; return all; };
/** Ground of stacked card with lanterns below. Its rim wanders, and each sheet
    is smaller than the one above. */
function ground(top: string, under: string[], seed: number) {
  const layer = (r: number, y: number, h: number, color: string, k = 0.03) => {
    const m = rod(r, r / 1.05, h, color, [0, y - h, 0], 40), p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + k * (sin(a * 3 + seed) * 0.6 + sin(a * 5 + seed * 2.3) * 0.4);
      p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w);
    }
    return m;
  };
  return [layer(3, 0, 0.15, top), layer(2.94, -0.14, 0.07, C.paper), ...under.map((c, i) => layer(2.88 - i * 0.16 - i * i * 0.085, -0.2 - i * 0.5, 0.53, c, 0.03 + i * 0.03)),
    ...lanterns(seed).flatMap(([x, y, z]) => [stick([x, -0.7, z], [x, y + 0.1, z], 0.014, C.navy), bead(0.12, LAMP, [x, y, z])])];
}
/** A potted plant. */
const plant = (x: number, z: number) => [rod(0.2, 0.15, 0.32, C.paper, [x, 0, z]), ...range(4).map((i) => bead(0.2 - i * 0.03, i % 2 ? LEAF : C.pine, [x + sin(i * 2.4) * 0.09, 0.46 + i * 0.2, z + cos(i * 2.4) * 0.09], 1.25))];

/** A chair for someone `h` tall, with few corners because it is seen small. */
const stool = (x: number, z: number, face: number, h: number, color: string) => size(turn(group([x, 0, z], tile(0.42, 0.05, 0.42, color, [0, 0.225, 0]), tile(0.42, 0.34, 0.045, color, [0, 0.42, -0.21]), ...[-0.18, 0.18].map((k) => tile(0.035, 0.5, 0.38, "#5b4027", [k, -0.02, -0.02]))), face), h);
const COATS = [C.teal, C.gold, "#b5674a", C.paper, C.mint, ORANGE, C.navy], HAIRS: Hair[] = ["short", "bob", "curls", "bun", "wrap", "long"];
const TINTS = ["#2a1a12", "#1c1714", "#6b4426", "#3b2416", "#8f6234"], LEGS = [C.deep, "#6e8a93", "#23425a", "#8a7a5c"];
/** Someone on an island, facing +z. `code` is the number of a coat, a skin and a
    hairstyle, with one more for a white chair. While the island circles, a
    simple doll stands in for them. In front, the one who moves takes over in
    the same pose. */
function someone(kind: "sit" | "stand" | "ride", x: number, z: number, face: number, h: number, code: string, pose: Pose = kind === "stand" ? poses.stand : kind === "ride" ? pushing(0, 0) : {}, y = 0) {
  const coat = COATS[+code[0]], skin = WOODS[+code[1]], hair = HAIRS[+code[2]], chair = code[3] ? C.paper : C.navy;
  const sit = kind === "sit", ride = kind === "ride", some = (list: string[], k: number) => list[Math.floor(noise(x + z, k) * list.length)];
  const tint = code[2] === "4" ? C.gold : some(TINTS, 2), legs = some(LEGS, 3), base = sit ? seated(pose) : pose, look = { hair, tint, legs, pose: base }, s = crowdShapes(kind, look), at: V3 = [x, y, z], way = face - (ride ? PI / 2 : 0);
  const doll = size(turn(group(at, solid(s.top, coat), solid(s.legs, legs), solid(s.skin, skin), solid(s.hair, tint), ...(ride ? [solid(s.chair!, chair)] : [])), way), h);
  const who = ride ? roller(coat, skin, chair, h, look) : walker(coat, skin, h, look);
  who.position.set(...at); who.rotation.y = way;
  /** Goes from the first pose to another. */
  const mine = count++ % 2, act = (to: Pose, k = 1) => { if (odd < 0 || odd === mine) who.pose(between(base, sit ? seated(to) : to, k)); };
  return { doll, who, act, at, seat: sit ? [stool(x, z, face, h, +code[1] % 2 ? C.honey : C.paper)] : [] };
}
type Someone = ReturnType<typeof someone>;
/** Each frame moves every other person, which nobody can see and costs half. -1 moves all. */
let odd = -1, count = 0;
const both = (...arm: number[]): Pose => ({ armL: arm, armR: arm });
const nod = (y: number, x = 0): Pose => ({ ...poses.sit, head: [x, 0, y] });
/** Hands that talk. */
const chat = (t: number, i: number): Pose => ({
  armL: [0.95 + sin(t * 2.1 + i) * 0.22, 0.3 + sin(t * 1.3 + i) * 0.2, 1.1 + sin(t * 2.7 + i) * 0.4, -0.15], armR: [0.85 + sin(t * 1.7 + i * 2) * 0.22, 0.25 + sin(t * 1.9) * 0.15, 1.15 + sin(t * 2.4 + i * 3) * 0.4, 0.1],
  back: [0.06, sin(t * 0.8 + i) * 0.04, sin(t * 0.6 + i) * 0.12], head: [sin(t * 2.2 + i) * 0.08, 0.04, sin(t * 0.7 + i) * 0.35],
});
const raised = (t: number): Pose => ({ ...poses.sit, armR: [2.9, -0.22 - sin(t * 2.4) * 0.08, 0.1], head: [-0.15] });
const cheers = (t: number): Pose => ({ armL: [2.75, sin(t) * 0.12 - 0.4, 0.25], armR: [2.75, sin(t) * -0.12 - 0.4, 0.25], head: [-0.18] });
const waves = (t: number): Pose => ({ ...poses.wave, armL: [0.2, 2.3, 0.65 + sin(t * 8) * 0.35, -1.57] });

/** Fuses what stands still. What moves is added after, to the set or to the people. */
function isle(land: Things, set: Things, people: Someone[], onSet: Things, onFolk: Things, live: Live): Isle {
  const parts = [land, [...set, ...people.flatMap((p) => p.seat)]].map((things) => fuse(group([0, 0, 0], ...things))), dolls = fuse(group([0, 0, 0], ...people.map((p) => p.doll))), cast = group([0, 0, 0], ...people.map((p) => p.who));
  if (onSet.length) parts[1].add(...onSet);
  parts.push(group([0, 0, 0], dolls, cast, ...onFolk));
  return { root: group([0, 0, 0], ...parts), parts, dolls, cast, live };
}

/** Pieces that take long are made as the file loads, one at a time, so the page
    never freezes. Coming back to the page uses them again. The first of every
    kind of figure takes longest, so those come first. */
const early: (() => void)[] = range(7).map((i) => () => someone(i > 5 ? "ride" : "sit", 0, 0, 0, 1, "00" + (i % 6)));
function ahead<T>(make: () => T) {
  let made: T | undefined;
  const get = () => (made ??= make());
  early.push(get);
  return get;
}

/** BLDA hosted two of the events, so each of those islands has its sign. It is
    the front of the kit's, and it waits for the club's font. */
await document.fonts.load("500 1px ClubSans").catch(() => []);
const plate = (sign("BLDA", 1).material as THREE.Material[])[4];
function host(w: number, at: V3) {
  const h = w * 0.44;
  return { face: flat(solid(new THREE.PlaneGeometry(w, h), plate, [at[0], at[1] + h / 2, at[2] + 0.06])), board: box(w + 0.1, h + 0.1, 0.1, C.navy, [at[0], at[1] - 0.05, at[2]], 0.03) };
}

/** The audience of the panel, made on its own because it is a lot at once. */
const guests = ahead(() => [...[-1.85, -0.95, 0.95, 1.85].map((x, i) => someone("sit", x, 1.98 - Math.abs(x) * 0.18, PI + x * 0.12, 1.04, ["434", "340", "515", "122"][i], i === 3 ? both(0.6, 0.06, 1.35, 0.4) : undefined)), someone("ride", 0, 1.95, PI, 0.98, "0211")]);
/* December panel. Four speakers behind one table, snow at the windows. Whoever
   has the floor moves their hands, and the others look their way. */
const panel = ahead(() => {
  const X = range(4).map((i) => -1.68 + i * 1.12), colors = [C.gold, C.paper, C.mint, C.honey];
  const talk = cut(polygon([...range(32).map((n): [number, number] => { const k = n >> 3, a = (k - 1 + (n % 8) / 7) * PI / 2; return [(k > 1 ? -0.32 : 0.32) + cos(a) * 0.16, (k % 3 ? 0.42 : 0.16) + sin(a) * 0.16]; }), [-0.07, 0], [-0.1, -0.2], [0.12, 0]]), 0.1, C.paper).geometry;
  const bubbles = X.map((x, i) => flat(fuse(group([x, 1.62 + (i % 2) * 0.36, -0.5], solid(talk, colors[i], [0, 0.2, 0]), ...range(3).map((k) => bead(0.062, C.navy, [(k - 1) * 0.22, 0.49, 0.07]))))));
  const pane = (x: number, z: number, y: number) => turn(group([x, 0, z], box(1.76, 2.3, 0.1, TIDE, [0, 0, 0], 0.03), tile(1.3, 1.44, 0.05, C.paper, [0, 0.62, 0.06]), tile(1.16, 1.3, 0.05, "#174a73", [0, 0.69, 0.075]),
    ...range(3).map((i) => card([[-0.3 + i * 0.08, 0], [0.3 - i * 0.08, 0], [0, 0.36]], 0.02, i ? C.mint : C.paper, [-0.2, 0.7 + i * 0.2, 0.115 + i * 0.008])), ...range(9).map((i) => bead(0.03, C.paper, [noise(i, x + 9) * 1 - 0.5, 1.05 + noise(i, x + 4) * 0.85, 0.11])),
    tile(0.05, 1.3, 0.03, C.paper, [0.12, 0.69, 0.115])), y);
  const bulb = (i: number): V3 => [-2.34 + i * 0.39, 2.4 - sin(((i % 4) / 4) * PI) * 0.16, (i - 6) ** 2 * 0.015 - 1.5];
  const h = 1.3, desk = both(0.78, 0.1, 0.85, 0.55), lights = shine(range(13).map(bulb), 0.3);
  const speakers = X.map((x, i) => someone("sit", x, -0.62, x * -0.06, h, ["020", "101", "242", "333"][i], desk)), crowd = guests();
  const eye = spring();
  let t = 0;
  return isle(ground("#2c6286", [C.navy, SEA, C.sand, C.navy, C.teal], 1),
    [pane(-1.62, -1.35, 0.42), pane(0, -1.72, 0), pane(1.62, -1.35, -0.42), ...string(range(13).map(bulb)), ...range(13).map((i) => bead(0.055, LAMP, bulb(i))),
      band(0, 2.42, "#174a73", 0, 0.15), band(2.23, 2.28, C.teal, 0, 0.15),
      box(4.7, 0.1, 0.92, C.paper, [0, 0.64, 0.1], 0.04), tile(4.46, 0.65, 0.1, C.honey, [0, 0, 0.42]), ...range(8).map((i) => tile(0.05, 0.63, 0.03, C.gold, [-1.96 + i * 0.56, 0, 0.48])),
      ...X.flatMap((x, i) => [stick([x, 0.72, 0.24], [x, 1, 0.1], 0.016, C.navy), bead(0.052, C.navy, [x, 1.02, 0.09], 1.2), tile(0.3, 0.012, 0.2, C.sand, [x - 0.36, 0.737, 0.25 + (i % 2) * 0.06])]),
      ...plant(-2.62, 0.1), ...plant(2.62, 0.1)],
    [...speakers, ...crowd], [lights], bubbles, (dt, front, busy) => {
      t += dt;
      let sum = 0, all = 0;
      const turns = X.map((x, i) => { const k = (t * 0.13 + [0.05, 0.55, 0.3, 0.8][i]) % 1, w = ease(k, 0, 0.05) * (1 - ease(k, 0.22, 0.29)); sum += w * x; all += w; return w; });
      const to = follow(eye, all ? sum / all : 0, 4, dt);
      bubbles.forEach((b, i) => {
        // They take turns. Up close all four are out and the turn is a nudge.
        const s = Math.max(turns[i], back(front, 0.55 + i * 0.09, 0.72 + i * 0.09) * 0.86);
        b.scale.setScalar(s); b.rotation.z = sin(t * 1.3 + i * 2) * 0.05; b.visible = s > 0.01;
      });
      lights.power(front * 0.9);
      if (!busy) return;
      speakers.forEach(({ act }, i) => act(between({ ...desk, head: [0.02, 0, clamp((to - X[i]) * 0.55, -0.75, 0.75)] }, chat(t, i), turns[i]), busy));
      crowd.forEach(({ act, at }, i) => {
        const look = nod(clamp((at[0] - to) * 0.3, -0.6, 0.6), sin(t * 1.1 + i * 2) * 0.05), up = i === 1 ? back(front, 0.8, 1) : 0;
        act(i > 3 ? { ...pushing(0, 0), head: look.head } : i === 3 ? { ...both(0.6, 0.06, 1.35 + sin(t * 5) * 0.04, 0.4), head: [0.35 * ease(sin(t * 0.7)), 0, 0] } : between(look, raised(t), up), busy);
      });
    });
});

/* Lloyd Lewis joined on screen from Colorado. The sun comes up for him, and he
   waves hello. */
const lewis = ahead(() => {
  const ridge = (points: [number, number][], color: string, z: number) => card([[-2.1, 0], ...points, [2.1, 0]], 0.05, color, [0, 0, z]);
  const snow = (x: number, y: number) => card([[-0.33, -0.33], [0, 0], [0.33, -0.33], [0.13, -0.24], [0, -0.36], [-0.15, -0.22]], 0.03, C.paper, [x, y, -0.39]);
  const sun = bead(0.34, paint(C.deep, { emissive: "#f5b04c" }), [0.95, 1, -0.49], 1, 0.18), halo = shine([[0, 0, 0]], 1), day = paint(C.sand), low = new THREE.Color("#dfa77c"), high = new THREE.Color("#e4f0de");
  const view = group([0, 0.72, -1.2], tile(4.2, 2.55, 0.06, day, [0, 0, -0.56]), halo, sun, fuse(group([0, 0, 0], ridge([[-2.1, 1.05], [-1.55, 1.5], [-0.95, 1.05], [-0.15, 1.95], [0.65, 1.1], [1.4, 1.66], [2.1, 1.2]], "#7fb9bd", -0.43), snow(-0.15, 1.95), snow(-1.55, 1.5), snow(1.4, 1.66),
    ridge([[-2.1, 0.85], [-1.2, 1.05], [-0.4, 0.75], [0.75, 0.98], [2.1, 0.7]], TIDE, -0.34), ridge([[-2.1, 0.5], [-1.1, 0.62], [0, 0.45], [2.1, 0.6]], C.pine, -0.26),
    ...[-1.85, 0.2, 0.7, 1.1, 1.45, 1.85].map((x, i) => rod(0.005, 0.13, 0.4 + noise(i, 7) * 0.22, i % 2 ? C.pine : LEAF, [x, 0.42, -0.17], 5)))));
  // Nothing on a lit screen lies in the shade of its frame.
  view.traverse((m) => { m.castShadow = m.receiveShadow = false; });
  const guest = someone("stand", -0.75, -1.18, 0.12, 2, "130", undefined, -0.5), h = 1.04;
  const crowd = [someone("sit", -1.65, 0.85, PI - 0.42, h, "323"), someone("sit", -0.62, 1.5, PI - 0.12, h, "542"), someone("sit", 0.42, 1.55, PI + 0.05, h, "601"), someone("ride", 1.45, 1.05, PI + 0.42, 0.98, "410")];
  let t = 3, since = 0;
  return isle(ground("#58aaa5", [SEA, C.navy, C.gold, SEA, C.sand], 2.4),
    [group([0, 0.72, -1.2],
      ...[-0.2, 2.46].map((y) => box(4.5, 0.21, 0.96, C.navy, [0, y, -0.1], 0.06)), ...[-2.14, 2.14].map((x) => box(0.22, 2.8, 0.96, C.navy, [x, -0.18, -0.1], 0.06)), box(0.36, 0.16, 0.2, C.paper, [0, 2.66, 0.2], 0.04), bead(0.055, C.teal, [0, 2.74, 0.3])),
    box(3.3, 0.5, 0.8, "#c08a55", [0, 0, -1.25], 0.04), tile(0.02, 0.4, 0.02, BARK, [0, 0.05, -0.845]),
    band(0, 2.05, C.sand, 0, 0.95), band(1.9, 1.95, C.gold, 0, 0.95), 
    rod(0.2, 0.22, 0.05, C.navy, [2.5, 0, 0.1], 14), stick([2.5, 0.05, 0.1], [2.5, 1.65, 0.1], 0.028, C.navy), rod(0.14, 0.3, 0.36, LAMP, [2.5, 1.5, 0.1], 16),
    ...plant(-2.5, 0)],
    [guest, ...crowd], [view], [], (dt, front, busy) => {
      t += dt; since = front > 0.9 ? since + dt : 0;
      const up = ease(front, 0.45, 1), size = mix(0.3, 0.36, up);
      sun.position.y = mix(1.05, 1.86, up) + sin(t * 0.7) * 0.03; halo.set(0, 0.95, sun.position.y, -0.24, 0.8, mix(0.7, 1.15, up));
      sun.scale.set(size, size, 0.06);
      day.color.lerpColors(low, high, up);
      if (!busy) return;
      const hello = ease(front, 0.55, 0.9) * (1 - ease(since, 2.6, 3.4));
      guest.act(between(chat(t, 1), waves(t), hello), busy);
      crowd.forEach(({ act }, i) => {
        const look = nod([0.05, 0, -0.12, -0.1][i] + sin(t * 0.6 + i) * 0.08, -0.16 + sin(t * 1.2 + i * 2) * 0.04);
        act(i > 2 ? { ...pushing(0, 0), head: look.head } : between(look, raised(t), i === 1 ? back(since, 2.8, 3.4) : 0), busy);
      });
    });
});

/* Andrew Parker on homes that fit the people in them. At dusk the lights come
   on, the door opens and someone rolls up the ramp to it. */
const parker = ahead(() => {
  const dark = new THREE.Color(SEA), warm = new THREE.Color(LAMP);
  const slope = 0.658;
  const panes = range(4).map(() => paint(SEA, { emissive: "#ffb648", emissiveIntensity: 0 }));
  const windows = [tile(0.42, 0.46, 0.03, panes[1], [-0.72, 0.76, 0.78]), tile(0.42, 0.46, 0.03, panes[2], [0.72, 0.76, 0.78]), turn(rod(0.15, 0.15, 0.04, panes[3], [0, 1.84, 0.75], 18), 0, PI / 2), tile(0.56, 1.1, 0.02, panes[0], [0, 0.21, 0.735])].map(flat);
  const door = group([-0.28, 0.21, 0.77], tile(0.56, 1.09, 0.045, C.navy, [0.28, 0, 0]));
  const lamps = shine([[-0.72, 1, 0.9], [0.72, 1, 0.9], [0, 0.9, 0.95], [0, 1.84, 0.85], ...lanterns(4).map(([x, y, z]): V3 => [x + 0.5, y, z + 1.02])], 0.55);
  const smoke = puffs(4, C.paper, 0.17);
  const home = someone("ride", 2.35, 0.03, -PI / 2, 0.82, "131", undefined, 0.01), friend = someone("stand", -1.6, 0.98, 0.55, 0.84, "513", poses.relaxed);
  const bed = (x: number) => [box(1.15, 0.34, 0.42, BARK, [x, 0, 1.6], 0.03), ...range(6).map((i) => i % 2 ? bead(0.085, i % 4 === 1 ? ORANGE : C.gold, [x - 0.45 + i * 0.18, 0.54 + noise(i, x) * 0.08, 1.65]) : bead(0.12, i % 4 ? LEAF : C.pine, [x - 0.45 + i * 0.18, 0.4, 1.58], 1.5))];
  const go = spring();
  let t = 0, went = -1;
  return isle(ground("#6b9d72", [BARK, CLAY, C.pine, BARK, C.sand], 4),
    [box(2.95, 0.2, 2.4, C.honey, [-0.475, 0, -0.75], 0.03),
      group([-0.5, 0, -1.02],
        card([[-1.1, 0], [1.1, 0], [1.1, 1.3], [0, 2.15], [-1.1, 1.3]], 1.45, C.paper, [0, 0.2, 0]),
        ...[-1, 1].flatMap((k) => range(4).map((i) => { const d = 0.24 + i * 0.41; return turn(tile(0.46, 0.06, 1.86, i % 2 ? TIDE : C.teal, [k * d * cos(slope), 2.37 - d * sin(slope) + (3 - i) * 0.022, 0]), 0, 0, -k * slope); })), tile(0.14, 0.05, 1.9, C.pine, [0, 2.43, 0]),
        box(0.3, 0.95, 0.3, CLAY, [0.62, 1.75, -0.3], 0.02), box(0.38, 0.08, 0.38, C.navy, [0.62, 2.68, -0.3], 0.02),
        ...[-0.72, 0.72].flatMap((x) => [tile(0.54, 0.58, 0.05, C.navy, [x, 0.7, 0.745]), tile(0.03, 0.46, 0.02, C.navy, [x, 0.76, 0.805]), tile(0.42, 0.03, 0.02, C.navy, [x, 0.98, 0.807]), tile(0.6, 0.12, 0.15, CLAY, [x, 0.57, 0.81]), ...range(4).map((i) => bead(0.065, [ORANGE, C.gold][i % 2], [x - 0.21 + i * 0.14, 0.73, 0.84]))]),
        turn(rod(0.2, 0.2, 0.04, C.navy, [0, 1.84, 0.725], 18), 0, PI / 2), tile(0.7, 1.19, 0.03, C.teal, [0, 0.2, 0.725]), turn(tile(0.92, 0.05, 0.42, C.teal, [0, 1.47, 0.93]), 0, 0.3)),
      card([[0, 0], [1.7, 0], [0, 0.2]], 0.78, CLAY, [1, 0, 0.03]), ...[-0.35, 0.41].flatMap((z) => [stick([1, 0.68, z], [2.62, 0.5, z], 0.026, C.navy), ...range(3).map((i) => stick([1.05 + i * 0.76, 0, z], [1.05 + i * 0.76, 0.67 - i * 0.084, z], 0.022, C.navy))]),
      ...[[2.62, 0.62], [2.3, 1.25], [1.72, 1.75], [1.02, 2.15], [0.25, 2.45]].map(([x, z]) => band(0, 0.27, C.sand, x, z)), ...bed(-1.35), ...bed(0.1),
      group([-2.3, 0, -0.85], tree(C.pine, 1.1)), group([2, 0, -1.35], tree(LEAF, 1.45))],
    [home, friend], [group([-0.5, 0, -1.02], ...windows, door, lamps, smoke)], [], (dt, front, busy) => {
      t += dt;
      panes.forEach((m, i) => { const on = ease(front, 0.5 + i * 0.1, 0.62 + i * 0.1); m.color.lerpColors(dark, warm, mix(0.35, 1, on)); m.emissiveIntensity = on * 0.55; });
      door.rotation.y = -ease(front, 0.8, 1) * 2; lamps.power(ease(front, 0.55, 0.95));
      smoke.rise(t * 0.5, [0.62, 2.8, -0.3], 1.1, 1, 0.5);
      // Up the ramp along x, then a turn toward the door.
      const u = follow(go, front > 0.8 ? 1 : 0, front > 0.8 ? 1.5 : 5, dt), x = mix(2.35, 0.42, u), on = clamp((2.7 - x) / 1.7);
      if (!busy) return;
      home.who.position.set(x, 0.01 + on * 0.2, 0.03); home.who.rotation.set(0, PI - ease(u, 0.7, 1) * 0.6, -0.117 * ease(on, 0.2, 0.4) * (1 - ease(on, 0.9, 1)));
      const hi = ease(u, 0.95, 1);
      if (u !== went) home.who.roll(2.35 - x, 1 - ease(u, 0.8, 0.99));
      if (hi) home.act(waves(t), hi);
      went = u;
      friend.act(between(poses.relaxed, waves(t + 1), ease(front, 0.7, 0.95)), busy);
    });
});

/* The RossAbilities conference. The hall goes dark, a speaker takes a bow and
   the audience claps, some with the raised hands of Deaf applause. */
const conference = ahead(() => {
  const sign = host(1.75, [0.18, 1.95, -1.36]);
  const posts: V3[] = [[-2.5, 2.05, 0.75], [-1.67, 2.62, -1.5], [2.03, 2.62, -1.5], [2.62, 2.05, 0.75]];
  const hang = (i: number, t: number) => along(posts[i], posts[i + 1], t, sin(t * PI) * (i === 1 ? -0.7 : -0.45));
  const flags = flat(many(card([[-0.15, 0], [0.15, 0], [0, -0.34]], 0.02, C.gold, [0, 0, 0]).geometry, 21, (i) => [C.teal, C.paper, C.navy, ORANGE][i % 4]));
  // Two rings of seats around the speaker, each at its own angle.
  const seats = [-0.9, -0.32, 0.32, 0.9, -1.02, -0.52, 0.52, 1.02].map((a, i) => { const r = i > 3 ? 2.45 : 1.45; return [0.2 + sin(a) * r, cos(a) * r - 1, PI + a]; }), h = 0.95;
  const crowd = [...seats.map(([x, z, face], i) => someone("sit", x, z, face, h, ["311", "540", "023", "402", "630", "314", "045", "522"][i])), someone("ride", 0.2, 1.5, PI, 0.92, "6211")];
  const lead = someone("stand", 0.52, -0.98, 0, 1.12, "333", undefined, 0.3);
  const beams = [[-0.9, 0.35], [1.5, 0.75]].map(([x, to]) => beam([x, 2.5, -1.2], [to, 0.3, -0.9], 0.62, "#ffe2a4", 0.55, 0.08));
  const lamps = shine([...lanterns(5.2), ...posts.map(([x, y, z]): V3 => [x, y + 0.04, z]), [-0.9, 2.44, -1.15], [1.5, 2.44, -1.15]], 0.42);
  let t = 0;
  return isle(ground(C.gold, [CLAY, C.paper, C.navy, CLAY, C.teal], 5.2),
    [box(3.6, 0.3, 1.45, C.paper, [0.18, 0, -1.25], 0.03), tile(3.5, 0.1, 0.03, C.teal, [0.18, 0.12, -0.52]), card([[0, 0], [0, 0.3], [-1.05, 0]], 0.72, C.honey, [-1.62, 0, -0.98]),
      ...range(11).map((i) => rod(0.2, 0.22, 2.25, i % 2 ? TIDE : C.teal, [-1.47 + i * 0.33, 0.29, -1.82], 9)), box(3.84, 0.1, 0.1, C.navy, [0.18, 2.56, -1.5], 0.02), ...posts.flatMap(([x, y, z]) => [rod(0.045, 0.055, y, C.navy, [x, 0, z]), bead(0.075, C.gold, [x, y + 0.04, z])]),
      ...range(3).flatMap((i) => string(range(8).map((k) => hang(i, k / 7)))), sign.board, ...[-0.9, 1.5].map((x) => turn(rod(0.11, 0.08, 0.2, C.deep, [x, 2.44, -1.2], 10), 0, 0, (0.2 - x) * -0.25)),
      box(0.56, 0.74, 0.38, C.honey, [-0.32, 0.3, -0.8], 0.03), turn(box(0.66, 0.05, 0.46, C.navy, [-0.32, 1.04, -0.8], 0.02), 0, 0.22),
      ...plant(2.45, -0.5), band(0, 2.3, "#c2913d", 0, 0.75)],
    [lead, ...crowd], [sign.face, flags, lamps], beams, (dt, front, busy) => {
      t += dt * mix(0.8, 1.15, front);
      flags.place((o, i) => { const n = Math.floor(i / 7); o.position.set(...hang(n, ((i % 7) + 0.5) / 7)); o.rotation.set(sin(t * 2.4 + i * 0.8) * mix(0.16, 0.42, front), (1 - n) * 1.05, 0); });
      const lit = ease(front, 0.6, 1); beams.forEach((b) => b.power(lit)); lamps.power(lit);
      if (!busy) return;
      const up = Math.max(ease(sin(t * 0.5 + 0.6), 0.1, 0.5), 1 - ease(front, 1, 0.75));
      lead.act(between(chat(t, 2), { ...both(0.45, 0.85, 0.35, -0.5), back: [0.32], head: [0.15] }, up), busy);
      crowd.forEach(({ act }, i) => {
        const late = noise(i, 3) * 0.35, lift = ease(up, late, 0.65 + late), beat = Math.abs(sin(t * (4.6 + noise(i) * 0.9) + i * 1.7)), wag = sin(t * 13 + i);
        act(between(nod(0, sin(t + i * 2) * 0.05), i % 4 === 1 ? { ...both(2.85, wag * 0.05 - 0.4, 0.2, wag * 0.6), head: [-0.12] } : { ...both(1.5, mix(0.4, 0.04, beat), 0.8, mix(0.3, 0.7, beat)), head: [-0.08] }, lift), busy);
      });
    });
});

/* BLDA’s wheelchair basketball afternoon. The ball goes in every time. */
const basketball = ahead(() => {
  const rim: V3 = [1.445, 2.42, -0.337], top: V3 = [1.445, 2.54, -0.337], floor: V3 = [1.445, 0.19, -0.337];
  const shot = fuse(group([0, 0, 0], solid(new THREE.SphereGeometry(0.165, 18, 13), ORANGE), ...[0.4, 2].map((y) => turn(ring(0.162, 0.008, C.deep), y))));
  const net = flat(fuse(group(rim, ...range(18).map((i) => { const at = (r: number, a: number, y: number): V3 => [cos(a) * r, y, sin(a) * r], a = (i >> 1) * 0.698; return stick(at(0.31, a, 0), at(0.18, a + (i % 2 ? 0.8 : -0.8), -0.5), 0.011, C.paper, 0.011, 3); }))));
  const sign = host(1.5, [-1.55, 1.1, -1.72]);
  const h = 1.08, aim = 0.31, held = (s: number) => [mix(0.8, 2.5, s), 0.02, mix(0.95, 0.3, s), 0.12];
  /** The ball between two hands, `s` of the way from the lap to above the head. */
  const inHands = (s: number): V3 => { const [f, , b] = held(s), far = (0.21 * sin(f) + 0.33 * sin(f + b)) * h; return [-1.55 + cos(aim) * far, (0.87 - 0.21 * cos(f) - 0.33 * cos(f + b)) * h, 0.62 - sin(aim) * far]; };
  const team = [someone("ride", -1.55, 0.62, aim + PI / 2, h, "032", both(...held(0))), someone("ride", -0.12, -0.25, 0.5 - PI / 2, h, "6131"), someone("ride", 0.5, -1.85, -0.5 + PI / 2, h, "040"), someone("ride", 0.3, 1.85, PI - 0.55, h, "6251")];
  const lap = inHands(0), high = inHands(1);
  const at = shot.position;
  let k = 0.34;
  return isle(ground("#d08f52", [BARK, "#d08f52", BARK, C.navy, C.gold], 3.1),
    [band(2.71, 2.76, C.paper), turn(group([2.3, 0, -0.75], tile(1.95, 0.016, 1.3, CLAY, [-1.2, 0, 0]), ...[-0.67, 0.67].map((z) => tile(1.95, 0.03, 0.05, C.paper, [-1.2, 0, z])), tile(0.05, 0.03, 1.39, C.paper, [-2.17, 0, 0]), band(0.57, 0.62, C.paper, -2.17, 0, PI / 2, PI), band(2.37, 2.42, C.paper, -0.95, 0, 1.95, 2.45),
      box(0.95, 0.16, 0.8, C.navy, [0.02, 0, 0], 0.04), rod(0.07, 0.08, 2.5, C.navy, [0, 0.1, 0], 14), box(0.3, 1, 0.3, C.teal, [0, 0.16, 0], 0.08), stick([0, 2.45, 0], [-0.46, 2.72, 0], 0.055, C.navy),
      box(0.07, 1.06, 1.56, C.navy, [-0.49, 2.25, 0], 0.03), box(0.05, 0.94, 1.44, C.paper, [-0.52, 2.31, 0], 0.02), tile(0.02, 0.46, 0.6, C.teal, [-0.55, 2.42, 0]), tile(0.02, 0.36, 0.5, C.paper, [-0.56, 2.47, 0]), tile(0.12, 0.05, 0.12, ORANGE, [-0.6, 2.38, 0])), 0.45),
    turn(ring(0.31, 0.03, ORANGE, rim), 0, PI / 2), ...[-0.6, 0.6].map((x) => rod(0.04, 0.045, 1.2, C.navy, [-1.55 + x, 0, -1.76], 8)), sign.board],
    team, [sign.face, net], [shot], (dt, front, busy, picked) => {
      // Picked, the shot waits until everyone is looking.
      if (!(picked && front < 0.86 && k > 0.02 && k < 0.09)) k = (k + dt * 0.19) % 1;
      const up = ease(k, 0.09, 0.19), fly = clamp((k - 0.19) / 0.23), drop = clamp((k - 0.42) / 0.12), roll = ease(k, 0.54, 0.86);
      if (k < 0.19) at.set(...inHands(up));
      else if (k < 0.42) at.set(...along(high, top, fly, 4.2 * fly * (1 - fly)));
      else if (k < 0.54) at.set(...along(top, floor, drop ** 1.5));
      else {
        // It bounces back around the defender.
        at.set(...along(floor, lap, roll)); at.z += sin(roll * PI) * 0.9;
        at.y = mix(0.19 + Math.abs(sin(roll * PI * 3)) * (0.6 - roll * 0.3), lap[1], ease(roll, 0.8, 1));
      }
      shot.rotation.set(0, 0.4, k < 0.19 ? 0 : (k - 0.19) * 26 * (1 - ease(k, 0.86, 0.95)));
      const s = k > 0.41 && k < 0.7 ? Math.exp(-(k - 0.41) * 16) * sin((k - 0.41) * 62) : 0;
      net.scale.set(1 + s * 0.22, 1 + s * 0.42, 1 + s * 0.22);
      if (!busy) return;
      // The shooter, a raised hand in front of the shot, and two who cheer. In
      // between they push to a new spot and back.
      const cheer = ease(k, 0.46, 0.52) * (1 - ease(k, 0.66, 0.72)), block = ease(k, 0.1, 0.18) * (1 - ease(k, 0.36, 0.45));
      team.forEach(({ who, act, at: [x, , z] }, i) => {
        const out = (i === 1 ? ease(k, 0.46, 0.7) : ease(k, 0.1, 0.4)) - ease(k, 0.74, 0.98), far = out * busy * [0, 0.4, 0.55, 0.5][i], y = who.rotation.y, move = 4 * out * (1 - out);
        who.position.set(x + cos(y) * far, 0, z - sin(y) * far);
        if (i && move > 0.01) who.roll(far, move);
        else act(i ? between(pushing(far / (1.6 * h), 0), i > 1 ? cheers(k * 90) : { ...both(2.85, -0.12, 0.1), head: [-0.15] }, i > 1 ? cheer : block)
          : between({ ...both(...held(k < 0.5 ? up : 1 - ease(k, 0.72, 0.84))), head: [-0.25 * up * (1 - ease(k, 0.6, 0.8))] }, cheers(k * 90), cheer), busy);
      });
    });
});

const emblem = ahead(() => fuse(mark()));
for (const make of early) { make(); await new Promise((done) => setTimeout(done)); }

const R = 4.8, SLOT = (PI * 2) / 5, HIGH = 6.1, SEGS = 72;
function swirl(): Model {
  const events = [panel(), lewis(), parker(), conference(), basketball()].map((e, i) => {
    const holder = group([0, 0, 0], e.root);
    holder.userData.pick = i + 1;
    return { ...e, holder, out: spring(), lead: spring() };
  });
  const logo = emblem(), moon = glow(3.6, [0, 0, -0.6], C.paper, 1), logoHolder = group([0, 0, 0], logo, moon);

  // Four ribbons in the colors of the mark, whose points move.
  const index = range(SEGS).flatMap((j) => [0, 1, 2, 2, 1, 3].map((k) => j * 2 + k));
  const bands = [C.teal, C.navy, C.gold, C.olive].map((color) => {
    const [at, normal] = [0, 1].map(() => new THREE.BufferAttribute(new Float32Array(SEGS * 6 + 6), 3));
    const mesh = solid(new THREE.BufferGeometry().setIndex(index).setAttribute("position", at).setAttribute("normal", normal), paint(color, { side: THREE.DoubleSide }));
    mesh.frustumCulled = mesh.receiveShadow = false;
    return { mesh, at, normal };
  });

  // Paper and birds that burst out with the mark and stay in the air.
  const bits = flat(many(boxShape(0.28, 0.025, 0.36), 28, (i) => (i % 2 ? C.paper : COATS[i % 7]))), flock = birds(5, C.paper as never, 0.85);
  const wrap = group([0, 0, 0], logoHolder, ...events.map((e) => e.holder), ...bands.map((b) => b.mesh), bits, flock);
  wrap.userData.first = true;
  const theta = spring(), aimed = spring(), twist = spring(), rest = spring(), resting = spring();

  const view: View = { eye: [0, 9, 26], at: [0, 2, 0] };
  const [here, next, side, face] = range(4).map(() => new THREE.Vector3());

  function unroll(p: number) {
    bands.forEach(({ mesh }) => { mesh.visible = p < 0.86; });
    if (p >= 0.86) return;
    const open = ease(p, -0.05, 0.27), ball = ease(p, 0.32, 0.56), pull = ease(p, 0.6, 0.78), thin = 1 - ease(p, 0.7, 0.86), spin = 9.5 * (1 - (1 - p) ** 2.2) + pull * 3.5;
    // A funnel that closes like a tulip into a globe, then a tight bud for the mark.
    const wide = (u: number) => mix(mix(open * (0.06 + 3.4 * u ** 1.3), 2.15 * sin(u * PI), ball), (0.1 + 0.6 * sin(u * PI)) * thin, pull);
    const high = (u: number) => mix(mix(0.12 + open * 5.2 * u ** 0.75, HIGH - 2.15 * cos(u * PI), ball), HIGH + (u - 0.5) * 3.8, pull);
    const point = (j: number, u: number, out: THREE.Vector3) => { const a = (j * PI) / 2 + u * mix(4.4, 3.4, ball) + spin, r = wide(u); out.set(sin(a) * r, high(u), cos(a) * r); return a; };
    bands.forEach(({ at, normal }, j) => { at.needsUpdate = normal.needsUpdate = true; for (let k = 0; k <= SEGS; k++) {
      const v = k / SEGS, u = 0.5 + (v - 0.5) * thin, a = point(j, u, here), roll = (1 - ball) * (0.25 + sin(v * 5 + p * 7 + j) * 0.5);
      point(j, u + 0.01, next);
      // It lies in the surface that the ribbons wind around, with a little twist.
      const dr = wide(u + 0.01) - wide(u - 0.01), dy = high(u + 0.01) - high(u - 0.01), l = Math.hypot(dr, dy) || 1;
      face.set((sin(a) * dy) / l, -dr / l, (cos(a) * dy) / l);
      next.sub(here).normalize();
      side.crossVectors(face, next).normalize().multiplyScalar(cos(roll)).addScaledVector(face, sin(roll));
      face.crossVectors(next, side).normalize();
      side.multiplyScalar(mix(0.36, 0.52, ball * (1 - pull)) * sin(v * PI) ** 0.55 * open * thin + 0.002);
      [1, -1].forEach((w, n) => { const q = k * 2 + n; at.setXYZ(q, here.x + side.x * w, here.y + side.y * w, here.z + side.z * w); normal.setXYZ(q, face.x, face.y, face.z); });
    } });
  }

  const model: Model = {
    root: group([0, 0, 0], wrap),
    views: [view, view],
    alive: true,
    update({ p, time, dt, pick, light, mouse }) {
      const picked = pick > 0 && p > 0.8, by = push.by, held = push.held;
      push.by = 0;
      odd = dt ? +(odd < 1) : -1;
      const q = glide(rest, resting, picked ? 1 : 0, 3.8, dt);
      if (picked) {
        // The ring turns until the picked island's place is in front.
        const goal = (1 - pick) * SLOT;
        glide(theta, aimed, goal + Math.round((theta.x - goal) / PI / 2) * PI * 2, 3.5, dt);
        if (held && dt) { twist.x += by; twist.v = by / dt; } else follow(twist, 0, 2.4, dt);
      } else {
        follow(twist, 0, 2.4, dt);
        if (held && dt) { theta.x += by; theta.v += (clamp(by / dt, -4, 4) - theta.v) * (1 - Math.exp(-dt * 14)); }
        else { theta.v += (0.13 * ease(p, 0.8, 1) - theta.v) * (1 - Math.exp(-dt * 1.4)); theta.x += theta.v * dt; }
        aimed.x = theta.x; aimed.v = theta.v;
      }
      const calm = 1 - q * 0.6, rush = clamp(theta.v, -3, 3) * (1 - q), settle = ease(p, 0, 0.94), wide = ease(p, 0, 0.7);
      const turned = settle * 0.75 - 0.75, tilt = mix(0.16, 0.384, settle), far = mix(12, 26, wide), look = mix(mix(1.7, 3.65, wide), 4.2, q);
      view.at[1] = look; view.eye = [sin(turned) * cos(tilt) * far, look + sin(tilt) * far, cos(turned) * cos(tilt) * far];

      const lead = pick - 1, busy = events.some((e, i) => i !== lead && e.out.x > 0.3);
      events.forEach(({ holder, root: isle, parts, dolls, cast, live, out, lead: before }, i) => {
        // They leave the foot of the ribbons one by one, and turn together with
        // even gaps.
        const t = clamp((p - 0.14 - ((i * 2) % 5) * 0.03) / 0.52), e = 1 - (1 - t ** 1.25) ** 2.4, a = i * SLOT + theta.x - (1 - clamp((p - 0.14) / 0.72)) ** 2.4 * 4.6;
        const r = mix(0.5, R, e), y = mix(0.3, 2.7 - cos(a) * 0.85, e) + sin(e * PI) * 0.5;
        holder.visible = t > 0;
        if (!t) return;
        // The one in front leaves before the next one comes.
        const o = glide(out, before, picked && i === lead && (!busy || !dt) && cos(a) > 0.08 ? 1 : 0, i === lead ? 4.4 : 5.4, dt);
        const bank = 4 * e * (1 - e) * 0.3, swing = 6 * o * (1 - o);
        const x = sin(a) * (mix(r, 5.5, q) * (1 - o) + swing), z = (cos(a) * mix(r, 5.2, q) - 4 * q) * (1 - o) + 4.2 * o;
        holder.position.set(x, mix(y + (2.1 + cos(a) * 0.35) * q, 3.8, o) + sin(time * 0.9 + i * 1.3) * 0.14 * calm * e - out.v * 0.3, z);
        holder.scale.setScalar(e ** 1.3 * mix(mix(0.67, 0.47, q), 1.16, o) + 0.0001);
        holder.rotation.x = -cos(a) * bank + sin(time * 0.7 + i * 2) * 0.035 * calm - out.v * 0.09;
        holder.rotation.z = sin(a) * bank + sin(time * 0.62 + i * 1.7) * 0.04 * calm - rush * 0.05;
        isle.rotation.y = (1 - e) * -4 + sin(a) * 0.35 * (1 - o) + (sin(time * 0.4) * 0.12 - 0.1) * o + twist.x * o;
        // The ground first, then what stands on it, then the people.
        [[0.22, 0.62], [0.42, 0.8]].forEach(([from, to], n) => { const part = parts[n + 1], pop = back(t, from, to); part.visible = t > from; part.scale.set(mix(0.7, 1, pop), pop, mix(0.7, 1, pop)); });
        // Those at the back hold still.
        const awake = Math.max(1 - q, o), lively = Math.max(ease(o, 0.02, 0.3), (1 - q) * ease(cos(a), 0.5, 0.85) * ease(p, 0.9, 1));
        cast.visible = lively > 0; dolls.visible = !cast.visible;
        if (!dt || awake > 0.02) live(dt * awake, o, lively, picked && i === lead);
      });

      // The hall goes dark for the conference, and it is dusk at the house.
      const mood = picked && events[lead].out.x > 0.35 ? pick : 0;
      if (mood === 4) { light.sun = 0.42; light.sky = 0.62; light.warm = "#ffd9a8"; light.cool = "#b9d0ff"; light.lamp.power = 7; }
      if (mood === 3) { light.sun = 0.86; light.sky = 0.8; light.warm = "#ffbd7a"; light.from = [-13, 10, 9]; light.lamp.power = 9; }
      light.lamp.at = events[2].out.x > 0.3 ? [-0.6, 5.3, 5.5] : [0.7, 4.8, 3.9];

      const grow = back(p, 0.7, 0.96), front = ease(p, 0.68, 1);
      const ly = mix(HIGH, 7.35, q), lz = -6 * q;
      logoHolder.visible = p > 0.7;
      logoHolder.position.set(0, ly + sin(time * 0.8) * 0.08, lz);
      logoHolder.scale.setScalar(grow * mix(1, 0.54, q));
      logo.rotation.y = (1 - front) * -1.3 + sin(time * 0.45) * 0.2 + rush * 0.08 + mouse.x * 0.5;
      // The navy half needs light behind it on the navy page.
      moon.power(events[3].out.x);
      unroll(p);

      const burst = ease(p, 0.74, 1), air = mix(1, 0.4, q);
      [bits, flock].forEach((o) => { o.visible = burst > 0; o.position.set(0, ly + mix(2, 0.8, burst), lz); o.scale.setScalar(burst); });
      bits.place((o, i) => {
        const b = noise(i, 5) * 6.283 + theta.x * (0.5 + noise(i, 6) * 0.4) + time * 0.05, far = 2.7 + noise(i, 7) * 1.2;
        o.position.set(sin(b) * far, (noise(i, 8) * 2.7 - 1) * air + sin(time * 0.8 + i) * 0.12, cos(b) * far);
        o.rotation.set(time * 0.5 + i + p * 8, time * 0.35 + i * 2, i); o.scale.setScalar(ease(-cos(b), 0, 0.35));
      });
      flock.fly(time, (i, at) => {
        const b = -time * 0.33 - i * 1.35 + (1 - burst) * 3;
        at.set(sin(b) * 3.3, (1.2 + cos(b) * 0.9 + (i % 3) * 0.3) * air + sin(time * 0.6 + i * 2) * 0.15, cos(b) * 3.3);
        return b - PI / 2;
      });
    },
  };
  return model;
}
export const models: Models = { swirl };
