import * as THREE from "three";
import { C, clamp, ease, group, mix, noise, range, type Model, type Models, type V3, type View } from "./kit";
import { mark } from "./mark";

const { PI, abs, acos, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math;

/* A paper model of Ross with its front open. Each floor is a goal, so the
   building goes up as the reader scrolls. `u` counts floors. Floor i is on
   screen from i to i + 1, and what isn't built yet is a dashed outline. The
   elevator takes everyone to every floor. */
const FLOORS = 6;
const F = 1.95;
const BASE = 0.2;
const level = (i: number) => BASE + i * F;
/** The open rooms, from left to right and back to front. */
const ROOM = { left: -2.5, right: 3.6, back: -1.75, front: 1.75 };
const WIDE = ROOM.right - ROOM.left, MID = (ROOM.left + ROOM.right) / 2, DEEP = ROOM.front - ROOM.back;
const WING = -6.1, SHAFT = 5;
/** Where the elevator runs. */
const CAB = { x: 4.3, z: 0.3 };
const TERRA = "#c9673f", BAKED = "#7c371d", STEEL = "#5e7c8c", OAK = "#c79a63", WALNUT = "#8a5b2c", STONE = "#e6dcc4", GRASS = "#8fae62", LEAF = "#2f756c", CORAL = "#e58a63", LAMP = "#ffe6b0", GLOW = "#ffdc92", WHITE = "#ffffff", GLASS = "#cde6eb", BLUE = "#2f5d7d", BARK = "#6d4524";
const times = (n: number, draw: (i: number) => void) => { for (let i = 0; i < n; i++) draw(i); };
/** Starts fast, goes a little too far and settles. */
const spring = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.4 * t ** 3 + 1.4 * t * t; };

/* ---- Paper. A whole storey is one mesh, and so is everyone in the building.
   Each corner of a storey knows which piece it belongs to, and `poses` holds
   where every piece is, so furniture can pop up without a draw call of its
   own. The same material turns the light to evening and switches lamps on. ---- */
const PARTS = 42;
const VERTEX = /* glsl */ `
attribute vec4 tint, info;
uniform float time;
varying vec4 vTint; varying vec3 vAt; varying vec2 vKind;
#ifdef USE_INSTANCING
attribute vec4 coat, skin, hair, life, limb;
void bend(inout vec3 p, float w) {
  int k = int(life.x + .5);
  if (k == 0) return;
  float t = time, f = life.y * 6.28, s = limb.x;
  if (s != 0.) {
    float a = .1 + .07 * sin(t * .8 + f), b = .05;
    if (k == 2 && s < 0.) a = mix(a, 1. + .35 * sin(t * 2.3 + f), smoothstep(-.4, .4, sin(t * .6 + f)));
    if (k == 3 && s < 0.) b = 2.5 + .3 * sin(t * 4.2 + f);
    if (k == 4) { a = 1.25 + .3 * sin(t * 2.7 + f + s * 1.2); b = -.3 + .28 * sin(t * 2.1 + f * 2. + s); }
    if (k == 5) { a = .3; b = 1.7 + .55 * sin(t * 2.6 + f + s); }
    if (k == 6) a = 1. + .13 * sin(t * 1.9 + f + s);
    if (k == 7) a = .35 + .2 * sin(t * 2. + f);
    if (k == 8) b = 2.5 + .22 * sin(t * 3. + f + s);
    b *= s;
    vec3 o = limb.yzw * w; p -= o;
    p.yz = vec2(p.y * cos(a) + p.z * sin(a), p.z * cos(a) - p.y * sin(a));
    p.xy = vec2(p.x * cos(b) - p.y * sin(b), p.x * sin(b) + p.y * cos(b));
    p += o;
  }
  p.x += w * p.y * (k == 5 ? .1 * sin(t * 1.3 + f) : .02 * sin(t * .9 + f));
  if (k == 5) p.y += w * .07 * abs(sin(t * 2.6 + f));
  if (info.x > 2.5 && info.x < 3.5) p = life.z < .5 ? vec3(0., 1., 0.) : life.z > 1.5 ? vec3(p.x * .47, (p.y - limb.z) * .34 + limb.z + .37, p.z * .7 - .06) : p;
}
#else
uniform vec4 poses[${PARTS * 3}];
void bend(inout vec3 p, float w) {
  int k = int(info.x + .5) * 3; vec4 q = vec4(p, w);
  p = vec3(dot(poses[k], q), dot(poses[k + 1], q), dot(poses[k + 2], q));
}
#endif
`;
const POINT = /* glsl */ `
vec3 transformed = position; bend(transformed, 1.);
vTint = vec4(tint.rgb * tint.rgb, tint.a); vKind = vec2(info.y, info.z / 255.);
#ifdef USE_INSTANCING
  vec3 dye = info.x < .5 ? coat.rgb : info.x < 1.5 ? skin.rgb : info.x < 3.5 ? hair.rgb : vec3(1.);
  vTint.rgb = mix(vec3(.93, .92, .88), vTint.rgb * dye * dye, life.w);
  vTint.a = max(vTint.a, coat.a);
  if (life.x > 8.5) vTint.a = .3 + .7 * pow(.5 + .5 * sin(time * .7 - life.y * 6.28), 5.);
  vAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
  vAt = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif
`;
/* Kinds of paint: 1 warms up in the evening, 2 keeps its own color, 3 is for
   the string lights, 4 lights up where the elevator is. On clear paper, 1 is
   lamplight, 2 is the evening sky and 3 the threads to the towers. */
const LIGHT = /* glsl */ `
varying vec4 vTint; varying vec3 vAt; varying vec2 vKind;
uniform float time, dusk, wire, lift, thread, lamps[8];
`;
const COLOR = /* glsl */ `
int kind = int(vKind.x + .5);
float on = 0., storey = (vAt.y - ${(BASE - 0.02).toFixed(2)}) / ${F.toFixed(2)}, own = vTint.a;
diffuseColor.rgb *= vTint.rgb;
#ifdef STANDARD
  on = kind == 1 ? smoothstep(vKind.y * .6, vKind.y * .6 + .4, dusk) : kind == 3 ? smoothstep(vKind.y, vKind.y + .04, wire) * (.86 + .14 * sin(time * 1.7 + vKind.y * 90.)) : kind == 4 ? 1. - smoothstep(.1, .4, abs(floor(storey) - lift)) : 0.;
#else
  diffuseColor.a = own * (kind == 1 ? lamps[int(clamp(storey, 0., 7.))] : kind == 2 ? dusk : kind == 3 ? step(vKind.y + .01, thread) * (.55 + .45 * pow(.5 + .5 * sin(vKind.y * 40. - time * 1.6), 6.)) : 1.);
#endif
`;
const FINISH = /* glsl */ `
#ifdef STANDARD
  vec3 toward = inverseTransformDirection(normal, viewMatrix);
  float low = max(dot(toward, vec3(-.72, .18, .67)), 0.);
  outgoingLight = mix(outgoingLight, outgoingLight * vec3(.8, .65, .59) + diffuseColor.rgb * vec3(.9, .5, .16) * low, kind == 2 ? dusk * .2 : dusk);
  if (vAt.x > -2.51 && vAt.x < 5.02 && abs(vAt.z) < 1.83 && storey > 0. && storey < 7.) {
    vec2 q = vec2(fract(storey) * 1.95 - 1.5, vAt.z * .5);
    outgoingLight += diffuseColor.rgb * vec3(1., .76, .46) * lamps[int(storey)] * (.82 + .18 * cos(vAt.x * 5.)) / (1. + dot(q, q) * 1.3);
  }
  outgoingLight = mix(outgoingLight + diffuseColor.rgb * own, mix(vec3(.9, .4, .07), vec3(1., .74, .32), fract(vKind.y * 7.3)) + diffuseColor.rgb * .08, on * .94);
#endif
#include <opaque_fragment>
`;

/** Roots of the linear color, so 8 bits are enough in the dark. */
const tones = new Map<string, V3>(), ink = new THREE.Color();
const tone = (hex: string) => {
  let t = tones.get(hex);
  if (!t) { ink.set(hex); tones.set(hex, t = [sqrt(ink.r) * 255, sqrt(ink.g) * 255, sqrt(ink.b) * 255]); }
  return t;
};
const M = new Float32Array(9);
/** Scale, then turn. Fills M row by row. */
function turned(sx: number, sy: number, sz: number, ry: number, rx: number, rz: number) {
  const a = sin(rx), b = cos(rx), c = sin(ry), d = cos(ry), e = sin(rz), f = cos(rz);
  M[0] = (d * f + c * a * e) * sx; M[1] = (c * a * f - d * e) * sy; M[2] = c * b * sz;
  M[3] = b * e * sx; M[4] = b * f * sy; M[5] = -a * sz;
  M[6] = (d * a * e - c * f) * sx; M[7] = (c * e + d * a * f) * sy; M[8] = d * b * sz;
}
/** The triangles of a box with cut edges, sides first. Its 24 corners are the letters: three meet at each of
    its eight points, one for each side. */
const BOX = [..."0i60ci39l3lf1gd14g7jm7ma2b528behnenk1541257ab7b8dghdhejnmjkn268206ekieic5b9593hlnhfl0dc01d3fg3g46ij6j79ml9am0213456789bacdefhgikjlmn"].map((v) => parseInt(v, 36));
const FLAT = BOX.slice(0, 36), BALL = new THREE.SphereGeometry(1, 9, 7);
const sides = new Float32Array(72), unit = new Float32Array(72);
for (let i = 0; i < 72; i++) { const v = i / 3 | 0, k = i % 3, s = (v / 3 >> k & 1) * 2 - 1; unit[i] = k === 1 ? max(s, 0) : s / 2; if (v % 3 === k) sides[i] = s; }

type More = { r?: number; low?: number; glow?: number; kind?: number; wait?: number; vary?: number; ry?: number; rx?: number; rz?: number };
type List = ArrayLike<number>;
const longer = <T extends Float32Array | Uint8Array>(a: T, n: number) => { const b = new (a.constructor as new (n: number) => T)(n); b.set(a); return b; };
/** Collects pieces of card. `part` starts a new one that can move, from its own corner. */
function pack() {
  let room = 8192, n = 0, pos = new Float32Array(room * 3), nor = new Float32Array(room * 3), tint = new Uint8Array(room * 4), info = new Uint8Array(room * 4);
  const solid: number[] = [], thin: number[] = [];
  const homes: V3[] = [[0, 0, 0]], poses = new Float32Array(PARTS * 12);
  const me = {
    homes, poses, now: 0, side: 0,
    /** What is thin casts no shadow, and nothing does while this is on. */
    air: false,
    part(x: number, y: number, z: number) { me.now = homes.push([x, y, z]) - 1; me.pose(me.now); return me.now; },
    /** Starts a piece of furniture. x runs from -3 to 3. */
    piece: (x: number, z: number, y = 0.03) => me.part(MID + x, y, z),
    pose(k: number, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
      // Never quite zero, so the light on a flat piece can still be worked out.
      turned(max(sx, 1e-4), max(sy, 1e-4), max(sz, 1e-4), ry, rx, rz);
      const h = homes[k], o = k * 12;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) poses[o + r * 4 + c] = M[r * 3 + c];
      poses[o + 3] = h[0] + x; poses[o + 7] = h[1] + y; poses[o + 11] = h[2] + z;
    },
    put(ps: List, ns: List, order: List, color: string, x = 0, y = 0, z = 0, { low = 0, glow = 0, kind = 0, wait = 0, vary = 0, ry = 0, rx = 0, rz = 0 }: More = {}, tall = 1, sx = 1, sy = 1, sz = 1, r = 0) {
      const from = n, c = tone(color), shade = 1 - noise(n, 7) * vary, many = ps.length / 3;
      if (n + many > room) { room = max(room * 2, n + many); pos = longer(pos, room * 3); nor = longer(nor, room * 3); tint = longer(tint, room * 4); info = longer(info, room * 4); }
      turned(1, 1, 1, ry, rx, rz);
      for (let i = 0; i < many; i++, n++) {
        const o = i * 3, p = n * 3, q = n * 4, u = ns[o], v = ns[o + 1], w = ns[o + 2], a = ps[o] * sx + u * r, h = ps[o + 1] * sy + v * r + r, b = ps[o + 2] * sz + w * r, k = shade * (1 - low * (1 - clamp(h / tall)));
        pos[p] = M[0] * a + M[1] * h + M[2] * b + x; pos[p + 1] = M[3] * a + M[4] * h + M[5] * b + y; pos[p + 2] = M[6] * a + M[7] * h + M[8] * b + z;
        nor[p] = M[0] * u + M[1] * v + M[2] * w; nor[p + 1] = M[3] * u + M[4] * v + M[5] * w; nor[p + 2] = M[6] * u + M[7] * v + M[8] * w;
        tint[q] = c[0] * k; tint[q + 1] = c[1] * k; tint[q + 2] = c[2] * k; tint[q + 3] = glow * 255;
        info[q] = me.now; info[q + 1] = kind; info[q + 2] = wait * 255; info[q + 3] = me.side;
      }
      const list = me.air || min(tall, sx, sy, sz) < 0.031 ? thin : solid;
      for (let i = 0; i < order.length; i++) list.push(from + order[i]);
      return from;
    },
    /** Stands on its base, like the kit's box. `low` darkens its foot. */
    box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, more: More = {}) {
      // Thin pieces do without cut edges, which nobody would see.
      const thin = min(w, h, d), r = min(more.r ?? (thin < 0.06 ? 0 : 0.012), thin / 2.1);
      return me.put(unit, sides, r ? BOX : FLAT, color, x, y, z, more, h, w - r * 2, h - r * 2, d - r * 2, r);
    },
    rod(top: number, foot: number, h: number, color: string, x = 0, y = 0, z = 0, sides = 10, more: More = {}) {
      const ps: number[] = [], ns: number[] = [], order: number[] = [], slope = (foot - top) / h;
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * PI * 2, s = sin(a), c = cos(a), k = i * 3;
        ps.push(s * foot, 0, c * foot, s * top, h, c * top, s * top, h, c * top); ns.push(s, slope, c, s, slope, c, 0, 1, 0);
        if (i < sides) order.push(k, k + 3, k + 4, k, k + 4, k + 1);
        if (i > 0 && i < sides - 1) order.push(2, k + 2, k + 5);
      }
      return me.put(ps, ns, order, color, x, y, z, more, h);
    },
    ball: (rx: number, color: string, x = 0, y = 0, z = 0, more: More = {}, ry = rx, rz = rx) => me.shape(BALL, color, x, y, z, more, ry, rx, ry, rz),
    /** One flat side, for windows on far towers. */
    card: (w: number, h: number, color: string, x: number, y: number, z: number, more: More = {}) => me.put([-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], color, x, y, z, more),
    /** A folded leaf, facing up. */
    leaf: (s: number, color: string, x: number, y: number, z: number, more: More) => me.put([0, 0, -s, s * 0.6, s * 0.16, 0, 0, 0, s, -s * 0.6, s * 0.16, 0], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2], color, x, y, z, more, 0.01),
    shape(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, more: More = {}, tall = 1, sx = 1, sy = 1, sz = 1) {
      const { position, normal } = g.attributes;
      return me.put(position.array, normal.array, g.index?.array ?? [...Array(position.count).keys()], color, x, y, z, more, tall, sx, sy, sz);
    },
    /** Fades the corners written since `from`. */
    fade(from: number, alpha: (i: number) => number) { for (let i = from; i < n; i++) tint[i * 4 + 3] = alpha(i - from) * 255; },
    /** How far along something each corner is, for paint that comes on bit by bit. */
    along(from: number, t: (i: number) => number) { for (let i = from; i < n; i++) info[i * 4 + 2] = t(i - from) * 255; },
    /** A soft disc of light, bright in the middle. */
    pool: (r: number, color: string, x: number, y: number, z: number, alpha: number, more: More) => me.fade(me.shape(new THREE.RingGeometry(0, r, 32, 2), color, x, y, z, more), (i) => alpha * [1, 0.36, 0][floor(i / 33)]),
    shapeOf() {
      const g = new THREE.BufferGeometry(), order = new (n > 65535 ? Uint32Array : Uint16Array)(solid.length + thin.length);
      order.set(solid); order.set(thin, solid.length);
      const own = (name: string, a: Float32Array | Uint8Array, size: number, round = false) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, n * size), size, round));
      own("position", pos, 3); own("normal", nor, 3); own("tint", tint, 4, true); own("info", info, 4);
      g.setIndex(new THREE.BufferAttribute(order, 1));
      return { g, solid: solid.length, all: order.length };
    },
  };
  me.pose(0);
  return me;
}
type Pack = ReturnType<typeof pack>;

