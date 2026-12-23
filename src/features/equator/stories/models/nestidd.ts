import * as THREE from "three";
import { C, armchair, beam, bench, between, box, boxShape, bush, car, clamp, cloud, confetti, cord, dye, each, ease, fuse, glows, group, house, lamppost, many, mix, noise, paint, person, poses, pushing, range, roller, seated, sign, sitter, size, solid, tree, turn, walker, WOODS, type Frame, type Light, type Model, type Models, type Pose, type V3, type View } from "./kit";

const { PI, abs, sin, cos, max, min } = Math, UP = PI / 2, two = [-1, 1], RAISED = [0.1, 2.5, 0.4, -UP];
const { navy, gold, paper, teal, mint, pine, sand, honey } = C, white = "#fff", card = "#e6dcc0", warm = "#ffd27a", clay = "#c9824f", brown = "#8a5a3c", lagoon = "#2a7a80", moss = "#3b8f7c", grass = "#5d8f6b";
/** Narrows a shape as it gets higher. */
const taper = (g: THREE.BufferGeometry, wide: (y: number) => number) => { const a = g.attributes.position.array; a.forEach((y, i) => { if (i % 3 === 1) a[i - 1] *= wide(y); }); g.computeVertexNormals(); return g; };
const CARD = boxShape(1, 1, 1), ROOF = taper(boxShape(1, 1, 1), (y) => 1 - y), ROD = new THREE.CylinderGeometry(1, 1, 1, 40).translate(0, 0.5, 0), CONE = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), BEAD = new THREE.SphereGeometry(1, 12, 9), HALF = new THREE.CircleGeometry(1, 28, 0, PI);

/** One piece of a model: its shape (a card when left out), width, height, depth, color, x, y, z, turn, tip and lean. */
type Row = (number | string | THREE.BufferGeometry)[];
type Bit = Row | THREE.Object3D;
const ink = new THREE.Color(), hue = new THREE.Color(), v = new THREE.Vector3(), d = new THREE.Vector3();
/** Puts pieces at x, y, z, with a turn. */
const put = ([x = 0, y = 0, z = 0, a = 0]: number[], ...o: THREE.Object3D[]) => turn(group([x, y, z], ...o), a);
/** The same for pieces that never move on their own, as one drawing. People, trees and such keep their own. */
const still = (at: number[], ...all: Bit[]) => fuse(put(at, ...all.map((bit) => {
  if (!Array.isArray(bit)) return bit;
  const [shape, w, h, deep, color, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0] = (typeof bit[0] === "object" ? bit : [CARD, ...bit]) as [THREE.BufferGeometry, number, number, number, string, ...number[]], o = solid(shape, color, [x, y, z]);
  o.scale.set(w, h, deep); o.rotation.set(b, a, c, "YXZ"); return o;
})));
/** Presses pieces into one mesh, in one material. */
const press = (bits: Bit[], material: THREE.Material = dye) => { const m = still([], ...bits).children[0] as THREE.Mesh; m.material = material; return m; };
const lit = (color: string, k = 0.5) => paint(color, { emissive: "#ffb648", emissiveIntensity: k });
/** Lights a window up. */
const wake = (m: THREE.MeshLambertMaterial, k: number) => { m.color.set(teal).lerp(ink.set(warm), k); m.emissiveIntensity = k * 0.5; };
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
/** Goes a little too far, then settles. */
const pop = (t: number, a = 0, b = 1) => { t = clamp((t - a) / (b - a)) - 1; return 1 + t * t * (2.4 * t + 1.4); };
const show = (o: THREE.Object3D, t: number) => { o.visible = t > 0.002; o.scale.setScalar(max(t, 0.0001)); };
/** Runs only when its number changes. */
const once = (job: (p: number) => void) => { let was = NaN; return (p: number) => { if (p !== was) job((was = p)); }; };
/** Moves someone along a way, looking ahead. */
const along = (o: THREE.Object3D, way: THREE.Curve<THREE.Vector3>, t: number, y: number, side = 0) => { way.getPointAt(t, v); way.getTangentAt(t, d); o.position.set(v.x, y, v.z); o.rotation.y = Math.atan2(d.x, d.z) - side; };
/** How much someone moves between a and b: not at all at either end. */
const busy = (p: number, a: number, b: number) => { const u = clamp((p - a) / (b - a)); return clamp(6 * u * (1 - u)); };
/** The one real lamp of a scene. */
const shine = ({ lamp }: Light, at: V3, power: number, color = "#ffcf9a") => Object.assign(lamp, { at, power, color });
/** Takes a hand or two off the wheels. */
const lift = (o: ReturnType<typeof roller>, k: number, arms: Pose) => { const idle = pushing(0, 0); if (k) o.pose(between(idle, { ...idle, ...arms }, k)); };
const curve = (points: V3[]) => new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
/** A scene, with the camera's way through it: from where, then to what. */
function scene(eyes: V3[], ats: V3[], root: THREE.Group, update: (frame: Frame) => void | boolean): Model {
  const a = curve(eyes), b = curve(ats), view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  return { root, views: [view, view], look: (p) => { a.getPoint(p, v).toArray(view.eye); b.getPoint(p, v).toArray(view.at); return view; }, alive: true, update };
}
const clouds = () => flat(still([], ...[-3.7, 3.7, 0.4].map((x, i) => put([x, 5.6 + i * 0.5, -3.4], cloud(0.8)))));
const pane = (x: number, y: number, z: number, w: number, h: number): Row[] => [[w + 0.14, h + 0.14, 0.05, paper, x, y - 0.07, z], [w + 0.24, 0.06, 0.16, paper, x, y - 0.12, z + 0.03], [0.04, h, 0.1, paper, x, y, z], [w, 0.04, 0.1, paper, x, y + h * 0.55, z]];
/** A door that swings on its left edge. */
const leaf = (at: number[], w: number, h: number, color: string, panel: string) => still(at, [w, h, 0.06, color, w / 2, 0.02], ...[0.13, 0.57].map((y) => [w * 0.6, h * 0.3, 0.02, panel, w / 2, h * y, 0.04]), [BEAD, 0.05, 0.05, 0.05, navy, w * 0.86, h / 2, 0.06]);
/** A house with a door that opens onto warm light. Its front faces +z. */
function home(roof: string, front: string, panel: string, pane: THREE.Material) {
  const door = leaf([-0.26, 0, 1.2], 0.52, 0.98, front, panel);
  return { door, g: put([], house({ roof, pane, door: front }, 1.45), press([[0.5, 0.98, 0.02, "", 0, 0, 1.15]], lit(warm)), door) };
}

