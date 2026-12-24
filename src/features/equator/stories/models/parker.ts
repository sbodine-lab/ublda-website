import * as THREE from "three";
import { C, STRIDE, WOODS, armchair, beam, bench, between, box, car, clamp, cut, each, ease, enter, fuse, gem, glows, group, lamppost, many, mix, noise, paint, person, polygon, poses, pushing, range, rod, roller, seated, sheet, sitter, size, solid, tree, turn, walker, walking, type Hair, type Light, type Look, type Making, type Model, type Models, type Mover, type Pose, type V3, type View } from "./kit";

export const UP = Math.PI / 2;
type P2 = [number, number];
type Thing = THREE.Object3D;
/** Swells from 0 to 1 at the start of a move and fades at its end. */
export const during = (t: number) => clamp(Math.min(t, 1 - t) * 9);
const views = (from: V3, to: V3, high: number): Model["views"] => [{ eye: from, at: [-0.1, high, 0] }, { eye: to, at: [-0.1, high, 0] }];
/** One letter for every color. */
export const INK: Record<string, string> = { n: C.navy, t: C.teal, g: C.gold, h: C.honey, s: C.sand, p: C.pine };
for (const ink of "w#fffdf6 b#b5674a o#a8763b k#5b4027 l#5f8f63 r#c4552d c#efe6d2 f#c9955a e#3f7f78 a#cfc9b8 j#a8d3c7 q#dd7f2e x#8fbf6a y#7fb0dd i#efb0a8 u#d3dce3 v#2f8f8a z#7d7460".split(" ")) INK[ink[0]] = ink.slice(1);
export const put = <T extends Thing>(o: T, x: number, y: number, z: number, y_ = 0) => { o.position.set(x, y, z); o.rotation.y = y_; return o; };
/** A cut list. Every piece names its shape and its color, then its sizes and its
    place in hundredths, then how often it repeats and how far apart. b is a box,
    o a rod, c a disc that faces you, d a dot and s a stick between two points.
    A third letter adds the mirror image. */
export const cuts = (list: string): THREE.Group => group([0, 0, 0], ...(list ? list.split("|") : []).flatMap((line) => {
  const [[kind, ink, twin], ...rest] = line.split(" "), color = INK[ink], v = rest.map((n) => +n / 100), [a, b, c] = v, [x, y, z, n = 0.01, dx = 0, dy = 0, dz = 0] = v.slice(kind === "d" ? 1 : kind === "c" ? 2 : 3);
  return range(Math.round(n * 100)).flatMap((i) => (twin === "m" ? [1, -1] : [1]).map((m) => {
    const p: V3 = [m * (x + i * dx), y + i * dy, z + i * dz];
    if (kind === "b") return box(a, b, c, color, p, 0);
    if (kind === "o") return rod(a, b, c, color, p);
    if (kind === "c") return turn(rod(a, a, b, color, p), 0, Math.PI / 2);
    if (kind === "d") return solid(gem(a, 1), color, p);
    const from: V3 = [m * (a + i * dx), b + i * dy, c + i * dz], way = new THREE.Vector3(...p).sub(new THREE.Vector3(...from)), s = rod(0.02, 0.02, way.length(), color, from, 6);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
    return s;
  }));
}));
export const still = (list: string, ...more: Thing[]) => fuse(group([0, 0, 0], cuts(list), ...more));
export const shapeOf = (list: string, ...more: Thing[]) => (still(list, ...more).children[0] as THREE.Mesh).geometry;
/** Ground unrolls before anything stands on it. */
export const floor = (...parts: Parameters<typeof still>) => enter(still(...parts), "ground");
/** Things that glow. `lit` goes from 0, dark, to 1. A lamp stays as bright when night falls, so it needs the light around it. */
export function lantern(list: string, ...more: Thing[]) {
  const m = new THREE.Mesh(shapeOf(list, ...more), paint("#ffffff", { vertexColors: true }));
  return Object.assign(m, { lit(t: number, { sun, sky }: Light, [r, g, b] = [1, 0.7, 0.3]) { const k = 1.7 / (0.49 * sky + 0.4 * sun); m.material.color.setRGB(mix(0.5, k * r, t), mix(0.5, k * g, t), mix(0.5, k * b, t)); } });
}
/** People at home by lamplight. They keep the colors of their skin and clothes. */
export function indoors(...people: Thing[]) {
  const material = paint("#ffffff", { vertexColors: true }), all = group([0, 0, 0], ...people);
  all.traverse((o) => { if (o instanceof THREE.Mesh) o.material = material; });
  return Object.assign(all, { lit(t: number, { sun, sky }: Light) { const k = 0.95 / (0.49 * sky + 0.4 * sun); material.color.setRGB(mix(0.5, k, t), mix(0.5, k * 0.86, t), mix(0.5, k * 0.64, t)); } });
}
export const plate = (points: P2[], d: number, ink: string, z = 0) => cut(polygon(points), d, INK[ink], [0, 0, z], 0);
/** A roof from its slope, with its ridge towards the viewer or along the street. */
export const roof = (slope: P2[], long: number, ink: string, z = 0, side = false) => turn(plate([...slope, ...slope.slice().reverse().map(([x, y]): P2 => [x, y - 0.13])], long, ink, z), side ? Math.PI / 2 : 0);
/** The front of a house. Every hole is given in hundredths: where it is, its width, its height
    and 1 for a window with a single high bar, so that nobody stands behind one. */
export const facade = (edge: P2[], holes: number[][], wall: string) => cut((s) => { polygon(edge)(s); s.holes.push(...holes.map(([x, y, a, b]) => new THREE.Path([[-a, 0], [-a, b], [a, b], [a, 0]].map(([u, v]) => new THREE.Vector2(x + u / 2, y + v).divideScalar(100))))); }, 0.1, INK[wall], [0, 0, -0.05], 0);
/** A frame for every hole, and a sill and bars for every window. */
export const frames = (holes: number[][]) => holes.map(([x, y, a, b, open]) => `|bw 6 ${b} 6 ${x - a / 2 - 3} ${y} 2 2 ${a + 6}|bw ${a + 12} 6 6 ${x} ${y + b} 2` + (y > 40 ? `|bw ${a + 18} 5 12 ${x} ${y - 5} 4|bw ${a} 2.5 2 ${x} ${y + b * (open ? 0.84 : 0.55)} -3` + (open ? "" : `|bw 2.5 ${b} 2 ${x} ${y} -3`) : "")).join("");
/** A house with real rooms behind the holes in its front. Its roof peaks at the front,
    or over the street side with `side`. What is inside glows. */
export function* home(w: number, h: number, peak: number, side: boolean, wall: string, top: string, holes: number[][], outside: string, inside: string, people: () => Thing[] = () => [], ...more: Thing[]) {
  const edge: P2[] = [[-w, 0], [w, 0], [w, h], ...(peak && !side ? [[0, peak] as P2] : []), [-w, h]];
  const cap = !peak ? [] : side ? [turn(plate([[0, h], [2.3, h], [1.15, peak]], w * 2, wall), Math.PI / 2), roof([[-0.4, h - 0.14], [1.15, peak + 0.2], [2.6, h - 0.14]], w * 2 + 0.3, top, 0, true)] : [roof([[-w - 0.24, h - 0.1], [0, peak + 0.2], [w + 0.24, h - 0.1]], 2.72, top, -1.05)];
  yield;
  const shell = still(`${outside}|b${wall}m 8 ${h * 100} 102 ${w * 100 - 4} 0 -60${frames(holes)}`, facade(edge, holes, wall), plate(edge, 1.2, wall, -1.7), ...cap, ...more);
  yield;
  const room = lantern(inside);
  yield;
  const folk = indoors(...people());
  return { shell, parts: [shell, room, folk] as Thing[], lit(t: number, light: Light) { room.lit(t, light); folk.lit(t, light); } };
}
type Home = ReturnType<typeof home> extends Generator<void, infer H> ? H : never;

/* The first four homes, each one different: a brick row house, a cottage with a
   porch, a tall house with a gable and a low one with a garage. */
