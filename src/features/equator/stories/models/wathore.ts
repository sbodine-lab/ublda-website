import * as THREE from "three";
import { C, armchair, beam, between, box, clamp, cut, each, ease, enter, fuse, gem, glows, group, join, many, mix, noise, paint, person, poses, range, rod, roller, seated, sheet, sign, size, solid, turn, walker, walking, wood, STRIDE, type Color, type Light, type Look, type Making, type Models, type Mover, type Pose, type V3, type View } from "./kit";
import { rossHall } from "./ross";

const PI = Math.PI, BRICK = "#b5674a", OAK = "#a8763b", BARK = "#5b4027", TYRE = "#12283a", LEAF = "#5b8f5c", STONE = "#e4d8c2", CONCRETE = "#cfcabd", STEEL = "#e9ece8";
const cube = (w: number, h: number, d: number, color: Color, at?: V3) => box(w, h, d, color, at, 0);
/** Pieces that never move, in one drawing. */
const still = (at: V3, ...parts: THREE.Object3D[]) => fuse(group(at, ...parts));
const lump = (r: number, color: Color, x: number, y: number, z: number) => solid(gem(r, 2), color, [x, y, z]);
/** Plants that can be fused with the rest, unlike the ones in the kit. */
const shrub = (s: number, at: V3, color = LEAF) => size(group(at, ...[[0.27, 0, 0.2, 0], [0.2, 0.24, 0.15, 0.04], [0.19, -0.23, 0.14, 0.03]].map(([r, x, y, z]) => solid(gem(r, s < 0.8 ? 1 : 2), color, [x, y, z]))), s);
const oak = (s: number, at: V3, color = "#4f8557") => size(group(at, rod(0.045, 0.08, 0.9, BARK), lump(0.44, color, 0, 1.16, 0), lump(0.34, color, 0.22, 1.5, 0.05), lump(0.31, color, -0.24, 1.42, -0.05)), s);
/** Low ground with round corners. */
const ground = (w: number, d: number, color: string) => turn(cut((s) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, y], i) => s.absarc(x * (w / 2 - 1.2), y * (d / 2 - 1.2), 1.2, (i * PI) / 2, ((i + 1) * PI) / 2)), 0.2, color, [0, 0.1, 0], 0), 0, -PI / 2);
/** The printed side of a sheet or a sign from the kit, and the whole of it in one drawing. */
const print = (s: ReturnType<typeof sheet>) => (s.material as THREE.Material[])[4];
const flat = (s: ReturnType<typeof sheet>, at: V3, k = 1) => size(solid(s.geometry, print(s), at), k);
const bar = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
/** Windows that light up together, in one drawing. */
function windows(color = "#7f9aa0") {
  const paintwork = paint(color, { emissive: "#ffb54d", emissiveIntensity: 0 }), all: THREE.BufferGeometry[] = [];
  return {
    add: (w: number, h: number, [x, y, z]: V3, a = 0) => { all.push(new THREE.BoxGeometry(w, h, 0.02).translate(0, h / 2, 0).rotateY(a).translate(x, y, z)); },
    made: () => { const m = solid(join(all), paintwork); m.castShadow = m.receiveShadow = false; m.userData.apart = true; return m; },
    light: (v: number) => { paintwork.emissiveIntensity = v; },
  };
}
const SHIRT = [[0.163, 0.555, 0.045], [0.158, 0.66, 0.05], [0.153, 0.76, 0.055], [0.168, 0.92, 0.07], [0.16, 0.985, 0.075], [0.115, 1.032, 0.068]];
/** Rashi Wathore, in the same dark jacket over a white top everywhere. */
function wathore(h: number) {
  const one = walker("#2e2529", "#c08a55", h, { hair: "long", tint: "#2a1a12", legs: "#a08a5a", shoes: "#1c1714" }), g = new THREE.PlaneGeometry(1, 1, 4, SHIRT.length - 1), at = g.attributes.position;
  [...SHIRT].reverse().forEach(([r, y, w], row) => range(5).forEach((i) => { const x = (i / 2 - 1) * w; at.setXYZ(row * 5 + i, x, y - 0.6, 0.8 * Math.sqrt(r * r - x * x) + 0.004); }));
  g.computeVertexNormals();
  const shirt = solid(g, "#f7f4ec"), bend = one.pose;
  shirt.rotation.order = "ZXY"; shirt.castShadow = false;
  one.children[0].add(shirt);
  const pose = (next: Pose) => { const { back = [], drop = 0 } = next; bend(next); shirt.position.y = 0.6 - drop; shirt.rotation.set(back[0] ?? 0, back[2] ?? 0, -(back[1] ?? 0)); };
  pose(poses.stand);
  return Object.assign(one, { pose });
}
/** Where someone is on a walk along `stops`, `t` from 0 to 1, and how they stand there. They round the corners. */
function along(stops: [x: number, z: number][], t: number, h: number) {
  const legs = stops.slice(1).map(([x, z], i) => Math.hypot(x - stops[i][0], z - stops[i][1])), all = legs.reduce((a, b) => a + b, 0), far = all * t;
  const at = (d: number) => { let i = 0, left = clamp(d, 0, all); while (i < legs.length - 1 && left > legs[i]) left -= legs[i++]; const k = legs[i] ? left / legs[i] : 0; return [mix(stops[i][0], stops[i + 1][0], k), mix(stops[i][1], stops[i + 1][1], k)]; };
  const [a, b] = [at(far - 0.22), at(far + 0.22)], [x, z] = at(far);
  return { x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), turns: far / (STRIDE * h) };
}
/** Back and forth between two places for ever, with a pause to turn round at each end. */
function stroll(one: Mover, time: number, [a, b]: [x: number, z: number][], y: number, h: number, speed: number, arms: Pose = {}) {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]), leg = far / speed + 1.6, n = time / leg, back = Math.floor(n) % 2, t = clamp((n % 1) * leg / (leg - 1.6)), way = Math.atan2(b[0] - a[0], b[1] - a[1]), done = ease(n % 1, 1 - 1.5 / leg, 1);
  const k = back ? 1 - t : t, go = Math.min(1, t * 9, (1 - t) * 9), wheels = one.children[0] instanceof THREE.Group;
  one.position.set(mix(a[0], b[0], k), y, mix(a[1], b[1], k)); one.rotation.y = way + (back + done) * PI - (wheels ? PI / 2 : 0);
  if (wheels) one.roll(far * t, go); else one.pose(walking((far * t) / (STRIDE * h), go, arms));
}
/** The camera by keys: [when, where it looks, where from, how far off]. */
function route(keys: [p: number, at: V3, from: V3, far: number][]) {
  return (p: number): View => {
    const i = clamp(keys.findIndex(([when]) => when > p) - 1, 0, keys.length - 2) + (p >= keys[keys.length - 1][0] ? keys.length - 2 : 0), a = keys[Math.min(i, keys.length - 2)], b = keys[Math.min(i, keys.length - 2) + 1], t = ease(p, a[0], b[0]);
    const at = a[1].map((v, k) => mix(v, b[1][k], t)) as V3, way = new THREE.Vector3(...(a[2].map((v, k) => mix(v, b[2][k], t)) as V3)).setLength(mix(a[3], b[3], t));
    return { at, eye: [at[0] + way.x, at[1] + way.y, at[2] + way.z] };
  };
}
const day = (light: Light, p: number) => { light.from = [mix(-11, -5, p), mix(11, 17, p), 11]; };

const crouch: Pose = { legL: [0.95, 0.07, 1.62], legR: [0.95, 0.07, 1.62], armL: [-0.75, 0.25, 0.25], armR: [-0.75, 0.25, 0.25], back: [0.5], head: [-0.35], drop: 0.15 };
const leap: Pose = { legL: [1.3, 0.05, 1.15], legR: [-0.65, 0.05, 0.45], armL: [2.2, -0.3, 0.2], armR: [2.2, -0.3, 0.2], back: [0.12] };
/** A jump by keys: wind up, fly, land, stand. */
const jump = (t: number) => (t < 0.2 ? between(poses.stand, crouch, ease(t, 0, 0.17)) : t < 0.5 ? between(crouch, leap, ease(t, 0.2, 0.38)) : t < 0.8 ? between(leap, crouch, ease(t, 0.62, 0.79)) : between(crouch, poses.stand, ease(t, 0.82, 1)));

