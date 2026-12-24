import * as THREE from "three";

/* Pieces for the paper models. One unit is roughly a person's height, y is up
   and a model stands on y = 0, inside about 12 by 12 units. */
export const C = {
  navy: "#0a3658", deep: "#06233b", teal: "#67b8b3", mint: "#b0d9cf", gold: "#d2a54b",
  sand: "#ead69f", olive: "#8d8839", paper: "#f7f4ec", pine: "#1a5651", honey: "#e8c57e", sea: "#9fd3cc",
} as const;

export type V3 = [x: number, y: number, z: number];
export type View = { eye: V3; at: V3 };
/** The light on a model. `sun` and `sky` are shares of the usual daylight, and
    `lamp` is one small light that can stand anywhere, such as in a window. */
export type Light = { sun: number; sky: number; warm: string; cool: string; from: V3; lamp: { at: V3; power: number; color: string } };
/** What a model hears on every frame. `p` runs from 0 to 1 as its part scrolls by. */
export type Frame = {
  p: number; time: number; dt: number; pick: number; step: number; on: (option: number) => number;
  /** Daylight again on every frame. Change it for dusk, a dark hall or a lit window. */
  light: Light;
  /** Where the mouse is, from -0.5 to 0.5 each way. */
  mouse: { x: number; y: number };
};
export type Model = {
  root: THREE.Group;
  /** Where the camera starts and ends. */
  views: [View, View];
  /** Or where it is all along the way, when the route has more than two stops. */
  look?: (p: number) => View;
  /** Give back false when nothing that casts a shadow has moved. It saves half the work of a frame. */
  update?: (frame: Frame) => void | boolean;
  /** Moves gently on its own. */
  alive?: boolean;
};
export type Backdrop = { key: string; p: number; pick: number; view: View };
/** A model being built in steps. The page gets a moment at each `yield`, so put
    one wherever a few thousandths of a second of work have gone by. */
export type Making = Generator<void, Model>;
export type Models = Record<string, () => Model | Making>;
/** Makes one thing for each item of a list, with a moment for the page in between. Use it as `yield* each(...)`. */
export function* each<T, U>(list: readonly T[], make: (item: T, i: number) => U): Generator<void, U[]> {
  const all: U[] = [];
  for (const item of list) { if (all.length) yield; all.push(make(item, all.length)); }
  return all;
}
/** Builds a model in one go, to stand inside another. */
export function whole(steps: Making): Model {
  for (;;) { const { done, value } = steps.next(); if (done) return value; }
}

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

/** Soft shadows take 16 looks at the shadow map for every dot on screen. Most
    dots are fully in the light or fully in the shade, and six looks show that.
    A side that faces away from the sun needs none. */
export function quickShadows(shader: THREE.WebGLProgramParametersWithUniforms) {
  const look = (x: number, y: number) => `texture2DCompare( shadowMap, uv + vec2( ${x}.0, ${y}.0 ) * texelSize, shadowCoord.z )`;
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <shadowmap_pars_fragment>", THREE.ShaderChunk.shadowmap_pars_fragment.replace(/(uv -= f \* texelSize;\s*)shadow = /, `$1
      float lit = ${[[0, 0], [1, 1], [-1, -1], [2, -1], [-1, 2], [2, 2]].map(([x, y]) => look(x, y)).join(" + ")};
      if ( lit == 0.0 || lit == 6.0 ) shadow = lit / 6.0;
      else shadow = `))
    .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replaceAll("directLight.visible && receiveShadow", "directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0"));
}
/* Matte paper. It deepens towards the ground and catches the sky along its
   edges, which costs less than the shine of a standard surface. */
function paper(shader: THREE.WebGLProgramParametersWithUniforms) {
  quickShadows(shader);
  shader.vertexShader = shader.vertexShader.replace("void main() {", "varying float vLow;\nvoid main() {").replace("#include <project_vertex>", `#include <project_vertex>
    vec4 spot = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      spot = instanceMatrix * spot;
    #endif
    vLow = ( modelMatrix * spot ).y;`);
  shader.fragmentShader = shader.fragmentShader.replace("void main() {", "varying float vLow;\nvoid main() {").replace("#include <opaque_fragment>", `
    float edge = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
    outgoingLight *= 0.84 + 0.16 * smoothstep( -0.3, 2.4, vLow );
    outgoingLight += ( diffuseColor.rgb * 0.55 + 0.05 ) * edge * edge * edge * ( 0.6 + 0.4 * normal.y );
    #include <opaque_fragment>`);
}
export const paint = (color: string, more: THREE.MeshLambertMaterialParameters = {}) => {
  const m = new THREE.MeshLambertMaterial({ color, ...more });
  m.onBeforeCompile = paper;
  return m;
};
const paints = new Map<string, THREE.MeshLambertMaterial>();
const shared = (color: string | THREE.Material) => {
  if (typeof color !== "string") return color;
  if (!paints.has(color)) paints.set(color, paint(color));
  return paints.get(color)!;
};
export type Color = string | THREE.Material;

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
   There are hundreds, so the slow part is worked out once. Small ones need
   fewer sides. */