/** The paint of one model, with its own time of day. */
function workshop() {
  const air = { time: { value: 0 }, dusk: { value: 0 }, wire: { value: 0 }, lift: { value: 0 }, thread: { value: 0 }, lamps: { value: new Float32Array(8) } };
  const dress = <T extends THREE.Material>(m: T, poses?: Float32Array) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, air, { poses: { value: poses } });
      s.vertexShader = VERTEX + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; bend(objectNormal, 0.);").replace("#include <begin_vertex>", POINT);
      s.fragmentShader = LIGHT + s.fragmentShader.replace("#include <color_fragment>", COLOR).replace("#include <opaque_fragment>", FINISH);
    };
    return m;
  };
  const card = (poses?: Float32Array) => dress(new THREE.MeshStandardMaterial({ roughness: 0.82 }), poses);
  const crowded = card();
  /** Only what is solid is drawn for the shadows. */
  const cast = <T extends THREE.Mesh>(mesh: T, solid: number, all: number) => {
    mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, solid);
    mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, all);
    return mesh;
  };
  return {
    air, card,
    /** One mesh of everything in a pack. */
    sheet(p: Pack, clear = false) {
      const { g, solid, all } = p.shapeOf();
      const mesh = new THREE.Mesh(g, clear ? dress(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), p.poses) : card(p.poses));
      mesh.frustumCulled = false;
      mesh.castShadow = !clear && solid > 0; mesh.receiveShadow = !clear;
      mesh.customDepthMaterial = dress(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), p.poses);
      return cast(mesh, solid, all);
    },
    /** Many copies of one shape, each with its own color and place. */
    flock(p: Pack, n: number, color: string | ((i: number) => string), material: THREE.MeshStandardMaterial = crowded) {
      const { g, solid, all } = p.shapeOf(), mesh = cast(new THREE.InstancedMesh(g, material, n), solid, all), at = mesh.instanceMatrix.array;
      const own = (name: string, a: Uint8Array | Float32Array, normal = true) => { const b = new THREE.InstancedBufferAttribute(a, 4, normal); g.setAttribute(name, b); return b; };
      const coat = own("coat", new Uint8Array(n * 4)), life = own("life", new Float32Array(n * 4), false);
      const dye = (b: THREE.InstancedBufferAttribute, i: number, hex: string) => { b.array.set(tone(hex), i * 4); b.needsUpdate = true; };
      for (let i = 0; i < n; i++) { dye(coat, i, typeof color === "string" ? color : color(i)); life.setW(i, 1); at[i * 16] = at[i * 16 + 5] = at[i * 16 + 10] = 0; }
      mesh.frustumCulled = false;
      return Object.assign(mesh, {
        coat, life, own, dye,
        put(i: number, x = 0, y = 0, z = 0, sx = 0, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
          turned(sx, sy, sz, ry, rx, rz);
          const o = i * 16;
          for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) at[o + c * 4 + r] = M[r * 3 + c];
          at[o + 12] = x; at[o + 13] = y; at[o + 14] = z;
          mesh.instanceMatrix.needsUpdate = true;
        },
      });
    },
  };
}
type Shop = ReturnType<typeof workshop>;

/* ---- People. Everyone faces +z before they turn. A figure is made of roles
   (0 clothes, 1 skin, 2 hair, 3 long hair or a bun, 5 its own color), so this
   is the only place to change to swap in other shapes. ---- */
const TALL = 0.68;
const STAND = 0, SIT = 1, ROLL = 2;
/** What someone's arms do: see `bend` above. */
const CALM = 1, TALK = 2, WAVE = 3, SIGN = 4, DANCE = 5, BUSY = 6, PUSH = 7, CHEER = 8;
const SHOES = "#26323d", WHEELS = "#34566e";
const lathe = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 8).scale(1, 1, 0.82);
function figure(kind: number) {
  const p = pack(), up = [0, 0.2, 0.13][kind], shoulder = 0.86 + up;
  const as = (role: number, side = 0) => { p.now = role; p.side = side; };
  as(0);
  p.shape(lathe(kind ? [[0.19, 0.3], [0.21, 0.38], [0.19, 0.78], [0.13, 0.94], [0.04, 0.98]] : [[0.18, 0.24], [0.23, 0.3], [0.19, 0.76], [0.13, 0.93], [0.04, 0.97]]), WHITE, 0, up, 0, { low: 0.3 }, 0.8);
  const head = shoulder + 0.25;
  as(1); p.ball(0.17, WHITE, 0, head, 0.01, {}, 0.18);
  p.air = true;
  for (const s of [-1, 1]) {
    as(0, s + 2);
    p.rod(0.06, 0.05, 0.38, "#f1f1f1", s * 0.23, shoulder - 0.37, 0, 6);
    as(1, s + 2);
    p.box(0.09, 0.1, 0.1, WHITE, s * 0.23, shoulder - 0.45, 0, { r: 0 });
  }
  as(2); p.ball(0.18, WHITE, 0, head + 0.045, -0.035, {}, 0.17);
  as(3); p.ball(0.18, WHITE, 0, head - 0.1, -0.09, {}, 0.25, 0.12);
  p.air = false;
  as(5);
  if (kind) {
    p.box(0.34, 0.15, 0.42, SHOES, 0, up + 0.3, 0.17, { r: 0.05 }); p.box(0.3, up + 0.36, 0.13, SHOES, 0, 0.02, 0.36, { r: 0.04 });
  } else for (const s of [-1, 1]) { p.rod(0.09, 0.07, 0.28, SHOES, s * 0.1, 0, 0, 6); p.box(0.11, 0.07, 0.2, SHOES, s * 0.1, 0, 0.05, { r: 0 }); }
  if (kind === SIT) { p.rod(0.2, 0.2, 0.05, OAK, 0, 0.44, 0, 10); p.rod(0.04, 0.12, 0.44, SHOES, 0, 0, 0, 6); }
  if (kind === ROLL) {
    p.box(0.42, 0.05, 0.42, WHEELS, 0, 0.37, 0.02); p.box(0.4, 0.42, 0.05, WHEELS, 0, 0.42, -0.21); p.box(0.3, 0.03, 0.16, WHEELS, 0, 0.05, 0.44);
    for (const s of [-1, 1]) {
      const rim = (r: number, tube: number, x: number) => p.shape(new THREE.TorusGeometry(r, tube, 4, 20), WHEELS, s * x, 0.36, -0.06, { ry: PI / 2 });
      rim(0.33, 0.032, 0.28);
      for (const a of [0.3, 1.35, 2.4]) p.box(0.012, 0.6, 0.02, "#a9c4c1", s * 0.28, 0.36 - 0.3 * cos(a), -0.06 - 0.3 * sin(a), { r: 0, rx: a });
      p.rod(0.09, 0.09, 0.05, WHEELS, s * 0.2, 0.09, 0.32, 8, { rz: PI / 2 });
      p.box(0.04, 0.04, 0.14, WHEELS, s * 0.18, 0.8, -0.27, { r: 0 });
    }
  }
  return { p, shoulder };
}
const COATS = [C.navy, C.teal, C.gold, C.pine, C.olive, BLUE, C.mint, C.gold, C.teal, TERRA, "#efe9da", "#7d9fae"];
const SKIN = ["#f0cfa8", "#d9a878", "#8a5b3a", "#e6bb8f", "#5f3d28", "#b07f55"], HAIR = ["#241812", "#4a2d1b", "#17120f", "#7a4a26", "#c08f4f", "#8f9396", "#93402a", "#33231a"];
type Who = { x: number; z: number; y?: number; face?: number; kind?: number; coat?: string; act?: number; cane?: boolean; size?: number; via?: number };
const one = (x: number, z: number, face?: number, coat?: string, act?: number, kind?: number, cane?: boolean): Who => ({ x, z, face, coat, act, kind, cane });
/** Everyone in the building, drawn as three shapes and a few canes. */
function folk({ flock }: Shop) {
  const all: Who[] = [], seats: number[] = [];
  let sets: (ReturnType<Shop["flock"]> | undefined)[] = [], canes: ReturnType<Shop["flock"]> | undefined, held: number[] = [];
  return {
    all,
    add(...who: Who[]) { return who.map((w) => all.push(w) - 1); },
    make() {
      const pick = (i: number, k: number, from: string[]) => from[floor(noise(i, k) * from.length)];
      sets = [STAND, SIT, ROLL].map((kind) => {
        const who = range(all.length).filter((i) => (all[i].kind ?? 0) === kind), { p, shoulder } = figure(kind), n = who.length;
        if (!n) return undefined;
        const f = flock(p, n, (j) => all[who[j]].coat ?? pick(who[j], 3, COATS)), skin = f.own("skin", new Uint8Array(n * 4)), hair = f.own("hair", new Uint8Array(n * 4));
        const info = f.geometry.attributes.info, limb = new Float32Array(info.count * 4);
        for (let k = 0; k < info.count; k++) { const s = info.getW(k); limb.set([s && s - 2, s && (s - 2) * 0.21, shoulder, 0], k * 4); }
        f.geometry.setAttribute("limb", new THREE.BufferAttribute(limb, 4));
        who.forEach((i, j) => {
          seats[i] = j; f.dye(skin, j, pick(i, 8, SKIN));
          const style = floor(noise(i, 21) * 4) % 3, scarf = style === 1 && noise(i, 22) > 0.72;
          f.dye(hair, j, scarf ? pick(i, 23, COATS) : pick(i, 9, HAIR));
          f.life.setXYZW(j, all[i].act ?? (kind === ROLL ? PUSH : CALM), noise(i, 31), style, 1);
        });
        f.castShadow = f.receiveShadow = true;
        return f;
      });
      held = range(all.length).filter((i) => all[i].cane);
      const stick = pack();
      stick.rod(0.02, 0.018, 0.95, WHITE, 0, 0, 0, 5, { glow: 0.15 }); stick.box(0.045, 0.12, 0.045, TERRA, 0, 0.04, 0, { r: 0 });
      canes = held.length ? flock(stick, held.length, WHITE) : undefined;
      return [...sets, canes].filter((m) => m !== undefined);
    },
    put(i: number, x = 0, y = 0, z = 0, face = 0, h = 0) {
      const w = all[i], s = h * TALL * (w.size ?? 1);
      sets[w.kind ?? 0]!.put(seats[i], x, y, z, s, s, s, face);
      // The tip of a white cane is on the floor ahead, and its top is in the right hand.
      if (w.cane) canes!.put(held.indexOf(i), x + (sin(face) * 0.7 - cos(face) * 0.12) * s, y, z + (cos(face) * 0.7 + sin(face) * 0.12) * s, s, s, s, face + 0.2, -0.72);
    },
    /** 1 in full color, 0 cut from plain white paper. */
    dip(i: number, color: number) { const { life } = sets[all[i].kind ?? 0]!; if (life.getW(seats[i]) !== color) { life.setW(seats[i], color); life.needsUpdate = true; } },
  };
}
type Folk = ReturnType<typeof folk>;
/** People in a ring who talk to each other. The side nearest to us stays open, so nobody hides behind a back. */
const ring = (x: number, z: number, n: number, r: number, more: (i: number) => Partial<Who> = () => ({}), open = 1.9): Who[] => range(n).map((i) => {
  const a = open / 2 + ((i + 0.5) / n) * (PI * 2 - open);
  return { x: x + sin(a) * r, z: z + cos(a) * r * 0.8, face: a + PI + (noise(i + x * 9, 6) - 0.5) * 0.5, act: i % 3 === 1 ? TALK : CALM, ...more(i) };
});

