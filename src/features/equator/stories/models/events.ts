import * as THREE from "three";
import { mark } from "./mark";
import { C, WOODS, beam, between, box, clamp, crowdShapes, cut, dye, ease, fuse, glow, glows, group, many, mix, noise, paint, polygon, poses, pushing, range, rod, roller, seated, sign, size, solid, tree, turn, walker, type Hair, type Look, type Model, type Models, type Pose, type V3, type View } from "./kit";

/* Every past event is a small island. Ribbons in the club's colors rise from
   the ground, wind around each other once and become the two people and the
   peak of the UBLDA mark. The islands come up below it, circle and come forward
   when picked. The order matches `past` in pastEvents.ts. */

/** The page writes here while someone turns the ring. `by` is in radians and is
    used up by the next frame. `room` is how much wider than deep the ring can be. */
export const push = { by: 0, held: false, room: 1.2 };

type Things = THREE.Object3D[];
type V2 = [x: number, y: number];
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

/** Soft light at each of these points. A click goes through it. */
const shine = (points: V3[], r: number) => { const all = glows(points.length, LAMP, r); points.forEach((at, i) => all.set(i, ...at)); all.raycast = () => {}; return all; };
/** Ground of stacked card. Its rim wanders, and each sheet is smaller than the
    one above. */
function ground(top: string, under: string[], seed: number) {
  const layer = (r: number, y: number, h: number, color: string, k = 0.03) => {
    const m = rod(r, r / 1.05, h, color, [0, y - h, 0], 40), p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + k * (sin(a * 3 + seed) * 0.6 + sin(a * 5 + seed * 2.3) * 0.4);
      p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w);
    }
    return m;
  };
  return [layer(3, 0, 0.15, top), layer(2.94, -0.14, 0.07, C.paper), ...under.map((c, i) => layer(2.88 - i * 0.16 - i * i * 0.085, -0.2 - i * 0.5, 0.53, c, 0.03 + i * 0.03))];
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
    the same pose. `own` is for people we know. */
