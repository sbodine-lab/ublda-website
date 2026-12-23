import * as THREE from "three";
import { table } from "./table";
import { C, box, clamp, cut, ease, group, house, many, mix, noise, paint, person, polygon, range, rider, rod, size, solid, tree, turn, type Model, type Models, type V3, type View } from "./kit";
import { fuse, glow, sitter } from "./shim";

type Paint = string | THREE.Material;
type Dot = [number, number];
const { navy: NAVY, deep: DEEP, teal: TEAL, mint: MINT, gold: GOLD, sand: SAND, paper: PAPER, pine: PINE, honey: HONEY } = C;
const PI = Math.PI, BLUE = "#2d7a86", CLAY = "#c9805a", CREAM = "#fff3d6", LIGHT = "#ffd98a", AMBER = "#ffb93a", SLATE = "#29536e", GREEN = "#6aa883", SKINS = ["#8a5a3c", "#e3b98f", "#c4926a", "#5f3d2a", "#d9a678"], COATS = [GOLD, NAVY, PAPER, C.olive, PINE, CLAY, BLUE, TEAL];

/* Small parts: a sharp box, a round peg, a ball, a disc and a ring that face the viewer. */
const bit = (w: number, h: number, d: number, color: Paint, x = 0, y = 0, z = 0) => box(w, h, d, color, [x, y, z], 0);
const peg = (top: number, bottom: number, h: number, color: Paint, x = 0, y = 0, z = 0, sides = 12) => rod(top, bottom, h, color, [x, y, z], sides);
const orb = (r: number, color: Paint, x = 0, y = 0, z = 0, sides = 10) => solid(new THREE.SphereGeometry(r, sides, Math.ceil(sides * 0.7)), color, [x, y, z]);
const disc = (r: number, h: number, color: Paint, x = 0, y = 0, z = 0) => turn(peg(r, r, h, color, x, y, z, 24), 0, PI / 2);
const ring = (r: number, tube: number, color: Paint, x = 0, y = 0, z = 0) => solid(new THREE.TorusGeometry(r, tube, 6, 20), color, [x, y, z]);
const squash = <T extends THREE.Object3D>(o: T, x: number, y: number, z = x) => { o.scale.set(x, y, z); return o; };
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const one = (...parts: THREE.Object3D[]) => fuse(group([0, 0, 0], ...parts));
const shape = (...parts: THREE.Object3D[]) => (one(...parts).children[0] as THREE.Mesh).geometry;
/** Many copies of a shape that has its own colors. */
const flock = (n: number, ...parts: THREE.Object3D[]) => { const m = many(shape(...parts), n, "#ffffff"); (m.material as THREE.MeshStandardMaterial).vertexColors = true; return m; };
/** Flat paper triangles, three corners each. */
const mold = (at: ArrayLike<number>, color: Paint, tints?: number[]) => {
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  if (tints) g.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
  g.computeVertexNormals();
  return flat(solid(g, color));
};
/** Bones with round joints, as in a finger. */
const limb = (color: Paint, thick: number[], ...joints: V3[]) => joints.flatMap((at, i) => {
  const joint = orb(thick[i], color, ...at, 14);
  if (!i) return [joint];
  const b = new THREE.Vector3(...at), a = new THREE.Vector3(...joints[i - 1]), way = b.clone().sub(a), bone = solid(new THREE.CylinderGeometry(thick[i], thick[i - 1], way.length(), 14), color);
  bone.position.copy(a.add(b).multiplyScalar(0.5)); bone.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, way.normalize());
  return [joint, bone];
});
/** A drawn line, packed small. Two letters are a step right and a step up, in
    twentieths, with "O" for none: String.fromCharCode(79 + step). */
const dots = (steps: string, x = 0, y = 0, grid = 0.05): Dot[] => range(steps.length / 2).map((i) => [(x += (steps.charCodeAt(i * 2) - 79) * grid), (y += (steps.charCodeAt(i * 2 + 1) - 79) * grid)]);
const card = (steps: string, depth: number, color: Paint, at?: V3) => cut(polygon(dots(steps)), depth, color, at, 0);
const ink = (color: string) => new THREE.Color(color);
/** Up and down again. */
const hop = (t: number) => Math.sin(clamp(t) * PI);
/** Goes a little too far, then settles. */
const spring = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.7 * t ** 3 + 1.7 * t * t; };
const set = (o: THREE.Object3D, x: number, y: number, z: number, s = 1, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(s, 1e-4)); o.visible = s > 0.001; };
/** Floorboards. */
const boards = (w: number, d: number, color: string, gap: string) => [box(w, 0.14, d, color, [0, 0, 0], 0.05), ...range(8).map((i) => bit(w - 0.1, 0.02, 0.03, gap, 0, 0.13, d * (i / 8 - 0.44)))];
/** An open laptop with something on its screen. */
const laptop = (glass: Paint, ...picture: THREE.Object3D[]) => one(box(2.7, 0.14, 1.7, NAVY, [0, 0, 0.45]),
  turn(group([0, 0.1, -0.38], box(2.7, 1.8, 0.1, NAVY), bit(2.48, 1.58, 0.03, glass, 0, 0.11, 0.05), ...picture), 0, -0.22));

/* The screen is a deep paper theatre with Colorado inside. What people gave
   leaves its sill, turns to coins on the way and ends as a voice. */