/* ---- The building. Every storey has the same pieces to put together, then
   furniture that pops up from the elevator to the far wall. ---- */
const BOARDS = 1, WALL = 2, BRICK = 3, BAY = 4, TUBE = 5, LID = 6;
const TALLS = F - 0.14;
/** Where lamps throw a cone of light, on each floor. */
const SPOTS = [[-1.9, 0, 1.9], [], [-1.35, 0.65, 2.5], [], [], [-2.2, -0.7, 0.8, 2.3]];
/** A window with bars, in a wall that faces us. */
function pane(p: Pack, w: number, h: number, x: number, y: number, z: number, cols: number, rows: number, color: string, frame: string, seed: number, glow = 0.12) {
  p.box(w + 0.1, h + 0.1, 0.05, frame, x, y - 0.05, z);
  times(cols, (c) => times(rows, (r) => p.box(w / cols - 0.03, h / rows - 0.03, 0.03, color, x - w / 2 + (c + 0.5) * w / cols, y + r * h / rows + 0.015, z + 0.02, { glow, kind: 1, wait: noise(c + r * 7 + seed, 6), low: 0.12 })));
}
function shell(i: number, wall: string, wood: string) {
  const p = pack(), low = i ? -0.14 : 0, { box, rod } = p;
  p.part(ROOM.right, 0, 0);
  times(9, (r) => {
    const cut = 0.25 + noise(r, i) * 0.5;
    for (const s of [0, 1]) box(WIDE * (s ? 1 - cut : cut) - 0.012, 0.03, DEEP / 9 - 0.012, wood, -WIDE * (s + cut) / 2, 0, ROOM.back + (r + 0.5) * DEEP / 9, { vary: 0.16 });
  });
  if (i) {
    box(WIDE - 0.1, 0.025, 0.025, STEEL, -WIDE / 2, 0.4, ROOM.front - 0.05);
    times(12, (k) => box(0.018, 0.4, 0.018, STEEL, -0.06 - k * (WIDE - 0.12) / 11, 0, ROOM.front - 0.05));
  }
  p.part(MID, 0, ROOM.back);
  box(WIDE, TALLS - 0.01, 0.1, wall, 0, 0, 0.05, { low: 0.14 });
  box(WIDE - 0.02, 0.1, 0.03, WHITE, 0, 0.03, 0.11);

  // From here on nothing casts a shadow, or the rooms would be dark.
  p.air = true;
  // Terracotta fins with dark gaps between them, and tall windows in some.
  const wide = ROOM.left - WING, tall = i ? F : TALLS;
  p.part((WING + ROOM.left) / 2, low, 0);
  box(wide - 0.06, tall, DEEP - 0.1, BAKED);
  if (i) {
    const n = 25;
    times(n, (k) => {
      const x = -wide / 2 + 0.04 + (k / (n - 1)) * (wide - 0.08), slot = (k + (i % 2) * 2) % 5, open = slot === 1 || slot === 2;
      if (open && i > 3) { box(0.07, 0.36, 0.19, "#d5774c", x, 0, DEEP / 2, { low: 0.2, vary: 0.14 }); box(0.07, 0.3, 0.19, "#d5774c", x, tall - 0.3, DEEP / 2, { vary: 0.14 }); }
      else box(0.07, tall, 0.19, "#d5774c", x, 0, DEEP / 2, { low: 0.12, vary: 0.14 });
      if (slot === 1 && i > 3) box(0.27, tall - 0.66, 0.05, k % 2 ? "#a9c4c1" : GLASS, x + 0.07, 0.36, DEEP / 2 + 0.01, { glow: 0.1, kind: 1, wait: noise(k + i, 6), low: 0.25 });
    });
  } else {
    // The ground floor stands on limestone.
    times(6, (r) => times(6, (k) => box(0.6 - 0.012, tall / 6 - 0.012, 0.09, "#e6d8b8", -wide / 2 + 0.3 + k * 0.6 + (r % 2 - 0.5) * 0.16, r * tall / 6, DEEP / 2, { vary: 0.13 })));
    times(4, (k) => pane(p, 0.5, 1.2, -1.32 + k * 0.88, 0.3, DEEP / 2 + 0.05, 2, 3, "#9fc2cc", "#33505e", k));
    box(wide + 0.1, 0.06, 0.7, STEEL, 0, 1.68, DEEP / 2 + 0.32); // a slim canopy
    times(5, (k) => box(0.05, 0.1, 0.72, GLASS, -1.5 + k * 0.75, 1.73, DEEP / 2 + 0.32));
  }
  // The side of the wing is one wall of the room, with a door through it.
  times(17, (k) => { const z = -DEEP / 2 + 0.12 + k * 0.2; if (abs(z - 0.4) > 0.42) box(0.1, TALLS - 0.02, 0.1, k % 3 ? "#b9593a" : "#a94f2c", wide / 2, i ? 0.14 : 0, z, { low: 0.2 }); });
  box(0.08, 1.42, 0.86, BARK, wide / 2, i ? 0.17 : 0.03, 0.4);
  box(0.06, 1.34, 0.74, "#e8b465", wide / 2 + 0.02, i ? 0.17 : 0.03, 0.4, { glow: 0.2, kind: 1, wait: 0.1 });
  box(0.02, 1.34, 0.03, BARK, wide / 2 + 0.055, i ? 0.17 : 0.03, 0.4);

  // The frosted glass box that hangs over the courtyard. It slides out of the wing like a drawer.
  p.part(WING + 0.75, low, ROOM.front + 0.65);
  if (i > 0 && i < 4) {
    const w = 2.6, d = 1.3, h = F / 3;
    box(w - 0.05, F, d - 0.05, STEEL);
    times(27, (k) => {
      const c = floor(k / 3), front = c < 6, more = { glow: 0.1 + noise(k, i) * 0.1, kind: 1, wait: noise(k + i * 9, 12), low: 0.16, vary: 0.12 };
      if (front) box(w / 6 - 0.03, h - 0.03, 0.05, GLASS, -w / 2 + (c + 0.5) * w / 6, k % 3 * h + 0.015, d / 2, more);
      else box(0.05, h - 0.03, d / 3 - 0.03, GLASS, w / 2, k % 3 * h + 0.015, -d / 2 + (c - 5.5) * d / 3, more);
    });
    times(7, (k) => box(0.022, F, 0.05, GLASS, -w / 2 + k * w / 6, 0, d / 2 + 0.045));
    for (let k = 1; k < 4; k++) box(0.05, F, 0.022, GLASS, w / 2 + 0.045, 0, -d / 2 + k * d / 3);
  }

  // The elevator's shaft.
  const tube = SHAFT - ROOM.right;
  p.part(ROOM.right + tube / 2, 0, 0);
  box(tube, TALLS, 0.12, "#a94f2c", 0, 0, ROOM.back + 0.06, { low: 0.15 });
  for (const x of [-0.32, 0.32]) box(0.05, F, 0.05, GLASS, x, 0, ROOM.back + 0.16);
  for (const [x, z] of [[-1, 1.02], [1, 1.02], [1, -1.6]]) box(0.06, F, 0.06, STEEL, x * (tube / 2 - 0.03), 0, z);
  box(tube, 0.05, 0.05, STEEL, 0, 1.62, 1.02);
  p.ball(0.05, "#c9b98d", -tube / 2 + 0.03, 1.71, 1.06, { kind: 4, glow: 0.05 });

  // The ceiling, which is also the floor above. The shaft goes through it.
  p.part(MID + 0.7, F - 0.14, 0);
  const beam = (w: number, d: number, x: number, z: number) => box(w, 0.13, d, C.paper, x, 0, z, { r: 0.015 });
  beam(WIDE, DEEP + 0.08, -0.7, 0); beam(tube, 1.25, WIDE / 2 - 0.7 + tube / 2, -1.16); beam(tube, 0.72, WIDE / 2 - 0.7 + tube / 2, 1.43);
  box(WIDE + tube, 0.1, 0.05, TERRA, 0, 0.02, ROOM.front + 0.07);
  box(WIDE + tube, 0.03, 0.08, STEEL, 0, -0.02, ROOM.front + 0.05);
  times(6, (k) => box(0.05, 0.06, DEEP - 0.3, OAK, -0.7 - WIDE / 2 + 0.55 + k, -0.06, 0.05));
  p.now = LID;
  const hang = (x: number, z: number, drop: number) => rod(0.008, 0.008, drop, SHOES, x, -drop, z, 4), lit = { glow: 0.5, kind: 1 };
  for (const at of SPOTS[i]) {
    const x = at - 0.7;
    if (!i) { hang(x, 0.5, 0.3); rod(0.09, 0.26, 0.12, C.navy, x, -0.4, 0.5, 14); rod(0.22, 0.22, 0.02, LAMP, x, -0.41, 0.5, 14, lit); }
    else if (i < 5) { box(1.1, 0.03, 0.1, SHOES, x, -0.03, 0.5); box(1.04, 0.015, 0.07, LAMP, x, -0.045, 0.5, lit); }
    else rod(0.13, 0.13, 0.03, LAMP, x, -0.07, 0.5, 12, lit);
  }
  if (i === 1 || i === 4) times(7, (k) => {
    const x = -3.4 + k * 0.85, z = noise(k, 5) * 1.6 - 0.7, drop = 0.1 + noise(k, 7) * 0.22, hue = i > 1 && k < 3;
    hang(x, z, drop); p.ball(0.12, hue ? [C.gold, C.teal, CORAL][k] : LAMP, x, -drop - 0.1, z, { glow: 0.35, kind: hue ? 0 : 1, wait: k / 9 });
  });
  p.air = false;
  return p;
}
/** Sets each piece of a storey as it goes up. `a` runs from 0 to 1. */
function erect(p: Pack, a: number, i: number) {
  const { pose } = p, still = i ? a : 1, slide = ease(still, 0.04, 0.4) - 1;
  pose(BOARDS, 0, 0, 0, ease(still, 0, 0.32), 1, 1);
  pose(WALL, 0, 0, 0, 1, 1, 1, 0, (1 - spring(still, 0.06, 0.42)) * 1.57);
  // The wing comes from the side, a little tilted, like a box pushed onto a shelf.
  const s = ease(still, 0, 0.12);
  pose(BRICK, slide * 5.5, -slide * 0.7, 0, s, s, s, 0, 0, slide * -0.12);
  pose(BAY, slide * 5.5, -slide * 0.7, (ease(still, 0.4, 0.62) - 1) * 1.36, s, s, s, 0, 0, slide * -0.12);
  pose(TUBE, 0, 0, 0, 1, ease(still, 0.1, 0.4), 1);
  // The crane unfolds the ceiling in the air and sets it down.
  const air = 1 - ease(still, 0.38, 0.64), open = ease(still, 0.2, 0.36), land = clamp((still - 0.64) / 0.16);
  pose(LID, 0, air * 1.9 + sin(land * PI) * (1 - land) * 0.05, 0, open, open ? 1 : 0, open && mix(0.3, 1, open), 0, 0, sin(still * 40) * 0.012 * air);
  for (let k = LID + 1; k < p.homes.length; k++) {
    const wait = clamp((ROOM.right - p.homes[k][0]) / WIDE) * 0.22, t = spring(still, 0.56 + wait, 0.76 + wait);
    pose(k, 0, 0, 0, clamp(t, 0.001, 2) * mix(0.7, 1, clamp(t)), clamp(t, 0.001, 2));
  }
}
const plant = (p: Pack, s = 1, pot: string = C.navy, leaf: string = C.pine) => {
  p.rod(0.16 * s, 0.12 * s, 0.26 * s, pot, 0, 0, 0, 10);
  times(9, (k) => { const a = k * 2.4, t = 0.35 + noise(k, 3) * 0.5; p.ball(0.07 * s, k % 3 || leaf !== C.pine ? leaf : LEAF, sin(a) * t * 0.36 * s, (0.42 + (k % 3) * 0.13) * s, cos(a) * t * 0.36 * s, { rz: -sin(a) * t, rx: cos(a) * t }, 0.24 * s, 0.05 * s); });
};
const bench = (p: Pack, x: number, y: number, z: number, a = 0) => {
  for (const o of [-0.13, 0, 0.13]) p.box(1.3, 0.035, 0.1, OAK, x + sin(a) * o, y + 0.27, z + cos(a) * o, { ry: a });
  for (const o of [-0.5, 0.5]) p.box(0.07, 0.27, 0.34, STEEL, x + cos(a) * o, y, z - sin(a) * o, { ry: a });
};
const planter = (p: Pack, x: number, y: number, z: number) => {
  p.box(1.1, 0.26, 0.36, STONE, x, y, z); p.box(1, 0.02, 0.28, BARK, x, y + 0.25, z);
  times(16, (k) => p.ball(0.06 + noise(k, 2) * 0.03, [C.pine, LEAF, CORAL, C.gold, C.paper][k % 5], x - 0.44 + (k % 8) * 0.12, y + 0.33 + noise(k, 3) * 0.08, z + (k > 7 ? 0.07 : -0.07)));
};
const tree = (p: Pack, x: number, y: number, z: number, s: number, light: string, dark: string) => {
  p.rod(0.04 * s, 0.06 * s, 0.8 * s, BARK, x, y, z, 7);
  times(6, (k) => p.ball(0.36 * s, k % 2 ? light : dark, x + sin(k * 2.4) * 0.26 * s, y + (0.85 + k * 0.15) * s, z + cos(k * 2.4) * 0.26 * s, { low: 0.35 }, 0.32 * s));
};
/** A wire that hangs in loops, `per` steps to each. */
const wire = (p: Pack, n: number, x0: number, step: number, per: number, top: number, z: number, color: string, bulb: (x: number, y: number, k: number) => void) => {
  const at = (k: number) => top - abs(sin(k / per * PI)) * 0.2;
  times(n, (k) => {
    const x = x0 + k * step, y = at(k), up = at(k + 1) - y;
    if (k < n - 1) p.box(hypot(step, up), 0.014, 0.014, color, x + step / 2, y + up / 2, z, { rz: atan2(up, step) });
    bulb(x, y, k);
  });
};