function someone(kind: "sit" | "stand" | "ride", x: number, z: number, face: number, h: number, code: string, pose: Pose = kind === "stand" ? poses.stand : kind === "ride" ? pushing(0, 0) : {}, y = 0, own: Look & { coat?: string; skin?: string } = {}) {
  const { coat = COATS[+code[0]], skin = WOODS[+code[1]], hair = HAIRS[+code[2]] } = own, chair = code[3] ? C.paper : C.navy;
  const sit = kind === "sit", ride = kind === "ride", some = (list: string[], k: number) => list[Math.floor(noise(x + z, k) * list.length)];
  const tint = code[2] === "4" ? C.gold : some(TINTS, 2), legs = some(LEGS, 3), base = sit ? seated(pose) : pose, look = { hair, tint, legs, ...own, pose: base }, s = crowdShapes(kind, look), at: V3 = [x, y, z], way = face - (ride ? PI / 2 : 0);
  const doll = size(turn(group(at, solid(s.top, coat), solid(s.legs, legs), solid(s.skin, skin), solid(s.hair, look.tint), ...(ride ? [solid(s.chair!, chair)] : [])), way), h);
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
/* December panel. Bernstein, Wathore, Damon and Joshi behind one table, snow at
   the windows. Whoever has the floor moves their hands, and the others look
   their way. */
const panel = ahead(() => {
  const X = range(4).map((i) => -1.68 + i * 1.12);
  const pane = (x: number, z: number, y: number) => turn(group([x, 0, z], box(1.76, 2.3, 0.1, TIDE, [0, 0, 0], 0.03), tile(1.3, 1.44, 0.05, C.paper, [0, 0.62, 0.06]), tile(1.16, 1.3, 0.05, "#174a73", [0, 0.69, 0.075]),
    ...range(3).map((i) => card([[-0.3 + i * 0.08, 0], [0.3 - i * 0.08, 0], [0, 0.36]], 0.02, i ? C.mint : C.paper, [-0.2, 0.7 + i * 0.2, 0.115 + i * 0.008])), ...range(9).map((i) => bead(0.03, C.paper, [noise(i, x + 9) * 1 - 0.5, 1.05 + noise(i, x + 4) * 0.85, 0.11])),
    tile(0.05, 1.3, 0.03, C.paper, [0.12, 0.69, 0.115])), y);
  const bulb = (i: number): V3 => [-2.34 + i * 0.39, 2.4 - sin(((i % 4) / 4) * PI) * 0.16, (i - 6) ** 2 * 0.015 - 1.5];
  const h = 1.3, desk = both(0.78, 0.1, 0.85, 0.55), lights = shine(range(13).map(bulb), 0.3);
  const speakers = X.map((x, i) => someone("sit", x, -0.62, x * -0.06, h, "000", desk, 0, [
    { coat: "#6d93ae", skin: C.sand, tint: "#2b211b" }, { coat: C.gold, skin: "#c08a55", hair: "long" as const, tint: "#2a1a12" }, { coat: "#7d8b86", skin: C.sand, tint: "#33261d" }, { coat: "#b5674a", skin: "#c08a55", hair: "long" as const, tint: "#15110f" }][i])), crowd = guests();
  const eye = spring();
  let t = 0;
  return isle(ground("#2c6286", [C.navy, SEA, C.sand, C.navy, C.teal], 1),
    [pane(-1.62, -1.35, 0.42), pane(0, -1.72, 0), pane(1.62, -1.35, -0.42), ...string(range(13).map(bulb)), ...range(13).map((i) => bead(0.055, LAMP, bulb(i))),
      band(0, 2.42, "#174a73", 0, 0.15), band(2.23, 2.28, C.teal, 0, 0.15),
      box(4.7, 0.1, 0.92, C.paper, [0, 0.64, 0.1], 0.04), tile(4.46, 0.65, 0.1, C.honey, [0, 0, 0.42]), ...range(8).map((i) => tile(0.05, 0.63, 0.03, C.gold, [-1.96 + i * 0.56, 0, 0.48])),
      ...X.flatMap((x, i) => [stick([x, 0.72, 0.24], [x, 1, 0.1], 0.016, C.navy), bead(0.052, C.navy, [x, 1.02, 0.09], 1.2), tile(0.3, 0.012, 0.2, C.sand, [x - 0.36, 0.737, 0.25 + (i % 2) * 0.06])]),
      ...plant(-2.62, 0.1), ...plant(2.62, 0.1)],
    [...speakers, ...crowd], [lights], [], (dt, front, busy) => {
      t += dt;
      let sum = 0, all = 0;
      const turns = X.map((x, i) => { const k = (t * 0.13 + [0.05, 0.55, 0.3, 0.8][i]) % 1, w = ease(k, 0, 0.05) * (1 - ease(k, 0.22, 0.29)); sum += w * x; all += w; return w; });
      const to = follow(eye, all ? sum / all : 0, 4, dt);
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
  const view = group([0, 0.52, -1.2], tile(4.2, 2.55, 0.06, day, [0, 0, -0.56]), halo, sun, fuse(group([0, 0, 0], ridge([[-2.1, 1.05], [-1.55, 1.5], [-0.95, 1.05], [-0.15, 1.95], [0.65, 1.1], [1.4, 1.66], [2.1, 1.2]], "#7fb9bd", -0.43), snow(-0.15, 1.95), snow(-1.55, 1.5), snow(1.4, 1.66),
    ridge([[-2.1, 0.85], [-1.2, 1.05], [-0.4, 0.75], [0.75, 0.98], [2.1, 0.7]], TIDE, -0.34), ridge([[-2.1, 0.5], [-1.1, 0.62], [0, 0.45], [2.1, 0.6]], C.pine, -0.26),
    ...[-1.85, 0.2, 0.7, 1.1, 1.45, 1.85].map((x, i) => rod(0.005, 0.13, 0.4 + noise(i, 7) * 0.22, i % 2 ? C.pine : LEAF, [x, 0.42, -0.17], 5)))));
  // Nothing on a lit screen lies in the shade of its frame.
  view.traverse((m) => { m.castShadow = m.receiveShadow = false; });
  const guest = someone("stand", -0.75, -1.18, 0.12, 2, "000", undefined, -0.7, { coat: "#2c4a68", skin: C.sand, tint: "#dcd9d2", beard: true }), h = 1.04;
  const crowd = [someone("sit", -1.65, 0.85, PI - 0.42, h, "323"), someone("sit", -0.62, 1.5, PI - 0.12, h, "542"), someone("sit", 0.42, 1.55, PI + 0.05, h, "601"), someone("ride", 1.45, 1.05, PI + 0.42, 0.98, "410")];
  let t = 3, since = 0;
  return isle(ground("#58aaa5", [SEA, C.navy, C.gold, SEA, C.sand], 2.4),
    [group([0, 0.52, -1.2],
      ...[-0.2, 2.46].map((y) => box(4.5, 0.21, 0.96, C.navy, [0, y, -0.1], 0.06)), ...[-2.14, 2.14].map((x) => box(0.22, 2.8, 0.96, C.navy, [x, -0.18, -0.1], 0.06)), box(0.36, 0.16, 0.2, C.paper, [0, 2.66, 0.2], 0.04), bead(0.055, C.teal, [0, 2.74, 0.3])),
    box(3.3, 0.3, 0.8, "#c08a55", [0, 0, -1.25], 0.04), tile(0.02, 0.22, 0.02, BARK, [0, 0.04, -0.845]),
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
   on, the door opens and someone rolls up the ramp to it. Parker waves. */
const parker = ahead(() => {
  const dark = new THREE.Color(SEA), warm = new THREE.Color(LAMP);
  const slope = 0.658;
  const panes = range(4).map(() => paint(SEA, { emissive: "#ffb648", emissiveIntensity: 0 }));
  const windows = [tile(0.42, 0.46, 0.03, panes[1], [-0.72, 0.76, 0.78]), tile(0.42, 0.46, 0.03, panes[2], [0.72, 0.76, 0.78]), turn(rod(0.15, 0.15, 0.04, panes[3], [0, 1.84, 0.75], 18), 0, PI / 2), tile(0.56, 1.1, 0.02, panes[0], [0, 0.21, 0.735])].map(flat);
  const door = group([-0.28, 0.21, 0.77], tile(0.56, 1.09, 0.045, C.navy, [0.28, 0, 0]));
  const lamps = shine([[-0.72, 1, 0.9], [0.72, 1, 0.9], [0, 0.9, 0.95], [0, 1.84, 0.85]], 0.55);
  const home = someone("ride", 2.35, 0.03, -PI / 2, 0.82, "131", undefined, 0.01), friend = someone("stand", -1.6, 0.98, 0.55, 0.84, "000", poses.relaxed, 0, { coat: "#4d86ab", skin: C.sand, tint: "#5f412b" });
  const bed = (x: number) => [box(1.15, 0.34, 0.42, BARK, [x, 0, 1.6], 0.03), ...range(6).map((i) => i % 2 ? bead(0.085, i % 4 === 1 ? ORANGE : C.gold, [x - 0.45 + i * 0.18, 0.54 + noise(i, x) * 0.08, 1.65]) : bead(0.12, i % 4 ? LEAF : C.pine, [x - 0.45 + i * 0.18, 0.4, 1.58], 1.5))];
  const go = spring();
  let t = 0, went = -1;
  return isle(ground("#6b9d72", [BARK, CLAY, C.pine, BARK, C.sand], 4),
    [box(2.95, 0.15, 2.4, C.honey, [-0.475, 0, -0.75], 0.03),
      group([-0.5, -0.05, -1.02],
        card([[-1.1, 0], [1.1, 0], [1.1, 1.3], [0, 2.15], [-1.1, 1.3]], 1.45, C.paper, [0, 0.2, 0]),
        ...[-1, 1].flatMap((k) => range(4).map((i) => { const d = 0.24 + i * 0.41; return turn(tile(0.46, 0.06, 1.86, i % 2 ? TIDE : C.teal, [k * d * cos(slope), 2.37 - d * sin(slope) + (3 - i) * 0.022, 0]), 0, 0, -k * slope); })), tile(0.14, 0.05, 1.9, C.pine, [0, 2.43, 0]),
        box(0.3, 0.95, 0.3, CLAY, [0.62, 1.75, -0.3], 0.02), box(0.38, 0.08, 0.38, C.navy, [0.62, 2.68, -0.3], 0.02),
        ...[-0.72, 0.72].flatMap((x) => [tile(0.54, 0.58, 0.05, C.navy, [x, 0.7, 0.745]), tile(0.03, 0.46, 0.02, C.navy, [x, 0.76, 0.805]), tile(0.42, 0.03, 0.02, C.navy, [x, 0.98, 0.807]), tile(0.6, 0.12, 0.15, CLAY, [x, 0.57, 0.81]), ...range(4).map((i) => bead(0.065, [ORANGE, C.gold][i % 2], [x - 0.21 + i * 0.14, 0.73, 0.84]))]),
        turn(rod(0.2, 0.2, 0.04, C.navy, [0, 1.84, 0.725], 18), 0, PI / 2), tile(0.7, 1.19, 0.03, C.teal, [0, 0.2, 0.725]), turn(tile(0.92, 0.05, 0.42, C.teal, [0, 1.47, 0.93]), 0, 0.3)),
      card([[0, 0], [1.75, 0], [0, 0.15]], 0.78, CLAY, [1, 0, 0.03]), ...[-0.35, 0.41].flatMap((z) => [stick([1, 0.63, z], [2.62, 0.49, z], 0.026, C.navy), ...range(3).map((i) => stick([1.05 + i * 0.76, 0, z], [1.05 + i * 0.76, 0.62 - i * 0.066, z], 0.022, C.navy))]),
      ...[[2.62, 0.62], [2.3, 1.25], [1.72, 1.75], [1.02, 2.15], [0.25, 2.45]].map(([x, z]) => band(0, 0.27, C.sand, x, z)), ...bed(-1.35), ...bed(0.1),
      group([-2.3, 0, -0.85], tree(C.pine, 1.1)), group([2, 0, -1.35], tree(LEAF, 1.45))],
    [home, friend], [group([-0.5, -0.05, -1.02], ...windows, door, lamps)], [], (dt, front, busy) => {
      t += dt;
      panes.forEach((m, i) => { const on = ease(front, 0.5 + i * 0.1, 0.62 + i * 0.1); m.color.lerpColors(dark, warm, mix(0.35, 1, on)); m.emissiveIntensity = on * 0.55; });
      door.rotation.y = -ease(front, 0.8, 1) * 2; lamps.power(ease(front, 0.55, 0.95));
      // Up the ramp along x, then a turn toward the door.
      const u = follow(go, front > 0.8 ? 1 : 0, front > 0.8 ? 1.5 : 5, dt), x = mix(2.35, 0.42, u), on = clamp((2.75 - x) / 1.75);
      if (!busy) return;
      home.who.position.set(x, 0.01 + on * 0.15, 0.03); home.who.rotation.set(0, PI - ease(u, 0.7, 1) * 0.6, -0.086 * ease(on, 0.2, 0.4) * (1 - ease(on, 0.9, 1)));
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
  const lead = someone("stand", 0.52, -0.98, 0, 1.2, "333", undefined, 0.11);
  const beams = [[-0.9, 0.35], [1.5, 0.75]].map(([x, to]) => beam([x, 2.5, -1.2], [to, 0.3, -0.9], 0.62, "#ffe2a4", 0.55, 0.08));
  const lamps = shine([...posts.map(([x, y, z]): V3 => [x, y + 0.04, z]), [-0.9, 2.44, -1.15], [1.5, 2.44, -1.15]], 0.42);
  let t = 0;
  return isle(ground(C.gold, [CLAY, C.paper, C.navy, CLAY, C.teal], 5.2),
    [box(3.4, 0.11, 1.45, C.paper, [0.18, 0, -1.25], 0.03), tile(3.3, 0.05, 0.03, C.teal, [0.18, 0.03, -0.52]), card([[0, 0], [0, 0.11], [-1.1, 0]], 0.62, C.honey, [-1.52, 0, -0.9]), ...[-1.23, -0.57].map((z) => card([[0, 0], [0, 0.17], [-1.1, 0.06], [-1.1, 0]], 0.04, C.teal, [-1.52, 0, z])),
      ...range(11).map((i) => rod(0.2, 0.22, 2.44, i % 2 ? TIDE : C.teal, [-1.47 + i * 0.33, 0.1, -1.82], 9)), box(3.84, 0.1, 0.1, C.navy, [0.18, 2.56, -1.5], 0.02), ...posts.flatMap(([x, y, z]) => [rod(0.045, 0.055, y, C.navy, [x, 0, z]), bead(0.075, C.gold, [x, y + 0.04, z])]),
      ...range(3).flatMap((i) => string(range(8).map((k) => hang(i, k / 7)))), sign.board, ...[-0.9, 1.5].map((x) => turn(rod(0.11, 0.08, 0.2, C.deep, [x, 2.44, -1.2], 10), 0, 0, (0.2 - x) * -0.25)),
      box(0.56, 0.74, 0.38, C.honey, [-0.32, 0.11, -0.8], 0.03), turn(box(0.66, 0.05, 0.46, C.navy, [-0.32, 0.85, -0.8], 0.02), 0, 0.22),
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

const R = 4.8, SLOT = (PI * 2) / 5;
/** How high the middle of the mark hangs, how big it is and where the ground is for it. */
const HIGH = 8.4, BIG = 1.14, GROUND = 0.04 - HIGH / BIG;
/** The pieces of the mark in the order of mark.ts: four teal, three navy, two gold and two olive. */
const pieces = ahead(() => [...mark().children] as THREE.Mesh<THREE.ExtrudeGeometry>[]);
/** The mark, with its two heads apart because they come last. */
const emblem = ahead(() => {
  const heads = [4, 7].map((i) => pieces()[i]);
  return { body: fuse(group([0, 0, 0], ...pieces().filter((o) => !heads.includes(o)))), heads: heads.map((o) => fuse(group([0, 0, 0], o))) };
});
/** A ribbon as it lies in the mark, going up: its two edges, how far along the
    ribbon each pair of points is, and their colors across it. */
type Strip = { left: THREE.Vector2[]; right: THREE.Vector2[]; along: number[]; side: number; leg: boolean; own: THREE.Color; tints: THREE.Color[][] };
/* Each ribbon is a part of the mark from the start: one for each person and one
   for each leg of the peak. So nothing is swapped, it only opens and lies down. */
const strips = ahead((): Strip[] => {
  const lines = pieces().map((o) => (o.geometry.parameters.shapes as THREE.Shape).getPoints());
  /** A point of public/logo-mark.svg. */
  const at = ([x, y]: V2) => new THREE.Vector2((x - 500) * 0.0085, (510 - y) * 0.0085);
  /** `count` even steps along the edge of a shape, from one corner to another. */
  const edge = (n: number, a: V2, b: V2, way: number, count: number) => {
    const all = lines[n], near = (c: V2) => { const o = at(c), far = all.map((p) => p.distanceTo(o)); return far.indexOf(Math.min(...far)); }, line = [all[near(a)]], far = [0];
    for (let i = near(a), k = 0; i !== near(b); k++) { i = (i + way + all.length) % all.length; line.push(all[i]); far.push(far[k] + all[i].distanceTo(line[k])); }
    let k = 0;
    return range(count + 1).map((i) => { const d = (far[far.length - 1] * i) / count; while (k < line.length - 2 && far[k + 1] < d) k++; return line[k].clone().lerp(line[k + 1], clamp((d - far[k]) / (far[k + 1] - far[k]))); });
  };
  /** The color of shape `n`, a little deeper at its foot as `fuse` makes it. */
  const shade = (n: number, color: string) => { const ys = lines[n].map((p) => p.y), low = Math.min(...ys), tall = Math.max(...ys) - low; return (p: THREE.Vector2) => new THREE.Color(color).multiplyScalar(1 - 0.14 * (1 - ease((p.y - low) / tall, 0, 0.7))); };
  const steps = (from: number, to: number, n: number) => range(n + 1).map((i) => mix(from, to, i / n));
  const person = (side: number, color: string, ...parts: { n: number; color: string; along: number[]; left: THREE.Vector2[]; right: THREE.Vector2[] }[]): Strip => ({
    left: parts.flatMap((p) => p.left), right: parts.flatMap((p) => p.right), along: parts.flatMap((p) => p.along), side, leg: false, own: new THREE.Color(color),
    tints: parts.flatMap((p) => { const tint = shade(p.n, p.color); return p.left.map((l, i) => [tint(l), tint(p.right[i])]); }),
  });
  // The peak is four shapes. The arms and the cuffs hide where one shade meets the next.
  const teals = [0, 1, 2, 3].map((n) => shade(n, C.teal)), teal = (p: THREE.Vector2) => teals[p.y > 1 ? 0 : p.y > (Math.abs(p.x) - 1.22) * 0.77 - 1.26 ? 1 : p.x > 0 ? 2 : 3](p);
  const leg = (side: number, ...knots: [V2, V2, number][]): Strip => {
    const [left, right] = [0, 1].map((e) => [at(knots[0][e] as V2), ...knots.slice(1).flatMap((knot, i) => range(knot[2]).map((k) => at(knots[i][e] as V2).lerp(at(knot[e] as V2), (k + 1) / knot[2])))]);
    return { left, right, along: steps(0, 1, left.length - 1), side, leg: true, own: new THREE.Color(C.teal), tints: left.map((l, i) => range(7).map((j) => teal(l.clone().lerp(right[i], j / 6)))) };
  };
  return [
    person(-1, C.navy, { n: 6, color: C.navy, along: steps(0, 0.2, 14), left: edge(6, [451.5, 712.9], [356.5, 658.3], -1, 14), right: edge(6, [452.8, 712.1], [386.9, 582.2], 1, 14) }),
    person(-1, C.navy, { n: 5, color: C.navy, along: steps(0.2, 1, 60), left: edge(5, [337, 655.5], [514, 374.5], -1, 60), right: edge(5, [337, 655.5], [512, 392.9], 1, 60) }),
    // Gold turns olive where it lies on teal.
    person(1, C.gold, { n: 10, color: C.olive, along: steps(0, 0.2, 14), left: edge(10, [550.6, 710.8], [616.4, 585.5], -1, 14), right: edge(10, [552.1, 712.7], [644.5, 654.6], 1, 14) }),
    person(1, C.gold, { n: 8, color: C.gold, along: steps(0.2, 0.86, 48), left: edge(8, [663, 656], [568.1, 473.9], -1, 48), right: edge(8, [663, 656], [546.7, 407.8], 1, 48) },
      { n: 9, color: C.olive, along: steps(0.86, 1, 12), left: edge(9, [568.1, 473.9], [499.1, 416.9], -1, 12), right: edge(9, [546.7, 407.8], [512, 392.9], 1, 12) }),
    leg(-1, [[332.2, 720.9], [334, 722.5], 0], [[350, 675], [417.3, 705.2], 8], [[357, 657], [434.2, 689.4], 3], [[421, 498], [499, 532], 14], [[424, 490], [501, 531.8], 1], [[461.2, 403.1], [501, 440], 10], [[497.7, 314.2], [501, 322], 9], [[500.4, 310.3], [501, 310.3], 2]),
    leg(1, [[667.6, 722.9], [669.9, 719.6], 0], [[580, 705.9], [651, 671], 8], [[568, 693], [645, 656], 3], [[503, 532], [580.5, 497.8], 14], [[501, 531.8], [577.5, 490], 1], [[501, 440], [541.6, 403.8], 10], [[501, 322], [505.4, 314.5], 9], [[501, 310.3], [501.6, 310.6], 2]),
  ];
});
/** The ribbons as one shape whose points move. By `LAID` they are the mark. */
const LAID = 0.82;
const ribbons = ahead(() => {
  const all = strips(), index: number[] = [];
  let total = 0;
  // For each pair of points: the front, the back and both edges. The ends are closed.
  for (const { left, tints: [row] } of all) {
    const n = row.length, wide = 2 * n + 4, end = total + left.length * wide;
    const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, d, a, d, c);
    for (let o = total; o < end - wide; o += wide) {
      for (let j = 0; j < n - 1; j++) { quad(o + j, o + j + 1, o + wide + j, o + wide + j + 1); quad(o + n + j + 1, o + n + j, o + wide + n + j + 1, o + wide + n + j); }
      const l = o + 2 * n; quad(l + 1, l, l + wide + 1, l + wide); quad(l + 2, l + 3, l + wide + 2, l + wide + 3);
    }
    quad(end + 1, end, end + 3, end + 2); quad(end + 4, end + 5, end + 6, end + 7);
    total = end + 8;
  }
  const [position, normal, color] = range(3).map(() => new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = solid(new THREE.BufferGeometry().setIndex(index).setAttribute("position", position).setAttribute("normal", normal).setAttribute("color", color), dye);
  mesh.frustumCulled = false;
  const most = Math.max(...all.map((s) => s.left.length)), [middle, across, along, face] = range(4).map(() => range(most).map(() => new THREE.Vector3()));
  const half = new Float32Array(most), thick = new Float32Array(most), a = new THREE.Vector2(), b = new THREE.Vector2(), spot = new THREE.Vector3(), way = new THREE.Vector3(), out = new THREE.Vector3(), tint = new THREE.Color();
  /** They rise from one spot and wind around each other once. Then they unwind,
      open to the width of a body and lay their arms across the peak. */
  function fly(p: number) {
    const grow = ease(p, -0.09, 0.41), spin = 1 - ease(p, -0.05, 0.72), twist = 1 - ease(p, 0.34, 0.74), lean = mix(0.5, 0.92, ease(p, 0.44, 0.67)), born = ease(p, 0, 0.2);
    let v = 0;
    const put = (n: THREE.Vector3, sign: number) => { position.setXYZ(v, spot.x, spot.y, spot.z); normal.setXYZ(v, n.x * sign, n.y * sign, n.z * sign); color.setXYZ(v++, tint.r, tint.g, tint.b); };
    for (const { left, right, along: far, side, leg, own, tints } of all) {
      const last = left.length - 1, wide = tints[0].length - 1;
      /** How much of the way each point has come to its place in the mark. The arms come last. */
      const near = (u: number) => (leg ? ease(p, 0.38, 0.7) : ease(p, 0.38 + u * 0.16, 0.68 + u * 0.12));
      // The neighbors of a point. Where the color changes, two lie in one place.
      const next = (k: number, by: number) => { const j = clamp(k + by, 0, last); return far[j] === far[k] ? clamp(j + by, 0, last) : j; };
      for (let k = 0; k <= last; k++) {
        const u = far[k], m = near(u), x = leg ? 0.12 * (1 - u) + 0.5 * sin(u * PI) ** 0.8 * grow : 0.14 + 1.5 * sin(u * grow * PI * lean) ** 1.3;
        a.addVectors(left[k], right[k]).multiplyScalar(0.5);
        middle[k].set(mix(x * side, a.x, m), mix(GROUND + ((leg ? 1.5 : 1.7) - GROUND) * u * grow, a.y, m), 0);
      }
      for (let k = 0; k <= last; k++) {
        const u = far[k], m = near(u), open = left[k].distanceTo(right[k]) / 2, j = open < 0.02 ? (k ? k - 1 : 1) : k, hi = next(k, 1), lo = next(k, -1);
        a.addVectors(left[hi], right[hi]).sub(left[lo]).sub(right[lo]); b.subVectors(right[j], left[j]);
        way.subVectors(middle[hi], middle[lo]).normalize();
        // Its breadth keeps its angle to the ribbon as the ribbon bends.
        const slant = m * (Math.atan2(a.cross(b), a.dot(b)) + PI / 2) - PI / 2;
        across[k].set(way.x * cos(slant) - way.y * sin(slant), way.x * sin(slant) + way.y * cos(slant), 0);
        half[k] = mix(0.03 + 0.3 * sin((u * 0.94 + 0.03) * PI) ** 0.6 * (leg ? 0.8 * (1 - u ** 8) : 1) * born, open, m);
        // Teal is thinner, so the arms and cuffs lie on it.
        thick[k] = mix(0.022, leg ? 0.2 : 0.24, m);
      }
      // So far it is a flat drawing. Now it is rolled up around a pole.
      for (let k = 0; k <= last; k++) { const angle = spin * -4.9 + twist * ((middle[k].y - 1.5) * 0.42 + (leg ? 1.5 : 0)); across[k].applyAxisAngle(UP, angle); middle[k].applyAxisAngle(UP, angle); }
      for (let k = 0; k <= last; k++) {
        const roll = (PI / 2) * (1 - near(far[k])) * side;
        along[k].subVectors(middle[next(k, 1)], middle[next(k, -1)]).normalize();
        face[k].crossVectors(across[k], along[k]).normalize();
        across[k].multiplyScalar(cos(roll)).addScaledVector(face[k], sin(roll));
        face[k].crossVectors(across[k], along[k]).normalize();
      }
      const point = (to: THREE.Vector3, k: number, e: number, deep: number) => to.copy(middle[k]).addScaledVector(across[k], e * half[k]).addScaledVector(face[k], deep * thick[k]);
      const paintIt = (k: number, j: number) => tint.copy(own).lerp(tints[k][j], leg ? ease(p, LAID - 0.06, LAID) : near(far[k]));
      for (let k = 0; k <= last; k++) {
        for (const deep of [1, -1]) for (let j = 0; j <= wide; j++) { paintIt(k, j); point(spot, k, (j / wide) * 2 - 1, deep); put(face[k], deep); }
        for (const e of [-1, 1]) {
          paintIt(k, e > 0 ? wide : 0);
          out.crossVectors(point(way, next(k, 1), e, 0).sub(point(spot, next(k, -1), e, 0)), face[k]).normalize();
          // Where the legs have closed there is no edge between them.
          const shut = leg && e !== side && far[k] > 0.54 ? 1 - ease(p, 0.62, 0.7) : 1;
          for (const deep of [1, -1]) { point(spot, k, e, deep * shut); put(out, e); }
        }
      }
      for (const k of [0, last]) { paintIt(k, 0); for (const e of [-1, 1]) for (const deep of [1, -1]) { point(spot, k, e, deep); put(along[k], k ? 1 : -1); } }
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
  }
  return { mesh, fly };
});
for (const make of early) { make(); await new Promise((done) => setTimeout(done)); }

function swirl(): Model {
  const events = [panel(), lewis(), parker(), conference(), basketball()].map((e, i) => {
    const holder = group([0, 0, 0], e.root);
    holder.userData.pick = i + 1;
    return { ...e, holder, out: spring(), lead: spring() };
  });
  const { body, heads } = emblem(), { mesh: ribbon, fly } = ribbons(), moon = glow(3.6, [0, 0, -0.6], C.paper, 1), logo = group([0, 0, 0], body, ...heads, ribbon, moon);
  const wrap = group([0, 0, 0], logo, ...events.map((e) => e.holder));
  wrap.userData.first = true;
  const theta = spring(), aimed = spring(), twist = spring(), rest = spring(), resting = spring();

  const view: View = { eye: [0, 9, 26], at: [0, 2, 0] };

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
      const calm = 1 - q * 0.6, rush = clamp(theta.v, -3, 3) * (1 - q), settle = ease(p, 0, 0.94), wide = ease(p, -0.05, 0.42);
      const turned = settle * 0.75 - 0.75, tilt = mix(mix(0.16, 0.3, settle), 0.384, q), far = mix(15, 26, wide), look = mix(mix(2.4, 4.5, wide), 4.6, q);
      view.at[1] = look; view.eye = [sin(turned) * cos(tilt) * far, look + sin(tilt) * far, cos(turned) * cos(tilt) * far];

      const lead = pick - 1, busy = events.some((e, i) => i !== lead && e.out.x > 0.3);
      events.forEach(({ holder, root: isle, parts, dolls, cast, live, out, lead: before }, i) => {
        // They come up one by one at their places in the ring, the front one last.
        const t = clamp((p - 0.3 - [4, 2, 0, 1, 3][i] * 0.045) / 0.44), e = ease(t, 0.1, 1), a = i * SLOT + theta.x - (1 - ease(p, 0.3, 0.94)) * 1.1;
        const r = mix(R * 0.8, R, e), y = mix(0.12, 2.3 - cos(a) * 0.2, e);
        holder.visible = t > 0;
        if (!t) return;
        // The one in front leaves before the next one comes.
        const o = glide(out, before, picked && i === lead && (!busy || !dt) && cos(a) > 0.08 ? 1 : 0, i === lead ? 4.4 : 5.4, dt);
        const bank = 4 * e * (1 - e) * 0.12, swing = 6 * o * (1 - o);
        const x = sin(a) * (mix(r * push.room, 5.5, q) * (1 - o) + swing), z = (cos(a) * mix(r, 5.2, q) - 4 * q) * (1 - o) + 4.2 * o;
        holder.position.set(x, mix(y + (2.1 + cos(a) * 0.35) * q, 3.8, o) + sin(time * 0.9 + i * 1.3) * 0.14 * calm * e - out.v * 0.3, z);
        holder.scale.setScalar(ease(t, 0, 0.6) * mix(mix(0.63, 0.47, q), 1.16, o) + 0.0001); holder.scale.y *= mix(0.2, 1, ease(t, 0.06, 0.8));
        holder.rotation.x = -cos(a) * bank + sin(time * 0.7 + i * 2) * 0.035 * calm - out.v * 0.09;
        holder.rotation.z = sin(a) * bank + sin(time * 0.62 + i * 1.7) * 0.04 * calm - rush * 0.05;
        isle.rotation.y = (1 - e) * -0.9 + sin(a) * 0.35 * (1 - o) + (sin(time * 0.4) * 0.12 - 0.1) * o + twist.x * o;
        // The ground first, then what stands on it, then the people. A rug that
        // is quite flat would flicker.
        [[0.22, 0.62], [0.42, 0.8]].forEach(([from, to], n) => { const part = parts[n + 1], pop = back(t, from, to); part.visible = t > from; part.scale.set(mix(0.7, 1, pop), n ? pop : Math.max(0.15, pop), mix(0.7, 1, pop)); });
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

      logo.position.set(0, mix(HIGH, 8.5, q) + sin(time * 0.8) * 0.08, -6 * q);
      logo.scale.setScalar(mix(BIG, 0.57, q));
      logo.rotation.y = ease(p, 0.68, 1) * (sin(time * 0.45) * 0.2 + rush * 0.08 + mouse.x * 0.5);
      // The navy half needs light behind it on the navy page.
      moon.power(events[3].out.x);
      body.visible = p >= LAID; ribbon.visible = !body.visible;
      if (ribbon.visible) fly(p);
      // The heads come up out of the shoulders.
      heads.forEach((head, i) => {
        const from = 0.71 + i * 0.03, k = mix(0.7, 1, ease(p, from, from + 0.16));
        head.visible = p > from; head.scale.set(k, k, k * k);
        head.position.set((i ? 0.888 : -0.873) * (1 - k), 1.31 * (1 - k) - (1 - back(p, from, from + 0.22)) * 0.95, 0);
      });
    },
  };
  return model;
}
export const models: Models = { swirl };
