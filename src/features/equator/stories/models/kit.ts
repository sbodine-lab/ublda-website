import * as THREE from "three";

/* Pieces for the paper models. One unit is roughly a person's height, y is up
   and a model stands on y = 0, inside about 12 by 12 units. */
export const C = {
  navy: "#0a3658", deep: "#06233b", teal: "#67b8b3", mint: "#b0d9cf", gold: "#d2a54b",
  sand: "#ead69f", olive: "#8d8839", paper: "#f7f4ec", pine: "#1a5651", honey: "#e8c57e", sea: "#9fd3cc",
} as const;

export type V3 = [x: number, y: number, z: number];
export type View = { eye: V3; at: V3 };
/** What a model hears on every frame. `p` runs from 0 to 1 as its part scrolls by. */
export type Frame = { p: number; time: number; pick: number; step: number; on: (option: number) => number };
export type Model = {
  root: THREE.Group;
  /** Where the camera starts and ends. */
  views: [View, View];
  /** Or where it is all along the way, when the route has more than two stops. */
  look?: (p: number) => View;
  update?: (frame: Frame) => void;
  /** Moves gently on its own. */
  alive?: boolean;
};
export type Backdrop = { key: string; p: number; pick: number; view: View };
export type Models = Record<string, () => Model>;

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far `v` has gone from a to b, eased at both ends. */
export const ease = (v: number, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A fixed scatter, so models are the same on every visit. */
export const noise = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const paint = (color: string, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...more });
const paints = new Map<string, THREE.MeshStandardMaterial>();
const shared = (color: string | THREE.Material) => {
  if (typeof color !== "string") return color;
  if (!paints.has(color)) paints.set(color, paint(color));
  return paints.get(color)!;
};
type Color = string | THREE.Material;