const rounded = (n: number) => {
  const cube = new THREE.BoxGeometry(1, 1, 1, n, n, n), at = cube.attributes.position.array;
  const corner = at.map(Math.sign), bend = new THREE.BufferAttribute(new Float32Array(corner.length), 3);
  for (let i = 0; i < bend.count; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => at[i * 3 + k] - corner[i * 3 + k] * 0.1);
    const l = Math.hypot(x, y, z);
    bend.setXYZ(i, x / l, y / l, z / l);
  }
  return { index: cube.index, corner, bend };
};
const [fine, plain] = [rounded(5), rounded(3)];
function softBox(w: number, h: number, d: number, r: number) {
  const { index, corner, bend } = Math.max(w, h, d) > 0.7 ? fine : plain;
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  const points = new Float32Array(corner.length);
  for (let i = 0; i < points.length; i++) points[i] = corner[i] * half[i % 3] + bend.array[i] * r + (i % 3 === 1 ? h / 2 : 0);
  return new THREE.BufferGeometry().setIndex(index).setAttribute("position", new THREE.BufferAttribute(points, 3)).setAttribute("normal", bend);
}
/** A box with softened edges, standing on its base. */
export function box(w: number, h: number, d: number, color: Color, [x, y, z]: V3 = [0, 0, 0], r = 0.04) {
  return solid(r ? softBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, [x, y, z]);
}
const sidesFor = (r: number) => (r < 0.07 ? 10 : r < 0.16 ? 16 : r < 0.4 ? 24 : 32);
export function rod(top: number, bottom: number, h: number, color: Color, at: V3 = [0, 0, 0], sides = sidesFor(Math.max(top, bottom))) {
  const g = new THREE.CylinderGeometry(top, bottom, h, sides);
  g.translate(0, h / 2, 0);
  return solid(g, color, at);
}
export const ball = (r: number, color: Color, at: V3 = [0, 0, 0]) => solid(r < 0.12 ? new THREE.SphereGeometry(r, 12, 8) : r < 0.32 ? new THREE.SphereGeometry(r, 20, 14) : new THREE.SphereGeometry(r, 28, 20), color, at);
export const hoop = (r: number, tube: number, color: Color, at: V3 = [0, 0, 0], arc = Math.PI * 2) =>
  solid(new THREE.TorusGeometry(r, tube, tube < 0.06 ? 8 : 12, r < 0.5 ? 40 : 64, arc), color, at);