function call(): Model {
  // The two sides of every fold have their own paint, so the sun can change sides.
  const sides = [0, 1, 2].map(() => paint("#ffffff", { vertexColors: true })), c = ink(""), haze = ink("#e6eedd");
  /* Folded paper. A fourth number marks snow. */
  const folds = (corners: number[][], color: (y: number) => THREE.Color, side: number) => mold(corners.flatMap((v) => v.slice(0, 3)), sides[side], corners.flatMap(([, y, , snow]) => (snow ? [1, 0.97, 0.9] : color(y).toArray())));
  const blend = (a: number[], b: number[], t: number, z = 0, snow = 0) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + z, snow];
  const ridges = ([["#7fb3c4", 1.9, "Oucca=quk/kee;a[[?"], ["#3c8a94", 2.2, "Oewgg7q_g=omi5"], ["#1f6a5f", 9, "Oi_Um;gUcFgVgIi__G"]] as const).map(([color, snow, line], k) => {
    const rock = ink(color), faces: number[][][] = [[], []], points = dots(line, -4.5);
    for (let i = 1; i < points.length; i += 2) [points[i - 1], points[i + 1]].forEach(([x, y], s) => {
      const add = (a: number[], b: number[], d: number[]) => faces[s].push(...(s ? [b, a, d] : [a, b, d]));
      const top = [...points[i], 0], foot = [top[0] + noise(i, k) - 0.5, 0, 0.6], edge = [top, [x, y, 0], [x, 0, 0.2], foot], middle = blend(blend(top, edge[1], 0.55), foot, 0.4, (noise(i, 5 + s) - 0.4) * 0.3);
      edge.forEach((a, n) => add(a, edge[(n + 1) % 4], middle));
      if (top[1] < snow) return;
      const peak = blend(top, top, 0, 0.03, 1), a = blend(top, edge[1], 0.4, 0.03, 1), b = blend(top, foot, 0.36, 0.03, 1), dip = blend(a, b, 0.5, 0.03, 1);
      dip[1] += 0.2;
      add(peak, a, dip); add(peak, dip, b);
    });
    return group([0, 1.6, k * 0.58 - 4.35], ...faces.map((f, s) => folds(f, (y) => c.copy(haze).lerp(rock, ease(y, -0.4, 1.5)), s)));
  });
  const sky = folds([[-4.6, 0, 0], [4.6, 0, 0], [4.6, 5, 0], [-4.6, 0, 0], [4.6, 5, 0], [-4.6, 5, 0]], (y) => c.set(CREAM).lerp(ink("#4fabc0"), y / 5), 2);
  sky.position.set(0, 1.6, -4.75);
  const light = paint(GOLD, { emissive: AMBER, emissiveIntensity: 0.55 }), halo = glow(1.4, CREAM, 0.9);
  halo.position.z = -0.08;
  const sun = group([0, 0, 0], halo, flat(solid(shape(disc(0.5, 0.06, GOLD), ...range(14).map((i) => turn(group([0, 0, 0], peg(0, 0.08, 0.36, GOLD, 0, 0.6, 0, 3)), 0, 0, (i * PI) / 7))), light)));

  // A meadow slopes down to the sill, with a river.
  const meadow = turn(group([0, 1.62, -2.42], bit(9, 1.8, 0.04, GREEN), card("IOgOKU@TLTVUIUJVLOSGSJFIPHXK", 0.03, "#a6dad0", [0, 0, 0.03])), 0, -1.05);
  const pines = flat(flock(22, peg(0.03, 0.04, 0.16, "#6b4a35"), peg(0, 0.26, 0.5, PINE, 0, 0.12, 0, 7), peg(0, 0.2, 0.42, "#2a7363", 0, 0.4, 0, 7)));
  pines.place((o, i) => { const t = noise(i, 2); set(o, (i % 2 ? 1 : -1) * mix(1.3, 4.2, noise(i, 4)), 1.62 + t * 0.82, -2.6 - t * 1.4, (0.75 + noise(i, 6) * 0.6) * (1 - t * 0.35), i); });
  const clouds = flat(flock(4, ...[-0.34, 0, 0.36].map((x, i) => squash(orb(i === 1 ? 0.34 : 0.25, PAPER, x), 1, 0.75)), peg(0.008, 0.008, 1.3, PAPER, 0, 0, 0, 4)));
  const balloon = flat(one(...range(8).map((i) => solid(new THREE.SphereGeometry(0.42, 3, 10, (i * PI) / 4, PI / 4), i % 2 ? PAPER : CLAY)), peg(0.16, 0.1, 0.2, CLAY, 0, -0.51), bit(0.17, 0.13, 0.17, SKINS[0], 0, -0.72)));
  // The frame has the buttons of a call and a little camera that shows the room.
  const frame = flat(one(...[1.3, 6.5].map((y, i) => box(9.7, 0.32, 3.3 - i * 0.6, NAVY, [0, y, -3.25 - i * 0.3])), ...[-4.68, 4.68].map((x) => box(0.34, 5.2, 2.7, NAVY, [x, 1.45, -3.55])), bit(9.4, 5.2, 0.06, DEEP, 0, 1.5, -4.86), ...[-3.4, 3.4].map((x) => bit(0.4, 1.3, 1, NAVY, x, 0.1, -3.6)),
    ...[CLAY, PAPER, TEAL].map((color, i) => disc(0.11, 0.05, color, (i - 1) * 0.36, 1.45, -1.61)), box(0.62, 0.26, 0.3, DEEP, [0, 6.8, -2.5]), disc(0.09, 0.05, TEAL, 0, 6.93, -2.36)));

  const bear = SKINS[2];
  const goods = [
    [peg(0.2, 0.24, 0.07, NAVY), peg(0.035, 0.035, 0.5, NAVY), peg(0.15, 0.32, 0.36, HONEY, 0, 0.46, 0, 16)],
    [card("KOWOOXRMQRJSMOMNMPMOJKQLRQ", 0.12, PAPER), bit(0.41, 0.1, 0.14, TEAL, 0, 0.22)],
    [orb(0.3, CLAY, 0, 0.26, 0, 14), peg(0.12, 0.15, 0.06, HONEY, 0, 0.5), turn(peg(0.035, 0.08, 0.34, CLAY, 0.22, 0.24), 0, 0, -0.75), ring(0.15, 0.035, CLAY, -0.32, 0.3)],
    [NAVY, GOLD, BLUE].flatMap((color, i) => [turn(bit(0.7 - i * 0.1, 0.14, 0.5, color, 0, i * 0.14), i * 0.3), turn(bit(0.68 - i * 0.1, 0.09, 0.5, PAPER, 0.03, 0.03 + i * 0.14, 0.01), i * 0.3)]),
    [orb(0.23, bear, 0, 0.22), orb(0.18, bear, 0, 0.58), orb(0.08, HONEY, 0, 0.54, 0.14), ...[-1, 1].flatMap((k) => [orb(0.07, bear, k * 0.14, 0.73), orb(0.08, bear, k * 0.23, 0.3, 0.08), orb(0.1, HONEY, k * 0.14, 0.09, 0.18)])]].map((parts) => flat(one(...parts)));
  const spots = [-3.6, -2.4, -1.2, 2, 3.3], turns = [3, 1, 4, 0, 2];
  const money = many(shape(peg(0.44, 0.44, 0.12, PAPER, 0, 0, 0, 22)), 10, (i) => (i % 2 ? GOLD : HONEY));
  const waves = flat(many(new THREE.TorusGeometry(1, 0.055, 6, 14, 1.3).rotateZ(-0.15), 3, PAPER));
  const voice = group([0, 0, 0], turn(one(peg(0.46, 0.13, 1.16, PAPER, 0, 0, 0, 20), turn(ring(0.46, 0.05, GOLD, 0, 1.16), 0, PI / 2), peg(0.17, 0.15, 0.2, NAVY, 0, -0.06), bit(0.12, 0.16, 0.42, NAVY, 0, 0.26, 0.12)), 0, 0, -1.05), waves);

  const seats = range(8).map((i): Dot => [[-3.8, -1.9, 1.9, 3.8][i % 4], i < 4 ? 1.2 : 3.6]);
  const pupils = seats.map(([x, z], i) => group([x, 0.14, z], one(i === 5 ? turn(rider(CLAY, SKINS[0], NAVY, 1.12), PI / 2) : turn(sitter(COATS[i], SKINS[i % 5], 1.14), PI))));
  const desks = one(...seats.flatMap(([x, z], i) => [bit(1.6, 0.09, 0.74, PAPER, x, 1, z - 0.95), ...[-0.7, 0.7].map((k) => bit(0.07, 0.86, 0.56, NAVY, x + k, 0.14, z - 0.95)),
    group([x, 1.09, z - 1], i % 2 ? size(laptop(CREAM, card("7RgOgOO\\CUGGC]?=", 0.04, BLUE, [0, 0, 0.09])), 0.24) : bit(0.6, 0.05, 0.5, i % 4 ? TEAL : GOLD, -0.1))]));
  const floor = flat(one(...boards(11.2, 10.6, "#7fc4be", "#72b7b1"), bit(1.5, 0.02, 5, "#a6dad0", 0, 0.14, 2.6)));
  floor.userData.first = true;

  // What the light does to each side of a fold and to the sky, from dawn to noon.
  const tones = [[LIGHT, "#c0cee0"], ["#7580b0", CREAM], ["#ffb27a", CREAM]].map(([from, to]) => [ink(from), ink(to).multiplyScalar(1.4)]), drops = [0.9, 0.68, 1, 0.78];
  /* From the sill, over the front row's heads and onto the pile. */
  const flight = (p: number, i: number) => (p - 0.2 - i * 0.085) / 0.24;
  const path = (o: THREE.Object3D, v: number, i: number, k: number, s: number, ...spin: number[]) => { const t = clamp(v), up = hop(t); set(o, mix(spots[turns[i]], 0, t), mix(1.62, 0.66 + k * 0.12, t * t) + up * 1.5, mix(-1.98, -0.35, t) + up * 1.5, s, ...spin); };
  return {
    root: group([0, 0, 0], floor, group([0, 0, 0], frame, sky, sun, ...ridges, meadow, pines, clouds, balloon, ...goods), desks, ...pupils, group([0, 0, 0], peg(0.6, 0.8, 0.52, NAVY, 0, 0.14, -0.35, 28), money, voice)),
    views: [{ eye: [-5, 4.2, 20], at: [0.4, 3.5, -1.4] }, { eye: [2.4, 7.2, 21.4], at: [0.3, 3.1, -0.4] }],
    alive: true,
    update({ p, time }) {
      const day = ease(p, 0.02, 0.75);
      set(sun, mix(-2.5, 1.7, day), mix(3.4, 5.2, day), -4.55, 1, 0, 0, time * 0.08 + p);
      sides.forEach((s, i) => s.color.lerpColors(tones[i][0], tones[i][1], day));
      ridges.forEach((r, i) => { r.scale.y = mix(0.35, 1, spring(p, i * 0.05 - 0.15, 0.2 + i * 0.05)); });
      clouds.place((o, i) => set(o, i * 2.1 - 3.1 + Math.sin(time * 0.13 + i * 2) * 0.3 + p * 0.6, 6.72 - drops[i] * 1.3, -3.4 - (i % 2) * 0.6, drops[i]));
      set(balloon, p * 0.8 - 2.5 + Math.sin(time * 0.3) * 0.08, mix(3.1, 5.4, ease(p, 0.05, 0.8)) + Math.sin(time * 0.7) * 0.06, -3.05);
      turns.forEach((g, i) => {
        const t = flight(p, i), gone = t > 1;
        path(goods[g], gone ? 0 : Math.min(t, 0.62), i, 0, gone ? spring(t, 1.04, 1.25) : (1 + hop(t) * 0.35) * (1 - ease(t, 0.48, 0.6)), gone ? 0 : clamp(t) * -10);
      });
      money.place((o, k) => { const t = flight(p, k >> 1) - (k % 2) * 0.09; path(o, t, k >> 1, k, ease(t, 0.46, 0.6), 0, (1 - ease(t, 0.5, 1)) * 11); });
      set(voice, 0, 1.94, -0.35, spring(p, 0.78, 0.85), 0, 0, Math.sin(time * 1.4) * 0.03);
      waves.place((o, i) => set(o, 0, 0.1, 0, spring(p, 0.81 + i * 0.015, 0.86 + i * 0.015) * (1.72 + i * 0.34 + Math.sin(time * 3 - i) * 0.05)));
      pupils.forEach((o, i) => { o.position.y = 0.14 + hop((p - 0.8 - noise(i) * 0.05) / 0.09) * 0.28; });
    },
  };
}

