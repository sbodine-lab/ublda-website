import * as THREE from "three";
import { C, box, boxShape, clamp, cord, ease, group, many, mix, noise, paint, person, range, rider, sign, size, solid, tree, turn, type Frame, type Model, type Models, type V3, type View } from "./kit";
import { fuse, glow, sitter } from "./shim";

const { PI, abs, sin, cos, max, min, floor } = Math, UP = PI / 2, two = [-1, 1];
const { navy, gold, paper, teal, mint, pine, sand, honey } = C, white = "#fffdf6", card = "#e6dcc0", warm = "#ffd27a", clay = "#c9824f", brown = "#8a5a3c", wood = "#b57f3a", blue = "#174a70", aqua = "#55a7a4", lagoon = "#2a7a80", moss = "#3b8f7c", grass = "#5d8f6b", dim = "#4f626e";
/** Narrows a shape as it gets higher. */
const taper = (g: THREE.BufferGeometry, wide: (y: number) => number) => { const a = g.attributes.position.array; a.forEach((y, i) => { if (i % 3 === 1) a[i - 1] *= wide(y); }); g.computeVertexNormals(); return g; };
const CARD = boxShape(1, 1, 1), ROOF = taper(boxShape(1, 1, 1), (y) => 1 - y), ROD = new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0), DISC = new THREE.CylinderGeometry(1, 1, 1, 64).translate(0, 0.5, 0), CONE = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), BEAD = new THREE.SphereGeometry(1, 12, 9), HALF = new THREE.CircleGeometry(1, 28, 0, PI);

/** One piece of a model: its shape (a card when left out), width, height, depth, color, x, y, z, turn, tip and lean. */
type Row = (number | string | THREE.BufferGeometry)[];
const inks = paint("#ffffff", { vertexColors: true }), ink = new THREE.Color(), hue = new THREE.Color(), v = new THREE.Vector3(), d = new THREE.Vector3(), hold = new THREE.Object3D(); hold.rotation.order = "YXZ";
/** Presses pieces into one mesh, much quicker to build and to draw than one mesh each. */
function press(rows: Row[], material: THREE.Material = inks) {
  const all = rows.map((row) => (typeof row[0] === "object" ? row : [CARD, ...row]) as [THREE.BufferGeometry, number, number, number, string, ...number[]]), n = all.reduce((sum, [g]) => sum + g.attributes.position.count, 0);
  const sets = range(3).map(() => new Float32Array(n * 3)), faces: number[] = [], g = new THREE.BufferGeometry(), { position: at, quaternion: way, scale } = hold; let k = 0;
  for (const [{ attributes: { position, normal }, index }, w, h, deep, color, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0] of all) {
    const from = k / 3; at.set(x, y, z); hold.rotation.set(b, a, c); scale.set(w, h, deep); ink.set(color);
    for (let i = 0; i < position.count; i++, k += 3) {
      v.fromBufferAttribute(position, i).multiply(scale).applyQuaternion(way).add(at).toArray(sets[0], k);
      v.fromBufferAttribute(normal, i).divide(scale).applyQuaternion(way).normalize().toArray(sets[1], k); ink.toArray(sets[2], k);
    }
    index!.array.forEach((i) => faces.push(i + from));
  }
  ["position", "normal", "color"].forEach((name, i) => g.setAttribute(name, new THREE.BufferAttribute(sets[i], 3)));
  return solid(g.setIndex(faces), material);
}
/** Puts pieces at x, y, z, with a turn. */
const put = ([x = 0, y = 0, z = 0, a = 0]: number[], ...o: THREE.Object3D[]) => turn(group([x, y, z], ...o), a);
/** The same for pieces that never move on their own, as one. */
const still = (at: number[], ...all: (Row | THREE.Object3D)[]) => { const o = all.filter((p) => p instanceof THREE.Object3D), g = put(at, press(all.filter((p) => Array.isArray(p))), ...o); return o[0] ? fuse(g) : g; };
const lit = (color: string, k = 0.5) => paint(color, { emissive: "#ffb648", emissiveIntensity: k });
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const haze = (at: number[], r: number, k = 0.8, tip = -UP, color = warm) => { const o = glow(r, color, k); o.frustumCulled = false; return put(at, turn(o, 0, tip)); };
/** Goes a little too far, then settles. */
const pop = (t: number, a = 0, b = 1) => { t = clamp((t - a) / (b - a)) - 1; return 1 + t * t * (2.4 * t + 1.4); };
const show = (o: THREE.Object3D, t: number) => { o.visible = t > 0.002; o.scale.setScalar(max(t, 0.0001)); };
/** Runs only when its number changes. */
const once = (job: (p: number) => void) => { let was = NaN; return (p: number) => { if (p !== was) job((was = p)); }; };
/** Things that rise, drift and fade, over and over. */
const waft = (m: ReturnType<typeof many>, time: number, big: number, go: (at: THREE.Vector3, t: number, i: number) => void) => m.place((o, i) => { const t = (time * (0.14 + noise(i) * 0.06) + noise(i, 2)) % 1; go(o.position, t, i); o.rotation.set(t * 9, i, 0); o.scale.setScalar(sin(t * PI) * big); });
/** A scene, with the camera's way through it: from where, then to what. */
function scene(eyes: V3[], ats: V3[], root: THREE.Group, update: (frame: Frame) => void): Model {
  const [a, b] = [eyes, ats].map((s) => new THREE.CatmullRomCurve3(s.map((q) => new THREE.Vector3(...q)))), view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  const look = (p: number) => { a.getPoint(p, v).toArray(view.eye); b.getPoint(p, v).toArray(view.at); return view; };
  return { root, views: [look(0), look(1)], look, alive: true, update };
}
const plant = (x: number, y: number, z: number, s: number): Row[] => [[ROD, 0.3 * s, 0.4 * s, 0.3 * s, clay, x, y, z], ...range(11).map((i) => [CONE, 0.15 * s, 1.5 * s, 0.04 * s, i % 2 ? pine : moss, x, y + 0.3 * s, z, i * 2.4, 0, i && 0.3 + (i % 4) * 0.2])];
const clouds = (y: number) => flat(still([], ...[[-3.7, 5.6, 1], [3.7, 6, 1.2], [0, 6.4, 0.7]].flatMap(([x, h, s]) => [0, -1, 1].map((i) => [ROD, (0.5 - abs(i) * 0.15) * s, 0.1, (0.5 - abs(i) * 0.15) * s, i ? mint : white, x + i * 0.6 * s, y + h - abs(i) * 0.2 * s, -3.4 - abs(i) * 0.1, 0, UP]))));
const pane = (x: number, y: number, z: number, w: number, h: number): Row[] => [[w + 0.14, h + 0.14, 0.05, paper, x, y - 0.07, z], [w + 0.24, 0.06, 0.16, paper, x, y - 0.12, z + 0.03], [0.04, h, 0.1, paper, x, y, z], [w, 0.04, 0.1, paper, x, y + h * 0.55, z]];
/** A door that swings on its left edge. */
const leaf = (at: number[], w: number, h: number, color: string, panel: string) => still(at, [w, h, 0.06, color, w / 2, 0.02], ...[0.13, 0.57].map((y) => [w * 0.6, h * 0.3, 0.02, panel, w / 2, h * y, 0.04]), [BEAD, 0.05, 0.05, 0.05, navy, w * 0.86, h / 2, 0.06]);
/** A house of card with a door that opens. Its front faces +z. */
function cottage(wall: string, roof: string, edge: string, front: string, light: THREE.Material) {
  const door = leaf([-0.33, 0, 1.13], 0.66, 1.08, front, edge);
  return { door, g: put([], still([], [2.5, 1.35, 2, wall], [ROOF, 2.5, 1, 2, wall, 0, 1.35], [2.56, 0.14, 2.06, paper],
    ...two.flatMap((s) => [...range(5).map((i) => [0.45, 0.06, 2.44, i % 2 ? edge : roof, s * (i + 0.5) * 0.294, 2.39 - (i + 0.5) * 0.235, 0, 0, 0, -s * 0.6]), [1.88, 0.13, 0.05, paper, s * 0.66, 1.68, 1.2, 0, 0, -s * 0.675], ...pane(s * 0.78, 0.46, 1.01, 0.46, 0.52)]),
    [0.2, 0.09, 2.48, edge, 0, 2.4], [0.36, 0.9, 0.36, wall, 0.65, 1.75, -0.35], [0.46, 0.1, 0.46, edge, 0.65, 2.65, -0.35], [ROD, 0.25, 0.04, 0.25, paper, 0, 1.68, 1, 0, UP], [0.84, 1.2, 0.08, paper, 0, 0, 1.03], [1.1, 0.07, 0.4, edge, 0, 1.24, 1.2]),
  press([...two.map((s) => [0.46, 0.52, 0.05, "", s * 0.78, 0.46, 1.025]), [0.24, 0.24, 0.05, "", 0, 1.56, 1.04]], light), press([[0.66, 1.1, 0.02, "", 0, 0.01, 1.08]], lit(warm)), door) };
}