/* Three small worlds: Temple’s campus, PwC’s tower and Ross. Wathore walks across each and leaps to the next. */
function* path(): Making {
  const isles = [[-3.55, 0.5, 0.2, 1.85], [0, 1.1, -0.1, 1.8], [3.5, 1.7, 0.15, 2.05]];
  const isle = (i: number) => group(isles[i].slice(0, 3) as V3);
  // Their sides are laid in brick, granite and sandstone.
  const TINTS = [["#b8694b", "#a95b40", "#c67858"], ["#a9b4b2", "#97a4a4", "#bcc4bf"], ["#dcb980", "#d0a76b", "#e3c591"]];
  const blocks = isles.flatMap(([x, y, z, r], k) => { const tall = [0.1, 0.18, 0.21][k], rows = Math.round((y - 0.24) / tall), n = Math.round((r * 6.283) / (k ? 0.52 : 0.3)); return range(rows * n).map((i) => { const row = Math.floor(i / n); return { x, z, r, a: ((i % n) + (row % 2) / 2) / n * PI * 2, y: 0.2 + row * ((y - 0.24) / rows), w: (r * 6.283) / n - 0.02, h: (y - 0.24) / rows - 0.018, tint: TINTS[k][Math.floor(noise(i, k + 3) * 3)] }; }).filter(({ a }) => Math.cos(a) > -0.35); }); // nobody sees the back
  const sides = many(new THREE.BoxGeometry(1, 1, 0.06).translate(0, 0.5, 0), blocks.length, (i) => blocks[i].tint);
  sides.place((o, i) => { const { x, y, z, r, a, w, h } = blocks[i]; o.position.set(x + Math.sin(a) * (r - 0.06), y, z + Math.cos(a) * (r - 0.06)); o.rotation.y = a; o.scale.set(w, h, 1); });
  const cores = still([0, 0, 0], ...isles.flatMap(([x, y, z, r], k) => [rod(r - 0.05, r - 0.05, y - 0.24, ["#8d4b34", "#7f8c8c", "#b98f58"][k], [x, 0.2, z], 44), rod(r + 0.03, r + 0.03, 0.05, [STONE, "#8b9896", STONE][k], [x, y - 0.05, z], 44), rod(r - 0.04, r - 0.04, 0.02, ["#83b06a", "#cfd2c9", "#83b06a"][k], [x, y - 0.005, z], 44)]));
  yield;

  /* Temple: a brick hall and the Bell Tower */
  const old = windows(), wall = (w: number, h: number, d: number, at: V3) => cube(w, h, d, BRICK, at);
  const gable = (w: number, h: number, d: number, color: Color, at: V3) => cut((s) => { s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); }, d, color, at, 0);
  const arch = (w: number, h: number, d: number, color: Color, at: V3) => cut((s) => { s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w * 0.5); s.quadraticCurveTo(w * 0.42, h - w * 0.12, 0, h); s.quadraticCurveTo(-w * 0.42, h - w * 0.12, -w / 2, h - w * 0.5); s.closePath(); }, d, color, at, 0);
  const hall = group([-0.45, 0, -0.75], cube(1.82, 0.12, 0.86, STONE), wall(1.7, 1.12, 0.74, [0, 0, 0]), cube(1.74, 0.045, 0.78, STONE, [0, 0.6, 0]), cube(1.76, 0.05, 0.8, STONE, [0, 1.1, 0]), turn(gable(0.92, 0.42, 1.76, "#5f6f78", [0, 1.15, 0]), PI / 2), turn(gable(0.74, 0.34, 1.8, BRICK, [0, 1.15, 0]), PI / 2),
    // The middle stands forward with a pointed door and its own gable.
    wall(0.56, 1.36, 0.16, [0, 0, 0.42]), gable(0.64, 0.34, 0.2, STONE, [0, 1.36, 0.42]), gable(0.5, 0.26, 0.22, BRICK, [0, 1.375, 0.42]), ...[-0.31, 0.31].flatMap((x) => [cube(0.09, 1.42, 0.2, STONE, [x, 0, 0.43]), gable(0.11, 0.14, 0.11, STONE, [x, 1.42, 0.45])]),
    arch(0.36, 0.62, 0.05, STONE, [0, 0.06, 0.51]), arch(0.26, 0.54, 0.06, BARK, [0, 0.06, 0.515]), cube(0.012, 0.42, 0.065, STONE, [0, 0.08, 0.515]), arch(0.26, 0.46, 0.04, STONE, [0, 0.76, 0.51]), cube(0.5, 0.06, 0.2, STONE, [0, 0, 0.6]), cube(0.42, 0.03, 0.3, STONE, [0, 0, 0.66]),
    ...[-0.72, -0.5, 0.5, 0.72].flatMap((x) => [0.17, 0.7].flatMap((y) => [cube(0.17, 0.36, 0.03, STONE, [x, y, 0.375]), cube(0.012, 0.3, 0.045, STONE, [x, y + 0.03, 0.385]), cube(0.13, 0.012, 0.045, STONE, [x, y + 0.2, 0.385])])), ...[-0.65, 0.65].flatMap((x) => [cube(0.14, 0.36, 0.14, BRICK, [x, 1.32, -0.12]), cube(0.17, 0.03, 0.17, STONE, [x, 1.68, -0.12])]));
  for (const x of [-0.72, -0.5, 0.5, 0.72]) for (const y of [0.17, 0.7]) old.add(0.13, 0.3, [x - 0.45, y + 0.03, -0.365]);
  old.add(0.17, 0.26, [-0.45, 0.8, -0.215]);
  const bells = group([0.98, 0, -0.5], rod(0.52, 0.52, 0.1, CONCRETE, [0, 0, 0], 28), rod(0.4, 0.4, 0.05, "#a9a598", [0, 0.1, 0], 28), ...[-0.14, 0.14].flatMap((x) => [-0.14, 0.14].map((z) => cube(0.12, 2.85, 0.12, CONCRETE, [x, 0.1, z]))), cube(0.26, 1.95, 0.26, "#77756b", [0, 0.1, 0]), ...range(5).map((i) => cube(0.36, 0.05, 0.36, "#d9d4c8", [0, 0.45 + i * 0.4, 0])), cube(0.36, 0.07, 0.36, CONCRETE, [0, 2.05, 0]), cube(0.46, 0.09, 0.46, "#d9d4c8", [0, 2.95, 0]), cube(0.03, 0.03, 0.3, BARK, [0, 2.86, 0]),
    ...[[2.5, 0.09], [2.24, 0.07]].map(([y, r]) => solid(new THREE.LatheGeometry([[0.0001, 1.9], [0.35, 1.8], [0.5, 1.2], [0.62, 0.5], [1, 0], [0.0001, 0.05]].map(([x, v]) => new THREE.Vector2(x * r, v * r)).reverse(), 14), "#b98a3a", [0, y, 0])));
  yield;
  // Lawns, a walk of white and gray paving, a bench and lamps
  const lawn = group([0, 0, 0], turn(group([-0.45, 0.003, -0.12], ...range(10).map((i) => cube(0.44, 0.02, 0.162, i % 2 ? "#e9e4d8" : "#cfccc2", [0, 0, 0.081 + i * 0.162]))), 0.62), oak(0.62, [-1.5, 0, 0.05]), oak(0.5, [1.52, 0, 0.35]), shrub(0.42, [-1.12, 0, -0.22]), shrub(0.4, [0.16, 0, -0.25]), shrub(0.36, [0.42, 0, -0.98]),
    cube(0.86, 0.1, 0.12, BRICK, [-0.98, 0, 1.22]), cube(0.9, 0.03, 0.15, STONE, [-0.98, 0.1, 1.22]));
  yield;
  const temple = isle(0);
  temple.add(still([0, 0, 0], hall, bells, lawn), old.made(), flat(sign("Temple", 0.96, C.paper, "#8f2433"), [-0.98, 0.13, 1.22], 0.3));
  yield;

  /* PwC: a skyscraper in bands of stone and glass that steps in three times */
  const lit = windows("#9cc4cf"), glass = windows("#7fb4c6"), GRANITE = "#dcd5c6", BAND = "#cbc3b2";
  const tier = (w: number, d: number, y: number, floors: number, tall: number) => group([0.12, y, -0.5], cube(w, floors * tall, d, "#2f5262"), ...range(floors + 1).map((f) => cube(w + 0.05, f && f < floors ? 0.075 : 0.1, d + 0.05, f % 2 ? BAND : GRANITE, [0, f * tall - 0.04, 0])),
    ...([[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]] as const).map(([across, deep, a]) => turn(group([(Math.sin(a) * deep) / 2, 0, (Math.cos(a) * deep) / 2], ...range(Math.round(across / 0.17) + 1).map((i, _, all) => cube(i % (all.length - 1) ? 0.035 : 0.09, floors * tall, 0.07, GRANITE, [(i / (all.length - 1) - 0.5) * (across - 0.04), 0, 0]))), a)));
  const rooms = (w: number, d: number, y: number, floors: number, tall: number) => range(floors).forEach((f) => { for (const [across, deep, a] of [[w, d, 0], [d, w, -PI / 2]]) { const n = Math.round(across / 0.17), step = (across - 0.04) / n; range(n).forEach((i) => { const s = (i + 0.5) * step - (across - 0.04) / 2; (noise(i + f * 9, a + y) > 0.66 ? lit : glass).add(step - 0.05, tall - 0.1, [0.12 + Math.cos(a) * s + (Math.sin(a) * (deep + 0.01)) / 2, y + f * tall + 0.05, -0.5 - Math.sin(a) * s + (Math.cos(a) * (deep + 0.01)) / 2], a); }); } });
  const floors: [number, number, number, number, number][] = [[1.34, 1.02, 0.78, 5, 0.27], [1.08, 0.82, 2.17, 4, 0.27], [0.8, 0.6, 3.29, 2, 0.27]];
  floors.forEach((f) => rooms(...f));
  const tower = group([0, 0, 0], ...floors.map((f) => tier(...f)), cube(0.5, 0.26, 0.38, "#2f5262", [0.12, 3.88, -0.5]), ...[-0.2, 0, 0.2].map((x) => cube(0.05, 0.3, 0.44, GRANITE, [0.12 + x, 3.86, -0.5])), cube(0.58, 0.05, 0.46, GRANITE, [0.12, 4.15, -0.5]), rod(0.012, 0.02, 0.5, STEEL, [0.12, 4.18, -0.5]));
  yield;
  // A tall lobby with a revolving door under a thin roof
  const lobby = group([0.12, 0, -0.5], cube(1.62, 0.74, 1.14, "#2f5262"), cube(1.7, 0.08, 1.22, GRANITE, [0, 0.7, 0]), cube(1.7, 0.06, 1.22, "#a9a08d"), ...([[1.62, 1.14, 0], [1.14, 1.62, PI / 2], [1.62, 1.14, PI], [1.14, 1.62, -PI / 2]] as const).map(([across, deep, a]) => turn(group([(Math.sin(a) * deep) / 2, 0, (Math.cos(a) * deep) / 2], ...[-1, -0.56, 0.56, 1].map((k) => cube(0.12, 0.72, 0.1, GRANITE, [k * (across / 2 - 0.04), 0, 0]))), a)),
    cube(0.86, 0.05, 0.42, STEEL, [0, 0.56, 0.74]), ...[-0.36, 0.36].map((x) => rod(0.014, 0.014, 0.58, STEEL, [x, 0, 0.88])), rod(0.17, 0.17, 0.5, STEEL, [0, 0, 0.6], 20), ...range(5).map((i) => { const a = (i - 2) * 0.62; return turn(cube(0.075, 0.42, 0.01, i % 2 ? "#3d6573" : "#4d7886", [Math.sin(a) * 0.172, 0.05, 0.6 + Math.cos(a) * 0.172]), a); }));
  for (const [x, w] of [[-0.58, 0.28], [0.58, 0.28], [-0.27, 0.16], [0.27, 0.16]]) lit.add(w, 0.56, [0.12 + x, 0.08, 0.08]);
  const plaza = group([0, 0, 0], ...range(6).map((i) => cube(0.012, 0.012, Math.sqrt(1.72 ** 2 - (i * 0.55 - 1.38) ** 2) - 0.16, "#a5aaa2", [i * 0.55 - 1.38, 0.008, 0.16 + (Math.sqrt(1.72 ** 2 - (i * 0.55 - 1.38) ** 2) - 0.16) / 2])), ...[0.6, 1.1].map((z) => cube(2 * Math.sqrt(1.72 ** 2 - z * z), 0.012, 0.012, "#a5aaa2", [0, 0.008, z])),
    ...[-1.12, 1.36].flatMap((x) => [box(0.34, 0.16, 0.34, "#8b9896", [x, 0.01, 0.42], 0.03), oak(0.58, [x, 0.12, 0.42], "#6f9a4e")]), size(group([1.02, 0.01, 0.9], ...[-0.1, 0.02, 0.14].map((z) => cube(1.1, 0.045, 0.1, OAK, [0, 0.28, z])), ...[-0.42, 0.42].map((x) => cube(0.06, 0.28, 0.3, C.deep, [x, 0, 0.02]))), 0.5));
  yield;
  const city = isle(1);
  city.add(still([0, 0, 0], tower, lobby, plaza), lit.made(), glass.made(), flat(sign("PwC", 0.96, C.navy, C.paper), [0.12, 0.61, 0.43], 0.4));
  yield;

  const ross = yield* rossHall(0.94);
  ross.position.set(0.02, 0, -0.45);
  const top = isle(2);
  top.add(ross, still([0, 0, 0], ...range(6).map((i) => cube(0.62, 0.02, 0.17, i % 2 ? "#d8d2c4" : "#c4c0b4", [0.53, 0.005, 0.82 + i * 0.19])), cube(1.9, 0.021, 0.3, "#cdc8bb", [-0.72, 0.004, 0.85]), oak(0.44, [-1.72, 0, 0.75]), shrub(0.34, [1.5, 0, 1.12])));
  yield;

  /* The street below, with a food truck and a bus stop */
  const wheel = (x: number, z: number) => group([x, 0.11, z], turn(rod(0.11, 0.11, 0.07, TYRE, [0, 0, -0.035], 16), 0, PI / 2), turn(rod(0.05, 0.05, 0.075, STEEL, [0, 0, -0.035], 10), 0, PI / 2));
  const awning = range(8).map((i) => turn(cube(0.105, 0.02, 0.34, i % 2 ? C.paper : "#b8323f", [-0.42 + i * 0.105, 0.72, 0.47]), 0, 0.42));
  const truck = turn(group([-1.7, 0.21, 2.85], cube(1.32, 0.12, 0.6, "#c9563f", [0, 0.1, 0]), cube(1.32, 0.17, 0.03, C.honey, [0, 0.22, 0.285]), cube(0.2, 0.36, 0.03, C.honey, [-0.56, 0.39, 0.285]), cube(0.22, 0.36, 0.03, C.honey, [0.55, 0.39, 0.285]), cube(1.32, 0.12, 0.6, C.honey, [0, 0.75, 0]), cube(1.32, 0.53, 0.03, C.honey, [0, 0.22, -0.285]), ...[-0.645, 0.645].map((x) => cube(0.03, 0.53, 0.54, C.honey, [x, 0.22, 0])), cube(0.88, 0.03, 0.16, STEEL, [-0.01, 0.38, 0.34]), ...awning,
    box(0.36, 0.5, 0.58, C.honey, [0.83, 0.1, 0], 0.07), cube(0.05, 0.22, 0.48, "#bfe0e6", [0.995, 0.32, 0]), cube(0.2, 0.18, 0.02, "#bfe0e6", [0.86, 0.36, 0.292]), cube(0.3, 0.1, 0.4, STEEL, [-0.3, 0.87, 0]), cube(0.2, 0.26, 0.02, TYRE, [-0.56, 0.42, 0.302]), ...range(4).map((i) => cube(0.12, 0.014, 0.022, C.paper, [-0.56, 0.47 + i * 0.05, 0.303])), ...range(3).map((i) => rod(0.025, 0.02, 0.07, ["#b8323f", C.gold, C.paper][i], [0.2 + i * 0.08, 0.41, 0.36])), ...[-0.42, 0.8].flatMap((x) => [wheel(x, 0.27), wheel(x, -0.27)])), 0.03);
  const shelter = group([2.55, 0.23, 3.42], cube(1.15, 0.04, 0.44, C.teal, [0, 0.86, 0]), ...[-0.54, 0.54].flatMap((x) => [-0.17, 0.17].map((z) => cube(0.03, 0.86, 0.03, C.deep, [x, 0, z]))), cube(0.72, 0.03, 0.17, OAK, [-0.12, 0.17, 0.05]), ...[-0.4, 0.16].map((x) => cube(0.03, 0.17, 0.14, C.deep, [x, 0, 0.05])), cube(1.08, 0.02, 0.02, C.deep, [0, 0.42, 0.18]), rod(0.016, 0.016, 1.05, C.deep, [-0.8, 0, -0.1]));
  const street = still([0, 0, 0], ground(11, 7.6, "#8cc9c0"), cube(10.6, 0.012, 0.86, "#3c4f5c", [0, 0.2, 2.72]), ...range(13).map((i) => cube(0.34, 0.012, 0.04, C.sand, [-5.04 + i * 0.84, 0.204, 2.5])), ...[2.27, 3.18].map((z) => cube(z > 3 ? 10.6 : 10.9, 0.03, 0.05, STONE, [0, 0.2, z])), cube(9.4, 0.024, 0.5, "#dfd9cb", [0, 0.2, 3.46]), truck, shelter, oak(1, [-1.95, 0.2, -2.1]), oak(1.15, [1.7, 0.2, -2.5]), shrub(0.6, [-1.75, 0.2, 1.75]), shrub(0.62, [1.75, 0.2, 1.8]), shrub(0.5, [-4.7, 0.2, 1.95]), oak(0.8, [4.55, 0.2, 3.5]));
  const stop = flat(sheet(1, 1, (c) => { bar(c, C.paper, 0.26, 0.2, 0.48, 0.5); bar(c, C.teal, 0.32, 0.27, 0.36, 0.2); bar(c, C.teal, 0.34, 0.58, 0.08, 0.05); bar(c, C.teal, 0.58, 0.58, 0.08, 0.05); bar(c, C.paper, 0.32, 0.7, 0.08, 0.08); bar(c, C.paper, 0.6, 0.7, 0.08, 0.08); }, [0, 0, 0], C.teal), [1.75, 1.05, 3.35], 0.24);
  yield;
  const bus = still([0, 0, 0], box(1.75, 0.6, 0.56, "#2d6076", [0, 0.1, 0], 0.08), cube(1.6, 0.1, 0.575, C.paper, [0, 0.24, 0]), ...range(6).map((i) => cube(0.2, 0.22, 0.58, "#cfe9ee", [-0.7 + i * 0.235, 0.41, 0])), cube(0.02, 0.28, 0.46, "#cfe9ee", [0.875, 0.36, 0]), cube(0.17, 0.5, 0.59, "#a5d3da", [0.7, 0.14, 0]), ...[-0.5, 0.42].flatMap((x) => [wheel(x, 0.26), wheel(x, -0.26)]));
  yield;

  /* Everyone out and about */
  const P = 0.5, dress = (i: number, more: Look = {}): Look => ({ seed: i, hair: (["short", "bob", "curls", "bun"] as const)[i % 4], ...more });
  const stands = yield* each([
    [BRICK, 4, [-1.95, 0.24, 3.42], PI * 0.93, "phone"], [C.pine, 1, [-1.45, 0.24, 3.4], PI * 1.05, "carry"], [C.paper, 9, [-1.7, 0.33, 2.8], 0, "talk"], [C.gold, 6, [1.95, 0.23, 3.45], -PI * 0.42, "relaxed"],
  ] as [string, number, V3, number, "phone"][], ([color, i, at, a, pose]) => { const one = turn(person(color, wood(i + 3), P, dress(i, { pose })), a); one.position.set(...at); return one; });
  const walks = yield* each([
    [C.gold, 5, 0, [[0.6, 0.35], [1.2, 0.95]], 0.26], [C.teal, 2, 1, [[-0.75, 0.55], [1, 0.55]], 0.26], [BRICK, 11, 3, [[-0.3, 3.5], [1.2, 3.5]], 0.34],
  ] as [string, number, number, [number, number][], number][], ([color, i, on, way, speed]) => { const wheels = i === 2, one = wheels ? roller(color, wood(i), C.navy, P, dress(i)) : walker(color, wood(i), P, dress(i)); return { one, on, way, speed }; });
  const pals = yield* each([[C.teal, 7, [0.72, 1], -0.9], [C.honey, 12, [0.5, 1.5], -1.75]] as [string, number, [number, number], number][], ([color, i, [x, z], a]) => { const one = walker(color, wood(i), P, dress(i)); one.position.set(x, 0, z); one.rotation.y = a; top.add(one); return one; });
  walks.forEach(({ one, on }) => { if (on < 2) [temple, city][on].add(one); });
  const H = 0.62, hero = wathore(H);
  yield;
  const root = group([0, 0, 0], enter(street, "ground"), enter(group([0, 0, 0], cores, sides), "stands", 0.05), temple, city, top, group([0, 0, 0], ...stands, walks[2].one, stop), bus, hero);
  // Each walk ends at an edge and each jump lands at the start of the next walk.
  const steps: [number, number][][] = [[[-0.4, 0.1], [0.45, 1.25]], [[-0.8, 1.15], [0.8, 1.25]], [[-1.05, 1.2], [-0.15, 1.3]]], jumps = [0.2, 0.52], place = (k: number, end: number) => { const [x, y, z] = isles[k], [a, b] = steps[k][end]; return [x + a, y, z + b]; };
  return {
    root,
    views: [{ eye: [0, 7, 22], at: [0, 2.9, 0] }, { eye: [0, 7, 22], at: [0, 2.9, 0] }],
    look: route([[0, [-0.9, 2.35, 0], [-7, 5, 20], 21], [0.16, [-2.5, 1.9, 0.4], [-5, 4.6, 20], 16.5], [0.46, [0.2, 2.75, 0.2], [-1, 4.8, 20], 17], [0.76, [2.5, 3, 0.3], [2, 4.6, 20], 16.5], [1, [0.75, 2.75, 0.1], [4, 5, 20], 21]]),
    alive: true,
    update({ p, time, light }) {
      day(light, p);
      const j = p < 0.45 ? 0 : 1, t = clamp((p - jumps[j]) / 0.17), air = clamp((t - 0.24) / 0.54);
      if (t > 0 && t < 1) {
        const a = place(j, 1), b = place(j + 1, 0);
        hero.position.set(mix(a[0], b[0], air), mix(a[1], b[1], air) + 5 * air * (1 - air), mix(a[2], b[2], air));
        hero.rotation.y = PI / 2 - 0.35; hero.pose(jump(t));
      } else {
        const k = p < jumps[0] ? 0 : p > jumps[1] + 0.1 ? 2 : 1, go = [ease(p, 0.02, 0.19), ease(p, 0.38, 0.51), ease(p, 0.7, 0.86)][k], { x, z, yaw, turns } = along(steps[k], go, H), [ix, iy, iz] = isles[k], much = Math.min(1, go * 8, (1 - go) * 8), hi = k > 1 ? ease(p, 0.87, 0.94) : 0;
        hero.position.set(ix + x, iy, iz + z); hero.rotation.y = mix(mix(yaw, PI / 2 - 0.35, k < 2 ? ease(go, 0.85, 1) : 0), 0.15, hi);
        hero.pose(between(walking(turns, much), { ...poses.wave, armL: [0.1, 2.4, 0.6 + Math.sin(time * 5) * 0.18, -1.57] }, hi));
      }
      walks.forEach(({ one, on, way, speed }) => stroll(one, time + on * 3, way, on < 2 ? 0.02 : 0.23, P, speed));
      pals.forEach((h, i) => h.pose(between({ ...poses.relaxed, head: [0, Math.sin(time * 0.9 + i) * 0.06, 0.1] }, i ? { ...poses.wave, armL: [0.1, 2.3, 0.5 + Math.sin(time * 4.4) * 0.2, -1.57] } : { ...poses.show, armR: [0.3, 0.2, 1.2] }, ease(p, 0.68, 0.76) * (i ? 1 - ease(p, 0.88, 0.95) : 1))));
      old.light(0.3 * (1 - ease(p, 0.25, 0.45)) + 0.15); lit.light(0.1 + 0.5 * ease(p, 0.28, 0.44)); ross.light(0.12 + 0.6 * ease(p, 0.58, 0.76));
      bus.position.set(mix(0.35, 2.9, ease(p, 0.05, 0.6)), 0.21, 2.72);
      return true;
    },
  };
}