/* The crowd's own light figures, all facing +z. Swap them here. The first ten
   are seen up close, so they are `fine`. Arms are apart, to go up in a wave. */
type Look = [coat: string, skin: string, hair: string, apron: string, seated: boolean, cane?: boolean];
const lathe = (color: string, sides: number, points: Dot[], from = 0, arc = PI * 2) => solid(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), sides, from, arc), color);
function figure([coat, skin, hair, apron, seated, cane]: Look, fine = false) {
  const n = fine ? 14 : 7, y = seated ? 1.03 : 1.15, legs = SLATE;
  return [
    group([0, y - 1.15, 0], lathe(coat, n, [[0.21, 0.42], [0.23, 0.7], [0.15, 0.93], [0, 0.97]]), lathe(apron, fine ? 9 : 3, [[0.23, seated ? 0.5 : 0.16], [0.25, 0.5], [0.25, 0.7]], -1, 2)),
    turn(solid(new THREE.SphereGeometry(0.19, n, fine ? 7 : 3, 0, PI * 2, 0, PI * 0.56), hair, [0, y + 0.015, 0]), 0, -0.42),
    orb(0.17, skin, 0, y, 0, n), ...(fine ? [peg(0.15, 0.15, 0.02, hair, 0, y + 0.06, 0.14)] : []),
    ...(cane ? [turn(peg(0.018, 0.018, 0.95, PAPER, -0.3, 0.02, 0.42, 4), 0, -0.36)] : []),
    ...(seated ? [bit(0.36, 0.17, 0.5, legs, 0, 0.32, 0.22), bit(0.32, 0.34, 0.15, legs, 0, 0.07, 0.4), bit(0.4, 0.5, 0.06, DEEP, 0, 0.36, -0.24), bit(0.34, 0.04, 0.24, DEEP, 0, 0.04, 0.48),
      ...[-0.27, 0.27].map((x) => turn(solid(new THREE.TorusGeometry(0.31, 0.035, fine ? 8 : 3, fine ? 28 : 11), DEEP, [x, 0.34, -0.06]), PI / 2))] : [peg(0.2, 0.19, 0.44, legs, 0, 0, 0, n)])];
}
const arms = () => shape(...[-1, 1].map((k) => turn(peg(0.06, 0.05, 0.46, PAPER, k * 0.33, -0.44, 0, 5), 0, 0, k * 0.22)));

