import * as THREE from "three";
import { C, each, WOODS, armchair, beam, box, car, clamp, crowdShapes, cut, ease, enter, fuse, gem, glows, group, house, lamppost, many, mix, noise, paint, polygon, range, rod, roller, size, solid, tree, turn, walker, type Backdrop, type Hair, type Light, type Making, type Model, type Models, type PoseName, type V3 } from "./kit";

type P2 = [number, number];
type Thing = THREE.Object3D;
/** Swells from 0 to 1 at the start of a move and fades at its end. */
const during = (t: number) => clamp(Math.min(t, 1 - t) * 9);
const views = (from: V3, to: V3, high: number): Model["views"] => [{ eye: from, at: [-0.1, high, 0] }, { eye: to, at: [-0.1, high, 0] }];
/** One letter for every color. */
const INK: Record<string, string> = { n: C.navy, t: C.teal, g: C.gold, h: C.honey, s: C.sand, p: C.pine };
for (const ink of "w#fffdf6 b#b5674a o#a8763b k#5b4027 l#5f8f63 r#c4552d c#efe6d2 f#c9955a e#3f7f78 a#cfc9b8 j#a8d3c7 q#dd7f2e x#8fbf6a y#7fb0dd i#efb0a8".split(" ")) INK[ink[0]] = ink.slice(1);
const put = <T extends Thing>(o: T, x: number, y: number, z: number, y_ = 0) => { o.position.set(x, y, z); o.rotation.y = y_; return o; };
/** A cut list. Every piece names its shape and its color, then its sizes and its
    place in hundredths, then how often it repeats and how far apart. b is a box,
    o a rod, c a disc that faces you, d a dot, s a stick between two points and p
    a person with a pose, hair and skin. A third letter adds the mirror image. */
const cuts = (list: string): THREE.Group => group([0, 0, 0], ...(list ? list.split("|") : []).flatMap((line) => {
  const [[kind, ink, twin], ...rest] = line.split(" "), color = INK[ink], v = rest.map((n) => +n / 100), [a, b, c] = v, [x, y, z, n = 0.01, dx = 0, dy = 0, dz = 0] = v.slice(kind === "d" ? 1 : kind === "c" ? 2 : 3);
  return range(Math.round(n * 100)).flatMap((i) => (twin === "m" ? [1, -1] : [1]).map((m) => {
    const p: V3 = [m * (x + i * dx), y + i * dy, z + i * dz];
    if (kind === "b") return box(a, b, c, color, p, 0);
    if (kind === "o") return rod(a, b, c, color, p);
    if (kind === "c") return turn(rod(a, a, b, color, p), 0, Math.PI / 2);
    if (kind === "d") return solid(gem(a, 1), color, p);
    if (kind === "p") {
      const s = crowdShapes(twin ? "stand" : "sit", { pose: rest[0] as PoseName, hair: rest[1] as Hair });
      return size(group(p, cuts(`bk 2 3 2 -5 ${twin ? 122 : 97} 14 2 10`), solid(s.top, color), solid(s.legs, C.navy), solid(s.skin, WOODS[+rest[2]]), solid(s.hair, INK.k)), 0.92);
    }
    const from: V3 = [m * (a + i * dx), b + i * dy, c + i * dz], way = new THREE.Vector3(...p).sub(new THREE.Vector3(...from)), s = rod(0.02, 0.02, way.length(), color, from, 6);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
    return s;
  }));
}));
const still = (list: string, ...more: Thing[]) => fuse(group([0, 0, 0], cuts(list), ...more));
const shapeOf = (list: string, ...more: Thing[]) => (still(list, ...more).children[0] as THREE.Mesh).geometry;
/** Ground unrolls before anything stands on it. */
const floor = (...parts: Parameters<typeof still>) => enter(still(...parts), "ground");
/** Things that glow. `lit` goes from 0, dark, to 1. A lamp stays as bright when night falls, so it needs the light around it. */
function lantern(list: string, ...more: Thing[]) {
  const m = new THREE.Mesh(shapeOf(list, ...more), paint("#ffffff", { vertexColors: true }));
  return Object.assign(m, { lit(t: number, { sun, sky }: Light) { const k = 1.7 / (0.49 * sky + 0.4 * sun); m.material.color.setRGB(mix(0.5, k, t), mix(0.5, k * 0.7, t), mix(0.5, k * 0.3, t)); } });
}
/** The sun or the moon. */
const disc = () => enter(lantern("cw 100 6 0 0 0|cs 125 4 0 0 -6"), "grow");
const plate = (points: P2[], d: number, ink: string, z = 0) => cut(polygon(points), d, INK[ink], [0, 0, z], 0);
/** A roof from its slope, with its ridge towards the viewer or along the street. */
const roof = (slope: P2[], long: number, ink: string, z = 0, side = false) => turn(plate([...slope, ...slope.slice().reverse().map(([x, y]): P2 => [x, y - 0.13])], long, ink, z), side ? Math.PI / 2 : 0);
/** A house with real rooms behind the holes in its front, given in hundredths.
    Its roof peaks at the front, or over the street side with `side`. What is inside glows. */