/* ---- What happens on each floor. x runs from -3 to 3, z from -1.7 to 1.7.
   `v` counts from 0 when the elevator arrives, and `picks` are the choices. ---- */
type Now = { u: number; v: number; time: number; picks: number[]; here: boolean };
type Floor = { room: Pack; guests: number[]; more?: THREE.Object3D[]; act?: (now: Now) => void };
type Crew = { shop: Shop; people: Folk; bits: Bits };
/** Loose scraps of paper. `take` hands out `n` for each color in a list and gives the number of the first. */
type Bits = { put: (i: number, x: number, y: number, z: number, s: number, ry?: number, rx?: number) => void; take: (n: number, ...colors: string[]) => number };
const inside = (i: number, list: Who[]): Who[] => list.map((w) => ({ ...w, x: w.x + MID, y: level(i) + 0.03 }));

/** Blank paper speech bubbles that come and go above a few groups. */
function bubbles({ shop }: Crew, at: [x: number, z: number][], y: number) {
  const b = pack();
  b.ball(0.24, WHITE, 0, 0.24, 0, { glow: 0.12 }, 0.17, 0.035); b.rod(0.06, 0, 0.13, WHITE, -0.07, 0, 0, 4, { glow: 0.12, rz: 0.35 });
  for (const x of [-0.1, 0, 0.1]) b.ball(0.026, C.navy, x, 0.24, 0.035);
  const mesh = shop.flock(b, at.length, WHITE);
  return { mesh, act: ({ v, time }: Now, tall: number) => at.forEach(([x, z], i) => {
    const t = (time * 0.17 + i * 0.29 + 0.18) % 1, s = v > 0.4 ? spring(t, 0, 0.12) * (1 - ease(t, 0.5, 0.58)) : 0;
    mesh.put(i, MID + x, y + tall + sin(time + i) * 0.02, z, s * ease(v, 0.4, 0.5));
  }) };
}

function lobby(crew: Crew): Floor {
  const p = shell(0, STONE, "#f3efe3"), { box, rod, piece } = p;
  p.now = WALL;
  box(1.8, 1.6, 0.08, C.navy, 0, 0.02, 0.15);
  for (const s of [-1, 1]) {
    box(0.8, 1.16, 0.03, GLOW, s * 0.42, 0.06, 0.19, { glow: 0.35, kind: 1, wait: 0.05 });
    box(0.8, 0.26, 0.03, LAMP, s * 0.42, 1.28, 0.19, { glow: 0.35, kind: 1, wait: 0.2 });
    box(0.03, 0.5, 0.03, C.gold, s * 0.09, 0.4, 0.23);
    pane(p, 0.62, 1.15, s * 1.95, 0.4, 0.13, 2, 3, GLASS, C.navy, s + 3);
  }
  piece(-1.3, -1.15); plant(p); piece(1.3, -1.15); plant(p);
  piece(-2.6, 0.1); box(0.4, 0.06, 1.5, OAK, 0, 0.3); box(0.32, 0.3, 0.08, C.navy, 0, 0, -0.55); box(0.32, 0.3, 0.08, C.navy, 0, 0, 0.55);
  piece(0, -0.95); box(1.5, 0.015, 0.7, BLUE);
  // Seven people around a table with a model of what they want to build. It grows as the real one does.
  piece(0.1, 0.55); rod(0.5, 0.5, 0.05, C.paper, 0, 0.44, 0, 18); rod(0.06, 0.2, 0.44, C.navy, 0, 0, 0, 10);
  box(0.62, 0.02, 0.34, GRASS, 0, 0.49);
  const plan = piece(0.1, 0.55, 0.54); box(0.2, 0.3, 0.2, TERRA, -0.12, 0); box(0.24, 0.3, 0.18, "#efe9da", 0.1, 0, -0.01);
  times(6, (k) => box(0.24, 0.008, 0.2, TERRA, 0.1, 0.045 + k * 0.05, 0.005));
  const seven = [[-1.4, 0.35], [-0.98, -0.12], [-0.42, -0.4], [0.3, -0.45], [0.95, -0.2], [1.45, 0.3], [1.35, 0.98]];
  const guests = crew.people.add(...inside(0, seven.map(([x, z], i) => one(x, z, atan2(0.1 - x, 0.6 - z), [C.gold, C.navy, C.teal, C.pine][i % 4], i % 2 ? TALK : CALM))));
  const say = bubbles(crew, [[-0.75, -0.1], [1.1, 0]], level(0));
  return { room: p, guests, more: [say.mesh], act: (now) => { say.act(now, 1); p.pose(plan, 0, 0, 0, 1, clamp(0.12 + now.u / 6.4, 0.12, 1.05), 1); } };
}

function together(crew: Crew): Floor {
  const p = shell(1, "#7fc4bd", "#d3a66f"), { box, rod, piece } = p;
  p.now = WALL;
  pane(p, 4.9, 0.8, -0.3, 0.72, 0.13, 10, 2, GLASS, C.paper, 4, 0.2);
  piece(-2.45, -1.2); box(1, 0.2, 0.5, CORAL, 0, 0.1, 0, { r: 0.05 }); box(1, 0.44, 0.14, CORAL, 0, 0.14, -0.22, { r: 0.05 }); box(0.32, 0.2, 0.12, C.gold, -0.25, 0.3, -0.08, { r: 0.05, rx: -0.3 });
  piece(2.35, -1.2); box(1.2, 0.56, 0.4, C.paper); box(1.3, 0.05, 0.5, WALNUT, 0, 0.56); box(0.3, 0.28, 0.24, C.navy, -0.34, 0.61, -0.02, { r: 0.03 });
  times(4, (k) => rod(0.04, 0.03, 0.08, [C.gold, C.paper, C.teal, C.paper][k], 0 + k * 0.13, 0.61, 0.08, 8));
  piece(-0.45, -0.85); rod(0.24, 0.24, 0.04, C.paper, 0, 0.5, 0, 14); rod(0.03, 0.14, 0.5, C.navy, 0, 0, 0, 8);
  piece(1.12, 0.62); rod(0.22, 0.22, 0.04, C.paper, 0, 0.5, 0, 14); rod(0.03, 0.14, 0.5, C.navy, 0, 0, 0, 8); rod(0.04, 0.03, 0.08, C.gold, 0.06, 0.54, 0, 8);
  piece(-2.85, 0.1); plant(p, 1.1, TERRA);
  // Paper flags along the front of the ceiling.
  p.now = LID;
  times(19, (k) => p.rod(0.07, 0, 0.15, [C.gold, TERRA, C.paper, C.navy, CORAL][k % 5], -3.6 + k * 0.32, -0.24 - sin((k % 6) / 6 * PI) * 0.06, 1.2, 3, { ry: PI }));
  const roll = (n: number) => (i: number): Partial<Who> => (i === n ? { kind: ROLL } : {});
  const guests = crew.people.add(...inside(1, [
    one(2.72, 0.95, 1.2, C.gold, WAVE),
    ...ring(-2.15, -0.5, 4, 0.36), ...ring(-0.55, -0.85, 5, 0.46, roll(4)), ...ring(0.7, -0.95, 3, 0.34), ...ring(1.75, -0.6, 3, 0.36, (i) => (i === 1 ? { cane: true } : {})),
    ...ring(-1.4, 0.4, 4, 0.42, roll(0)), ...ring(0.05, 0.35, 4, 0.36), ...ring(1.25, 0.6, 5, 0.46, roll(3)),
    one(-2.65, 1.15, 1.3, C.teal, TALK, ROLL), one(-2.05, 1.2, -1.4, C.navy),
    one(-0.98, 1.3, 1.1, TERRA, SIGN), one(-0.4, 1.3, -1.1, C.navy, SIGN),
    one(1.75, 1.35, 1.2, C.pine, TALK, undefined, true), one(2.25, 1.4, -1.2, C.mint),
  ]));
  const say = bubbles(crew, [[-2.1, -0.3], [-1.3, 0.5], [-0.3, -0.7], [1.6, -0.4], [1.1, 0.6], [-2.4, 1.2], [2, 1.35]], level(1));
  return { room: p, guests, more: [say.mesh], act: (now) => say.act(now, 1) };
}

function careers({ shop, people }: Crew): Floor {
  const p = shell(2, "#efe0ba", "#e0bd8a"), { box, piece } = p;
  p.now = WALL;
  pane(p, 1.1, 1, 2.2, 0.62, 0.13, 3, 2, GLASS, C.navy, 9, 0.2);
  // Shelves of binders.
  for (const y of [0.55, 0.95, 1.35]) { box(1.15, 0.04, 0.22, WALNUT, -2.35, y, 0.2); times(9, (k) => { if (noise(k, y * 9) > 0.2) box(0.07, 0.2 + noise(k, y) * 0.08, 0.15, [C.navy, C.teal, C.gold, TERRA, C.paper, C.olive][floor(noise(k, y * 5) * 6)], -2.82 + k * 0.12, y + 0.04, 0.2); }); }
  const W = 2.6, bx = -0.35, bz = -0.95;
  piece(bx, bz); box(W + 0.12, 1.2, 0.05, C.navy, 0, 0.26); box(W, 1.08, 0.02, WHITE, 0, 0.32, 0.035, { glow: 0.08 });
  for (const s of [-1, 1]) { box(0.06, 1.5, 0.06, C.navy, s * 1.18, 0, -0.06); box(0.08, 0.05, 0.6, C.navy, s * 1.18, 0); }
  piece(2, 0.3); box(1.6, 0.06, 0.85, C.paper, 0, 0.48); for (const x of [-0.7, 0.7]) box(0.08, 0.48, 0.7, C.navy, x, 0);
  for (const x of [-0.42, 0.42]) { box(0.3, 0.015, 0.2, STEEL, x, 0.54, -0.2); box(0.3, 0.2, 0.015, STEEL, x, 0.55, -0.09, { rx: 0.25 }); }
  piece(-2.75, 1.1); plant(p, 0.9, C.gold);

  /* One show for each field: notes that get connected, a chart that draws
     itself while coins stack up, and a plan that fills in. Pieces run out from
     their left end, rise from their foot or drop into place, each in its turn. */
  const q = pack(), RUN = 0, RISE = 1, DROP = 2, cues: number[][] = [];
  const cue = (show: number, start: number, how: number, x: number, y: number, z = 0.01, tilt = 0) => cues.push([show, start, how, q.part(MID + bx + x, 0.35 + y, bz + 0.055 + z), tilt]);
  const strip = (show: number, start: number, [x, y]: number[], [to, top]: number[], h: number, color: string, z?: number) => { const long = hypot(to - x, top - y); cue(show, start, RUN, x, y, z, atan2(top - y, to - x)); q.box(long, h, 0.02, color, long / 2, -h / 2); };
  cue(0, 0, DROP, 0, 0.38, 0.03); q.box(0.4, 0.26, 0.03, C.navy);
  [[-0.92, 0.76], [-0.98, 0.14], [0.02, 0.86], [0.95, 0.72], [0.9, 0.1], [-0.35, 0.02]].forEach(([x, y], k) => {
    strip(0, 0.14 + k * 0.1, [0, 0.51], [x, y + 0.12], 0.022, TERRA);
    cue(0, 0.08 + k * 0.1, DROP, x, y, 0.03, (noise(k, 4) - 0.5) * 0.16); q.box(0.34, 0.24, 0.03, [C.gold, C.teal, CORAL, C.olive, C.mint, C.honey][k]);
  });
  cue(0, 0.4, DROP, 2.35, 0.23, 1.34); q.box(0.34, 0.03, 0.26, C.gold, -0.28, 0, 0, { ry: 0.3 }); q.box(0.34, 0.03, 0.26, C.teal, 0.12, 0, 0.05, { ry: -0.2 });
  cue(1, 0, RISE, -1.15, 0.06); q.box(2.3, 0.025, 0.012, C.navy, 1.15); q.box(0.025, 0.95, 0.012, C.navy);
  times(6, (k) => { cue(1, 0.05 + k * 0.08, RISE, -0.93 + k * 0.37, 0.09); q.box(0.22, 0.2 + k * 0.09, 0.02, k % 2 ? C.teal : C.mint); });
  const points = [[-1.05, 0.3], [-0.62, 0.42], [-0.28, 0.36], [0.16, 0.66], [0.5, 0.6], [1.02, 0.95]];
  points.slice(1).forEach((to, k) => strip(1, 0.3 + k * 0.1, points[k], to, 0.05, C.gold, 0.03));
  [4, 8, 6].forEach((n, k) => { cue(1, 0.2 + k * 0.15, RISE, 1.99 + k * 0.36, 0.22, 1.32 + (k % 2) * 0.12); times(n, (j) => q.rod(0.13, 0.13, 0.045, j % 2 ? C.gold : C.honey, 0, j * 0.05, 0, 14)); });
  cue(2, 0, RISE, 0, 0.04, 0.004); times(6, (k) => q.box(0.014, 1, 0.01, "#a9c4c1", -1.05 + k * 0.42));
  [[-1.12, 0.85], [-0.72, 0.8], [-0.3, 0.72], [0.02, 0.62], [0.42, 0.62]].forEach(([x, w], k) => strip(2, 0.05 + k * 0.12, [x, 0.97 - k * 0.19], [x + w, 0.97 - k * 0.19], 0.13, [C.navy, C.teal, C.gold, CORAL, C.pine][k]));
  cue(2, 0.7, DROP, 1.14, 0.07, 0.03, PI / 4); q.box(0.14, 0.14, 0.03, C.gold);
  times(4, (k) => { cue(2, 0.15 + k * 0.14, DROP, k > 2 ? 2.21 : 2.07 + k * 0.28, k > 2 ? 0.47 : 0.22, 1.34); q.box(0.24, 0.24, 0.24, [C.navy, C.teal, C.gold, CORAL][k]); });
  const mesh = shop.sheet(q);
  mesh.position.y = level(2) + 0.03;
  const guests = people.add(...inside(2, [
    one(1.58, -0.42, 0, C.navy, BUSY, SIT), one(-1.35, 0.75, 2.7, C.navy, undefined, ROLL), one(2.42, -0.42, 0, C.teal, BUSY, SIT),
    one(-1.95, -0.55, 0.9, C.gold, TALK), one(-2.45, 0.35, 1.9, C.teal),
    one(-0.35, 1, 3, C.olive, TALK), one(0.6, 0.7, -2.6, C.pine), one(1.15, -0.75, -1.1, TERRA, undefined, undefined, true), one(1.35, 1.15, 1.9, C.gold, TALK),
  ]));
  return { room: p, guests, more: [mesh], act: ({ v, picks }) => cues.forEach(([show, start, how, n, tilt]) => {
    const t = min(picks[show], clamp((v - 0.26) / 0.22)), on = t > 0 ? 1 : 0, s = (how === DROP ? spring : ease)(t, start, start + 0.28), up = how === DROP ? (1 - s) * 0.3 : 0;
    q.pose(n, 0, up, up, how === RISE ? on : s, how === RUN ? on : s, how === DROP ? s : on, 0, 0, tilt + up * 2);
  }) };
}