const guitar = () => put(still("ch 15 7 0 0 0|ch 11 7 -17 5 0|cn 5 2 -5 0 7|bk 46 4.5 3 -42 -2 4"), 0.06, 0.5, 0.2);
const FOUR: (() => Generator<void, Home>)[] = [
  () => home(1.15, 3.5, 0, false, "b", "n", [[-66, 30, 50, 146], [40, 74, 88, 100, 1], [-56, 225, 50, 78], [50, 225, 50, 78]], "bn 250 20 250 0 348 -108|bw 246 13 20 0 335 8|bw 8 14 12 -105 322 6 7 35|bb 34 60 34 75 360 -150|bn 50 146 6 -66 30 -4|dg 3 -48 95 1|bs 80 30 42 -66 0 21|bo 74 14 18 40 50 12|dr 8 11 68 13 6 11",
    "bh 210 330 3 0 25 -106|bo 210 4 100 0 26 -56|bo 210 4 100 0 192 -56|bo 84 4 34 40 74 -24|bw 24 6 14 24 78 -26|be 34 24 3 66 128 -103|bw 26 16 1 66 132 -101|bo 40 3 14 12 150 -98|br 5 14 9 -2 153 -98|bt 5 12 9 4 153 -98|bg 5 15 9 10 153 -98|bi 12 74 4 -76 227 -10|bi 12 74 4 -36 227 -10|bi 12 74 4 30 227 -10|bi 12 74 4 70 227 -10|oo 2 6 26 -56 196 -40|ow 9 15 18 -56 222 -40",
    () => [put(sitter(C.teal, WOODS[3], 0.94, { hair: "bun", pose: "read" }), 0.44, 0.3, -0.72), put(still("bw 26 3 18 0 0 0"), 0.44, 0.86, -0.36)]),
  () => home(1.38, 2.05, 3, true, "j", "e", [[72, 18, 64, 144], [-68, 62, 120, 98, 1]], "bo 284 16 98 0 0 50|bw 11 158 11 -132 16 92 2 127|bw 11 158 11 132 16 92|bw 118 5 5 -69 68 92|bw 3 50 3 -120 18 92 9 13|sn -200 58 158 -80 62 158|sn -80 62 158 20 72 158|sn 20 72 158 140 72 158|on 2 2 60 -192 -2 158|on 2 2 56 -100 4 158|on 2 2 56 -20 12 158|on 2 2 56 60 16 158 2 76|bg 62 4 22 -72 42 24|bg 62 26 4 -72 47 13",
    "bh 260 190 3 0 16 -106|bo 260 4 100 0 14 -56|bo 46 4 40 -68 64 -52|oo 3 3 48 -68 18 -52|bw 12 2 9 -78 68 -46|bw 12 2 9 -58 68 -58|ob 5 4 9 -62 68 -44|ow 3 15 12 -68 148 -52|be 44 32 3 -68 100 -103|bg 36 24 1 -68 104 -101|bo 40 90 24 38 18 -90|ow 8 11 16 38 122 -90",
    () => [put(sitter(C.gold, WOODS[2], 0.94, { hair: "short", seed: 4, pose: { armL: [0.9, 0.05, 0.5, 0.3], armR: [0.6, 0.06, 1.2, 0.4], head: [0.2] } }), -1.12, 0.18, -0.52, 1.45), put(sitter(INK.b, C.sand, 0.94, { hair: "bob", pose: { armL: [0.6, 0.06, 1.2, 0.4], armR: [0.95, 0.05, 0.4, 0.2], head: [0.05, 0.06] } }), -0.24, 0.18, -0.52, -1.45), put(walker(C.pine, C.sand, 0.98, { hair: "short", seed: 9, pose: { armL: [0.3, 0.9, 0.5, -0.5], armR: [0.03, 0.12, 0.2], head: [0.05, 0, -0.1] } }), 0.92, 0.18, -0.78, -0.35)],
    roof([[-1.14, 1.86], [0.2, 2.26]], 3.06, "e", 0, true), plate([[-2, 0], [0.02, 0.16], [0.02, 0]], 0.62, "o", 1.31), cuts("ba 62 5 100 -231 0 135")),
  () => home(1.08, 3.35, 4.8, false, "h", "n", [[60, 30, 50, 134], [-42, 74, 78, 108, 1], [-50, 228, 50, 84], [50, 228, 60, 90, 1], [0, 360, 36, 44]], "bn 104 8 34 -42 192 14|bn 13 84 4 -88 228 2 2 76|bn 13 90 4 7 228 2 2 86|bb 32 110 32 72 380 -150|bp 50 134 6 60 30 -3|dg 3 44 86 3|bn 78 8 40 62 184 18|bs 76 30 24 62 0 12|bs 76 15 24 62 0 34|bo 78 18 20 -42 44 12|dr 8 -69 66 13 6 11",
    "bh 200 310 3 0 25 -106|bh 60 60 3 0 352 -30|bo 200 4 100 0 192 -56|bo 200 4 100 0 26 -56|bw 90 52 26 -48 30 -88|bk 90 3 28 -48 82 -88|br 12 16 12 -64 85 -84|ot 8 7 12 -28 85 -84|bo 76 3 16 -46 142 -96|dw 6 -70 150 -94 4 14|bn 70 34 50 58 196 -76|br 72 10 40 58 230 -72|bi 12 80 4 -70 230 -10|bi 12 80 4 -30 230 -10|oo 2 6 26 -50 196 -40|ow 9 15 18 -50 222 -40",
    () => [put(person(INK.r, WOODS[1], 0.94, { hair: "curls", pose: { armL: [0.85, 0.1, 0.7, 0.3], armR: [0.7, 0.05, 0.9, 0.2], head: [0.3] } }), -0.3, 0.3, -0.5, 2.5 - Math.PI * 1.35), put(group([0, 0, 0], sitter(C.mint, WOODS[4], 0.9, { hair: "short", pose: { armL: [0.35, 0.3, 1.5, 0.6], armR: [0.5, 0.35, 1.1, 0.2], head: [0.22, -0.06, -0.2] } }), guitar()), 0.5, 1.98, -0.62)]),
  () => home(1.32, 1.95, 2.64, true, "c", "o", [[-68, 56, 112, 100, 1]], "bt 15 98 4 -134 56 2|bt 46 140 5 20 6 0|bw 76 130 5 88 4 1|ba 70 2 3 88 40 3 3 0 30|dl 12 -115 8 16 5 25|dg 3 36 74 4",
    "bh 250 180 3 0 10 -106|bo 250 4 100 0 6 -56|bt 116 34 20 -68 26 -92|bt 116 14 50 -68 10 -72|bt 14 32 54 -128 10 -70|bg 26 18 8 -34 34 -76|be 60 26 3 -80 104 -103|bs 52 18 1 -80 108 -101|oo 2 6 70 -14 10 -90|ow 11 18 22 -14 80 -90",
    () => [put(sitter(C.navy, WOODS[2], 0.94, { hair: "long", legs: INK.a, pose: { armL: [0.5, 0.1, 1.5, 0.5], armR: [0.5, 0.1, 1.3, 0.3], head: [0.1, 0, 0.35] } }), -0.98, 0.1, -0.6, 0.12), put(sitter(INK.q, C.sand, 0.94, { hair: "short", glasses: true, tint: INK.k, pose: { armL: [0.6, 0.06, 1.1, 0.3], armR: [0.5, 0.4, 1.2, -0.2], head: [0, 0, -0.4] } }), -0.46, 0.1, -0.6, -0.12)]),
];
/** Andrew Parker and Tad Ritter. */
export const PARKER = ["#4a7fb0", C.sand, 1, { hair: "short", tint: "#6b4a2e", legs: "#3a3f4c" }] as const;
export const RITTER = [INK.e, C.sand, 1.02, { hair: "short", tint: "#54371f", legs: "#6d6350" }] as const;

/* Four different houses on a crescent. As dusk falls the agency shakes hands with
   the two friends, someone comes home and the lights come on one house at a time. */
function* four(): Making {
  const on = (a: number, r: number, y = 0.2): V3 => [r * Math.sin(a), y, 15 - r * Math.cos(a)], lot = (a: number, r: number, ...parts: Thing[]) => turn(group(on(a, r), ...parts), -a), A = [-0.285, -0.097, 0.088, 0.275];
  const ring = (from: number, to: number, h: number, ink: string, y = 0.2) => turn(put(plate([from, to].flatMap((r, k) => range(17).map((i): P2 => { const t = (k ? 0.377 : -0.377) * (1 - i / 8); return [r * Math.sin(t), r * Math.cos(t) - 15]; })), h, ink), 0, y + h / 2, 0), 0, -Math.PI / 2);
  const homes: Home[] = [];
  for (const make of FOUR) { homes.push(yield* make()); yield; }
  const lamps = [-0.006, 0.194].map((a) => on(a, 13.22, 2.62)), cones = lamps.map((b) => beam(b, [b[0], 0.28, b[2]], 1.05)), shine = glows(3);
  const moon = size(enter(lantern("cw 100 6 0 0 0|cu 24 2 -34 30 6|cu 15 2 28 46 6|cu 20 2 30 -28 6|cu 11 2 -20 -44 6"), "grow"), 0.55);
  yield;
  const ground = floor("", ring(10.2, 17.7, 0.2, "p", 0), ring(12.72, 13.38, 0.05, "a"), ring(10.85, 12.72, 0.012, "n"), ...range(8).map((i) => lot(-0.33 + i * 0.094, 11.8, cuts("bs 55 1 7 0 1 0"))), ...range(26).map((i) => lot(-0.365 + i * 0.029, 10.5, cuts(`d${i % 3 ? "p" : "e"} ${i % 9 > 5 ? 8 : 13 + noise(i) * 10} 0 4 0`))));
  yield;
  const auto = size(car(C.gold), 0.82);
  yield;
  const leaf = put(still("bg 62 142 5 31 0 0|dn 3 54 68 5|dn 3 54 68 -5"), 0.41, 0.18, 0);
  yield;
  const resident = roller(C.teal, C.sand, C.paper, 0.9, { hair: "bun" }), way = new THREE.CatmullRomCurve3([[-3.6, 0.03, 2.2], [-2.7, 0.05, 1.9], [-2, 0, 1.36], [-1, 0.08, 1.31], [0.02, 0.16, 1.31], [0.62, 0.16, 1.14], [0.74, 0.16, 0.6]].map((p) => new THREE.Vector3(...p))), at = new THREE.Vector3();
  yield;
  // On the sidewalk: Parker, Ritter and someone from the agency with a folder
  const parker = walker(...PARKER), agent = walker(INK.b, WOODS[3], 0.97, { hair: "bob", legs: C.deep }), ritter = person(RITTER[0], RITTER[1], RITTER[2], { ...RITTER[3], pose: { ...poses.relaxed, head: [0.06, 0.04, 0.2] } });
  agent.hands.L.add(still("bg 3 28 36 1 -30 2"));
  yield;
  const talk = lot(0.128, 13.08, put(parker, -0.38, 0.05, -0.08, Math.PI / 2), put(agent, 0.36, 0.05, 0.22, -Math.PI / 2), put(ritter, -0.2, 0, -0.62, 0.25));
  const root = group([0, 0, 0], ground, ...[-0.193, -0.006, 0.182, 0.37].map((a, i) => lot(a, 16.8, tree(i % 2 ? INK.b : C.pine, 1.9 - i * 0.12))), moon, ...cones, ...lamps.map(([x, , z]) => put(lamppost(2.5), x, 0.2, z)), shine, auto, talk, ...homes.map(({ parts }, i) => lot(A[i], 15, ...parts, ...(i === 1 ? [leaf, resident] : []))));
  yield;
  return {
    root,
    views: views([-7, 7, 23], [2, 5.6, 22.4], 2.6),
    alive: true,
    update({ p, time, light }) {
      const dusk = ease(p, 0, 0.55), go = ease(p, 0.04, 0.44), lit = (i: number) => ease(p, 0.05 + i * 0.17, 0.12 + i * 0.17), t = ease(p, 0.02, 0.6), a = mix(-0.31, 0.334, ease(t, 0, 0.9)), into = ease(t, 0.6), shake = Math.sin(time * 5) * 0.05 * ease(Math.sin(time * 0.9), 0, 0.4);
      light.sun = mix(0.7, 0.2, dusk); light.sky = mix(0.8, 0.62, dusk); light.warm = p > 0.4 ? "#b9ccff" : "#ffa873"; light.from = [-11, 12, 9]; light.lamp.at = [-0.5, 1.7, 0.9]; light.lamp.power = lit(1) * 5;
      homes.forEach((h, i) => h.lit(lit(i), light)); cones.forEach((c, i) => { c.power(lit(0)); shine.set(i, ...lamps[i], lit(0), 0.7); });
      moon.position.set(mix(1.2, 2.2, dusk), mix(4.4, 7, dusk), -4.4); moon.lit(0.55 + 0.35 * dusk, light, [0.92, 0.97, 1]); shine.set(2, moon.position.x, moon.position.y, -4.3, 0.22 * dusk, 1.7, "#cfe2ff"); put(auto, ...on(a, mix(12.4, 14.3, into), 0.212), into * 1.57 - a);
      way.getPointAt(go, resident.position); way.getTangentAt(go, at); resident.rotation.set(0, Math.atan2(-at.z, at.x), Math.asin(at.y), "YXZ"); resident.roll(go * 5, during(go)); leaf.rotation.y = 1.62 * ease(p, 0.26, 0.38);
      parker.pose({ armR: [0.92 + shake, 0.02, 0.35 + shake, 0.12], armL: [0.05, 0.13, 0.2], head: [0.05 + shake * 0.6] }); agent.pose({ armR: [0.92 + shake, 0.02, 0.35 + shake, 0.12], armL: [0.04, 0.12, 0.12], head: [-0.02 - shake * 0.6] });
      return p < 0.7;
    },
  };
}