function* home(w: number, h: number, peak: number, side: boolean, wall: string, top: string, holes: number[][], outside: string, inside: string, ...more: Thing[]): Generator<void, { shell: THREE.Object3D; room: ReturnType<typeof lantern> }> {
  const edge: P2[] = [[-w, 0], [w, 0], [w, h], ...(peak && !side ? [[0, peak] as P2] : []), [-w, h]];
  const front = cut((s) => { polygon(edge)(s); s.holes.push(...holes.map(([x, y, a, b]) => new THREE.Path([[-a, 0], [-a, b], [a, b], [a, 0]].map(([u, v]) => new THREE.Vector2(x + u / 2, y + v).divideScalar(100))))); }, 0.1, INK[wall], [0, 0, -0.05], 0);
  const cap = !peak ? [] : side ? [turn(plate([[0, h], [2.3, h], [1.15, peak]], w * 2, wall), Math.PI / 2), roof([[-0.4, h - 0.14], [1.15, peak + 0.2], [2.6, h - 0.14]], w * 2 + 0.3, top, 0, true)] : [roof([[-w - 0.24, h - 0.17], [0, peak + 0.2], [w + 0.24, h - 0.17]], 2.72, top, -1.05)];
  // Every hole gets a frame and every window gets a sill and bars
  const frames = holes.map(([x, y, a, b]) => `|bw 6 ${b} 6 ${x - a / 2 - 3} ${y} 2 2 ${a + 6}|bw ${a + 12} 6 6 ${x} ${y + b} 2` + (y > 40 ? `|bw ${a + 18} 5 12 ${x} ${y - 5} 4|bw 2.5 ${b} 2 ${x} ${y} -3|bw ${a} 2.5 2 ${x} ${y + b * 0.55} -3` : "")).join("");
  yield;
  const shell = still(`${outside}|b${wall}m 8 ${h * 100} 62 ${w * 100 - 4} 0 -40${frames}`, front, plate(edge, 1.6, wall, -1.5), ...cap, ...more);
  yield;
  return { shell, room: lantern(inside) };
}

/* Four different houses on a crescent. Dusk falls, everyone gets home and the
   lights come on one house at a time. */
function* four(): Making {
  const on = (a: number, r: number, y = 0.2): V3 => [r * Math.sin(a), y, 15 - r * Math.cos(a)], lot = (a: number, r: number, ...parts: Thing[]) => turn(group(on(a, r), ...parts), -a), A = [-0.285, -0.097, 0.088, 0.275];
  const ring = (from: number, to: number, h: number, ink: string, y = 0.2) => turn(put(plate([from, to].flatMap((r, k) => range(17).map((i): P2 => { const t = (k ? 0.377 : -0.377) * (1 - i / 8); return [r * Math.sin(t), r * Math.cos(t) - 15]; })), h, ink), 0, y + h / 2, 0), 0, -Math.PI / 2);
  const homes: { shell: THREE.Object3D; room: ReturnType<typeof lantern> }[] = [];
  for (const make of [
    () => home(1.15, 3.5, 0, false, "b", "n", [[-66, 30, 50, 146], [40, 80, 86, 82], [-56, 225, 50, 78], [50, 225, 50, 78]], "bn 250 20 250 0 348 -108|bw 246 13 20 0 335 8|bw 8 14 12 -105 322 6 7 35|bb 34 60 34 75 360 -150|bn 50 146 6 -66 30 -4|dg 3 -48 95 1|bs 80 30 42 -66 0 21|bo 70 20 20 40 50 12|dr 8 13 74 13 6 11",
      "bh 210 330 3 0 30 -66|bo 210 4 60 0 196 -38|pp read bun 2 30 42 -42|pg wave curls 4 52 202 -50"),
    () => home(1.38, 2.05, 3, true, "j", "e", [[72, 30, 62, 132], [-62, 82, 112, 80]], "bo 284 30 98 0 0 50|bw 11 145 11 -132 30 92 2 127|bw 11 145 11 132 30 92|bw 120 5 5 -69 82 92|bw 3 50 3 -120 32 92 9 13|bo 98 30 62 93 0 131|on 2 2 56 -115 3 158 4 53 9|sn -120 58 158 47 86 158|sn 47 86 158 140 86 158|bg 72 4 22 -72 55 30|bg 72 28 4 -72 60 19",
      "bh 260 190 3 0 20 -66|bo 260 4 62 0 26 -36|bo 90 5 30 -62 86 -34|pts talk short 3 -95 28 -42|pbs wave bob 0 -30 28 -46|pgs show long 2 90 28 -45", roof([[-1.14, 1.82], [0.2, 2.26]], 3.06, "e", 0, true), plate([[-1.35, 0], [0.45, 0], [0.45, 0.3]], 0.62, "o", 1.31)),
    () => home(1.08, 3.25, 4.7, false, "h", "n", [[60, 30, 50, 124], [-42, 78, 74, 88], [-50, 220, 50, 82], [50, 220, 50, 82], [0, 350, 36, 44]], "bn 104 10 34 -42 180 14|bn 13 82 4 -88 220 2 2 76|bn 13 82 4 12 220 2 2 76|bb 32 110 32 72 370 -150|bp 50 124 6 60 30 -3|dg 3 44 86 3|bn 86 8 50 62 174 22|bs 76 30 24 62 0 12|bs 76 15 24 62 0 34|bo 74 18 20 -42 48 12|dr 8 -69 70 13 6 11",
      "bh 200 300 3 0 25 -66|bh 60 60 3 0 342 -30|bo 200 4 60 0 196 -38|pt clap bun 1 -42 50 -44|pt read short 4 55 202 -50"),
    () => home(1.32, 1.95, 2.64, true, "c", "o", [[-68, 62, 102, 86]], "bt 15 86 4 -134 62 2 2 132|bt 46 136 5 20 6 0|bw 76 130 5 88 4 1|ba 70 2 3 88 40 3 3 0 30|dl 12 -115 8 16 5 25",
      "bh 250 180 3 0 10 -66|pw relaxed short 3 -92 42 -42|pp cheer curls 1 -45 42 -42")]) { homes.push(yield* make()); yield; }
  yield;
  const lamps = [-0.19, 0.222].map((a) => on(a, 12.94, 2.62)), moon = size(disc(), 0.6), cones = lamps.map((b) => beam(b, [b[0], 0.28, b[2]], 1.05)), shine = glows(16);
  const ground = floor("", ring(10.2, 17.7, 0.2, "p", 0), ring(12.95, 13.75, 0.05, "a"), ring(10.95, 12.95, 0.012, "n"), ...range(8).map((i) => lot(-0.33 + i * 0.094, 11.95, cuts("bs 55 1 7 0 1 0"))), ...range(26).map((i) => lot(-0.365 + i * 0.029, 10.5, cuts(`d${i % 3 ? "p" : "e"} ${i % 9 > 5 ? 8 : 13 + noise(i) * 10} 0 4 0`))));
  yield;
  const auto = size(car(C.gold), 0.82);
  yield;
  const leaf = put(still("bg 60 128 5 30 0 0|dn 3 52 62 5"), 0.41, 0.31, 0.05);
  yield;
  const guest = roller(C.teal, C.sand, C.paper, 0.9, { hair: "bun" }), way = new THREE.CatmullRomCurve3([[-3.1, 0.03, 2.32], [-2.2, 0.03, 2.08], [-1.35, 0, 1.33], [-0.4, 0.15, 1.31], [0.45, 0.3, 1.31], [0.86, 0.3, 1.1], [0.76, 0.3, 0.45]].map((p) => new THREE.Vector3(...p))), at = new THREE.Vector3();
  yield;
  const root = group([0, 0, 0], ground, ...[-0.193, -0.006, 0.182, 0.37].map((a, i) => lot(a, 16.8, tree(i % 2 ? INK.b : C.pine, 1.9 - i * 0.12))), moon, ...cones, ...lamps.map(([x, , z]) => put(lamppost(2.5), x, 0.2, z)), shine, auto, ...homes.map(({ shell, room }, i) => lot(A[i], 15, shell, room, ...(i === 1 ? [leaf, guest] : []))));
  yield;
  return {
    root,
    views: views([-7, 7, 23], [3, 6, 24], 2.7),
    alive: true,
    update({ p, time, light }) {
      const dusk = ease(p, 0, 0.55), go = ease(p, 0.04, 0.44), lit = (i: number) => ease(p, 0.05 + i * 0.17, 0.12 + i * 0.17), t = ease(p, 0.02, 0.6), a = mix(-0.31, 0.334, ease(t, 0, 0.9)), into = ease(t, 0.6);
      light.sun = mix(0.7, 0.2, dusk); light.sky = mix(0.8, 0.62, dusk); light.warm = p > 0.4 ? "#b9ccff" : "#ffa873"; light.from = [-11, 12, 9]; light.lamp.at = [-0.5, 1.7, 0.7]; light.lamp.power = lit(1) * 5;
      homes.forEach(({ room }, i) => room.lit(lit(i), light)); cones.forEach((c, i) => { c.power(lit(0)); shine.set(i, ...lamps[i], lit(0), 0.7); });
      moon.position.set(mix(-3.4, 1.9, dusk), mix(3.4, 7.3, dusk), -4.4); moon.lit(0.9, light); put(auto, ...on(a, mix(12.4, 14.3, into), 0.212), into * 1.57 - a);
      way.getPointAt(go, guest.position); way.getTangentAt(go, at); guest.rotation.set(0, Math.atan2(-at.z, at.x), Math.asin(at.y), "YXZ"); guest.roll(go * 5, during(go)); leaf.rotation.y = -2.7 * ease(p, 0.26, 0.38);
      for (let i = 2; i < 16; i++) shine.set(i, (noise(i, 2) - 0.5) * 12, 4.6 + noise(i, 5) * 5, -5, dusk * (0.55 + 0.45 * Math.sin(time * noise(i) + i)), 0.16);
      return p < 0.7;
    },
  };
}