/* A cozy night. A fire, two hosts and a guest on the big screen. */
function* fireside() {
  const bright = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // Lights hang from a pole on either side and the top of the screen.
  const string = cord([[-5.7, 5, 1.4], [-5, 4.8, 0], [-4, 6.3, -2.8], [0, 5.5, -2.8], [4, 6.3, -2.8], [5, 4.8, 0], [5.7, 5, 1.4]], 0.02, sand), bulbs = range(21).map((i) => string.curve.getPointAt((i + 0.5) / 21)), lights = glows(21, warm);
  /** A place in the ring around the fire. */
  const seat = (a: number, face = PI) => [sin(a) * 3.1, 0.35, 0.7 + cos(a) * 3.1, a + face], log: Row = [ROD, 0.3, 0.35, 0.3, clay], keen = [0.85, 0.1, 0.95, 0.5];
  yield;
  const hosts = yield* each(two, (s) => walker(s < 0 ? gold : teal, s < 0 ? sand : WOODS[2], 1.6, { hair: "short" }));
  yield;
  const guest = walker(paper, brown, 1.4, { hair: "bun" });
  yield;
  const camper = roller(honey, brown, teal, 1.4, { hair: "curls" });
  camper.hands.L.add(press([[ROD, 0.012, 1, 0.012, gold, 0, -1], [ROD, 0.05, 0.15, 0.05, white, 0, -1.1]]));

  // The guest is cut from paper, in a paper room of their own.
  const head = put([0, 2, 0.2], press([[0.4, 0.6, 0.04, card, 0, -0.4], [ROD, 0.65, 0.05, 0.65, sand, 0, 0.4, 0.04, 0, UP], [ROD, 0.8, 0.05, 0.8, brown, 0, 0.6, 0.02, 0, UP], [HALF, 0.68, 0.4, 1, brown, 0, 0.7, 0.1], ...two.map((s) => [BEAD, 0.06, 0.08, 0.03, navy, s * 0.22, 0.42, 0.09]), [HALF, 0.17, 0.12, 1, clay, 0, 0.2, 0.1, 0, 0, PI]], bright));
  const hand = put([1.5, 0, 0.3], press([[0.4, 1.1, 0.05, lagoon], [BEAD, 0.25, 0.35, 0.05, sand, 0, 1.3], [BEAD, 0.1, 0.2, 0.05, sand, -0.25, 1.2, 0, 0, 0, 0.7]], bright));
  const screen = flat(put([0, 1.6, -3.1], press([[7.4, 4.2, 0.04, "#7cb8b1"], [1.7, 1.9, 0.1, sand, -2.4, 1.6], [1.74, 0.5, 0.13, clay, -2.4, 1.6], [0.1, 1.93, 0.16, mint, -2.4, 1.6],
    [2.1, 0.1, 0.3, mint, 2.4, 2.4], ...range(6).map((i) => [0.2, 0.5 + noise(i) * 0.2, 0.2, [teal, gold, navy, paper][i % 4], 1.6 + i * 0.2, 2.5]), [HALF, 1.6, 1.6, 1, lagoon, 0, 0, 0.2], ...two.map((s) => [0.4, 0.2, 0.05, paper, s * 0.25, 1.4, 0.25, 0, 0, s * 0.7])], bright), head, hand));

  // Paper flames in four layers. Each one leans and licks.
  const TONGUE = taper(new THREE.PlaneGeometry(2, 1, 1, 9).translate(0, 0.5, 0), (y) => (1 - y) ** 1.2 * (0.7 + 1.9 * y));
  const flames = press([3, 4, 3, 2].flatMap((n, k) => range(n).map((i) => { const x = ((i + 0.5) / n - 0.5) * (1.3 - k * 0.3); return [TONGUE, 0.46 - k * 0.1, (1.9 - k * 0.4) * (1 - abs(x) * 0.6), 1, ["#d2461c", "#f0801f", "#ffba3d", white][k], x, 0, k * 0.1 + i * 0.01, 0, 0, x * 0.3]; })), bright);
  const tips = flames.geometry.attributes.position, rest = tips.array.slice(), fire = flat(put([0, 0.6, 0.7], flames)), sparks = glows(17, "#ffab3d"); flames.frustumCulled = false;

  yield;
  const sitting = [still(seat(-0.95), log, sitter(clay, sand, 1.4, { hair: "short", pose: { back: [0.35], armL: keen, armR: keen, head: [-0.2] } }))];
  yield;
  sitting.push(still(seat(1), log, sitter(mint, sand, 1.4, { pose: "relaxed" })));
  yield;
  const root = put([],
    still([0, 0, 0.7], ...["#174a70", clay, sand, lagoon, sand, clay, brown].map((color, i) => { const r = [6.3, 3.6, 3.4, 3.1, 1.9, 1.7, 1.2][i]; return [ROD, r, 0.3 + i * 0.012, r, color, 0, 0, i ? 0 : -0.4]; })),
    still([0, 0, 0.7], ...range(11).map((i) => [BEAD, 0.25, 0.2, 0.25, i % 3 ? "#4f626e" : card, sin(i * 0.55) * 1.1, 0.5, cos(i * 0.55) * 1.1]), ...range(6).map((i) => [ROD, 0.1, 0.8, 0.1, brown, 0, 0.6, 0, i, 0, 1.4])),
    still([0, 0.3, -3.3], [7.9, 4.7, 0.25, gold, 0, 1.1], ...two.map((s) => [0.3, 1.3, 0.2, gold, s * 3])), screen,
    ...two.map((s, i) => put([s * 1.9, 0.3, -1.5, -s * 0.5], hosts[i], still([], armchair(s < 0 ? lagoon : clay, 1.6)))),
    ...sitting,
    put(seat(-1.6), guest, still([], log)), put(seat(1.6, UP), camper), ...two.map((s) => still([s * 5, 0.3, -1.7], [ROD, 0.4, 0.5, 0.4, clay], ...range(11).map((i) => [CONE, 0.2, 2, 0.05, i % 2 ? pine : moss, 0, 0.4, 0, i * 2.4, 0, i && 0.3 + (i % 4) * 0.2]))),
    flat(put([], press([string, ...bulbs.map(({ x, y, z }) => [CONE, 0.1, 0.17, 0.1, brown, x, y - 0.17, z]), ...two.map((s) => [ROD, 0.07, 4.8, 0.07, sand, s * 5.7, 0.3, 1.4])]), lights)), fire, sparks,
    flat(put([], press([[ROD, 0.6, 0.05, 0.6, warm, -3, 8, -4, 0, UP], ...range(7).map((i) => [0.2, 0.2, 0.05, warm, i * 1.5 - 4, 7 + noise(i, 4) * 1.5, -4, 0, 0, 0.8])], bright))));

  return scene([[-1, 2.6, 13.4], [-4.6, 4, 16.5], [-1.5, 5.4, 21], [3.6, 5.6, 21.6]], [[0, 2, 0], [0, 3.1, 0], [0, 3.3, 0]], root, ({ p, time, light }) => {
    const flare = ease(p, 0.5, 0.78), night = ease(p, 0, 0.5), joy = ease(p, 0.72, 0.84), hail = 1 - night + joy, beat = 1 + flare * 0.2 + 0.05 * sin(time * 7) + 0.04 * sin(time * 11.3), rub = sin(time * 2) * 0.05;
    light.sun = mix(0.4, 0.1, night); light.sky = mix(0.5, 0.32, night); light.warm = light.cool = "#a8c3ff"; shine(light, [0, 1.4, 0.9], 24 * beat, "#ff9a42");
    for (let i = 0; i < tips.count; i++) { const y = rest[i * 3 + 1], k = rest[i * 3 + 2] * 60; tips.setXY(i, rest[i * 3] + max(0, y) ** 1.5 * 0.13 * sin(time * 3.4 - y * 2 + k), y * (0.95 + flare * 0.2 + 0.12 * sin(time * 5 + k))); }
    tips.needsUpdate = true; sparks.set(16, 0, 1.6, 1.2, 0.3 * beat, 1.6);
    range(16).forEach((i) => { const t = (time * (0.14 + noise(i) * 0.06) + noise(i, 2)) % 1; sparks.set(i, (noise(i, 3) - 0.5) * 0.9 + sin(t * 7 + i) * 0.3 * t, 1.4 + t * (1.8 + flare), 1.4, sin(t * PI), 0.1); });
    bulbs.forEach(({ x, y, z }, i) => { const k = pop(p, 0.4 + i * 0.02, 0.47 + i * 0.02); lights.set(i, x, y - 0.12, z + 0.12, k, k * 0.4); });
    head.rotation.set(0.3 * max(0, sin(time * 1.7)) ** 3, 0, sin(time * 0.8) * 0.04); hand.rotation.z = sin(time * 2.6) * 0.22 * hail - 0.1; hand.position.y = 0.1 + hail * 0.35;
    // The hosts take turns. Whoever talks does it with both hands.
    hosts.forEach((o, i) => { const s = two[i], k = time * 1.7 + i * 2, a = sin(k), b = sin(k * 1.3 + 1), arm = (u: number, w: number) => [0.7 + 0.3 * u, 0.45, 1.3 + 0.4 * w, -0.3];
      o.pose(seated(between({ ...poses.sit, head: [0.05 * a, 0, -s * 0.5] }, { armL: arm(a, b), armR: arm(b, a), back: [0.12 + 0.04 * a], head: [0.06 * b, 0.05 * a, -s * 0.3] }, ease(sin(time * 0.5 + i * PI) + 0.5 + joy)))); });
    // One listener warms their hands, then claps. The other toasts a marshmallow.
    const clap = [0.95, 0.05 + 0.13 * abs(sin(time * 7)), 0.95, 0.75], palm = [1.3 + rub, 0.1, 0.3 - rub];
    guest.pose(seated(between({ back: [0.24 + rub * 0.4], armL: palm, armR: palm }, { armL: clap, armR: clap }, joy)));
    camper.pose({ armL: [0.92 + rub, 0.05, 0.42], armR: [0.35, 0.2, 1], back: [0.1], head: [0, 0, rub * 2] });
  });
}