/** The shortest way round from one direction to another. */
export const veer = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const ahead = new THREE.Vector3();
export const route = (points: V3[]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
/** Walks someone along a way. They turn to `from` where it starts and to `to` where it ends, and stand there as in `idle`. */
export function stroll(o: Mover, way: THREE.Curve<THREE.Vector3>, t: number, from: number, to: number, idle: Pose, arms: Pose = {}) {
  const go = clamp(Math.min(t, 1 - t) * 9);
  way.getPointAt(t, o.position); way.getTangentAt(t, ahead);
  o.rotation.y = veer(t < 0.5 ? from : to, Math.atan2(ahead.x, ahead.z), go);
  o.pose(between(idle, walking(t * way.getLength() / STRIDE, 1, arms), go));
}
/** Follows a choice at the pace of someone walking, however fast the choice was made. */
export const calmly = (seconds: number) => { let at = -1; return (to: number, dt: number) => (at = dt && at >= 0 ? at + clamp(to - at, -dt / seconds, dt / seconds) : to); };
/** Every choice has its own two views. On the way from one to the next the camera is in between. */
export function follow(model: Model, eyes: [View, View][], on: (i: number) => number) {
  const share = eyes.map((_, i) => on(i) + 0.0001), sum = share.reduce((a, b) => a + b), blend = (get: (i: number) => V3) => range(3).map((k) => share.reduce((a, s, i) => a + get(i)[k] * s / sum, 0)) as V3;
  model.views.forEach((v, k) => { v.eye = blend((i) => eyes[i][k].eye); v.at = blend((i) => eyes[i][k].at); });
  return blend;
}
/** Someone who works for the agency: a teal shirt and a badge on a cord. */
export const aide = (skin: string, hair: Hair, more: Look = {}) => { const o = walker(INK.v, skin, 1, { hair, legs: INK.z, ...more }); o.add(still("bn 1.2 20 1.2 -4 78 14.6|bn 1.2 20 1.2 4 78 14.6|bw 11 13 1 0 66 15.6|bn 7 2 1 0 69 16.2|ba 5 5 1 0 72 16.2")); return o; };

/* A dollhouse. Its front folds away like a paper screen. Four people live there,
   and each choice brings in the group that does its part. */
function* lease(): Making {
  const tiles = "bj 206 3 300 280 21 0|bw 206 200 3 280 24 -151" + range(9).map((i) => `|ba 206 0.8 0.8 280 ${40 + i * 21} -149`).join("") + range(10).map((i) => `|ba 0.8 196 0.8 ${187 + i * 21} 24 -149|be 0.6 0.4 300 ${187 + i * 21} 24 0`).join("") + range(14).map((i) => `|be 206 0.4 0.6 280 24 ${-140 + i * 21}`).join("");
  // Floors with an opening for the stairs, walls and the color of every room
  const rooms = cuts("bn 810 20 350 0 0 0|bc 780 450 10 0 20 -160|bcm 12 450 320 384 20 0|bf 750 3 310 0 19 0|bf 460 13 318 -154 232 0|bf 214 13 318 279 232 0|bf 96 13 90 124 232 113|bn 780 18 320 0 456 0|bc 8 212 238 78 20 -36|bc 8 212 238 172 20 -36|bc 8 212 238 -96 245 -36|bc 8 212 238 172 245 -36|bs 452 208 3 -154 22 -153|bw 452 7 3 -154 22 -151|bc 90 430 3 125 22 -153|be 284 211 3 -242 245 -153|bs 170 211 3 -11 245 -153|bb 208 211 3 280 245 -153");
  yield;
  const stairs = range(11).map((i) => group([0, 0, 0], ...[cuts(`bw 86 ${(i + 1) * 20.3 - 3} 20.5 125 22 ${90 - i * 20.5}|bo 86 3 23 125 ${19 + (i + 1) * 20.3} ${91 - i * 20.5}`)]));
  const shell = still("cw 42 5 0 550 153|cj 33 5 0 550 155|bw 3 66 5 0 517 159|bw 66 3 5 0 549 159|bb 60 150 60 -200 560 -70|bs 72 12 72 -200 700 -70"
    // The ramp climbs one unit for every eleven along. A stoop by the front door
    + "|ba 58 20 118 -421 0 60|on 2 2 86 -395 20 4 2 -52|on 2 2 76 -505 11 4 2 -58|on 2 2 68 -615 1 4 2 -55|on 2 2 86 -395 20 116 2 -52|on 2 2 76 -505 11 116|on 2 2 68 -615 1 116|sn -395 105 4 -447 105 4|sn -447 105 4 -620 88 4|sn -395 105 116 -447 105 116|sn -447 105 116 -620 88 116|sn -395 66 4 -447 66 4|sn -447 66 4 -620 50 4|sn -395 66 116 -447 66 116|sn -447 66 116 -620 50 116|bg 5 178 76 -391 20 60|bw 5 186 5 -391 20 20 2 0 0 80|dn 3 -395 98 86"
    + "|bs 108 19 72 135 0 212|ba 180 3 134 167 0 315|ba 320 3 84 413 0 340", rooms, ...stairs, cuts(tiles),
    roof([[-4.45, 4.42], [0, 6.85], [4.45, 4.42]], 3.66, "n", -0.12), plate([[-3.85, 4.72], [3.85, 4.72], [0, 6.76]], 3.1, "c"), put(plate([[0, 0], [1.75, 0], [1.75, 0.2]], 1.18, "a"), -6.25, 0, 0.6));
  yield;
  const bed = (x: number, ink: string, top: string) => `b${ink} 95 26 170 ${x} 245 -64|b${ink} 97 78 8 ${x} 245 -146|bw 88 12 162 ${x} 270 -62|bw 60 14 34 ${x} 280 -122|b${top} 97 14 104 ${x} 271 -30|`;
  const life = still(bed(-328, "o", "t") + bed(322, "n", "g")
    // Kitchen: a counter with a stove and a sink, shelves, a window and a fridge
    + "be 196 60 50 -262 22 -126|bw 202 5 56 -262 82 -124|bk 44 1.5 38 -218 87 -124|ob 13 11 15 -226 88 -128|bn 40 34 2 -218 36 -100|bh 44 1.6 34 -322 87 -122|sn -322 88 -142 -322 108 -142|sn -322 108 -142 -322 108 -130|bw 84 66 4 -300 122 -150|by 74 56 4 -300 127 -148|bw 3 56 4 -300 127 -146|bo 78 3 20 -206 158 -142|ot 5 4 9 -232 161 -142 3 13|og 5 4 9 -190 161 -142 2 13|bj 62 158 54 -124 22 -122|ba 3 34 3 -148 118 -93|ba 3 44 3 -148 58 -93|bw 62 1 1 -124 106 -94.5|bw 18 22 1 -112 126 -94.5|bq 9 9 1 -132 132 -94.5|bt 40 52 3 2 122 -150|bw 34 46 3 2 125 -149|br 34 9 3 2 162 -148"
    // The table, set for lunch, with a lamp above it
    + "|bo 150 6 78 -110 74 52|bo 6 52 6 -178 22 22 2 0 0 60|bo 6 52 6 -42 22 22 2 0 0 60|bw 30 2 22 -84 80 62|bn 22 1 14 -84 82 62|ot 14 8 9 -118 80 44|dr 6 -122 90 44|dq 6 -114 90 47|dx 5 -118 91 39|cw 1 1 0 0 0|ow 12 11 2 -158 80 56|ow 12 11 2 -110 80 24|ow 5 4 9 -140 80 74|og 5 4 9 -90 80 32|on 1 1 54 -110 178 40|og 7 24 20 -110 160 40|bf 40 5 40 -110 48 -26|bf 40 34 5 -110 70 -46|bk 4 26 4 -126 22 -42 2 32|bk 4 26 4 -126 22 -10 2 32"
    // Bedroom, landing and the second bedroom
    + "|oq 74 74 1.5 -200 245 40|bo 36 40 34 -254 245 -128|ow 9 13 16 -254 295 -128|on 2 5 10 -254 285 -128|br 40 54 3 -196 330 -150|bh 28 36 3 -196 339 -148|ob 14 10 28 -124 245 -120|dl 17 -124 292 -120 2 5 12|dl 13 -134 288 -110|ot 62 62 1.5 -8 245 20|bo 66 118 28 -52 245 -136|bs 58 2 24 -52 270 -132 3 0 28|br 7 22 16 -72 272 -130|bt 7 20 16 -64 272 -130|bg 7 24 16 -56 272 -130|bn 7 21 16 -48 272 -130|bq 16 7 16 -36 272 -130|bl 7 22 16 -36 300 -130|bh 7 20 16 -44 300 -130|bb 7 23 16 -52 300 -130|bi 20 14 16 -68 300 -130|dl 11 -56 340 -128|bw 38 48 3 26 334 -150|by 30 40 3 26 338 -148|bh 74 1.5 62 246 245 52|bo 50 5 38 232 306 -128|bo 5 61 34 210 245 -128 2 44|bw 24 3 17 236 311 -124|bt 30 22 3 230 320 -140|bw 72 66 4 318 334 -150|by 62 56 4 318 339 -148|bw 3 56 4 318 339 -146"
    + "|on 1.6 1.6 78 78 245 60 5 11|on 1.6 1.6 78 78 245 60 6 0 0 -36|sn 78 323 60 172 323 60|sn 78 323 60 78 323 -120"
    // The shower: level with the floor, with a bench, two grab bars and a handheld head. A sink with room for knees
    + "|bo 80 5 42 238 68 -126|bo 5 46 34 208 22 -126 2 60|sn 202 116 -142 276 116 -142|sn 202 116 -142 202 116 -150|sn 276 116 -142 276 116 -150|sn 184 74 -130 184 142 -130|sn 184 74 -130 176 74 -130|sn 184 142 -130 176 142 -130|on 1.4 1.4 90 290 118 -147|sn 290 206 -146 290 206 -128|on 9 3 5 290 197 -127|ba 76 1 8 238 24.6 -48|sn 176 212 18 308 212 18"
    + range(6).map((i) => `|o${i % 2 ? "g" : "h"} 4 5 172 ${304 - i * 6} 38 ${18 + (i % 2) * 5}`).join("") + "|bw 46 12 38 348 88 -132|ba 6 3 6 348 100 -146|sn 348 100 -146 348 112 -138|cn 25 2 348 152 -149|cy 21 2 348 152 -147|bt 26 44 3 316 104 -147",
    armchair(C.gold).translateX(0.1).translateY(2.46).translateZ(-0.35));
  yield;
  // Four residents. One stirs lunch, one plays the guitar and two are at the table
  const [cook, player] = yield* each([() => walker(INK.r, C.sand, 0.98, { hair: "curls", legs: INK.n }), () => walker(C.honey, WOODS[3], 0.96, { hair: "short", legs: INK.z })], (make) => make());
  cook.add(put(still("ot 14 8 9 0 0 0|oh 12 12 0.5 0 8.2 0"), 0.02, 0.72, 0.36)); cook.hands.R.add(still("oo 1.2 1.2 20 0 -18 1"));
  put(player, -2.62, 2.56, 0.02, 0.5).add(guitar());
  yield;
  const diner = roller(C.mint, WOODS[1], C.navy, 1, { hair: "bun", power: true }), eater = put(sitter(C.navy, WOODS[2], 1, { hair: "bob", legs: INK.z, pose: { armL: [0.62, 0.05, 1.05, 0.3], armR: [0.8, 0.08, 0.7, 0.35], head: [0.12, 0, 0.3] } }), -1.1, 0.24, -0.2);
  put(diner, -2.2, 0.22, 0.52);
  yield;
  // Two people from the agency. One brings a folder to the door when the letter comes
  const [helper, lead] = [aide(WOODS[4], "short"), aide(WOODS[2], "bun", { tint: INK.k })], toDoor = route([[0.06, 0.22, 0.5], [0.3, 0.22, 1.2], [0.95, 0.21, 1.6], [1.42, 0.19, 2.28]]);
  yield;
  // Nestidd: Parker with the plans, a carpenter at the ramp and a roofer on a ladder
  const parker = walker(...PARKER), carpenter = walker(INK.q, WOODS[3], 1, { hair: "cap", shoes: C.gold, legs: C.deep }), roofer = walker(C.gold, WOODS[1], 1, { hair: "cap", shoes: INK.r, legs: C.deep });
  parker.hands.L.add(put(still("bw 46 34 1 0 0 0|bn 38 1 1.4 0 5 0|bn 38 1 1.4 0 28 0|bn 1 23 1.4 -18 5 0|bn 1 23 1.4 18 5 0|bn 1 12 1.4 -2 16 0|bn 16 1 1.4 -10 16 0"), 0.02, -0.12, 0.12));
  roofer.hands.R.add(still("bo 3 3 32 0 -2 12|bn 7 17 7 0 -8 27")); carpenter.hands.R.add(still("bt 6 9 20 0 -6 9|bn 6 16 7 0 -18 3|on 2 1 2 0 -2 20"));
  yield;
  const ladder = still("bam 5 500 6 23 0 0" + range(15).map((i) => `|ba 44 3.4 5 0 ${24 + i * 32} 0`).join("")), LEAN = 0.2;
  ladder.rotation.set(-LEAN, Math.PI / 2, 0, "YXZ"); ladder.position.set(5.46, 0, 0.75);
  const kit = still("br 46 20 24 -476 0 222|bk 30 3 3 -476 25 222|bk 3 6 3 -490 20 222 2 28|bf 190 5 12 -500 0 244 1|bf 170 5 12 -506 5 246");
  // Medicaid: someone from the state with a letter
  const messenger = walker(C.navy, C.sand, 1, { hair: "bob", tint: INK.k, legs: INK.z }), letter = sheet(0.5, 0.34, (c) => {
    c.strokeStyle = "#c9c2ae"; c.lineWidth = 0.008; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.25, 0.13); c.lineTo(0.5, 0); c.stroke();
    c.fillStyle = C.navy; c.textAlign = "center"; c.font = "500 0.105px ClubSans, Arial, sans-serif"; c.fillText("Medicaid", 0.25, 0.255);
  });
  letter.scale.z = 0.5;
  messenger.add(put(group([0, 0, 0], letter), 0, 0.78, 0.4, Math.PI / 2));
  const arrive = route([[5.3, 0, 3.4], [4, 0, 3.3], [3, 0, 3], [2.2, 0, 2.54]]);
  yield;
  // The front, eight panels that fold like a screen. Each is drawn from its left edge.
  const glass = (y: number) => `|bw 64 115 3 48.7 ${y} 3|bj 52 105 3 48.7 ${y + 5} 4|be 13 111 2 8.7 ${y + 2} 3 2 80|bw 2.5 105 3 48.7 ${y + 5} 4.6|bw 52 2.5 3 48.7 ${y + 57} 4.6`;
  const panels = yield* each(range(8), (i) => still("bc 97.5 437 5 48.7 0 0|ba 97.5 1.4 2 48.7 14 2.2 21 0 20" + (i % 5 === 1 ? "" : glass(272)) + (i === 5 ? "|bw 78 172 3 48.7 0 3|bn 64 164 3 48.7 0 4.4|dg 3.5 72 82 7" : [1, 3, 6].includes(i) ? "" : glass(62))));
  const root = group([-0.1, 0, 0], still("oj 640 640 2 0 -3 40|dl 19 -120 9 206 6 -44|dl 16 282 8 206 3 40"), put(tree(C.pine, 1.9), 5.2, 0, -2.4), ...[shell, ...panels].map((o) => enter(o, "stands", 0.1)), life, cook, player, diner, eater, helper, lead, parker, carpenter, enter(roofer, "whole", 0.4), enter(ladder, "stands", 0.15), kit, messenger);
  const built = calmly(1.7), paid = calmly(1.9), eyes: [View, View][] = [[{ eye: [-7, 7, 22.5], at: [0, 3.3, 0] }, { eye: [3, 6, 23], at: [0, 3.3, 0] }], [{ eye: [-4.6, 4.4, 14.6], at: [-1, 1.75, 0] }, { eye: [0.6, 4.2, 15], at: [-1, 1.75, 0] }], [{ eye: [-1, 3.6, 14], at: [1.5, 1.6, 1] }, { eye: [3.4, 3.4, 13.6], at: [1.4, 1.6, 1] }]];
  const model: Model = {
    root, views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }], alive: true,
    update({ p, on, time, dt, light }) {
      const blend = follow(model, eyes, on);
      light.from = [-5, 10, 15]; light.lamp.at = blend((i) => ([[-1, 1.7, 1], [-1.4, 1.7, 0.9], [1.6, 1.9, 2.9]] as V3[])[i]); light.lamp.power = 2 + 3 * on(1);
      const open = ease(p, 0.02, 0.26), a = open * 1.45, c = 0.975 * Math.cos(a);
      panels.forEach((o, i) => { const left = i < 4, k = left ? i : 7 - i, x = 3.9 + 0.5 * open - k * c, back = k % 2 > 0 === left; put(o, left ? -x : x - c, 0.2, 1.76 + (back ? 0.975 * Math.sin(a) : 0), back ? a : -a); });
      // At home
      const stir = time * 2.6, beat = Math.sin(time * 4.4);
      put(cook, -2.92, 0.22, -0.72, -0.75).pose({ armL: [0.72, 0.1, 0.95, 0.5], armR: [0.9 + Math.sin(stir) * 0.07, 0.02 + Math.cos(stir) * 0.07, 0.9, 0.3], head: [0.32, 0, 0.1] });
      put(helper, -3.6, 0.22, -0.68, 1.05).pose({ armL: [0.05, 0.13, 0.2], armR: [0.95 + Math.sin(time * 1.3) * 0.12, 0.05, 0.5 + Math.sin(time * 1.3) * 0.15, 0.1], head: [0.16, 0, 0.1] });
      player.pose(seated({ armL: [0.35, 0.3, 1.5 + beat * 0.08, 0.6], armR: [0.55, 0.35, 1.05, 0.25], head: [0.18 + beat * 0.03, -0.06, -0.15] }));
      diner.pose({ armL: [0.62, 0.08, 0.95, 0.3], armR: [0.8 + 0.1 * Math.sin(time * 1.1), 0.08, 0.6, 0.2], head: [0.05, 0, 0.12] });
      // Everyone who comes for a reason
      const job = built(on(0), dt), post = paid(on(2), dt), near = (t: number) => Math.min(1, t * 9), climb = ease(job, 0.35, 0.95), hit = Math.max(0, Math.sin(time * 5)) ** 3 * climb;
      stroll(lead, toDoor, ease(post), -1.9, 1.26, between({ armR: [0.8 + 0.08 * Math.sin(time * 1.6), 0.05, 0.45], armL: [0.05, 0.15, 0.3], back: [0.1], head: [0.24, 0, -0.1] }, { armL: [0.85, 0.02, 0.5, 0.2], armR: [0.85, 0.02, 0.5, 0.2], head: [0.12] }, ease(post)));
      stroll(messenger, arrive, ease(post), -1.4, -1.88, { armL: [0.85, 0.02, 0.55, 0.3], armR: [0.85, 0.02, 0.55, 0.3], head: [0.06] }, { armL: [0.85, 0.02, 0.55, 0.3], armR: [0.85, 0.02, 0.55, 0.3] }); messenger.scale.setScalar(near(post) + 0.0001);
      parker.scale.setScalar(near(job) + 0.0001); stroll(parker, inFront, ease(job), 1.4, 2.5, { armL: [0.75, 0.02, 1.2, 0.5], armR: [0.7, 0.02, 1.25, 0.5], head: [-0.16 + 0.3 * ease(Math.sin(time * 0.6), -0.3, 0.3), 0, 0.1] });
      const down = ease(job, 0.75, 1);
      carpenter.scale.setScalar(near(job) + 0.0001); stroll(carpenter, toRamp, ease(job, 0, 0.75), 1.4, 2.7, between(poses.stand, { legL: [1.42, 0.05, 1.5], legR: [-0.05, 0.05, 1.5], drop: 0.27, back: [0.16], armR: [1.2, 0.02, 0.35 + 0.05 * Math.sin(time * 9), 0.05], armL: [1.25, 0.1, 0.3, 0.1], head: [0.1] }, down));
      // One rung after another, up to the edge of the roof
      const up = climb * 11, step = Math.sin(up * Math.PI) * clamp((1 - climb) * 9), foot = up * 0.32;
      roofer.scale.setScalar(near(job) + 0.0001); roofer.rotation.set(0, -Math.PI / 2, 0); roofer.position.set(5.68 - foot * Math.sin(LEAN) + (1 - ease(job, 0, 0.35)) * 0.9, foot * Math.cos(LEAN), 0.75);
      roofer.pose({ legL: [0.12 + 0.45 * Math.max(0, step), 0.02, 0.12 + 0.9 * Math.max(0, step)], legR: [0.12 + 0.45 * Math.max(0, -step), 0.02, 0.12 + 0.9 * Math.max(0, -step)], back: [0.16], armL: [1.35 + 0.3 * step, 0.06, 0.35], armR: [1.7 - 0.3 * step, 0.12, 0.85 - hit * 0.6], head: [-0.22] });
      return true;
    },
  };
  const inFront = route([[-6, 0, 3.6], [-4.6, 0, 3.5], [-3.1, 0, 2.95]]), toRamp = route([[-7, 0, 2.3], [-6, 0, 2.1], [-5.15, 0, 1.72]]);
  return model;
}