/** Drains the color of shapes to pale paper and back in a wave from the upper left. */
function tones(...shapes: Thing[]) {
  const all = shapes.flatMap((o) => o.getObjectsByProperty("isMesh", true) as THREE.Mesh[]).map((m) => { const { position, color } = m.geometry.attributes; return { position, color, full: color.array.slice() }; });
  let last = -1;
  return (t: number) => {
    if (t !== last) for (const { position: p, color: c, full } of all) {
      for (let i = 0; i < p.count; i++) {
        const u = clamp((t * 1.4 - clamp((p.getX(i) + 10 - p.getY(i) * 0.7) / 14.5)) / 0.4), [r, g, b] = [0, 1, 2].map((k) => full[i * 3 + k]), l = 0.5 + 0.42 * Math.sqrt(0.3 * r + 0.6 * g + 0.1 * b);
        c.setXYZ(i, mix(l * 0.86, r, u), mix(l * 0.97, g, u), mix(l * 0.92, b, u));
      }
      c.needsUpdate = true;
    }
    last = t;
  };
}
/* A doll's house. Its front folds away like a paper screen, and each choice
   sends the color through the parts that one group looks after. */
function* lease(): Making {
  const bed = (x: number, ink: string, top: string) => `b${ink} 95 26 170 ${x} 251 -50|b${ink} 97 75 8 ${x} 245 -136|bw 88 12 162 ${x} 276 -50|bw 60 14 34 ${x} 286 -108|b${top} 97 14 98 ${x} 276 -14|`;
  const rooms = cuts("bn 810 20 350 0 0 0|bc 780 450 10 0 20 -160|bcm 12 450 320 384 20 0|bf 780 13 320 0 232 0|bn 780 18 320 0 456 0|bf 750 2 310 0 20 0|bc 10 210 130 -95 245 -90|bc 10 210 130 150 245 -90|bc 10 210 100 -15 20 -105|bh 274 214 4 -239 245 -150|be 219 214 4 267 245 -150|bs 355 210 4 -198 20 -150|bb 385 210 4 184 20 -150|ds 3.5 10 78 -148 10 38|ds 3.5 10 154 -148 10 38");
  yield;
  // The roll-in shower, then the roof and the ramp
  const shell = still("bj 235 214 4 27 245 -150|bt 1.4 170 2 -78 245 -147.6 11 22|bt 234 1.4 2 27 255 -147.6 8 0 22|bt 234 1.4 290 27 245 0|bw 234 1 1.5 27 246 -110 6 0 0 45|sn 138 275 -110 138 420 -110|sn 138 420 -110 95 427 -100|on 5 17 10 92 415 -100|sn 30 317 -140 125 317 -140|bw 50 10 36 -60 313 -128|cn 20 2 -60 393 -145|cw 42 5 0 550 153|ct 33 5 0 550 155|bw 3 66 5 0 517 159|bw 66 3 5 0 549 159|bb 60 150 60 200 560 -70|bs 72 12 72 200 700 -70|bo 84 46 80 112 600 -55|sn 415 98 36 602 78 36 2 0 0 98|on 2 2 80 418 12 36 4 60 -6|on 2 2 80 418 12 134 4 60 -6",
    rooms, roof([[-4.45, 4.42], [0, 6.85], [4.45, 4.42]], 3.66, "n", -0.12), plate([[-3.85, 4.72], [3.85, 4.72], [0, 6.66]], 3.1, "c"), plate([[0, 0], [2.15, 0], [0, 0.22]], 1.06, "g", 0.85).translateX(4.04));
  yield;
  // The people at home and everything they use
  const people = yield* each([() => cuts("pps carry bun 1 142 22 -55|pps carry curls 3 -235 22 -5"), () => turn(cuts("pn talk bob 2 -35 24 102"), Math.PI / 2), () => turn(cuts("pt point short 4 35 24 -288"), -Math.PI / 2), () => turn(cuts("pb talk curls 0 229 258 -128|ch 15 7 229 305 -105|ch 11 7 246 310 -105|cn 5 2 234 305 -100|bk 60 4.5 3 279 303 -98"), -0.55)], (make) => make());
  yield;
  const life = still(bed(-295, "o", "t") + bed(318, "n", "g") + "og 20 15 10 142 90 -20|og 6 6 14 -345 164 -138 6 20|bo 40 42 36 -210 245 -120|og 8 14 16 -210 295 -120|ot 62 62 2 -190 245 45|ob 14 10 30 185 245 -120|dl 14 180 285 -120 2 9 12|bh 175 6 86 195 68 35|oo 3 3 46 115 22 0 2 160|oo 3 3 46 115 22 70 2 160|bo 5 80 40 80 22 35 2 230|bo 30 27 30 98 22 35 2 194|ow 13 9 2 142 74 35 2 106|dr 7 190 78 26 2 9 0 7|og 8 26 20 195 176 30|bb 36 48 3 220 355 -146|be 220 62 55 -260 22 -118|bw 230 6 62 -260 84 -116|bj 72 162 60 -68 22 -115|bo 130 4 20 -295 160 -138|bf 175 60 62 -215 22 62|bh 38 44 2 -280 30 94 4 43|bw 190 6 74 -215 82 62|ob 24 22 26 -245 90 60", ...people);
  yield;
  const roofer = put(walker(C.gold, WOODS[2], 1, { hair: "cap" }), 1.28, 6.46, -0.55, 1.22);
  yield;
  const bather = put(roller(C.sand, WOODS[3], C.navy, 0.98), -2, 2.466, 0.45);
  yield;
  roofer.hands.L.add(still("bo 3 3 32 0 -2 12|bn 7 17 7 0 -8 27"));
  // The front, eight panels that fold like a screen. Each is drawn from its left edge.
  const glass = (y: number) => `|bw 64 115 3 48.7 ${y} 3|bt 52 105 3 48.7 ${y + 5} 4|be 13 111 2 8.7 ${y + 2} 3 2 80|bw 2.5 105 3 48.7 ${y + 5} 4.6|bw 52 2.5 3 48.7 ${y + 57} 4.6`;
  const panels = yield* each(range(8), (i) => still("bc 97.5 437 5 48.7 0 0|ba 97.5 1.4 2 48.7 14 2.2 21 0 20" + (i % 5 === 1 ? "" : glass(272)) + (i === 3 ? "|bw 78 172 3 48.7 0 3|bn 64 164 3 48.7 0 4.4|dg 3.5 72 82 7" : [1, 4, 6].includes(i) ? "" : glass(62))));
  const money = still("bn 115 95 95 -505 0 320|bg 126 12 107 -505 95 320|bn 72 3 10 -505 106 320|cg 20 3 -505 48 367.5"), coins = many(shapeOf("cg 21 5 0 0 0"), 11, "#ffffff");
  coins.castShadow = false;
  const A = tones(shell, roofer, ...panels), B = tones(life, bather), M = tones(money, coins);
  const root = group([-0.2, 0, 0], still("oj 580 580 2 0 -3 0|dl 19 430 8 -10 7 26"), put(tree(C.pine, 1.9), 5.3, 0, -1.9), ...[shell, ...panels].map((o) => enter(o, "stands", 0.1)), life, roofer, bather, money, coins);
  yield;
  return {
    root,
    views: views([-7, 7, 23], [3, 6, 24], 3.4),
    alive: true,
    update({ p, on, time, light }) {
      light.from = [-5, 10, 15]; light.lamp.at = [1.6, 1.5, 0.7]; light.lamp.power = 2;
      A(on(0)); B(1 - on(0)); M(on(2));
      const open = ease(p, 0.02, 0.26), a = open * 1.45, c = 0.975 * Math.cos(a), t = ease(p, 0.2, 0.6);
      panels.forEach((o, i) => { const left = i < 4, k = left ? i : 7 - i, x = 3.9 + (4 * c + 0.03) * open - k * c, back = k % 2 > 0 === left; put(o, left ? -x : x - c, 0.2, 1.76 + (back ? 0.975 * Math.sin(a) : 0), back ? a : -a); });
      bather.position.x = -2 + t * 2.4; bather.roll(t * 2.4, during(t));
      roofer.pose({ armL: [1 + Math.sin(time * 3) * 0.12, 0.05, 0.4], armR: [1.2, 0.12, 0.2] });
      coins.place((o, i) => { const f = (time * 0.13 + i / 11) % 1; o.position.set(mix(-5.05, -1.3, f), 1.2 + Math.sin(f * Math.PI) * 1.7, mix(3.2, 0.55, f ** 3)); o.rotation.y = time * 2.4 + i; o.scale.setScalar(on(2) * open * during(f)); });
      return p < 0.66 || Math.floor(time * 12) % 2 === 0;
    },
  };
}