function social(crew: Crew): Floor {
  const { shop, people } = crew, p = shell(3, "#103f63", "#99693a"), { box, rod, ball, piece } = p;
  p.now = WALL;
  // A round window with the moon in it, and a shelf of glasses.
  const disc = (r: number, color: string, x: number, y: number, z: number, more: More = {}) => rod(r, r, 0.03, color, x, y, z, 24, { rx: PI / 2, ...more });
  disc(0.5, C.gold, 2.1, 1.05, 0.1); disc(0.45, "#1d5a80", 2.1, 1.05, 0.12, { glow: 0.25 }); disc(0.15, LAMP, 2.24, 1.18, 0.14, { glow: 0.8 });
  box(1.5, 0.05, 0.2, OAK, 0.1, 1.02, 0.2);
  times(8, (k) => rod(0.045, 0.03, 0.12 + (k % 3) * 0.05, [C.teal, C.gold, C.mint, CORAL][k % 4], -0.5 + k * 0.17, 1.07, 0.2, 7, { glow: 0.1 }));
  times(14, (k) => box(0.03, 0.03, 0.01, LAMP, -2.9 + noise(k, 2) * 5.6, 1 + noise(k, 5) * 0.7, 0.1, { glow: 0.7, rz: 0.78 }));
  // String lights that hang from the ceiling and come on along the wire.
  p.now = LID;
  for (const row of [0, 1]) wire(p, 14, -3.65, 0.45, 4.667, -0.1, row * 1.7 - 0.95, C.paper, (x, y, k) => ball(0.06, "#e9d6a4", x, y - 0.06, row * 1.7 - 0.95, { kind: 3, wait: (k + row * 14) / 30, glow: 0.05 }));
  piece(0.75, 0.12); box(3.5, 0.06, 0.72, C.paper, 0, 0.47, 0, { r: 0.02 }); box(3.5, 0.015, 0.24, TERRA, 0, 0.53);
  for (const x of [-1.45, 0, 1.45]) box(0.09, 0.47, 0.5, STEEL, x, 0);
  times(10, (k) => { const s = k % 2 ? 1 : -1, x = -1.5 + k * 0.23 + (k > 4 ? 0.65 : 0); rod(0.11, 0.09, 0.015, k % 3 ? C.teal : C.gold, x, 0.53, s * 0.23, 12); rod(0.035, 0.028, 0.1, [C.pine, CORAL, C.mint][k % 3], x + 0.14, 0.53, s * 0.18, 7); });
  // A cake with three candles.
  piece(0.75, 0.12, 0.56); rod(0.21, 0.21, 0.13, "#f6d9c4", 0, 0, 0, 16); rod(0.21, 0.2, 0.03, C.paper, 0, 0.12, 0, 16); rod(0.13, 0.13, 0.1, CORAL, 0, 0.15, 0, 14); rod(0.14, 0.12, 0.025, C.paper, 0, 0.24, 0, 14);
  times(3, (k) => { const a = k * 2.1; rod(0.01, 0.01, 0.1, C.teal, sin(a) * 0.07, 0.27, cos(a) * 0.07, 5); ball(0.02, "#ffcf7d", sin(a) * 0.07, 0.39, cos(a) * 0.07, { kind: 3, wait: 0.95, glow: 0.1 }, 0.035); });
  // Someone plays records for the dance floor.
  piece(-2.25, -1); box(1.1, 0.5, 0.42, C.navy); box(1.16, 0.05, 0.48, OAK, 0, 0.5); box(0.9, 0.3, 0.02, CORAL, 0, 0.1, 0.22);
  for (const x of [-0.28, 0.28]) { rod(0.17, 0.17, 0.02, "#1a1f26", x, 0.55, 0, 18); rod(0.06, 0.06, 0.01, C.gold, x, 0.57, 0, 10); }
  piece(-1.95, 0.55); rod(0.95, 0.95, 0.012, BLUE, 0, 0, 0, 30); rod(0.62, 0.62, 0.01, "#3d86a0", 0, 0.012, 0, 26);
  const note = pack(); note.ball(0.07, WHITE, 0, 0, 0, { glow: 0.3 }, 0.055, 0.03); note.box(0.025, 0.3, 0.025, WHITE, 0.06, 0, 0, { glow: 0.3 }); note.box(0.13, 0.05, 0.025, WHITE, 0.11, 0.26, 0, { glow: 0.3, rz: -0.5 });
  const notes = shop.flock(note, 6, (i) => [C.gold, C.mint, "#f0a27f"][i % 3]);
  const party: Who[] = [
    ...[-0.6, 0.05, 1.4, 2.05].map((x, i) => ({ x, z: -0.5, kind: SIT, act: i % 2 ? TALK : BUSY, coat: [C.gold, C.teal, CORAL, C.mint][i] })),
    one(0.1, 0.74, PI, C.mint, BUSY, SIT), one(1.55, 0.74, PI - 0.3, C.gold, TALK, SIT),
    one(2.75, 0.12, -PI / 2, TERRA, BUSY, ROLL), one(0.75, -0.55, 0, C.paper, CHEER),
    one(-2.25, -1.32, 0, C.gold, BUSY),
  ];
  const guests = people.add(...inside(3, [...party, one(-2.4, 0.55, 0, C.gold, DANCE), one(-1.55, 0.85, 0, C.teal, DANCE, ROLL), one(-1.6, 0.1, 0, CORAL, DANCE), one(-2.85, 1.2, 1.2, C.mint, CHEER)]));
  const y = level(3) + 0.03;
  return { room: p, guests, more: [notes], act: ({ v, time, here }) => {
    times(6, (i) => { const t = (time * 0.11 + i / 6) % 1, s = v > 0.4 ? sin(PI * t) ** 0.5 : 0; notes.put(i, MID - 2.25 + sin(t * 5 + i * 2) * 0.3 + (i % 2) * 0.3, y + 0.65 + t * 0.9, -0.85 + t * 0.3, s, s, s, 0, 0, sin(time + i) * 0.25); });
    // Three of them turn around each other, slowly.
    const on = ease(v, 0.42, 0.6);
    if (here && on) guests.slice(party.length, -1).forEach((id, i) => { const w = people.all[id], a = time * 0.7 + i * 2; people.put(id, w.x + sin(a) * on * 0.13, y, w.z + cos(a) * on * 0.08, on * (i === 1 ? time * 0.5 : sin(a) * 0.9), 1); });
  } };
}

function wider({ people, bits }: Crew): Floor {
  const p = shell(4, "#7fc4bd", "#f0e3c8"), { box, rod, piece } = p, DOOR = 0.3;
  // The same paper hills twice. It is blank by the elevator and in color past the arch.
  p.now = WALL;
  box(2.72, TALLS - 0.01, 0.02, "#f3efe3", 1.69, 0, 0.11);
  const half = (r: number, color: string, x: number, y: number, z: number, more: More = {}, to = PI) => p.shape(new THREE.CircleGeometry(r, 26, 0, to), color, x, y, z, more);
  for (const s of [-1, 1]) {
    const c = (color: string, blank: string) => (s < 0 ? color : blank), x = s < 0 ? -1.45 : 1.75, k = s < 0 ? 0.03 : 0;
    half(0.3, c(C.gold, "#efe9da"), x + 0.55, 1.25, 0.14 + k, { glow: 0.1 }, 7);
    half(0.95, c("#3f8a6f", "#efe9da"), x - 0.45, 0.12, 0.15 + k); half(0.75, c(C.navy, "#e6d8b8"), x + 0.6, 0.12, 0.17 + k); half(0.55, c(CORAL, "#f3efe3"), x - 0.05, 0.12, 0.18 + k); half(0.3, c(C.gold, "#e6d8b8"), x + 0.95, 0.12, 0.2 + k);
  }
  piece(-1.5, 0.35); rod(1.15, 1.15, 0.012, C.teal, 0, 0, 0, 30); rod(0.8, 0.8, 0.01, C.gold, 0, 0.012, 0, 28); rod(0.45, 0.45, 0.01, CORAL, 0, 0.022, 0, 24);
  piece(-2.75, -1.25); plant(p, 1.15, TERRA); piece(2.75, -1.25); plant(p, 1.15, "#efe9da", "#f3efe3");
  // The gold arch, built from blocks.
  piece(DOOR, 0.42);
  const turnBy = 1.02, arch = (along: number, y: number, w: number, h: number, tip: number, k: number) => box(w, h, 0.3, k % 2 ? C.gold : "#e3c176", cos(turnBy) * along, y, -sin(turnBy) * along, { ry: turnBy, rz: tip, r: 0.015 });
  for (const s of [-1, 1]) times(4, (k) => arch(s * 0.56, k * 0.24, 0.18, 0.23, 0, k));
  times(9, (k) => { const a = (k + 0.5) / 9 * PI; arch(cos(a) * 0.47, 0.96 + sin(a) * 0.47, 0.19, 0.18, a - PI / 2, k); });
  const n = 8, hues = [C.teal, C.navy, C.gold, CORAL, C.pine, "#7d9fae", C.gold, TERRA];
  const walkers = people.add(...range(n).map((i) => ({ x: 0, z: 0, y: 0, kind: i % 4 === 1 ? ROLL : STAND, coat: hues[i], cane: i === 6 })));
  const guests = people.add(...inside(4, [
    ...ring(-2.35, -0.75, 3, 0.36, (i) => (i === 1 ? { kind: ROLL, act: WAVE } : {})), one(-1.55, -0.85, 0.9, C.gold, WAVE), one(-0.95, -0.95, 1, C.navy, TALK),
    one(-2.6, 1.3, 1.6, C.teal, TALK), one(-2, 1.42, -1.5, TERRA),
  ]));
  const from = bits.take(7, ...hues), y = level(4) + 0.03;
  return { room: p, guests, act: ({ v, time }) => {
    times(n, (i) => {
      // Out of the elevator, through the arch, across the rug and out by the door in the wall.
      const t = (i / n + 0.05 + time * 0.026) % 1, x = mix(2.98, -3.25, t), shown = ease(v, 0.02 + t * 0.4, 0.1 + t * 0.4), past = DOOR - x, bend = sin(clamp(x / 3.3, 0, 1) * PI) * -0.1;
      const roll = people.all[walkers[i]].kind === ROLL;
      people.put(walkers[i], MID + x, y + (roll ? 0 : abs(sin(t * 60)) * 0.025), 0.4 + bend, -PI / 2, shown * ease(t, 0, 0.03));
      people.dip(walkers[i], ease(past, -0.05, 0.22));
      const q = clamp((past + 0.02) / 0.95), s = shown * sin(PI * min(1, q * 1.02 + (q > 0 ? 0.12 : 0)));
      times(7, (k) => { const a = k / 7 * 6.28 + i, r = 0.62 * (1 - (1 - q) ** 2); bits.put(from + i * 7 + k, MID + DOOR + cos(a) * r - q * 0.35, y + 0.75 + sin(a) * r * 0.8 - q * q * 0.45, 0.45 + sin(a * 2) * 0.2, s, a + q * 5, q * 7 + k); });
    });
  } };
}

/* Counts here are real. 67 coins of $10 billion each, 7 of 24 people, and two
   bars where one is 2.6 times the other. */