/** Where someone is at a moment and which way they face there. A number after that means they walk without turning, because they carry something. */
type Stop = [p: number, x: number, y: number, z: number, face: number, carrying?: number];
/** Walks someone from stop to stop. */
export function march(o: Mover, p: number, stops: Stop[], idle: Pose, arms: Pose = {}) {
  let i = 0, far = 0;
  const gap = (k: number) => Math.hypot(stops[k + 1][1] - stops[k][1], stops[k + 1][3] - stops[k][3]);
  while (i < stops.length - 2 && p > stops[i + 1][0]) far += gap(i++);
  const [a, b] = [stops[i], stops[i + 1]], t = ease(p, a[0], b[0]), long = gap(i), go = long > 0.05 ? clamp(Math.min(t, 1 - t) * 9) : 0;
  o.position.set(mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t));
  o.rotation.y = veer(veer(a[4], b[4], b[5] ? t : +(t > 0.5)), Math.atan2(b[1] - a[1], b[3] - a[3]), b[5] ? 0 : go);
  o.pose(between(idle, walking((far + long * t) / STRIDE, b[5] ? 0.6 : 1, arms), go));
}

/* Three women can't climb their stairs anymore. At the new house a crew takes out
   the front steps and sets a ramp down in their place, movers carry in an
   armchair and all three go home. */