/* The stairs come apart. Every step sheds its boards, which fly over the three
   women and lie down as a level path to a home without stairs. */
function* stairs(): Making {
  const old = still("bn 480 6 310 -355 0 -35|bc 460 510 12 -355 6 -180|bc 12 510 300 -579 6 -35|bc 12 260 300 -131 260 -35|bc 12 254 90 -131 6 -140|bf 440 2 290 -355 6 -35|bf 440 14 190 -355 256 -84|bf 100 14 100 -523 256 61|bj 440 250 3 -355 6 -173.5|bb 46 110 46 -235 560 -90|bo 100 26 150 -500 270 -90 3 140|bw 60 26 30 -500 290 -136 3 140|bt 96 20 100 -500 290 -60 3 140|bo 100 70 8 -500 270 -164 3 140|sn -433 270 6 -433 330 6 12 25|sn -435 330 6 -141 330 6|sn -185 27 108 -185 91 108 6 -45 44|sn -170 78 108 -435 336 108",
    ...range(12).map((i) => box(0.23, i * 0.22 + 0.175, 1, INK[i % 2 ? "r" : "b"], [-1.86 - i * 0.225, 0.06, 0.62], 0)), roof([[-6.25, 4.98], [-3.55, 6.75], [-0.85, 4.98]], 3.4, "n", -0.35), plate([[-5.8, 5.13], [-1.3, 5.13], [-3.55, 6.6]], 0.12, "c", -1.8));
  yield;
  const { shell, room } = yield* home(1.75, 2, 3, true, "w", "t", [[5, 3, 98, 158], [-112, 62, 80, 86], [116, 62, 72, 86]], "bw 8 168 8 -84 0 58 2 178|bb 42 95 42 -100 250 -190|bt 14 86 4 -166 62 2 2 107|bt 14 86 4 67 62 2 2 99|bo 90 16 18 -112 40 13 2 228|dr 8 -148 60 15 7 12|dg 8 84 60 15 6 11",
    "bh 340 200 3 0 5 -66|bf 340 2 62 0 0 -36|bb 60 85 40 110 4 -48|dl 9 -120 62 -52 2 10", roof([[-1, 1.7], [0.05, 2.24], [1.1, 1.7]], 0.7, "t", 0.32));
  yield;
  // Boards, boxes, a van and a walking frame
  const path = (t: number) => { const a = 0.35 + t * 2.79, [x, z] = [Math.cos(a), Math.sin(a)]; return [1.25 - 2.6 * x, 0.35 + 1.95 * z, Math.atan2(-1.95 * x, 2.6 * z)]; };
  const boards = many(new THREE.BoxGeometry(0.262, 0.045, 1.1), 24, () => INK.b), boxes = many(shapeOf("bf 44 34 36 0 0 0|bs 8 35 37 0 0 0"), 5, "#ffffff"), van = still("bw 155 125 95 -30 26 0|bt 157 20 97 -30 42 0|bt 62 78 90 78 24 0|bj 30 32 92 88 62 0|cn 20 16 -72 20 40 2 134");
  const three = yield* each([() => roller(C.teal, WOODS[3], C.navy, 1.02, { hair: "bun", tint: INK.a }), () => walker(C.navy, C.sand, 1.02, { hair: "bob", tint: INK.a, cut: "coat" }), () => walker(C.pine, WOODS[2], 1.02, { hair: "curls", cut: "dress" })], (make) => make());
  yield;
  const greeter = put(walker(C.gold, WOODS[4], 1.08, { pose: "wave" }), 5.1, 0.05, 1, -0.75);
  three[1].add(put(still("snm 17 0 17 17 62 10|snm 17 0 -17 17 62 -10|snm 17 62 13 17 62 -14"), 0, 0, 0.34));
  const leaf = put(still("bg 98 155 5 49 0 0|dn 3.5 86 75 5"), 3.36, 0.08, -0.11), sun = disc(), brick = new THREE.Color(INK.b), pale = new THREE.Color(C.paper), tint = new THREE.Color();
  yield;
  const root = group([-0.1, 0, 0], floor("bf 1170 24 620 -5 -19 25|dl 20 -555 10 170 5 26"), put(tree(C.pine, 1.45), 5.3, 0.05, -2.3), put(armchair(C.teal), -2.5, 0.08, -1.3), old, boards, boxes, van, ...[shell, room].map((o) => put(o, 3.8, 0.05, -0.15)), leaf, ...three, greeter, sun);
  yield;
  return {
    root,
    views: views([-7, 7, 23], [3, 6, 24], 2.8),
    alive: true,
    update({ p, time, light }) {
      const open = ease(p, 0.48, 0.66);
      light.from = [-9, 13, 13]; light.lamp.at = [3.85, 1.5, 1.1]; light.lamp.power = open * 6;
      sun.position.set(3.1, mix(1.6, 5.1, ease(p)), -3.6); sun.lit(1, light); room.lit(0.4 + 0.6 * open, light);
      boards.place((o, i) => {
        // Up over everyone's heads, across and down
        const t = clamp((p - 0.06 - i * 0.0085) / 0.15), over = ease(t, 0.2, 0.85), n = i >> 1, y = n * 0.22 + 0.258, [x, z, way] = path((i + 0.4) / 24), high = 1.92 + (i % 3) * 0.14;
        o.position.set(mix(-1.86 - n * 0.225, x, over), mix(mix(y, high, ease(t, 0, y > high ? 0.8 : 0.38)), 0.075, ease(t, 0.62)) + Math.sin(t * Math.PI) * 0.25, mix(0.62, z, over));
        o.rotation.set(0, way * over, ease(t) * Math.PI * 2, "YXZ"); boards.setColorAt(i, tint.lerpColors(brick, pale, t));
      });
      boards.instanceColor!.needsUpdate = true;
      three.forEach((o, i) => {
        // Beside the stairs at first and beside the door at last
        const t = ease(p, 0.27 + i * 0.05, 0.63 + i * 0.05), [x, z, way] = path(t), go = during(t), a = 1 - ease(t, 0, 0.3), b = ease(t, 0.72), arm: V3 = [0.42, 0.06, 0.55];
        o.position.set(x + (i ? 0.35 - i * 0.92 : 0.62) * a - i * 0.88 * b, 0.05 + 0.05 * clamp(t * 12) * (1 - b * (i ? 1 : 0.4)), z + (i ? 1 : -1.1) * a + (i ? 0.6 : -0.25) * b);
        o.rotation.y = i ? mix(mix(way + Math.PI / 2, -1.8, a), 2.4, b) : mix(mix(way, -Math.PI, a), Math.PI / 2, b);
        if (i) o.walk(t * 7, go * 0.8, { ...(i < 2 && { armL: arm, armR: arm }), head: [-0.33 * a] }); else o.roll(t * 7, go);
      });
      van.position.set(mix(0.2, 1.15, ease(p, 0.3, 0.52)), 0.05, -1.4);
      // The boxes hop over to the new house
      boxes.place((o, i) => { const t = ease(p, 0.36 + i * 0.05, 0.5 + i * 0.05); o.position.set((i % 2) * 0.46 + mix(-1.05, 1.42, t), 0.05 + (i >> 1) * 0.35 + Math.sin(t * Math.PI) * 1.4, mix(-0.75, 0.1, t)); o.rotation.y = t * 3.14 + i * 0.1; });
      leaf.rotation.y = 1.5 * ease(p, 0.42, 0.56);
      return p < 0.74 || Math.floor(time * 10) % 2 === 0;
    },
  };
}