function numbers({ shop, people }: Crew): Floor {
  const p = shell(5, "#1f6159", OAK), { box, piece } = p;
  p.now = WALL;
  times(41, (k) => box(0.07, 0.52, 0.03, "#96652f", -3 + k * 0.15, 0.02, 0.11, { low: 0.2, vary: 0.2 }));
  box(WIDE - 0.04, 0.04, 0.06, OAK, 0, 0.54, 0.12);
  for (const x of [-2.05, 0, 2.05]) pane(p, 1.5, 0.85, x, 0.76, 0.12, 4, 2, GLASS, OAK, x + 5, 0.15);
  piece(-2.8, 0.95); plant(p, 0.95, C.gold, "#3f8a6f"); piece(2.85, -1.25); plant(p, 1.1, C.gold, "#3f8a6f");
  const coin = pack(); coin.rod(0.27, 0.27, 0.08, WHITE, 0, 0, 0, 18);
  const money = shop.flock(coin, 67, (i) => (i % 2 ? C.gold : "#ecc877"));
  money.castShadow = money.receiveShadow = true;
  const unit = 0.56, bar = [[-0.95, 1, C.teal], [0.85, 2.6, C.gold]].map(([x, tall, color]) => {
    const n = p.part(MID + (x as number), 0.03, -0.35);
    box(1.1, unit * (tall as number), 0.9, color as string, 0, 0, 0, { r: 0.03 });
    // Lines at one and two, so the taller one can be counted.
    for (let k = 1; k < (tall as number); k++) { box(1.12, 0.02, 0.92, "#a87f2c", 0, unit * k - 0.01); }
    return n;
  });
  const gold = [2, 5, 8, 12, 15, 17, 22], y = level(5) + 0.03;
  const four = people.add(...inside(5, range(24).map((i) => ({ x: -2.45 + (i % 8) * 0.69 + (i > 7 && i < 16 ? 0.12 : 0), z: -1.3 + floor(i / 8) * 0.55, coat: gold.includes(i) ? C.gold : "#7fc4bd", act: gold.includes(i) ? CHEER : CALM }))));
  const guests = people.add(...inside(5, [one(-2.3, 0.75, 1.9, C.mint, TALK), one(-1.6, 1.15, 2.7, C.gold, BUSY, ROLL), one(1.75, 1.05, -2.6, TERRA, TALK), one(2.45, 0.7, -1.9, C.paper)]));
  return { room: p, guests: [], more: [money], act: ({ v, picks }) => {
    const ready = clamp((v - 0.04) / 0.4), [coins, team, result] = [3, 4, 5].map((k) => min(picks[k], ready));
    bar.forEach((n, k) => { const t = ease(result, 0.12 + k * 0.28, 0.6 + k * 0.38); p.pose(n, 0, 0, 0, result > 0 ? 1 : 0, t, result > 0 ? 1 : 0); });
    times(67, (i) => {
      const k = min(6, floor(i / 10)), j = i - k * 10, t = clamp((coins - i / 67 * 0.8) / 0.2), fall = (1 - t) ** 2;
      money.put(i, MID - 2.1 + k * 0.7, y + j * 0.09 + fall * 0.9, k % 2 ? -0.3 : -0.7, ease(t, 0, 0.35), undefined, undefined, i, fall * 0.5);
    });
    four.forEach((id, i) => {
      const w = people.all[id], t = spring(team, i / 24 * 0.4, i / 24 * 0.4 + 0.25), row = gold.indexOf(i), on = row < 0 ? 0 : ease(team, 0.6 + row * 0.03, 0.8 + row * 0.03);
      people.put(id, mix(w.x, MID - 2.1 + row * 0.7, on), y + sin(on * PI) * 0.1, mix(w.z, 1.05, on), 0, t);
    });
    // While the 24 are counted, nobody else is in the room.
    guests.forEach((id, i) => { const w = people.all[id]; people.put(id, w.x, y, w.z, w.face!, spring(ready, 0.4 + i * 0.1, 0.7 + i * 0.1) * (1 - ease(team, 0, 0.3))); });
  } };
}

/* ---- Around the building ---- */
/** The old oak: a crown of small paper leaves around soft shapes. */
function oak(p: Pack, x: number, y: number, z: number) {
  const limb = (from: V3, to: V3, a: number, b: number) => {
    const d = to.map((v, k) => v - from[k]), long = hypot(...d), flat = hypot(d[0], d[2]);
    p.rod(b, a, long, BARK, x + from[0], y + from[1], z + from[2], 8, { rx: atan2(flat, d[1]), ry: atan2(d[0], d[2]), low: 0.25 });
  };
  limb([0, 0, 0], [0.06, 1.35, 0], 0.3, 0.17);
  times(5, (k) => p.rod(0.03, 0.12, 0.5, BARK, x + sin(k * 1.3) * 0.2, y, z + cos(k * 1.3) * 0.2, 6, { rz: -sin(k * 1.3) * 0.7, rx: cos(k * 1.3) * 0.7 }));
  const crowns: [number, number, number, number][] = [[-0.95, 2.15, 0.2, 0.78], [0.95, 2.2, 0.25, 0.8], [0, 2.35, 0.75, 0.75], [-0.1, 2.3, -0.75, 0.75], [-0.6, 2.95, -0.15, 0.8], [0.62, 3, 0.1, 0.78], [0, 3.45, 0.05, 0.72], [0.15, 2.75, 0.6, 0.7]];
  crowns.slice(0, 6).forEach(([a, b, c, r]) => limb([0.05, 1.2, 0], [a * 0.8, b - r * 0.4, c * 0.8], 0.11, 0.05));
  crowns.forEach(([a, b, c, r], k) => {
    p.ball(r * 0.86, k % 3 ? C.pine : "#22665d", x + a, y + b, z + c, { low: 0.35 }, r * 0.74);
    times(64, (i) => {
      // Evenly around the ball, each leaf leaning its own way.
      const h = 1 - (i + 0.5) / 64 * 1.7, w = sqrt(1 - h * h), t = i * 2.39996 + k, n = [cos(t) * w, h, sin(t) * w], s = 0.13 + noise(i, k) * 0.09;
      p.leaf(s, [LEAF, C.pine, "#3f8a6f", "#5c9a68", GRASS][floor(noise(i, k + 9) ** 1.5 * 5)], x + a + n[0] * r * 0.9, y + b + n[1] * r * 0.8, z + c + n[2] * r * 0.9, { ry: atan2(n[0], n[2]) + noise(i, 3) - 0.5, rx: acos(h) + (noise(i, 4) - 0.5) * 0.9 });
    });
  });
}
const YARD: [number, number, number, number][] = [[-5.9, 4.5, 5.4, 3.4], [6.75, 4.5, 3.5, 3.4]];
const LAMPS: [number, number][] = [[-2.75, 3], [5.5, 2.95], [-2.75, 6.2], [4.75, 6.3]];
function courtyard() {
  const p = pack(), { box, rod, ball } = p;
  p.air = true;
  box(18, 0.17, 11, "#cfc6ae", 0, 0, 1.4, { r: 0.04, low: 0.2 });
  for (let i = 0; i < 16; i++) for (let k = 0; k < 10; k++) {
    const x = -8.28 + i * 1.1, z = -3.52 + k * 1.09;
    if (z > -1 && z < 1 && x > WING && x < SHAFT) continue;
    box(1.07, 0.06, 1.06, i > 7 && i < 10 && k > 4 ? "#e6d8b8" : "#f3efe3", x, 0.14, z, { vary: 0.09 });
  }
  box(SHAFT - WING, 0.06, 2.3, "#e6d8b8", (SHAFT + WING) / 2, 0.14, 0);
  for (const [x, z, w, d] of YARD) { box(w, 0.08, d, "#d8ceb6", x, 0.19, z); box(w - 0.16, 0.06, d - 0.16, GRASS, x, 0.23, z, { r: 0.02 }); }
  times(90, (k) => {
    // Grass and flowers.
    const [x, z, w, d] = YARD[k % 2], a = x + (noise(k, 2) - 0.5) * (w - 0.5), b = z + (noise(k, 4) - 0.5) * (d - 0.5);
    if (k % 3) p.leaf(0.09, k % 4 ? "#a3bf72" : "#7c9c53", a, 0.34, b, { rx: 1.1, ry: noise(k, 5) * 3 - 1.5 });
    else ball(0.035, [C.paper, C.gold, CORAL][k / 3 % 3], a, 0.36, b);
  });
  p.air = false;
  oak(p, -5.9, 0.28, 4.4);
  times(12, (k) => { const a = k / 12 * 6.2832; box(0.5, 0.05, 0.3, OAK, -5.9 + sin(a) * 1.02, 0.5, 4.4 + cos(a) * 1.02, { ry: a }); if (k % 2) box(0.07, 0.22, 0.24, SHOES, -5.9 + sin(a) * 1.02, 0.29, 4.4 + cos(a) * 1.02, { ry: a, r: 0 }); });
  // Planters, benches, lamps and bikes.
  planter(p, -1.7, BASE, 2.45); planter(p, 2.9, BASE, 2.45);
  bench(p, -1.5, BASE, 6.35); bench(p, 2.9, BASE, 6.35); bench(p, 4.6, BASE, 4.6, PI / 2);
  for (const [x, z] of LAMPS) { rod(0.035, 0.05, 1.75, SHOES, x, BASE, z, 8); rod(0.09, 0.11, 0.12, SHOES, x, BASE, z, 10); ball(0.14, LAMP, x, BASE + 1.85, z, { glow: 0.25, kind: 1, wait: 0.35 + noise(x, z) * 0.3 }); rod(0.02, 0.1, 0.06, SHOES, x, BASE + 1.98, z, 10); }
  times(3, (k) => {
    const x = 6 + k * 0.55, z = 1.7, color = [C.teal, TERRA, C.gold][k], y = BASE + 0.25;
    for (const s of [-1, 1]) p.shape(new THREE.TorusGeometry(0.23, 0.02, 4, 16), SHOES, x, y, z + s * 0.34, { ry: PI / 2 });
    for (const [a, b, c, d] of [[-0.34, 0, -0.14, 0.3], [-0.34, 0, -0.02, 0], [-0.02, 0, -0.14, 0.34], [-0.02, 0, 0.26, 0.3], [-0.14, 0.3, 0.26, 0.3], [0.34, 0, 0.25, 0.4]]) box(0.03, hypot(c - a, d - b), 0.03, color, x, y + b, z + a, { rx: atan2(c - a, d - b) });
    box(0.07, 0.03, 0.15, SHOES, x, y + 0.35, z - 0.15); box(0.3, 0.025, 0.025, SHOES, x, y + 0.4, z + 0.25);
  });
  times(4, (k) => box(0.025, 0.42, 0.5, STEEL, 5.73 + k * 0.55, BASE, 1.72, { r: 0.01 }));
  // Shrubs and a young tree by the bikes.
  times(6, (k) => ball(0.3 - (k % 3) * 0.05, k % 2 ? LEAF : C.pine, 5.7 + k * 0.42, 0.42, 5.5 + (k % 2) * 0.35, { low: 0.4 }, 0.26 - (k % 3) * 0.04));
  tree(p, 7.7, 0.28, 3.7, 1.1, "#a3bf72", "#c5b45c");
  return p;
}

const TOP = level(FLOORS), HOME = { x: (WING + SHAFT) / 2, z: 0.05 };
/** Where the garden's pieces start, and the mark. */
const GARDEN = 2;
function rooftop() {
  const p = pack(), { box, rod, ball } = p, w = SHAFT - WING + 0.4, d = DEEP + 0.6;
  p.part(HOME.x, TOP, HOME.z);
  box(w, 0.15, d, TERRA, 0, -0.14, 0, { r: 0.02 });
  times(24, (k) => box(0.02, 0.36, 0.02, STEEL, -w / 2 + 0.12 + k * (w - 0.24) / 23, 0.05, d / 2 - 0.12));
  box(w - 0.22, 0.03, 0.035, STEEL, 0, 0.4, d / 2 - 0.12);
  // The elevator comes up here too.
  box(SHAFT - ROOM.right, 0.95, 1.7, GLASS, CAB.x - HOME.x, 0.05, CAB.z - 0.35, { glow: 0.12, kind: 1, wait: 0.2 }); box(SHAFT - ROOM.right + 0.2, 0.08, 1.95, STEEL, CAB.x - HOME.x, 1, CAB.z - 0.35);
  for (const x of [-0.7, -0.24, 0.24, 0.7]) box(0.03, 0.95, 0.03, STEEL, CAB.x - HOME.x + x, 0.05, CAB.z + 0.51);
  const at = (x: number, z: number) => p.part(x, TOP + 0.07, z);
  for (const [x, z, s] of [[-5.3, -0.9, 1], [-3.2, -1.1, 0.85], [-5.4, 1.1, 0.7]]) { at(x, z); tree(p, 0, 0, 0, s, LEAF, "#5c9a68"); }
  for (const [x, z] of [[-2, 1.5], [-0.4, -1.4], [3, -1.45]]) { at(x, z); planter(p, 0, 0, 0); }
  for (const [x, z] of [[-4.1, 0.9], [3.1, 1.35]]) { at(x, z); bench(p, 0, 0, 0); }
  // Lights on posts along the front.
  at(0, 1.75);
  times(5, (k) => rod(0.018, 0.018, 0.95, STEEL, -5.4 + k * 2.45, 0, 0, 5));
  wire(p, 33, -5.4, 0.306, 8, 0.95, 0, SHOES, (x, y, k) => k % 2 && ball(0.05, LAMP, x, y - 0.045, 0, { kind: 1, wait: k / 40, glow: 0.1 }));
  return p;
}
/** The mark, on its base and hung from two threads. */
const PLINTH = 1, EMBLEM = 2, THREADS = 3;
function brand() {
  const p = pack(), at = (y: number) => p.part(MID - 0.3, TOP + y, -0.25);
  at(0.08); p.box(4.5, 0.12, 0.95, C.paper, 0, 0, 0, { r: 0.03 });
  at(0.2); mark().children.forEach((o) => { const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; p.shape(m.geometry, "#" + m.material.color.getHexString(), 0, 1.94, 0, { kind: 2 }, 1, 1.05, 1.05, 1.05); });
  at(0.2); for (const x of [-0.72, 0.72]) p.box(0.022, 14, 0.022, SHOES, x, 3.6);
  return p;
}