/** Paper notes with one square of a picture on each. `list` puts them on a wall, and one alone can be held. */
const NOTE = 0.4;
function notes(ink: THREE.Material, across: number, down: number, list: { cell: number; at: V3; tilt?: number }[]) {
  const p: number[] = [], n: number[] = [], uvs: number[] = [], index: number[] = [];
  for (const { cell, at, tilt = 0 } of list) {
    const g = new THREE.BoxGeometry(NOTE, NOTE, 0.008, 1, 4, 1), { position, normal, uv } = g.attributes, base = p.length / 3;
    // The foot of a note lifts off the wall. Its back is blank.
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, position.getZ(i) + 0.06 * (0.5 - position.getY(i) / NOTE) ** 2);
      const blank = normal.getZ(i) < 0.5; uv.setXY(i, ((cell % across) + (blank ? 0.04 : uv.getX(i))) / across, 1 - (Math.floor(cell / across) + 1 - (blank ? 0.96 : uv.getY(i))) / down);
    }
    g.rotateZ(tilt).translate(...at);
    p.push(...position.array); n.push(...normal.array); uvs.push(...uv.array); g.index!.array.forEach((i) => index.push(base + i));
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  for (const [name, all, k] of [["position", p, 3], ["normal", n, 3], ["uv", uvs, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(all, k));
  return solid(g, ink);
}
/** A mug, a laptop with something on its screen, a stack of books. */
const mug = (color: Color, at: V3) => group(at, rod(0.055, 0.048, 0.12, color, [0, 0, 0], 12), rod(0.045, 0.045, 0.004, BARK, [0, 0.119, 0], 12), cube(0.03, 0.06, 0.012, color, [0.068, 0.03, 0]));
const laptop = (at: V3, a: number, screen: (c: CanvasRenderingContext2D) => void) => {
  const lid = turn(group([0, 0.03, -0.17], cube(0.56, 0.37, 0.02, "#b9c0c2")), 0, -0.3);
  const face = flat(sheet(1.6, 1, screen, [0, 0, 0], C.navy), [0, 0.02, 0.003], 0.33);
  lid.add(face); face.castShadow = false;
  return turn(group(at, cube(0.56, 0.025, 0.36, "#c9cfd0"), cube(0.48, 0.006, 0.17, "#4a5a63", [0, 0.025, -0.04]), cube(0.16, 0.006, 0.09, "#aab3b5", [0, 0.025, 0.11]), lid), a);
};
const books = (n: number, at: V3, k = 1) => range(n).map((i) => { const h = 0.3 + noise(i, k) * 0.12; return turn(cube(0.05 + noise(i, k + 1) * 0.035, h, 0.22, [BRICK, C.teal, C.navy, C.gold, C.paper, C.pine][Math.floor(noise(i, k + 2) * 6)], [at[0] + i * 0.092, at[1], at[2]]), 0, 0, i === n - 1 ? 0.16 : 0); });
/** A frame of shelves on the floor, `w` wide, with a board at each height. */
const shelves = (w: number, at: V3, heights: number[], ...more: THREE.Object3D[]) => group(at, ...[-w / 2, w / 2].map((x) => cube(0.06, heights[heights.length - 1] + 0.06, 0.36, OAK, [x, 0, 0])), cube(w, heights[heights.length - 1] + 0.06, 0.03, "#8e6331", [0, 0, -0.17]), ...heights.map((y) => cube(w + 0.06, 0.05, 0.38, OAK, [0, y, 0])), ...more);
const easeOut = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));