function* stairs(): Making {
  const old = still("bn 384 6 310 -390 0 -35|bc 364 464 12 -390 6 -180|bc 12 464 300 -570 6 -35|bc 12 214 300 -210 256 -35|bc 12 250 90 -210 6 -140|bf 344 2 290 -390 6 -35|bf 344 14 190 -390 256 -84|bf 78 14 100 -523 256 61|bj 344 250 3 -390 6 -172|bs 344 200 3 -390 270 -172"
    + "|bo 88 26 150 -506 270 -92 3 112|bw 56 26 26 -506 290 -140 3 112|bt 85 20 104 -506 288 -62 3 112|bo 88 66 8 -506 270 -166 3 112|bi 26 34 3 -450 372 -169|be 30 26 3 -338 376 -169|sn -484 270 8 -484 332 8 12 24.6|sn -486 332 8 -216 332 8|sn -272 28 108 -272 92 108 6 -42 48.4|sn -258 78 108 -486 342 108"
    + "|bw 60 74 4 -520 110 -170|by 50 64 4 -520 115 -168|bw 3 64 4 -520 115 -166|bo 34 44 3 -292 130 -170|bh 24 34 3 -292 135 -168|bo 38 40 32 -372 8 -150|ow 9 14 17 -372 64 -150|on 2 5 16 -372 48 -150",
    ...range(12).map((i) => box(0.195, i * 0.22 + 0.175, 1, INK[i % 2 ? "r" : "b"], [-2.72 - i * 0.19, 0.06, 0.62], 0)), roof([[-6.12, 4.5], [-3.9, 6], [-1.68, 4.5]], 3.4, "n", -0.35), plate([[-5.7, 4.7], [-2.1, 4.7], [-3.9, 5.87]], 0.12, "c", -1.86),
    // The chimney ends inside the slope of the roof, so none of it shows from below.
    plate([[-2.93, 5.28], [-2.47, 4.97], [-2.47, 6.2], [-2.93, 6.2]], 0.46, "b", -0.9));
  yield;
  const house = yield* home(1.75, 2, 3, true, "w", "t", [[5, 0, 100, 160], [-104, 58, 98, 98, 1], [116, 62, 72, 88]], "ba 358 20 238 0 -20 -114|bt 14 98 4 -164 58 2|bt 14 98 4 -44 58 2|bt 14 88 4 67 62 2 2 99|bb 42 95 42 -100 250 -190|bo 96 16 18 -104 36 13|bo 78 16 18 116 40 13|dr 8 -142 56 15 7 12|dg 8 84 60 15 6 11",
    "bh 336 196 3 0 0 -106|bf 336 1.5 104 0 -1 -54|ot 46 46 1 -84 0 -54|be 46 34 3 -104 118 -103|bs 36 24 1 -104 123 -101|bo 40 44 30 128 0 -84|dl 14 128 62 -84 2 6 14|ow 11 18 20 -42 116 -92|oo 2 5 116 -42 0 -92|bb 26 34 3 116 116 -103", () => [], roof([[-1, 1.7], [0.05, 2.24], [1.1, 1.7]], 0.7, "t", 0.32));
  yield;
  // The front steps, and the ramp that takes their place: one unit up for every thirteen along
  const steps = still("bb 104 20 34 0 0 -17|bb 104 10 34 0 0 17|bs 108 3 36 0 18 -17|bs 108 3 36 0 8 18"), ramp = still("sn 8 1 -48 8 76 -48|sn 92 7 -48 92 82 -48|sn 176 13 -48 176 88 -48|sn 260 20 -48 260 95 -48|sn 8 76 -48 260 95 -48|sn 8 44 -48 260 62 -48", plate([[0, 0], [2.6, 0.2], [3.75, 0.2], [3.75, 0]], 0.92, "a"), plate([[0, 0], [0, 0.06], [2.6, 0.27], [3.75, 0.27], [3.75, 0]], 0.05, "n", 0.485), plate([[0, 0], [0, 0.06], [2.6, 0.27], [2.6, 0]], 0.05, "n", -0.485));
  const van = still("bw 155 125 95 -30 26 0|bt 157 20 97 -30 42 0|bt 62 78 90 78 24 0|bj 30 32 92 88 62 0|cn 20 16 -72 20 40 2 134|bn 1 118 86 -108.5 30 0"), armchair_ = still("bt 86 20 66 0 7 2|bt 58 10 56 0 20 5|bt 86 68 18 0 13 -26|bt 17 40 64 -35 9 2 2 70|bk 5 7 5 -33 0 26 2 66|bk 5 7 5 -33 0 -26 2 66|bg 36 30 10 0 31 -12");
  yield;
  const three = yield* each([() => walker(C.pine, WOODS[2], 1, { hair: "curls", tint: "#5a4a40", cut: "dress" }), () => roller(C.teal, WOODS[3], C.navy, 1, { hair: "bun", tint: INK.a }), () => walker(C.navy, C.sand, 1, { hair: "bob", tint: INK.a, legs: INK.z, glasses: true })], (make) => make());
  three[2].add(still("snm 18 0 40 18 60 36|snm 18 0 10 18 60 32|snm 18 60 20 18 60 40|sn -18 60 36 18 60 36|sn -18 28 38 18 28 38|okm 2.4 2.4 3 18 0 40|okm 2.4 2.4 3 18 0 10"));
  yield;
  const crew = yield* each([[INK.q, WOODS[1]], [C.gold, WOODS[4]]], ([top, skin], i) => walker(top, skin, 1, { hair: "cap", shoes: i ? INK.r : C.gold, legs: C.deep }));
  yield;
  const movers = yield* each([[INK.y, C.sand, "short"], [INK.y, WOODS[3], "short"]] as const, ([top, skin, hair], i) => walker(top, skin, 1, { hair, legs: "#3f4650", tint: i ? INK.k : "#8f6234" }));
  const leaf = put(still("bg 96 157 5 48 0 0|bo 66 50 1 48 86 2.6|bo 66 50 1 48 18 2.6|dn 3.5 86 78 5|dn 3.5 86 78 -5"), 3.37, 0.25, -0.16);
  // Along the walk, up the ramp and in at the door
  const way = route([[-1.5, 0.06, 0.55], [-0.4, 0.06, 0.46], [0.66, 0.06, 0.42], [3.28, 0.255, 0.42], [3.74, 0.255, 0.28], [3.92, 0.255, -0.34]]), carried = route([[1.5, 0.05, -2.95], [0, 0.05, -2.95], [-0.86, 0.05, -2.5], [-0.8, 0.05, -1.3], [0, 0.05, 0.1], [0.8, 0.07, 0.42], [3.2, 0.25, 0.42], [3.76, 0.25, 0.2], [3.85, 0.25, -0.35], [3.55, 0.25, -0.72], [2.55, 0.25, -0.74]]), long = carried.getLength();
  yield;
  const root = group([0, 0, 0], floor("bl 1170 24 620 -5 -19 -5|ba 660 2.5 112 118 5 42|dl 19 -555 10 175 5 26|dl 16 520 10 30 3 0 0 26"), put(tree(C.pine, 1.5), 5.3, 0.05, -2.4), old, put(van, 0.66, 0.05, -1.95), ...house.parts.map((o) => put(o, 3.8, 0.25, -0.15)), leaf, steps, ramp, armchair_, ...three, ...crew, ...movers);
  yield;
  return {
    root,
    views: [{ eye: [-6.4, 6.4, 22.6], at: [-0.3, 2.35, 0] }, { eye: [3.4, 5.3, 22.4], at: [-0.25, 2.1, 0] }],
    alive: true,
    update({ p, time, light }) {
      const open = ease(p, 0.44, 0.52);
      light.from = [-9, 13, 13]; light.lamp.at = [3.85, 1.5, 1.1]; light.lamp.power = ease(p, 0.5, 0.9) * 5; house.lit(0.35 + 0.5 * open, light);
      leaf.rotation.y = 1.6 * open;
      // The steps go, then the ramp comes. Each is lifted, carried and set down by two people
      const lift = (a: number, b: number) => 0.3 * clamp(Math.min((p - a) * 40, (b - p) * 40)), out = ease(p, 0.07, 0.23), place = ease(p, 0.38, 0.5), up = lift(0.05, 0.25) / 0.3, high = lift(0.36, 0.52) / 0.3;
      steps.position.set(mix(3.85, 4.2, out), 0.05 + up * 0.3, mix(0.24, 2.1, out)); ramp.position.set(mix(-1, 0.65, place), 0.05 + high * 0.3, mix(2.12, 0.42, place));
      const hold = Math.max(up, high), grip: Pose = { armL: [0.62, 0.05, 0.3], armR: [0.62, 0.05, 0.3], back: [0.2], head: [0.1] }, bent = between(poses.stand, { ...grip, back: [0.42] }, clamp(Math.min(p * 30, (0.54 - p) * 30)) * (p < 0.27 || p > 0.35 ? 1 : 0)), ready = between(bent, grip, hold);
      march(crew[0], p, [[0.07, 4.68, 0.05, 0.24, -1.57], [0.23, 5.03, 0.05, 2.1, -1.57, 1], [0.27, 5.03, 0.05, 2.1, -1.57, 1], [0.35, 3.08, 0.05, 2.12, -1.57], [0.38, 3.08, 0.05, 2.12, -1.57, 1], [0.5, 4.73, 0.05, 0.42, -1.57, 1], [0.53, 4.73, 0.05, 0.42, -1.57, 1], [0.6, 5, 0.05, 0.75, -1.1]], ready, hold ? grip : {});
      march(crew[1], p, [[0.07, 3.02, 0.05, 0.24, 1.57], [0.23, 3.37, 0.05, 2.1, 1.57, 1], [0.255, 3.37, 0.05, 2.1, 1.57, 1], [0.27, 3.3, 0.05, 2.72, -1.57], [0.34, -0.9, 0.05, 2.76, -1.57], [0.355, -1.33, 0.05, 2.12, 1.57], [0.38, -1.33, 0.05, 2.12, 1.57, 1], [0.5, 0.32, 0.05, 0.42, 1.57, 1], [0.52, 0.32, 0.05, 0.42, 1.57, 1], [0.56, 0.7, 0.05, 1.9, 1.5], [0.65, 4.2, 0.05, 2.74, 1.5], [0.7, 5.2, 0.05, 2.2, -1.1]], ready, hold ? grip : {});
      // Two movers with the armchair between them. The one in front walks backwards
      const s = mix(0.62, long - 0.62, ease(p, 0.46, 0.75)), done = ease(p, 0.75, 0.79), load: Pose = { armL: [0.68, 0.04, 0.42], armR: [0.68, 0.04, 0.42], back: [0.08] };
      const spot = (o: Thing, far: number, side: number) => { carried.getPointAt(clamp(far / long), o.position); carried.getTangentAt(clamp(far / long), ahead); o.rotation.y = Math.atan2(ahead.x, ahead.z) + side; };
      spot(armchair_, s, Math.PI / 2); armchair_.position.y += 0.34 * (1 - done);
      movers.forEach((o, i) => { spot(o, s + (i ? -0.66 : 0.66), i ? 0 : Math.PI); o.pose(between(poses.stand, between(load, walking((i ? s : -s) / STRIDE, 0.75, load), during(ease(p, 0.46, 0.75))), 1 - done)); });
      march(movers[1], p, [[0.79, movers[1].position.x, 0.25, movers[1].position.z, movers[1].rotation.y], [0.85, 4.52, 0.25, -0.85, 0]], poses.relaxed, {});
      // At first beside the stairs, at last at their own door. Everyone goes as far along the way as `far`
      three.forEach((o, i) => {
        const far = [1, 0.885, 0.735][i], part = ease(p, 0.57 + i * 0.05, 0.86 + i * 0.045), t = part * far, last = ease(p, 0.84 + i * 0.045, 0.92 + i * 0.045), go = during(part), first = 1 - ease(t, 0, 0.16), look: Pose["head"] = [-0.34 * first + Math.sin(time * 1.3) * 0.02, 0, 0];
        way.getPointAt(t, o.position); way.getTangentAt(t, ahead);
        o.position.x += first * [0.62, 0, -0.65][i]; o.position.z += first * [-0.5, 0.05, 0.9][i];
        const along = Math.atan2(ahead.x, ahead.z), hands: Pose = i ? { armL: [0.5, 0.04, 0.5], armR: [0.5, 0.04, 0.5] } : {};
        if (i === 1) { o.rotation.y = veer(veer(Math.PI, along - UP, 1 - first), -UP, last); o.roll(t * 6, go); if (!go) o.pose({ ...pushing(0, 0), head: look }); }
        else { o.rotation.y = veer(veer(-1.6, along, 1 - first), i ? 0.55 : -0.35, last); o.pose(between({ ...poses[i ? "stand" : "relaxed"], ...hands, head: look }, walking(t * 6 / STRIDE, 0.8, hands), go)); }
      });
      return true;
    },
  };
}