/** The crane stands behind the wing, grows with the building and sets each ceiling down. */
const CRANE = { x: -4.4, z: -3.2 };
function crane() {
  const p = pack(), long = 2;
  p.air = true;
  /** A ladder of rods on all four sides, standing at x. */
  const lattice = (w: number, h: number, n: number, x = 0) => {
    for (const s of [-w / 2, w / 2]) {
      for (const t of [-w / 2, w / 2]) p.box(0.05, h, 0.05, C.gold, x + s, 0, t);
      times(n, (k) => { const up = k % 2 ? 1 : -1; p.box(0.03, hypot(w, h / n), 0.03, C.gold, x + up * w / 2, k * h / n, s, { rz: up * atan2(w, h / n) }); });
    }
  };
  const mast = range(9).map(() => { const n = p.part(CRANE.x, 0, CRANE.z); lattice(0.34, long, 4); return n; });
  const arm = p.part(CRANE.x, 0, CRANE.z); lattice(0.26, 9, 18, -0.66);
  const jib = p.part(CRANE.x, 0, CRANE.z);
  p.box(0.44, 0.4, 0.44, C.navy); p.box(0.3, 0.22, 0.03, GLASS, 0.05, 0.12, 0.22, { glow: 0.2, kind: 1 }); p.box(0.05, 1.1, 0.05, C.gold, 0, 0.4);
  p.box(0.55, 0.5, 0.4, STEEL, -1.45, 0.05);
  for (const x of [4.6, -1.4]) p.box(hypot(x, 0.85), 0.018, 0.018, SHOES, x / 2, 1.02, 0, { rz: atan2(-0.85 * Math.sign(x), abs(x)) });
  const cord = p.part(0, 0, 0); p.box(0.025, 1, 0.025, STEEL);
  const hook = p.part(0, 0, 0); p.box(0.2, 0.16, 0.14, TERRA); p.shape(new THREE.TorusGeometry(0.08, 0.025, 5, 10, 4.4), SHOES, 0, -0.09, 0);
  const sling = p.part(0, 0, 0); for (const s of [-1, 1]) p.box(0.02, 2.86, 0.02, STEEL, s * 2.75, -0.8, 0, { rz: s * atan2(2.75, 0.8) });
  return { p, put(top: number, angle: number, reach: number, drop: number, load: number, up: number) {
    mast.forEach((n, k) => { const y = top - (k + 1) * long; p.pose(n, 0, max(y, 0), 0, up, clamp(y + long, 0, long) / long, up); });
    const back = up * -1.7;
    p.pose(jib, 0, top, 0, up, up, up, angle); p.pose(arm, cos(angle) * back, top, -sin(angle) * back, up, up, up, angle, 0, -PI / 2);
    const x = CRANE.x + cos(angle) * reach, z = CRANE.z - sin(angle) * reach;
    p.pose(cord, x, top - drop, z, up, drop + 0.4, up); p.pose(hook, x, top - drop - 0.1, z, up); p.pose(sling, x, top - drop - 0.18, z, load * up, load && 1, load && 1);
  } };
}

/** Thirty companies on the skyline, each with someone from Michigan on top. */
const CITY = range(30).map((i) => {
  const a = PI * (0.035 + (i / 29) * 0.93), r = 14.5 + noise(i, 2) * 6.5;
  return { x: cos(a) * r * 1.12, z: -sin(a) * r * 0.85 - 1, w: 1.5 + noise(i, 7) * 0.7, h: 2.6 + noise(i, 5) * 3.6 + sin(a) * 6.4, wait: noise(i, 11) };
});
function towers() {
  const p = pack();
  p.air = true;
  CITY.forEach(({ x, z, w, h }, i) => {
    p.part(x, 0, z);
    const wall = ["#8fb3b5", "#a9c4c1", "#c6d3c6", STEEL, "#d9cda6", "#c98d6d"][i % 6], rows = floor(h / 0.62), side = x > 0 ? -1 : 1;
    p.box(w, h, w, wall, 0, 0, 0, { r: 0.03, low: 0.35 }); p.box(w + 0.1, 0.1, w + 0.1, "#efe9da", 0, h, 0, { r: 0.02 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < 6; c++) {
      const more = { kind: 1, glow: 0.12, wait: noise(r * 6 + c, i) * 0.9 }, y = 0.3 + r * (h - 0.35) / rows, o = (c % 3 - 1) * w * 0.3;
      if (c < 3) p.card(w * 0.2, 0.36, GLASS, o, y, w / 2 + 0.02, more); else p.card(w * 0.2, 0.36, GLASS, side * (w / 2 + 0.02), y, o, { ...more, ry: side * PI / 2 });
    }
  });
  return p;
}
/** The way from the roof garden to the top of a tower. */
const START: V3 = [MID - 0.3, TOP + 1.9, -0.9];
const flight = (i: number, t: number): V3 => {
  const { x, z, h } = CITY[i];
  return [mix(START[0], x, t), mix(START[1], h + 0.9, t) + sin(PI * t) * (2.2 + noise(i, 14) * 1.8), mix(START[2], z, t)];
};
/** Everything we can see through: the glass, the light under the lamps, the evening sky and the threads. */
function clear(home: boolean) {
  const p = pack(), sky = p.part(-12, home ? 9.5 : 10.5, -27);
  p.pool(home ? 16 : 22, home ? "#ffe0a6" : "#ffb458", 0, 0, 0, 0.9, { kind: 2 });
  const panes = range(FLOORS).map((i) => {
    const n = p.part(0, level(i), 0), see = (w: number, h: number, x: number, y: number, z: number, alpha: number, ry = 0) => p.fade(p.card(w, h, GLASS, x, y, z, { ry }), (k) => alpha * (k > 1 ? 1.5 : 0.6));
    see(SHAFT - ROOM.right - 0.1, F - 0.2, (SHAFT + ROOM.right) / 2, 0, 1.03, 0.2); see(2.6, F - 0.2, SHAFT, 0, -0.28, 0.2, PI / 2);
    if (i) see(WIDE, 0.38, MID, 0.02, ROOM.front - 0.03, 0.12);
    // A little light under each lamp, gone at the floor.
    for (const x of SPOTS[i]) p.fade(p.rod(0.21, 0.6, 1.35, LAMP, MID + x, 0.2, 0.5, 14, { kind: 1 }), (k) => (k % 3 === 1 ? 0.34 : 0));
    return n;
  });
  p.now = 0;
  for (const [x, z] of LAMPS) p.pool(1.5, "#ffcf7d", x, BASE + 0.05, z, 0.6, { kind: 2, rx: -PI / 2 });
  p.pool(3, "#ffcf7d", MID, BASE + 0.055, 2.6, 0.35, { kind: 2, rx: -PI / 2 });
  if (!home) CITY.forEach(({ wait }, i) => {
    const N = 16, ps: number[] = [], order: number[] = [];
    for (let k = 0; k <= N; k++) { const [x, y, z] = flight(i, k / N); ps.push(x, y - 0.03, z, x, y + 0.03, z); if (k < N) order.push(k * 2, k * 2 + 2, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 1, k * 2, k * 2 + 3, k * 2 + 2, k * 2, k * 2 + 1, k * 2 + 3); }
    const from = p.put(ps, ps, order, C.gold, 0, 0, 0, { kind: 3 });
    p.fade(from, () => 0.75); p.along(from, (k) => wait * 0.35 + (k >> 1) / N * 0.6);
  });
  return { p, sky, panes };
}
function lift() {
  const p = pack(), { box } = p, w = 1.1, d = 1.16, h = 1.52;
  const cab = p.part(CAB.x, 0, CAB.z);
  box(w, 0.06, d, C.gold, 0, -0.03); box(w, 0.07, d, C.gold, 0, h); box(w - 0.1, h - 0.05, 0.03, GLOW, 0, 0.03, -d / 2 + 0.03, { glow: 0.4 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.055, h, 0.055, C.gold, x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03));
  box(w - 0.12, 0.02, d - 0.12, LAMP, 0, h - 0.03, 0, { glow: 0.8 });
  const doors = [-1, 1].map((s) => { const n = p.part(CAB.x - w / 2, 0.03, CAB.z + s * d / 4); for (const o of [-1, 1]) box(0.025, h - 0.06, 0.04, "#e3c176", 0, 0, o * (d / 4 - 0.03)); for (const y of [0, 0.5, h - 0.1]) box(0.025, 0.04, d / 2 - 0.04, "#e3c176", 0, y); return n; });
  const ropes = p.part(CAB.x, 0, CAB.z); for (const x of [-0.1, 0.1]) box(0.018, 1, 0.018, SHOES, x, 0);
  return { p, put(y: number, open: number, roof: number) {
    p.pose(cab, 0, y); p.pose(ropes, 0, y + h, 0, 1, roof - y - h, 1);
    doors.forEach((n, i) => p.pose(n, 0, y, (i ? 1 : -1) * open * 0.44, 1, 1, mix(1, 0.3, open)));
  } };
}
/** Short strokes along every edge that isn't built yet. */
function outline({ flock, card }: Shop) {
  const x0 = WING, x1 = SHAFT, z0 = ROOM.back, z1 = ROOM.front, list: { a: V3; along: number; storey: number }[] = [];
  const run = (from: number, to: number, n: number, put: (v: number) => V3, along: number, storey: number) => { times(n, (i) => list.push({ a: put(mix(from, to, (i + 0.5) / n)), along, storey })); };
  for (let f = 1; f <= FLOORS; f++) {
    const y = level(f);
    if (f < FLOORS) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [ROOM.left, z1], [ROOM.right, z1]]) run(y, y + F, 6, (v) => [x, v, z], 1, f);
    if (f === 1) continue;
    for (const z of f === FLOORS ? [z0, z1] : [z1]) run(x0, x1, 28, (v) => [v, y, z], 0, f - 1);
    for (const x of [x0, x1]) run(z0, z1, 9, (v) => [x, y, v], 2, f - 1);
  }
  const p = pack(), paint = card(), mesh = flock((p.box(0.2, 0.045, 0.045, WHITE, 0, -0.022), p), list.length, WHITE, paint);
  list.forEach(({ a }, i) => mesh.life.setXYZW(i, 9, a[1] / 13 + (a[0] + 6) * 0.012, 0, 1));
  return { list, mesh, paint };
}

type Way = { eye: V3; at: V3 };
const near = (i: number, x: number, y: number): Way => ({ eye: [MID + x, level(i) + y, 16.4], at: [MID - 0.1, level(i) + 0.98, 0] });
/** The view of each part, one after another. The first shows the whole plan. */
const VIEWS: Way[] = [
  { eye: [9.5, 11.5, 34], at: [-0.1, 6.35, 0] },
  near(0, 2.7, 3), near(1, 1.2, 2.8), near(2, 3.2, 2.6), near(3, 1, 2.7), near(4, 3.3, 2.7), near(5, 1.6, 2.5),
  { eye: [12, 11, 38.5], at: [0, 7.2, -2] }, { eye: [4.5, 9.8, 37], at: [0, 7.3, -2] },
];
/** Where the two who ride with a new floor stand, in front of the pair who go on. */
const SEATS = [-0.24, 0.26];

/** `home` is the building on the home page. It is seen from one spot and goes
    up at an even pace as `p` runs from 0 to 1. */