/* Leaves, clouds and stones start from one of these. Working one out is slow. */
const gems = new Map<number, THREE.BufferGeometry>();
/** A round lump made of triangles. More `detail` is rounder. */
export function gem(r: number, detail = 2) {
  let one = gems.get(detail);
  if (!one) {
    const raw = new THREE.IcosahedronGeometry(1, detail), from = raw.attributes.position, seen = new Map<string, number>(), points: number[] = [], index: number[] = [];
    // With no detail its faces are flat, so they can't share corners.
    if (!detail) one = raw;
    else {
      for (let i = 0; i < from.count; i++) {
        const at = [from.getX(i), from.getY(i), from.getZ(i)], key = at.map((v) => Math.round(v * 1e4)).join();
        if (!seen.has(key)) { seen.set(key, seen.size); points.push(...at); }
        index.push(seen.get(key)!);
      }
      one = new THREE.BufferGeometry().setIndex(index).setAttribute("position", new THREE.Float32BufferAttribute(points, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(points, 3));
    }
    gems.set(detail, one);
  }
  return one.clone().scale(r, r, r);
}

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
  const mesh = new THREE.InstancedMesh(geometry, paint(typeof color === "string" ? color : "#ffffff", { vertexColors: "color" in geometry.attributes }), n);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const tint = new THREE.Color();
  if (typeof color !== "string") range(n).forEach((i) => mesh.setColorAt(i, tint.set(color(i))));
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
  const blank = shared(back);
  const g = new THREE.BoxGeometry(w, h, 0.05).translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(g, [blank, blank, blank, blank, paint("#ffffff", { map }), blank]);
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

/** A pile of coins. */
export const coins = (n: number, r = 0.32) => group([0, 0, 0], ...range(n).map((i) => rod(r, r, 0.1, i % 2 ? C.gold : C.honey, [noise(i) * 0.04, i * 0.115, noise(i, 2) * 0.04])));
/** How a piece comes onto the stage. Pieces standing on the ground fold up like
    a pop-up book by themselves, unless they are too deep to, and wide flat ones
    unroll. `rise` comes straight up, `whole` rises in one piece, `drop` comes
    down from above and `grow` swells from its own middle.
    `wait` from 0 to 0.5 says when, or they go from left to right. */
export const enter = <T extends THREE.Object3D>(o: T, how: "whole" | "ground" | "stands" | "rise" | "drop" | "grow", wait?: number) => { o.userData.enter = how; o.userData.wait = wait; return o; };
/** Low ground for a model to stand on. */
export const slab = (w: number, d: number, color: Color, at: V3 = [0, 0, 0], h = 0.24) => box(w, h, d, color, at, 0.08);


/* ---- Many still pieces as one ---- */
const dyed = paint("#ffffff", { vertexColors: true });
/** Meshes in one colour can share a drawing. Pictures, glass and lights can't. */
const joins = (o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> => {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || !(o.material instanceof THREE.MeshLambertMaterial)) return false;
  const m = o.material;
  return m !== dyed && !m.map && !m.transparent && m.side === THREE.FrontSide && (!m.emissive.getHex() || !m.emissiveIntensity);
};
/** Draws every still piece of a group in one go, each a little deeper at its
    foot. Pieces that move on their own, or have `userData.apart`, stay out:
    keep hold of those before you call this and they can still be moved. */
export function fuse(whole: THREE.Object3D, shade = 0.14) {
  const out = new THREE.Group();
  out.position.copy(whole.position); out.rotation.copy(whole.rotation); out.scale.copy(whole.scale);
  Object.assign(out.userData, whole.userData);
  const found: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>; at: THREE.Matrix4 }[] = [], apart: { o: THREE.Object3D; at: THREE.Matrix4 }[] = [];
  const walk = (o: THREE.Object3D, from: THREE.Matrix4) => {
    o.updateMatrix();
    const at = from.clone().multiply(o.matrix);
    if (o.userData.apart || (!(o instanceof THREE.Group) && !joins(o))) { apart.push({ o, at }); return; }
    if (joins(o)) found.push({ mesh: o, at });
    o.children.forEach((c) => walk(c, at));
  };
  whole.children.forEach((c) => walk(c, new THREE.Matrix4()));
  if (found.length) {
    const count = found.reduce((n, { mesh }) => n + mesh.geometry.attributes.position.count, 0);
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3), index: number[] = [];
    let base = 0;
    for (const { mesh, at } of found) {
      const p = mesh.geometry.attributes.position.array, n = mesh.geometry.attributes.normal.array, order = mesh.geometry.index?.array, e = at.elements;
      const w = new THREE.Matrix3().getNormalMatrix(at).elements, { r, g, b } = mesh.material.color, from = base * 3;
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2], u = n[i], v = n[i + 1], t = n[i + 2], k = from + i;
        const h = e[1] * x + e[5] * y + e[9] * z + e[13];
        position[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; position[k + 1] = h; position[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const nx = w[0] * u + w[3] * v + w[6] * t, ny = w[1] * u + w[4] * v + w[7] * t, nz = w[2] * u + w[5] * v + w[8] * t, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        normal[k] = nx * l; normal[k + 1] = ny * l; normal[k + 2] = nz * l;
        if (h < low) low = h;
        if (h > high) high = h;
      }
      const tall = high - low;
      for (let k = from; k < from + p.length; k += 3) {
        const dim = tall > 0.1 ? 1 - shade * (1 - ease((position[k + 1] - low) / tall, 0, 0.7)) : 1;
        color[k] = r * dim; color[k + 1] = g * dim; color[k + 2] = b * dim;
      }
      const total = order ? order.length : p.length / 3, flip = at.determinant() < 0;
      for (let i = 0; i < total; i += 3) {
        const [c, d] = flip ? [i + 2, i + 1] : [i + 1, i + 2];
        index.push(base + (order ? order[i] : i), base + (order ? order[c] : c), base + (order ? order[d] : d));
      }
      base += p.length / 3;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3)); g.setAttribute("normal", new THREE.BufferAttribute(normal, 3)); g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.setIndex(index);
    out.add(solid(g, dyed));
  }
  for (const { o, at } of apart) { at.decompose(o.position, o.quaternion, o.scale); out.add(o); }
  return out;
}
/** The same thing again without building it twice. */
const made = new Map<string, THREE.Object3D>();
export function again<T extends THREE.Object3D>(key: string, make: () => T): T {
  if (!made.has(key)) made.set(key, make());
  return made.get(key)!.clone() as T;
}
/** The paint that takes its colour from each point of a shape. */
export const dye = dyed;