/* One neighborhood at night, seen from farther and farther away. The first four
   homes stand in the middle. Windows come on in every home that Nestidd owns, 900
   in all, and a few neighbors stay dark. */
function* homes(): Making {
  const totals = [4, 65, 750, 900], S = 0.085, DEEP = 0.78, warm = new THREE.Color(), dim = new THREE.Color("#3c5266"), hue = new THREE.Color();
  // Streets run side by side and bend a little. `u` is along a street and `v` across
  const bend = (u: number, v: number): P2 => [u + 0.3 * (1 - Math.cos(v * 0.6)), v + 0.35 * (1 - Math.cos(u * 0.5))], lean = (u: number) => -Math.atan(0.175 * Math.sin(u * 0.5));
  const street = (k: number) => k * DEEP + 0.25, rows = range(19).map((i) => i - 9), parks = [[0, 0.62, 1], [3.4, -2.48, 0.95], [-3.1, 2.98, 1.1], [-2.6, -3.3, 0.8], [2.7, 3.7, 0.8]], away = (u: number, v: number) => parks.some(([a, b, r]) => Math.hypot(u - a, (v - b) * 2.4) < r);
  let ours = 0;
  const all = rows.flatMap((k) => [1, -1].flatMap((side) => range(56).map((i) => {
    // Eight houses, then a side street
    const u = (i - 27.5) * 0.3 + (Math.floor(i / 8) - 3) * 0.32, first = !k && side > 0 && Math.abs(u) < 0.5, v = street(k) - side * (first ? 0.25 : 0.17), [x, z] = bend(u, v);
    return { x, z, u, v, first, turn: lean(u) + (side > 0 ? 0 : Math.PI), far: Math.hypot(x, z) };
  }))).filter(({ u, v, first }) => first || !(away(u, v) || (Math.abs(u) < 0.7 && v < 0 && v > -0.5))).sort((a, b) => (+b.first - +a.first) || a.far - b.far)
    .map((h, i) => { const n = h.first || noise(i, 3) > 0.07 ? ours++ : -1, born = n < 0 ? 0 : totals.findIndex((t) => n < t); return { ...h, n, wait: born ? born - 0.55 + ((n - totals[born - 1]) / (totals[born] - totals[born - 1])) * 0.4 : n < 0 ? 9 : -1 }; });
  const reach = totals.map((t, i) => all.find((h) => h.n === t - 1)!.far + [0.37, 0.3, 0.25, 0.25][i]), list = all.filter((h) => h.n < 900 && h.far < reach[3] - 0.12);
  yield;
  // Two kinds of ordinary houses, each a few faces: a gable to the street and one along it
  const quad = (w: number, h: number, x: number, y: number, z: number, ink: string, back = 0) => turn(solid(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), INK[ink], [x, y, z]), back * Math.PI);
  const kinds = [
    shapeOf("", plate([[-1, 0], [1, 0], [1, 1.15], [0, 2], [-1, 1.15]], 1.7, "w", -0.85), plate([[-1.2, 1.02], [0, 2.05], [1.2, 1.02], [1.2, 1.18], [0, 2.22], [-1.2, 1.18]], 1.95, "a", -0.85), cuts("bk 26 90 26 50 130 -110|bo 50 12 40 0 0 14"), quad(0.42, 0.85, 0, 0.1, 0.01, "n")),
    shapeOf("", turn(plate([[0, 0], [1.7, 0], [1.7, 1.2], [0.85, 1.85], [0, 1.2]], 2.2, "w"), UP), roof([[-0.2, 1.05], [0.85, 1.92], [1.9, 1.05]], 2.45, "a", 0, true), cuts("bk 26 80 26 -60 135 -70|bw 80 6 50 45 98 24|bw 6 98 6 10 0 44 2 70|bo 90 12 50 45 0 24"), quad(0.42, 0.85, 0.45, 0.1, 0.01, "n")),
  ].map((g) => g.scale(0.1, 0.1, 0.1));
  yield;
  const windows = [shapeOf("", quad(0.44, 0.44, -0.62, 0.48, 0.02, "w"), quad(0.44, 0.44, 0.62, 0.48, 0.02, "w"), quad(0.36, 0.36, 0, 1.25, 0.02, "w"), quad(0.5, 0.44, 0.3, 0.5, -1.72, "w", 1)), shapeOf("", quad(0.6, 0.46, -0.45, 0.48, 0.02, "w"), quad(0.2, 0.4, 0.92, 0.5, 0.02, "w"), quad(0.6, 0.44, -0.3, 0.5, -1.72, "w", 1))].map((g) => g.scale(0.1, 0.1, 0.1));
  const split = [0, 1].map((kind) => list.map((h, i) => ({ ...h, i })).filter(({ i, first }) => !first && +(noise(i, 4) > 0.5) === kind)), PAINT = ["#e9dcc0", INK.b, INK.j, INK.h, "#9fc0cf", INK.f];
  const houses = split.map((s, k) => many(kinds[k], s.length, () => C.paper)), panes = split.map((s, k) => many(windows[k], s.length, () => C.paper));
  yield;
  // Roads with sidewalks, side streets, trees and ponds
  const roads = [...rows.flatMap((k) => range(64).map((i) => { const u = (i - 31.5) * 0.26, [x, z] = bend(u, street(k)); return { x, z, turn: lean(u), long: 0.29 }; })), ...range(6).flatMap((k) => range(56).map((i) => { const u = (k - 2.5) * 2.72, v = (i - 27.5) * 0.28, [x, z] = bend(u, v), [X, Z] = bend(u, v + 0.1); return { x, z, turn: Math.atan2(X - x, Z - z) - UP, long: 0.31 }; }))].filter(({ x, z }) => Math.hypot(x, z) < reach[3] - 0.12).map((o) => ({ ...o, far: Math.hypot(o.x, o.z) })).sort((a, b) => a.far - b.far);
  const strip = new THREE.PlaneGeometry(1, 1).rotateX(-UP), walks = many(strip, roads.length, "#7f93a0"), tar = many(strip, roads.length, "#2b4159"), dashes = many(strip, roads.length, "#c9b98a");
  const spots = [...parks.flatMap(([a, b, r], k) => range(k ? 12 : 14).map((i) => { const t = i * 2.4 + k, q = Math.sqrt((i + 2) / 14) * r * 0.95; return [a + Math.cos(t) * q, b + Math.sin(t) * q * 0.26 + 0.02, 1]; })), ...rows.flatMap((k) => range(26).map((i) => [(i - 12.5) * 0.52 + noise(i, k + 40) * 0.3, street(k) - DEEP / 2 + (noise(i, k + 60) - 0.5) * 0.05, noise(i, k + 80) - 0.35])), ...range(5).map((i) => [(i - 2) * 0.3 + 0.06, -0.42, 1.1])].filter(([u, v, s]) => s > 0.1 && (Math.abs(u) > 0.85 || v < 0 || v > 0.82)).map(([u, v, s], i) => { const [x, z] = bend(u, v); return { x, z, size: 0.75 + Math.min(s, 1) * 0.5 + noise(i, 9) * 0.2, far: Math.hypot(x, z) }; }).filter((t) => t.far < reach[3] - 0.15).sort((a, b) => a.far - b.far);
  const trees = many(shapeOf("ok 0.7 1 9 0 0 0", solid(gem(0.062, 1).scale(1, 1.25, 1), "#ffffff", [0, 0.125, 0])), spots.length, (i) => ["#2f7a63", "#3a8a6c", "#28695f"][i % 3]), ponds = many(new THREE.CircleGeometry(1, 36).rotateX(-UP), parks.length, "#5f9fc0"), land = solid(new THREE.CylinderGeometry(1, 0.985, 0.14, 96).translate(0, -0.07, 0), "#27665a");
  yield;
  const first: Home[] = [];
  for (const make of FOUR) { first.push(yield* make()); yield; }
  const own = list.filter((h) => h.first).sort((a, b) => a.u - b.u), shine = glows(900), park = still("ba 940 1 46 0 0 222|ba 50 1 60 0 0 175|bl 100 18 26 -273 0 175|bl 100 18 26 273 0 175|di 9 -315 22 175 5 18|dg 9 -306 18 184 5 18|di 9 235 22 175 5 18|dw 9 244 18 184 5 18", put(bench(), -1.3, 0, 1.75), put(bench(), 1.3, 0, 1.75), put(lamppost(), -3.3, 0, 1.78), put(lamppost(), 3.3, 0, 1.78), put(tree(C.pine, 0.95), -6.2, 0, 2.2), put(tree(C.pine, 1.1), 6.3, 0, 2.4)), world = group([0, 0, 0], size(put(park, 0, 0.004, street(0)), S), land, walks, tar, dashes, ponds, ...houses, ...panes, trees, ...first.map(({ parts }, i) => { const g = put(group([0, 0, 0], ...parts), own[i].x, 0.004, own[i].z, own[i].turn); return size(g, S); }), shine);
  for (const o of [walks, tar, dashes, ponds, ...panes]) o.castShadow = false;
  yield;
  let last = -1, was = -1;
  const model: Model = {
    root: group([0, 0, 0], enter(world, "ground")), views: views([0, 0, 0], [0, 0, 0], 0), alive: true,
    update({ step, p, time, light }) {
      // The land shrinks while the eye keeps its distance, so the way in from another scene stays calm
      const i = Math.min(Math.floor(step), 2), out = ease(step - i, 0, 0.62), edge = mix(reach[i], reach[i + 1], out), big = mix(5.7, 6.3, ease(step)) / edge, a = p * 0.5 - 0.3 + step * 0.05, high = mix(0.44, 0.8, ease(step, 0, 1.4)), night = ease(p, 0, 0.45);
      world.scale.setScalar(big); model.views[0] = model.views[1] = { eye: [Math.sin(a) * Math.cos(high) * 24, Math.sin(high) * 24, Math.cos(a) * Math.cos(high) * 24], at: [0, mix(0.5, 0, ease(step)), 0] };
      light.sun = mix(0.7, 0.5, night); light.sky = mix(0.8, 0.72, night); light.warm = light.cool = "#b9ccff"; light.from = [-8, 13, 9];
      first.forEach((h) => { h.lit(night, light); h.parts[2].visible = step < 1.4; });
      shine.power(0.92 + 0.08 * Math.sin(time * 0.8));
      if (step === last && night === was) return false;
      const lit = (h: (typeof list)[number]) => (h.n < 0 ? 0 : clamp(night * 2.2 - 0.1 - h.far / 8) * ease(step, h.wait, h.wait + 0.16));
      split.forEach((s, k) => {
        s.forEach((h, j) => { if (h.far > edge) return; const on = lit(h), glow = 0.12 + on * 3.6; houses[k].setColorAt(j, hue.set(PAINT[h.i * 7 % PAINT.length]).lerp(dim, 0.72 * (1 - on))); panes[k].setColorAt(j, warm.setRGB(glow, 0.15 + on * 2.3, 0.2 + on * 0.8)); });
        houses[k].instanceColor!.needsUpdate = panes[k].instanceColor!.needsUpdate = true;
      });
      list.forEach((h) => { if (h.n >= 0 && (h.far < edge || step !== last)) shine.set(h.n, h.x + Math.sin(h.turn) * 0.05, h.first ? 0.12 : 0.07, h.z + Math.cos(h.turn) * 0.05, h.far > edge ? 0 : lit(h) * (h.first ? 0.3 : 0.6), h.first ? 0.3 : 0.28); });
      was = night;
      if (step === last) return false;
      last = step;
      // Things stand up where the land has just reached. What would sit on the rim waits for the next year
      const up = (far: number, rim = 0.2) => (far < reach[i] - rim ? 1 : far < reach[i + 1] - rim ? ease(edge - Math.max(far, reach[i]), rim * 0.4, rim) : 0);
      land.scale.set(edge, 2 / big, edge);
      split.forEach((s, k) => { for (const m of [houses[k], panes[k]]) { m.place((o, j) => { const { x, z, turn, far, i: n } = s[j], t = up(far); o.position.set(x, 0.004, z); o.rotation.y = turn; o.scale.set(1, t * (0.92 + noise(n, 6) * 0.3), 1).multiplyScalar(t ? 1 : 0); }); m.count = s.filter((h) => h.far < edge).length; } });
      for (const [m, w, y] of [[walks, 0.23, 0.002], [tar, 0.14, 0.006], [dashes, 0.008, 0.009]] as const) { m.place((o, j) => { const { x, z, turn, long, far } = roads[j]; o.position.set(x, y, z); o.rotation.y = turn; o.scale.set(m === dashes ? 0.09 : long, 1, w).multiplyScalar(up(far, 0.12)); }); m.count = roads.filter((r) => r.far < edge).length; }
      trees.place((o, j) => { const { x, z, size: s, far } = spots[j]; o.position.set(x, 0, z); o.rotation.y = j; o.scale.setScalar(s * up(far)); }); trees.count = spots.filter((t) => t.far < edge).length;
      ponds.place((o, j) => { const [u, v, r] = parks[j], [x, z] = bend(u, v); o.position.set(x, 0.004, z); o.rotation.y = lean(u); o.scale.set(r * 0.42, 1, r * 0.13).multiplyScalar(up(Math.hypot(x, z), j ? 0.5 : 0.16)); });
      return true;
    },
  };
  return model;
}