/* Each figure is one employee. */
const totals = [10, 300, 600];
function hiring(): Model {
  const floors = [1.42, 5.25, 7.2], hairs = [DEEP, SKINS[3], "#d9cdbb"];
  // Navy and gold for the first ten only, so they can be found again.
  const looks: Look[] = [...range(4).map((k): Look => [NAVY, SKINS[k], GOLD, GOLD, k > 2]), ...range(10).map((k): Look => [COATS[k % 6 + 2], SKINS[k % 5], hairs[k % 3], k % 2 ? SAND : TEAL, k > 7, k === 7])];
  const count = looks.map(() => 0), live = [...count];
  const folk = range(600).map((n) => {
    const kind = n < 10 ? (n % 7 === 4 || n === 7 ? 3 : n % 3) : noise(n, 8) < 0.09 ? 12 + (n % 2) : 4 + Math.floor(noise(n, 3) * 7.4), born = totals.findIndex((t) => n < t), a = n * 2.39996;
    return [n < 10 ? 0.27 * Math.sqrt(n + 0.6) : Math.sqrt(0.069 * n + 1.75), a, kind, count[kind]++, born, born && (n - totals[born - 1]) / (totals[born] - totals[born - 1]), looks[kind][4], (noise(n, 11) - 0.5) * 0.9, 0.37 + noise(n, 7) * 0.08] as const;
  });
  const bodies = looks.map((look, k) => flock(count[k], ...figure(look, k < 4)));
  const hands = flat(many(arms(), 600, (n) => looks[folk[n][2]][1]));
  // What people hold up when the wave reaches them, in the color of the first ten.
  const cards = flat(many(new THREE.BoxGeometry(0.72, 0.5, 0.03), 400, AMBER));

  // The shop floor grows with the team, and a ring stays where each one ended.
  const tops = [AMBER, "#f3e6c8", "#ecd6a4"].map((color, i) => flat(one(peg(1, 1, 0.12, color, 0, -i * 0.024, 0, 72), peg(1.014, 1.014, 0.11, GOLD, 0, -i * 0.024, 0, 72))));
  // A rail of clothes beside a shelf of everything else
  const racks = flock(9, ...[-1.65, -0.15].flatMap((x) => [bit(0.05, 1.4, 0.05, NAVY, x), bit(0.07, 0.05, 0.6, NAVY, x)]), bit(1.56, 0.04, 0.04, NAVY, -0.9, 1.38), ...range(9).map((i) => { const long = 0.62 + noise(i) * 0.3; return bit(0.1, long, 0.42, COATS[(i * 3) % 8], i * 0.15 - 1.5, 1.36 - long); }),
    ...range(3).map((i) => bit(1.5, 0.05, 0.45, HONEY, 0.9, 0.08 + i * 0.47)), ...[0.15, 1.65].map((x) => bit(0.05, 1.45, 0.45, "#b57f22", x)), bit(1.5, 1.4, 0.03, SAND, 0.9, 0.03, -0.22), ...range(9).map((i) => peg(0.05 + noise(i) * 0.08, 0.13, 0.28, COATS[(i * 3) % 8], (i % 3) * 0.5 + 0.4, 0.13 + Math.floor(i / 3) * 0.47, 0.02, 4 + (i % 4))));

  // Writes straight into the list of places. There are too many people for anything slower.
  const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turned: number, s: number, up = 0) => {
    const c = Math.cos(turned) * s, k = Math.sin(turned) * s, cu = Math.cos(up), su = Math.sin(up);
    m.instanceMatrix.array.set([c, 0, -k, 0, k * su, cu * s, c * su, 0, k * cu, -su * s, c * cu, 0, x, y, z, 1], i * 16);
    m.instanceMatrix.needsUpdate = true;
  };
  const view: View = { eye: [0, 0, 0], at: [0, 0.2, 0] };
  return {
    root: group([0, 0, 0], group([0, 0, 0], ...tops), racks, group([0, 0, 0], ...bodies, hands, cards)),
    views: [view, view], alive: true,
    update({ p, step, time }) {
      // Close on the first ten, then back until everyone fits.
      const first = ease(step), then = ease(step, 1, 2), back = 6.2 + 11 * first + 5.6 * then, a = p * 0.75 + step * 0.1 - 0.5;
      view.eye[0] = Math.sin(a) * back; view.eye[1] = 2.6 + 9.6 * first + 5.4 * then; view.eye[2] = Math.cos(a) * back;
      // A choice slows down as it ends. This evens it out, so the last arrivals aren't a crawl.
      const clock = [1, 1 - (1 - clamp(step)) ** 0.5, 1 - (1 - clamp(step - 1)) ** 0.5];
      let wide = floors[0];
      tops.forEach((o, k) => { if (k) wide = mix(wide, floors[k], ease(clock[k], 0, 0.7)); o.scale.set(wide, 1, wide); o.visible = clock[k] > 0; });
      // They close up along the back as it gets longer, so there is room for more.
      for (let n = 0; n < 9; n++) {
        const s = 0.42 + step * 0.1, far = wide - 0.25, turned = ((n - 4) * 3.55 * s) / far, born = Math.abs(n - 4) >> 1, delay = 0.3 + noise(n) * 0.3;
        put(racks, n, Math.sin(turned) * far, 0.12, -Math.cos(turned) * far, -turned, (born ? spring(clock[born], delay, delay + 0.4) + 1e-5 : 1) * s);
      }
      const cheer = ease(step, 1.9, 2), ripple = (p - 0.68) * 32;
      let all = 0, held = 0;
      live.fill(0);
      folk.forEach(([r, angle, kind, slot, born, late, seated, face, full], n) => {
        const t = clamp((clock[born] - late * 0.68) / 0.3) || +!born;
        if (!t) return;
        live[kind] = slot + 1; all = n + 1;
        // From the edge, or from between the shelves at the back.
        const sin = Math.sin(angle), cos = Math.cos(angle), from = cos < 0.45 ? Math.max(r, Math.min(r + 1.9, wide - 0.8)) : r + 1.9, out = mix(r, from, (1 - t) ** 2), s = full * ease(t, 0, 0.25) + 1e-5;
        const gold = t < 1 ? 0 : ease(Math.max(cheer * Math.max(0, Math.cos(angle - 0.9 + time * 0.65)) ** 12, 1 - Math.abs(r - ripple) / 1.1)), up = Math.max(gold, t * Math.max(0, Math.sin(time * 0.9 + n * 1.7)) ** 60 * 0.8);
        const x = sin * out, z = cos * out, y = 0.12 - born * 0.024 + (seated ? 0 : Math.abs(Math.sin(t * PI * 3)) * 0.22 * (1 - t * 0.5) + up * 0.22);
        put(bodies[kind], slot, x, y, z, face, s);
        put(hands, n, x, y + s * (seated ? 0.7 : 0.82), z, face, s, -2.75 * up - 0.12);
        if (gold > 0.02 && held < 400) put(cards, held++, x, y + s * (seated ? 1.5 : 1.66), z + s * 0.05, face * 0.5, s * gold, -0.35);
      });
      [...bodies, hands, cards].forEach((m, k) => { m.count = [...live, all, held][k]; m.visible = m.count > 0; });
    },
  };
}