/* School, law, housing, then a company of their own. The town stands in a half ring. */
function* path() {
  // One light for the school, the court, their house and every floor of the apartments.
  const lights = range(8).map(() => lit(teal, 0.01)), step = [0.65, 0.03, 0.9, card];
  const panes = (rows: number[][], light: THREE.Material, w: number, h: number) => press(rows.map((at) => [w, h, 0.05, "", ...at]), light);
  // A school with a clock and a bell.
  const rooms = two.flatMap((x) => [0.35, 1.2].map((y) => [x * 1.15, y, 0.8]));
  const bell = still([0, 3.6, 0.05], [CONE, 0.3, 0.6, 0.3, gold, 0, -0.4], [BEAD, 0.07, 0.07, 0.07, navy, 0, -0.45]);
  const school = put([-4.7, 0.2, 0.8, 0.7], still([], [3.1, 1.8, 1.5, clay], [3.3, 0.15, 1.7, paper, 0, 1.8], ...rooms.flatMap(([x, y]) => pane(x, y, 0.75, 0.55, 0.5)), [1, 2.9, 1.7, clay, 0, 0, 0.05], [1.2, 0.1, 1.9, paper, 0, 2.9, 0.05], ...two.flatMap((x) => two.map((z) => [0.15, 0.7, 0.15, paper, x * 0.4, 3, z * 0.6])), [CONE, 0.95, 0.85, 0.95, navy, 0, 3.7, 0.05, 0.4],
    [ROD, 0.4, 0.05, 0.4, gold, 0, 2.4, 0.9, 0, UP], [ROD, 0.35, 0.08, 0.35, paper, 0, 2.4, 0.9, 0, UP], ...two.map((k) => [0.05, 0.25 - k * 0.03, 0.02, navy, 0, 2.4, 1, 0, 0, k]), [0.8, 1.2, 0.06, paper, 0, 0, 0.9], [0.6, 1.1, 0.06, navy, 0, 0, 0.95], [1.1, 0.08, 0.5, navy, 0, 1.3, 1.1], [...step, 0, 0, 1.4]), panes(rooms, lights[0], 0.55, 0.5), bell);
  // A courthouse whose doors open.
  const doors = two.map((s) => still([s * 0.45, 0.04, 0.35], [0.4, 1.4, 0.06, navy, -s * 0.2]));
  const court = put([-1.9, 0.2, -1.8, 0.4], still([], [2.9, 0.04, 2.1, paper, 0, 0, 0.05], [2.5, 2, 1.2, teal, 0, 0, -0.35], [1, 1.5, 0.05, paper, 0, 0, 0.25], ...two.flatMap((s) => [0.7, 1.2].flatMap((x) => [[ROD, 0.15, 1.8, 0.15, paper, s * x, 0.1, 0.8], ...[0.03, 1.9].map((y) => [0.4, 0.1, 0.4, paper, s * x, y, 0.8])])), [3, 0.25, 2.1, paper, 0, 2], [ROOF, 3.1, 0.8, 2.1, navy, 0, 2.25], [ROOF, 2.2, 0.55, 0.03, card, 0, 2.3, 1.1], [...step, 0, 0, 1.4]), panes([[0, 0.05, 0.3]], lights[1], 0.85, 1.4), ...doors);
  // An apartment block that lights up floor by floor.
  const floors = range(5).map((f) => [-0.65, 0.65, 0].slice(0, f ? 3 : 2).map((x) => [x, 0.6 + f * 0.7, 0.8]));
  yield;
  const flats = put([1.9, 0.2, -2, -0.4], still([], [2.1, 4.1, 1.5, paper], ...range(5).map((f) => [2.2, 0.05, 1.6, card, 0, 0.5 + f * 0.7]), [2.3, 0.15, 1.7, navy, 0, 4.1], [ROD, 0.3, 0.7, 0.3, clay, -0.5, 4.2, -0.2], [CONE, 0.35, 0.25, 0.35, navy, -0.5, 4.9, -0.2], ...floors.flat().map(([x, y]) => [0.5, 0.5, 0.05, navy, x, y - 0.05, 0.75]),
    [0.7, 1, 0.05, navy, 0, 0, 0.75], [0.95, 0.07, 0.5, gold, 0, 1, 1], ...range(4).flatMap((i) => { const x = i % 2 ? 0.65 : -0.65, y = 1.21 + i * 0.7; return [[0.65, 0.05, 0.35, navy, x, y, 0.9], [0.65, 0.2, 0.03, i % 3 ? teal : gold, x, y + 0.05, 1.1]]; }), put([0.65, 1.96, 0.95], person(gold, brown, 0.4, { hair: "short", pose: "wave" })), [...step, 0, 0, 1.4]), ...floors.map((rows, f) => panes(rows, lights[f + 3], 0.4, 0.4)));
  yield;
  const { g, door } = home(clay, navy, brown, lights[2]), own = put([4.3, 0.2, 0.5, -0.65], g, still([], [0.9, 0.04, 1.2, card, 0, 0, 1.8]));

  // The way ends in a circle at their own front walk. At every door they carry something new.
  yield;
  const [edge, road] = [paper, navy].map((color, i) => { const o = cord([[-4.5, 0, 4.1], [-3.4, 0, 3.2], [-2.7, 0, 1.8], [-2, 0, 0.8], [-1.1, 0, 0.2], [0, 0, 0], [1, 0, 0.2], [1.8, 0, 0.8], [2.1, 0, 1.5], [2.4, 0, 2.2]], 0.5 - i * 0.08, color); o.scale.y = 0.03 + i * 0.01; o.position.y = 0.205 + i * 0.013; return o; }), way = edge.curve, long = way.getLength();
  yield;
  const lead = walker(gold, sand, 1, { hair: "short" }), friend = walker(teal, brown, 1, { hair: "short" });
  yield;
  const walk = put([], lead, still([0, 0.6, -0.2], box(0.25, 0.35, 0.15, pine, [0, 0, 0], 0.06)));
  yield;
  const things = [press([[0.1, 0.25, 0.35, brown, 0, -0.3], [0.1, 0.05, 0.1, gold, 0, -0.08]]), press(two.map((k) => [ROD, 0.045, 0.8, 0.045, k > 0 ? mint : paper, k * 0.045, -0.4, 0.06]))];
  lead.hands.R.add(things[0]); lead.hands.L.add(things[1]);
  friend.hands.L.add(press([[ROD, 0.09, 0.03, 0.09, gold, 0, -0.02, 0, 0, UP], [0.035, 0.3, 0.035, gold, 0, -0.4], [0.1, 0.1, 0.035, gold, 0.05, -0.4]]));
  // Someone leaves the courthouse for the pond.
  yield;
  const lawyer = roller(clay, "#dcb27c", navy, 0.95, { hair: "bob" }), out = curve([[-1.7, 0, -1.2], [-1.3, 0, -0.3], [-1, 0, 0.5], [-0.9, 0, 1.4], [-0.6, 0, 2.1]]);
  yield;
  const ducks = put([0, 0.25, 3.4], ...two.map((k) => still([k * 0.6, 0, k * 0.2, UP - k * UP], [BEAD, 0.1, 0.08, 0.2, paper], [BEAD, 0.075, 0.075, 0.075, paper, 0, 0.15, 0.15], [BEAD, 0.04, 0.02, 0.07, gold, 0, 0.1, 0.2])));
  const move = once((p) => {
    let t = 0.05, much = 0; [[0, 0.17, 0.18], [0.19, 0.36, 0.22], [0.39, 0.54, 0.17], [0.57, 0.8, 0.38]].forEach(([a, b, far]) => { t += far * ease(p, a, b); much += busy(p, a, b); });
    const held = ease(p, 0.54, 0.57), joy = ease(p, 0.8, 0.9), go = ease(p, 0.55, 0.78), roll = ease(p, 0.44, 0.72);
    along(walk, way, min(t, 1), 0.25); walk.rotation.y = mix(walk.rotation.y, 0.2, joy);
    // The plans go under an arm, and up in the air when they get there.
    lead.walk(t * long, much, { ...(p > 0.36 && { armR: [0.04, 0.16, 0.12] }), ...(held && { armL: [0.6 * held + 2.1 * joy, 0.12, 0.2 + 1.2 * (held - joy), 0] }) });
    things.forEach((o, i) => show(o, pop(p, 0.33 + i * 0.18, 0.39 + i * 0.18)));
    friend.position.set(mix(4.4, 3.7, go), 0.25, mix(4, 2.7, go)); friend.rotation.y = mix(-2.6, -0.4, joy); friend.walk(go * 1.5, busy(p, 0.55, 0.78), { armL: [0.1, 0.13 + 2.4 * joy, 0.2 + 0.35 * joy, -1.57 * joy] });
    show(lawyer, ease(p, 0.38, 0.44) * 0.95); along(lawyer, out, roll, 0.225, UP); lawyer.roll(roll * 3.6, busy(p, 0.44, 0.72));
    // Each building wakes up as the walker gets there.
    lights.forEach((m, i) => { const a = [0.05, 0.24, 0.66][i] ?? 0.3 + i * 0.03; wake(m, ease(p, a, a + 0.08)); });
    doors.forEach((o, i) => { o.rotation.y = two[i] * 1.75 * pop(p, 0.24, 0.36); });
    door.rotation.y = -1.9 * ease(p, 0.79, 0.9);
  });
  yield;
  const green = yield* each([[[-3.2, -2.3], [0, -3.4], [3.5, -2.2], [-5.9, -0.6], [5.9, -0.7]], [[-2.4, 3.9], [1.9, 4.3], [-1.7, 2.3], [5.2, 2]], [[-5.2, 2.6], [0.1, -0.7], [4.7, 2.9]]], (spots, k) => still([0, 0.2], ...spots.map(([x, z], i) => put([x, 0, z], k > 1 ? lamppost(1.4) : (k ? bush : tree)(i % 2 ? moss : pine, 1.4 - k * 0.3)))));
  yield;
  const root = put([], still([], [ROD, 6.4, 0.2, 5.1, grass, 0, 0, 0.35], [ROD, 1.4, 0.22, 1.1, card, 0, 0, 3.4], [ROD, 1.2, 0.24, 1, teal, 0, 0, 3.4]), ducks,
    flat(still([], edge, road, [ROD, 0.9, 0.228, 0.9, paper, 2.9, 0, 2.4], [ROD, 0.8, 0.25, 0.8, navy, 2.9, 0, 2.4], ...range(17).map((i) => { const o = solid(CARD, sand); o.scale.set(0.05, 0.02, 0.25); along(o, way, (i + 0.5) / 18, 0.25); return o; }))), school, court, flats, own, walk, friend, lawyer, clouds(),
    ...green,
    still([0, 0.2], put([-1.9, 0, 3.4, 0.9], bench(gold, 1.2), put([0.2], sitter(lagoon, sand, 1, { pose: "read" })), still([0.2, 0.6, 0.35], [0.25, 0.15, 0.03, gold, 0, 0, 0, 0, -0.5]))));
  return scene([[2.4, 3.5, 11.8], [1, 3.6, 13], [-1, 4, 13.6], [-3.6, 7, 17.6], [-3.4, 9.6, 21.6]], [[-3.8, 1.8, 1.6], [-2.4, 1.7, 0], [1.6, 1.7, 0], [1, 1.8, 0.4], [0, 2, 0.4]], root, ({ p, time, light }) => {
    // The sun goes over as the years pass.
    light.from = [mix(-13, 9, p), 15, 11]; shine(light, [3.2, 0.9, 2], 4 * ease(p, 0.8, 0.9));
    move(p);
    bell.rotation.z = sin(time * 6 + 1) * 0.6 * (ease(p, 0.06, 0.12) - ease(p, 0.2, 0.34)); ducks.rotation.y = -time * 0.16;
  });
}