/* 900 homes, each one drawn, on the pieces of a map at night. The first four
   stay gold and the rest spread out from them in a wave. */
function* homes(): Making {
  const totals = [4, 65, 750, 900], R = 1.22, H = 0.12, far = [4.3, 12, 25, 25.6], warm = new THREE.Color();
  const tiles = range(49).map((i): P2 => { const r = Math.floor(i / 7) - 3; return [((i % 7) - 3 + r / 2) * R * 1.732, r * R * 1.5]; }).filter(([x, z]) => Math.hypot(x, z) < R * 4.9).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  // Two rows stand back to back, then comes a street. The middle belongs to the first four.
  const list = tiles.flatMap(([x, z], k) => (k ? range(72) : range(4)).flatMap((i) => {
    const r = Math.floor(i / 9), u = k ? ((i % 9) - 4) * 0.3 : (i % 2) * 0.8 - 0.4, w = k ? (r - 3.5) * 0.27 + (r >> 1) * 0.16 - 0.14 : i > 1 ? 0.3 : -0.36, a = (k * Math.PI) / 3, X = x + u * Math.cos(a) + w * Math.sin(a), Z = z - u * Math.sin(a) + w * Math.cos(a);
    return Math.max(Math.abs(u), Math.abs(u) / 2 + Math.abs(w) * 0.866) < R * 0.866 - 0.14 ? [{ x: X, z: Z, k, turn: k ? a + (r % 2 ? 0 : Math.PI) : 0.5 - (i % 2), far: k && Math.hypot(X, Z) }] : [];
  })).sort((a, b) => a.far - b.far).slice(0, 900).map((h, n) => { const born = totals.findIndex((t) => n < t), from = totals[born - 1]; return { ...h, born, wait: born ? born - 0.6 + ((n - from) / (totals[born] - from)) * 0.42 : -1 }; });
  const opens = tiles.map((_, k) => list.find((h) => h.k === k)!.wait - 0.12), hex = (r: number, h: number, ink: (i: number) => string) => many(new THREE.CylinderGeometry(r, r, h, 6).translate(0, h / 2, 0), 31, ink), land = hex(R - 0.045, H, (i) => ["#1f6358", "#1d5566"][i % 2]), street = hex(R + 0.02, H - 0.05, () => "#ffb552");
  yield;
  const small = many(shapeOf("bn 3 9 1 0 0 9", plate([[-0.1, 0], [0.1, 0], [0.1, 0.13], [-0.1, 0.13]], 0.18, "w"), plate([[-0.12, 0.125], [0.12, 0.125], [0, 0.24]], 0.21, "a")), 896, (i) => (i > 745 ? "#fff0c4" : INK["tjsyb"[i * 7 % 11 % 5]]));
  yield;
  const first = many(((yield* home(1, 1.4, 2.3, false, "s", "g", [[0, 5, 40, 90], [-62, 50, 50, 60], [62, 50, 50, 60]], "bn 40 90 6 0 5 -4|bb 24 80 24 60 150 -90|bg 40 4 90 0 0 50|bwm 9 26 4 40 0 90 4 20|pts wave bob 3 75 0 60", "bn 1 1 1 0 0 0")).shell.children[0] as THREE.Mesh).geometry.scale(0.1, 0.1, 0.1).translate(0, 0, 0.075), 4, "#ffffff");
  yield;
  const pane = many(shapeOf("bwm 5 6 18.6 5.8 5 0|bw 5 5 .4 0 14.5 9"), 900, () => C.paper), shine = glows(900), world = group([0, 0, 0], street, land, small, first, pane, shine);
  for (const o of [street, land, small, pane]) o.castShadow = false;
  let last = -1, was = -1;
  const model: Model = {
    root: group([0, 0, 0], enter(world, "ground")), views: views([0, 0, 0], [0, 0, 0], 0), alive: true,
    update({ step, p, time, light }) {
      // The map shrinks while the eye keeps its distance, so the way in from another model stays calm
      const i = Math.min(Math.floor(step), 2), big = 25 / mix(far[i], far[i + 1], ease(step - i, 0, 0.6)), a = p * 0.7 - 0.5 + step * 0.12, night = ease(p, 0, 0.5);
      world.scale.setScalar(big); model.views[0] = model.views[1] = { eye: [Math.sin(a) * 18.5, 16.4, Math.cos(a) * 18.5], at: [0, -0.3, 0] };
      light.sun = 0.5; light.sky = 0.66; light.warm = light.cool = "#b9ccff"; light.from = [-8, 15, 6]; light.lamp.at = [0, big * 0.8, 0]; light.lamp.power = big * 2.4;
      shine.power(0.9 + 0.1 * Math.sin(time * 0.8));
      if (step === last && p === was) return false;
      const up = (n: number) => ease(step, list[n].wait, list[n].wait + 0.16);
      list.forEach(({ x, z, born, far }, n) => { const on = clamp(night * 2.4 - 0.2 - far / 7), k = night * on * 3; pane.setColorAt(n, warm.setRGB(0.1 + k, 0.1 + k * 0.7, 0.1 + k * 0.3)); shine.set(n, x, H + (born ? 0.13 : 0.3), z, on * up(n) * (born ? 0.6 : 0.3), born ? 0.34 : 0.5 + 0.7 / big); });
      pane.instanceColor!.needsUpdate = true; was = p;
      if (step === last) return false;
      last = step;
      for (const m of [land, street]) m.place((o, n) => { const s = ease(step, opens[n], opens[n] + 0.2); o.position.set(tiles[n][0], (s - 1) * 0.6, tiles[n][1]); o.scale.setScalar(s); });
      for (const [m, from] of [[small, 4], [first, 0], [pane, 0]] as const) m.place((o, i) => { const { x, z, turn, born } = list[i + from], s = up(i + from), w = born ? 1 : 1.5; o.position.set(x, H, z); o.rotation.y = turn; o.scale.set(w, s * w * (born ? 0.9 + noise(i + from, 6) * 0.4 : 1), w).multiplyScalar(Math.min(1, s * 9)); });
      return true;
    },
  };
  return model;
}

