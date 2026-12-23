import * as THREE from "three";
import { C, box, dye, group, mix, noise, range, size, solid, turn, type Color, type V3 } from "./base";

/* Wooden figures. A person is about 1.34 units tall, stands on y = 0 and faces
   the viewer (+z). Someone in a wheelchair faces right (+x).
   Each is one shape made of a few stiff parts, and a pose turns the parts at
   the joints, so a whole person costs one drawing however they stand. */

/** Turns at the joints in radians. An arm goes [forward, out to the side,
    bend at the elbow, twist inward] and a leg [forward, out, bend at the knee]. */
export type Pose = {
  armL?: number[]; armR?: number[]; legL?: number[]; legR?: number[];
  /** Lean forward, lean to the side, twist. */
  back?: number[];
  /** Nod, tilt, turn. */
  head?: number[];
  /** How far the hips come down. */
  drop?: number;
};
export const poses = {
  stand: { armL: [0.06, 0.13, 0.22], armR: [0.02, 0.13, 0.18] },
  relaxed: { armL: [0.05, 0.14, 0.2], armR: [0.35, 0.3, 1.5, 0.9], legL: [0.02, 0.09], legR: [0.02, 0.05], back: [0, 0.03, 0.12] },
  hips: { armL: [-0.25, 0.75, 1.75, 0.9], armR: [-0.25, 0.75, 1.75, 0.9] },
  crossed: { armL: [0.65, 0.12, 1.65, 1.15], armR: [0.75, 0.12, 1.5, 1.15] },
  wave: { armL: [0.1, 2.5, 0.55, -1.57], armR: [0.02, 0.13, 0.18], head: [0, 0.08] },
  raise: { armL: [3, 0.12, 0.1], armR: [0.02, 0.13, 0.18] },
  cheer: { armL: [2.8, -0.42, 0.25], armR: [2.8, -0.42, 0.25], head: [-0.18] },
  clap: { armL: [0.95, 0.05, 0.95, 0.75], armR: [0.95, 0.05, 0.95, 0.75] },
  talk: { armL: [0.6, 0.35, 1.25, -0.25], armR: [0.35, 0.3, 1.5, 0.2], head: [0, 0.05, 0.15] },
  point: { armL: [1.45, 0.25, 0.08], armR: [0.02, 0.13, 0.18] },
  show: { armL: [0.5, 1.15, 0.35, -0.6], armR: [0.02, 0.13, 0.18], head: [0, 0, 0.35] },
  carry: { armL: [0.75, 0.06, 0.95, 0.25], armR: [0.75, 0.06, 0.95, 0.25] },
  read: { armL: [0.6, 0.06, 1.45, 0.4], armR: [0.6, 0.06, 1.45, 0.4], head: [0.38] },
  phone: { armL: [0.6, 0.35, 2.25, 0.55], armR: [0.02, 0.13, 0.18], head: [0.05, 0.12] },
  push: { armL: [1.15, 0.08, 0.35], armR: [1.15, 0.08, 0.35], back: [0.14], legL: [0.32, 0.03, 0.2], legR: [-0.3, 0.03, 0.25] },
  sit: { armL: [0.55, 0.12, 0.75, 0.25], armR: [0.55, 0.12, 0.75, 0.25], legL: [1.5, 0.08, 1.5], legR: [1.5, 0.08, 1.5], drop: 0.25 },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof poses;

/** Any pose with someone sitting down in it. */
export const seated = (pose: Pose | PoseName): Pose => ({ ...poses.sit, ...(typeof pose === "string" ? poses[pose] : pose), legL: poses.sit.legL, legR: poses.sit.legR, drop: poses.sit.drop });
/** Part of the way from one pose to another. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const out: Pose = { drop: mix(a.drop ?? 0, b.drop ?? 0, t) };
  for (const k of ["armL", "armR", "legL", "legR", "back", "head"] as const) out[k] = range(4).map((i) => mix(a[k]?.[i] ?? 0, b[k]?.[i] ?? 0, t));
  return out;
}
/** How far someone 1 unit tall goes in one full step of each foot. */
export const STRIDE = 1.1;
/** Walking. `turns` counts full steps, so give it distance / (STRIDE * height). */
export function walking(turns: number, much = 1, arms: Pose = {}): Pose {
  const a = turns * Math.PI * 2, swing = Math.sin(a) * much;
  const knee = (s: number) => 0.12 * much + Math.max(0, Math.sin(a * 1 + s)) * 0.95 * much;
  return {
    legL: [swing * 0.5, 0.02, knee(1.75)], legR: [-swing * 0.5, 0.02, knee(1.75 + Math.PI)],
    armL: [-swing * 0.5 + 0.05, 0.12, 0.35 * much + 0.15], armR: [swing * 0.5 + 0.05, 0.12, 0.35 * much + 0.15],
    back: [0.04 * much, 0, -swing * 0.1], drop: (1 - Math.abs(Math.cos(a))) * 0.035 * much, ...arms,
  };
}
/** Hands on the armrests of a wheelchair with a motor, one of them at the joystick. */
const STEER: Pose = { armL: [0.16, 0.12, 1.42, -0.1], armR: [0.16, 0.12, 1.42, -0.1] };
/** Pushing the wheels of a wheelchair along. */
export function pushing(turns: number, much = 1): Pose {
  const a = Math.sin(turns * Math.PI * 2), b = Math.cos(turns * Math.PI * 2);
  const arm = [mix(0.42, 0.12 + a * 0.5, much), 0.34, mix(0.62, 0.72 - a * 0.42 + Math.max(0, -b) * 0.25, much), 0.25];
  return { armL: arm, armR: arm, back: [mix(0, 0.08 + a * 0.09, much)] };
}

export type Hair = "short" | "bob" | "long" | "bun" | "curls" | "wrap" | "cap" | "none";
export type Look = {
  legs?: string; hair?: Hair; tint?: string; shoes?: string;
  /** Longer on top: a coat or a dress. */
  cut?: "coat" | "dress";
  /** Anything different about this one. The same number always gives the same person. */
  seed?: number;
  pose?: Pose | PoseName;
  glasses?: boolean;
  /** A short beard in the color of the hair. */
  beard?: boolean;
  /** A child, with a bigger head for the body. Give a height of 0.55 to 0.8 of an adult's. */
  child?: boolean;
  /** A wheelchair with a motor. Without it, people push their own. */
  power?: boolean;
};
/** What changes the shape of a figure and not only its colors. */
type Build = { hair: Hair; style?: Look["cut"]; ride: boolean; low: boolean } & Pick<Look, "glasses" | "beard" | "child" | "power">;
const built = (hair: Hair, { cut, glasses, beard, child, power }: Look, ride: boolean, low = false): Build => ({ hair, style: cut, ride, low, glasses, beard, child, power });
type Part = "top" | "legs" | "skin" | "hair" | "shoes" | "chair" | "tyre" | "ink";
const PARTS: Part[] = ["top", "legs", "skin", "hair", "shoes", "chair", "tyre", "ink"];
type Bone = "root" | "back" | "head" | "armL" | "foreL" | "armR" | "foreR" | "legL" | "shinL" | "legR" | "shinR" | "wheelL" | "wheelR";
const BONES: Bone[] = ["root", "back", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "legR", "shinR", "wheelL", "wheelR"];
const HIP = 0.6, KNEE = 0.33, SHOULDER = 0.985, ELBOW = 0.775, ARM = 0.178, LEG = 0.08, NECK = 1.06, WHEEL = 0.36, TRACK = 0.27;

type Rig = { position: Float32Array; normal: Float32Array; bone: Uint8Array; part: Uint8Array; index: number[] };
const rigs = new Map<string, Rig>();
/** The parts of one kind of figure in its rest pose, arms and legs straight down. */
function rig({ hair, style, ride, low, glasses, beard, child, power }: Build): Rig {
  const key = [hair, style, ride, low, glasses, beard, child, ride && power].join();
  const ready = rigs.get(key);
  if (ready) return ready;
  const bits: { g: THREE.BufferGeometry; bone: Bone; part: Part }[] = [];
  const add = (bone: Bone, part: Part, g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { bits.push({ g: g.translate(x, y, z), bone, part }); };
  const round = low ? 6 : 10;
  const limb = (r1: number, r2: number, h: number) => {
    // A tube with a round top, hanging from its joint.
    const n = 2, points = range(n + 1).map((i) => { const a = (i / n) * (Math.PI / 2); return new THREE.Vector2(Math.max(Math.sin(a) * r1, 0.0001), Math.cos(a) * r1); });
    points.push(new THREE.Vector2(r2, -h), new THREE.Vector2(r2 * 0.7, -h - r2 * 0.6), new THREE.Vector2(0.0001, -h - r2 * 0.75));
    return new THREE.LatheGeometry(points.reverse(), low ? 5 : 8);
  };
  const orb = (r: number, sx = 1, sy = 1, sz = 1, w = low ? 8 : 14, h = low ? 6 : 10) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
  const lathe = (points: [number, number][], deep = 0.8) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), low ? 9 : 16).scale(1, 1, deep);
  const hem: [number, number][] = style === "dress" ? [[0.0001, 0.33], [0.22, 0.33], [0.235, 0.35], [0.19, 0.55], [0.145, 0.72]] : style === "coat" ? [[0.0001, 0.4], [0.18, 0.4], [0.195, 0.42], [0.175, 0.6], [0.158, 0.74]] : [[0.0001, 0.53], [0.15, 0.53], [0.163, 0.55], [0.158, 0.66], [0.152, 0.76]];
  // Seated, a long hem would stand up through the lap.
  add("back", "top", lathe([...(ride ? hem.slice(0, 1).map(() => [0.0001, 0.53] as [number, number]).concat([[0.15, 0.53], [0.163, 0.55], [0.158, 0.66], [0.152, 0.76]]) : hem), [0.168, 0.92], [0.16, 0.985], [0.115, 1.03], [0.06, 1.05], [0.0001, 1.055]]));
  add("back", "skin", new THREE.CylinderGeometry(0.048, 0.055, 0.12, round, 1, true), 0, 1.09);
  add("head", "skin", orb(0.15, 0.96, 1.08, 1), 0, 1.215);
  if (!low) { add("head", "skin", orb(0.024, 0.9, 1, 1, 7, 5), 0, 1.2, 0.152); add("head", "skin", orb(0.03, 0.5, 1, 0.8, 6, 4), 0.146, 1.21, 0); add("head", "skin", orb(0.03, 0.5, 1, 0.8, 6, 4), -0.146, 1.21, 0); }
  if (!low) for (const x of [0.052, -0.052]) add("head", "ink", orb(0.0145, 1, 1.25, 0.6, 7, 5), x, 1.232, 0.1425);
  if (glasses && !low) {
    for (const x of [0.055, -0.055]) add("head", "ink", new THREE.TorusGeometry(0.036, 0.0065, 5, 16).scale(1.12, 0.86, 1).rotateY(x * 5), x, 1.232, 0.15);
    add("head", "ink", new THREE.BoxGeometry(0.034, 0.009, 0.009), 0, 1.238, 0.16);
    for (const side of [1, -1]) add("head", "ink", new THREE.BoxGeometry(0.008, 0.01, 0.15).rotateY(side * -0.3), side * 0.121, 1.24, 0.085);
  }
  if (beard) add("head", "hair", new THREE.SphereGeometry(0.105, low ? 8 : 14, low ? 5 : 8, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54).scale(0.86, 0.82, 0.86), 0, 1.155, 0.062);
  // Hair sits over the back of the head and leaves the face clear.
  const mop = (r: number, down: number, tip: number) => new THREE.SphereGeometry(r, low ? 9 : 16, low ? 4 : 7, 0, Math.PI * 2, 0, down).rotateX(tip).scale(1, 1.08, 1.03);
  const lump = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number) => add("head", "hair", orb(r, sx, sy, sz, 10, 6), x, y, z);
  if (hair !== "none" && hair !== "wrap") add("head", "hair", mop(hair === "curls" ? 0.17 : 0.164, hair === "cap" ? 1.72 : 1.6, -0.78), 0, 1.22, -0.004);
  if (hair === "short" && !low) { lump(0.09, 1.25, 0.52, 0.85, 0.035, 1.352, 0.062); lump(0.07, 1, 0.55, 0.8, -0.072, 1.335, 0.066); }
  if (hair === "cap") { add("head", "shoes", mop(0.176, 1.36, -0.34), 0, 1.236); add("head", "shoes", new THREE.CylinderGeometry(0.125, 0.125, 0.018, low ? 8 : 16).scale(0.95, 1, 1).rotateX(-0.12), 0, 1.302, 0.112); }
  if (hair === "bob" || hair === "long") {
    // Down both sides and behind, open at the face.
    const h = hair === "bob" ? 0.25 : 0.4, w = low ? 8 : 18, fall = new THREE.CylinderGeometry(0.163, hair === "bob" ? 0.178 : 0.15, h, w, 2, true, Math.PI * 0.36, Math.PI * 1.28).scale(1, 1, 1.02).rotateX(hair === "bob" ? 0 : 0.08);
    const inner = fall.clone(), order = inner.index!;
    for (let i = 0; i < order.count; i += 3) { const k = order.getX(i); order.setX(i, order.getX(i + 1)); order.setX(i + 1, k); }
    for (const g of [fall, inner]) add("head", "hair", g, 0, 1.235 - h / 2, hair === "bob" ? -0.006 : -0.02);
    if (!low) { lump(0.09, 1.1, 0.5, 0.7, 0.062, 1.345, 0.07); lump(0.09, 1.1, 0.5, 0.7, -0.062, 1.345, 0.07); }
  }
  if (hair === "bun") { add("head", "hair", orb(0.074, 1, 0.92, 1), 0, 1.385, -0.09); if (!low) lump(0.1, 1.3, 0.45, 0.7, 0, 1.348, 0.06); }
  if (hair === "curls" && !low) for (const i of range(13)) { const a = i * 2.4, up = 0.2 + (i / 13) * 1.15; add("head", "hair", orb(0.06, 1, 1, 1, 7, 5), Math.sin(a) * Math.sin(up) * 0.155, 1.245 + Math.cos(up) * 0.15, -0.045 + Math.cos(a) * Math.sin(up) * 0.135); }
  if (hair === "wrap") { add("head", "hair", new THREE.SphereGeometry(0.17, low ? 9 : 18, low ? 6 : 12, 0, Math.PI * 2, 0, 2.2).rotateX(-1.36).scale(0.98, 1.06, 1), 0, 1.215, -0.004); add("back", "hair", lathe([[0.185, 0.94], [0.17, 1.0], [0.12, 1.07], [0.1, 1.13]], 0.84)); }
  for (const [side, L] of [[1, true], [-1, false]] as const) {
    const [arm, fore, leg, shin] = (L ? ["armL", "foreL", "legL", "shinL"] : ["armR", "foreR", "legR", "shinR"]) as Bone[];
    add(arm, "top", limb(0.056, 0.047, SHOULDER - ELBOW), side * ARM, SHOULDER);
    add(fore, "top", limb(0.047, 0.037, 0.14), side * ARM, ELBOW);
    add(fore, "skin", orb(0.041, 0.85, 1.25, 1, low ? 5 : 8, low ? 4 : 6), side * ARM, ELBOW - 0.195);
    const bare = style === "dress" && !ride;
    add(leg, bare ? "skin" : "legs", limb(bare ? 0.05 : 0.071, bare ? 0.045 : 0.06, HIP - KNEE), side * LEG, HIP);
    add(shin, bare ? "skin" : "legs", limb(bare ? 0.045 : 0.062, bare ? 0.036 : 0.052, KNEE - 0.075), side * LEG, KNEE);
    add(shin, "shoes", orb(0.06, 0.85, 0.72, 1.55, low ? 7 : 10, low ? 4 : 6), side * LEG, 0.043, 0.03);
  }
  if (ride) {
    const tube = (a: V3, b: V3, r: number, part: Part = "chair", bone: Bone = "root") => {
      const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), way = to.clone().sub(from), h = way.length();
      add(bone, part, new THREE.CylinderGeometry(r, r, h, low ? 5 : 7, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    };
    const block = (w: number, h: number, d: number, at: V3, tip = 0) => { const g = (box(w, h, d, C.navy, [0, 0, 0], 0.03).geometry as THREE.BufferGeometry).clone(); g.rotateX(tip); add("root", "chair", g, ...at); };
    block(0.4, 0.07, 0.42, [0, 0.4, 0.02]);
    if (power) {
      // A motor and a battery under the seat, four small wheels, a headrest and a joystick by one hand
      block(0.42, 0.5, 0.07, [0, 0.45, -0.2], -0.08); block(0.2, 0.12, 0.06, [0, 1.1, -0.25]); tube([0, 0.9, -0.24], [0, 1.12, -0.26], 0.018);
      block(0.38, 0.2, 0.46, [0, 0.13, -0.02]); block(0.12, 0.12, 0.2, [0, 0.31, 0]);
      for (const side of [1, -1]) {
        for (const [r, z] of [[0.15, -0.14], [0.09, 0.24]]) { add("root", "tyre", new THREE.CylinderGeometry(r, r, 0.07, low ? 9 : 18).rotateZ(Math.PI / 2), side * 0.235, r, z); add("root", "chair", new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.076, low ? 6 : 12).rotateZ(Math.PI / 2), side * 0.235, r, z); }
        block(0.07, 0.035, 0.32, [side * 0.235, 0.64, 0.02]); tube([side * 0.235, 0.45, -0.1], [side * 0.235, 0.65, -0.1], 0.016);
      }
      tube([-0.235, 0.67, 0.17], [-0.235, 0.75, 0.18], 0.012, "ink"); add("root", "ink", orb(0.022, 1, 1, 1, 7, 5), -0.235, 0.76, 0.18);
      tube([0, 0.34, 0.2], [0, 0.14, 0.34], 0.022);
    } else {
      // Light and low at the back, for someone who pushes their own
      block(0.38, 0.27, 0.05, [0, 0.46, -0.185], -0.12);
      for (const side of [1, -1]) {
        tube([side * 0.19, 0.42, -0.18], [side * 0.19, 0.75, -0.225], 0.016);
        tube([side * 0.2, 0.4, 0.22], [side * 0.13, 0.13, 0.36], 0.017); tube([side * 0.2, 0.4, -0.18], [side * 0.2, 0.4, 0.22], 0.017);
        tube([side * 0.2, 0.42, 0.16], [side * 0.2, 0.2, 0.2], 0.014);
        add("root", "tyre", new THREE.CylinderGeometry(0.075, 0.075, 0.035, low ? 8 : 14).rotateZ(Math.PI / 2), side * 0.2, 0.075, 0.24);
        const wheel: Bone = side > 0 ? "wheelL" : "wheelR";
        add(wheel, "tyre", new THREE.TorusGeometry(WHEEL - 0.022, 0.024, low ? 5 : 7, low ? 16 : 28).rotateY(Math.PI / 2), side * TRACK, WHEEL);
        if (!low) add(wheel, "chair", new THREE.TorusGeometry(WHEEL - 0.075, 0.01, 5, 24).rotateY(Math.PI / 2), side * (TRACK + 0.035), WHEEL);
        add(wheel, "chair", new THREE.CylinderGeometry(0.036, 0.036, 0.07, low ? 6 : 10).rotateZ(Math.PI / 2), side * TRACK, WHEEL);
        range(low ? 2 : 4).forEach((i) => add(wheel, "chair", new THREE.BoxGeometry(0.009, WHEEL * 2 - 0.05, 0.012).rotateX((i / (low ? 2 : 4)) * Math.PI), side * TRACK, WHEEL));
      }
    }
    block(0.32, 0.022, 0.16, [0, 0.115, 0.37]);
  }
  // A child's head is nearly as big as an adult's.
  if (child) for (const { g, bone } of bits) if (bone === "head") g.translate(0, -NECK, 0).scale(1.38, 1.38, 1.38).translate(0, NECK, 0);
  const total = bits.reduce((n, { g }) => n + g.attributes.position.count, 0);
  const it: Rig = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), bone: new Uint8Array(total), part: new Uint8Array(total), index: [] };
  let base = 0;
  for (const { g, bone, part } of bits) {
    it.position.set(g.attributes.position.array, base * 3); it.normal.set(g.attributes.normal.array, base * 3);
    const n = g.attributes.position.count, order = g.index!;
    it.bone.fill(BONES.indexOf(bone), base, base + n); it.part.fill(PARTS.indexOf(part), base, base + n);
    for (let i = 0; i < order.count; i++) it.index.push(base + order.getX(i));
    base += n;
  }
  rigs.set(key, it);
  return it;
}