/* Behind a group home. Everything grows, someone in a wheelchair picks tomatoes at
   a bed of the right height, someone waters and a crate goes to the table. */
function* garden(): Making {
  const Y = 0.05, SOIL = 0.62, leaves = (n: number, r: number, y: number, up: number, inks = "lx", step = 2.3) => range(n).map((i) => { const l = solid(gem(r, 0), INK[inks[i % inks.length]], [0, 0, r]); l.scale.set(0.9, 0.22, 1.2); return turn(group([0, y + i * up, 0], l), i * step, up ? 0 : (i % 3) * -0.2); });
  // What grows: its size, its height and its places, then its shape and its colors
  const row = (n: number, x: number, z: number, w: number) => range(n).map((i): P2 => [x + (i + 0.5 - n / 2) * w / n, z]);
  const crops = yield* each([
    () => [1.05, SOIL, [...row(5, -4.2, 2.95, 1.9), ...row(5, -4.1, 2.5, 1.9)], leaves(10, 0.14, 0.02, 0.006, "xl")],
    () => [1.5, SOIL, [...row(6, -3.65, -0.03, 2.5), ...row(6, -3.5, -0.48, 2.5)], [cuts("ol 1.5 2 32 0 0 0|dg 5 0 34 0"), ...leaves(3, 0.08, 0.1, 0.06), ...leaves(7, 0.08, 0.33, 0, "ww", 0.9)]],
    () => [0.95, SOIL, [...row(5, -0.2, -0.05, 2.4), ...row(5, -0.2, -0.5, 2.4)], [cuts("oo 1.2 1.2 90 3 0 0|dr 7 11 20 8 3 0 25|dr 7 -12 34 6 3 0 20|dr 7 4 40 -13 2 0 30"), ...leaves(10, 0.12, 0.1, 0.075)]],
    () => [1.05, Y, [[-5, -2.95], [-3.1, -3.05], [-1.2, -2.95], [0.1, -3.05], [5.2, -1.35]], [cuts("ol 3 4 150 0 0 0"), ...leaves(6, 0.16, 0.3, 0.2), turn(group([0, 1.5, 0.05], cuts("dk 14 0 2 0"), ...leaves(11, 0.16, 0, 0, "gg", 0.571)), 0, 1.2)]],
    () => [1.1, Y + 0.2, [[3.8, -1.12], [4.35, -1.2], [4.85, -1.08]], [cuts("ok 2 4 14 0 26 0|dq 16 -12 17 0 3 12|dq 16 0 17 -10 2 0 0 20"), ...leaves(6, 0.17, 0.05, 0.02)]],
    () => [1.1, SOIL, [...row(5, -2.3, 2.95, 1.5), ...row(5, -2.2, 2.5, 1.5)], range(7).map((i) => { const l = solid(gem(0.1, 0), INK["lxp"[i % 3]], [0, 0.27, 0]); l.scale.set(0.75, 1.15, 0.2); return turn(group([0, 0, 0], cuts("or 1.6 1 24 0 0 0"), l), i * 0.9, i ? 0.5 : 0); })],
  ] as (() => [number, number, P2[], Thing[]])[], (crop, k) => { const [s, y, at, parts] = crop(); return { s, y, at, m: many(shapeOf("", ...parts), at.length, (i) => (k === 1 ? INK["gqwi"[i % 4]] : "#ffffff")) }; });
  // Water leaves the can in thin streaks
  const water = many(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 5), 36, "#7fc0d8");
  water.castShadow = false;
  const bed = (x: number, z: number, w: number) => `|bo ${w} 17 112 ${x} 5 ${z} 3 0 19|bk ${w - 12} 1 100 ${x} 61 ${z}|bf 10 60 10 ${x - w / 2} 5 ${z - 53} 2 0 0 106|bf 10 60 10 ${x + w / 2} 5 ${z - 53} 2 0 0 106`;
  yield;
  // One smooth path from the door past every bed to the table
  const yard = floor("bl 1130 24 760 0 -19 0|ba 756 2.5 150 -164 4 115|ba 340 2.5 280 380 4 135|ba 122 2.5 175 271 4 -92" + bed(-360, -25, 270) + bed(-20, -25, 260) + bed(-330, 272, 370)
    + "|bo 196 20 74 436 5 -112|bk 186 1 64 436 25 -112|bh 20 88 5 -550 5 -362 31 20|bo 612 7 4 -249 55 -357|bo 612 7 4 -249 24 -357|ow 3.5 4.5 185 -480 5 -215 2 320|bn 320 1.5 1.5 -320 184 -215|bw 74 92 1.5 -424 92 -215|bg 46 58 1.5 -352 126 -215|bt 24 74 1.5 -200 110 -215 2 11", put(plate([[-0.18, 0], [0.18, 0], [0.18, 0.38], [0.34, 0.28], [0.42, 0.42], [0.16, 0.6], [-0.16, 0.6], [-0.42, 0.42], [-0.34, 0.28], [-0.18, 0.38]], 0.015, "i"), -2.72, 1.24, -2.158));
  yield;
  const house = yield* home(2.15, 2.05, 3.15, true, "w", "n", [[-20, 0, 98, 164], [-138, 80, 84, 88], [120, 76, 116, 90, 1]], "bn 440 5 4 0 -1 6|bt 14 88 4 -188 80 2 2 99|bt 14 90 4 54 76 2 2 132|dg 12 -20 188 10|oo 30 26 68 -188 0 34|ok 31 31 4 -188 14 34 3 0 22|ok 31 31 3 -188 67 34|bw 7 128 7 -206 68 9|bb 42 100 42 110 262 -170",
    "bh 416 200 3 0 0 -106|bf 416 1.5 104 0 -1 -54|be 128 58 34 122 0 -84|bw 132 4 38 122 58 -83|bj 44 24 1 122 110 -104|bo 118 3 18 122 148 -96|br 8 13 8 80 151 -96 3 13|bt 8 11 8 126 151 -96 3 13|og 9 12 14 100 62 -80|dr 7 138 70 -78 3 9|oo 2.5 2.5 60 -138 0 -60|bo 74 4 56 -138 58 -60|ot 8 6 14 -150 62 -58|dl 10 -150 84 -58|oo 2 6 26 -138 160 -60|ow 10 17 18 -138 146 -60|bt 38 28 3 -138 116 -103", () => []);
  yield;
  const leaf = put(still("bt 92 160 5 -46 0 0|bj 62 62 1 -46 84 3|bo 62 50 1 -46 18 3|dn 3.5 -82 78 5"), 3.19, Y, -1.64, 1.75);
  const table_ = put(still("bw 200 6 86 0 45 0|bo 7 45 7 -90 0 -34 2 180|bo 7 45 7 -90 0 34 2 180|bo 60 5 30 28 27 -72|bo 4 27 4 4 0 -72 2 48|bo 60 30 4 28 36 -89|oj 17 10 11 34 51 6|dx 5 26 63 6 4 5 0 2|ob 5 4 13 76 51 -14|dw 6 74 68 -14 2 5 3 3|dg 5 79 66 -12|bh 26 2 18 -4 51 14|dr 6 -8 55 14 2 9"), 4.42, Y + 0.025, 1.4);
  const crate = still("bo 52 4 34 0 0 0|bo 52 9 3 0 4 -15.5 2 0 11|bo 52 9 3 0 4 15.5 2 0 11|bo 3 20 34 -24.5 4 0 2 49|dr 7 -15 20 4 3 12 1|dq 8 -12 21 -7 2 22|dx 8 1 22 -8|sq -18 26 11 8 23 11|sx -18 26 11 -28 32 12");
  yield;
  const picker = put(roller(C.gold, WOODS[3], C.navy, 1, { hair: "bob" }), 0.25, Y + 0.025, 0.86);
  picker.add(put(still("ow 17 11 9 0 0 0|dr 6.5 -7 9 0 3 7|dr 6.5 -3 10 -7 2 7|dr 6 0 14 2"), 0.24, 0.5, 0));
  yield;
  const waterer = put(walker(C.teal, WOODS[1], 1, { hair: "wrap", tint: INK.b, legs: INK.z }), -1.12, Y, 2.72, -UP);
  waterer.add(put(still("oj 11 12 20 0 0 0|sj 0 5 9 0 22 34|oj 5 2.5 4 0 21 34|se 0 20 -10 0 31 -2|se 0 31 -2 0 21 9"), 0, 0.56, 0.44));
  yield;
  const carrier = walker(C.navy, WOODS[4], 1, { hair: "curls", legs: "#6d6350" });
  yield;
  const sorter = put(sitter(INK.b, C.sand, 1, { hair: "short", glasses: true, tint: INK.a, pose: { armL: [0.75, 0.06, 0.8, 0.3], armR: [0.85, 0.06, 0.6, 0.3], head: [0.3, 0, -0.1] } }), 4.7, Y + 0.025, 0.7);
  const root = group([0, 0, 0], yard, ...house.parts.map((o) => put(o, 2.92, Y, -1.72)), leaf, put(tree(C.pine, 1.5), -0.9, Y, -3.1), ...crops.map((c) => c.m), water, table_, crate, picker, waterer, carrier, sorter);
  yield;
  const way = route([[-4.6, Y + 0.025, 1.5], [-2.6, Y + 0.025, 1.58], [-0.4, Y + 0.025, 1.68], [1.2, Y + 0.025, 1.62], [3, Y + 0.025, 1.4]]), long = way.getLength();
  return {
    root,
    views: [{ eye: [-7, 7.6, 20.5], at: [0, 0.9, 0] }, { eye: [3.6, 6.9, 22.4], at: [-0.1, 0.9, 0] }],
    alive: true,
    update({ p, time, light }) {
      // The sun moves on and the sunflowers follow it
      const sun = ease(p) * 1.3 - 0.95, rise = (x: number, i: number) => mix(0.3, 1, ease(p + 0.12 - (x + 6) * 0.008 - noise(i) * 0.05, 0, 0.5));
      light.from = [Math.sin(sun) * 15, 13, Math.cos(sun) * 13]; house.lit(0.5, light);
      crops.forEach(({ m, s, y, at }, k) => m.place((o, i) => { const [x, z] = at[i]; o.position.set(x, y, z); o.rotation.set(0, k === 3 ? sun * 0.8 : i * 1.9, Math.sin(time * 1.3 + x * 1.7) * 0.035); o.scale.setScalar(s * rise(x, i) * (0.9 + noise(i) * 0.25)); }));
      // A tomato from the plant beside the wheelchair, then one into the bowl
      const reach = ease(Math.sin(time * 0.9), -0.5, 0.5), tend = Math.sin(time * 0.7) * 0.12;
      picker.pose({ ...pushing(0, 0), armL: [mix(0.8, 1.05, reach), mix(0.05, 0.75, reach), mix(1.1, 0.25, reach), mix(0.5, 0, reach)], armR: [0.55, 0.1, 0.9, 0.35], back: [0.05, 0.06 * reach, 0.2 * reach], head: [0.16, 0, mix(0.1, 0.6, reach)] });
      waterer.rotation.y = -UP + tend; waterer.pose({ armL: [0.85, 0.02, 0.35, 0.3], armR: [0.6, 0.04, 0.75, 0.35], back: [0.06], head: [0.24] });
      water.place((o, i) => { const f = (time * 1.4 + i / 36) % 1, a = -UP + tend + (noise(i, 3) - 0.5) * 0.35, far = 0.82 + (0.16 + noise(i, 2) * 0.3) * f; o.position.set(-1.12 + Math.sin(a) * far, 0.86 + 0.06 * f - 0.3 * f * f, 2.72 + Math.cos(a) * far); o.rotation.set(0, 0, -0.9 + f * 0.6); o.scale.setScalar(during(f)); });
      // The crate rides between two hands until it stands on the table
      const go = ease(p, 0.28, 0.72), down = ease(p, 0.72, 0.78), free = ease(p, 0.79, 0.86), t = go * 0.999, hold: Pose = { armL: [0.72, 0.1, 0.62, 0.12], armR: [0.72, 0.1, 0.62, 0.12] };
      way.getPointAt(t, carrier.position); way.getTangentAt(t, ahead); carrier.rotation.y = Math.atan2(ahead.x, ahead.z); carrier.position.x -= free * 0.16;
      carrier.pose(between({ ...between(poses.stand, { ...poses.stand, ...hold }, 1 - free), back: [0.12 * down * (1 - free)], head: [0.12, 0, 0.25 * free] }, walking(go * long / STRIDE, 0.8, hold), during(go)));
      const [cx, , cz] = way.getPointAt(1).toArray(), f = 0.43;
      crate.position.set(mix(carrier.position.x + ahead.x * f, cx + f + 0.14, down), mix(Y + 0.54, Y + 0.535, down), mix(carrier.position.z + ahead.z * f, cz, down)); crate.rotation.y = carrier.rotation.y * (1 - down);
      return true;
    },
  };
}
export const models: Models = { four, lease, stairs, homes, garden };