/* A design class. Students put notes up under three headings and Wathore turns to answer a visitor. */
function* ross(): Making {
  const F = 0.2, WALL = -2.95, H = 1.3, B = WALL + 0.12;
  const icons = ["M4 1.6h4v8.8H4zM5.6 9h.8", "M2.5 9.5l.6-2.2L8 2.4 9.6 4 4.7 8.9zM7 3.4 8.6 5", "M2 3h8v6H2zM2 5h8M4 7h2", "M3.5 2.5h5M6 2.5v7M4.6 9.5h2.8", // design
    "M4.2 3.4 1.8 6l2.4 2.6M7.8 3.4 10.2 6 7.8 8.6M6.8 2.8 5.2 9.2", "M2.6 3h6.8v4.6H2.6zM1.6 9.2h8.8", "M2.4 9.4V7M4.8 9.4V5M7.2 9.4V6M9.6 9.4V2.6", "M2.2 5.2q3.8-3.6 7.6 0M3.6 7q2.4-2.2 4.8 0M6 9v.1", // tech
    "M4 4.4q0-2.2 2-2.2t2 2q0 1.2-1.2 1.9T6 7.6M6 9.6v.1", "M6 2.2a3.8 3.8 0 1 0 .1 0M6 3.8V6l1.6 1.2", "M2 4.6 6 2.8l4 1.8-4 1.8zM3.6 5.4V8q2.4 1.6 4.8 0V5.4", "M2.4 2.6h7.2v5H6.4L4.2 9.6v-2H2.4z"]; // questions
  const ink = print(sheet(4, 3, (c) => icons.forEach((d, i) => { const x = i % 4, y = Math.floor(i / 4); bar(c, ["#efc45f", "#8fd0c8", "#f0a68c"][y], x, y, 1, 1); bar(c, "#00000010", x, y, 1, 0.16); c.save(); c.translate(x + 0.14, y + 0.17); c.scale(0.06, 0.06); c.lineWidth = 0.95; c.strokeStyle = C.navy; c.stroke(new Path2D(d)); c.restore(); })));
  yield;
  // The board is 5.7 wide and its three columns are 1.8 apart.
  const board = flat(sheet(5.7, 2.6, (c) => {
    c.fillStyle = C.navy; c.textAlign = "center"; c.font = "500 0.27px ClubSans, Arial, sans-serif";
    ["Design", "Tech", "Questions"].forEach((t, i) => { const x = 1.05 + i * 1.8; c.fillText(t, x, 0.42); c.lineWidth = 0.035; c.strokeStyle = ["#d2a54b", "#4fa8a0", "#d9775a"][i]; c.stroke(new Path2D(`M${x - 0.62} 0.54q0.62 -0.05 1.24 0`)); });
    c.lineWidth = 0.02; c.strokeStyle = "#c9d2d0"; c.stroke(new Path2D("M1.95 0.3v2.1M3.75 0.3v2.1"));
  }, [0, 0, 0], "#fbfbf7"), [-0.35, F + 0.8, B - 0.06]);
  const col = (k: number) => -2.15 + k * 1.8, up = [[0, 0, 0, 0], [0, 1, 1, 0], [0, 2, 0, 1], [1, 4, 0, 0], [1, 5, 1, 0], [1, 6, 0, 1], [2, 10, 0, 0], [2, 11, 1, 0]];
  const pinned = notes(ink, 4, 3, up.map(([k, cell, side, row], i) => ({ cell, at: [col(k) - 0.26 + side * 0.52, F + 2.56 - row * 0.48, B - 0.025] as V3, tilt: (noise(i, 4) - 0.5) * 0.14 })));
  yield;
  const view = flat(sheet(3.1, 2.3, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 2.3); g.addColorStop(0, "#9fd0e6"); g.addColorStop(1, "#e6f1ea"); c.fillStyle = g; c.fillRect(0, 0, 3.1, 2.3);
    bar(c, "#c65c38", 0, 1.05, 1.5, 1.3); range(15).forEach((i) => bar(c, i % 2 ? "#a94a2c" : "#d1704a", i * 0.1, 1.05, 0.04, 1.3)); bar(c, "#cfe6ee", 0.2, 0.72, 1.5, 0.36); range(8).forEach((i) => bar(c, "#93b6c2", 0.2 + i * 0.21, 0.72, 0.02, 0.36));
    range(16).forEach((i) => { c.fillStyle = ["#6f9a4e", "#82ab5c", "#5b8746"][i % 3]; c.beginPath(); c.arc(1.75 + noise(i, 2) * 1.3, 1.3 + noise(i, 3) * 0.9, 0.24 + noise(i) * 0.14, 0, 7); c.fill(); });
  }), [-4.7, F + 1.35, -1.32]);
  view.rotation.y = PI / 2; view.castShadow = false;
  const side = still([0, 0, 0], cube(0.12, 1.35, 3.6, "#efe6d6", [-4.73, F, -1.2]), cube(0.12, 0.75, 3.6, "#efe6d6", [-4.73, F + 3.65, -1.2]), ...[-2.94, 0.42].map((z) => cube(0.12, 2.3, 0.36, "#efe6d6", [-4.73, F + 1.35, z])), cube(0.24, 0.07, 3.3, C.paper, [-4.63, F + 1.3, -1.27]), ...range(4).map((i) => cube(0.07, 2.3, 0.06, C.paper, [-4.64, F + 1.35, -2.76 + i * 1]) ), cube(0.07, 0.05, 3, C.paper, [-4.64, F + 2.9, -1.26]), ...range(3).map((i) => shrub(0.55, [-4.52, F + 1.42, -2.3 + i * 1.02], i % 2 ? "#6f9a4e" : LEAF)), ...range(3).map((i) => rod(0.09, 0.07, 0.12, BRICK, [-4.53, F + 1.37, -2.3 + i * 1.02], 12)),
    // Lamps over the board
    cube(5.4, 0.05, 0.05, "#3b4a52", [-0.35, F + 3.9, B + 0.35]), ...[-2.6, 1.9].map((x) => cube(0.04, 0.04, 0.4, "#3b4a52", [x, F + 3.9, B + 0.15])), ...range(5).map((i) => turn(rod(0.05, 0.08, 0.2, "#3b4a52", [-2.55 + i * 1.1, F + 3.72, B + 0.4], 12), 0, 0.5)));
  side.children.forEach((o) => { o.castShadow = false; });
  yield;
  const wall = still([0, 0, 0], cube(9.55, 4.3, 0.1, "#efe6d6", [-0.02, F, WALL - 0.02]), ...range(8).map((i) => cube(1.15, 0.56, 0.06, i % 3 ? "#cf9a56" : "#d6a463", [-4.2 + i * 1.18, F + 0.1, WALL + 0.05])), cube(9.45, 0.1, 0.09, BARK, [-0.02, F, WALL + 0.06]), cube(9.45, 0.05, 0.1, OAK, [-0.02, F + 0.66, WALL + 0.06]),
    cube(5.86, 0.08, 0.12, OAK, [-0.35, F + 3.4, B - 0.05]), cube(5.86, 0.08, 0.2, OAK, [-0.35, F + 0.73, B - 0.01]), ...[-3.24, 2.54].map((x) => cube(0.08, 2.64, 0.12, OAK, [x, F + 0.76, B - 0.05])), ...range(4).map((i) => turn(rod(0.022, 0.022, 0.16, [C.navy, BRICK, C.teal, C.navy][i], [1.5 + i * 0.2, F + 0.835, B + 0.03], 8), 0, 0, PI / 2)), cube(0.22, 0.06, 0.09, "#5c6a70", [2.25, F + 0.81, B + 0.03]),
    // A clock and shelves of materials
    turn(rod(0.3, 0.3, 0.05, C.navy, [3.62, F + 3.65, WALL + 0.05], 28), 0, PI / 2), turn(rod(0.26, 0.26, 0.06, C.paper, [3.62, F + 3.65, WALL + 0.05], 28), 0, PI / 2), cube(0.025, 0.18, 0.02, C.navy, [3.62, F + 3.65, WALL + 0.115]), turn(cube(0.025, 0.13, 0.02, C.navy, [3.62, F + 3.65, WALL + 0.115]), 0, 0, -1.9),
    shelves(1.9, [3.62, F, WALL + 0.26], [0.08, 0.72, 1.36, 2, 2.55], ...books(9, [-0.85, 0.77, 0]), ...books(6, [0.1, 1.41, 0], 4), ...books(5, [-0.8, 2.05, 0], 7), box(0.5, 0.36, 0.3, C.teal, [0.55, 0.77, 0], 0.02), box(0.62, 0.4, 0.3, "#c9a77a", [-0.5, 1.41, 0], 0.02), box(0.6, 0.42, 0.32, "#c9a77a", [0.5, 0.13, 0], 0.02), box(0.6, 0.34, 0.32, C.navy, [-0.4, 0.13, 0], 0.02), ...range(7).map((i) => turn(rod(0.045, 0.045, 0.5 + noise(i) * 0.16, [C.paper, C.mint, C.sand][i % 3], [0.1 + i * 0.1, 2.05, 0], 9), 0, 0, (noise(i, 2) - 0.5) * 0.12)), shrub(0.75, [-0.5, 2.72, 0]), rod(0.13, 0.1, 0.18, BRICK, [-0.5, 2.6, 0], 14)));
  yield;
  const floor = still([0, 0, 0], ground(9.9, 7.2, "#d9ae70"), ...range(9).map((i) => cube(9.5, 0.008, 0.018, "#b98a4d", [0, F, -2.7 + i * 0.66])), ...range(26).map((i) => cube(0.018, 0.008, 0.64, "#b98a4d", [-4.6 + noise(i, 2) * 9.2, F, -2.37 + (i % 9) * 0.66])), box(4.9, 0.03, 2.5, "#2f6f6a", [-1.9, F, 1.85], 0.012), ...range(4).map((i) => cube(4.7, 0.012, 0.1, [C.honey, "#d9775a"][i % 2], [-1.9, F + 0.026, 0.85 + i * 0.67])));
  yield;
  // The team's table: a laptop, paper phones, pens and cups
  const T = F + 0.68, phone = (x: number, z: number, a: number, i: number) => turn(group([x, T + 0.005, z], cube(0.22, 0.012, 0.4, C.paper), cube(0.18, 0.004, 0.08, ["#efc45f", "#8fd0c8", "#f0a68c"][i], [0, 0.012, -0.13]), ...range(3).map((k) => cube(0.17 - k * 0.03, 0.004, 0.028, C.navy, [-k * 0.015, 0.012, -0.03 + k * 0.06])), cube(0.09, 0.004, 0.04, "#d9775a", [0, 0.012, 0.16])), a);
  const things = still([0, 0, 0], box(3, 0.07, 1.15, C.paper, [-1.9, T - 0.07, 1.85], 0.03), ...[-3.25, -0.55].flatMap((x) => [1.4, 2.3].map((z) => cube(0.07, 0.62, 0.07, OAK, [x, F, z]))), phone(-1.35, 2.1, 0.12, 0), phone(-1.02, 2.07, -0.06, 1), phone(-0.68, 2.12, 0.15, 2), mug(C.teal, [-0.55, T, 1.55]), mug(BRICK, [-2.6, T, 2.25]), rod(0.07, 0.06, 0.15, C.navy, [-1.15, T, 1.5], 12), ...range(5).map((i) => turn(rod(0.012, 0.012, 0.25, [BRICK, C.gold, C.teal, C.paper, C.pine][i], [-1.15 + (i - 2) * 0.02, T + 0.03, 1.5], 6), 0, 0, (i - 2) * -0.13)), ...[["#efc45f", -2.35], ["#8fd0c8", -2.12]].map(([c, x], i) => turn(cube(0.17, 0.05, 0.17, c as string, [x as number, T, 2.12 + i * 0.05]), i * 0.5 - 0.2)), turn(cube(0.34, 0.008, 0.44, "#fdfcf6", [-3.02, T, 1.9]), PI / 2),
    // Early drafts, screwed up in the basket
    solid(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 14, 1, true), "#5c6a70", [1, F + 0.21, 2.3]), rod(0.17, 0.17, 0.02, "#3b4a52", [1, F + 0.01, 2.3], 14), ...[[0.92, 0.4, 2.25], [1.1, 0.42, 2.37], [1, 0.5, 2.31]].map(([x, y, z], i) => { const g = gem(0.12, 0), at = g.attributes.position; for (let k = 0; k < at.count; k++) { const s = 0.72 + noise(Math.round(at.getX(k) * 300) + Math.round(at.getY(k) * 700), i + 2) * 0.55; at.setXYZ(k, at.getX(k) * s, at.getY(k) * s, at.getZ(k) * s); } g.computeVertexNormals(); return solid(g, "#fbf8f0", [x, F + y, z]); }),
    // A sign for the visitors
    turn(cube(0.72, 0.8, 0.05, OAK, [4.05, F + 0.32, 1.6]), -0.25), cube(0.05, 0.4, 0.05, OAK, [4.05, F, 1.58]), cube(0.46, 0.05, 0.4, OAK, [4.05, F, 1.58]));
  const mac = laptop([-2, T, 1.62], 0.3, (c) => { bar(c, "#8fd0c8", 0.1, 0.1, 0.5, 0.8); bar(c, C.paper, 0.7, 0.12, 0.7, 0.1); bar(c, "#efc45f", 0.7, 0.3, 0.5, 0.2); bar(c, C.paper, 0.7, 0.6, 0.6, 0.06); bar(c, C.paper, 0.7, 0.74, 0.4, 0.06); });
  const visit = turn(flat(sheet(1.24, 1.4, (c) => { c.fillStyle = C.paper; c.textAlign = "center"; c.font = "500 0.4px ClubSans, Arial, sans-serif"; c.fillText("MBA", 0.62, 0.66); c.font = "400 0.25px ClubSans, Arial, sans-serif"; c.fillText("visitors", 0.62, 1.02); }, [0, 0, 0], C.navy), [4.04, F + 0.36, 1.63], 0.51), -0.25);
  yield;

  const dress = (i: number, more: Look = {}): Look => ({ seed: i, hair: (["curls", "bob", "short", "bun"] as const)[i % 4], ...more });
  const [host, tall, wheels, writer, asker, friend] = yield* each<() => Mover, Mover>([() => wathore(H), () => walker("#3f7f79", wood(2), 1.36, dress(2)), () => roller(C.gold, wood(5), C.navy, 1.26, dress(4)), () => walker(BRICK, wood(10), 1.26, dress(3, { glasses: true })), () => walker(C.paper, wood(9), 1.28, dress(1, { legs: "#3b5568", tint: "#1c1714" })), () => walker("#6d8fb0", wood(14), 1.34, dress(6, { legs: "#4a4238", beard: true, tint: "#3b2416" }))], (make) => make());
  yield;
  const chairs = turn(group([-3.84, F, 1.9], cube(0.52, 0.06, 0.5, C.navy, [0, 0.33, 0]), cube(0.52, 0.34, 0.05, C.navy, [0, 0.62, -0.25]), ...[-0.22, 0.22].flatMap((x) => [cube(0.045, 0.34, 0.045, OAK, [x, 0, 0.2]), cube(0.045, 0.9, 0.045, OAK, [x, 0, -0.24])])), PI / 2), seat = still([0, 0, 0], chairs);
  writer.position.set(-3.8, F, 1.9); writer.rotation.y = PI / 2; asker.position.set(2.75, F, -0.35); friend.position.set(3.6, F, -0.75); asker.rotation.y = -1; friend.rotation.y = -0.8;
  // Folders for the visitors
  for (const hand of [asker.hands.L, friend.hands.R]) hand.add(cube(0.24, 0.32, 0.025, C.navy, [0, -0.2, 0.02]));
  const pen = turn(rod(0.01, 0.01, 0.17, C.navy, [0, -0.06, 0.03], 6), 0, 0.7); writer.hands.R.add(pen);

  /* Each note is in a hand until that hand is on the board. It stays just where the hand left it. */
  const REACH: Pose = { armL: [2.32, 0.02, 0.12], armR: [0.05, 0.12, 0.2], head: [-0.2] }, LOW: Pose = { ...REACH, armL: [2.05, 0.02, 0.1] };
  const HOLD: Pose = { armL: [0.55, 0.05, 1.5, 0.35], armR: [0.35, 0.1, 1.2, 0.6], head: [0.26] };
  const acts = [
    { one: wheels, cell: 3, from: 0.04, to: 0.28, at: [-1.85, F, B + 0.62] as V3, board: PI * 0.5 + 0.5, rest: -0.5, reach: { ...poses.sit, ...LOW, armL: [2.35, -0.02, 0.06], armR: [0.42, 0.34, 0.62, 0.25] } as Pose, idle: { armL: [0.5, 0.1, 1.3, 0.3], armR: [0.42, 0.34, 0.62, 0.25], head: [0.12] } as Pose },
    { one: tall, cell: 7, from: 0.16, to: 0.4, at: [0.36, F, B + 0.5] as V3, board: PI + 0.45, rest: 0.45, reach: REACH, idle: { armL: [0.3, 0.12, 1.3, 0.6], armR: [0.35, 0.2, 1.45, 0.9], head: [0, 0.05, -0.2] } as Pose },
    { one: host, cell: 8, from: 0.28, to: 0.54, at: [1.85, F, B + 0.5] as V3, board: PI + 0.45, rest: -0.31, reach: REACH, idle: poses.talk as Pose },
  ].map((act) => {
    const { one, cell, at, board: a, reach } = act, spot = new THREE.Vector3(), way = new THREE.Quaternion(), k = new THREE.Vector3();
    one.position.set(...at); one.rotation.y = a; one.hands.L.add(new THREE.Object3D()); one.pose(reach); one.updateMatrixWorld(true);
    one.hands.L.matrixWorld.decompose(spot, way, k);
    const held = notes(ink, 4, 3, [{ cell, at: [0, 0, 0] }]), stuck = notes(ink, 4, 3, [{ cell, at: [0, 0, 0], tilt: 0.05 }]);
    held.quaternion.copy(way.invert()); held.scale.setScalar(1 / k.x); one.hands.L.clear(); one.hands.L.add(held);
    stuck.position.set(spot.x, spot.y, B - 0.02);
    return { ...act, held, stuck };
  });
  yield;
  const root = group([0, 0, 0], floor, group([0, 0, 0], wall, board, pinned, ...acts.map((a) => a.stuck)), group([0, 0, 0], side, view), group([0, 0, 0], things, mac, visit, seat, writer), group([0, 0, 0], wheels, tall, host), group([0, 0, 0], asker, friend));
  return {
    root,
    views: [{ eye: [-3.8, 7.2, 17.6], at: [-0.3, 2.05, 0] }, { eye: [3, 6.8, 17.4], at: [0.05, 2.05, 0] }],
    alive: true,
    update({ p, time, light }) {
      light.from = [mix(-8, -3, p), 15, 13];
      const w = Math.sin(time * 1.7), ask = easeOut(p, 0.44, 0.52, 0.66, 0.74), answer = ease(p, 0.66, 0.75), go = ease(p, 0.54, 0.7), step = along([[1.85, B + 0.5], [1.3, -0.45]], go, H);
      acts.forEach(({ one, from, to, board: a, rest, reach, idle, held, stuck }, i) => {
        const t = clamp((p - from) / (to - from)), at = easeOut(t, 0, 0.36, 0.6, 1), arm = easeOut(t, 0.16, 0.44, 0.54, 0.8), up = t >= 0.5;
        held.visible = !up; stuck.visible = up;
        one.rotation.y = mix(rest, a, at);
        const calm: Pose = up ? idle : i ? HOLD : { ...idle, armL: HOLD.armL }, sway = Math.sin(time * 1.1 + i * 2) * 0.03;
        let now = between({ ...calm, head: [(calm.head?.[0] ?? 0) + sway, calm.head?.[1] ?? 0, calm.head?.[2] ?? 0] }, reach, arm);
        if (one === host) {
          // Over to the visitors
          one.position.x = step.x; one.position.z = step.z; one.rotation.y = mix(one.rotation.y, 0.75, answer);
          now = between(go > 0 && go < 1 ? walking(step.turns, Math.min(1, go * 8, (1 - go) * 8)) : now, { armL: [0.75 + w * 0.14, 0.35, 1.15 - w * 0.12, -0.3], armR: [0.5 - w * 0.12, 0.2, 1.35 + w * 0.1, 0.2], head: [0.04 + w * 0.03, 0.04, 0.12] }, answer);
        }
        // The others turn to listen.
        if (i === 1) now = between(now, { ...idle, head: [0.02 + sway, 0, 0.55] }, answer * (1 - arm));
        one.pose(now);
      });
      const nod = Math.max(0, Math.sin(time * 2.2)) * 0.1 * answer;
      asker.pose(between({ armL: [0.35, 0.05, 1.2, 0.5], armR: [0.05, 0.13, 0.25], head: [nod, 0.04, 0] }, { armL: [0.35, 0.05, 1.2, 0.5], armR: [0.35, 2.7, 0.2 + w * 0.05, -1.57], head: [-0.08, 0.05, 0] }, ask));
      friend.pose({ armL: [0.4, 0.12, 1.5, 0.7], armR: [0.35, 0.05, 1.25, 0.5], head: [0.03 + nod * 0.7, -0.04, 0.05], back: [0, 0.02] });
      const write = Math.sin(time * 7) * 0.05 * (1 - ask), look = ease(p, 0.46, 0.56);
      writer.pose({ ...poses.sit, armL: [0.75, 0.12, 0.72, 0.4], armR: [0.85 + write, 0.06, 0.66, 0.35 + write], back: [0.16 * (1 - look)], head: [0.36 * (1 - look), 0, look * 0.45] });
      return true;
    },
  };
}