/* The empty lot fills in as the reader picks each step. */
function* street() {
  // What the house wears at first and what it's repainted with: walls, roof, ramp, trim, door and lawn.
  const coats = [["#b4bab5", paper], ["#76838b", teal], [clay, clay], ["#98a1a2", white], ["#76838b", gold], ["#a98a4c", grass]], paints = coats.map(([c]) => paint(c)), [wall, top, , trim, front, soil] = paints, glass = lit(teal, 0);
  const hinge = put([-0.35, 0.02, 1.1], press([[0.7, 1.1, 0.06, "", 0.35]], front));
  /* The big pieces, in the order they land. */
  const pieces = [
    still([], [2.9, 0.3, 2.3, card, 0, -0.3]), press([[2.6, 1.4, 2, ""], [ROOF, 2.6, 1, 2, "", 0, 1.4]], wall), press([...two.map((s) => [1.9, 0.07, 2.4, "", s * 0.75, 1.8, 0, 0, 0, -s * 0.65]), [0.3, 0.06, 2.5, "", 0, 2.5]], top),
    press([...two.map((s) => [1.9, 0.15, 0.05, "", s * 0.7, 1.7, 1.2, 0, 0, -s * 0.65]), [0.35, 0.95, 0.35, "", 0.7, 1.8, -0.4], [0.5, 0.1, 0.5, "", 0.7, 2.8, -0.4]], trim),
    put([], press([[0.9, 1.2, 0.1, "", 0, 0, 1]], trim), press([[0.68, 1.08, 0.03, "", 0, 0.02, 1.1]], lit(warm)), hinge), put([], press(two.flatMap((s) => pane(s * 0.85, 0.55, 1.1, 0.5, 0.55)), trim), press(two.map((s) => [0.5, 0.55, 0.08, "", s * 0.85, 0.55, 1.1]), glass)),
  ];
  // 16 boards on the front, 60 tiles on the roof and 22 planks in the ramp, which drops one unit for every nine along.
  const drop = 0.109, rise = (x: number) => 0.3 * clamp(1.28 - x / 2.75), bits = many(new THREE.BoxGeometry(1, 1, 1), 98, () => navy);
  yield;
  const base = still([-0.8, 0.2, 0.7], [1.6, 0.25, 1, brown, 0.8], [2.8, 0.1, 1, brown, 2.95, 0.02, 0, 0, 0, -drop]);
  const rails = still([0, 0.2, 1.2], ...range(9).map((i) => [0.06, 0.6 + rise(i * 0.55 - 0.8), 0.06, navy, i * 0.55 - 0.8]), ...[0.9, 0.6].flatMap((y) => [[1.6, 0.06, 0.08, navy, 0, y], [2.8, 0.06, 0.08, navy, 2.2, y - 0.15, 0, 0, 0, -drop]]));

  // The empty lot, the lots next door and a car.
  const spot = (i: number, k: number) => (noise(i, k) - 0.5) * 3, post = put([0, 0.2, -0.5], press([[ROD, 0.07, 1.2, 0.07, navy, 0, 0, -0.1]]), put([0, 0.95], sign("?", 1.3)));
  yield;
  const lot = still([0, 0.2, -0.8], ...range(40).map((i) => [CONE, 0.05, 0.2 + noise(i) * 0.3, 0.05, i % 3 ? grass : gold, spot(i, 5), 0, spot(i, 6), i, 0.1]));
  yield;
  const auto = car(teal), lawn = press([[3.5, 0.03, 3.3, "", 0, 0.2, -0.8]], soil);

  // Who moves in, who supports them and who brings a pie: where each comes from and stops, and how they stand there.
  yield;
  const resident = roller(teal, sand, navy, 1, { hair: "curls" });
  yield;
  const [a, b, c] = yield* each([[clay, brown, "bun"], [pine, sand, "short"], [gold, brown, "bob"]] as const, ([coat, skin, hair]) => walker(coat, skin, 1.1, { hair }));
  const crowd: [ReturnType<typeof walker>, number, number, number, number, number, Pose][] = [
    [a, -4.6, 2, -1, 2, 0.5, {}],
    [b, 4.9, 2, 2, 2, -0.3, { armL: [0.5, 0.1, 1.9, 0.5], armR: poses.show.armL, head: [0, 0, -0.35] }],
    [c, -4.4, 0.9, -2.7, 1.8, 0.75, poses.carry],
  ];
  crowd[0][0].hands.R.add(press([[ROD, 0.014, 0.9, 0.014, white, 0, -0.85, 0.08, 0, -0.1]])); crowd[1][0].hands.L.add(press([[0.3, 0.4, 0.03, brown, 0.04, -0.2, 0.08], [0.25, 0.3, 0.02, white, 0.04, -0.15, 0.06], [0.12, 0.06, 0.06, gold, 0.04, -0.21, 0.08]]));
  crowd[2][0].hands.L.add(press([[ROD, 0.2, 0.08, 0.2, paper, -0.15, -0.1, 0.06, 0, 1.7], [ROD, 0.2, 0.1, 0.2, clay, -0.15, -0.1, 0.06, 0, 1.7]]));

  /* Boards and tiles fly in, and flip over to a new color later. b builds the house and a adapts it. */
  const cover = once((both) => {
    const b = min(both, 1), a = both - b, gone = ease(b, 0, 0.15);
    bits.place((o, i) => {
      const k = i - 16, n = i - 76, s = two[i & 1], u = (k >> 1) % 5 * 0.39 + 0.2, X = n * 0.195 - 0.72, kind = +(k >= 0) + +(n >= 0);
      const [x, y, z, w, h, deep, tilt, at, late] = [[0, i * 0.148 + 0.07, 1.012, min(2.58, 5.85 - i * 0.385), 0.138, 0.03, 0, 0.25 + i * 0.015, i * 0.025], [s * (u * 0.79 + 0.04), 2.47 - u * 0.61, (k / 10 | 0) * 0.408 - 1.02, 0.418, 0.045, 0.4, -s * 0.6, 0.42 + k * 0.005, 0.3 + s * u * 0.15], [X, rise(X) - 0.33, 1.61, 0.184, 0.055, 1.12, -drop * +(n > 7), 0.36 + n * 0.017, 1]][kind];
      const t = n < 0 ? b : a, far = 1 - ease(t, at, at + 0.2), flip = ease(a, late, late + 0.3);
      o.position.set(x, y + far * 1.6, z + far); o.rotation.set((1 - pop(t, at, at + 0.2)) * 2 + flip * PI, 0, tilt, "ZYX"); o.scale.set(w, h, deep).multiplyScalar(ease(t, at, at + 0.08));
      bits.setColorAt(i, ink.set(coats[kind][0]).lerp(hue.set(coats[kind][1]), clamp(flip * 3 - 1)).multiplyScalar(1.06 - (i * 7 % 3) * 0.06));
    });
    bits.instanceColor!.needsUpdate = true;
    show(post, 1 - gone); show(lot, 1 - gone); lawn.position.y = -0.025 * ease(a);
    pieces.forEach((o, i) => { const at = 0.07 + i * 0.1, k = 1 - pop(b, at, at + 0.25); show(o, ease(b, at, at + 0.15)); o.position.y = max(k, 0) * 1.6; o.rotation.y = k; });
    paints.forEach((m, i) => m.color.set(coats[i][0]).lerp(ink.set(coats[i][1]), ease(a, i * 0.06, 0.4 + i * 0.06)));
    show(base, ease(a, 0.3, 0.5)); show(rails, pop(a, 0.7, 1));
  });
  const settle = once((p) => {
    const x = mix(4.3, 0.15, ease(p, 0.25, 0.9));
    wake(glass, ease(p, 0, 0.25)); hinge.rotation.y = -1.8 * ease(p, 0.12, 0.5);
    show(resident, ease(p, 0.2, 0.33) * 1.05); resident.position.set(x, 0.2 + rise(x), 0.7); resident.rotation.set(0, mix(PI, 4.35, ease(p, 0.78, 1)), drop * clamp((x - 0.5) * 3) * clamp((3.9 - x) * 3)); resident.roll(4.3 - x, busy(p, 0.25, 0.9));
    crowd.forEach(([o, x, z, w, e, face, idle], i) => {
      const at = 0.22 + i * 0.07, k = ease(p, at, at + 0.6), far = k * abs(w - x);
      show(o, ease(p, at, at + 0.13) * 1.1); o.position.set(mix(x, w, k), 0.2, mix(z, e, k)); o.rotation.y = mix(i & 1 ? -UP : UP, face, ease(p, at + 0.5, at + 0.68));
      // The cane sweeps from side to side.
      o.walk(far, busy(p, at, at + 0.6), i ? idle : { armR: [0.5, 0.1 + 0.16 * sin(far * 5), 0.42, 0.1] });
    });
  });
  yield;
  const houses = yield* each(two, (s) => still([s * 4.4, 0.2, -0.9], house(s < 0 ? { wall: mint } : { wall: sand, roof: pine, door: navy }, 1.7), [0.8, 0.03, 0.9, card, 0, 0, 1.7]));
  yield;
  const trees = yield* each([-2.6, 2.6, -6, 6], (x, i) => still([x, 0.2, -2.5], tree(i % 3 ? moss : pine, 1.65)));
  yield;
  const root = put([], still([], [12.4, 0.2, 4.4, grass, 0, 0, -0.9], [12.4, 0.2, 1.4, card, 0, 0, 2], [12.4, 0.1, 1.6, navy, 0, 0, 3.5], ...range(9).map((i) => [0.02, 0.01, 1.4, sand, i * 1.4 - 5.6, 0.2, 2]), ...range(7).map((i) => [0.9, 0.01, 0.09, sand, i * 1.8 - 5.4, 0.1, 3.5])),
    ...houses, put([], lawn, lot, post), put([0, 0.5, -0.9], bits, ...pieces), put([], base, rails), put([], resident, ...crowd.map(([o]) => o)),
    ...trees, put([0, 0.1, 3], auto), clouds());
  return scene([[-4.4, 2.6, 11.6], [-3.8, 4.8, 15.4], [0.3, 5.4, 16], [3.8, 5, 15.6]], [[0, 1.5, 0], [0, 1.7, 0]], root, ({ step, time, light }) => {
    // The clock behind a step starts fast and trails off. This evens it out.
    const [b, a, c] = range(3).map((i) => { const s = clamp(step - i); return 0.35 * s + 0.65 * s ** 4; }), wave = ease(c, 0.8, 1), t = (time * 0.05 + 0.1) % 1;
    cover(a + b); settle(c);
    lift(resident, wave, { armL: [0.1, 2.5 + sin(time * 6) * 0.2, 0.4, -UP] });
    shine(light, [0, 2, 1.8], 2 * ease(c, 0.2, 0.6));
    auto.position.x = mix(-5.3, 5.3, t); show(auto, 0.9 * min(1, t * 15, (1 - t) * 15));
  });
}