/* A cozy night. A fire, two hosts and a guest on the big screen. */
function fireside() {
  const hosts = two.map((s) => still([0, 0.02, 0.1], sitter(s < 0 ? gold : teal, s < 0 ? sand : clay, 1.16)));
  const seat = (a: number, r: number, face: number, ...o: (Row | THREE.Object3D)[]) => still([sin(a) * r, 0.3, 0.7 + cos(a) * r, a + face], ...o);
  // Lights hang from a pole on either side and the top of the screen.
  const string = cord([[-5.7, 5, 1.4], [-5, 4.8, 0], [-4, 6.3, -2.8], [0, 5.5, -2.8], [4, 6.3, -2.8], [5, 4.8, 0], [5.7, 5, 1.4]], 0.02, sand), bulbs = range(21).map((i) => string.curve.getPointAt((i + 0.5) / 21));
  const screen = still([0, 0.3, -3.3], [7.9, 4.7, 0.24, gold, 0, 1.12], ...two.flatMap((s) => [[0.3, 1.3, 0.2, gold, s * 3], [0.3, 0.1, 1.3, gold, s * 3]])), poles = flat(still([], string, ...two.map((s) => [ROD, 0.07, 4.75, 0.07, sand, s * 5.7, 0.3, 1.4])));
  const root = put([],
    still([0, 0, 0.7], ...[blue, clay, sand, lagoon, sand, clay, brown].map((color, i) => { const r = [6.3, 3.3, 3.1, 2.8, 1.9, 1.7, 1.2][i]; return [DISC, r, 0.3 + i * 0.012, r, color, 0, 0, i ? 0 : -0.4]; }),
      ...range(11).map((i) => [BEAD, 0.24, 0.2, 0.24, i % 3 ? dim : card, sin(i * 0.57) * 1.1, 0.5, cos(i * 0.57) * 1.1]), ...range(6).map((i) => [ROD, 0.11, 0.8, 0.11, brown, 0, 0.6, 0, i * 1.05, 0, 1.45])),
    screen,
    ...two.map((s, i) => put([s * 3, 0.3, -0.3, -s], hosts[i], still([], [1.3, 0.2, 1.1, brown], box(1, 0.2, 1, paper, [0, 0.5, 0.1], 0.07), ...[[1.5, 0.4, 1.3, 0, 0], [1.6, 1.8, 0.4, 0, -0.6], [0.3, 0.9, 1.4, -0.7, 0], [0.3, 0.9, 1.4, 0.7, 0]].map(([w, h, d, x, z]) => box(w, h, d, s < 0 ? lagoon : clay, [x, 0.2, z], 0.14))))),
    // People in a half circle around the fire.
    ...[[-1.2, paper, brown], [-0.68, clay, sand], [1.2, honey, sand]].map(([a, coat, skin]) => seat(+a, 3.7, PI, [ROD, 0.4, 0.46, 0.4, clay], sitter(coat as string, skin as string))), seat(0.62, 3.95, 1.5, rider(teal, brown, navy, 1, false)),
    ...two.map((s) => still([s * 4.8, 0.3], [ROD, 0.5, 0.1, 0.5, brown, 0, 0.7, 0.6], [ROD, 0.1, 0.7, 0.1, brown, 0, 0, 0.6], [ROD, 0.1, 0.2, 0.1, paper, -0.2, 0.8, 0.7], [0.4, 0.1, 0.5, teal, 0.2, 0.8, 0.5, 0.3], ...plant(s * 0.2, 0, -2, 1.3))),
    poles);

  // Night falls on every piece so far, and firelight on each side that faces the fire. The graphics card works it out.
  const heat = { value: 1 }, dusk = paint("#ffffff", { vertexColors: true });
  dusk.onBeforeCompile = (s) => {
    s.uniforms.heat = heat;
    s.vertexShader = "uniform float heat;\n" + s.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
      vec3 way = vec3(0, 1.1, .7) - (modelMatrix * vec4(position, 1)).xyz; float far = length(way);
      vColor.rgb *= vec3(.4, .45, .6) + vec3(1.7, .8, .2) * heat * max(0., dot(normalize(mat3(modelMatrix) * normal), way) / far + .15) * 9. / (4. + far * far);`);
  };
  root.traverse((m) => { if (m instanceof THREE.Mesh) m.material = dusk; });

  // The guest is cut from paper, in a paper room of their own.
  const head = still([0, 2, 0.2], [0.4, 0.6, 0.04, card, 0, -0.4], [DISC, 0.65, 0.05, 0.65, sand, 0, 0.4, 0.05, 0, UP]);
  const hand = still([1.5, 0, 0.3], [0.4, 1.1, 0.05, lagoon], [BEAD, 0.25, 0.35, 0.05, sand, 0, 1.3], [BEAD, 0.1, 0.2, 0.05, sand, -0.25, 1.25, 0, 0, 0, 0.7]);
  const guest = flat(put([0, 1.3, 0.2], head, hand, press([[7.4, 4.2, 0.04, ""]], paint("#7cb8b1", { emissive: teal, emissiveIntensity: 0.2 })), still([], [1.7, 1.9, 0.1, sand, -2.4, 1.6], [1.7, 0.5, 0.12, clay, -2.4, 1.6], [0.1, 1.9, 0.14, mint, -2.4, 1.6], [1.7, 0.1, 0.14, mint, -2.4, 2.5],
    [2.1, 0.1, 0.3, mint, 2.4, 2.4], ...range(6).map((i) => [0.18, 0.5 + noise(i) * 0.2, 0.2, [teal, gold, navy, paper][i % 4], 1.6 + i * 0.2, 2.5]), [HALF, 1.6, 1.6, 1, lagoon, 0, 0, 0.2], ...two.map((s) => [0.4, 0.2, 0.05, paper, s * 0.24, 1.35, 0.2, 0, 0, s * 0.7]))));

  // Paper flames in four layers. Each one leans and licks.
  const TONGUE = taper(new THREE.PlaneGeometry(2, 1, 1, 9).translate(0, 0.5, 0), (y) => (1 - y) ** 1.2 * (0.7 + 1.9 * y));
  const flames = press([3, 4, 3, 2].flatMap((n, k) => range(n).map((i) => { const x = ((i + 0.5) / n - 0.5) * (1.4 - k * 0.3); return [TONGUE, 0.5 - k * 0.1, (2.2 - k * 0.45) * (1 - abs(x) * 0.6), 1, ["#d2461c", "#f0801f", "#ffba3d", white][k], x, 0, k * 0.1 + i * 0.01, 0, 0, x * 0.3]; })), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const tips = flames.geometry.attributes.position, rest = tips.array.slice(), halo = haze([0, 1, -0.3], 2.6, 0.4, 0, "#ffab52"), pool = haze([0, 0.38, 0.7], 5.4, 0.42, -UP, "#ffab52"), face = flat(put([0, 0.62, 0.7], halo, flames)); flames.frustumCulled = false;
  const shine = glow(0.62, warm, 0.75), bright = (color: string) => new THREE.MeshBasicMaterial({ color });
  const embers = Object.assign(flat(many(new THREE.OctahedronGeometry(0.05), 16, gold)), { material: bright("#ffba3d") });
  // Dark bulbs, the light in each one, and its shine.
  const lights = [bright(dim), bright(white), shine.material].map((material, i) => Object.assign(many(i > 1 ? shine.geometry : BEAD, 21, gold), { material, renderOrder: i }));
  const light = once((p) => lights.forEach((m, k) => m.place((o, i) => { o.position.copy(bulbs[i]); o.position.y -= 0.12; o.position.z += k * 0.06; o.scale.setScalar(k ? pop(p, 0.4 + i * 0.019, 0.47 + i * 0.019) * (k > 1 ? 1 : 0.11) : 0.1); })));
  screen.add(guest); poles.add(...lights.map(flat)); root.add(face, pool, embers, flat(put([], press([[DISC, 0.6, 0.05, 0.6, "", -3, 8, -4, 0, UP], ...range(7).map((i) => [0.18, 0.18, 0.05, "", i * 1.5 - 4, 7 + noise(i, 4) * 1.5, -4, 0, 0, 0.78])], lit(sand)))));

  return scene([[-1, 2.5, 11.6], [-4.6, 4, 16.5], [-1.5, 5.4, 21], [3.6, 5.6, 21.6]], [[0, 1.9, 0], [0, 2.7, 0], [0, 3.2, 0], [0, 3.3, 0]], root, ({ p, time }) => {
    const flare = ease(p, 0.5, 0.78) - 0.45 * ease(p, 0.8, 0.95), wave = 1 - ease(p, 0.02, 0.2) + ease(p, 0.55, 0.7), beat = 1 + flare * 0.3 + 0.06 * sin(time * 7) + 0.05 * sin(time * 12);
    for (let i = 0; i < tips.count; i++) { const y = rest[i * 3 + 1], k = rest[i * 3 + 2] * 60; tips.setXY(i, rest[i * 3] + y ** 1.5 * 0.13 * sin(time * 3.4 - y * 2 + k), y * (0.95 + flare * 0.4 + 0.15 * sin(time * 5 + k))); }
    tips.needsUpdate = true; light(p); face.rotation.y = mix(-0.25, 0.17, p); halo.scale.setScalar(beat); pool.children[0].scale.setScalar(0.8 + beat * 0.2); heat.value = beat;
    waft(embers, time, 1 + flare * 0.5, (at, t, i) => at.set((noise(i, 3) - 0.5) * 0.9 + sin(t * 7 + i) * 0.3 * t, 1 + t * (1.6 + flare), 0.2 + noise(i, 4)));
    head.rotation.z = sin(time) * 0.04; hand.rotation.z = sin(time * 5) * 0.16 * wave - 0.1; hand.position.y = 0.1 + wave * 0.35;
    hosts.forEach((o, i) => { o.rotation.y = 0.08 * sin(time * 0.7 + i * 3); });
  });
}

/* School, law, housing, then a company of their own. The town stands in a half ring. */
function path() {
  // One light for the school, the court, their house and every floor of the apartments.
  const lights = range(8).map(() => lit(teal, 0)), off = new THREE.Color(teal), step = [0.65, 0.03, 0.9, card];
  const panes = (rows: number[][], light: THREE.Material, w: number, h: number) => press(rows.map(([x, y, z, a = 0]) => [w, h, 0.05, "", x, y, z, a]), light);
  // A school with a clock and a bell.
  const rooms = two.flatMap((x) => [0.35, 1.15].map((y) => [x * 1.15, y, 0.775]));
  const hands = two.map((k) => press([[0.05, 0.23 - k * 0.03, 0.02, navy, 0, -0.04]]).translateY(2.36).translateZ(1.01 + k * 0.02));
  const bell = still([0, 3.62, 0.05], [CONE, 0.3, 0.6, 0.3, gold, 0, -0.42], [BEAD, 0.07, 0.07, 0.07, navy, 0, -0.44]);
  const school = put([-4.68, 0.2, 0.85, 0.7], still([], [3.1, 1.85, 1.5, clay], [3.26, 0.14, 1.66, paper, 0, 1.85], [3.16, 0.16, 1.56, brown], ...rooms.flatMap(([x, y]) => pane(x, y, 0.76, 0.55, 0.5)), [1.05, 2.9, 1.7, clay, 0, 0, 0.05], [1.2, 0.1, 1.86, paper, 0, 2.9, 0.05], ...two.flatMap((x) => two.map((z) => [0.13, 0.72, 0.13, paper, x * 0.42, 3, z * 0.6])), [CONE, 0.95, 0.85, 0.95, navy, 0, 3.7, 0.05, 0.39],
    [ROD, 0.42, 0.05, 0.42, gold, 0, 2.36, 0.9, 0, UP], [ROD, 0.35, 0.08, 0.35, paper, 0, 2.36, 0.9, 0, UP], [0.8, 1.2, 0.06, paper, 0, 0, 0.92], [0.6, 1.1, 0.06, navy, 0, 0, 0.94], [1.1, 0.08, 0.5, navy, 0, 1.3, 1.1], [...step, 0, 0, 1.4]), panes(rooms, lights[0], 0.55, 0.5), bell, ...hands);
  // A courthouse whose doors open.
  const doors = two.map((s) => still([s * 0.45, 0.04, 0.35], [0.4, 1.4, 0.06, navy, -s * 0.2], ...[0.12, 0.7].map((y) => [0.25, 0.5, 0.02, blue, -s * 0.2, y, 0.035])));
  const court = put([-1.89, 0.2, -1.74, 0.38], still([], [2.9, 0.04, 2.1, paper, 0, 0, 0.05], [2.5, 1.95, 1.2, aqua, 0, 0.04, -0.35], [1.02, 1.48, 0.05, paper, 0, 0.04, 0.27], ...two.flatMap((s) => [0.68, 1.22].flatMap((x) => [[ROD, 0.15, 1.8, 0.15, paper, s * x, 0.12, 0.8], ...[0.03, 1.9].map((y) => [0.38, 0.1, 0.38, paper, s * x, y, 0.8])])), [2.96, 0.24, 2.1, paper, 0, 1.98], [ROOF, 3.1, 0.8, 2.14, navy, 0, 2.22], [ROOF, 2.2, 0.56, 0.03, card, 0, 2.29, 1.085], [ROD, 0.14, 0.05, 0.14, gold, 0, 2.47, 1.08, 0, UP], [...step, 0, 0, 1.45]), panes([[0, 0.05, 0.3]], lights[1], 0.84, 1.36), ...doors);
  // An apartment block that lights up floor by floor.
  const floors = range(5).map((f) => [[-0.66, 0.775], [0.66, 0.775], [-1.075, 0, UP], [1.075, 0, UP], [0, 0.775]].slice(0, f ? 5 : 4).map(([x, z, a = 0]) => [x, 0.62 + f * 0.7, z, a]));
  const flats = put([1.87, 0.2, -1.96, -0.36], still([], [2.1, 4.1, 1.5, paper], ...range(5).map((f) => [2.18, 0.05, 1.58, card, 0, 0.5 + f * 0.7]), [2.26, 0.16, 1.66, navy, 0, 4.1], [ROD, 0.3, 0.5, 0.3, clay, -0.55, 4.4, -0.2], [CONE, 0.36, 0.24, 0.36, navy, -0.55, 4.9, -0.2], [0.3, 0.2, 0.3, navy, -0.55, 4.24, -0.2], ...floors.flat().map(([x, y, z, a]) => [0.5, 0.52, 0.05, navy, x * 0.993, y - 0.05, z * 0.98, a]),
    [0.7, 0.98, 0.05, navy, 0, 0, 0.77], [0.94, 0.07, 0.5, gold, 0, 1.02, 1], ...range(4).flatMap((i) => { const x = i % 2 ? 0.66 : -0.66, y = 1.2 + i * 0.7; return [[0.64, 0.05, 0.34, navy, x, y, 0.9], [0.64, 0.2, 0.03, i % 3 ? teal : gold, x, y + 0.05, 1.06]]; }), [...step, 0, 0, 1.3]), ...floors.map((rows, f) => panes(rows, lights[f + 3], 0.4, 0.42)));
  const own = cottage(paper, wood, brown, navy, lights[2]), spill = haze([0, 0.07, 1.7], 1.5), puffs = flat(many(BEAD, 6, paper));
  const home = put([4.3, 0.2, 0.5, -0.65], own.g, still([], [0.9, 0.03, 1.3, card, 0, 0, 1.7]), spill, puffs);

  // The way, and who walks it. At every door they carry something new.
  const stops: V3[] = [[-4.4, 0, 4], [-3.4, 0, 3.2], [-2.7, 0, 1.8], [-2, 0, 0.85], [-1.1, 0, 0.25], [0, 0, 0.05], [1, 0, 0.25], [1.8, 0, 0.8], [2.2, 0, 1.5], [2.6, 0, 2.1], [3, 0, 2.3]];
  const [edge, road] = [cord(stops, 0.52, paper), cord(stops, 0.44, navy)].map((o, i) => { o.scale.y = 0.03 + i * 0.01; o.position.y = 0.21 + i * 0.012; return o; }), way = edge.curve;
  const things = [still([0, 0.5, -0.3], box(0.4, 0.5, 0.2, pine, [0, 0, 0], 0.08), [0.3, 0.2, 0.1, moss, 0, 0.05, -0.12]), still([-0.35, 0.25, 0.06], [0.1, 0.3, 0.45, brown], [0.04, 0.05, 0.15, navy, 0, 0.3], [0.11, 0.04, 0.45, gold, 0, 0.15]), still([-0.35, 0.55, 0.05], ...two.flatMap((k) => [[ROD, 0.07, 0.9, 0.07, k > 0 ? mint : paper, 0, k * 0.065, -0.45, 0, 1.3], [ROD, 0.08, 0.08, 0.08, gold, 0, k * 0.065 + 0.1, 0.02, 0, 1.3]]))];
  const figure = put([], still([], person(gold, sand)), ...things), walker = put([], figure), friend = still([], person(teal, brown));
  const ducks = put([0, 0.25, 3.4], ...two.map((k) => still([k * 0.6, 0, k * 0.2, UP - k * UP], [BEAD, 0.12, 0.08, 0.2, paper], [BEAD, 0.075, 0.075, 0.075, paper, 0, 0.13, 0.13], [BEAD, 0.04, 0.02, 0.07, gold, 0, 0.12, 0.2])));
  const sky = clouds(0);
  const move = once((p) => {
    const near = ease(p, 0.7, 0.82), go = ease(p, 0.6, 0.8), t = 0.05 + 0.18 * ease(p, 0, 0.17) + 0.22 * ease(p, 0.19, 0.36) + 0.17 * ease(p, 0.39, 0.54) + 0.38 * ease(p, 0.57, 0.82);
    const walk = (o: THREE.Object3D, k: number) => { o.position.y = 0.25 + abs(sin(k)) * 0.07; o.rotation.z = sin(k) * 0.05; };
    way.getPointAt(t, v); way.getTangentAt(t, d); walk(figure, t * PI * 26); walk(friend, go * PI * 7);
    walker.position.set(mix(v.x, 2.6, near), 0, mix(v.z, 2, near)); walker.rotation.y = mix(Math.atan2(d.x, d.z), 2.5, near);
    friend.position.x = mix(3.1, 3.41, go); friend.position.z = mix(3.7, 2.52, go); friend.rotation.y = mix(-2.2, 2.5, ease(p, 0.52, 0.76));
    things.forEach((o, i) => show(o, pop(p, i * 0.21 - 0.06, i * 0.21) - (i < 2 ? ease(p, i * 0.21 + 0.18, i * 0.21 + 0.2) : 0)));
    // Each building wakes up as the walker gets there.
    lights.forEach((m, i) => { const a = [0.05, 0.24, 0.66][i] ?? 0.3 + i * 0.03, k = ease(p, a, a + 0.08); m.color.copy(off).lerp(ink.set(warm), k); m.emissiveIntensity = k * 0.4; });
    hands.forEach((h, i) => { h.rotation.z = -i - ease(p, 0, 0.4) * (i ? 2 : 24); }); doors.forEach((o, i) => { o.rotation.y = two[i] * 1.75 * pop(p, 0.24, 0.36); });
    own.door.rotation.y = -1.9 * ease(p, 0.79, 0.9); show(spill, ease(p, 0.8, 0.9));
  });
  const root = put([], still([], [DISC, 6.4, 0.2, 5.1, grass, 0, 0, 0.35], [DISC, 1.4, 0.22, 1.1, card, 0, 0, 3.4], [DISC, 1.2, 0.23, 1, teal, 0, 0, 3.4]), ducks,
    flat(still([], edge, road, ...range(18).map((i) => { way.getPointAt((i + 0.5) / 18, v); way.getTangentAt((i + 0.5) / 18, d); return [0.05, 0.02, 0.25, sand, v.x, 0.25, v.z, Math.atan2(d.x, d.z)]; }))), school, court, flats, home, walker, friend, sky,
    still([0, 0.2], ...[[-3.2, -2.3], [0, -3.4], [3.5, -2.2], [-5.9, -0.6], [5.9, -0.7]].map(([x, z], i) => put([x, 0, z], tree(i % 2 ? moss : pine, 1.2)))),
    still([0, 0.2], ...[[-2.2, 3.9], [2.1, 4.1], [-1.6, 2.2], [1.6, 2.3], [4.3, 3.2]].map(([x, z], i) => [BEAD, 0.3, 0.25, 0.3, i % 2 ? pine : moss, x, 0.14, z]), ...[[-5.2, 2.8], [0.1, -0.75], [4.8, 2.5]].flatMap(([x, z]) => [[0.07, 1.4, 0.07, navy, x, 0, z], [0.2, 0.15, 0.2, honey, x, 1.4, z], [CONE, 0.2, 0.12, 0.2, navy, x, 1.5, z]])));
  return scene([[2.9, 3.6, 10.6], [1.8, 3.6, 10.4], [0.2, 3.6, 10.1], [-1.2, 3.6, 10.4], [-3.6, 7.6, 18.6], [-3.4, 9.6, 21.6]], [[-3.7, 1.8, 2], [-3.1, 1.8, 0.7], [-0.5, 1.8, -0.8], [2.3, 1.8, 0], [0.8, 1.6, 0.5], [0, 1.5, 0.4]], root, ({ p, time }) => {
    move(p);
    bell.rotation.z = sin(time * 6 + 1) * 0.62 * (ease(p, 0.06, 0.12) - ease(p, 0.2, 0.34)); ducks.rotation.y = -time * 0.16; sky.position.x = sin(time * 0.16) * 0.25;
    waft(puffs, time, 0.24 * ease(p, 0.62, 0.76), (at, t, i) => at.set(0.65 + sin(t * 4 + i) * 0.12 + t * 0.4, 2.75 + t * 1.7, -0.35));
  });
}

/* The empty lot fills in as the reader picks each step. */
function street() {
  const F = 0.5, SLOPE = 0.655, LONG = 1.94;
  // What it wears at first and what it's repainted with: walls, roof, trim, door and lawn.
  const coats = [["#b4bab5", paper], ["#76838b", aqua], ["#98a1a2", white], ["#76838b", gold], ["#a98a4c", grass]], paints = coats.map(([c]) => paint(c)), [wall, top, trim, front, soil] = paints, glass = lit(dim, 0);

  /* The house comes as flat card. Each piece flies in, turns and lands. */
  const gable = () => press([[2.6, 1.4, 0.08, ""], [ROOF, 2.6, 1, 0.08, "", 0, 1.4]], wall);
  const boards = many(new THREE.BoxGeometry(1, 0.138, 0.03), 16, () => navy), tiles = two.map(() => many(new THREE.BoxGeometry(LONG / 5 + 0.03, 0.045, 0.4), 30, () => navy));
  const halves = two.map((s, k) => put([], turn(group([0, 0, 0], tiles[k], press([[LONG, 0.07, 2.42, "", s * LONG / 2, -0.01], [0.3, 0.06, 2.5, "", 0, 0.11]], top), press([[LONG, 0.16, 0.05, "", s * LONG / 2, -0.11, 1.24]], trim)), 0, 0, -s * SLOPE)));
  const hinge = put([-0.36, 0.02, 0.09], press([[0.72, 1.12, 0.06, "", 0.36], [BEAD, 0.05, 0.05, 0.05, "", 0.61, 0.54, 0.05]], front));
  const entry = put([], press([[0.9, 1.24, 0.1, ""]], trim), press([[0.72, 1.12, 0.03, "", 0, 0.02, 0.045]], lit(warm)), hinge);
  /* Each piece in turn: where it lands, and how far to the side and to the front it comes from. */
  const pieces: [THREE.Object3D, ...number[]][] = [
    [still([], [2.9, 0.3, 2.3, card, 0, -0.3]), 0, 0, 0, 0, 0], [gable(), 0, 0, -0.95, 0, -1.6], ...two.map((s) => [press([[0.08, 1.4, 1.8, ""]], wall), s * 1.25, 0, 0, s * 1.5, 0] as [THREE.Object3D, ...number[]]), [put([], gable(), boards), 0, 0, 0.95, 0, 1.6],
    ...halves.map((o, i) => [o, 0, 2.42, 0, two[i] * 1.4, 0] as [THREE.Object3D, ...number[]]), [press([[0.36, 0.95, 0.36, ""], [0.48, 0.1, 0.48, "", 0, 0.95]], trim), 0.72, 1.85, -0.4, 0, 0],
    [put([], entry), 0, 0, 1.05, 0, 1.5], ...two.map((s) => [put([], press(pane(0, 0, 0, 0.48, 0.54), trim), press([[0.48, 0.54, 0.04, "", 0, 0, 0.02]], glass)), s * 0.86, 0.55, 1.07, s, 1] as [THREE.Object3D, ...number[]]),
  ];

  // The ramp goes down plank by plank. One unit up for every nine along.
  const RUN = 2.75, drop = Math.atan2(0.3, RUN), rise = (x: number) => 0.3 * clamp(1 - (x - 0.78) / RUN), planks = many(boxShape(0.184, 0.055, 1.12), 22, (i) => i % 2 ? wood : clay);
  const base = still([-0.82, 0.2, 0.71], [1.6, 0.23, 1, brown, 0.8], [RUN, 0.12, 1, brown, 1.57 + RUN / 2, 0.04, 0, 0, 0, -drop], [1.2, 0.04, 1.2, card, 4.92]);
  const rails = still([0, 0.2, 1.23], ...range(9).map((i) => [0.06, 0.6 + rise(i * 0.54 - 0.79), 0.06, navy, i * 0.54 - 0.79]), ...[0.88, 0.58].flatMap((y) => [[1.6, 0.06, 0.08, navy, 0, y], [2.77, 0.06, 0.08, navy, 2.15, y - 0.15, 0, 0, 0, -drop]]));

  // The empty lot, and the lots next door.
  const spot = (i: number, k: number) => (noise(i, k) - 0.5) * 3, board = put([0, 0.95], sign("?", 1.3)), post = put([0, 0.2, -0.5], press([[ROD, 0.07, 1.2, 0.07, navy, 0, 0, -0.1]]), board);
  const lot = still([0, 0.2, -0.8], ...range(24).flatMap((i) => [[CONE, 0.05, 0.3 + noise(i) * 0.25, 0.05, i % 3 ? grass : gold, spot(i, 5), 0, spot(i, 6), i, spot(i, 7) * 0.2], [BEAD, 0.14, 0.06, 0.11, i % 2 ? brown : honey, spot(i, 2), 0, spot(i, 3)]]), ...two.flatMap((s) => [...[-1.7, 0, 1.7].map((x) => [0.09, 0.6, 0.09, navy, x, 0, s * 1.6]), [3.4, 0.05, 0.03, paper, 0, 0.45, s * 1.6], [0.03, 0.05, 3.2, paper, s * 1.7, 0.45]]));
  const houses = [cottage(mint, navy, blue, gold, paint(teal)), cottage(sand, pine, moss, navy, paint(teal))].map(({ g }, i) => { const o = still([two[i] * 4.4, 0.2, -0.9], g, [0.7, 0.03, 0.9, card, 0, 0, 1.4]); o.scale.setScalar(1.2); return put([], o); });
  // A neighbor at the window, a cat on the wall and a car.
  const arm = still([0.14, 0.1, 0.06], [0.09, 0.42, 0.06, gold], [BEAD, 0.075, 0.075, 0.075, brown, 0, 0.47]), neighbor = put([-3.48, 0.6, 0.48], still([], [BEAD, 0.15, 0.15, 0.1, brown, -0.05, 0.36], [0.34, 0.2, 0.1, gold, -0.05, 0.02]), arm);
  const tail = press([[0.05, 0.4, 0.05, navy, 0, -0.4, 0, 0, 0, 0.3]]), cat = put([-2.4, 0.9, 0], still([], [BEAD, 0.12, 0.15, 0.13, navy, 0, 0.15], [BEAD, 0.105, 0.105, 0.105, navy, 0, 0.4, 0.03], ...two.map((x) => [CONE, 0.045, 0.1, 0.045, navy, x * 0.06, 0.45, 0.03]), [0.15, 0.6, 1.7, card, 0, -0.7, -0.4], [0.25, 0.07, 1.8, paper, 0, -0.07, -0.4]), tail);
  const car = still([], box(1.5, 0.3, 0.7, teal, [0, 0.14, 0], 0.1), box(0.85, 0.3, 0.6, paper, [-0.07, 0.4, 0], 0.1), ...two.flatMap((x) => [[0.35, 0.18, 0.62, navy, x * 0.2 - 0.07, 0.46], ...two.map((z) => [ROD, 0.15, 0.1, 0.15, navy, x * 0.45, 0.15, z * 0.35 - 0.05, 0, UP])])), sky = clouds(0);

  // Who moves in, who helps out, and what goes up once everyone is home.
  const people = [still([], rider(teal, sand)), still([], person(clay, brown, 1.1), [0.045, 0.95, 0.045, white, -0.35, 0.02, 0.4, 0, -0.4]), still([], person(pine, sand, 1.1), [0.35, 0.45, 0.05, paper, -0.1, 0.5, 0.35], [0.15, 0.05, 0.06, gold, -0.1, 0.95, 0.35])];
  const gifts = [still([-2.4, 0.2, 1], [0.09, 0.75, 0.09, navy], box(0.3, 0.25, 0.45, gold, [0, 0.75, 0], 0.06), [0.03, 0.3, 0.05, clay, 0.15, 0.9, 0.1]), still([-1.4, 0.2, 0.5], ...plant(-0.35, 0, -0.15, 0.6), ...plant(0.2, 0, 0.12, 0.5)), ...two.map((s) => still([s * 0.85, 0.8, 0.4], [0.65, 0.15, 0.2, clay], ...range(5).map((i) => [BEAD, 0.085, 0.085, 0.085, i % 2 ? gold : moss, i * 0.12 - 0.25, 0.2])))], spill = haze([0, F + 0.02, 0.6], 1.3);

  const build = once((p) => {
    const gone = ease(p, 0, 0.15); post.rotation.y = gone * 3; show(post, 1 - gone); lot.visible = gone < 1; lot.scale.y = 1.0001 - gone;
    pieces.forEach(([o, x, y, z, side, ahead], i) => { const a = 0.07 + i * 0.068, far = 1 - ease(p, a, a + 0.25), k = 1 - pop(p, a, a + 0.25); show(o, ease(p, a, a + 0.15)); o.position.set(x + side * far, y + max(k, 0) * 1.6, z + ahead * far); o.rotation.set(ahead * 0.7 * k, 0, -side * 0.7 * k); });
  });
  /* Every board and tile flips over to its new color, from left to right. */
  const adapt = once((p) => {
    const flip = (o: THREE.Object3D, m: THREE.InstancedMesh, i: number, [from, to]: string[], at: number) => { const t = ease(p, at * 0.4, at * 0.4 + 0.3); o.rotation.set(t * PI, 0, o.rotation.z * cos(t * PI)); m.setColorAt(i, ink.set(from).lerp(hue.set(to), clamp(t * 3 - 1)).multiplyScalar(1.06 - (i * 7 % 3) * 0.06)); m.instanceColor!.needsUpdate = true; };
    boards.place((o, i) => { o.position.set(0, i * 0.148 + 0.074, 0.062); o.scale.x = min(2.58, 5.85 - i * 0.385); flip(o, boards, i, coats[0], i / 16); });
    tiles.forEach((m, k) => m.place((o, i) => { const r = i % 5, q = floor(i / 5); o.position.set(two[k] * (r + 0.5) * (LONG / 5), 0.06, q * 0.408 - 1.02); o.rotation.z = two[k] * 0.06; flip(o, m, i, coats[1], (k ? 5 + r : 4 - r) / 12 + q * 0.03 + 0.1); }));
    paints.forEach((m, i) => m.color.set(coats[i][0]).lerp(ink.set(coats[i][1]), ease(p, 0.1 + i * 0.06, 0.5 + i * 0.06)));
    entry.scale.x = mix(0.74, 1, pop(p, 0.3, 0.6)); base.visible = p > 0.3; base.scale.x = max(ease(p, 0.3, 0.5), 0.0001); rails.visible = p > 0.7; rails.scale.y = max(pop(p, 0.7, 0.98), 0.0001);
    planks.place((o, i) => { const x = i < 8 ? i * 0.196 - 0.72 : i * 0.194 - 0.71, at = 0.36 + i * 0.017; o.position.set(x, 0.145 + rise(x) + (1 - ease(p, at, at + 0.14)) * 1.3, 0.71); o.rotation.set((1 - pop(p, at, at + 0.16)) * 1.2, 0, i < 8 ? 0 : -drop); o.scale.setScalar(ease(p, at, at + 0.07)); });
  });
  const settle = once((p) => {
    glass.color.set(dim).lerp(ink.set(warm), ease(p, 0, 0.25)); glass.emissiveIntensity = ease(p, 0, 0.25) * 0.5; show(spill, ease(p, 0.2, 0.5)); hinge.rotation.y = -1.8 * ease(p, 0.12, 0.5); show(neighbor, ease(p, 0.55, 0.75));
    people.forEach((o, i) => {
      const t = ease(p, 0.25 + i * 0.05, 0.95), x = mix([4.2, -3.8, 3.9][i], [0.3, -1.5, 2][i], t); show(o, ease(p, 0.2, 0.35));
      o.position.set(x, 0.2 + (i ? abs(sin(t * 26)) * 0.05 : rise(x)), [0.7, 1.9, 2.2][i]); o.rotation.y = mix([PI, UP, -UP][i], [4.1, 0.5, -0.35][i], ease(p, 0.8, 1));
    });
    gifts.forEach((o, i) => show(o, pop(p, 0.4 + i * 0.08, 0.6 + i * 0.08)));
  });
  const root = put([], still([], [12.4, 0.2, 4.4, grass, 0, 0, -0.9], [12.4, 0.2, 1.4, card, 0, 0, 2], [12.4, 0.12, 1.6, navy, 0, 0, 3.5], ...range(9).map((i) => [0.02, 0.01, 1.4, sand, i * 1.4 - 5.6, 0.2, 2]), ...range(7).map((i) => [0.9, 0.012, 0.09, sand, i * 1.8 - 5.4, 0.12, 3.5])),
    ...houses, put([], press([[3.5, 0.03, 3.3, "", 0, 0.2, -0.8]], soil), lot, post), put([0, F, -0.9], ...pieces.map(([o]) => o)), put([], base, planks, rails), put([], ...gifts, spill, ...people), put([], neighbor, still([-3.48, 0.6, 0.27], [0.6, 0.72, 0.05, blue])), cat,
    ...[[-2.6, -2.5, 1.7], [2.6, -2.6, 1.6], [-6, -2.3, 1.2], [6, -2.3, 1.2]].map(([x, z, s], i) => still([x, 0.2, z], tree(i % 3 ? moss : pine, s))), put([0, 0.12, 3], car), sky);
  return scene([[-4.4, 2.6, 11.6], [-3.8, 4.8, 15.4], [0.3, 5.4, 16], [3.8, 5, 15.6]], [[-0.1, 1.5, 0], [0, 1.7, 0.1], [0.1, 1.7, 0.1], [0.1, 1.7, 0.1]], root, ({ step, time }) => {
    // The clock behind a step starts fast and trails off. This evens it out.
    [build, adapt, settle].forEach((play, i) => { const s = clamp(step - i); play(0.35 * s + 0.65 * s ** 4); });
    board.rotation.z = sin(time * 1.3) * 0.05; tail.rotation.x = sin(time * 1.6) * 0.3; arm.rotation.z = -0.15 + sin(time * 7) * 0.45; sky.position.x = sin(time * 0.15) * 0.3;
    const t = ((time * 0.06 + 0.1) % 1) * 2.6; car.position.x = mix(-5.4, 5.4, min(t, 1)); show(car, ease(t, 0, 0.07) - ease(t, 0.95, 1));
  });
}

/* A maze of paperwork, with one way through to the door. */
function rules() {
  // Stacks of paper: where, how high, and which way they lean.
  const T = 0.115, G = 0.14, WAIT = 0.968, row = (n: number, x: number, z: number, low: number, k: number) => range(n).map((i) => ({ x: x + i * 1.16, z: z + noise(i, k) * 0.24, n: low + floor(noise(i, k + 1) * 8), a: noise(i, k + 2) * 6.3, by: low > 9 ? 0.02 : 0.01 }));
  const rows = [row(8, -5.4, 2, 3, 3), row(8, -2.7, -0.9, 4, 11), [...row(3, -5.6, -4.6, 17, 21), ...row(3, 3.4, -4.7, 16, 31)]];
  const lean = ({ x, z, n, a, by }: (typeof rows)[0][0], i = n) => [x + cos(a) * by * i + sin(i * 0.42 + a) * by * 2, G + i * T, z + sin(a) * by * i];
  const print = ([x, y, z]: number[]): Row[] => [[0.3, 0.012, 0.06, teal, x - 0.18, y, z - 0.42], ...range(5).map((l) => [0.66, 0.012, 0.035, navy, x, y, z - 0.26 + l * 0.14])];
  const piles = rows.map((stacks) => still([], ...stacks.flatMap((s) => [...range(s.n).map((i) => { const k = noise(i, s.a); return [0.95, T - 0.012, 1.2, k > 0.85 ? [teal, navy, gold, clay][i % 4] : i % 3 ? white : card, ...lean(s, i), (noise(i, s.a + 1) - 0.5) * 0.2]; }), ...print(lean(s))])));
  const binders = still([], ...[[3.9, 2.2, 0], [-4, -0.8, 1], [-3.6, -0.8, 2], [-2.4, -4.5, 3], [-2, -4.5, 0], [5.9, -2.6, 2]].flatMap(([x, z, i]) => [[0.3, 1.2, 1, [teal, gold, navy, clay][i], x, G, z], [0.2, 0.35, 0.02, paper, x, G + 0.7, z + 0.55]]));
  // Loose top sheets lift in the breeze.
  const loose = [rows[1][1], rows[1][6], rows[0][3], rows[2][1]].map((s) => { const [x, y, z] = lean(s); return still([x - 0.45, y + 0.014, z], [0.9, 0.014, 1.1, white, 0.45], ...print([0.45, 0.014, 0])); });

  // The way through, and the trail along it.
  const stops: V3[] = [[-5.9, 0, 4], [-3, 0, 3.8], [3, 0, 3.7], [4.8, 0, 3.3], [5.3, 0, 2.2], [4.6, 0, 1], [2.6, 0, 0.7], [-2.7, 0, 0.7], [-4.6, 0, 0.35], [-5.2, 0, -0.85], [-4.4, 0, -2], [-2.4, 0, -2.2], [-0.9, 0, -2], [0, 0, -2.1], [0.06, 0, -3.3]];
  const [lane, trail] = [cord(stops, 0.6, card), cord(stops, 0.12, lagoon)].map((o, i) => { o.scale.y = 0.02 + i * 0.08; o.position.y = G + 0.01 + i * 0.03; return flat(o); }), way = lane.curve, traveler = still([], rider(teal, sand, navy, 1, false));

  /* Rubber stamps come down as the traveler goes by. Each leaves a check. */
  const check = (r: number, color: string) => size(flat(still([], solid(new THREE.TorusGeometry(1, 0.12, 6, 30).scale(1, 1, 0.3), color), [0.22, 0.5, 0.04, color, -0.22, -0.32, 0, 0, 0, 0.785], [0.22, 1, 0.05, color, -0.26, -0.42, 0, 0, 0, -0.785])), r);
  const stamp = (s: number, color: string) => size(still([], [0.65, 0.1, 0.65, color], [0.7, 0.2, 0.7, brown, 0, 0.1], [CONE, 0.2, 1, 0.2, clay, 0, 0.3], [BEAD, 0.2, 0.2, 0.2, clay, 0, 0.95]), s);
  const stations = [[0, 2, 0.2], [0, 6, 0.34], [1, 4, 0.55], [1, 2, 0.64]].map(([r, i, at]) => { const mark = put([0, 0.03], turn(check(0.36, pine), 0, -UP)), press = put([], stamp(1, pine)); return { at, mark, press, g: put(lean(rows[r][i]), mark, press) }; });
  const seal = put([0, 1.4, 0.07], check(0.82, gold)), big = put([], turn(stamp(2.1, gold), 0, UP)), permit = put([2.55, G, -2.75], still([], [2.2, 2.6, 0.06, white], [2.35, 0.12, 0.36, navy], [0.75, 0.12, 0.02, teal, -0.5, 2.3, 0.035], ...[0.2, 0.37].map((y) => [1.6, 0.06, 0.02, navy, 0, y, 0.035])), seal, big);

  const light = lit(teal, 0), { g: home, door } = cottage(paper, navy, blue, gold, light), glows = [haze([0, 0.05, 1.9], 1.4), haze([0, 0.8, 1.3], 1.2, 0.65, 0)];
  const move = once((p) => {
    const t = mix(0.035, WAIT, ease(p, 0, 0.78) * 0.6 + clamp(p / 0.78) * 0.4) + (1 - WAIT) * ease(p, 0.89, 1);
    way.getPointAt(t, v); way.getTangentAt(t, d); trail.grow(t); traveler.position.set(v.x, G + 0.04, v.z); traveler.rotation.y = Math.atan2(-d.z, d.x);
    stations.forEach(({ at, mark, press }) => { const down = ease(t, at - 0.07, at - 0.02) - ease(t, at + 0.01, at + 0.1); show(press, ease(t, at - 0.13, at - 0.07) - ease(t, at + 0.04, at + 0.1)); press.position.y = 1.5 - down * 1.48; press.rotation.z = (1 - down) * 0.3; mark.visible = t > at - 0.021; });
    // The last stamp is gold, and the door opens.
    const hit = 1 - ease(p, 0.7, 0.785) ** 2, back = ease(p, 0.8, 0.88);
    show(big, ease(p, 0.68, 0.72) - ease(p, 0.8, 0.84)); big.position.set(back, 1.4 + (hit + back) * 3, 0.07 + hit * 3 + back * 2);
    seal.visible = p > 0.784; permit.rotation.x = -0.2 - (p > 0.785 ? 0.12 * sin((p - 0.785) * 90) * (1 - ease(p, 0.785, 0.87)) : 0);
    door.rotation.y = -2 * back; glows.forEach((o) => show(o, back)); light.color.set(teal).lerp(ink.set(warm), back); light.emissiveIntensity = back * 0.5;
  });
  const root = put([], still([], [12.6, G, 10.4, "#d8bd7a", 0, 0, -0.75]), lane, trail, ...piles, put([], binders, ...loose, ...stations.map(({ g }) => g)), permit, traveler, put([0, G, -5.05], put([], size(home, 1.4)), ...glows), ...two.map((s) => still([s * 2.1, G, -5.7], tree(s < 0 ? pine : moss, 1.65))));
  return scene([[-8.6, 4.4, 12.6], [-5.4, 9.4, 17], [-1, 13.4, 17.6], [2.8, 14, 18.6]], [[-2.7, 1.2, 2.3], [0.4, 0.5, 0.9], [0.1, 0.5, -0.5], [0, 0.4, -1]], root, ({ p, time }) => {
    move(p);
    loose.forEach((o, i) => { o.rotation.z = max(0, sin(time * 1.1 + i * 1.7) * 0.3 + sin(time * 2.7 + i) * 0.1); });
  });
}

/* A folding ruler makes a gentle ramp over a row of books, up to a door with a small world behind it. */
function advice() {
  const B = 0.12, X0 = -6, X1 = 1.9, RISE = 1.08, W = (X1 - X0) / 8, top = (x: number) => B + ((x - X0) / (X1 - X0)) * RISE, angle = Math.atan2(RISE, X1 - X0), L = W / cos(angle), HIGH = B + RISE, place = (i: number) => X0 + W * 0.9 + i * 0.408;
  // Every book has two darker bands on its spine.
  const books = many(press([[0.38, 1, 1.38, white], ...[0.2, 0.7].map((y) => [0.385, 0.06, 1.39, sand, 0, y])]).geometry, 17, (i) => [navy, gold, paper, pine, clay, teal][(i * 5 + (i >> 2)) % 6]); Object.assign(books.material, { vertexColors: true });
  const rule = range(8).map((i) => still([X0 + i * W, top(X0 + i * W)], [L - 0.02, 0.07, 1.5, honey, L / 2], ...range(8).map((k) => { const l = k % 4 ? 0.2 : 0.38; return [0.028, 0.012, l, navy, 0.06 + k * (L / 8), 0.07, 0.74 - l / 2]; }), [ROD, 0.07, 0.03, 0.07, clay, 0.07, 0.06, -0.5]));
  const pencil = (h: number, color: string, x = 0, z = 0): Row[] => [[ROD, 0.075, h, 0.075, color, x, 0, z], [CONE, 0.075, 0.2, 0.075, sand, x, h, z], [CONE, 0.032, 0.085, 0.032, navy, x, h + 0.118, z]];
  const posts = range(6).map((i) => { const x = X0 + 1.5 + i * 1.2; return still([x, top(x) - 0.05, -0.85], ...pencil(1.1, i % 2 ? teal : gold)); });
  const yarn = flat(cord(range(11).map((i): V3 => { const x = X0 + 1.5 + i * 0.6; return [x, top(x) + 0.85 - (i % 2) * 0.1, -0.75]; }), 0.03, clay));

  // The door stands on two big books. Behind it a small world pops up from the page.
  const at = [3.4, HIGH, -0.5, -0.62], door = leaf([-0.72], 1.42, 2.36, gold, wood), sunny = lit(warm);
  const pops = [put([0.1, 0.05, -2.8], press([[HALF, 1, 1, 1, ""], ...range(9).map((i) => { const a = i * 0.35 - 1.4; return [0.15, 0.5 + (i % 2) * 0.2, 0.05, "", -sin(a) * 1.2, cos(a) * 1.2, 0, 0, 0, a]; })], sunny)), still([0, 0, -2.4], [HALF, 0.95, 0.95, 1, moss, -1.1], [HALF, 1, 1, 1, grass, 1.2, 0, 0.05]),
    ...[[-1.4, -1.5, 0.75, mint, navy], [-0.4, -2, 0.9, paper, clay], [0.6, -1.8, 0.8, honey, pine], [1.5, -1.4, 0.7, paper, teal]].map(([x, z, s, wall, roof]) => put([+x, 0, +z], size(put([], still([], [1, 0.75, 0.4, wall, 0, 0, -0.2], [ROOF, 1, 0.5, 0.4, wall, 0, 0.75, -0.2], ...two.map((k) => [0.85, 0.08, 0.6, roof, k * 0.3, 1, -0.2, 0, 0, -k * 0.8]), [0.25, 0.45, 0.02, roof, 0, 0, 0.01]), press(two.map((k) => [0.2, 0.2, 0.03, "", k * 0.3, 0.35, 0]), sunny)), +s))),
    ...[[-2, -1], [0.12, -1.2], [2, -0.95]].map(([x, z]) => put([x, 0, z], still([], tree(pine, 0.5))))];
  const spill = haze([0, 0.03, 1.2], 1.5, 1), halo = haze([0, 1.1, -0.6], 1.9, 0.75, 0);

  // Things on the desk. The lamp keeps an eye on the student.
  const shade = put([-0.7, 4.8, -2], solid(new THREE.CylinderGeometry(0.2, 0.6, 0.7, 24, 1, true).rotateX(-UP), teal, [0, 0, 0.1]), press([[BEAD, 0.2, 0.2, 0.2, teal, 0, 0, -0.25]]), press([[ROD, 0.6, 0.02, 0.6, "", 0, 0, 0.4, 0, UP]], lit(white, 0.7))), beam = haze([], 1.5, 0.5);
  const earth = still([-4.6, B + 1.4, -2.5], [BEAD, 0.9, 0.9, 0.9, aqua], ...range(7).map((i) => { const y = (i % 3) * 0.4 - 0.4; return [BEAD, 0.4, 0.35, 0.4, grass, sin(i * 2.4) * 0.52, y, cos(i * 2.4) * 0.52]; }));
  const desk = still([0, B], [ROD, 0.65, 0.12, 0.65, navy, -1.6, 0, -2.7], ...[-1.6, -1.4].map((x) => [ROD, 0.05, 2.8, 0.05, navy, x, 0.05, -2.7, 0, 0, 0.35]), [BEAD, 0.13, 0.13, 0.13, gold, -2.5, 2.7, -2.7], [ROD, 0.06, 2.6, 0.06, navy, -2.5, 2.7, -2.7, 0, 0.25, -0.75],
    [ROD, 0.55, 0.1, 0.55, gold, -4.6, 0, -2.5], [ROD, 0.06, 0.5, 0.06, gold, -4.6, 0, -2.5], turn(solid(new THREE.TorusGeometry(1, 0.045, 6, 36, PI * 1.1), gold, [-4.6, 1.4, -2.5]), 0.3, 0, -2), [ROD, 0.4, 0.85, 0.4, clay, 0.6, 0, -2.3], ...range(4).flatMap((i) => pencil(1.3 + noise(i) * 0.4, [gold, navy, teal, pine][i], 0.4 + i * 0.15, (i % 2) * 0.2 - 2.4)),
    ...range(6).map((i) => [0.95, 0.05, 0.95, i % 2 ? honey : sand, -3.7, i * 0.05, 2.5, 0.3 + noise(i, 2) * 0.12]), [0.9, 0.2, 0.4, paper, -1.9, 0, 2.7, -0.35], [0.4, 0.2, 0.45, clay, -1.3, 0, 2.9, -0.35]);
  const planes = many(new THREE.ConeGeometry(0.35, 0.9, 3).rotateY(PI).rotateX(UP).scale(1, 0.4, 1), 6, paper); Object.assign(planes.material, { emissive: new THREE.Color(white), emissiveIntensity: 0.3 });
  const fly = (i: number, u: number, time: number, to: THREE.Vector3) => { const a = time * 0.5 + i * 2 + u * 3, k = u * (2 - u); return to.set(mix(3.4, i * 1.9 - 4.6, k) + cos(a) * 0.5 * u, mix(2.3, 5.2 + (i % 2) * 1.2, u) + sin(u * PI) * 0.7 + sin(a * 2) * 0.12 * u, mix(-0.8, noise(i, 6) * 2 - 1, k) + sin(a) * 0.5 * u + sin(u * PI) * 1.4); };
  const student = still([], rider(teal, brown, navy, 1.1), box(0.25, 0.5, 0.4, clay, [-0.5, 0.7, 0], 0.08));
  const move = once((p) => {
    const x = mix(X0 + 0.75, X1 + 0.1, ease(p, 0, 0.7) * 0.5 + clamp(p / 0.7) * 0.5), into = ease(p, 0.66, 0.86), q = 1 - into, next = x + 2.3, landed = clamp((x - X1 + 0.75) / 0.7);
    student.position.set(q * q * x + 5.4 * q * into + into * into * 3.3, mix(top(min(x, X1)) + 0.075, HIGH + 0.02, landed), -0.32 * into * into); student.rotation.set(0, into * 0.87, angle * (1 - landed));
    // Books slide in ahead of the student, then the ruler unfolds over them.
    books.place((o, i) => { const a = place(i), s = 1 - pop(next, a - 0.9, a + 0.5); o.position.set(a + 0.2, B, s * 2.6); o.rotation.y = s * 0.5; o.scale.setScalar(ease(next, a - 0.9, a - 0.5)); o.scale.y *= max(top(a) - B - 0.012, 0.03); });
    rule.forEach((o, i) => { const a = X0 + i * W - 0.1; show(o, ease(next, a, a + 0.4)); o.rotation.z = angle + (1 - pop(next, a, a + 1.1)) * 2.7; });
    posts.forEach((o) => show(o, pop(next, o.position.x + 0.5, o.position.x + 1.1))); yarn.grow((next + 3.5) / 5.6);
    const open = ease(p, 0.6, 0.75); door.rotation.y = 1.8 * open; show(halo, open); show(spill, open);
    pops.forEach((o, i) => { const a = 0.6 + i * 0.012; show(o, ease(p, a, a + 0.05)); o.rotation.x = (pop(p, a, a + 0.13) - 1) * 1.5; });
    v.copy(student.position); beam.position.copy(v); v.y += 0.9; shade.lookAt(v);
  });
  const root = put([], still([], [12.9, B, 7.6, "#84c4ba", 0.1, 0, -0.5], ...range(12).map((i) => [0.02, 0.01, 7.3, teal, i - 5.6, B, -0.5]), ...range(7).map((i) => [12.6, 0.01, 0.02, teal, 0.1, B, i - 3.6])), put([], books), put([], ...rule, ...posts, yarn),
    still([4.1, B, -1.1], ...[navy, clay].flatMap((color, i) => { const y = i * 0.54; return [[4.5, 0.07, 4.9, color, 0, y], [4.5, 0.07, 4.9, color, 0, y + 0.47], [4.3, 0.4, 4.7, paper, 0.04, y + 0.07], [0.07, 0.54, 4.9, color, -2.2, y]]; })),
    put(at, still([], ...two.map((s) => [0.2, 2.6, 0.3, navy, s * 0.85]), [2.1, 0.2, 0.35, navy, 0, 2.4], [1.5, 0.02, 0.3, sand]), door), put(at, ...pops, halo, spill), student, put([], shade, beam, desk, earth), planes);
  return scene([[-10.4, 3.6, 10.6], [-8, 4.6, 14.6], [-6.4, 6.2, 19], [-4.4, 7.4, 22.6]], [[-4, 1.2, -0.2], [-1.6, 1.7, -0.3], [0.3, 2.3, -0.5], [0.15, 2.8, -0.5]], root, ({ p, time }) => {
    move(p); earth.rotation.set(0, time * 0.12, -0.4);
    planes.place((o, i) => { const a = 0.67 + i * 0.012, u = ease(p, a, a + 0.13); fly(i, u + 0.03, time + 0.12, v); fly(i, u, time, o.position); o.lookAt(v); o.scale.setScalar(1.4 * ease(p, a, a + 0.04)); });
  });
}

export const models: Models = { fireside, path, street, rules, advice };