/** Chalk lines that `draw` puts down one after another. The left half of the board, then the right. Lines that start with ~ are round. */
function chalk(color: string, ...parts: [lines: string, rings?: number[][]][]) {
  const at: number[] = [];
  parts.flatMap(([lines, rings = []], half) => { const x = half * 4.7 - 2.35; return [...lines.split(" ").map((l) => (l[0] === "~" ? new THREE.SplineCurve(dots(l.slice(1), x, 1).map((d) => new THREE.Vector2(...d))).getPoints(48).map((v) => v.toArray()) : dots(l, x, 1))),
    ...rings.map(([cx, cy, r]) => range(17).map((i): Dot => [x + cx + Math.sin((i * PI) / 8) * r, cy + Math.cos((i * PI) / 8) * r]))]; }).forEach((line) => line.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = line[i], long = Math.hypot(bx - ax, by - ay), n = Math.ceil(long / 0.16), ux = (bx - ax) / n, uy = (by - ay) / n;
    for (let k = 0; k < n; k++) {
      // Each short stroke overlaps the last a little and has its own width, as chalk does.
      const w = (0.03 + noise(at.length, k) * 0.012) * n / long, [a, b, c, d] = [[k - w / 2, -w], [k + 1 + w / 2, -w], [k + 1 + w / 2, w], [k - w / 2, w]].map(([t, s]) => [ax + ux * t - uy * s, ay + uy * t + ux * s, 0]);
      at.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }));
  const mesh = mold(at, paint(color, { emissive: color, emissiveIntensity: 0.25 }));
  return Object.assign(mesh, { draw: (t: number) => { mesh.visible = t > 0; mesh.geometry.setDrawRange(0, Math.ceil((at.length / 18) * t) * 6); } });
}

/* A class at work. Each subject has an object on the table that performs and a
   drawing on the board. */