const frames = BONES.map(() => new THREE.Matrix4()), step = new THREE.Matrix4(), e = new THREE.Euler();
/** Turns `bone` about a point, on top of whatever carries it. */
function joint(bone: Bone, on: Bone | null, [x, y, z]: V3, rx: number, ry: number, rz: number, order: THREE.EulerOrder = "ZXY") {
  const m = frames[BONES.indexOf(bone)];
  if (on) m.copy(frames[BONES.indexOf(on)]); else m.identity();
  m.multiply(step.makeTranslation(x, y, z)).multiply(step.makeRotationFromEuler(e.set(rx, ry, rz, order))).multiply(step.makeTranslation(-x, -y, -z));
}
function bend(from: Rig, pose: Pose, ride: boolean, roll: number, position: Float32Array, normal: Float32Array) {
  const { armL = [], armR = [], legL = [], legR = [], back = [], head = [] } = pose, drop = ride ? 0.115 : pose.drop ?? 0;
  joint("root", null, [0, 0, 0], 0, 0, 0);
  const hips = frames[BONES.indexOf("root")];
  hips.makeTranslation(0, -drop, 0);
  joint("back", "root", [0, HIP, 0], back[0] ?? 0, back[2] ?? 0, -(back[1] ?? 0));
  joint("head", "back", [0, NECK, 0], head[0] ?? 0, head[2] ?? 0, -(head[1] ?? 0));
  for (const [side, arm, fore, leg, shin, a, l] of [[1, "armL", "foreL", "legL", "shinL", armL, legL], [-1, "armR", "foreR", "legR", "shinR", armR, legR]] as const) {
    joint(arm, "back", [side * ARM, SHOULDER, 0], -(a[0] ?? 0), 0, side * (a[1] ?? 0));
    joint(fore, arm, [side * ARM, ELBOW, 0], -(a[2] ?? 0), -side * (a[3] ?? 0), 0, "YXZ");
    joint(leg, "root", [side * LEG, HIP, 0], -(ride ? 1.42 : l[0] ?? 0), 0, side * (ride ? 0.02 : l[1] ?? 0));
    joint(shin, leg, [side * LEG, KNEE, 0], ride ? 1.2 : l[2] ?? 0, 0, 0);
  }
  hips.identity();
  joint("wheelL", null, [TRACK, WHEEL, 0], roll, 0, 0); joint("wheelR", null, [-TRACK, WHEEL, 0], roll, 0, 0);
  const { position: p, normal: n, bone } = from;
  for (let i = 0, k = 0; i < bone.length; i++, k += 3) {
    const m = frames[bone[i]].elements, x = p[k], y = p[k + 1], z = p[k + 2], u = n[k], v = n[k + 1], w = n[k + 2];
    position[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; position[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; position[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    normal[k] = m[0] * u + m[4] * v + m[8] * w; normal[k + 1] = m[1] * u + m[5] * v + m[9] * w; normal[k + 2] = m[2] * u + m[6] * v + m[10] * w;
  }
}

const HAIR: Hair[] = ["short", "bob", "short", "bun", "curls", "short", "long", "short", "cap", "bob", "wrap", "none"];
const TINTS = ["#2a1a12", "#3b2416", C.deep, "#6b4426", "#1c1714", "#8f6234"];
/** Wood for faces and hands, light to dark. */
export const WOODS = [C.sand, "#dcb27c", "#c08a55", "#94613a", "#6a4227"];
export const wood = (i: number) => WOODS[Math.floor(noise(i, 8) * WOODS.length)];
const hex = (c: Color) => (typeof c === "string" ? c : "#" + (c as THREE.MeshLambertMaterial).color.getHexString());
const number = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
type Dress = Record<Part, string>;
function dressed(top: string, skin: string, h: number, look: Look, chair: string = C.navy) {
  const seed = look.seed ?? number(top + skin + h);
  const hair = look.hair ?? HAIR[Math.floor(noise(seed, 5) * HAIR.length)];
  // One colour all over is a statue, not a person in clothes.
  if (top === skin && !look.legs) return { hair: look.hair ?? "none", colors: { top, legs: top, skin, hair: top, shoes: top, chair, tyre: chair, ink: top } as Dress };
  const dark = new THREE.Color(top).getHSL({ h: 0, s: 0, l: 0 }).l < 0.3;
  const legs = look.legs ?? (dark ? ["#8a7a5c", "#6e8a93", "#a08a5a", "#7b8f86"] : [C.deep, "#23425a", "#3f3a2c", C.navy])[Math.floor(noise(seed, 6) * 4)];
  const scarf = [C.gold, C.mint, C.teal, "#b5674a", C.paper].filter((c) => c !== top)[Math.floor(noise(seed, 7) * 4)];
  return { hair, colors: { top, legs, skin, hair: look.tint ?? (hair === "wrap" ? scarf : TINTS[Math.floor(noise(seed, 4) * TINTS.length)]), shoes: look.shoes ?? (hair === "cap" ? scarf : "#3a2a20"), chair, tyre: chair === C.navy || chair === C.deep ? "#12283a" : chair, ink: "#1c1714" } as Dress };
}
const poseOf = (look: Look, usual: Pose): Pose => (typeof look.pose === "string" ? poses[look.pose] : look.pose ?? usual);
function shape(from: Rig, colors: Dress) {
  const g = new THREE.BufferGeometry(), color = new Float32Array(from.position.length), tints = PARTS.map((p) => new THREE.Color(colors[p]));
  for (let i = 0; i < from.part.length; i++) {
    const c = tints[from.part[i]], y = from.position[i * 3 + 1];
    // Under the chin, the hem and the feet are a little deeper.
    const k = PARTS[from.part[i]] === "skin" ? 1 - 0.2 * Math.max(0, 1 - Math.abs(y - 1.07) / 0.05) : 0.86 + 0.14 * Math.min(1, Math.max(0, (y - 0.02) / 0.75));
    color[i * 3] = c.r * k; color[i * 3 + 1] = c.g * k; color[i * 3 + 2] = c.b * k;
  }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(from.position.length), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(from.position.length), 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setIndex(from.index);
  return g;
}
const bodies = new Map<string, THREE.BufferGeometry>();
function body(top: Color, skin: Color, chair: Color | undefined, h: number, look: Look, usual: Pose) {
  const ride = chair !== undefined, { hair, colors } = dressed(hex(top), hex(skin), h, look, chair && hex(chair)), pose = poseOf(look, usual);
  const build = built(hair, look, ride), key = JSON.stringify([build, colors, pose]);
  let g = bodies.get(key);
  if (!g) {
    const from = rig(build);
    g = shape(from, colors);
    bend(from, pose, ride, 0, g.attributes.position.array as Float32Array, g.attributes.normal.array as Float32Array);
    bodies.set(key, g);
  }
  return solid(g, dye);
}

/** Someone standing. With one colour they are a plain wooden statue. */
export const person = (top: Color, skin: Color = top, h = 1, look: Look = {}) => size(group([0, 0, 0], body(top, skin, undefined, h, look, poses.stand)), h);
/** Someone sitting, without the chair. The seat goes at 0.27 times their height. */
export const sitter = (top: Color, skin: Color = top, h = 1, look: Look = {}) => size(group([0, 0, 0], body(top, skin, undefined, h, { ...look, pose: seated(look.pose ?? {}) }, poses.sit)), h);
/** Someone using a wheelchair, facing right. */
export function rider(top: Color, skin: Color = top, chair: Color = C.navy, h = 1, look: Look = {}) {
  return size(group([0, 0, 0], turn(body(top, skin, chair, h, look, look.power ? STEER : pushing(0, 0)), Math.PI / 2)), h);
}

/** Someone who moves. Call `pose` in a model's update with a pose, or a mix of
    two from `between`. `hands` carry things. A rider's wheels go round with `roll`. */
function mover(top: Color, skin: Color, chair: Color | undefined, h: number, look: Look) {
  const ride = chair !== undefined, { hair, colors } = dressed(hex(top), hex(skin), h, look, chair && hex(chair));
  const from = rig(built(hair, look, ride)), g = shape(from, colors), mesh = solid(g, dye);
  const [position, normal] = [g.attributes.position, g.attributes.normal] as THREE.BufferAttribute[];
  position.usage = normal.usage = THREE.DynamicDrawUsage;
  // Room for a raised arm, so nobody disappears at the edge of the picture.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.75, 0), 1.3);
  const hands = { L: new THREE.Group(), R: new THREE.Group() };
  for (const [hand, fore, side] of [[hands.L, "foreL", 1], [hands.R, "foreR", -1]] as const) {
    hand.matrixAutoUpdate = false; hand.userData.fore = BONES.indexOf(fore); hand.userData.rest = new THREE.Matrix4().makeTranslation(side * ARM, ELBOW - 0.2, 0);
    mesh.add(hand);
  }
  const holder = size(group([0, 0, 0], ride ? turn(group([0, 0, 0], mesh), Math.PI / 2) : mesh), h);
  let rolled = 0, now: Pose = poseOf(look, ride ? (look.power ? STEER : pushing(0, 0)) : poses.stand);
  const set = () => {
    bend(from, now, ride, rolled, position.array as Float32Array, normal.array as Float32Array);
    position.needsUpdate = normal.needsUpdate = true;
    for (const hand of [hands.L, hands.R]) if (hand.children.length) { hand.matrix.copy(frames[hand.userData.fore]).multiply(hand.userData.rest); hand.matrixWorldNeedsUpdate = true; }
  };
  set();
  return Object.assign(holder, {
    hands,
    pose(next: Pose | PoseName) { now = typeof next === "string" ? poses[next] : next; set(); },
    /** Walks to `far` units along, with `much` from 0 (standing) to 1. */
    walk(far: number, much = 1, arms: Pose = {}) { now = walking(far / (STRIDE * h), much, arms); set(); },
    /** Rolls to `far` units along, pushing on the way. */
    roll(far: number, much = 1) { rolled = far / (WHEEL * h); now = look.power ? STEER : pushing(far / (1.6 * h), much); set(); },
  });
}
export const walker = (top: Color, skin: Color = top, h = 1, look: Look = {}) => mover(top, skin, undefined, h, look);
export const roller = (top: Color, skin: Color = top, chair: Color = C.navy, h = 1, look: Look = {}) => mover(top, skin, chair, h, look);
export type Mover = ReturnType<typeof mover>;

/** One figure in separate shapes for a crowd, where each shape is one
    InstancedMesh with its own colour for every person. Riders face right. */
export function crowdShapes(kind: "stand" | "sit" | "ride" = "stand", look: Look = {}, low = true) {
  const ride = kind === "ride", from = rig(built(look.hair ?? "short", look, ride, low));
  const position = new Float32Array(from.position.length), normal = new Float32Array(from.position.length);
  const pose = kind === "sit" ? seated(look.pose ?? {}) : poseOf(look, ride ? pushing(0, 0) : poses.stand);
  bend(from, pose, ride, 0, position, normal);
  const pick = (...parts: Part[]) => {
    const wanted = parts.map((p) => PARTS.indexOf(p)), at = new Map<number, number>(), p: number[] = [], n: number[] = [], index: number[] = [];
    for (const i of from.index) {
      if (!wanted.includes(from.part[i])) continue;
      if (!at.has(i)) { at.set(i, at.size); p.push(...position.subarray(i * 3, i * 3 + 3)); n.push(...normal.subarray(i * 3, i * 3 + 3)); }
      index.push(at.get(i)!);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setIndex(index);
    return ride ? g.rotateY(Math.PI / 2) : g;
  };
  return { top: pick("top"), legs: pick("legs", "shoes"), skin: pick("skin"), hair: pick("hair"), chair: ride ? pick("chair", "tyre") : undefined };
}