/* A season goes by in raised beds behind a house. Everything grows from a seed
   while three people water it, pick it and carry the harvest to a table. */
function* garden(): Making {
  const Y = 0.2, leaves = (n: number, r: number, y: number, up: number, inks = "lx", step = 2.3) => range(n).map((i) => { const l = solid(gem(r, 0), INK[inks[i % 2]], [0, 0, r]); l.scale.set(0.9, 0.22, 1.2); return turn(group([0, y + i * up, 0], l), i * step, up ? 0 : (i % 3) * -0.2); });
  // What grows: its size, its height and its places, then its shape and its colors
  const row = (n: number, x: number, z: number, w: number) => range(n).map((i): P2 => [x + (i + 0.5 - n / 2) * w / n, z]);
  const crops = yield* each([
    () => [1.1, 0.76, [...row(8, -3.2, 2.95, 3.9), ...row(8, -3, 2.5, 3.9)], leaves(9, 0.13, 0.03, 0)],
    () => [1.5, 0.76, [...row(8, -3.3, 0.8, 3.8), ...row(8, -3.1, 0.35, 3.8)], [cuts("ol 1.5 2 32 0 0 0|dg 5 0 34 0"), ...leaves(3, 0.08, 0.1, 0.06), ...leaves(7, 0.08, 0.33, 0, "ww", 0.9)]],
    () => [1, 0.94, [...row(4, 1.25, 0.9, 2), ...row(4, 1.25, 0.48, 2)], [cuts("oo 1.2 1.2 90 3 0 0|dr 7 11 20 8 3 0 25|dr 7 -12 34 6 3 0 20|dr 7 4 40 -13 2 0 30"), ...leaves(10, 0.12, 0.1, 0.075)]],
    () => [1.05, Y, [[4.1, -1.15], [4.8, -1.35], [5.4, -1.1], [0.4, -1.3], [-2.3, -3]], [cuts("ol 3 4 150 0 0 0"), ...leaves(6, 0.16, 0.3, 0.2), turn(group([0, 1.5, 0.05], cuts("dk 14 0 2 0"), ...leaves(11, 0.16, 0, 0, "gg", 0.571)), 0, 1.2)]],
    () => [1.3, 0.76, [[3.9, 0.15], [4.6, -0.2], [5.2, 0.15]], [cuts("ok 2 4 14 0 26 0|dq 16 -12 17 0 3 12|dq 16 0 17 -10 2 0 0 20"), ...leaves(6, 0.17, 0.05, 0.02)]],
  ] as (() => [number, number, P2[], Thing[]])[], (crop, k) => { const [s, y, at, parts] = crop(); return { s, y, at, m: many(shapeOf("", ...parts), at.length, (i) => (k === 1 ? INK["gqwi"[i % 4]] : "#ffffff")) }; });
  const drops = many(gem(0.034, 0), 26, C.mint);
  drops.castShadow = false;
  const bed = (x: number, z: number, w: number) => `|bo ${w} 17 116 ${x} 20 ${z} 3 0 19|bk ${w - 12} 1 104 ${x} 76 ${z}|bf 10 62 10 ${x - w / 2} 20 ${z - 55} 2 0 0 110|bf 10 62 10 ${x + w / 2} 20 ${z - 55} 2 0 0 110`;
  yield;
  const yard = floor("bl 1150 20 820 0 0 -5" + bed(-320, 275, 420) + bed(-330, 55, 410) + bed(460, -10, 210) + "|bo 230 32 110 125 64 70|bk 218 1 98 125 96 70|bf 10 46 10 26 20 25 2 198|bf 10 46 10 26 20 115 2 198|bh 20 88 5 -540 20 -360 19 30|bo 590 7 4 -255 70 -356|bs 80 3 80 297 20 -95 4 0 0 82|bs 80 3 80 215 20 200 5 -82|bw 190 6 100 405 76 275|bo 8 58 8 320 20 235 2 170|bo 8 58 8 320 20 315 2 170"
    // A scarecrow and the washing
    + "|oo 3 3 150 -525 20 -55|bo 120 5 5 -525 122 -55|bb 44 52 22 -525 88 -55|ds 15 -525 156 -55|oh 25 25 2 -525 164 -55|oh 10 13 15 -525 165 -55|ow 3.5 4.5 180 -175 20 -255 2 270|bn 270 1.5 1.5 -40 196 -255|bw 62 80 1.5 -132 116 -255|bg 50 60 1.5 -58 136 -255|bt 50 86 1.5 5 110 -255");
  yield;
  const feast = put(still("og 8 10 24 -30 0 -25|bf 40 13 17 13 0 20|ot 20 13 13 45 0 -20|dr 7 38 14 -20 3 9"), 4.05, 0.82, 2.75);
  const picker = put(roller(C.gold, WOODS[3], C.navy, 1.08, { hair: "bob" }), -0.5, Y, 0.7);
  yield;
  const waterer = put(walker(C.teal, WOODS[1], 1.12, { hair: "wrap", tint: INK.b }), -0.5, Y, 2.95, -Math.PI / 2);
  yield;
  const carrier = walker(C.navy, WOODS[4], 1.12, { hair: "curls" });
  picker.add(put(cuts("ob 20 15 10 0 0 0|dr 7 -8 12 0 3 8"), 0.36, 0.56, 0)); waterer.add(put(still("oj 12 13 22 0 0 0|sj 0 6 10 0 24 36|dg 5 0 24 36"), 0, 0.68, 0.55)); carrier.add(put(still("bo 50 16 28 0 0 0|dq 7 -16 17 -6 2 22"), 0, 0.76, 0.38));
  yield;
  const root = group([0, 0, 0], yard, put(house({ wall: C.paper, roof: C.navy }, 1.95), 2.85, Y, -2.6), put(tree(C.pine, 1.5), 5.1, Y, -3), ...crops.map((c) => c.m), drops, feast, picker, waterer, carrier);
  yield;
  return {
    root,
    views: views([-8, 9, 22], [5, 8, 23], 1.3),
    alive: true,
    update({ p, time, light }) {
      // The sun crosses the garden once and the sunflowers follow it
      const sun = ease(p) * 1.9 - 1.25, rise = (x: number, i: number) => ease(p + 0.2 - (x + 6) * 0.01 - noise(i) * 0.06, 0, 0.58), reach = Math.max(0, Math.sin(time)), go = ease(p, 0.34, 0.66);
      light.from = [Math.sin(sun) * 15, 13, Math.cos(sun) * 13];
      crops.forEach(({ m, s, y, at }, k) => m.place((o, i) => { const [x, z] = at[i]; o.position.set(x, y, z); o.rotation.set(0, k === 3 ? sun * 0.8 : i * 1.9, Math.sin(time * 1.3 + x * 1.7) * 0.045); o.scale.setScalar(s * Math.max(0.06, rise(x, i)) * (0.9 + noise(i) * 0.25)); }));
      picker.pose({ armL: [1.2 - reach * 0.5, 0.2, 0.4 + reach * 0.6], armR: [0.5, 0.15, 0.8], head: [reach * 0.3] }); waterer.pose({ armL: [0.9, 0.05, 0.4, 0.35], armR: [0.95, 0.05, 0.45, 0.35], head: [0.22] });
      drops.place((o, i) => { const f = (time * 1.15 + i / 26) % 1; o.position.set(-1.5 - (0.35 + noise(i, 2) * 0.75) * f, 1.2 + 0.12 * f - 0.6 * f * f, 2.95 + (noise(i, 3) - 0.5) * f * 0.5); o.scale.setScalar(during(f)); });
      put(carrier, mix(0.7, 2.62, go), 0.23, mix(2.05, 2.75, ease(go, 0.4)), Math.PI / 2).walk(go * 2.1, during(go), { armL: [0.95, 0.04, 0.75], armR: [0.95, 0.04, 0.75] });
      feast.scale.setScalar(ease(p, 0.5, 0.66) + 0.001);
      return p < 0.78 || Math.floor(time * 10) % 2 === 0;
    },
  };
}

export const models: Models = { four, lease, stairs, homes, garden };
export const backdrop: Backdrop = { key: "four", p: 1, pick: 0, view: { eye: [0.7, 5.2, 21], at: [1.5, 0.1, 0] } };