/* A maze of paperwork, with one way through to the door. */
function* rules() {
  // Stacks of paper: where, how high, and which way they lean.
  const G = 0.14, row = (n: number, x: number, z: number, low: number, k: number) => range(n).map((i) => ({ x: x + i * 1.16, z: z + noise(i, k) * 0.24, n: low + (noise(i, k + 1) * 8 | 0), a: noise(i, k + 2) * 6.3 }));
  const rows = [row(8, -5.4, 2, 3, 3), row(8, -2.7, -0.9, 2, 11), [...row(3, -5.6, -4.6, 17, 21), ...row(3, 3.4, -4.7, 16, 31)]];
  const lean = ({ x, z, n, a }: (typeof rows)[0][0], i = n) => [x + cos(a) * i * 0.015 + sin(i * 0.4 + a) * 0.03, G + i * 0.115, z + sin(a) * i * 0.015];
  const print = ([x, y, z]: number[]): Row[] => [[0.3, 0.012, 0.06, teal, x - 0.2, y, z - 0.4], ...range(5).map((l) => [0.65, 0.012, 0.035, navy, x, y, z - 0.25 + l * 0.15])];
  yield;
  const piles = yield* each(rows, (stacks) => still([], ...stacks.flatMap((s) => [...range(s.n).map((i) => { const k = noise(i, s.a); return [0.95, 0.103, 1.2, k > 0.85 ? [teal, navy, gold, clay][i % 4] : i % 3 ? white : card, ...lean(s, i), (noise(i, s.a + 1) - 0.5) * 0.2]; }), ...print(lean(s))])));
  yield;
  // Loose top sheets lift in the breeze.
  const loose = [rows[1][1], rows[1][6], rows[0][3], rows[2][1]].map((s) => { const [x, y, z] = lean(s); return still([x - 0.45, y + 0.014, z], [0.9, 0.014, 1.1, white, 0.45], ...print([0.45, 0.014, 0])); });

  yield;
  // The way through, and the trail along it.
  const stops: V3[] = [[-5.9, 0, 4], [-3, 0, 3.8], [3, 0, 3.7], [4.8, 0, 3.3], [5.3, 0, 2.2], [4.6, 0, 1], [2.6, 0, 0.7], [-2.7, 0, 0.7], [-4.6, 0, 0.35], [-5.2, 0, -0.85], [-4.4, 0, -2], [-2.4, 0, -2.2], [-0.9, 0, -2], [0, 0, -2.1], [0.06, 0, -3.3]];
  const [lane, trail] = [cord(stops, 0.6, card), cord(stops, 0.1, gold)].map((o, i) => { o.scale.y = 0.02 + i * 0.08; o.position.y = G + 0.01 + i * 0.03; return flat(o); }), way = lane.curve, long = way.getLength();
  yield;
  const traveler = roller(clay, sand, navy, 1.2, { hair: "bun" });

  yield;
  /* Rubber stamps come down as the traveler goes by. Each leaves a check. */
  const check = (r: number, color: string) => size(flat(still([], [ROD, 1.1, 0.03, 1.1, color, 0, 0, 0, 0, UP], [ROD, 0.9, 0.06, 0.9, white, 0, 0, 0, 0, UP], [0.2, 0.5, 0.04, color, -0.2, -0.3, 0.06, 0, 0, 0.8], [0.2, 1, 0.05, color, -0.25, -0.4, 0.06, 0, 0, -0.8])), r);
  const stamp = (s: number, color: string) => size(still([], [0.65, 0.1, 0.65, color], [0.7, 0.2, 0.7, brown, 0, 0.1], [CONE, 0.2, 1, 0.2, clay, 0, 0.3], [BEAD, 0.2, 0.2, 0.2, clay, 0, 0.95]), s);
  const stations = [[0, 2, 0.2], [0, 6, 0.34], [1, 4, 0.55], [1, 2, 0.64]].map(([r, i, at]) => { const mark = put([0, 0.03], turn(check(0.36, pine), 0, -UP)), press = put([], stamp(1, pine)); return { at, mark, press, g: put(lean(rows[r][i]), mark, press) }; });
  yield;
  const seal = put([0, 1.4, 0.07], check(0.8, gold)), big = put([], turn(stamp(2.1, gold), 0, UP)), permit = put([2.6, G, -2.8], still([], [2.2, 2.6, 0.06, white], [2.4, 0.1, 0.35, navy], [0.75, 0.1, 0.02, teal, -0.5, 2.3, 0.035], ...[0.2, 0.35].map((y) => [1.6, 0.06, 0.02, navy, 0, y, 0.035])), seal, big);

  yield;
  const glass = lit(teal, 0.01), { g, door } = home(navy, gold, navy, glass), bits = confetti(60, [gold, teal, clay, white]);
  const move = once((p) => {
    const t = ease(p, -0.1, 0.78) * 0.968 + ease(p, 0.89, 1) * 0.032, joy = ease(p, 0.785, 0.82) - ease(p, 0.86, 0.9), back = ease(p, 0.8, 0.88), hit = abs(p - 0.785), after = clamp((p - 0.785) * 5);
    along(traveler, way, t, G + 0.03, UP); trail.grow(t); traveler.roll(t * long, 1 - ease(p, 0.72, 0.78) + busy(p, 0.89, 1)); lift(traveler, joy, { armL: RAISED, armR: RAISED });
    stations.forEach(({ at, mark, press }) => { const off = abs(t - at); show(press, clamp(3 - off * 25)); press.position.y = off * 20; press.rotation.z = off * 5; mark.visible = t > at; });
    // The last stamp is gold, and the door opens.
    show(big, clamp(3 - hit * 50)); big.position.set(0, 1.4 + hit * 25, 0.07 + hit * 25); seal.visible = p > 0.785; permit.rotation.x = -0.2 - 0.12 * sin(after * 20) * (1 - after) ** 3; bits.fall(after, [1, 1, -1], 2);
    door.rotation.y = -2 * back; wake(glass, back);
  });
  yield;
  const root = put([], still([], [12.6, G, 10.4, lagoon, 0, 0, -0.75]), lane, trail, ...piles, put([], ...loose, ...stations.map(({ g }) => g)), permit, traveler, put([0, G, -5], put([], size(g, 1.4))), put([], size(bits, 2)), ...two.map((s) => still([s * 2.1, G, -5.7], tree(s < 0 ? pine : moss, 1.65))));
  return scene([[-8.6, 4.4, 12.6], [-5.4, 9.4, 17], [-1, 13.4, 17.6], [2.4, 12, 16.4]], [[-2.5, 1.2, 2.3], [1.4, 0.5, 0.9], [0.1, 0.5, -0.5], [0.4, 0.6, -1.4]], root, ({ p, time, light }) => {
    move(p); shine(light, [0, 1, -2.4], 4 * ease(p, 0.8, 0.88));
    loose.forEach((o, i) => { o.rotation.z = max(0, sin(time * 1.1 + i * 1.7) * 0.3 + sin(time * 2.7 + i) * 0.1); });
  });
}