function classes(): Model {
  // Finance: every key sends a coin on to the next pile.
  const tall = [2, 4, 6, 8], piles = range(8).flatMap((k) => range(4).filter((s) => k < tall[s]).map((s) => [s, k]));
  const cash = many(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 20), 21, (i) => (i % 2 ? GOLD : HONEY)), keys = many(shape(bit(0.2, 0.08, 0.17, PAPER)), 12, (i) => (i === 11 ? GOLD : i % 4 === 3 ? TEAL : PAPER));
  const finance = group([0, 0, 0], cash, turn(group([1.32, 0.34, 0.25], one(box(1.25, 0.14, 1.55, NAVY, [0, 0, 0.05]), bit(1.05, 0.04, 0.4, MINT, 0, 0.13, -0.42)), flat(keys)), -0.22, 0.6));

  // Transportation: the bus kneels at its stop and lets its ramp down.
  const LOOP = 1.24, ramp = group([0.42, 0.13, 0.28], bit(0.3, 0.02, 0.42, TEAL, 0, 0, 0.21));
  const bus = group([0, 0, 0], one(box(1.42, 0.6, 0.52, GOLD, [0, 0.12, 0], 0.08), bit(1.44, 0.05, 0.54, PAPER, 0, 0.27), ...range(3).map((i) => bit(0.25, 0.2, 0.54, NAVY, i * 0.3 - 0.5, 0.41)), bit(0.3, 0.46, 0.55, DEEP, 0.42, 0.15), bit(0.04, 0.24, 0.42, NAVY, 0.7, 0.38), ...[-0.42, 0.14].map((x) => disc(0.13, 0.56, DEEP, x, 0.13, -0.28))), ramp);
  const rolling = one(...figure([TEAL, SKINS[0], DEEP, PAPER, true], true));
  const town = one(peg(1.74, 1.74, 0.03, SLATE, 0, 0, 0, 48), peg(0.78, 0.8, 0.05, GREEN, 0, 0, 0, 32), ...range(16).map((i) => turn(group([0, 0, 0], bit(0.2, 0.012, 0.03, SAND, 0, 0.03, LOOP)), (i * PI) / 8)),
    bit(1.7, 0.07, 0.62, PAPER, 0.3, 0, 2.06), peg(0.025, 0.025, 0.85, NAVY, 1, 0.07, 2.05), bit(0.3, 0.26, 0.05, TEAL, 1, 0.85, 2.05), group([0, 0.05, -0.1], size(house({ roof: CLAY }), 0.3)), ...[[-0.5, 0.2], [0.5, -0.1], [0.4, 0.4]].map(([x, z]) => group([x, 0.05, z], size(tree(), 0.35))));
  const transport = group([0, 0, 0], town, bus, rolling);

  // Photography: a flash, then the picture slides out and goes up on the line.
  const burst = glow(1.3, CREAM, 1);
  const camera = one(...range(3).flatMap((i) => limb(GOLD, [0.05, 0.035], [0, 1.25, 0], [Math.sin(i * 2.1 + 0.5) * 0.62, 0.03, Math.cos(i * 2.1 + 0.5) * 0.62])),
    box(1.8, 1.08, 0.62, PAPER, [0, 1.2, 0], 0.12), box(1.82, 0.36, 0.64, TEAL, [0, 1.55, 0]), box(0.72, 0.3, 0.44, NAVY, [0, 2.25, 0]), bit(0.5, 0.17, 0.05, CREAM, 0, 2.31, 0.21), peg(0.12, 0.12, 0.09, CLAY, 0.62, 2.27),
    ...[DEEP, GOLD, BLUE, DEEP].map((color, i) => disc([0.46, 0.4, 0.34, 0.19][i], 0.32 + i * 0.02, color, 0, 1.78, 0.25)), ...[-1.62, 1.62].map((x) => peg(0.035, 0.05, 1.02, HONEY, x, 0, 1.05)), ...limb(NAVY, [0.014, 0.014, 0.014], [-1.62, 0.96, 1.05], [0, 0.9, 1.05], [1.62, 0.96, 1.05]));
  const prints = [[MINT, BLUE], [HONEY, CLAY], [NAVY, TEAL], [SAND, PINE]].map(([sky, hill], i) => one(bit(0.6, 0.7, 0.02, PAPER, 0, -0.7), bit(0.5, 0.44, 0.02, sky, 0, -0.52, 0.01), disc(0.07, 0.02, GOLD, i * 0.09 - 0.12, -0.2, 0.02), card("JOYOOQLRMMMRLK", 0.02, hill, [0, -0.52, 0.035]), bit(0.06, 0.12, 0.05, GOLD, 0, -0.05, 0.02)));
  const photo = group([0, 0, 0], camera, burst, ...prints);

  // "I love you" in ASL, palm to the viewer: thumb, index and little finger out.
  const skin = "#c98d63", curl = (x: number, y: number, r: number) => limb(skin, [r, r, r, r * 0.95, r * 0.85], [x, y - 0.1, -0.02], [x, y + 0.08, 0.1], [x, y + 0.04, 0.3], [x * 0.94, y - 0.2, 0.34], [x * 0.86, y - 0.36, 0.22]);
  const hand = group([0, 0, 0], size(one(box(1, 1.08, 0.4, skin, [0, 0.18, 0], 0.19), squash(orb(0.27, skin, 0.24, 0.52, 0.1, 16), 1, 1.25, 0.62), squash(orb(0.24, skin, -0.27, 0.5, 0.08, 16), 0.95, 1.4, 0.62),
    ...limb(skin, [0.14, 0.13, 0.11], [0.35, 1.1, 0], [0.37, 1.55, 0.02], [0.4, 2.02, 0]), ...limb(skin, [0.12, 0.11, 0.09], [-0.38, 1.05, 0], [-0.43, 1.38, 0.02], [-0.49, 1.72, 0]), ...curl(0.12, 1.12, 0.14), ...curl(-0.15, 1.08, 0.13),
    ...limb(skin, [0.19, 0.16, 0.13, 0.11], [0.22, 0.42, 0.06], [0.52, 0.66, 0.1], [0.8, 0.92, 0.08], [1.04, 1.12, 0.03]), squash(peg(0.38, 0.36, 0.5, skin, 0, 0, 0, 24), 1, 1, 0.62), squash(peg(0.4, 0.46, 0.5, TEAL, 0, -0.35, 0, 28), 1, 1, 0.75), squash(peg(0.43, 0.43, 0.12, PAPER, 0, 0.1, 0, 28), 1, 1, 0.75)), 1.26));

  const all = table([finance, transport, photo, hand], { top: HONEY, foot: TEAL, people: [GOLD, TEAL, PAPER, MINT] });

  const drawings = [
    // A piggy bank and a rising chart
    chalk(PAPER, ["~cSIZAS@KIEUD^K]RUZ Y`XUND DGOIUOOT TFOJUOOV J_YO ~:UKMNSRP", [[1.02, 1.2, 0.17], [0.6, 1.4, 0.03], [0, 2.38, 0.25]]],
      ["7BgOgO ;BOYVOOE FBO`VOO> QBOgVOO7 \\BOnVOO0 ;X_WWM`` ]oVOOH"]),
    // A bus, and a line with its stops
    chalk(PAPER, ["7GOhRRxORLPBOC7O7O ;TWOOYGOOE FTWOOYGOOE QTWOOYGOOE \\IVOOdHOO:", [[-0.7, 0.57, 0.22], [0.4, 0.57, 0.22]]],
      ["~7EW]_KWY[P ~cZIYPVTQTMPHIE", [[-1.2, 0.5, 0.1], [-0.6, 1.17, 0.1], [0.15, 1.13, 0.1], [1, 2.17, 0.1]]]),
    // A camera, and a photo of mountains
    chalk(PAPER, ["9G{OOk#OO3 GcRUYORI =[UOOSIOOK CmLT OnOU [mRT", [[0, 1.28, 0.5], [0, 1.28, 0.28]]],
      ["9E{OOu#OO) =LsOOj+OO4 =PY]UGW[[>", [[-0.5, 1.95, 0.13]]]),
    // The same handshape, and a heart
    chalk(PAPER, ["~<AMZLYL]QTSMQCQRSOQLPSSOQLP_RSRLO=QIWUUOPKGGFFLJ ~>ZOHRMQQPV ~EZOHRMQQPV ~LQILMF"],
      ["~OE>aP\\XRVG ~O_VWXLPB>="])];
  const star = chalk(GOLD, ["OBMJJOSLNJSRSLNTSRJOMT"]);
  drawings.forEach((d) => d.position.set(0, 2.3, 0.11));
  const lights = [-2.3, 2.3].map((x) => { const g = glow(1.9, LIGHT, 0.3); g.position.set(x, 5.2, 0.17); return g; });
  const wall = flat(one(bit(10.6, 6.5, 0.16, "#165279", 0, 0, -0.2), bit(10.6, 1.5, 0.1, "#0f4468", 0, 0, -0.1), bit(10.6, 0.1, 0.18, HONEY, 0, 1.5, -0.08), bit(10.6, 0.14, 0.3, HONEY, 0, 6.5, -0.16), bit(8.4, 3.6, 0.12, HONEY, 0, 1.95, -0.06), bit(8.1, 3.3, 0.06, PINE, 0, 2.1, 0.03), bit(8.4, 0.08, 0.36, HONEY, 0, 1.88, 0.14),
    ...[-2.3, 2.3].flatMap((x) => [bit(0.05, 0.05, 0.9, GOLD, x, 6.13, 0.35), peg(0.06, 0.3, 0.26, GOLD, x, 5.9, 0.78, 18), orb(0.14, CREAM, x, 5.9, 0.78)])));
  const floor = flat(one(group([0, -0.14, 0.1], ...boards(11, 9.6, "#0f4468", NAVY)), peg(3.9, 3.9, 0.03, "#1b5f7c", 0, 0, 0.1, 56), peg(3.6, 3.6, 0.04, "#165279", 0, 0, 0.1, 56)));
  floor.userData.first = true;
  return {
    root: group([0, 0, 0], floor, group([0, 0, -4.5], wall, star, ...drawings, ...lights), ...all.parts),
    views: [{ eye: [-6.2, 5.4, 18], at: [-0.1, 2.9, -0.7] }, { eye: [4.4, 6.4, 19], at: [0, 2.8, -0.6] }],
    alive: true,
    update(frame) {
      const { p, time, on } = frame;
      all.change(frame);
      drawings.forEach((d, i) => d.draw(ease(on(i), 0.5, 0.98)));
      star.draw(ease(p, 0.72, 0.79)); star.position.set(2.35, 4.8, 0.11);

      const beat = Math.floor(time * 0.6), part = time * 0.6 - beat, trip = [2, 1, 0, 1], from = trip[beat % 4], to = trip[(beat + 1) % 4], go = ease(part, 0.15, 0.75);
      if (on(0) > 0.5) {
        cash.place((o, i) => {
          if (i > 19) { set(o, mix(from, to, go) * 0.68 - 1.7, mix(tall[from], tall[to], go) * 0.11 + 0.05 + hop(go) * 0.7, 0.1, ease(p, 0.2, 0.25), 0, go * PI * 2); return; }
          const [s, k] = piles[i], t = clamp((p + 0.2 - i * 0.017) / 0.09), drop = 1 - t * t;
          set(o, s * 0.68 - 1.7 + noise(i) * 0.03, k * 0.11 + 0.05 + drop * 1.7, 0.1, ease(t, 0, 0.2), 0, drop * 4);
        });
        keys.place((o, i) => set(o, (i % 4) * 0.26 - 0.39, 0.14 - (i === Math.floor(noise(beat, 4) * 12) ? hop(part * 4) * 0.05 : 0), Math.floor(i / 4) * 0.27));
      }

      // Every other time round, the rider gets off instead of on.
      const lap = (time + 1.1) / 9.5, off = Math.floor(lap) % 2, c = (lap % 1) * 9.5, way = ease(c, 3.9, 9.4) * PI * 2, low = ease(c, 0, 0.8) * (1 - ease(c, 3, 3.7)), ride = ease(c, 1.2, 2.8), aboard = off ? 1 - ride : ride;
      set(bus, Math.sin(way) * LOOP, 0.03 + Math.abs(Math.sin(way * 9)) * 0.012, Math.cos(way) * LOOP, 1, way);
      ramp.rotation.x = mix(-1.5, 0.17, low);
      set(rolling, 0.42, 0.075 + ease(aboard, 0.3, 0.6) * 0.08, mix(2.08, 1.2, aboard), aboard < 0.99 ? 0.32 : 0, off ? 0 : PI);

      const roll = time / 4.6 + 0.62, shot = roll % 1;
      set(burst, 0, 2.4, 0.5, hop((shot - 0.02) / 0.1));
      prints.forEach((o, i) => {
        const age = (roll - i + 4) % 4, hang = ease(age, 0.4, 0.72), s = ease(age, 0.12, 0.16) * (1 - ease(age, 3.9, 3.99));
        set(o, mix(0, i * 0.72 - 1.08, hang), mix(1.3, 0.94, hang) + hop(hang) * 0.12, mix(0.38, 1.08, hang), s, 0, Math.sin(time * 0.9 + i * 2) * 0.04, Math.sin(time * 1.1 + i) * 0.03);
        o.scale.y *= Math.max(0.02, ease(age, 0.14, 0.4));
      });
      hand.rotation.set(0, Math.sin(time * 0.75) * 0.22, Math.sin(time * 1.5) * 0.07);

      // The class jumps at the flash and cheers for the star.
      all.parts.slice(1).forEach((o, i) => { o.position.y = hop((p - 0.77 - i * 0.01) / 0.07) * 0.32 + on(2) * hop((shot - 0.04 - i * 0.01) / 0.12) * 0.12; });
    },
  };
}