function ross(home = false): Model {
  const shop = workshop(), { air, sheet, flock } = shop, people = folk(shop), who = people.all;
  const root = group([0, 0, 0]), site = group([0, 0, 0]);
  root.add(site);
  const hues: string[] = [];
  const bits: Bits = { put: (i, x, y, z, s, ry, rx) => scraps.put(i, x, y, z, s, s, s, ry, rx), take: (n, ...colors) => hues.push(...colors.flatMap((c) => Array<string>(n).fill(c))) - n * colors.length };

  const floors = [lobby, together, careers, social, wider, numbers].map((make, i) => {
    const { room, guests, more = [], act } = make({ shop, people, bits }), mesh = sheet(room);
    mesh.position.y = level(i);
    site.add(mesh, ...more);
    // Someone in a wheelchair is always one of the two who ride up first.
    const lead = guests.find((g) => who[g].kind === ROLL), place = (g: number) => (g === lead ? -9 : who[g].x);
    return { room, order: guests.sort((a, b) => place(a) - place(b)), show: [mesh, ...more], act, a: -1, met: -9, here: false };
  });
  const hoist = crane(), cab = lift(), glass = clear(home), plan = outline(shop), tower = sheet(hoist.p);
  site.add(sheet(courtyard()), tower, sheet(cab.p), plan.mesh, sheet(glass.p, true));
  /** What comes last is cut in a quiet moment, or when it is first needed. It would hold up the page. */
  const later = (make: () => Pack) => {
    let made: { p: Pack; mesh: THREE.Mesh } | undefined;
    const get = () => { if (!made) { const p = make(); site.add((made = { p, mesh: sheet(p) }).mesh); made.mesh.visible = false; } return made; };
    (globalThis.requestIdleCallback ?? setTimeout)(get);
    return get;
  };
  let ended = false;
  const garden = later(rooftop), sign = later(brand), city = home ? undefined : later(towers);

  // At the end the courtyard and the roof are full, and leaders set off.
  const row = (n: number, x: number, step: number, z: number) => range(n).map((i): Who => ({ x: x + i * step + noise(i) * 0.3, z, face: noise(i, 4) - 0.5, act: i % 2 ? CHEER : WAVE, kind: i === 4 ? ROLL : STAND }));
  const yard = people.add(...[[-1.75, 3.75], [-0.15, 3.55], [1.5, 3.7], [3.05, 3.6], [-2.05, 5.2], [-0.55, 5], [1.05, 5.05], [2.65, 5]].flatMap(([x, z], k) =>
    ring(x, z, 5, 0.42, (i) => (i === k % 4 && k % 2 ? { kind: ROLL } : i === 2 && k === 2 ? { cane: true } : i === 1 && k === 5 ? { act: SIGN } : {}))), ...row(8, -2.4, 0.86, 2.95));
  const up = people.add(...ring(-2.4, 0.55, 4, 0.4), ...ring(2.35, 0.3, 4, 0.4, (i) => (i === 1 ? { kind: ROLL } : {})), ...row(6, -4.7, 1.7, 1.35));
  const heads = home ? [] : people.add(...CITY.map(({ x, z }, i): Who => ({ x, z, face: -atan2(x, 30), size: 2, act: i % 3 ? CHEER : WAVE, kind: i % 7 === 3 ? ROLL : STAND, cane: i === 12 })));
  const pair = people.add(one(0.2, -0.26, 0.3 - PI / 2, C.teal, undefined, ROLL), one(-0.3, -0.34, -0.7, C.navy));

  // Paper: a puff around the mark, leaves that let go of the oak, and planes.
  const puff = bits.take(14, C.teal, C.navy, C.gold, CORAL, C.mint), leaves = bits.take(3, GRASS, "#c5b45c", C.gold);
  const scrap = pack(); scrap.box(0.11, 0.012, 0.07, WHITE, 0, 0, 0, { glow: 0.12 });
  const scraps = flock(scrap, hues.length, (i) => hues[i]);
  const dart = pack();
  for (const [x, y] of [[0.2, 0.05], [-0.2, 0.05], [0, -0.09]]) dart.put([0, 0, 0.3, 0, 0, -0.2, x, y, -0.22], range(9).map((k) => (k % 3 === (x ? 1 : 0) ? 1 : 0)), [0, 1, 2, 0, 2, 1], WHITE, 0, 0, 0, { glow: 0.13 });
  const planes = flock(dart, CITY.length, (i) => (i % 3 ? WHITE : C.gold));
  site.add(...people.make(), scraps, planes);

  const gold = new THREE.Color(C.gold), blue = new THREE.Color(BLUE), picks = [1, 0, 0, 1, 0, 0];
  const spot = (id: number, y: number, h: number) => people.put(id, who[id].x, y, who[id].z, who[id].face, h);
  /** From inside the elevator to someone's place, turning the corner at the door. */
  const walk = (id: number, y: number, t: number, seat: number) => {
    const w = who[id], out = ROOM.right - 0.12, a = clamp(t / 0.22), b = ease((t - 0.22) / 0.78), c = 1 - b, bend = mix(out, w.x, 0.8), side = CAB.z + 0.1;
    let x = mix(CAB.x + (SEATS[seat] ?? 0), out, a), z = side + 0.16 * (1 - a), face = -PI / 2;
    if (b) {
      const to = atan2(c * (bend - out) + b * (w.x - bend), b * (w.z - side)), turn = (w.face ?? 0) - to;
      x = c * c * out + 2 * b * c * bend + b * b * w.x; z = mix(side, w.z, b * b);
      face = to + atan2(sin(turn), cos(turn)) * ease(b, 0.6, 1);
    }
    people.put(id, x, y + (w.kind || t >= 1 ? 0 : abs(sin(t * 22)) * 0.03), z, face, seat < 2 ? 1 : ease(t, 0, 0.16));
  };

  let before = -1, drawn = -1, count = 0;
  const blend = (a: V3, b: V3, s: number) => a.map((v, n) => mix(v, b[n], s)) as V3;
  const look = (p: number): View => {
    if (home) return { eye: [mix(14, 8.5, ease(p)), mix(8.4, 9.8, ease(p)), 38], at: [-0.2, 6.9, 0.6] };
    // The view rests on each floor before it moves on.
    const u = p * 7, k = clamp(u - 0.5, 0, FLOORS), n = floor(k), way = ease(u, 0, 0.42) + n + ease(k - n, 0.2, 0.76) + ease(u, 6.2, 7), i = min(7, floor(way)), t = way - i;
    const eye = blend(VIEWS[i].eye, VIEWS[i + 1].eye, t), at = blend(VIEWS[i].at, VIEWS[i + 1].at, t);
    // Step back a little on the way up, so the new floor can be seen arriving.
    if (i < 7) eye[2] += sin(t * PI) * 3;
    eye[0] += sin(u * PI * 2) * 0.35;
    // On a phone the picture is small and there is room at its sides.
    return { eye: blend(at, eye, innerWidth < 768 ? 0.82 : 1), at };
  };

  return {
    root, views: [look(0), look(1)], look, alive: true,
    update({ p, time, pick }) {
      const u = home ? (p < 0.72 ? mix(0.3, 5.85, p / 0.72) : mix(5.85, 6.95, (p - 0.72) / 0.28)) : p * 7, moved = u !== drawn;
      const dt = before < 0 || time === before ? 9 : min(0.1, abs(time - before));
      drawn = u; before = time;
      // The old choice packs up quickly while the new one starts.
      picks.forEach((v, i) => { picks[i] = clamp(v + ([pick % 3, floor(pick / 3) % 3][floor(i / 3)] === i % 3 ? dt / 1.9 : dt / -0.3)); });

      const slow = home ? 1.5 : 1, start = home ? 0.62 : 0.42;
      const arrival = (i: number) => (i < 1 ? 1 : i === FLOORS ? clamp((u - 5.5) / 0.6) : clamp((u - i + start) / (home ? 1.12 : 0.84)));
      const dusk = ease(u, 5.7, 6.4), eye = home ? 0 : look(p).at[1], still = u < 5.55 && !home;
      air.time.value = time; air.dusk.value = dusk; air.wire.value = clamp((u - 3.12) / 0.3 / slow);

      let height = level(1) + 3, load = 0, hookUp = 0, hookAt = 0;
      floors.forEach((f, i) => {
        const a = arrival(i), v = u - i, n = f.order.length;
        // Floors far below the picture aren't drawn.
        const here = a > 0.002 && (!still || level(i + 1) > eye - 7.6), met = here ? v : -9, on = here ? 1 : 0;
        f.show.forEach((o) => { o.visible = here; });
        glass.p.pose(glass.panes[i], 0, 0, 0, on, on * ease(a, 0.2, 0.7), on);
        if (here && a !== f.a) erect(f.room, f.a = a, i);
        air.lamps.value[i] = (i ? ease(a, 0.68, 0.84) : 1) * (0.2 + 0.75 * dusk);
        if (met !== f.met && min(met, f.met) < 1.2 * slow) f.order.forEach((id, j) => {
          const rides = i > 0 && j < 2, t = i ? clamp((v - 0.05 - (j / n) * 0.2 * slow) / (0.24 * slow)) : 1;
          if (here && t > 0) walk(id, level(i) + 0.03, t, rides ? j : 9);
          else if (here && rides && v > -0.5) people.put(id, CAB.x + SEATS[j], level(i - 1 + ease(v, -0.34, 0)) + 0.06, CAB.z + 0.26, -PI / 2, ease(v, -0.46, -0.38));
          else people.put(id);
        });
        f.met = met;
        if (here || f.here) f.act?.({ u, v: here ? v / slow : -1, time, picks, here });
        f.here = here;
        if (!i) return;
        const w = ease(a, 0.12, 0.2) * (1 - ease(a, 0.68, 0.84));
        height += F * ease(a, 0, 0.18); hookUp += w; hookAt += w * (level(i + 1) + 2.9 - 1.9 * ease(a, 0.38, 0.64)); load += ease(a, 0.2, 0.36) * (1 - ease(a, 0.64, 0.7));
      });

      // The roof, its garden and the mark, which comes last.
      const a = arrival(FLOORS), set = ease(u, 6.12, 6.52), w = ease(a, 0.05, 0.12) * (1 - ease(a, 0.7, 0.9)), drop = 1.9 - 1.9 * ease(a, 0.25, 0.7);
      hookUp += w; hookAt += w * (TOP + 1 + drop); load += ease(a, 0.05, 0.25) * (1 - ease(a, 0.7, 0.76));
      planes.visible = u > 6.42;
      const end = u > 5.45;
      if (moved && (end || ended)) {
        const open = ease(a, 0.02, 0.24), roof = garden(), top = sign();
        roof.mesh.visible = a > 0.002; top.mesh.visible = set > 0.002;
        roof.p.pose(1, 0, drop, 0, open, 1, open);
        for (let k = GARDEN; k < roof.p.homes.length; k++) roof.p.pose(k, 0, 0, 0, spring(u, 5.9 + k * 0.03, 6.1 + k * 0.03));
        // Down on two threads, then a soft bounce and a puff of paper.
        const rung = clamp((u - 6.5) / 0.28), bounce = sin(rung * 13) * (1 - rung) ** 2 * 0.05, high = 7 - set * 7, off = ease(u, 6.56, 6.76), q = clamp((u - 6.5) / 0.4);
        top.p.pose(PLINTH, 0, 0, 0, ease(u, 6.05, 6.2));
        top.p.pose(EMBLEM, 0, high, 0, 1 + bounce, 1 - bounce * 1.4, 1 + bounce, 0.18 + high * 0.07);
        top.p.pose(THREADS, 0, high + off * 12, 0, off < 1 ? 1 : 0, undefined, undefined, 0.18 + high * 0.07);
        times(70, (k) => {
          const t = noise(k, 2) * 6.28, r = (0.5 + noise(k, 3)) * 2.6 * (1 - (1 - q) ** 2.4);
          bits.put(puff + k, MID - 0.3 + cos(t) * r * 1.2, TOP + 0.13 + (3.2 + noise(k, 5) * 10) * q * (1 - q) * (1 - q * 0.3), clamp(sin(t) * r - 0.1, -1.6, 1.62), q && 1 + noise(k, 7) * 0.9, k + q * 6, (1 - q) * 9 * noise(k, 8));
        });
        up.forEach((id, k) => spot(id, TOP + 0.07, spring(u, 6.2 + k * 0.02, 6.32 + k * 0.02)));
        if (city) {
          const { p, mesh } = city();
          mesh.visible = u > 5.6;
          CITY.forEach(({ h, wait }, k) => { p.pose(k + 1, 0, 0, 0, 1, ease(u, 5.75 + wait * 0.35, 6.3 + wait * 0.35), 1); spot(heads[k], h + 0.1, spring(u, 6.62 + wait * 0.16, 6.74 + wait * 0.16)); });
        }
        glass.p.pose(glass.sky, 0, 5 - dusk * 5, 0, dusk, dusk * 0.55);
        air.thread.value = ease(u, 6.42, 6.86);
      }
      ended = end;
      if (moved) {
        yard.forEach((id, k) => spot(id, BASE, spring(home ? (u - 2.2) / 4 : (u - 5.75) / 0.7, noise(k, 12) * 0.8, noise(k, 12) * 0.8 + (home ? 0.09 : 0.2))));
        // Dashes go as the pieces arrive. On the home page they are drawn first.
        plan.paint.color.lerpColors(gold, blue, home ? 1 : ease(u, 1.5, 2));
        plan.list.forEach(({ a: [x, h, z], along, storey }, i) => {
          const t = min(clamp(1.25 - arrival(storey) * 3.4), home ? clamp((u - 0.3) * 6 - (h - 2) / 11) : 1);
          plan.mesh.put(i, x, h, z, t, t, t, along === 2 ? PI / 2 : 0, 0, along === 1 ? PI / 2 : 0);
        });
      }

      // The crane swings away while it waits, and folds down behind the building when it is done.
      const gone = ease(u, 6.02, 6.3), idle = 1 - clamp(hookUp);
      hoist.put(height * (1 - gone), idle * (0.34 + sin(time * 0.3) * 0.03) + gone * 1.7 - 0.52, 6.49 - idle * 1.6, mix(height - hookAt / (hookUp || 1), 1, idle), load, 1 - ease(gone, 0.8, 1));
      tower.visible = gone < 1;

      // The elevator: up with each new floor, then on its own round, up and down with a stop at every floor.
      let ride = 0, open = 0;
      for (let i = 1; i < FLOORS; i++) { ride += ease(u - i, -0.34, 0); open += ease(u - i, 0, 0.06) * (1 - ease(u - i, home ? 0.5 : 0.58, home ? 0.6 : 0.66)); }
      const own = ease(u, 6.2, 6.8), m = time / 3.4, t = m % 1, stop = (k: number) => abs(5 - floor(k) % 10), y = level(mix(ride, mix(stop(m), stop(m + 1), ease(t, 0.62, 1)), own));
      cab.put(y, own === 1 ? ease(t, 0.02, 0.12) * (1 - ease(t, 0.46, 0.58)) : open * (1 - own), level(clamp(floor(u + start + 0.6), 1, FLOORS)) - 0.2);
      air.lift.value = (y - BASE) / F;
      const both = ease(u, 0.56, 0.64) * (still && u > 5 ? 1 - ease(picks[4], 0, 0.3) * ease(u, 5, 5.05) : 1);
      if (both || count) pair.forEach((id) => people.put(id, CAB.x + who[id].x, y + 0.06, CAB.z + who[id].z, who[id].face, both));
      count = both;

      // Leaves fall from the oak now and then, and planes set off for the towers.
      times(9, (k) => { const t = (time * 0.055 + k / 9) % 1, fall = clamp(t / 0.72); bits.put(leaves + k, noise(k, 2) * 2.4 - 6.9 + sin(fall * 9 + k) * 0.35 + fall * 0.7, mix(2.9, 0.33, fall), 4.6 + noise(k, 3) * 1.3, sin(PI * t) ** 0.3, k + fall * 5, sin(fall * 11) * (fall < 1 ? 0.9 : 0)); });
      if (planes.visible) CITY.forEach(({ wait }, k) => {
        const t = (wait + time * 0.05) % 1, [x, h, z] = flight(k, t), [a, b, c] = flight(k, t + 0.02), s = sin(PI * t) ** 0.4 * 1.9 * ease(u, 6.42, 6.7);
        planes.put(k, x, h, z, s, s, s, atan2(a - x, c - z), -atan2(b - h, hypot(a - x, c - z)));
      });
    },
  };
}
export const models: Models = { world: () => ross(), home: () => ross(true) };