export function solid(geometry: THREE.BufferGeometry, color: Color, [x, y, z]: V3 = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, shared(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function group(at: V3, ...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  g.position.set(...at);
  if (children.length) g.add(...children);
  return g;
}
export const turn = <T extends THREE.Object3D>(o: T, y: number, x = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const size = <T extends THREE.Object3D>(o: T, s: number) => { o.scale.setScalar(s); return o; };

/* Every softened box is the same rounded cube with its corners moved apart.
   There are hundreds, so the slow part is worked out once. */
const cube = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5);
const corner = cube.attributes.position.array.map(Math.sign);
const bend = new THREE.BufferAttribute(new Float32Array(corner.length), 3);
for (let i = 0; i < bend.count; i++) {
  const [x, y, z] = [0, 1, 2].map((k) => cube.attributes.position.array[i * 3 + k] - corner[i * 3 + k] * 0.1);
  const l = Math.hypot(x, y, z);
  bend.setXYZ(i, x / l, y / l, z / l);
}
function softBox(w: number, h: number, d: number, r: number) {
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  const points = new Float32Array(corner.length);
  for (let i = 0; i < points.length; i++) points[i] = corner[i] * half[i % 3] + bend.array[i] * r + (i % 3 === 1 ? h / 2 : 0);
  return new THREE.BufferGeometry().setIndex(cube.index).setAttribute("position", new THREE.BufferAttribute(points, 3)).setAttribute("normal", bend);
}
/** A box with softened edges, standing on its base. */
export function box(w: number, h: number, d: number, color: Color, [x, y, z]: V3 = [0, 0, 0], r = 0.04) {
  return solid(r ? softBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, [x, y, z]);
}
export function rod(top: number, bottom: number, h: number, color: Color, at: V3 = [0, 0, 0], sides = 32) {
  const g = new THREE.CylinderGeometry(top, bottom, h, sides);
  g.translate(0, h / 2, 0);
  return solid(g, color, at);
}
export const ball = (r: number, color: Color, at: V3 = [0, 0, 0]) => solid(new THREE.SphereGeometry(r, 28, 20), color, at);
export const hoop = (r: number, tube: number, color: Color, at: V3 = [0, 0, 0], arc = Math.PI * 2) =>
  solid(new THREE.TorusGeometry(r, tube, 12, 64, arc), color, at);

/** A flat shape with some thickness, facing the viewer. */
export function cut(draw: (s: THREE.Shape) => void, depth: number, color: Color, at: V3 = [0, 0, 0], bevel = 0.02) {
  const s = new THREE.Shape();
  draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  return solid(g, color, at);
}
export const polygon = (points: [number, number][]) => (s: THREE.Shape) => {
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
};

/** A cord through points. `grow(0..1)` draws it from its start. */
export function cord(points: V3[], r: number, color: Color, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, "centripetal");
  const mesh = solid(new THREE.TubeGeometry(curve, points.length * 16, r, 10, closed), color);
  const total = mesh.geometry.index!.count;
  return Object.assign(mesh, {
    curve,
    grow: (t: number) => mesh.geometry.setDrawRange(0, Math.floor((total * clamp(t)) / 60) * 60),
  });
}

/** Many copies of one shape. `place` sets each one's position, turn and scale. */
export function many(geometry: THREE.BufferGeometry, n: number, color: string | ((i: number) => string)) {
  const mesh = new THREE.InstancedMesh(geometry, paint(typeof color === "string" ? color : "#ffffff"), n);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  if (typeof color !== "string") range(n).forEach((i) => mesh.setColorAt(i, new THREE.Color(color(i))));
  const o = new THREE.Object3D();
  const place = (fn: (o: THREE.Object3D, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
      fn(o, i);
      if (o.scale.x < 0.001) o.scale.setScalar(0.00001);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return Object.assign(mesh, { place });
}
export const boxShape = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);

/** A sheet of paper with a drawing on it, w by h units. */
export function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: V3 = [0, 0, 0], back: string = C.paper) {
  const canvas = document.createElement("canvas");
  const k = 128;
  canvas.width = w * k; canvas.height = h * k;
  const c = canvas.getContext("2d")!;
  c.scale(k, k);
  c.fillStyle = back; c.fillRect(0, 0, w, h);
  c.lineCap = c.lineJoin = "round";
  draw(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plain = shared(back);
  const g = new THREE.BoxGeometry(w, h, 0.05).translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(g, [plain, plain, plain, plain, paint("#ffffff", { map }), plain]);
  mesh.position.set(...at);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
/** Words on a small standing sign. */
export function sign(text: string, h = 0.7, ink: string = C.navy, back: string = C.paper) {
  const c = document.createElement("canvas").getContext("2d")!;
  c.font = "500 100px ClubSans, Arial, sans-serif";
  const w = (c.measureText(text).width / 100) * h * 0.56 + h * 0.6;
  return sheet(w, h, (d) => {
    d.fillStyle = ink; d.textAlign = "center"; d.textBaseline = "middle";
    d.font = `500 ${h * 0.56}px ClubSans, Arial, sans-serif`;
    d.fillText(text, w / 2, h * 0.53);
  }, [0, 0, 0], back);
}

const bodyShape = new THREE.LatheGeometry(
  [[0, 0], [0.29, 0], [0.31, 0.03], [0.3, 0.12], [0.235, 0.62], [0.225, 0.8], [0.2, 0.9], [0.13, 0.97], [0, 0.99]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
const headShape = new THREE.SphereGeometry(0.19, 28, 20);
/** A turned wooden figure. */
export function person(color: Color, head: Color = color, h = 1) {
  return size(group([0, 0, 0], solid(bodyShape, color), solid(headShape, head, [0, 1.15, 0])), h);
}
/** Someone using a wheelchair, facing right. In a crowd, `fine` can be off. */
export function rider(color: Color, head: Color = color, chair: Color = C.navy, h = 1, fine = true) {
  const body = solid(bodyShape, color, [-0.02, 0.4, 0]); body.scale.set(0.82, 0.76, 0.82);
  const lap = box(0.56, 0.2, 0.36, color, [0.24, 0.42, 0], 0.09);
  const shin = box(0.17, 0.42, 0.34, color, [0.46, 0.08, 0], 0.07);
  const ring = (r: number, tube: number) => solid(new THREE.TorusGeometry(r, tube, fine ? 12 : 6, fine ? 64 : 28), chair);
  const wheel = (z: number) => group([-0.04, 0.4, z], ring(0.37, 0.032), ring(0.3, 0.012), turn(rod(0.05, 0.05, 0.08, chair, [0, 0, -0.04]), 0, Math.PI / 2));
  const caster = (z: number) => turn(solid(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), chair, [0.42, 0.09, z]), 0, Math.PI / 2);
  return size(group([0, 0, 0], body, solid(headShape, head, [-0.02, 1.33, 0]), lap, shin,
    box(0.52, 0.06, 0.44, chair, [0.06, 0.37, 0], 0.02), box(0.06, 0.56, 0.44, chair, [-0.25, 0.42, 0], 0.02),
    box(0.16, 0.05, 0.05, chair, [-0.33, 0.93, 0.18], 0.02), box(0.16, 0.05, 0.05, chair, [-0.33, 0.93, -0.18], 0.02),
    box(0.3, 0.04, 0.36, chair, [0.52, 0.06, 0], 0.015),
    wheel(0.27), wheel(-0.27), caster(0.2), caster(-0.2)), h);
}
export function tree(color: Color = C.pine, h = 1) {
  const crown = ball(0.52, color, [0, 1.3, 0]); crown.scale.set(1, 1.3, 1);
  return size(group([0, 0, 0], rod(0.05, 0.07, 0.8, C.navy), crown), h);
}
export function pine(color: Color = C.pine, h = 1) {
  return size(group([0, 0, 0], rod(0.08, 0.1, 0.5, C.navy), ...range(4).map((i) => rod(0.02 + (3 - i) * 0.07, 0.72 - i * 0.14, 0.78, color, [0, 0.4 + i * 0.5, 0], 20))), h);
}
export function house({ wall = C.paper, roof = C.navy, door = C.gold, pane = C.teal }: { wall?: Color; roof?: Color; door?: Color; pane?: Color } = {}, s = 1) {
  const slope = cut(polygon([[-1.02, 0.94], [0, 1.78], [1.02, 0.94], [0.95, 0.84], [0, 1.62], [-0.95, 0.84]]), 1.62, roof, [0, 0, 0], 0.01);
  const pane1 = (x: number, z = 0.72) => group([x, 0.42, z], box(0.36, 0.38, 0.06, C.navy, [0, 0, 0], 0.01), box(0.28, 0.3, 0.08, pane, [0, 0.04, 0], 0.005));
  return size(group([0, 0, 0],
    cut(polygon([[-0.85, 0], [0.85, 0], [0.85, 0.94], [0, 1.64], [-0.85, 0.94]]), 1.36, wall, [0, 0, 0], 0.01), slope,
    box(0.34, 0.66, 0.08, door, [0, 0, 0.71], 0.02), ball(0.025, C.navy, [0.1, 0.33, 0.77]), pane1(-0.53), pane1(0.53),
    box(0.22, 0.6, 0.22, roof, [0.5, 1.2, -0.3], 0.01)), s);
}
/** A pile of coins. */
export const coins = (n: number, r = 0.32) => group([0, 0, 0], ...range(n).map((i) => rod(r, r, 0.1, i % 2 ? C.gold : C.honey, [noise(i) * 0.04, i * 0.115, noise(i, 2) * 0.04])));
/** Low ground for a model to stand on. */
export const slab = (w: number, d: number, color: Color, at: V3 = [0, 0, 0], h = 0.24) => box(w, h, d, color, at, 0.08);