/* A folding ruler makes a gentle ramp over a row of books, up to a door with a small world behind it. */
function* advice() {
  // The ruler climbs from the desk to the top of two big books: one unit up for every seven and a half along.
  const HIGH = 1.2, SLOPE = 0.134, top = (x: number) => 0.93 + x * 0.135;
  const books = many(boxShape(0.38, 1, 1.38), 17, (i) => [navy, gold, paper, pine, clay, teal][(i * 5 + (i >> 2)) % 6]);
  yield;
  const rule = range(8).map((i) => still([i - 6, top(i - 6)], [0.99, 0.07, 1.5, honey, 0.5], ...range(8).map((k) => { const l = k % 4 ? 0.2 : 0.4; return [0.03, 0.02, l, navy, 0.06 + k / 8, 0.065, 0.75 - l / 2]; }), [ROD, 0.07, 0.03, 0.07, clay, 0.07, 0.06, -0.5]));
  yield;
  const posts = range(6).map((i) => still([i * 1.2 - 4.5, top(i * 1.2 - 4.5), -0.85], [ROD, 0.075, 1.1, 0.075, i % 2 ? teal : gold], [CONE, 0.075, 0.2, 0.075, sand, 0, 1.1], [CONE, 0.03, 0.08, 0.03, navy, 0, 1.23]));


  yield;
  // The door stands on two big books. Behind it a small world pops up from the page.
  const at = [3.4, HIGH, -0.5, -0.6], door = leaf([-0.7], 1.4, 2.4, gold, brown), sunny = lit(warm);
  const village = yield* each([[-1.4, -1.5, mint, navy], [-0.4, -2, paper, clay], [0.6, -1.8, honey, pine], [1.5, -1.4, paper, teal]] as const, ([x, z, wall, roof]) => put([x, 0, z], house({ wall, roof, door: roof, pane: sunny }, 0.5)));
  yield;
  const pops = [put([0.1, 0.05, -2.8], press([[HALF, 1, 1, 1, ""], ...range(9).map((i) => { const a = i * 0.35 - 1.4; return [0.15, 0.5 + (i % 2) * 0.2, 0.05, "", -sin(a) * 1.2, cos(a) * 1.2, 0, 0, 0, a]; })], sunny)), still([0, 0, -2.4], [HALF, 0.95, 0.95, 1, moss, -1.1], [HALF, 1, 1, 1, grass, 1.2, 0, 0.05]),
    ...village];

  yield;
  // Things on the desk. The lamp keeps an eye on the student.
  const SHADE: V3 = [-0.7, 4.8, -2], OUT: V3 = [3, HIGH + 1.4, -1], ray = beam([0, 0, 0.3], [0, 0, 6], 1.5, warm, 0.4, 0.5), shade = put(SHADE, solid(new THREE.CylinderGeometry(0.2, 0.6, 0.7, 24, 1, true).rotateX(-UP), teal, [0, 0, 0.1]), press([[BEAD, 0.2, 0.2, 0.2, teal, 0, 0, -0.25]]), press([[ROD, 0.6, 0.02, 0.6, "", 0, 0, 0.4, 0, UP]], lit(white, 0.7)), ray);
  yield;
  const earth = still([-4.6, 1.5, -2.5], [BEAD, 0.9, 0.9, 0.9, teal], ...range(7).map((i) => { const y = (i % 3) * 0.4 - 0.4; return [BEAD, 0.4, 0.35, 0.4, grass, sin(i * 2.4) * 0.5, y, cos(i * 2.4) * 0.5]; }));
  const desk = still([0, 0.12], [ROD, 0.65, 0.1, 0.65, navy, -1.6, 0, -2.7], [ROD, 0.06, 2.8, 0.06, navy, -1.5, 0, -2.7, 0, 0, 0.35], [BEAD, 0.15, 0.15, 0.15, gold, -2.5, 2.7, -2.7], [ROD, 0.06, 2.6, 0.06, navy, -2.5, 2.7, -2.7, 0, 0.25, -0.75],
    [ROD, 0.55, 0.1, 0.55, gold, -4.6, 0, -2.5], [ROD, 0.06, 0.6, 0.06, gold, -4.6, 0, -2.5]);
  const planes = many(new THREE.ConeGeometry(0.35, 0.9, 3).rotateY(PI).rotateX(UP).scale(1, 0.4, 1), 6, white);
  yield;
  const wheels = roller(paper, brown, navy, 1.2, { hair: "curls" }), student = put([], wheels, still([-0.4, 0.6, 0], box(0.2, 0.4, 0.35, clay, [0, 0, 0], 0.07))), way = curve([[-5.4, 0, 0], [-2, 0, 0], [1.4, 0, 0], [2.6, 0, 0.2], [3.3, 0, -0.4]]);
  const move = once((p) => {
    along(student, way, ease(p, -0.15, 0.84), 0, UP);
    const { x } = student.position, next = x + 2.3, landed = clamp((x - 1.2) / 0.7), up = ease(p, 0.82, 0.9), open = ease(p, 0.56, 0.7);
    student.position.y = mix(top(x) + 0.075, HIGH + 0.02, landed); student.rotation.z = SLOPE * (1 - landed);
    // The slope takes longer pushes. At the door an arm goes up.
    wheels.roll(x, 1.4 - ease(p, 0.6, 0.84) * 1.4); lift(wheels, up, { armR: RAISED });
    // Books slide in ahead of the student, then the ruler unfolds over them.
    books.place((o, i) => { const a = i * 0.408 - 5.1, s = 1 - pop(next, a - 0.9, a + 0.5); o.position.set(a + 0.2, 0.12, s * 2.6); o.rotation.y = s * 0.5; o.scale.setScalar(ease(next, a - 0.9, a - 0.5)); o.scale.y *= max(top(a) - 0.132, 0.03); });
    rule.forEach((o, i) => { const a = i - 6.1; show(o, ease(next, a, a + 0.4)); o.rotation.z = SLOPE + (1 - pop(next, a, a + 1.1)) * 2.7; });
    posts.forEach((o) => show(o, pop(next, o.position.x + 0.5, o.position.x + 1.1)));
    door.rotation.y = 1.8 * open;
    pops.forEach((o, i) => { const a = 0.56 + i * 0.012; show(o, ease(p, a, a + 0.05)); o.rotation.x = (pop(p, a, a + 0.13) - 1) * 1.5; });
    v.copy(student.position); v.y += 0.9; shade.lookAt(v); ray.power(1 - open);
  });
  yield;
  const root = put([], still([], [12.9, 0.12, 7.6, "#84c4ba", 0.1, 0, -0.5], ...range(12).map((i) => [0.02, 0.01, 7.3, teal, i - 5.6, 0.12, -0.5]), ...range(7).map((i) => [12.6, 0.01, 0.02, teal, 0.1, 0.12, i - 3.6])), put([], books), put([], ...rule, ...posts),
    still([4.2, 0.12, -1.1], ...[navy, clay].flatMap((color, i) => { const y = i * 0.55; return [[4.5, 0.07, 4.9, color, 0, y], [4.5, 0.07, 4.9, color, 0, y + 0.45], [4.3, 0.4, 4.7, paper, 0.04, y + 0.07], [0.07, 0.55, 4.9, color, -2.2, y]]; })),
    put(at, still([], ...two.map((s) => [0.2, 2.6, 0.3, navy, s * 0.85]), [2.1, 0.2, 0.35, navy, 0, 2.4], [1.5, 0.02, 0.3, sand]), door), put(at, ...pops), student, put([], shade, desk, earth), planes);
  return scene([[-10.4, 3.6, 10.6], [-8, 4.6, 14.6], [-6.4, 6.2, 19], [-3, 6.4, 19.6]], [[-4, 1.2, -0.2], [-1.6, 1.7, -0.3], [0.3, 2.3, -0.5], [1.2, 2.7, -0.5]], root, ({ p, time, light }) => {
    // From lamplight into the day.
    const open = ease(p, 0.56, 0.7); light.sun = mix(0.72, 1, open); light.sky = mix(0.85, 1, open); shine(light, open < 0.5 ? SHADE : OUT, (22 - open * 9) * abs(1 - 2 * open));
    move(p); earth.rotation.set(0, time * 0.12, -0.4);
    // Paper planes leave through the door and circle over the desk.
    planes.place((o, i) => { const u = ease(p, 0.67 + i * 0.012, 0.8 + i * 0.012), a = time * 0.4 + i * 1.05 + u * 3; o.position.set(mix(3.4, cos(a) * (3.5 + i % 2) - 0.5, u), mix(2.3, 5.4 + i % 3 * 0.6, u) + sin(u * PI), mix(-0.8, sin(a) * 2 - 1, u)); o.rotation.set(-0.1, -a, 0.3, "YXZ"); o.scale.setScalar(1.3 * min(1, u * 6)); });
  });
}

export const models: Models = { fireside, path, street, rules, advice };