const LOWER48 = "OOTLQSuFzKYOXLQFUOTRRQML[PQNNLFINLRTMCPITRNVQVQSTMPJNLRQQJMI[R[YSW[RQUQWTOQHSLFGNISJKMGKUPHKMGMQQJMHLWQFTGGFCDOGX>OGKNF[HYJM=PPIEP?LEHPGFRE`GLISHZHPOLBQAXEQKWGTM[L^RaSW", ALASKA = "OOR:TMSOUKOMLNEWGQIKQSHFILIMURTUIONYSRJPNRUOLTXUTM";

/* One laptop on a map of the country, reaching people a line at a time. */
function question(): Model {
  const lands = [dots(LOWER48, -5.02, 3.5, 0.054), dots(ALASKA, -4.1, -2.75, 0.054), ...[[-2.05, -4.05, 0.38], [-2.5, -3.72, 0.2], [-2.8, -3.55, 0.13]].map(([x, y, r]) => range(7).map((i): Dot => [x + Math.cos(i * 0.9) * r * 1.15, y + Math.sin(i * 0.9) * r]))].map(polygon);
  const ground = paint("#f5e8c6"), lie = (o: THREE.Mesh, y: number) => { o.position.y = y; return flat(turn(o, 0, -PI / 2)); };
  const cone = (r: number, h: number, y: number, color: string) => mold(new THREE.ConeGeometry(r, h, 5).translate(0, y, 0).toNonIndexed().attributes.position.array, color);
  const chain = dots("9xVPq#IEGCLCXH@HXJABYPJD0^K]bTE\\U\\", -3, 1);
  const peaks = flock(chain.length, cone(0.3, 0.62, 0.31, GREEN), cone(0.13, 0.27, 0.5, CREAM));
  const map = group([0, 0, 0], one(...lands.map((l) => lie(cut(l, 0.05, TEAL, [0, 0, 0], 0.1), 0.1))), ...lands.map((l) => lie(cut(l, 0.16, ground, [0, 0, 0], 0.015), 0.22)), peaks);
  map.userData.first = true;
  const glass = paint(SAND, { emissive: LIGHT, emissiveIntensity: 0.4 });
  const keys = flat(many(new THREE.BoxGeometry(0.22, 0.03, 0.17), 36, TEAL));
  keys.place((o, k) => o.position.set(-1.04 + (k % 9) * 0.26, 0.155, -0.16 + Math.floor(k / 9) * 0.22));
  const screen = group([0, 0.3, 0.1], keys, laptop(glass, card("O^aU=V=H", 0.04, NAVY, [0, 0, 0.1]), card("F\\XLXROTFLFR", 0.03, SLATE, [0, 0, 0.095]), bit(0.035, 0.42, 0.03, GOLD, 0.75, 0.62, 0.13)));

  // Everyone, nearest first. A third of them use a wheelchair.
  const spots = dots("\\cV@YXYBRBWA4_EE:IEP9REd]YFkgR_@xR", 0, 0, 0.1).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).map(([x, z], i) => {
    const seated = i % 3 === 1, h = 0.84 + noise(i, 4) * 0.12, a = Math.atan2(-x, 0.4 - z), far = seated ? 0.27 : 0.36, dx = Math.sin(a) * far, dz = Math.cos(a) * far;
    const who = seated ? turn(rider(COATS[7 - i % 5], SKINS[i % 5], NAVY, h, false), a - PI / 2) : turn(person(COATS[(i * 5) % 8], SKINS[i % 5], h), a);
    return [x, z, a, dx, dz, h, (seated ? 1.39 : 1.22) * h, group([x, 0, z], one(who, turn(group([dx, 0, dz], bit(0.42, 0.03, 0.32, NAVY, 0, 0.5), bit(0.04, seated ? 0.01 : 0.5, 0.04, NAVY)), a)))] as const;
  });
  const n = spots.length, tint = () => "#ffffff";
  const seats = many(shape(peg(0.46, 0.5, 0.1, PAPER, 0, 0, 0, 28)), n, tint), panes = flat(many(new THREE.BoxGeometry(0.36, 0.02, 0.26), n, tint));
  const dashes = flat(many(new THREE.BoxGeometry(0.05, 0.035, 0.15), n * 15, "#b57f22")), beads = flat(many(new THREE.SphereGeometry(0.1, 10, 7), n, tint));
  beads.material = paint(LIGHT, { emissive: AMBER, emissiveIntensity: 0.8 });
  const caps = flock(n, turn(bit(0.42, 0.03, 0.42, NAVY, 0, 0.11), PI / 4), peg(0.17, 0.19, 0.12, NAVY), bit(0.02, 0.16, 0.02, GOLD, 0.24, -0.02, 0.05), bit(0.24, 0.02, 0.02, GOLD, 0.12, 0.14, 0.03));
  /* A place on the line from the laptop to someone's screen. */
  const along = (o: THREE.Vector3, k: number, t: number) => {
    const [x, z, , dx, dz] = spots[k], bend = t * t + 0.9 * (1 - t) * t, u = 1 - t;
    return o.set((x + dx) * bend, u * u * 1.95 + 2 * u * t * (2.6 + Math.hypot(x, z) * 0.18) + t * t * 0.98, (z + dz) * bend - u * u * 0.35);
  };
  const ahead = new THREE.Vector3(), [dim, rest, won, sand, noon] = [SLATE, "#c9d8cc", AMBER, "#f5e8c6", LIGHT].map(ink), bright = new THREE.Color(1.7, 1.35, 0.75), c = ink("");
  const reach = (p: number, i: number) => (p - 0.06 - i * 0.03) / 0.19;
  let before = -1;
  return {
    root: group([0, 0, 0], map, screen, group([0, 0, 0], ...spots.map((s) => s[7]), seats, panes, dashes, beads, caps)),
    views: [{ eye: [-5, 7.8, 19.4], at: [-0.2, 0.6, 0.2] }, { eye: [1.4, 17.4, 17.4], at: [0, 0, 0.5] }],
    alive: true,
    update({ p, time }) {
      // The first light goes ahead with the line, and then more keep coming.
      beads.place((o, i) => { const t = clamp(reach(p, i)), go = (time * 0.32 + i * 0.37) % 1, s = t < 1 ? hop(t) : hop(go) * ease(reach(p, i), 1, 1.3) * 0.75; along(o.position, i, t < 1 ? t : go); o.scale.setScalar(Math.min(1, s * 3)); });
      if (p === before) return;
      before = p;
      ground.color.lerpColors(sand, noon, ease(p, 0.76, 0.86));
      peaks.place((o, i) => set(o, chain[i][0], 0.31, chain[i][1], (0.8 + noise(i) * 0.6) * spring(p, i * 0.004 - 0.12, 0.05 + i * 0.004), i * 1.3));
      dashes.place((o, k) => { const i = Math.floor(k / 15), t = ((k % 15) + 0.7) / 15.4; along(o.position, i, t); o.lookAt(along(ahead, i, t + 0.02)); o.scale.setScalar(ease(reach(p, i), t - 0.02, t + 0.06)); });
      const lit = (i: number) => ease(reach(p, i), 0.9, 1.1), up = (i: number) => 0.42 + hop(reach(p, i) * 2.7 - 2.55) * 0.28 + hop((p - 0.76 - i * 0.003) / 0.06) * 0.2;
      spots.forEach((s, i) => { s[7].position.y = up(i); });
      seats.place((o, i) => { set(o, spots[i][0], 0.32, spots[i][1]); seats.setColorAt(i, c.lerpColors(rest, won, lit(i))); });
      panes.place((o, i) => { const [x, z, a, dx, dz] = spots[i]; set(o, x + dx, up(i) + 0.53, z + dz, 1, a); panes.setColorAt(i, c.lerpColors(dim, bright, lit(i))); });
      seats.instanceColor!.needsUpdate = panes.instanceColor!.needsUpdate = true;
      // The mortarboards go up together and come down on their heads.
      caps.place((o, i) => { const [x, z, a, , , h, top] = spots[i], t = clamp((p - 0.75 - i * 0.002) / 0.07); set(o, x, up(i) + top + hop(t) * 1.1, z, ease(t, 0, 0.3) * h, a + (1 - t) * 6); });
    },
  };
}
export const models: Models = { call, hiring, classes, question };