/** The head of someone in a hijab: one soft cloth around the face and over the shoulders. Wear it on a figure with no hair. */
function hijab(one: Mover, color: string) {
  const hood = new THREE.SphereGeometry(0.177, 28, 16, 0, PI * 2, 0, 2.2).rotateX(-PI / 2 + 0.06), p = hood.attributes.position;
  // Folds that deepen towards the neck
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), low = ease(-y, -0.02, 0.17), k = 1 + 0.035 * low * Math.sin(Math.atan2(x, -p.getZ(i)) * 9); p.setXYZ(i, x * k * (1 - low * 0.05), y * 1.1, p.getZ(i) * 1.03 * k); }
  hood.computeVertexNormals();
  const rim = solid(new THREE.TorusGeometry(0.139, 0.0135, 8, 40).scale(1, 1.12, 1.6), color, [0, -0.005, 0.11]), band = solid(new THREE.TorusGeometry(0.128, 0.008, 6, 40).scale(1, 1.12, 1), "#e4ddd0", [0, -0.005, 0.118]);
  const cape = new THREE.LatheGeometry([[0.205, -0.21], [0.212, -0.195], [0.198, -0.12], [0.168, -0.05], [0.13, 0.02], [0.128, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 44).scale(1, 1, 0.92), q = cape.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(x, z), low = ease(-q.getY(i), -0.05, 0.2), k = 1 + 0.03 * Math.sin(a * 11 + 0.6) * low; q.setXYZ(i, x * k, q.getY(i) - 0.055 * low * Math.max(0, Math.cos(a)), z * k); }
  cape.computeVertexNormals();
  // One end crosses under the chin and lies over the shoulder.
  const swathe = [[0, 0.024], [0.03, 0.017], [-0.03, 0.017]].map(([dy, r]) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.128, 0.1, 0.05], [-0.075, 0.035, 0.128], [0.02, -0.005, 0.158], [0.1, -0.055, 0.15], [0.165, -0.14, 0.11]].map(([x, y, z]) => new THREE.Vector3(x, y + dy, z))), 20, r, 7), color));
  const front = group([0, 1.03, 0], solid(cape, color), ...swathe), head = group([0, 1.215 - 1.06, 0], solid(hood, color), rim, band), neck = group([0, 1.06, 0], head), back = group([0, 0.6, 0], group([0, -0.6, 0], fuse(front, 0.05), neck));
  neck.children[0] = fuse(head, 0.05); neck.children[0].parent = neck;
  back.rotation.order = neck.rotation.order = "ZXY";
  one.children[0].add(back);
  const bend = one.pose;
  return Object.assign(one, { pose: (next: Pose) => { bend(next); const { back: b = [], head: h = [] } = next; back.rotation.set(b[0] ?? 0, b[2] ?? 0, -(b[1] ?? 0)); neck.rotation.set(h[0] ?? 0, h[2] ?? 0, -(h[1] ?? 0)); } });
}
/** An ordinary chair that can be fused with the rest. `h` is the height of the person it suits. */
const seat = (h: number, color: Color, leg: Color, at: V3, a: number) => size(turn(group(at, cube(0.4, 0.05, 0.4, color, [0, 0.215, 0.02]), cube(0.4, 0.24, 0.045, color, [0, 0.5, -0.2]), ...[-0.17, 0.17].flatMap((x) => [cube(0.035, 0.22, 0.035, leg, [x, 0, 0.18]), cube(0.035, 0.7, 0.035, leg, [x, 0, -0.17])])), a), h);
/** From one angle to another the short way round. */
const swing = (a: number, b: number, t: number) => a + (((((b - a + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI) * t;
/** Applause that anyone can join in, sitting or standing. */
const clap = (time: number, i: number): Pose => { const s = Math.max(0, Math.sin(time * (8 + noise(i) * 2) + i * 2)) * 0.16; return { armL: [0.95, 0.05, 0.95, 0.72 - s], armR: [0.95, 0.05, 0.95, 0.72 - s] }; };

/* One club room over four years. It starts with a sign-up table and more people come in at the door each year. */
type Spot = { at: [x: number, z: number]; yaw: number; via?: [x: number, z: number][]; sit?: [x: number, z: number] }; // `sit` is where someone stands before they sit down
function* blda(): Making {
  const F = 0.2, WALL = -3, H = 1.2, DARK = "#0b2536", PAPER = "#f1e9da", MAPLE = "#cf9a56";
  const [X, Y, W, T] = [-0.6, 1.36, 3, 1.72]; // the screen
  const wall = still([0, 0, 0], cut((s) => { s.moveTo(-4.68, F); s.lineTo(-4.68, F + 2.12); s.lineTo(-3.82, F + 2.12); s.lineTo(-3.82, F); s.lineTo(4.9, F); s.lineTo(4.9, F + 3.9); s.lineTo(-4.9, F + 3.9); s.lineTo(-4.9, F); s.closePath(); const hole = new THREE.Path(); [[-1, 0], [-1, 1], [1, 1], [1, 0]].forEach(([x, y], i) => hole[i ? "lineTo" : "moveTo"](X + x * (W / 2 + 0.05), Y - 0.05 + y * (T + 0.1))); s.holes.push(hole); }, 0.12, PAPER, [0, 0, WALL], 0),
    ...range(8).map((i) => cube(1.05, 0.72, 0.05, i % 3 ? MAPLE : "#d6a463", [-3.27 + i * 1.09, F + 0.08, WALL + 0.07])), cube(8.72, 0.05, 0.08, OAK, [0.54, F + 0.82, WALL + 0.08]), cube(8.72, 0.08, 0.07, BARK, [0.54, F, WALL + 0.08]),
    // The door stands open to the hall.
    ...[-4.7, -3.8].map((x) => cube(0.08, 2.16, 0.18, OAK, [x, F, WALL + 0.02])), cube(0.98, 0.08, 0.18, OAK, [-4.25, F + 2.12, WALL + 0.02]), turn(group([-4.66, F, WALL + 0.1], cube(0.86, 2.08, 0.05, "#8c5a2b", [0.43, 0.02, 0]), cube(0.3, 1.1, 0.06, "#cfe3e6", [0.55, 0.8, 0]), cube(0.12, 0.03, 0.12, STEEL, [0.76, 0.98, 0.02])), -1.78), cube(1.9, 2.7, 0.06, "#e2cfa9", [-4, F, -4.15]), cube(1.9, 0.07, 0.8, "#b98a4d", [-4, F - 0.075, -3.8]),
    ...[[W + 0.2, 0.1, Y - 0.1], [W + 0.2, 0.1, Y + T]].map(([w, h, y]) => cube(w, h, 0.12, "#2b3338", [X, y, WALL + 0.05])), ...[-1, 1].map((s) => cube(0.1, T, 0.12, "#2b3338", [X + s * (W / 2 + 0.05), Y, WALL + 0.05])));
  yield;
  const carpet = flat(sheet(9.3, 5.6, (c) => { range(420).forEach((i) => { c.fillStyle = ["#2a6a68", "#214f56", "#d98b3d", "#3f7f6d", "#c9653f", "#1d4a50"][Math.floor(noise(i, 3) ** 1.6 * 6)]; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(noise(i) * 9.3, noise(i, 2) * 5.6, 0.12 + noise(i, 4) * 0.36, 0.03 + noise(i, 5) * 0.07, 0.35, 0, 7); c.fill(); }); }, [0, 0, 0], "#245a5e"), [0, F + 0.012, 2.55]);
  carpet.geometry.dispose();
  // Its front corners are round, like those of the ground under it.
  const pile = new THREE.ShapeGeometry(new THREE.Shape().moveTo(-4.65, 5.6).lineTo(-4.65, 1.05).absarc(-3.6, 1.05, 1.05, PI, PI * 1.5).absarc(3.6, 1.05, 1.05, PI * 1.5, 0).lineTo(4.65, 5.6)), on = pile.attributes.position;
  range(on.count).forEach((i) => pile.attributes.uv.setXY(i, on.getX(i) / 9.3 + 0.5, on.getY(i) / 5.6));
  carpet.geometry = pile; carpet.rotation.x = -PI / 2; carpet.castShadow = false;
  // The stage is 1 step up and its ramp climbs 1 in 12.
  const S = 0.16, FOOT = 0.02, TOP = 1.94, slope = Math.atan(S / (TOP - FOOT));
  const stage = still([0, F, 0], cube(2.8, S, 1.5, OAK, [3.34, 0, -2.18]), ...range(6).map((i) => cube(2.78, 0.006, 0.014, BARK, [3.34, S, -2.8 + i * 0.25])), cube(2.8, 0.05, 0.03, C.gold, [3.34, S - 0.06, -1.42]), cut((s) => { s.moveTo(FOOT, 0); s.lineTo(TOP, 0); s.lineTo(TOP, S); s.lineTo(FOOT, 0.004); s.closePath(); }, 0.92, OAK, [0, 0, -2.42], 0),
    ...[-2.86, -1.98].flatMap((z) => [turn(cube(TOP - FOOT, 0.03, 0.03, STEEL, [(FOOT + TOP) / 2, S / 2 + 0.52, z]), 0, 0, slope), turn(cube(TOP - FOOT, 0.05, 0.03, STEEL, [(FOOT + TOP) / 2, S / 2 + 0.02, z]), 0, 0, slope), ...range(4).map((i) => cube(0.026, 0.54, 0.026, STEEL, [FOOT + 0.06 + i * 0.6, i * 0.05, z]))]),
    rod(0.2, 0.2, 0.035, C.paper, [4.1, S + 0.52, -2.2], 24), rod(0.022, 0.022, 0.52, "#3b4a52", [4.1, S, -2.2], 8), rod(0.14, 0.14, 0.02, "#3b4a52", [4.1, S, -2.2], 18), rod(0.035, 0.03, 0.11, "#bfe0e6", [4.04, S + 0.555, -2.16], 10), shrub(0.95, [4.42, S + 0.26, -2.6]), rod(0.17, 0.13, 0.28, C.navy, [4.42, S, -2.6], 16));
  yield;
  // A cabinet for the award, the table and the rows of chairs
  const ring = (r: number, a: number): [number, number] => [1 + r * Math.sin(a), -2.6 + r * Math.cos(a)], rows: [number, number][] = [[2.4, -0.87], [2.4, 0.29], [2.4, 0.87], [3.5, -0.84], [3.5, -0.28], [3.5, 0.28], [3.5, 0.84]];
  const [TX, TZ, TT] = [-2.75, 1.72, F + 0.66], desk = { at: [TX + 0.1, TZ - 0.74], yaw: 0.12, sit: [TX + 0.62, TZ - 0.8] } satisfies Spot;
  const things = still([0, 0, 0], group([0, 0, -0.55], ground(10, 6.6, "#b98a4d")), box(1.12, 0.92, 0.44, OAK, [-3.05, F, -2.68], 0.02), ...[-0.27, 0.27].flatMap((x) => [cube(0.48, 0.72, 0.02, "#b98144", [-3.05 + x, F + 0.1, -2.45]), cube(0.03, 0.12, 0.03, STEEL, [-3.05 + x * 0.18, F + 0.42, -2.435])]), cube(1.2, 0.05, 0.5, "#8e6331", [-3.05, F + 0.92, -2.68]),
    ...rows.map(([r, a]) => { const [x, z] = ring(r, a); return seat(H, C.navy, "#aab3b5", [x, F, z], a - PI); }),
    box(2, 0.06, 0.78, C.paper, [TX, TT - 0.06, TZ], 0.02), cube(1.94, 0.6, 0.7, C.navy, [TX, F, TZ]), ...[-0.7, 0.85].flatMap((x, i) => [turn(cube(0.27, 0.015, 0.4, OAK, [TX + x, TT, TZ + 0.08]), 0.1 - i * 0.12), turn(cube(0.22, 0.006, 0.34, "#fdfcf6", [TX + x, TT + 0.015, TZ + 0.09]), 0.1 - i * 0.12)]), ...range(5).map((i) => cube(0.16, 0.003, 0.012, C.navy, [TX - 0.7, TT + 0.021, TZ + i * 0.05])), rod(0.06, 0.05, 0.13, C.gold, [TX - 0.88, TT, TZ - 0.22], 12), ...range(4).map((i) => turn(rod(0.01, 0.01, 0.2, [BRICK, C.teal, C.paper, C.pine][i], [TX - 0.89 + i * 0.012, TT + 0.05, TZ - 0.22], 6), 0, 0, (i - 1.5) * -0.14)), ...range(6).map((i) => turn(cube(0.24, 0.008, 0.32, i % 2 ? "#e9f1ec" : C.mint, [TX - 0.36, TT + i * 0.009, TZ - 0.1]), (noise(i) - 0.5) * 0.14)));
  yield;
  const cloth = flat(sheet(1.9, 0.56, (c) => { c.fillStyle = C.paper; c.textAlign = "center"; c.font = "500 0.34px ClubSans, Arial, sans-serif"; c.fillText("Join BLDA", 0.95, 0.4); }, [0, 0, 0], C.navy), [TX, F + 0.02, TZ + 0.34]);
  const cup = still([0, 0, 0], cube(0.3, 0.14, 0.24, C.navy), cube(0.2, 0.06, 0.01, C.gold, [0, 0.04, 0.122]), rod(0.035, 0.085, 0.12, C.gold, [0, 0.14, 0], 14), solid(new THREE.LatheGeometry([[0.0001, 0], [0.05, 0.01], [0.12, 0.09], [0.15, 0.2], [0.165, 0.25], [0.145, 0.25], [0.12, 0.17], [0.0001, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 22), C.gold, [0, 0.25, 0]), ...[-1, 1].map((s) => solid(new THREE.TorusGeometry(0.07, 0.014, 7, 16, PI).rotateZ(-PI / 2 * s), C.gold, [s * 0.145, 0.4, 0])));
  const frame = group([0, 0, 0], still([0, 0, 0], cube(0.92, 0.66, 0.04, OAK, [0, -0.33, -0.028])), flat(sheet(1.66, 1.14, (c) => {
    c.lineWidth = 0.02; c.strokeStyle = C.gold; c.strokeRect(0.07, 0.07, 1.52, 1); c.fillStyle = C.navy; c.textAlign = "center"; c.font = "500 0.2px ClubSans, Arial, sans-serif"; c.fillText("Club of", 0.83, 0.4); c.fillText("the Year", 0.83, 0.63); c.font = "400 0.15px ClubSans, Arial, sans-serif"; c.fillText("BLDA 2023", 0.83, 0.88);
  }, [0, 0, 0], "#fdfcf6"), [0, -0.285, 0.001], 0.5));
  yield;
  // Its cloth comes down off a roller.
  const banner = flat(sheet(2.5, 1.02, (c) => { c.fillStyle = C.paper; c.textAlign = "center"; c.font = "500 0.36px ClubSans, Arial, sans-serif"; c.fillText("RossAbilities", 1.25, 0.5); c.font = "400 0.22px ClubSans, Arial, sans-serif"; c.fillText("Conference", 1.25, 0.8); bar(c, C.gold, 0, 0.95, 2.5, 0.07); }, [0, 0, 0], "#8a3f2c"), [3.34, F + 3.42, WALL + 0.16]);
  banner.geometry.translate(0, -1.02, 0);
  const weave = (banner.material as THREE.MeshLambertMaterial).map!, spool = still([0, 0, 0], turn(rod(0.055, 0.055, 2.66, "#3b4a52", [4.67, F + 3.44, WALL + 0.15], 12), 0, 0, PI / 2), ...[-1.3, 1.3].map((x) => cube(0.04, 0.12, 0.2, "#3b4a52", [3.34 + x, F + 3.38, WALL + 0.11])));
  yield;

  /* Sara Minkara joins by video from a study with a shelf and a plant. */
  const study = flat(sheet(3, 1.72, (c) => {
    bar(c, "#d9c7a6", 0, 0, 3, 1.72); bar(c, "#e6d8bd", 0, 0, 3, 0.5); bar(c, "#7a5230", 0.12, 0.18, 0.92, 1.6); range(4).forEach((r) => { bar(c, "#5e3d22", 0.17, 0.23 + r * 0.38, 0.82, 0.32); range(9).forEach((i) => { const h = 0.2 + noise(i, r) * 0.09; if (noise(i, r + 5) > 0.18) bar(c, ["#b5674a", "#67b8b3", "#0a3658", "#d2a54b", "#efe6d2"][Math.floor(noise(i, r + 9) * 5)], 0.2 + i * 0.085, 0.55 + r * 0.38 - h, 0.065, h); }); });
    bar(c, "#f7f4ec", 2.05, 0.2, 0.78, 0.86); bar(c, "#bfe0ea", 2.1, 0.25, 0.32, 0.76); bar(c, "#bfe0ea", 2.46, 0.25, 0.32, 0.76); range(9).forEach((i) => { c.fillStyle = ["#6f9a4e", "#5b8746"][i % 2]; c.beginPath(); c.arc(2.12 + noise(i, 2) * 0.64, 0.84 + noise(i, 3) * 0.12, 0.09, 0, 7); c.fill(); });
  }), [X - 0.06, Y - 0.3, WALL - 0.6], 1.22);
  yield;
  const sara = hijab(walker("#35607a", "#dcb083", 2.15, { hair: "none", seed: 3 }), "#fbfaf5");
  sara.position.set(X + 0.42, Y - 1.62, WALL - 0.5); sara.scale.z = 0.8;
  const tag = flat(sheet(1.5, 0.28, (c) => { c.fillStyle = C.paper; c.textBaseline = "middle"; c.font = "500 0.17px ClubSans, Arial, sans-serif"; c.fillText("Sara Minkara", 0.13, 0.15); }, [0, 0, 0], DARK), [X - W / 2 + 0.68, Y + 0.08, WALL + 0.005], 0.8);
  const off = cube(W + 0.08, T + 0.08, 0.02, paint(DARK, { transparent: true }), [X, Y - 0.04, WALL + 0.045]);
  [study, tag, off].forEach((o) => { o.castShadow = o.receiveShadow = false; });
  sara.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  yield;

  /* Where everyone is in 2022, 2023, 2025 and 2026. New people come in at the door. */
  const chairAt = (i: number, left: [number, number][] = []): Spot => { const [r, a] = rows[i], aisle = r - 0.5; return { at: ring(r, a), yaw: a - PI, sit: ring(r - 0.42, a), via: [...left, [-2.15, -1.55], ...range(Math.max(1, Math.round((a + 1.15) / 0.3))).map((k) => ring(aisle, -1.15 + k * 0.3)), ring(aisle, a)] }; };
  const stand = (x: number, z: number, yaw: number, via: [number, number][] = []): Spot => ({ at: [x, z], yaw, via });
  const plans: { spots: (Spot | undefined)[]; make: () => Mover; wheels?: boolean; lag: number[] }[] = [
    { spots: [desk, stand(-1.55, -1.35, -2.25, [[-2.2, 0.6], [-2.2, -0.4]]), { ...chairAt(3), via: [] }], lag: [0, 0.25], make: () => walker("#4f9188", wood(4), H, { seed: 2, hair: "curls", tint: "#2a1a12", legs: "#3b4a52" }) },
    { spots: [stand(TX - 1.3, TZ + 0.1, PI / 2), stand(-4.2, -0.75, 2.62, [[-4.25, 0.8]]), chairAt(4, [[-2.8, -1.3]])], lag: [0.1, 0.22], make: () => walker(BRICK, wood(9), H, { seed: 5, hair: "bob", tint: "#6b4426" }) },
    { spots: [stand(TX + 1.54, TZ + 0.1, -PI / 2), stand(-2.35, 0.15, -2.88, [[-1.3, 1]]), stand(2.42, -2.12, -0.12, [[-2.25, -1.5], [-0.7, -2.42], [0.1, -2.42], [1.9, -2.42]])], lag: [0.24, 0], wheels: true, make: () => roller(C.gold, wood(2), C.navy, 1.16, { seed: 4, hair: "short", tint: "#1c1714" }) },
    { spots: [undefined, stand(-3.52, -2.05, 0.3, [[-3.95, -2.1]]), chairAt(0, [[-3, -1.6]])], lag: [0, 0.16], make: () => walker("#e8e0cf", wood(5), H, { seed: 7, hair: "bun", tint: "#1c1714", legs: "#3b5568" }) },
    { spots: [undefined, stand(-2.32, -2.02, -0.25, [[-3.4, -1.75], [-2.6, -1.72]]), chairAt(1)], lag: [0.12, 0], make: () => walker("#6d8fb0", wood(1), 1.26, { seed: 8, hair: "short", tint: "#8f6234", glasses: true, legs: "#4a4238" }) },
    { spots: [undefined, stand(-1, -0.45, -2.3, [[-3.5, -1.5], [-1.9, -0.9]]), { ...chairAt(5), via: [-0.6, -0.3, 0].map((a) => ring(3, a)) }], lag: [0.24, 0.08], make: () => walker(C.mint, wood(12), H, { seed: 11, hair: "wrap", tint: "#b5674a", legs: C.navy }) },
    { spots: [undefined, undefined, chairAt(2, [[-3.6, -1.7]])], lag: [0.05], make: () => walker("#c97a5c", wood(16), H, { seed: 6, hair: "long", tint: "#3b2416" }) },
    { spots: [undefined, undefined, chairAt(6, [[-3.6, -1.7]])], lag: [0.15], make: () => walker("#3f6f8f", wood(3), 1.24, { seed: 9, hair: "short", tint: "#dcd9d2", beard: true }) },
    { spots: [undefined, undefined, stand(...ring(2.4, -0.29), -0.29 - PI, [[-3.6, -1.7], [-2.15, -1.55], ring(1.9, -1), ring(1.9, -0.6)])], lag: [0.27], wheels: true, make: () => roller(C.teal, wood(6), C.deep, 1.16, { seed: 10, hair: "bob", power: true, tint: "#3b2416" }) },
    { spots: [undefined, undefined, undefined, stand(-3.3, -0.35, 2.2, [[-3.9, -1.6]])], lag: [0.3], make: () => walker(C.pine, wood(7), 1.24, { seed: 14, hair: "short" }) },
    { spots: [undefined, undefined, undefined, stand(-1.05, 0.75, -2.9, [[-3.2, -1.4], [-2.4, 0.1]])], lag: [0.18], make: () => walker(C.honey, wood(8), H, { seed: 15, hair: "curls", tint: "#1c1714", legs: "#6e8a93" }) },
    { spots: [undefined, undefined, undefined, { ...desk, via: [[-3.7, -1.3], [-2.4, 0.2]] }], lag: [0], make: () => wathore(H) },
  ];
  const crew = yield* each(plans, ({ make }) => make());
  crew[2].hands.R.add(turn(group([0, 0, 0], rod(0.018, 0.016, 0.16, "#2b3338", [0, -0.02, 0], 8), solid(new THREE.SphereGeometry(0.032, 10, 8), "#1c1714", [0, 0.16, 0])), 0, 1.2));
  const mic = crew[2].hands.R.children[0];
  const stool = still([0, 0, 0], seat(H, C.navy, "#aab3b5", [desk.at[0], F, desk.at[1]], desk.yaw));
  yield;
  // What people carry in: a cup, a framed award and Wathore's laptop with a card
  const lid = group([0, 0.02, -0.14], cube(0.46, 0.29, 0.018, "#b9c0c2")), mac = turn(group([0, 0, 0], cube(0.46, 0.022, 0.3, "#c9cfd0"), cube(0.42, 0.005, 0.15, "#4a5a63", [0, 0.022, -0.03]), lid), 0), card = flat(sheet(0.96, 0.4, (c) => { c.fillStyle = C.navy; c.textAlign = "center"; c.font = "500 0.23px ClubSans, Arial, sans-serif"; c.fillText("Finance", 0.48, 0.28); }, [0, 0, 0], "#fdfcf6"), [0, 0, 0], 0.62), computer = group([0, 0, 0], mac, card);
  card.position.set(0.46, 0.01, 0.4); mac.rotation.y = PI + 0.1;
  const loads: { who: number; thing: THREE.Object3D; hold: V3; at: V3; yaw: number; reach: Pose; from: number }[] = [
    { who: 3, thing: cup, hold: [0, 0.72, 0.42], at: [-3.22, F + 0.97, -2.62], yaw: 0, reach: { armL: [1.2, -0.02, 0.35], armR: [1.2, -0.02, 0.35], back: [0.12] }, from: PI - 0.4 },
    { who: 4, thing: frame, hold: [0, 0.98, 0.4], at: [-2.86, F + 1.72, WALL + 0.12], yaw: 0, reach: { armL: [1.95, 0.05, 0.2], armR: [1.95, 0.05, 0.2] }, from: PI + 0.6 },
    { who: 11, thing: computer, hold: [0, 0.72, 0.4], at: [TX + 0.12, TT, TZ - 0.14], yaw: 0, reach: { armL: [0.95, 0.02, 0.5], armR: [0.95, 0.02, 0.5], back: [0.15] }, from: -0.7 },
  ];
  yield;
  const root = group([0, 0, 0], enter(things, "ground"), carpet, group([0, 0, 0], wall, banner, spool), stage, group([0, 0, 0], study, sara, tag, off), group([0, 0, 0], cloth, stool), cup, frame, computer, group([0, 0, 0], ...crew));
  const looks: V3[] = [[TX, 1, TZ + 1], [-3.05, 1.6, -2.6], [2.8, 1.2, -2.2], [X, 2.1, WALL]], hall: [number, number][] = [[-3, -3.6], [-4.25, -3.6], [-4.25, -2.5]], carried: Pose = { armL: [0.85, -0.02, 0.8, 0.12], armR: [0.85, -0.02, 0.8, 0.12] };
  const spot = new THREE.Vector3();
  let year = 0;
  yield;
  return {
    root,
    views: [{ eye: [-3.4, 7, 17.4], at: [-0.1, 1.85, -0.35] }, { eye: [3, 6.6, 17.6], at: [0.05, 1.85, -0.35] }],
    alive: true,
    update({ p, pick, time, dt, light }) {
      year = time ? year + clamp(pick - year, (-dt * Math.max(1, year - pick)) / 1.6, (dt * Math.max(1, pick - year)) / 3) : pick;
      const back = pick < year - 0.001, k = Math.min(2, Math.floor(year)), t = year - k, on = (i: number) => clamp(1 - Math.abs(year - i)), focus = looks[k].map((v, i) => mix(v, looks[k + 1][i], ease(t, 0.3, 0.8)));
      light.from = [mix(-9, -5, p), 16, 12];
      light.sun = 0.92 - 0.3 * on(3) - 0.12 * on(2); light.sky = 0.95 - 0.2 * on(3);
      light.lamp.at = [focus[0], focus[1] + 1.1, focus[2] + 1.7]; light.lamp.power = 5 + 5 * on(3); light.lamp.color = "#ffd9a0";
      crew.forEach((one, i) => {
        const { spots, wheels, lag } = plans[i], at = (n: number) => { for (let j = n; j >= 0; j--) if (spots[j]) return spots[j]; return undefined; }, a = at(k), b = at(k + 1), load = loads.find((l) => l.who === i);
        if (!b || (!a && !t)) { one.visible = false; return; }
        one.visible = true;
        const moving = a !== b, u = moving ? clamp((t - (lag[k] ?? lag[0])) / 0.7) : 1, h = one.scale.x;
        // Up from a chair, along the way, then down into the next chair or a last turn
        const out = a?.sit && moving ? ease(u, 0, 0.12) : 1, go = moving ? ease(u, a?.sit ? 0.08 : 0, load && !a ? 0.66 : 0.86) : 1, end = moving ? ease(u, 0.84, 1) : 1;
        const ahead = (s: Spot) => s.sit ?? s.at, way = along([...(a ? [ahead(a)] : hall), ...(moving ? b.via ?? [] : []), ahead(b)], go, h), much = Math.min(1, go * 12, (1 - go) * 12);
        let [x, z] = [way.x, way.z], yaw = way.yaw + (back ? PI : 0);
        if (!moving || go >= 1) yaw = load && !a ? swing(load.from, b.yaw, end) : swing(yaw, b.yaw, end); else if (a && go <= 0) yaw = a.yaw;
        if (a && moving) yaw = swing(a.yaw, yaw, ease(go, 0, 0.06));
        const down = b.sit ? end : 0, up = a?.sit && moving ? 1 - out : 0;
        if (down && go >= 1) { x = mix(x, b.at[0], down); z = mix(z, b.at[1], down); }
        if (up && a) { x = mix(x, a.at[0], up); z = mix(z, a.at[1], up); }
        const climb = wheels && z < -1.8 ? clamp((x - FOOT) / (TOP - FOOT)) : 0;
        one.position.set(x, F + climb * S, z); one.rotation.set(0, yaw - (wheels ? PI / 2 : 0), climb > 0 && climb < 1 ? slope : 0, "ZYX");
        if (!moving ? false : go > 0 && go < 1) {
          if (wheels) one.roll(way.turns * STRIDE * h * (back ? -1 : 1), much); else one.pose(walking(back ? -way.turns : way.turns, much, load && !a ? carried : {}));
        } else {
          // Everyone looks at what the year is about.
          const see = clamp(swing(0, Math.atan2(focus[0] - x, focus[2] - z) - yaw, 1), -0.95, 0.95), sway = Math.sin(time * 1.2 + i * 1.7) * 0.04;
          const calm: Pose = i === 0 ? { ...poses.talk, armL: [0.62 + sway * 2, 0.3, 1.1, -0.1] } : i === 1 || i === 2 ? { armL: [0.8, 0.02, 0.62 + Math.sin(time * 6) * 0.04 * on(0), 0.35], armR: [0.6, 0.1, 0.7, 0.4], back: [0.1], head: [0.3] } : [poses.relaxed, poses.crossed, poses.stand][i % 3];
          const glad = on(1) * (load ? 0 : 1), stage2 = i === 2 ? ease(year, 1.9, 2) : 0, table2 = i === 11 ? 1 : 0;
          let now = between(year < 1 && i < 3 ? calm : { ...(b.sit || wheels ? { armL: [0.5, 0.1, 0.85, 0.4], armR: [0.5, 0.1, 0.85, 0.4] } : calm), head: [-0.06 * on(3) + sway * 0.5, sway, see], back: [0] }, { ...clap(time, i), head: [0, sway, see] }, glad);
          if (load && i !== 11) now = between(now, i === 3 ? { armL: [0.2, 0.13, 0.4], armR: [1, 0.75, 0.3, -0.4], head: [0, 0.05, -0.1] } : { ...poses.clap, head: [0, 0, 0.1] }, on(1));
          if (stage2) now = between(now, { armL: [0.55 + sway * 4, 0.35, 1.05 - sway * 3, -0.2], armR: [0.62, 0.02, 1.95, 0.75], head: [0.02 + sway, 0.03, see * on(3)] }, stage2);
          if (table2) now = { armL: [0.78 + Math.sin(time * 9) * 0.03, 0.02, 0.72, 0.28], armR: [0.78 - Math.sin(time * 9) * 0.03, 0.02, 0.72, 0.28], back: [0.08], head: [0.24 + Math.sin(time * 0.6) * 0.05, 0, 0] };
          if (load && !a && end < 1) now = between(carried, load.reach, easeOut(u, 0.66, 0.76, 0.8, 0.9));
          const sat = Math.max(down, up);
          one.pose(sat && !wheels ? between({ ...now, drop: 0 }, seated(now), sat) : now);
        }
      });
      mic.visible = year > 1.9;
      // Things go from the hands that carry them to their place.
      loads.forEach(({ who, thing, hold, at, yaw }) => {
        const one = crew[who], first = plans[who].spots.findIndex(Boolean), u = clamp((year - first + 1 - plans[who].lag[0]) / 0.7), put = ease(u, 0.68, 0.8);
        thing.visible = u > 0;
        one.updateMatrix(); spot.set(...hold).applyMatrix4(one.matrix);
        thing.position.set(mix(spot.x, at[0], put), mix(spot.y, at[1], put) + Math.sin(put * PI) * 0.06, mix(spot.z, at[2], put)); thing.rotation.y = swing(one.rotation.y, yaw, put);
      });
      lid.rotation.x = mix(PI / 2, -0.35, clamp((year - 2.85) / 0.12)); card.visible = year > 2.8;
      const drop = Math.max(0.001, ease(year, 1.1, 1.6)); banner.scale.y = drop; banner.visible = drop > 0.01; weave.repeat.y = drop;
      const live = ease(year, 2.45, 2.8); (off.material as THREE.MeshLambertMaterial).opacity = 1 - live; off.visible = live < 1; sara.visible = study.visible = tag.visible = live > 0;
      if (live) { const q = Math.sin(time * 1.5) * 0.16, r = Math.sin(time * 1.1 + 1) * 0.16; sara.pose({ armL: [0.75 + q, 0.22, 1.35 - q, -0.05], armR: [0.7 + r, 0.22, 1.4 - r, 0.05], head: [0.03 + Math.sin(time * 1.9) * 0.03, Math.sin(time * 0.8) * 0.05, Math.sin(time * 0.5) * 0.12] }); }
      return true;
    },
  };
}

/* The first conference. Every way to take part is there from the start and each choice lights one: captions, an interpreter, a quiet room next door and someone watching at home. */
const CAPTIONS = ["Good morning, everyone.", "Welcome to the conference.", "Lunch is at noon."].map((line) => line.split(" "));
/** A print that shines like a screen. */
const lit = (m: THREE.Mesh) => { const ink = m.material as THREE.MeshLambertMaterial; ink.emissive.set("#ffffff"); ink.emissiveMap = ink.map; m.castShadow = m.receiveShadow = false; return ink; };
function* conference(): Making {
  const F = 0.2, S = 0.17, H = 1.15, WALL = -3.2, FOOT = -0.05, TOP = -2.1, FLOOR = "#2f5068", MAPLE = "#c98f4e", SAGE = "#7fa892", CLAY = "#d8a27c";
  const slope = Math.atan(S / (FOOT - TOP)), run = FOOT - TOP;
  // Strips of maple, with none behind the screen
  const hall = still([0, 0, 0], group([1.05, 0, -0.6], ground(8.4, 5.8, FLOOR)), cube(6.2, 3.7, 0.12, "#7d5228", [-0.05, F, WALL]), ...range(26).flatMap((i) => { const x = -3.04 + i * 0.239; return (Math.abs(x - 0.75) < 1.75 ? [[0.04, 1.9], [3.26, 0.4]] : [[0.04, 3.62]]).map(([y, h]) => cube(0.17, h, 0.05, i % 5 === 2 ? "#d6a263" : MAPLE, [x, F + y, WALL + 0.08])); }), cube(6.2, 0.08, 0.24, OAK, [-0.05, F + 3.7, WALL + 0.05]),
    // The rail for the lights
    ...[-2.4, 2.4].map((x) => cube(0.05, 0.05, 0.9, "#22313a", [x, F + 3.55, WALL + 0.5])), turn(rod(0.03, 0.03, 5.2, "#22313a", [2.6, F + 3.57, WALL + 0.9], 10), 0, 0, PI / 2), ...[-1.6, -0.3, 1, 2.1].map((x) => turn(rod(0.08, 0.11, 0.24, "#22313a", [x, F + 3.34, WALL + 0.93], 14), 0, 0.12)));
  yield;
  // The stage is 1 step up and its ramp climbs 1 in 12.
  const side = (x: number) => [turn(cube(0.03, 0.03, run, STEEL, [x, F + S / 2 + 0.52, (FOOT + TOP) / 2]), 0, slope), turn(cube(0.03, 0.05, run, STEEL, [x, F + S / 2 + 0.03, (FOOT + TOP) / 2]), 0, slope), ...range(4).map((i) => cube(0.028, 0.53, 0.028, STEEL, [x, F + 0.01 + i * 0.055, FOOT - 0.06 - i * 0.64]))];
  const stage = still([0, 0, 0], cube(5.05, S, 1.42, OAK, [0.43, F, -2.43]), cube(1.02, S, 1.02, OAK, [-2.61, F, -2.63]), ...range(6).map((i) => cube(5, 0.006, 0.014, BARK, [0.43, F + S, -3 + i * 0.23])), cube(5.05, 0.05, 0.03, C.gold, [0.43, F + S - 0.06, -1.71]),
    turn(cut((s) => { s.moveTo(FOOT, 0); s.lineTo(TOP, 0); s.lineTo(TOP, S); s.lineTo(FOOT, 0.004); s.closePath(); }, 0.96, "#b98a4d", [-2.61, F, 0], 0), -PI / 2), ...[-3.06, -2.15].flatMap(side), cube(0.03, 0.03, 1, STEEL, [-3.06, F + S + 0.52, -2.6]), cube(0.028, 0.53, 0.028, STEEL, [-3.06, F + S, -3.06]),
    box(0.62, 0.86, 0.36, BARK, [-0.2, F + S, -2.02]), turn(box(0.78, 0.05, 0.48, OAK, [-0.2, F + S + 0.84, -2.02]), 0, -0.14), turn(rod(0.01, 0.01, 0.24, TYRE, [-0.05, F + S + 0.9, -1.95], 6), 0, -0.5), rod(0.17, 0.13, 0.28, CLAY, [2.62, F + S, -2.75], 16), shrub(0.95, [2.62, F + S + 0.26, -2.75]));
  yield;
  // Words appear on the screen as they are said.
  const board = flat(sheet(3.5, 1.24, () => {}, [0, 0, 0], "#0b2536"), [0.75, F + 1.98, WALL + 0.26]), words = lit(board), page = (words.map!.image as HTMLCanvasElement).getContext("2d")!;
  const say = (n: number) => {
    let i = 0;
    while (n > CAPTIONS[i].length) { n -= CAPTIONS[i].length; i = (i + 1) % 3; }
    bar(page, "#0b2536", 0, 0, 3.5, 1.24); page.textAlign = "left"; page.fillStyle = C.gold; page.font = "500 0.15px ClubSans, Arial, sans-serif"; page.fillText("Live captions", 0.18, 0.27);
    page.fillStyle = "#b9c9d0"; page.font = "500 0.255px ClubSans, Arial, sans-serif"; page.fillText(CAPTIONS[(i + 2) % 3].join(" "), 0.18, 0.66); page.fillStyle = "#ffffff"; page.fillText(CAPTIONS[i].slice(0, n).join(" "), 0.18, 1.02); words.map!.needsUpdate = true;
  };
  const casing = still([0, 0, 0], cube(3.66, 1.4, 0.06, "#1b2930", [0.75, F + 1.9, WALL + 0.2]));
  yield;

  // Two curved rows, with a space at the end of the first for someone in a power chair
  const ring = (r: number, a: number): V3 => [0.15 + r * Math.sin(a), F, -2.5 + r * Math.cos(a)], rows: [number, number][] = [[2.85, -0.5], [2.85, -0.21], [2.85, 0.08], [2.85, 0.37], [3.85, -0.42], [3.85, -0.19], [3.85, 0.04], [3.85, 0.27], [3.85, 0.5]];
  const seats = still([0, 0, 0], ...rows.map(([r, a]) => seat(H, "#c9653f", "#aab3b5", ring(r, a), a - PI)), turn(rod(0.014, 0.014, 1.05, "#f7f6f1", [ring(3.85, 0.5)[0] + 0.33, F, ring(3.85, 0.5)[2] + 0.1], 8), 0.1, 0, 0.12));
  yield;
  const tops = [C.teal, C.gold, "#e8e0cf", "#6d8fb0", C.mint, C.honey, "#4f9188", "#e8e0cf", BRICK], hairs = ["curls", "bob", "short", "bun", "short", "wrap", "long", "curls", "short"] as const;
  const crowd = yield* each(rows, ([r, a], i) => { const one = walker(tops[i], wood(i * 5 + 2), H, { seed: i + 20, hair: hairs[i], tint: hairs[i] === "wrap" ? "#5b8f8a" : undefined, legs: i % 2 ? "#3b4a52" : undefined }); one.position.set(...ring(r, a)); one.rotation.y = a - PI; one.traverse((o) => { o.castShadow = false; }); return one; }); // their chairs cast the shadows
  const rider = roller(C.pine, wood(8), C.deep, H, { seed: 31, hair: "short", power: true, tint: "#d8d4cc" });
  rider.position.set(...ring(2.85, 0.74)); rider.rotation.y = 0.74 + PI / 2;
  yield;
  const guest = roller(C.gold, wood(12), C.navy, H, { seed: 8, hair: "curls", tint: "#2a1a12" });
  yield;
  const speaker = walker(C.mint, wood(3), H, { seed: 3, hair: "bob", tint: "#1c1714", legs: "#3b4a52" }), signer = walker("#17424b", "#d3a078", H, { seed: 5, hair: "bun", tint: "#5a3a22", legs: "#22313a" });
  speaker.position.set(-0.2, F + S, -2.44); signer.position.set(1.12, F + S, -2); signer.rotation.y = -0.06;
  yield;

  // The quiet room, behind its own wall
  const [QX, QZ] = [4.25, -2.05];
  const quiet = still([0, 0, 0], cube(2.05, 2.5, 0.12, SAGE, [4.22, F, WALL]), cube(0.14, 2.5, 2.8, "#6f9a86", [3.13, F, -1.86]), cube(0.2, 0.06, 2.86, OAK, [3.13, F + 2.5, -1.86]), cube(2.05, 0.06, 0.18, OAK, [4.25, F + 2.5, WALL]), rod(0.92, 0.92, 0.02, "#e6dcc4", [QX, F, QZ + 0.2], 40), rod(0.8, 0.8, 0.026, "#9dbfae", [QX, F, QZ + 0.2], 40),
    // A window onto trees
    cube(0.86, 0.92, 0.04, C.paper, [4.6, F + 0.98, WALL + 0.06]), ...[-1, 1].map((s) => cube(0.36, 0.8, 0.02, "#9cc7d6", [4.6 + s * 0.2, F + 1.04, WALL + 0.08])), ...range(6).map((i) => solid(gem(0.1 + noise(i) * 0.05, 1).scale(1, 1, 0.15), i % 2 ? "#5f9160" : "#4f8557", [4.33 + (i % 3) * 0.26, F + 1.14 + noise(i, 2) * 0.12, WALL + 0.1])),
    rod(0.02, 0.02, 1.52, C.deep, [3.5, F, -2.72], 10), rod(0.15, 0.15, 0.025, C.deep, [3.5, F, -2.72], 20), rod(0.21, 0.21, 0.03, OAK, [QX + 0.72, F + 0.42, QZ - 0.1], 24), rod(0.03, 0.03, 0.42, BARK, [QX + 0.72, F, QZ - 0.1], 10), mug(CLAY, [QX + 0.7, F + 0.45, QZ - 0.06]), rod(0.15, 0.12, 0.24, CLAY, [3.52, F, -1.55], 14), shrub(0.85, [3.52, F + 0.22, -1.55]));
  const plate = flat(sheet(1.62, 0.52, (c) => { c.fillStyle = C.paper; c.textAlign = "center"; c.font = "500 0.24px ClubSans, Arial, sans-serif"; c.fillText("Quiet space", 0.81, 0.34); }, [0, 0, 0], "#2f6b58"), [4.12, F + 1.99, WALL + 0.09], 0.72);
  yield;
  const bulb = paint("#ffe2a8", { emissive: "#ffcf70" }), shade = solid(new THREE.CylinderGeometry(0.11, 0.21, 0.24, 20), bulb, [3.5, F + 1.6, -2.72]), chair = turn(group([QX, F + 0.026, QZ], armchair(C.gold, H * 1.05)), -0.12);
  const rest = walker("#b98aa0", wood(6), H, { seed: 12, hair: "long", tint: "#3b2416" });
  rest.position.set(QX, F + 0.026, QZ + 0.02); rest.rotation.y = -0.12;
  const phones = still([0, 0.965, -0.07], solid(new THREE.TorusGeometry(0.185, 0.016, 8, 22, PI), "#f2ece0"), ...[-1, 1].map((s) => turn(rod(0.062, 0.062, 0.05, "#f2ece0", [s * 0.158 + (s > 0 ? 0.05 : 0), -0.02, 0], 16), 0, 0, PI / 2)));
  yield;

  // Someone at home watches on a laptop. The room has its own floor, apart from the hall.
  const [DX, DZ, turnTo] = [-4.72, -0.72, 1.05];
  const house = still([0, 0, 0], box(2.2, F, 2.7, "#c99a5b", [-4.42, 0, -0.45], 0.05), cube(2, 2, 0.1, CLAY, [-4.42, F, -1.62]), cube(0.1, 2, 2.1, "#c98f6b", [-5.4, F, -0.62]), cube(2.1, 0.06, 0.16, OAK, [-4.4, F + 2, -1.62]), cube(0.16, 0.06, 2.1, OAK, [-5.4, F + 2, -0.6]),
    cube(0.74, 0.84, 0.04, C.paper, [-3.98, F + 0.88, -1.56]), ...[-1, 1].map((s) => cube(0.3, 0.72, 0.02, "#a9d3e2", [-3.98 + s * 0.17, F + 0.94, -1.54])), ...[-1, 1].map((s) => cube(0.14, 1, 0.05, "#f2e3c4", [-3.98 + s * 0.44, F + 0.8, -1.52])), cube(0.9, 0.04, 0.2, OAK, [-4.95, F + 1.36, -1.48]), ...books(6, [-5.3, F + 1.4, -1.5], 3), rod(0.07, 0.055, 0.11, C.teal, [-4.62, F + 1.4, -1.47], 12), shrub(0.36, [-4.62, F + 1.5, -1.47]),
    turn(group([DX, 0, DZ], cube(1.1, 0.045, 0.56, OAK, [0, F + 0.55, 0]), ...[-0.5, 0.5].flatMap((x) => [-0.23, 0.23].map((z) => cube(0.045, 0.55, 0.045, BARK, [x, F, z]))), mug(C.gold, [-0.42, F + 0.595, 0.05])), turnTo), seat(H, C.teal, OAK, [DX + Math.sin(turnTo) * 0.72, F, DZ + Math.cos(turnTo) * 0.72], turnTo - PI),
    // A cat asleep on the rug
    rod(0.44, 0.44, 0.015, "#e6dcc4", [-3.95, F, 0.35], 32), turn(group([-3.95, F + 0.015, 0.35], solid(gem(0.15, 2).scale(1.35, 0.62, 1), "#e7e2d8", [0, 0.085, 0]), solid(gem(0.085, 2), "#e7e2d8", [0.16, 0.085, 0.1]), ...[-1, 1].map((s) => solid(new THREE.ConeGeometry(0.03, 0.06, 5), "#d9a16a", [0.17 + s * 0.045, 0.17, 0.09])), solid(new THREE.TorusGeometry(0.17, 0.025, 7, 16, 2.4).rotateX(PI / 2), "#d9a16a", [0, 0.03, 0.02])), -0.5));
  yield;
  const show = flat(sheet(1.6, 1, (c) => {
    bar(c, "#a87440", 0, 0, 1.6, 1); range(12).forEach((i) => bar(c, MAPLE, 0.02 + i * 0.135, 0, 0.1, 0.72)); bar(c, "#0b2536", 0.72, 0.1, 0.78, 0.3); bar(c, "#ffffff", 0.78, 0.18, 0.5, 0.05); bar(c, "#ffffff", 0.78, 0.28, 0.62, 0.05); bar(c, OAK, 0, 0.72, 1.6, 0.12); bar(c, FLOOR, 0, 0.84, 1.6, 0.16);
    ([[0.5, C.mint, "#8a5a3a"], [1.02, "#17424b", "#dfb08a"]] as const).forEach(([x, top, skin]) => { bar(c, top, x - 0.08, 0.47, 0.16, 0.26); c.fillStyle = skin; c.beginPath(); c.arc(x, 0.41, 0.08, 0, 7); c.fill(); }); bar(c, BARK, 0.4, 0.58, 0.2, 0.16);
  }), [0, 0.02, 0.012], 0.33), picture = lit(show), lid = group([0, 0.02, -0.17], cube(0.58, 0.37, 0.02, "#c9cfd0"), show), mac = turn(group([DX, F + 0.595, DZ], cube(0.58, 0.022, 0.36, "#c9cfd0"), cube(0.5, 0.005, 0.18, "#4a5a63", [0, 0.022, -0.02]), lid), turnTo);
  lid.rotation.x = -0.3;
  const viewer = walker(BRICK, wood(4), H, { seed: 16, hair: "curls", tint: "#1c1714", legs: "#6e8a93" });
  viewer.position.set(DX + Math.sin(turnTo) * 0.72, F, DZ + Math.cos(turnTo) * 0.72); viewer.rotation.y = turnTo - PI;
  yield;
  const spots = [-0.3, 1].map((x) => beam([x, F + 3.36, WALL + 0.92], [x + 0.1, F + S, -2.15], 0.62, "#ffeebc", 0.34, 0.09)), shine = glows(1, "#ffcf70", 0.9);
  const root = group([0, 0, 0], enter(hall, "ground"), stage, casing, board, seats, group([0, 0, 0], ...crowd, rider), group([0, 0, 0], speaker, signer, guest), group([0, 0, 0], quiet, plate), group([0, 0, 0], shade, chair, rest), enter(house, "ground"), group([0, 0, 0], mac, viewer), ...spots, shine);
  rest.add(phones);
  const signs = [[0.75, 0.22, 1.5, 0.55], [1.05, 0.5, 1.25, -0.25], [0.55, 0.65, 1.95, -0.55], [0.8, 0.75, 0.9, -0.3], [0.6, 0.2, 1.25, 0.6]];
  const lamps: V3[] = [[0.75, F + 2.9, -1.3], [1.3, F + 2.5, -0.5], [4.1, F + 1.9, -1.1], [-4.1, F + 1.8, 0.2]];
  let said = -1, was = 1, tick = 0;
  yield;
  return {
    root,
    views: [{ eye: [1, 6.8, 18.2], at: [-0.05, 1.75, -0.5] }, { eye: [4, 6.5, 18.1], at: [0, 1.75, -0.5] }],
    alive: true,
    update({ p, on, time, dt, light }) {
      const chosen = lamps.map((_, i) => on(i)), all = chosen.reduce((a, b) => a + b, 0) || 1, w = Math.sin(time * 1.3);
      light.from = [-6, 15, 13]; light.sun = 0.5; light.sky = 0.55; light.warm = "#ffe9c4";
      light.lamp.at = [0, 1, 2].map((k) => lamps.reduce((sum, at, i) => sum + (at[k] * chosen[i]) / all, 0)) as V3; light.lamp.power = 14; light.lamp.color = "#ffe2ae";
      words.emissiveIntensity = 0.35 + 0.6 * on(0); picture.emissiveIntensity = 0.45 + 0.5 * on(3); bulb.emissiveIntensity = 0.35 + 0.65 * on(2);
      spots[0].power(0.35 - 0.15 * on(0)); spots[1].power(0.35 - 0.15 * on(0) + 0.7 * on(1)); shine.set(0, 3.5, F + 1.72, -2.68, 0.25 + 0.4 * on(2));
      const n = (Math.floor(time * 2.4) + 7) % 11 || 11;
      if (n !== said) { said = n; say(n); }

      // Up the ramp, across the stage and round to face the hall
      const go = ease(p, 0.04, 0.58), way = along([[-2.61, 1.6], [-2.61, -2.62], [-1.35, -2.5]], go, H), round = ease(p, 0.57, 0.66), hello = easeOut(p, 0.66, 0.74, 0.9, 0.98), cheer = easeOut(p, 0.6, 0.68, 0.9, 0.98), climb = clamp((FOOT - way.z) / run);
      guest.position.set(way.x, F + climb * S, way.z); guest.rotation.set(climb > 0 && climb < 1 ? slope : 0, swing(way.yaw, 0.1, round) - PI / 2, 0, "XYZ");
      guest.roll(way.turns * STRIDE * H, go > 0 && go < 1 ? 1 : 0);
      if (round) guest.pose(between(poses.sit, { ...poses.sit, armL: [0.15, 2.45 + Math.sin(time * 6) * 0.14, 0.5], head: [0, 0, w * 0.1] }, hello));
      speaker.pose(between({ armL: [0.8 + w * 0.16, 0.4, 1 - w * 0.16, -0.25], armR: [0.65 - w * 0.12, 0.2, 1.15 + w * 0.12, 0.1], head: [0.03, 0.03, Math.sin(time * 0.6) * 0.25] }, { armL: [0.35, 0.2, 0.9, 0.3], armR: [0.55, 1.15 + w * 0.05, 0.35, -0.5], head: [0.02, 0, -0.6] }, cheer));
      const beat = (time + 2) * 1.55, k = Math.floor(beat), t = ease(beat % 1, 0.1, 0.75), arm = (m: number) => signs[(k * m) % 5].map((v, i) => mix(v, signs[((k + 1) * m) % 5][i], t));
      signer.pose({ armL: arm(1), armR: arm(2), head: [0.02, w * 0.06, w * 0.1] });
      // Most of the hall claps. A few wave raised hands, which is applause in ASL.
      const flutter = (i: number): Pose => { const f = Math.sin(time * 11 + i) * 0.35; return { armL: [0.1, 2.5, 0.5, f - 1.57], armR: [0.1, 2.5, 0.5, -f - 1.57] }; }, calm: Pose = { armL: [0.5, 0.1, 0.85, 0.4], armR: [0.5, 0.1, 0.85, 0.4] };
      const toward = (one: THREE.Object3D, yaw: number) => clamp(swing(0, Math.atan2(mix(0.2, guest.position.x, cheer) - one.position.x, -2.3 - one.position.z) - yaw, 1), -0.9, 0.9);
      // People who only breathe and sway take turns to move, which keeps the scene light.
      const breath = Math.sin(time * 0.8) * 0.02, moves = (i: number) => cheer > 0 || was > 0 || (dt > 0 && (i + tick) % 3 === 0);
      tick = (tick + 1) % 3;
      crowd.forEach((one, i) => { if (moves(i)) one.pose(seated({ ...between(calm, i % 4 === 1 ? flutter(i) : clap(time, i), cheer), head: [Math.sin(time * 0.9 + i * 2) * 0.03, 0, toward(one, one.rotation.y)] })); });
      if (moves(0)) rider.pose({ ...poses.sit, ...between(calm, clap(time, 4), cheer), head: [0, 0, toward(rider, rider.rotation.y + PI / 2)] });
      if (moves(1)) rest.pose(seated({ armL: [0.42, 0.1, 0.95, 0.75], armR: [0.42, 0.1, 0.95, 0.75], back: [-0.12 + breath] }));
      if (moves(2)) viewer.pose(seated({ ...between({ armL: [0.7, 0.05, 0.6, 0.35], armR: [0.35, 0.1, 1, 0.5], back: [0.08] }, clap(time, 7), cheer), head: [0.08 + breath, 0, w * 0.04] }));
      was = cheer;
      return true;
    },
  };
}

export const models: Models = { path, ross, blda, conference };
