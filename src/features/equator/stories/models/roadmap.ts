import * as THREE from "three";
import { PICKS } from "../picks";
import { C, clamp, crowdShapes, ease, enter, glows, group, mix, noise, paint, poses, pushing, range, wood, type Model, type Models, type Pose, type V3, type View } from "./kit";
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
const LEFT = -2.5, RIGHT = 3.6, BACK = -1.75, FRONT = 1.75;
const WIDE = RIGHT - LEFT, MID = (LEFT + RIGHT) / 2, DEEP = FRONT - BACK;
const WING = -6.1, SHAFT = 5;
/** Where the elevator runs. */
const CAB = { x: 4.3, z: 0.3 };
const TERRA = "#c9673f", BAKED = "#7c371d", STEEL = "#5e7c8c", OAK = "#c79a63", WALNUT = "#8a5b2c", STONE = "#e6d8b8", GRASS = "#8fae62", LEAF = "#2f756c", CORAL = "#e58a63", LAMP = "#ffe6b0", GLOW = "#ffdc92", WHITE = "#ffffff", GLASS = "#cde6eb", BLUE = "#2f5d7d", BARK = "#6d4524";
const times = (n: number, draw: (i: number) => void) => { for (let i = 0; i < n; i++) draw(i); };
/** Starts fast, goes a little too far and settles. */
const spring = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.4 * t ** 3 + 1.4 * t * t; };

/* ---- Paper. A whole storey is one mesh, and so is everyone on it. Each corner
   of a storey knows which piece it belongs to, and `poses` holds where every
   piece is, so furniture can pop up without a draw call of its own. People bend
   at the joints in the same way: `bend` turns arms, legs and heads. ---- */
const PARTS = 42;
const VERTEX = /* glsl */ `
attribute vec4 tint,info;
uniform float time;
varying vec4 vTint;varying vec3 vAt;varying vec2 vKind;
#ifdef USE_INSTANCING
attribute vec4 wear,armL,armR,move,lean,life;
vec3 dye(float c){vec3 v=floor(mod(vec3(c/65536.,c/256.,c),256.))/255.;return v*v;}
void spin(inout vec2 v,float a){v=vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));}
void bend(inout vec3 p,float w){
  int b=int(info.x+.5),l=int(info.w+.5);
  float hair=mod(life.y,8.),f=life.x*6.28,turns=life.w*6.2832,q=sin(turns),gait=lean.w,rides=step(2.5,gait),sit=(1.-rides)*max(gait-1.,0.),go=rides>.5?gait-3.:min(gait,2.-gait);
  if(l==1?hair>3.5:l==2?abs(hair-1.5)>1.:l==3||l==4?abs(hair-float(l))>.1:l==5&&life.y<7.5)p=vec3(0.,1.2,0.)*w;
  if(l==2&&hair>1.5)p.y+=(p.y-1.235*w)*.55;
  if(b==0)return;
  float s=b==3||b==5?1.:-1.;
  vec3 o=vec3(0.,.33,0.)*w;
  if(b>4){
    if(position.y<.33){p-=o;spin(p.yz,mix(go*(.12+.95*max(0.,s*sin(turns+1.75))),1.5,sit));p+=o;}
    o.y=.6*w;p-=o;spin(p.yz,-mix(s*q*.5*go,1.5,sit));p+=o;
  }else{
    if(b>2){
      vec4 a=b==3?armL:armR;
      if(b==3||move.w>0.)a.xyz+=move.xyz*sin(time*abs(move.w)+f+s*1.2);
      if(b==3||life.y<7.5)a=mix(a,rides>.5?vec4(.12+q*.5,.34,.72-q*.42+max(0.,-cos(turns))*.25,.25):vec4(.05-s*q*.5,.12,.5,0.),go);
      o=vec3(s*.178,.775,0.)*w;
      if(position.y<.775){p-=o;spin(p.yz,-a.z);spin(p.zx,-s*a.w);p+=o;}
      o.y=.985*w;p-=o;spin(p.yz,-a.x);spin(p.xy,s*a.y);p+=o;
    }
    if(b==2){o.y=1.06*w;p-=o;spin(p.zx,lean.z+.14*sin(time*.5+f));spin(p.yz,lean.y+.04*sin(time*.8+f*2.));p+=o;}
    o=vec3(0.,.6,0.)*w;p-=o;spin(p.yz,lean.x+mix(.05,.1+q*.09,rides)*go);spin(p.xy,.014*sin(time*.9+f));p+=o;
  }
  p.y-=w*mix(mix((1.-abs(cos(turns)))*.035*go,.25,sit),.115,rides);
}
#else
uniform vec4 poses[${PARTS * 3}];
void bend(inout vec3 p,float w){
  int k=int(info.x+.5)*3;vec4 q=vec4(p,w);
  p=vec3(dot(poses[k],q),dot(poses[k+1],q),dot(poses[k+2],q));
}
#endif
`;
const POINT = /* glsl */ `
vec3 transformed=position;bend(transformed,1.);
vTint=vec4(tint.rgb*tint.rgb,tint.a);vKind=vec2(info.y,info.z/255.);
#ifdef USE_INSTANCING
  int role=int(info.z+.5);
  if(role<4)vTint.rgb*=dye(role==0?wear.x:role==1?wear.y:role==2?wear.z:wear.w);
  if(life.y>90.)vTint.a=.3+.7*pow(.5+.5*sin(time*.7-life.x*6.28),5.);
  vAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
  vAt=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
`;
/* Kinds of paint: 1 warms up in the evening, 2 keeps its own color, 3 is for
   the string lights. On clear paper, 1 is lamplight and 2 is the evening
   sky. */
const LIGHT = /* glsl */ `
varying vec4 vTint;varying vec3 vAt;varying vec2 vKind;
uniform float time,dusk,wire,lamps[8];
`;
const COLOR = /* glsl */ `
int kind=int(vKind.x+.5);
float on=0.,storey=(vAt.y-.18)/${F},own=vTint.a;
diffuseColor.rgb*=vTint.rgb;
#ifdef LAMBERT
  on=kind==1?smoothstep(vKind.y,vKind.y+.25,dusk):kind==3?smoothstep(vKind.y,vKind.y+.04,wire)*(.86+.14*sin(time*1.7+vKind.y*90.)):0.;
#else
  diffuseColor.a=own*(kind==1?lamps[int(clamp(storey,0.,7.))]:kind==2?dusk:1.);
#endif
`;
const FINISH = /* glsl */ `
#ifdef LAMBERT
  if(vAt.x>-2.51&&vAt.x<5.02&&abs(vAt.z)<1.83&&storey>0.&&storey<7.){
    vec2 q=vec2(fract(storey)*1.95-1.5,vAt.z*.5);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.78,.5)*lamps[int(storey)]*(.82+.18*cos(vAt.x*5.))/(1.+dot(q,q)*1.3);
  }
  outgoingLight=mix(outgoingLight+diffuseColor.rgb*own,mix(vec3(.95,.5,.12),vec3(1.,.76,.34),fract(vKind.y*7.3))+diffuseColor.rgb*.08,on*.94);
  if(kind==2)outgoingLight=diffuseColor.rgb*(.72+.34*max(0.,dot(inverseTransformDirection(normal,viewMatrix),vec3(-.42,.4,.81))));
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
/** A color as one number, for `dye` above. */
const dyed = (hex: string) => tone(hex).reduce((n, v) => n * 256 + Math.round(v), 0);
const M = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Euler();
/** Scale, then turn, then move. */
const placed = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number, rx: number, rz: number) =>
  M.makeRotationFromEuler(E.set(rx, ry, rz, "YXZ")).scale(V.set(sx, sy, sz)).setPosition(x, y, z);
/** The triangles of a box with cut edges, sides first. Its 24 corners are the letters: three meet at each of
    its eight points, one for each side. */
const BOX = [..."0i60ci39l3lf1gd14g7jm7ma2b528behnenk1541257ab7b8dghdhejnmjkn268206ekieic5b9593hlnhfl0dc01d3fg3g46ij6j79ml9am0213456789bacdefhgikjlmn"].map((v) => parseInt(v, 36));
const FLAT = BOX.slice(0, 36), BALL = new THREE.SphereGeometry(1, 9, 7), EYE = new THREE.SphereGeometry(0.02, 5, 3);
const sides = new Float32Array(72), unit = new Float32Array(72);
for (let i = 0; i < 72; i++) { const v = i / 3 | 0, k = i % 3, s = (v / 3 >> k & 1) * 2 - 1; unit[i] = k === 1 ? max(s, 0) : s / 2; if (v % 3 === k) sides[i] = s; }

type More = { r?: number; low?: number; glow?: number; kind?: number; wait?: number; vary?: number; ry?: number; rx?: number; rz?: number };
type List = ArrayLike<number>;
/** The most corners in one mesh. */
const MOST = 2e4;
/** Collects pieces of card. `part` starts a new one that can move, from its own corner. */
function pack() {
  let n = 0;
  const pos = new Float32Array(MOST * 3), nor = new Float32Array(MOST * 3), tint = new Uint8Array(MOST * 4), info = new Uint8Array(MOST * 4);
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
      const h = homes[k];
      poses.set(placed(h[0] + x, h[1] + y, h[2] + z, max(sx, 1e-4), max(sy, 1e-4), max(sz, 1e-4), ry, rx, rz).transpose().elements.slice(0, 12), k * 12);
    },
    put(ps: List, ns: List, order: List, color: string, x = 0, y = 0, z = 0, { low = 0, glow = 0, kind = 0, wait = 0, vary = 0, ry = 0, rx = 0, rz = 0 }: More = {}, tall = 1, sx = 1, sy = 1, sz = 1, r = 0) {
      const from = n, c = tone(color), shade = 1 - noise(n, 7) * vary, many = ps.length / 3;
      placed(x, y, z, 1, 1, 1, ry, rx, rz);
      for (let i = 0; i < many; i++, n++) {
        const o = i * 3, q = n * 4, u = ns[o], v = ns[o + 1], w = ns[o + 2], h = ps[o + 1] * sy + v * r + r, k = shade * (1 - low * (1 - clamp(h / tall)));
        V.set(ps[o] * sx + u * r, h, ps[o + 2] * sz + w * r).applyMatrix4(M).toArray(pos, n * 3); V.set(u, v, w).transformDirection(M).toArray(nor, n * 3);
        c.forEach((v, j) => { tint[q + j] = v * k; }); tint[q + 3] = glow * 255;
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
    rod: (top: number, foot: number, h: number, color: string, x = 0, y = 0, z = 0, sides = 10, more: More = {}) => me.shape(new THREE.CylinderGeometry(top, foot, h, sides).translate(0, h / 2, 0), color, x, y, z, more, h),
    ball: (rx: number, color: string, x = 0, y = 0, z = 0, more: More = {}, ry = rx, rz = rx) => me.shape(BALL, color, x, y, z, more, ry, rx, ry, rz),
    /** One flat side, for windows on far towers. */
    card: (w: number, h: number, color: string, x: number, y: number, z: number, more: More = {}) => me.put([-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], color, x, y, z, more),
    /** A folded leaf, facing up. */
    leaf: (s: number, color: string, x: number, y: number, z: number, more: More) => me.put([0, 0, -s, s * 0.6, s * 0.16, 0, 0, 0, s, -s * 0.6, s * 0.16, 0], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2], color, x, y, z, more, 0.01),
    shape(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, more: More = {}, tall = 1, sx = 1, sy = 1, sz = 1) {
      const { position, normal } = g.attributes;
      return me.put(position.array, normal.array, g.index?.array ?? range(position.count), color, x, y, z, more, tall, sx, sy, sz);
    },
    /** Fades the corners written since `from`. */
    fade(from: number, alpha: (i: number) => number) { for (let i = from; i < n; i++) tint[i * 4 + 3] = alpha(i - from) * 255; },
    /** Splits the last shape into limbs, and adds it once more with fewer corners, for shadows and far away. Corners closer than `cell` become one. */
    limbs(from: number, what: (i: number) => [bone: number, role: number, color?: string], cell: number) {
      for (let i = from; i < n; i++) { const [bone, role, color] = what(i - from); info[i * 4] = bone; info[i * 4 + 2] = role; if (role > 3 && color) tint.set(tone(color), i * 4); }
      const first = new Map<number, number>(), near = thin.slice(thin.findIndex((i) => i >= from)).map((i) => {
        const key = [0, 1, 2].reduce((k, a) => k * 128 + Math.round(pos[i * 3 + a] / cell) + 64, info[i * 4]);
        return first.get(key) ?? (first.set(key, i), i);
      });
      for (let i = 0; i < near.length; i += 3) { const [a, b, c] = near.slice(i, i + 3); if (a !== b && b !== c && c !== a) solid.push(a, b, c); }
    },
    shapeOf() {
      const g = new THREE.BufferGeometry(), order = new Uint16Array([...solid, ...thin]);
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

const ALL = new THREE.Box3(new THREE.Vector3(-9, 0, -4), new THREE.Vector3(9, 16, 7));
/** The paint of one model, with its own time of day. */
function workshop() {
  const air = { time: { value: 0 }, dusk: { value: 0 }, wire: { value: 0 }, lamps: { value: new Float32Array(8) } };
  const dress = <T extends THREE.Material>(m: T, poses?: Float32Array) => {
    const paper = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      paper.call(m, s, r);
      Object.assign(s.uniforms, air, { poses: { value: poses } });
      s.vertexShader = VERTEX + s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; bend(objectNormal, 0.);").replace("#include <begin_vertex>", POINT);
      s.fragmentShader = LIGHT + s.fragmentShader.replace("#include <color_fragment>", COLOR).replace("#include <opaque_fragment>", FINISH);
    };
    return m;
  };
  const card = (poses?: Float32Array) => dress(paint(WHITE), poses), depth = (poses?: Float32Array) => dress(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), poses);
  const crowded = card(), shade = depth();
  /** Draws one part of the corners, and only what is solid for the shadows. */
  const cast = <T extends THREE.Mesh>(mesh: T, solid: number, n: number, from = 0) => {
    const g = mesh.geometry;
    // Nobody has to measure these.
    g.boundingBox = ALL; mesh.frustumCulled = false;
    g.setDrawRange(from, n);
    mesh.onBeforeShadow = () => g.setDrawRange(0, solid);
    mesh.onAfterShadow = () => g.setDrawRange(from, n);
    return Object.assign(mesh, { part(a: number, b: number) { g.setDrawRange(from = a, n = b); } });
  };
  /** Many copies of one shape, each with its own place and up to four colors. */
  const copies = (g: THREE.BufferGeometry, n: number, solid: number, all: number, material = crowded) => {
    const mesh = cast(new THREE.InstancedMesh(g, material, n), solid, all), at = mesh.instanceMatrix.array;
    mesh.boundingBox = ALL; mesh.customDepthMaterial = shade;
    const own = (name: string) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(name, b); return b; };
    const me = Object.assign(mesh, {
      own, wear: own("wear"), life: own("life"),
      put(i: number, x = 0, y = 0, z = 0, sx = 0, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
        placed(x, y, z, sx, sy, sz, ry, rx, rz).toArray(at, i * 16);
        mesh.instanceMatrix.needsUpdate = true;
      },
    });
    times(n, (i) => me.put(i));
    return me;
  };
  return {
    air, card, copies,
    /** One mesh of everything in a pack. */
    sheet(p: Pack, clear = false) {
      const { g, solid, all } = p.shapeOf(), mesh = cast(new THREE.Mesh(g, clear ? dress(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), p.poses) : card(p.poses)), solid, all);
      mesh.castShadow = !clear && solid > 0; mesh.receiveShadow = !clear;
      mesh.customDepthMaterial = depth(p.poses);
      return Object.assign(mesh, { p });
    },
    /** Copies of a small thing in one color each. */
    flock(p: Pack, n: number, color: (i: number) => string, material = crowded) {
      const { g, solid, all } = p.shapeOf(), mesh = copies(g, n, solid, all, material);
      times(n, (i) => { mesh.wear.setX(i, dyed(color(i))); });
      return mesh;
    },
  };
}
type Shop = ReturnType<typeof workshop>;

/* ---- People. They are the kit's figures, so they look like everyone else on
   the site. Each arm, leg and head can turn by itself, and one shape has every
   kind of hair, of which only one shows. Everyone faces +z before they turn. ---- */
const TALL = 0.74, STRIDE = 1.1 * TALL;
/** How someone gets around, as `lean.w` in `bend` knows it. */
const STAND = 0, SIT = 2, ROLL = 3;
/** What a corner of a figure belongs to. Right arms and legs are one more. */
const TORSO = 1, HEAD = 2, ARM = 3, LEG = 5;
const SHOES = "#26323d";
type Shapes = ReturnType<typeof crowdShapes>;
const kit: Record<string, Shapes> = {}, figures: ReturnType<Pack["shapeOf"]>[] = [];
const standing = (hair: "short" | "bob" | "bun" | "wrap", out = 0) => crowdShapes("stand", { hair, pose: { armL: [0, out], armR: [0, out] } });
function figure(rides: boolean) {
  const p = pack(), { short, spread, ride } = kit;
  p.air = true;
  /** Takes in a shape. `what` says the bone, the color it takes (0 clothes, 1 skin, 2 hair, 3 legs, 4 its own) and that color. */
  const take = (g: THREE.BufferGeometry, look: number, cell: number, what: (x: number, y: number, z: number, i: number) => [number, number, string?], skip = 0, ry = 0) => {
    const { position: { array: at }, normal } = g.attributes;
    p.side = look;
    p.limbs(p.put(at, normal.array, g.index!.array.filter((i) => i >= skip), WHITE, 0, 0, 0, { low: 0.16, ry }, 0.75), (i) => what(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], i), cell);
  };
  const side = (x: number, bone: number) => (x > 0 ? bone : bone + 1), was = short.top.attributes.position, now = spread.top.attributes.position;
  // What moved when the arms went out is an arm.
  take(short.top, 0, 0.12, (x, _y, _z, i) => [abs(was.getX(i) - now.getX(i)) + abs(was.getY(i) - now.getY(i)) > 1e-4 ? side(x, ARM) : TORSO, 0]);
  take(short.skin, 0, 0.085, (x, y) => [y > 1.1 ? HEAD : y > 1 ? TORSO : side(x, ARM), 1]);
  const mop = short.hair.attributes.position.count;
  [short, kit.bob, kit.bun, kit.wrap].forEach(({ hair }, k) => take(hair, k + 1, 0.12, (_x, y) => [k > 2 && y < 1.13 ? TORSO : HEAD, 2], k % 3 ? mop : 0));
  if (rides) {
    take(ride.legs, 0, 0.1, (_x, y) => [0, y < 0.2 ? 4 : 3, SHOES], 0, -PI / 2);
    take(ride.chair!, 0, 0.05, (x, y, z) => [0, 4, abs(z) > 0.24 && hypot(x, y - 0.36) > 0.3 ? SHOES : BLUE], 0, -PI / 2);
  } else take(short.legs, 0, 0.09, (x, y) => [side(x, LEG), y < 0.09 ? 4 : 3, SHOES]);
  p.side = 0;
  for (const x of [-0.052, 0.052]) p.limbs(p.shape(EYE, "#1c1714", x, 1.232, 0.143), () => [HEAD, 4], 1);
  // A white cane goes from the right hand to the ground ahead.
  p.side = 5;
  p.limbs(p.rod(0.02, 0.016, 0.97, WHITE, -0.19, 0, 0.86, 5, { rx: -0.69, glow: 0.15 }), () => [0, 4], 0.03);
  p.limbs(p.box(0.045, 0.12, 0.045, TERRA, -0.19, 0.03, 0.835, { rx: -0.69, r: 0 }), () => [0, 4], 0.03);
  return p.shapeOf();
}
/** All figures, in a few quick steps, once for both models. */
const cutFigures = [
  ...(["short", "bob", "bun", "wrap"] as const).map((h) => () => { kit[h] ??= standing(h); }),
  () => { kit.spread ??= standing("short", 1); }, () => { kit.ride ??= crowdShapes("ride"); },
  ...[0, 1].map((i) => () => { figures[i] ??= figure(i > 0); }),
];

const COATS = [C.navy, C.teal, C.gold, C.pine, C.olive, BLUE, C.mint, C.gold, C.teal, TERRA, "#efe9da", "#7d9fae"];
const HAIR = ["#1c1714", "#3b2416", C.deep, BARK, "#1c1714", WALNUT, "#93402a", "#a9b0b2"];
const DARK = [C.deep, BLUE, "#3f3a2c", C.navy], PALE = ["#8a7a5c", STEEL, "#7d9fae"];
type Act = "calm" | "talk" | "wave" | "sign" | "dance" | "busy" | "cheer";
/** How the arms are held, then how far they swing forward, out and at the elbow, and how fast. Below 0 only the left one moves. */
const ACTS: Record<Act, [Pose, number[]]> = {
  calm: [poses.stand, [0.03, 0.02, 0.06, 0.9]], talk: [poses.talk, [0.16, 0.07, 0.3, 2.1]], wave: [poses.wave, [0, 0.2, 0.32, -4.6]],
  sign: [{ armL: [0.95, 0.2, 1.5, 0.4], armR: [1.15, 0.25, 1.3, 0.4], head: [0.05] }, [0.24, 0.14, 0.42, 3.9]],
  dance: [{ armL: [0.5, 1.25, 1.1, -0.9], armR: [0.5, 1.25, 1.1, -0.9] }, [0.3, 0.4, 0.4, 2.6]], busy: [{ armL: [0.75, 0.1, 0.85, 0.35], armR: [0.65, 0.1, 0.95, 0.35], head: [0.22] }, [0.08, 0.03, 0.16, 2.4]],
  cheer: [{ armL: [0.15, 2.5, 0.3, -1.3], armR: [0.15, 2.5, 0.3, -1.3], head: [-0.12] }, [0.05, 0.16, 0.24, 4]],
};
const RESTING = [poses.stand, poses.relaxed, poses.hips, poses.stand, poses.crossed];
type Who = { x: number; z: number; y?: number; face?: number; kind?: number; coat?: string; legs?: string; act?: Act; cane?: boolean; size?: number };
const one = (x: number, z: number, face?: number, coat?: string, act?: Act, kind?: number, cane?: boolean): Who => ({ x, z, face, coat, act, kind, cane });
/** The people of one place: those on foot or seated are one drawing and those who use wheelchairs another. */
function crowd({ copies }: Shop, who: Who[], seed: number) {
  const pick = <T>(i: number, k: number, from: T[]) => from[floor(noise(i + seed, k) * from.length)];
  const slots: [ReturnType<Shop["copies"]>, THREE.BufferAttribute, number][] = [], detail: ((small: boolean) => void)[] = [];
  const show = [false, true].flatMap((rides) => {
    const ids = range(who.length).filter((i) => (who[i].kind === ROLL) === rides), { g: whole, solid, all } = figures[+rides];
    if (!ids.length) return [];
    const g = new THREE.BufferGeometry();
    // They share their corners and only differ in what each person has.
    for (const name in whole.attributes) g.setAttribute(name, whole.attributes[name]);
    g.setIndex(whole.index);
    const mesh = copies(g, ids.length, solid, all), [armL, armR, move, lean] = ["armL", "armR", "move", "lean"].map(mesh.own);
    mesh.castShadow = mesh.receiveShadow = true;
    ids.forEach((i, j) => {
      const { kind = STAND, act = "calm", coat = pick(i, 3, COATS), cane } = who[i], [r, g, b] = tone(coat), hair = pick(i, 21, [0, 0, 0, 1, 1, 2, 3, 3, 4]);
      const [usual, swing] = ACTS[act], pose: Pose = act !== "calm" ? usual : kind === ROLL ? pushing(0, 0) : kind ? poses.sit : pick(i, 5, RESTING);
      const { armL: l, armR: m, head = [] } = pose as Pose;
      slots[i] = [mesh, lean, j];
      mesh.wear.setXYZW(j, ...[coat, wood(i + seed), hair > 3 ? pick(i, 23, COATS) : pick(i, 9, HAIR), who[i].legs ?? pick(i, 6, r + g + b < 300 ? PALE : DARK)].map(dyed) as [number, number, number, number]);
      mesh.life.setXYZW(j, noise(i + seed, 31), hair + (cane ? 8 : 0), 0, 0);
      armL.set(l!, j * 4); armR.set(cane ? [0.5, 0.06, 0.5] : m!, j * 4); move.set(cane ? [...swing.slice(0, 3), -1] : swing, j * 4);
      lean.setXYZW(j, 0, head[0] ?? 0, (noise(i, 12) - 0.5) * 0.3, kind);
    });
    detail.push((small) => (small ? mesh.part(0, solid) : mesh.part(solid, all)));
    return [mesh];
  });
  return {
    who, show,
    put(i: number, x = 0, y = 0, z = 0, face = 0, h = 0) { const [mesh, , j] = slots[i], s = h * TALL * (who[i].size ?? 1); mesh.put(j, x, y, z, s, s, s, face); },
    /** Walks or rolls on. `turns` counts full steps and `much` goes from 0, standing still, to 1. From 1 to 2 someone sits down. */
    step(i: number, turns: number, much: number) {
      const [{ life }, lean, j] = slots[i];
      life.setW(j, turns); lean.setW(j, (who[i].kind === ROLL ? ROLL : 0) + much);
      life.needsUpdate = lean.needsUpdate = true;
    },
    /** 1 cut from plain white paper, 0 in full color. */
    /** From far away a simpler shape will do. */
    far(on: boolean) { detail.forEach((d) => d(on)); },
  };
}
type Crowd = ReturnType<typeof crowd>;
/** People in a ring who talk to each other. The side nearest to us stays open, so nobody hides behind a back. */
const ring = (x: number, z: number, n: number, r: number, more: (i: number) => Partial<Who> = () => ({}), open = 1.9): Who[] => range(n).map((i) => {
  const a = open / 2 + ((i + 0.5) / n) * (PI * 2 - open);
  return { x: x + sin(a) * r, z: z + cos(a) * r * 0.8, face: a + PI + (noise(i + x * 9, 6) - 0.5) * 0.5, act: i % 3 === 1 ? "talk" : "calm", ...more(i) };
});

/* ---- The building. Every storey has the same pieces to put together, then
   furniture that pops up from the elevator to the far wall. ---- */
const BOARDS = 1, WALL = 2, BRICK = 3, BAY = 4, TUBE = 5, LID = 6;
const TALLS = F - 0.14;
/** Where lamps hang, on each floor. */
const SPOTS = [[-1.9, 0, 1.9], [], [], [], [], [-2.2, -0.7, 0.8, 2.3]];
/** A window with bars, in a wall that faces us. */
function pane(p: Pack, w: number, h: number, x: number, y: number, z: number, cols: number, rows: number, color: string, frame: string, seed: number, glow = 0.12) {
  p.box(w + 0.1, h + 0.1, 0.05, frame, x, y - 0.05, z);
  times(cols, (c) => times(rows, (r) => p.box(w / cols - 0.03, h / rows - 0.03, 0.03, color, x - w / 2 + (c + 0.5) * w / cols, y + r * h / rows + 0.015, z + 0.02, { glow, kind: 1, wait: noise(c + r * 7 + seed, 6), low: 0.12 })));
}
function shell(i: number, wall: string, wood: string) {
  const p = pack(), low = i ? -0.14 : 0, { box, rod } = p;
  p.part(RIGHT, 0, 0);
  times(9, (r) => {
    const cut = 0.25 + noise(r, i) * 0.5;
    for (const s of [0, 1]) box(WIDE * (s ? 1 - cut : cut) - 0.012, 0.03, DEEP / 9 - 0.012, wood, -WIDE * (s + cut) / 2, 0, BACK + (r + 0.5) * DEEP / 9, { vary: 0.16 });
  });
  if (i) {
    box(WIDE - 0.1, 0.025, 0.025, STEEL, -WIDE / 2, 0.4, FRONT - 0.05);
    times(12, (k) => box(0.018, 0.4, 0.018, STEEL, -0.06 - k * (WIDE - 0.12) / 11, 0, FRONT - 0.05));
  }
  p.part(MID, 0, BACK);
  box(WIDE, F - 0.02, 0.1, wall, 0, 0, 0.05, { low: 0.14 });
  box(WIDE - 0.02, 0.1, 0.03, WHITE, 0, 0.03, 0.11);

  // From here on nothing casts a shadow, or the rooms would be dark.
  p.air = true;
  // Terracotta fins with dark gaps between them, and tall windows in some.
  const wide = LEFT - WING, tall = i ? F : TALLS;
  p.part((WING + LEFT) / 2, low, 0);
  if (i) {
    box(wide - 0.06, tall - 0.03, DEEP - 0.1, BAKED);
    const n = 25;
    times(n, (k) => {
      const x = -wide / 2 + 0.04 + (k / (n - 1)) * (wide - 0.08), slot = i > 3 && (k + (i % 2) * 2) % 5;
      if (slot === 1) box(0.27, tall - 0.4, 0.05, k % 2 ? "#a9c4c1" : GLASS, x + 0.07, 0.24, DEEP / 2 + 0.01, { glow: 0.1, kind: 1, wait: noise(k + i, 6), low: 0.25 });
      else if (slot !== 2) box(0.07, tall, 0.19, "#d5774c", x, 0, DEEP / 2, { low: 0.12, vary: 0.14 });
    });
  } else {
    // The ground floor is limestone.
    box(wide, tall, DEEP, "#cfc6ae");
    times(4, (k) => pane(p, 0.5, 1.2, -1.32 + k * 0.88, 0.3, DEEP / 2 + 0.05, 2, 3, "#a9c4c1", C.navy, k));
    box(wide + 0.1, 0.06, 0.7, STEEL, 0, 1.68, DEEP / 2 + 0.32); // a slim canopy
  }
  // The side of the wing is one wall of the room, with a door through it.
  times(17, (k) => { const z = -DEEP / 2 + 0.12 + k * 0.2; if (abs(z - 0.4) > 0.42) box(0.1, TALLS - 0.02, 0.1, k % 3 ? TERRA : "#a94f2c", wide / 2, i ? 0.14 : 0, z, { low: 0.2 }); });
  box(0.08, 1.42, 0.86, BARK, wide / 2, i ? 0.17 : 0.03, 0.4);
  box(0.06, 1.34, 0.74, GLOW, wide / 2 + 0.02, i ? 0.17 : 0.03, 0.4, { glow: 0.2, kind: 1, wait: 0.1 });

  // The frosted glass box that hangs over the courtyard. It slides out of the wing like a drawer.
  p.part(WING + 0.75, low, FRONT + 0.65);
  if (i > 0 && i < 4) {
    const w = 2.6, d = 1.3, h = F / 3;
    box(w - 0.05, F - 0.01, d - 0.05, STEEL);
    times(27, (k) => {
      const c = floor(k / 3), front = c < 6, more = { glow: 0.1 + noise(k, i) * 0.1, kind: 1, wait: noise(k + i * 9, 12), low: 0.16, vary: 0.12 };
      if (front) box(w / 6 - 0.03, h - 0.03, 0.05, GLASS, -w / 2 + (c + 0.5) * w / 6, k % 3 * h + 0.015, d / 2, more);
      else box(0.05, h - 0.03, d / 3 - 0.03, GLASS, w / 2, k % 3 * h + 0.015, -d / 2 + (c - 5.5) * d / 3, more);
    });
  }

  // The elevator's shaft.
  const tube = SHAFT - RIGHT;
  p.part(RIGHT + tube / 2, 0, 0);
  box(tube, F - 0.02, 0.12, "#a94f2c", 0, 0, BACK + 0.06, { low: 0.15 });
  for (const [x, z] of [[-1, 1.02], [1, 1.02], [1, -1.6]]) box(0.06, F, 0.06, STEEL, x * (tube / 2 - 0.03), 0, z);

  // The ceiling, which is also the floor above. The shaft goes through it.
  p.part(MID + 0.7, F - 0.14, 0);
  const beam = (w: number, d: number, x: number, z: number) => box(w, 0.13, d, C.paper, x, 0, z, { r: 0.015 });
  beam(WIDE, DEEP + 0.08, -0.7, 0); beam(tube, 1.25, WIDE / 2 - 0.7 + tube / 2, -1.16); beam(tube, 0.72, WIDE / 2 - 0.7 + tube / 2, 1.43);
  box(WIDE + tube, 0.1, 0.05, TERRA, 0, 0.02, FRONT + 0.07);
  box(WIDE + tube, 0.03, 0.08, STEEL, 0, -0.02, FRONT + 0.05);
  times(6, (k) => box(0.05, 0.06, DEEP - 0.3, OAK, -0.7 - WIDE / 2 + 0.55 + k, -0.06, 0.05));
  p.now = LID;
  const hang = (x: number, z: number, drop: number) => rod(0.008, 0.008, drop, SHOES, x, -drop, z, 4);
  for (const at of SPOTS[i]) {
    const x = at - 0.7, y = i ? -0.18 : -0.4;
    hang(x, 0.5, -y - 0.1); rod(0.09, 0.26, 0.12, C.navy, x, y, 0.5, 14); rod(0.22, 0.22, 0.02, LAMP, x, y - 0.01, 0.5, 14, { glow: 0.5, kind: 1 });
  }
  if (i === 1 || i === 4) times(7, (k) => {
    const x = -3.4 + k * 0.85, z = noise(k, 5) * 1.6 - 0.7, drop = 0.1 + noise(k, 7) * 0.22, hue = i > 1 && k < 3;
    hang(x, z, drop); p.ball(0.12, hue ? [C.gold, C.teal, CORAL][k] : LAMP, x, -drop - 0.1, z, { glow: 0.35, kind: hue ? 0 : 1, wait: k / 9 });
  });
  p.air = false;
  return p;
}
/** Sets each piece of a storey as it goes up. `a` runs from 0 to 1. When it is
    `calm`, pieces come from close by. */
function erect(p: Pack, a: number, i: number, calm: boolean) {
  const { pose } = p, far = calm ? 1.1 : 5.5, tilt = calm ? 0 : 1, fall = calm ? 0.45 : 1.9, still = i ? a : 1, slide = ease(still, 0.04, 0.4) - 1;
  pose(BOARDS, 0, 0, 0, ease(still, 0, 0.32), 1, 1);
  pose(WALL, 0, 0, 0, 1, 1, 1, 0, (1 - spring(still, 0.06, 0.42)) * 1.57);
  // The wing comes from the side, a little tilted, like a box pushed onto a shelf.
  const s = ease(still, 0, 0.12);
  pose(BRICK, slide * far, -slide * 0.7 * tilt, 0, s, s, s, 0, 0, slide * -0.12 * tilt);
  pose(BAY, slide * far, -slide * 0.7 * tilt, (ease(still, 0.4, 0.62) - 1) * 1.36, s, s, s, 0, 0, slide * -0.12 * tilt);
  pose(TUBE, 0, 0, 0, 1, ease(still, 0.1, 0.4), 1);
  // The crane unfolds the ceiling in the air and sets it down.
  const air = 1 - ease(still, 0.38, 0.64), open = ease(still, 0.2, 0.36), land = clamp((still - 0.64) / 0.16);
  pose(LID, 0, air * fall + sin(land * PI) * (1 - land) * 0.05 * tilt, 0, open, open ? 1 : 0, open && mix(0.3, 1, open), 0, 0, sin(still * 40) * 0.012 * air * tilt);
  for (let k = LID + 1; k < p.homes.length; k++) {
    const wait = clamp((RIGHT - p.homes[k][0]) / WIDE) * 0.22, t = spring(still, 0.56 + wait, 0.76 + wait);
    pose(k, 0, 0, 0, clamp(t, 0.001, 2) * mix(0.7, 1, clamp(t)), clamp(t, 0.001, 2));
  }
}
const plant = (p: Pack, s = 1, pot: string = C.navy, leaf: string = C.pine) => {
  p.rod(0.16 * s, 0.12 * s, 0.26 * s, pot, 0, 0, 0, 10);
  times(9, (k) => { const a = k * 2.4, t = 0.35 + noise(k, 3) * 0.5; p.ball(0.07 * s, leaf, sin(a) * t * 0.36 * s, (0.42 + (k % 3) * 0.13) * s, cos(a) * t * 0.36 * s, { rz: -sin(a) * t, rx: cos(a) * t }, 0.24 * s, 0.05 * s); });
};
const bench = (p: Pack, x: number, y: number, z: number, a = 0) => {
  for (const o of [-0.13, 0, 0.13]) p.box(1.3, 0.035, 0.1, OAK, x + sin(a) * o, y + 0.27, z + cos(a) * o, { ry: a });
  for (const o of [-0.5, 0.5]) p.box(0.07, 0.27, 0.34, STEEL, x + cos(a) * o, y, z - sin(a) * o, { ry: a });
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
   `v` counts from 0 when the elevator arrives. `field` is the kind of work that is
   picked and `picks` are the business cases. ---- */
type Now = { u: number; v: number; time: number; dt: number; field: number; picks: number[]; here: boolean };
/** `who` is everyone on a floor. The first `own` of them move as `act` says, and the others come out of the elevator. */
type Floor = { room: Pack; who: Who[]; own?: number; more?: THREE.Object3D[]; act?: (now: Now, people: Crowd) => unknown };
const inside = (list: Who[]): Who[] => list.map((w) => ({ ...w, x: w.x + MID }));
/** A chair whose seat fits people here. */
const chair = (p: Pack, x: number, z: number, ry: number, color: string) => {
  const s = TALL, put = (w: number, h: number, d: number, a: number, y: number, b: number) => p.box(w * s, h * s, d * s, color, x + (a * cos(ry) + b * sin(ry)) * s, y * s, z + (b * cos(ry) - a * sin(ry)) * s, { ry, r: 0 });
  put(0.42, 0.05, 0.42, 0, 0.235, 0.02); put(0.42, 0.22, 0.045, 0, 0.54, -0.2);
  for (const a of [-0.18, 0.18]) { put(0.04, 0.24, 0.04, a, 0, 0.2); put(0.04, 0.74, 0.04, a, 0, -0.2); }
};

/** Blank paper speech bubbles that come and go above a few groups. */
function bubbles({ flock }: Shop, at: [x: number, z: number][], y: number) {
  const b = pack();
  b.ball(0.24, WHITE, 0, 0.24, 0, { glow: 0.12 }, 0.17, 0.035); b.rod(0.06, 0, 0.13, WHITE, -0.07, 0, 0, 4, { glow: 0.12, rz: 0.35 });
  for (const x of [-0.1, 0, 0.1]) b.ball(0.026, C.navy, x, 0.24, 0.035);
  const mesh = flock(b, at.length, () => WHITE);
  return { mesh, act: ({ v, time }: Now) => at.forEach(([x, z], i) => {
    const t = (time * 0.17 + i * 0.29 + 0.18) % 1, s = v > 0.4 ? spring(t, 0, 0.12) * (1 - ease(t, 0.5, 0.58)) : 0;
    mesh.put(i, MID + x, y + 1.03 + sin(time + i) * 0.02, z, s * ease(v, 0.4, 0.5));
  }) };
}

function lobby(shop: Shop): Floor {
  const p = shell(0, STONE, "#efe9da"), { box, rod, piece } = p;
  p.now = WALL;
  box(1.8, 1.6, 0.08, C.navy, 0, 0.02, 0.15);
  for (const s of [-1, 1]) {
    box(0.8, 1.48, 0.03, GLOW, s * 0.42, 0.06, 0.19, { glow: 0.35, kind: 1, wait: 0.05 });
    box(0.03, 0.5, 0.03, C.gold, s * 0.09, 0.4, 0.23);
    pane(p, 0.62, 1.15, s * 1.95, 0.4, 0.13, 2, 3, GLASS, C.navy, s + 3);
  }
  piece(-1.3, -1.15); plant(p); piece(1.3, -1.15); plant(p);
  // Seven people around a table with a model of what they want to build. It grows as the real one does.
  piece(0.1, 0.55); rod(0.5, 0.5, 0.05, C.paper, 0, 0.47, 0, 18); rod(0.06, 0.2, 0.47, C.navy, 0, 0, 0, 10);
  box(0.62, 0.02, 0.34, GRASS, 0, 0.52);
  const plan = piece(0.1, 0.55, 0.57); box(0.2, 0.3, 0.2, TERRA, -0.12, 0); box(0.24, 0.3, 0.18, "#efe9da", 0.1, 0, -0.01);
  times(6, (k) => box(0.24, 0.008, 0.2, TERRA, 0.1, 0.045 + k * 0.05, 0.005));
  const seven = [[-1.4, 0.35], [-0.98, -0.12], [-0.42, -0.4], [0.3, -0.45], [0.95, -0.2], [1.45, 0.3], [1.35, 0.98]];
  const who = inside(seven.map(([x, z], i) => one(x, z, atan2(0.1 - x, 0.6 - z), [C.gold, C.navy, C.teal, C.pine][i % 4], i % 2 ? "talk" : "calm")));
  const say = bubbles(shop, [[-0.75, -0.1], [1.1, 0]], level(0));
  return { room: p, who, more: [say.mesh], act: (now) => { say.act(now); p.pose(plan, 0, 0, 0, 1, clamp(0.12 + now.u / 6.4, 0.12, 1.05), 1); } };
}

function together(shop: Shop): Floor {
  const p = shell(1, "#7fc4bd", "#d3a66f"), { box, rod, piece } = p;
  p.now = WALL;
  pane(p, 4.9, 0.8, -0.3, 0.72, 0.13, 10, 2, GLASS, C.paper, 4, 0.2);
  piece(-2.45, -1.2); box(1, 0.2, 0.5, CORAL, 0, 0.1, 0, { r: 0.05 }); box(1, 0.44, 0.14, CORAL, 0, 0.14, -0.22, { r: 0.05 });
  piece(2.35, -1.2); box(1.2, 0.56, 0.4, C.paper); box(1.3, 0.05, 0.5, WALNUT, 0, 0.56); box(0.3, 0.28, 0.24, C.navy, 0, 0.61);
  piece(1.12, 0.62); rod(0.22, 0.22, 0.04, C.paper, 0, 0.56, 0, 14); rod(0.03, 0.14, 0.56, C.navy, 0, 0, 0, 8);
  piece(-2.85, 0.1); plant(p, 1.1, TERRA);
  // Paper flags along the front of the ceiling.
  p.now = LID;
  times(19, (k) => p.rod(0.07, 0, 0.15, [C.gold, TERRA, C.navy, CORAL][k % 4], -3.6 + k * 0.32, -0.24 - sin((k % 6) / 6 * PI) * 0.06, 1.2, 3, { ry: PI }));
  const roll = (n: number) => (i: number): Partial<Who> => (i === n ? { kind: ROLL } : {});
  const who = inside([
    one(2.72, 0.95, 1.2, C.gold, "wave"),
    ...ring(-2.15, -0.5, 4, 0.36), ...ring(-0.55, -0.85, 5, 0.46, roll(4)), ...ring(0.7, -0.95, 3, 0.34), ...ring(1.75, -0.6, 3, 0.36, (i) => (i === 1 ? { cane: true } : {})),
    ...ring(-1.4, 0.4, 4, 0.42, roll(0)), ...ring(0.05, 0.35, 4, 0.36), ...ring(1.25, 0.6, 5, 0.46, roll(3)),
    one(-2.65, 1.15, 1.3, C.teal, "talk", ROLL), one(-2.05, 1.2, -1.4, C.navy),
    one(-0.98, 1.3, 1.1, TERRA, "sign"), one(-0.4, 1.3, -1.1, C.navy, "sign"),
    one(1.75, 1.35, 1.2, C.pine, "talk", undefined, true), one(2.25, 1.4, -1.2, C.mint),
  ]);
  const say = bubbles(shop, [[-2.1, -0.3], [-1.3, 0.5], [-0.3, -0.7], [1.6, -0.4], [1.1, 0.6], [-2.4, 1.2], [2, 1.35]], level(1));
  return { room: p, who, more: [say.mesh], act: say.act };
}

/** Where each kind of work stands on the third floor, in the order of its
    buttons. Four are on the back wall, and the last of those is still open. */
const STANDS = [[-2.2, -1.6], [-0.74, -1.6], [0.74, -1.6], [-2.5, 0.85], [-1.25, 0.8], [0.12, 0.85], [1.42, 0.8], [2.45, 0.85], [2.2, -1.6]];
function careers(shop: Shop): Floor {
  const p = shell(2, "#efe0ba", "#d3a66f"), { box, rod, piece } = p, q = pack();
  const W = 1.32, H = 1.06, FOOT = 0.46, GOLD = "#eeb63c", CARD = "#d9a566";
  /* Each kind of work has a small show: it plays when the floor arrives and
     again when it is picked. Pieces run out from their left end, rise from
     their foot or drop into place, each in its turn. */
  const RUN = 0, RISE = 1, DROP = 2, cues: number[][] = [];
  const cue = (k: number, start: number, how: number, x: number, y: number, z = 0.07, tilt = 0) => cues.push([k, start, how, q.part(MID + STANDS[k][0] + x, y, STANDS[k][1] + z), tilt]);
  const strip = (k: number, start: number, [x, y]: number[], [to, top]: number[], h: number, color: string, z?: number) => { const long = hypot(to - x, top - y); cue(k, start, RUN, x, y, z, atan2(top - y, to - x)); q.box(long, h, 0.02, color, long / 2, -h / 2); };
  const board = (frame: string, face: string) => { box(W, H, 0.05, frame, 0, FOOT); box(W - 0.1, H - 0.1, 0.02, face, 0, FOOT + 0.05, 0.035, { glow: 0.06 }); };
  const table = (w: number, d: number, top: string) => { box(w, 0.045, d, top, 0, 0.38); for (const x of [-1, 1]) box(0.06, 0.38, d - 0.12, C.navy, x * (w / 2 - 0.08), 0); };
  // What is picked gets a gold frame, or a gold rug on the floor.
  const glow = STANDS.map(([x, z]) => { const wall = z < -1, n = piece(x, z, wall ? FOOT + H / 2 + 0.03 : 0.03); if (wall) box(W + 0.17, H + 0.17, 0.02, GOLD, 0, H / -2 - 0.085, -0.03, { glow: 0.2 }); else rod(0.64, 0.64, 0.014, GOLD, 0, 0, 0, 28, { glow: 0.2 }); return n; });
  const work = [
    // Consulting: notes that get connected.
    () => {
      board(C.navy, WHITE);
      cue(0, 0, DROP, 0, 0.9, 0.09); q.box(0.26, 0.19, 0.03, C.navy);
      [[-0.42, 1.22, C.gold], [0.4, 1.25, CORAL], [-0.4, 0.62, C.teal], [0.42, 0.64, C.olive]].forEach(([x, y, color], i) => {
        strip(0, 0.14 + i * 0.12, [0, 1], [x as number, (y as number) + 0.09], 0.024, TERRA);
        cue(0, 0.1 + i * 0.12, DROP, x as number, y as number, 0.09, (noise(i, 4) - 0.5) * 0.2); q.box(0.25, 0.19, 0.03, color as string);
      });
    },
    // Finance: a chart that climbs.
    () => {
      board(C.paper, C.navy);
      times(5, (i) => { cue(1, i * 0.08, RISE, -0.46 + i * 0.23, FOOT + 0.1); q.box(0.15, 0.16 + i * 0.09, 0.02, i % 2 ? C.teal : C.mint); });
      const points = [[-0.52, 0.84], [-0.24, 1], [0.02, 0.93], [0.26, 1.2], [0.52, 1.38]];
      points.slice(1).forEach((to, i) => strip(1, 0.34 + i * 0.09, points[i], to, 0.05, C.gold, 0.09));
    },
    // Project management: a plan that fills in.
    () => {
      board(C.navy, WHITE);
      times(5, (i) => box(0.012, H - 0.16, 0.01, "#a9c4c1", -0.46 + i * 0.23, FOOT + 0.08, 0.045));
      [[-0.54, 0.44], [-0.32, 0.4], [-0.12, 0.42], [0.1, 0.38]].forEach(([x, w], i) => strip(2, i * 0.14, [x, 1.36 - i * 0.2], [x + w, 1.36 - i * 0.2], 0.13, [C.teal, C.gold, CORAL, C.navy][i]));
      cue(2, 0.62, DROP, 0.5, 0.58, 0.08, PI / 4); q.box(0.13, 0.13, 0.03, C.gold);
    },
    // Marketing: a megaphone.
    () => {
      const lean = { rz: -1.2 }, on = (t: number): [number, number] => [-0.3 + sin(1.2) * t, 0.56 + cos(1.2) * t];
      rod(0.2, 0.22, 0.05, C.navy, 0, 0, 0, 16); rod(0.03, 0.03, 0.56, C.navy, -0.06, 0, 0, 8);
      rod(0.09, 0.09, 0.12, C.navy, ...on(-0.1), 0, 14, lean); rod(0.25, 0.08, 0.42, CORAL, ...on(0), 0, 18, lean); rod(0.28, 0.27, 0.05, C.paper, ...on(0.4), 0, 18, lean);
      const [x, y] = on(0.34);
      times(3, (i) => { cue(3, i * 0.24, DROP, x, y, 0); q.shape(new THREE.TorusGeometry(0.3 + i * 0.13, 0.022, 5, 14, 1), C.navy, 0, 0, 0, { rz: 0.37 - 0.5 }); });
    },
    // Technology: a big laptop with code on it.
    () => {
      table(0.98, 0.56, C.paper);
      box(0.76, 0.03, 0.36, STEEL, 0, 0.425, 0.06); box(0.76, 0.5, 0.03, C.navy, 0, 0.45, -0.12, { rx: -0.12 }); box(0.64, 0.004, 0.2, SHOES, 0, 0.456, 0.08);
      [[-0.3, 0.36, C.mint], [-0.18, 0.4, C.gold], [-0.18, 0.26, CORAL], [-0.3, 0.22, C.mint]].forEach(([x, w, color], i) => { const y = 0.86 - i * 0.1; strip(4, i * 0.18, [x as number, y], [(x as number) + (w as number), y], 0.045, color as string, -0.1 - (y - 0.45) * 0.12); });
    },
    // Supply chain: boxes on a belt.
    () => {
      box(1.12, 0.07, 0.36, SHOES, 0, 0.36); for (const z of [-0.2, 0.2]) box(1.16, 0.1, 0.03, C.teal, 0, 0.34, z);
      for (const x of [-0.45, 0.45]) for (const z of [-0.18, 0.18]) box(0.05, 0.34, 0.05, STEEL, x, 0, z);
      times(3, () => { cue(5, 0, RUN, 0, 0.43, 0); q.box(0.24, 0.2, 0.24, CARD); q.box(0.05, 0.203, 0.243, C.paper); });
    },
    // Film: a camera with two reels.
    () => {
      for (const [x, z] of [[-0.2, 0.12], [0.2, 0.12], [0, -0.22]]) rod(0.018, 0.018, 0.54, BARK, x, 0, z, 6, { rz: x * 1.8, rx: -z * 1.8 });
      box(0.38, 0.24, 0.2, C.navy, 0, 0.5); rod(0.09, 0.06, 0.16, STEEL, -0.17, 0.62, 0, 14, { rz: PI / 2 }); box(0.06, 0.08, 0.04, C.gold, 0.12, 0.58, 0.11);
      for (const x of [-0.12, 0.13]) { cue(6, 0, RUN, x, 0.86, 0); q.rod(0.13, 0.13, 0.05, TERRA, 0, 0, -0.025, 18, { rx: PI / 2 }); times(3, (i) => q.rod(0.035, 0.035, 0.06, C.paper, sin(i * 2.1) * 0.075, cos(i * 2.1) * 0.075, -0.025, 8, { rx: PI / 2 })); }
    },
    // Real estate: a model of a street.
    () => {
      table(1, 0.6, WALNUT); box(0.94, 0.02, 0.54, GRASS, 0, 0.425);
      [[-0.32, 0.16, TERRA], [-0.04, 0.14, C.navy], [0.3, 0.17, C.teal]].forEach(([x, h, roof], i) => { cue(7, i * 0.2, RISE, x as number, 0.445, i % 2 * -0.1); q.box(0.22, h as number, 0.2, i % 2 ? C.gold : C.paper); q.rod(0, 0.18, 0.13, roof as string, 0, h as number, 0, 4, { ry: PI / 4 }); q.box(0.05, 0.09, 0.01, BARK, 0, 0, 0.105); });
      cue(7, 0.6, RISE, 0.13, 0.445, 0.14); q.rod(0.01, 0.012, 0.1, BARK); q.ball(0.06, "#3f8a6f", 0, 0.14);
    },
    // Anything else: a place that is kept open.
    () => {
      times(7, (i) => { for (const y of [0, H]) box(0.12, 0.035, 0.03, BLUE, (i - 3) * (W - 0.12) / 6, FOOT + y - 0.018); });
      times(5, (i) => { for (const x of [-1, 1]) box(0.035, 0.12, 0.03, BLUE, x * W / 2, FOOT + 0.06 + (i + 0.5) * (H - 0.12) / 5 - 0.06); });
      box(0.4, 0.075, 0.03, BLUE, 0, FOOT + H / 2 - 0.037, 0.05); box(0.075, 0.4, 0.03, BLUE, 0, FOOT + H / 2 - 0.2, 0.05);
    },
  ];
  const stands = work.map((make, k) => { const n = piece(STANDS[k][0], STANDS[k][1]); make(); return n; });
  const mesh = shop.sheet(q), lit = STANDS.map(() => 0), run = [...lit], again = [...lit];
  let last = 0;
  mesh.position.y = level(2) + 0.03;
  // Nobody stands in front of the open place.
  const who = inside([
    one(-1.47, -0.95, 2.6, C.gold, "talk"), one(0, -0.95, 2.4, C.pine, "talk"), one(0.35, -0.5, 3.4, TERRA, undefined, undefined, true), one(1.45, -0.95, 2.2, C.gold, "wave"),
    one(-2.98, 0.85, 1.2, C.navy, "talk"), one(-1.75, 0.2, 0.9, C.mint, "busy"), one(-0.62, 0.95, -0.9, C.teal, "busy"),
    one(0.8, 1.05, -1.1, C.gold, "busy", ROLL), one(1.86, 0.3, 0.9, C.teal, "talk"), one(2.95, 1.2, -1.9, CORAL, "busy"),
  ]);
  return { room: p, who, more: [mesh], act: ({ v, time, dt, field }) => {
    // The shows run by the clock, so they finish wherever the reader stops.
    const came = v > 0.2, busy = came && (field !== last || run.some((t) => t < 1));
    if (!came) { run.fill(0); again.fill(0); } else if (field !== last) { run[field] = 0; again[field] = 1; }
    last = field;
    STANDS.forEach((_, k) => {
      const t = run[k] = came ? clamp(run[k] + dt / 1.9) : 0, on = lit[k] += (+(came && k === field) - lit[k]) * min(1, dt * 5);
      p.pose(glow[k], 0, 0, 0, on);
      if (v > 0.42) p.pose(stands[k], 0, 0, 0, 1 + again[k] * sin(PI * clamp(t / 0.25)) * 0.12);
      cues.filter((c) => c[0] === k).forEach(([, start, how, n, tilt], i) => {
        const s = max(again[k] * clamp(1 - t / 0.08), (how === DROP ? spring : ease)(t, 0.06 + start, 0.36 + start)), shown = s > 0 ? 1 : 0;
        if (k === 5) { const go = (time * 0.09 + i / 3) % 1; q.pose(n, mix(-0.46, 0.46, go), 0, 0, s * ease(go, 0, 0.12) * (1 - ease(go, 0.88, 1))); }
        else if (k === 6) q.pose(n, 0, 0, 0, s, s, s, 0, 0, -time * 1.2);
        else q.pose(n, 0, 0, 0, how === RISE ? shown : s, how === RUN ? shown : s, how === DROP ? s : shown, 0, 0, tilt);
      });
    });
    return busy;
  } };
}

/** Places at the long table. */
const SEATED = [[-0.6, -0.5], [0.05, -0.5], [1.4, -0.5], [2.05, -0.5], [0.1, 0.76], [1.55, 0.76]];
function social(shop: Shop): Floor {
  const p = shell(3, "#103f63", WALNUT), { box, rod, ball, piece } = p;
  p.now = WALL;
  // A round window with the moon in it, and a shelf of glasses.
  const disc = (r: number, color: string, x: number, y: number, z: number, more: More = {}) => rod(r, r, 0.03, color, x, y, z, 24, { rx: PI / 2, ...more });
  disc(0.5, C.gold, 2.1, 1.05, 0.1); disc(0.45, BLUE, 2.1, 1.05, 0.12, { glow: 0.25 }); disc(0.15, LAMP, 2.24, 1.18, 0.14, { glow: 0.8 });
  box(1.5, 0.05, 0.2, OAK, 0.1, 1.02, 0.2);
  times(8, (k) => rod(0.045, 0.03, 0.12 + (k % 3) * 0.05, COATS[k + 1], -0.5 + k * 0.17, 1.07, 0.2, 7, { glow: 0.1 }));
  // String lights that hang from the ceiling and come on along the wire.
  p.now = LID;
  for (const row of [0, 1]) wire(p, 14, -3.65, 0.45, 4.667, -0.1, row * 1.7 - 0.95, C.paper, (x, y, k) => ball(0.06, C.sand, x, y - 0.06, row * 1.7 - 0.95, { kind: 3, wait: (k + row * 14) / 30, glow: 0.05 }));
  piece(0.75, 0.12); box(3.5, 0.05, 0.72, C.paper, 0, 0.4, 0, { r: 0.02 }); box(3.5, 0.015, 0.24, TERRA, 0, 0.45);
  for (const x of [-1.45, 0, 1.45]) box(0.09, 0.4, 0.5, STEEL, x, 0);
  SEATED.forEach(([x, z], i) => chair(p, x - 0.75, z - 0.12, z > 0 ? PI : 0, [C.gold, C.teal, TERRA][i % 3]));
  times(10, (k) => { const s = k % 2 ? 1 : -1, x = -1.5 + k * 0.23 + (k > 4 ? 0.65 : 0); rod(0.11, 0.09, 0.015, k % 3 ? C.teal : C.gold, x, 0.45, s * 0.23, 12); rod(0.035, 0.028, 0.1, [C.pine, CORAL, C.mint][k % 3], x + 0.14, 0.45, s * 0.18, 7); });
  // A cake with three candles.
  piece(0.75, 0.12, 0.48); rod(0.21, 0.21, 0.13, LAMP, 0, 0, 0, 16); rod(0.21, 0.2, 0.03, C.paper, 0, 0.12, 0, 16); rod(0.13, 0.13, 0.1, CORAL, 0, 0.15, 0, 14); rod(0.14, 0.12, 0.025, C.paper, 0, 0.24, 0, 14);
  times(3, (k) => { const a = k * 2.1; rod(0.01, 0.01, 0.1, C.teal, sin(a) * 0.07, 0.27, cos(a) * 0.07, 5); ball(0.02, GLOW, sin(a) * 0.07, 0.39, cos(a) * 0.07, { kind: 3, wait: 0.95, glow: 0.1 }, 0.035); });
  // Someone plays records for the dance floor.
  piece(-2.25, -1); box(1.1, 0.5, 0.42, C.navy); box(1.16, 0.05, 0.48, OAK, 0, 0.5); box(0.9, 0.3, 0.02, CORAL, 0, 0.1, 0.22);
  for (const x of [-0.28, 0.28]) { rod(0.17, 0.17, 0.02, SHOES, x, 0.55, 0, 18); rod(0.06, 0.06, 0.01, C.gold, x, 0.57, 0, 10); }
  piece(-1.95, 0.55); rod(0.95, 0.95, 0.012, BLUE, 0, 0, 0, 30);
  const note = pack(); note.ball(0.07, WHITE, 0, 0, 0, { glow: 0.3 }, 0.055, 0.03); note.box(0.025, 0.3, 0.025, WHITE, 0.06, 0, 0, { glow: 0.3 }); note.box(0.13, 0.05, 0.025, WHITE, 0.11, 0.26, 0, { glow: 0.3, rz: -0.5 });
  const notes = shop.flock(note, 6, (i) => [C.gold, C.mint, CORAL][i % 3]);
  // The three who dance come first.
  const who = inside([
    one(-2.4, 0.55, 0, C.gold, "dance"), one(-1.55, 0.85, 0, C.teal, "dance", ROLL), one(-1.6, 0.1, 0, CORAL, "dance"),
    ...SEATED.map(([x, z], i) => one(x, z, (z > 0 ? PI : 0) + 0.3 - i % 2 * 0.6, [C.gold, C.teal, CORAL, C.mint][i % 4], i % 2 ? "talk" : "busy", SIT)),
    one(2.88, 0.12, -PI / 2, TERRA, "busy", ROLL), one(0.75, -0.62, 0, C.paper, "cheer"), one(-2.25, -1.34, 0, C.gold, "busy"), one(-2.85, 1.2, 1.2, C.mint, "cheer"),
  ]);
  const y = level(3) + 0.03;
  return { room: p, who, more: [notes], act: ({ v, time, here }, people) => {
    times(6, (i) => { const t = (time * 0.11 + i / 6) % 1, s = v > 0.4 ? sin(PI * t) ** 0.5 : 0; notes.put(i, MID - 2.25 + sin(t * 5 + i * 2) * 0.3 + i % 2 - 0.5, y + 0.65 + t * 0.9, -0.85 + t * 0.3, s, s, s, 0, 0, sin(time + i) * 0.25); });
    // They turn around each other, slowly.
    const on = ease(v, 0.42, 0.6);
    if (here && on) times(3, (i) => { const w = who[i], a = time * 0.7 + i * 2; people.put(i, w.x + sin(a) * on * 0.13, y + (w.kind ? 0 : abs(sin(time * 2.6 + i)) * 0.06 * on), w.z, sin(a) * on, 1); });
  } };
}

function wider(): Floor {
  const p = shell(4, "#7fc4bd", "#efe0ba"), { box, rod, piece } = p, DOOR = 0.3;
  // The same paper hills twice. It is blank by the elevator and in color past the arch.
  p.now = WALL;
  box(2.72, TALLS - 0.13, 0.02, "#efe9da", 1.69, 0.13, 0.11);
  const half = (r: number, color: string, x: number, y: number, z: number, more: More = {}, to = PI) => p.shape(new THREE.CircleGeometry(r, 26, 0, to), color, x, y, z, more);
  for (const s of [-1, 1]) {
    const c = (color: string, blank: string) => (s < 0 ? color : blank), x = s < 0 ? -1.45 : 1.75, k = s < 0 ? 0.03 : 0;
    half(0.3, c(C.gold, "#efe9da"), x + 0.55, 1.25, 0.14 + k, { glow: 0.1 }, 7);
    half(0.95, c("#3f8a6f", "#efe9da"), x - 0.45, 0.12, 0.15 + k); half(0.75, c(C.navy, STONE), x + 0.6, 0.12, 0.17 + k); half(0.55, c(CORAL, "#efe9da"), x - 0.05, 0.12, 0.18 + k); half(0.3, c(C.gold, STONE), x + 0.95, 0.12, 0.2 + k);
  }
  piece(-1.5, 0.35); rod(1.15, 1.15, 0.012, C.teal, 0, 0, 0, 30); rod(0.8, 0.8, 0.01, C.gold, 0, 0.012, 0, 28); rod(0.45, 0.45, 0.01, CORAL, 0, 0.022, 0, 24);
  piece(-2.75, -1.25); plant(p, 1.15, TERRA); piece(2.75, -1.25); plant(p, 1.15, C.gold);
  // The gold arch, built from blocks.
  piece(DOOR, 0.42);
  const turnBy = 1.02, arch = (along: number, y: number, w: number, h: number, tip: number, k: number) => box(w, h, 0.3, k % 2 ? C.gold : C.honey, cos(turnBy) * along, y, -sin(turnBy) * along, { ry: turnBy, rz: tip, r: 0.015 });
  for (const s of [-1, 1]) times(4, (k) => arch(s * 0.56, k * 0.24, 0.18, 0.23, 0, k));
  times(9, (k) => { const a = (k + 0.5) / 9 * PI; arch(cos(a) * 0.47, 0.96 + sin(a) * 0.47, 0.19, 0.18, a - PI / 2, k); });
  const n = 8, hues = [C.teal, C.navy, C.gold, CORAL, C.pine, "#7d9fae", C.gold, TERRA];
  const who = inside([
    ...range(n).map((i): Who => ({ x: 0, z: 0, kind: i % 4 === 1 ? ROLL : STAND, coat: hues[i], cane: i === 6 })),
    ...ring(-2.35, -0.75, 3, 0.4, (i) => (i === 1 ? { kind: ROLL, act: "wave" } : {})), one(-1.55, -0.85, 0.9, C.gold, "wave"), one(-0.95, -0.95, 1, C.navy, "talk"),
    one(-2.6, 1.3, 1.6, C.teal, "talk"), one(-2, 1.42, -1.5, TERRA),
  ]);
  const y = level(4) + 0.03, far = 6.23;
  return { room: p, who, own: n, act: ({ v, time }, people) => times(n, (i) => {
    // Out of the elevator, through the arch, across the rug and out by the door in the wall.
    const t = (i / n + 0.05 + time * 0.022) % 1, x = mix(2.98, -3.25, t), shown = ease(v, 0.02 + t * 0.4, 0.1 + t * 0.4), bend = sin(clamp(x / 3.3, 0, 1) * PI) * -0.1;
    people.put(i, MID + x, y, 0.4 + bend, -PI / 2, shown * ease(t, 0, 0.03));
    people.step(i, t * far / STRIDE / (who[i].kind ? 1.5 : 1), 1);
  }) };
}

/* Counts here are real. 67 shopping bags of $10 billion each, 7 of 24 people, and two
   bars where one is 2.6 times the other. */
function numbers(shop: Shop): Floor {
  const p = shell(5, C.pine, OAK), { box, piece } = p;
  p.now = WALL;
  box(WIDE - 0.1, 0.52, 0.03, WALNUT, 0, 0.02, 0.13, { low: 0.2 });
  box(WIDE - 0.04, 0.04, 0.06, OAK, 0, 0.54, 0.12);
  for (const x of [-2.05, 0, 2.05]) pane(p, 1.5, 0.85, x, 0.76, 0.12, 4, 2, GLASS, OAK, x + 5, 0.15);
  piece(-2.8, 0.95); plant(p, 0.95, C.gold, "#3f8a6f"); piece(2.85, -1.25); plant(p, 1.1, C.gold, "#3f8a6f");
  // Bags with handles, on four steps of a shop display.
  const bag = pack(); bag.box(0.27, 0.25, 0.15, WHITE); for (const x of [-0.06, 0.06]) bag.box(0.016, 0.09, 0.016, WHITE, x, 0.25); bag.box(0.136, 0.016, 0.016, WHITE, 0, 0.34);
  const bags = shop.flock(bag, 67, (i) => [C.gold, C.teal, CORAL, C.mint, C.navy, C.honey][(i * 5 + (i >> 4)) % 6]), ROW = 17, tier = (i: number) => [floor(i / ROW), i % ROW];
  bags.castShadow = bags.receiveShadow = true;
  const display = p.part(MID, 0.03, 0);
  times(3, (k) => box(6.3, 0.26 * (k + 1), 0.28, OAK, 0, 0, -0.56 - k * 0.28));
  const unit = 0.56, bar = [[-0.95, 1, C.teal], [0.85, 2.6, C.gold]].map(([x, tall, color]) => {
    const n = p.part(MID + (x as number), 0.03, -0.35);
    box(1.1, unit * (tall as number), 0.9, color as string, 0, 0, 0, { r: 0.03 });
    // Lines at one and two, so the taller one can be counted.
    for (let k = 1; k < (tall as number); k++) { box(1.12, 0.02, 0.92, WALNUT, 0, unit * k - 0.01); }
    return n;
  });
  // Seven of the 24 step out in front, all in gold, each on a gold spot. The others wear navy.
  const spots = p.part(MID, 0.03, 1), place = (k: number) => (k - 3) * 0.8, y = level(5) + 0.03;
  times(7, (k) => p.rod(0.3, 0.3, 0.016, "#eeb63c", place(k), 0, 0, 20, { glow: 0.25 }));
  const front = [1, 4, 6, 10, 13, 17, 21], who = inside([
    ...range(24).map((i): Who => { const row = i < 12 ? 0 : 1, on = front.indexOf(i); return { x: -2.7 + (i % 12) * 0.47 + row * 0.23, z: row * 0.62 - 1.32, ...(on < 0 ? { coat: "#103f63", legs: C.navy } : { coat: "#eeb63c", legs: C.gold, cane: on === 5, kind: on === 2 ? ROLL : STAND, act: on % 3 ? "calm" : "wave" }) }; }),
    one(-2.3, 0.75, 1.9, C.mint, "talk"), one(-1.6, 1.15, 2.7, C.gold, "busy", ROLL), one(1.75, 1.05, -2.6, TERRA, "talk"), one(2.45, 0.7, -1.9, C.paper),
  ]);
  return { room: p, who, own: who.length, more: [bags], act: ({ v, picks }, people) => {
    const ready = clamp((v - 0.04) / 0.4), [shopping, team, result] = picks.map((t) => min(t, ready));
    bar.forEach((n, k) => { const t = ease(result, 0.12 + k * 0.28, 0.6 + k * 0.38); p.pose(n, 0, 0, 0, result > 0 ? 1 : 0, t, result > 0 ? 1 : 0); });
    const shelf = ease(shopping, 0, 0.2); p.pose(display, 0, 0, 0, shelf && 1, shelf, shelf && 1);
    times(67, (i) => {
      const [k, j] = tier(i), t = clamp((shopping - 0.12 - i / 67 * 0.6) / 0.24);
      bags.put(i, MID + (j - 8) * 0.365, y + k * 0.26 + (1 - ease(t)) * 0.12, -0.28 - k * 0.28, spring(t, 0, 1), undefined, undefined, (noise(i, 8) - 0.5) * 0.3);
    });
    const lit = ease(team, 0.7, 0.9);
    p.pose(spots, 0, lit ? 0 : -0.1, 0, lit, 1, lit);
    who.forEach((w, i) => {
      if (i > 23) { people.put(i, w.x, y, w.z, w.face, spring(ready, 0.3 + (i - 24) * 0.1, 0.6 + (i - 24) * 0.1) * (1 - ease(team, 0, 0.3))); return; }
      const t = spring(team, i / 24 * 0.3, i / 24 * 0.3 + 0.2), k = front.indexOf(i), go = k < 0 ? 0 : clamp((team - 0.52 - k * 0.02) / 0.36), on = ease(go);
      people.put(i, mix(w.x, MID + place(k), on), y + 0.016 * lit, mix(w.z, 1, on), 0, t);
      if (k >= 0) people.step(i, on * 2.6, sin(PI * go));
    });
  } };
}

/* ---- Around the building ---- */
/** The old oak: a crown of small paper leaves around soft shapes. */
function oak(x = -5.9, y = 0.28, z = 4.4) {
  const p = pack();
  const limb = (from: V3, to: V3, a: number, b: number) => {
    const d = to.map((v, k) => v - from[k]), long = hypot(...d), flat = hypot(d[0], d[2]);
    p.rod(b, a, long, BARK, x + from[0], y + from[1], z + from[2], 8, { rx: atan2(flat, d[1]), ry: atan2(d[0], d[2]), low: 0.25 });
  };
  limb([0, 0, 0], [0.06, 1.35, 0], 0.3, 0.17);
  const crowns: [number, number, number, number][] = [[-0.95, 2.15, 0.2, 0.78], [0.95, 2.2, 0.25, 0.8], [0, 2.35, 0.75, 0.75], [-0.1, 2.3, -0.75, 0.75], [-0.6, 2.95, -0.15, 0.8], [0.62, 3, 0.1, 0.78], [0, 3.45, 0.05, 0.72], [0.15, 2.75, 0.6, 0.7]];
  crowns.slice(0, 6).forEach(([a, b, c, r]) => limb([0.05, 1.2, 0], [a * 0.8, b - r * 0.4, c * 0.8], 0.11, 0.05));
  crowns.forEach(([a, b, c, r], k) => {
    p.ball(r * 0.86, C.pine, x + a, y + b, z + c, { low: 0.35 }, r * 0.74);
    times(64, (i) => {
      // Evenly around the ball, each leaf leaning its own way.
      const h = 1 - (i + 0.5) / 64 * 1.7, w = sqrt(1 - h * h), t = i * 2.39996 + k, n = [cos(t) * w, h, sin(t) * w], s = 0.13 + noise(i, k) * 0.09;
      p.leaf(s, [LEAF, C.pine, "#3f8a6f", "#3f8a6f", GRASS][floor(noise(i, k + 9) ** 1.5 * 5)], x + a + n[0] * r * 0.9, y + b + n[1] * r * 0.8, z + c + n[2] * r * 0.9, { ry: atan2(n[0], n[2]) + noise(i, 3) - 0.5, rx: acos(h) + (noise(i, 4) - 0.5) * 0.9 });
    });
  });
  // A round bench.
  p.rod(0.8, 0.8, 0.22, SHOES, x, 0.28, z, 24); p.rod(1.15, 1.15, 0.05, OAK, x, 0.5, z, 32);
  return p;
}
const YARD: [number, number, number, number][] = [[-5.9, 4.5, 5.4, 3.4], [6.75, 4.5, 3.5, 3.4]];
const LAMPS: [number, number][] = [[-2.75, 3], [5.5, 2.95], [-2.75, 6.2], [4.75, 6.3]];
function paving(p: Pack) {
  const { box, ball } = p;
  p.air = true;
  box(18, 0.17, 11, "#cfc6ae", 0, 0, 1.4, { r: 0.04, low: 0.2 });
  for (let i = 0; i < 16; i++) for (let k = 0; k < 10; k++) {
    const x = -8.28 + i * 1.1, z = -3.52 + k * 1.09;
    box(1.07, 0.06, 1.06, i > 7 && i < 10 && k > 4 ? STONE : "#efe9da", x, 0.14, z, { vary: 0.09 });
  }
  for (const [x, z, w, d] of YARD) { box(w, 0.08, d, "#cfc6ae", x, 0.19, z); box(w - 0.16, 0.06, d - 0.16, GRASS, x, 0.23, z, { r: 0.02 }); }
  // Flowers.
  times(60, (k) => { const [x, z, w, d] = YARD[k % 2]; ball(0.04, [C.paper, C.gold, CORAL, "#a3bf72"][k % 7 % 4], x + (noise(k, 2) - 0.5) * (w - 0.5), 0.32, z + (noise(k, 4) - 0.5) * (d - 0.5)); });
  p.air = false;
}
function courtyard(p: Pack) {
  const { rod, ball } = p;
  // Planters, benches and lamps.
  bench(p, -1.5, BASE, 6.35); bench(p, 2.9, BASE, 6.35); bench(p, 4.6, BASE, 4.6, PI / 2);
  for (const [x, z] of LAMPS) { rod(0.035, 0.05, 1.75, SHOES, x, BASE, z, 8); ball(0.14, LAMP, x, BASE + 1.85, z, { glow: 0.25, kind: 1, wait: 0.35 + noise(x, z) * 0.3 }); rod(0.02, 0.1, 0.06, SHOES, x, BASE + 1.98, z, 10); }
  // Shrubs and a young tree.
  times(6, (k) => ball(0.3 - k % 3 * 0.05, k % 2 ? LEAF : C.pine, 5.7 + k * 0.42, 0.42, 5.5 + k % 2 * 0.35, { low: 0.4 }));
  tree(p, 7.7, 0.28, 3.7, 1.1, "#a3bf72", "#c5b45c");
}

const TOP = level(FLOORS), HOME = { x: (WING + SHAFT) / 2, z: 0.05 };
/** Where the garden's pieces start, and the mark. */
const GARDEN = 2;
function rooftop(bulbs: V3[]) {
  const p = pack(), { box, rod, ball } = p, w = SHAFT - WING + 0.4, d = DEEP + 0.6;
  p.part(HOME.x, TOP, HOME.z);
  box(w, 0.15, d, TERRA, 0, -0.14, 0, { r: 0.02 });
  times(24, (k) => box(0.02, 0.36, 0.02, STEEL, -w / 2 + 0.12 + k * (w - 0.24) / 23, 0.05, d / 2 - 0.12));
  box(w - 0.22, 0.03, 0.035, STEEL, 0, 0.4, d / 2 - 0.12);
  // The elevator comes up here too.
  box(SHAFT - RIGHT, 0.95, 1.7, GLASS, CAB.x - HOME.x, 0.05, CAB.z - 0.35, { glow: 0.12, kind: 1, wait: 0.2 }); box(SHAFT - RIGHT + 0.2, 0.08, 1.95, STEEL, CAB.x - HOME.x, 1, CAB.z - 0.35);
  const at = (x: number, z: number) => p.part(x, TOP + 0.07, z);
  for (const [x, z, s] of [[-5.3, -0.9, 1], [-3.2, -1.1, 0.85], [-5.4, 1.1, 0.7]]) { at(x, z); tree(p, 0, 0, 0, s, LEAF, "#3f8a6f"); }
  for (const [x, z] of [[-2, 1.5], [-0.4, -1.4], [3, -1.45]]) { at(x, z); plant(p, 1.2, STONE); }
  for (const [x, z] of [[-4.1, 0.9], [3.1, 1.35]]) { at(x, z); bench(p, 0, 0, 0); }
  // Lights on posts along the front.
  at(0, 1.75);
  times(5, (k) => rod(0.018, 0.018, 0.95, STEEL, -5.4 + k * 2.45, 0, 0, 5));
  wire(p, 33, -5.4, 0.306, 8, 0.95, 0, SHOES, (x, y, k) => { if (k % 2) { ball(0.05, LAMP, x, y - 0.045, 0, { kind: 1, wait: k / 60, glow: 0.1 }); bulbs.push([x, TOP + 0.03 + y, 1.75]); } });
  return p;
}
/** Cutting the mark is slow, so both models share one. */
let emblem: THREE.Group | undefined;
/** The mark, on its base and hung from two threads. */
const PLINTH = 1, EMBLEM = 2, THREADS = 3;
function brand() {
  const p = pack(), at = (y: number) => p.part(MID - 0.3, TOP + y, -0.25);
  at(0.08); p.box(4.5, 0.12, 0.95, C.paper, 0, 0, 0, { r: 0.03 });
  at(0.2); (emblem ??= mark()).children.forEach((o) => { const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>; p.shape(m.geometry, "#" + m.material.color.getHexString(), 0, 1.94, 0, { kind: 2 }, 1, 1.05, 1.05, 1.05); });
  at(0.2); for (const x of [-0.72, 0.72]) p.box(0.022, 14, 0.022, SHOES, x, 3.6);
  return p;
}

/** The crane is as tall as the building will be, so it stays put beside it and sets each ceiling down. */
const CRANE = { x: -7.5, z: -2.4, h: 15.4 };
function crane() {
  const p = pack(), { x: cx, z: cz, h } = CRANE;
  p.air = true;
  /** A ladder of rods on all four sides, standing at x. */
  const lattice = (w: number, h: number, n: number, x = 0) => {
    for (const s of [-w / 2, w / 2]) {
      for (const t of [-w / 2, w / 2]) p.box(0.05, h, 0.05, C.gold, x + s, 0, t);
      times(n, (k) => { const up = k % 2 ? 1 : -1; p.box(0.03, hypot(w, h / n), 0.03, C.gold, x + up * w / 2, k * h / n, s, { rz: up * atan2(w, h / n) }); });
    }
  };
  const mast = p.part(cx, BASE, cz); lattice(0.34, h - BASE, 28); p.box(0.9, 0.2, 0.9, STONE);
  const arm = p.part(cx, h, cz); lattice(0.26, 11, 22, -0.14);
  const jib = p.part(cx, h, cz);
  p.box(0.44, 0.4, 0.44, C.navy); 
  p.box(0.55, 0.5, 0.4, STEEL, -1.45, -0.3);
  const cord = p.part(cx, h, cz); p.box(0.025, 1, 0.025, STEEL);
  const hook = p.part(cx, h, cz); p.box(0.2, 0.16, 0.14, TERRA);
  const sling = p.part(cx, h, cz); for (const s of [-1, 1]) p.box(0.02, 2.86, 0.02, STEEL, s * 2.75, -0.8, 0, { rz: s * atan2(2.75, 0.8) });
  return { p, put(high: number, angle: number, reach: number, drop: number, load: number, up: number) {
    const down = high * up - h, back = up * -1.7, x = cos(angle) * reach * up, z = -sin(angle) * reach * up;
    p.pose(mast, 0, 0, 0, 1, high * up / h, 1);
    p.pose(jib, 0, down, 0, up, up, up, angle); p.pose(arm, cos(angle) * back, down, -sin(angle) * back, up, up, up, angle, 0, -PI / 2);
    p.pose(cord, x, down - drop, z, up, drop, up); p.pose(hook, x, down - drop - 0.1, z, up); p.pose(sling, x, down - drop - 0.18, z, load * up, load && 1, load && 1);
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
    const wall = ["#7d9fae", "#a9c4c1", C.mint, STEEL, "#cfc6ae", "#d5774c"][i % 6], rows = floor(h / 0.62), side = x > 0 ? -1 : 1;
    p.box(w, h, w, wall, 0, 0, 0, { r: 0.03, low: 0.35 }); p.box(w + 0.1, 0.1, w + 0.1, "#efe9da", 0, h, 0, { r: 0.02 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < 6; c++) {
      const more = { kind: 1, glow: 0.12, wait: noise(r * 6 + c, i) * 0.9 }, y = 0.3 + r * (h - 0.35) / rows, o = (c % 3 - 1) * w * 0.3;
      if (c < 3) p.card(w * 0.2, 0.36, GLASS, o, y, w / 2 + 0.02, more); else p.card(w * 0.2, 0.36, GLASS, side * (w / 2 + 0.02), y, o, { ...more, ry: side * PI / 2 });
    }
  });
  return p;
}
const SUN: V3 = [-6, 12.7, -26];
/** Everything we can see through: the glass, the light under the lamps and the evening sun. */
function clear(home: boolean) {
  const p = pack(), sky = p.part(SUN[0], SUN[1], SUN[2]);
  // The evening sun, cut from three sheets of paper.
  (home ? ["#cfe0c4", C.sand, "#f3c878"] : ["#fcefd2", "#fae0ae", "#f3c878"]).forEach((color, k) => p.shape(new THREE.CircleGeometry(8.6 - k * 1.9, 64), color, 0, 0, k * 0.2, { kind: 2, glow: 1 }));
  const panes = range(FLOORS).map((i) => {
    const n = p.part(0, level(i), 0), see = (w: number, h: number, x: number, y: number, z: number, alpha: number, ry = 0) => p.fade(p.card(w, h, GLASS, x, y, z, { ry }), (k) => alpha * (k > 1 ? 1.5 : 0.6));
    see(SHAFT - RIGHT - 0.1, F - 0.2, (SHAFT + RIGHT) / 2, 0, 1.03, 0.2); see(2.6, F - 0.2, SHAFT, 0, -0.28, 0.2, PI / 2);
    if (i) see(WIDE, 0.38, MID, 0.02, FRONT - 0.03, 0.12);
    return n;
  });
  return { p, sky, panes };
}
function lift() {
  const p = pack(), { box } = p, w = 1.1, d = 1.16, h = 1.52;
  const cab = p.part(CAB.x, 0, CAB.z);
  box(w, 0.06, d, C.gold, 0, -0.03); box(w, 0.07, d, C.gold, 0, h); box(w - 0.1, h - 0.05, 0.03, GLOW, 0, 0.03, -d / 2 + 0.03, { glow: 0.4 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.055, h, 0.055, C.gold, x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03));
  box(w - 0.12, 0.02, d - 0.12, LAMP, 0, h - 0.03, 0, { glow: 0.8 });
  const doors = [-1, 1].map((s) => { const n = p.part(CAB.x - w / 2, 0.03, CAB.z + s * d / 4); for (const o of [-1, 1]) box(0.025, h - 0.06, 0.04, C.honey, 0, 0, o * (d / 4 - 0.03)); for (const y of [0, 0.5, h - 0.1]) box(0.025, 0.04, d / 2 - 0.04, C.honey, 0, y); return n; });
  const ropes = p.part(CAB.x, 0, CAB.z); for (const x of [-0.1, 0.1]) box(0.018, 1, 0.018, SHOES, x, 0);
  return { p, put(y: number, open: number, roof: number) {
    p.pose(cab, 0, y); p.pose(ropes, 0, y + h, 0, 1, roof - y - h, 1);
    doors.forEach((n, i) => p.pose(n, 0, y, (i ? 1 : -1) * open * 0.44, 1, 1, mix(1, 0.3, open)));
  } };
}
/** Short strokes along every edge that isn't built yet. */
function outline({ flock, card }: Shop) {
  const x0 = WING, x1 = SHAFT, z0 = BACK, z1 = FRONT, list: { a: V3; along: number; storey: number }[] = [];
  const run = (from: number, to: number, n: number, put: (v: number) => V3, along: number, storey: number) => { times(n, (i) => list.push({ a: put(mix(from, to, (i + 0.5) / n)), along, storey })); };
  for (let f = 1; f <= FLOORS; f++) {
    const y = level(f);
    if (f < FLOORS) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [LEFT, z1], [RIGHT, z1]]) run(y, y + F, 6, (v) => [x, v, z], 1, f);
    if (f === 1) continue;
    for (const z of f === FLOORS ? [z0, z1] : [z1]) run(x0, x1, 28, (v) => [v, y, z], 0, f - 1);
    for (const x of [x0, x1]) run(z0, z1, 9, (v) => [x, y, v], 2, f - 1);
  }
  const p = pack(), paint = card(), mesh = flock((p.box(0.2, 0.045, 0.045, WHITE, 0, -0.022), p), list.length, () => WHITE, paint);
  list.forEach(({ a }, i) => mesh.life.setXY(i, a[1] / 13 + (a[0] + 6) * 0.012, 99));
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
type Sheet = ReturnType<Shop["sheet"]>;
type Storey = Floor & { people: Crowd; show: THREE.Object3D[]; order: number[]; a: number; met: number; here: boolean };

/** `home` is the building on the home page. It is seen from one spot and goes
    up at an even pace as `p` runs from 0 to 1. It is kept calm: no crane
    and nothing that drops from high up. */
function ross(home = false): Model {
  const shop = workshop(), { air, sheet, flock } = shop, site = enter(group([0, 0, 0]), "whole");
  const add = <T extends THREE.Object3D>(o: T) => { site.add(o); return o; };
  /* Pieces are cut one at a time, in quiet moments or just before they are
     needed. All at once they would hold up the page. */
  const steps: [from: number, cut: () => void][] = [];
  const seen: number[] = [];
  /** Whether a number has changed since the last frame. */
  const fresh = (k: number, v: number) => seen[k] !== v && (seen[k] = v, true);
  const cut = (i: number) => { if (i in steps) { steps.splice(i, 1)[0][1](); seen.length = 0; return true; } };
  const later = () => { (globalThis.requestIdleCallback ?? setTimeout)(() => { if (cut(0)) later(); }); };

  const plan = outline(shop), cab = lift(), hoist = crane(), tower = add(sheet(hoist.p));
  add(plan.mesh); add(sheet(cab.p));
  const glass = clear(home); glass.panes.forEach((k) => glass.p.pose(k, 0, 0, 0, 0)); add(sheet(glass.p, true));
  const floors: Storey[] = [], bulbs: V3[] = LAMPS.map(([x, z]) => [x, BASE + 1.88, z]);
  let pair: Crowd | undefined, yard: Crowd | undefined, up: Crowd | undefined, heads: Crowd | undefined;
  let garden: Sheet | undefined, sign: Sheet | undefined, city: Sheet | undefined, halo: ReturnType<typeof glows> | undefined;
  let puff: ReturnType<typeof flock> | undefined;
  /** Brings in some people, unseen until their time comes. */
  const people = (who: Who[], seed: number, far = true, high = false) => { const c = crowd(shop, who, seed); c.show.forEach((m) => { add(m).visible = false; m.castShadow = !high; }); c.far(far); return c; };
  const row = (n: number, x: number, step: number, z: number) => range(n).map((i): Who => ({ x: x + i * step + noise(i) * 0.3, z, face: noise(i, 4) - 0.5, act: i % 2 ? "cheer" : "wave", kind: i === 4 ? ROLL : STAND }));
  const hidden = (p: Pack) => { const m = add(sheet(p)); m.visible = m.castShadow = false; return m; };

  steps.push([-1, () => { const p = pack(); paving(p); courtyard(p); add(sheet(p)); }], [-1, () => { add(sheet(oak())); }]);
  cutFigures.forEach((f) => steps.push([-1, f]));
  [lobby, together, careers, social, wider, numbers].forEach((make, i) => steps.push([i ? i - 1 : -1, () => {
    const f = make(shop), { room, who, own = 0, more = [] } = f, mesh = sheet(room), crew = people(who, i * 50, home);
    mesh.position.y = level(i);
    [mesh, ...more].forEach(add);
    // Someone in a wheelchair is always one of the two who ride up first.
    const lead = who.findIndex((w, k) => k >= own && w.kind === ROLL), place = (k: number) => (k === lead ? -9 : who[k].x);
    floors[i] = { ...f, people: crew, show: [mesh, ...more, ...crew.show], order: range(who.length).slice(own).sort((a, b) => place(a) - place(b)), a: -1, met: -9, here: false };
    if (!i) pair = people([one(0.2, -0.26, 0.3 - PI / 2, C.teal, undefined, ROLL), one(-0.3, -0.34, -0.7, C.navy)], 7, home);
  }]));
  steps.splice(-5, 0, [5, () => { emblem ??= mark(); }]);
  // What comes last: the courtyard and the roof fill up, and leaders set off.
  steps.push([home ? 1.6 : 5, () => { yard = people([...range(8).flatMap((k) =>
    ring(k % 4 * 1.6 - 1.75 - (k >> 2) * 0.35, 3.65 + (k >> 2) * 1.4 + k % 2 * 0.1, 5, 0.46, (i) => (i === k % 4 && k % 2 ? { kind: ROLL } : i === 2 && k === 2 ? { cane: true } : i === 1 && k === 5 ? { act: "sign" } : {}))), ...row(8, -2.4, 0.86, 2.95)], 300); }],
  [5, () => { garden = hidden(rooftop(bulbs)); halo = add(glows(bulbs.length)); bulbs.forEach((b, i) => halo!.set(i, ...b, i < 4 ? 0.75 : 0.5, i < 4 ? 0.75 : 0.26)); halo.power(0); }],
  [5, () => { up = people([...ring(-2.4, 0.55, 4, 0.44), ...ring(2.35, 0.3, 4, 0.44, (i) => (i === 1 ? { kind: ROLL } : {})), ...row(6, -4.7, 1.7, 1.35)], 400, true, true); }],
  [5, () => { sign = hidden(brand()); const p = pack(); p.box(0.11, 0.012, 0.07, WHITE, 0, 0, 0, { glow: 0.12 }); puff = add(flock(p, 70, (i) => COATS[i % 5])); }]);
  if (!home) steps.push([5, () => { city = hidden(towers()); }], [5, () => { heads = people(CITY.map(({ x, z }, i): Who => ({ x, z, face: -atan2(x, 30), size: 2, act: i % 3 ? "cheer" : "wave", kind: i % 7 === 3 ? ROLL : STAND, cane: i === 12 })), 500, true, true); }]);
  later();

  const root = group([0, 0, 0], site), gold = new THREE.Color(C.gold), blue = new THREE.Color(BLUE), picks = [1, 0, 0];
  /** From inside the elevator to someone's place, turning the corner at the door. */
  const walk = ({ people: crew, who }: Storey, id: number, y: number, t: number, seat: number) => {
    const w = who[id], out = RIGHT - 0.12, a = clamp(t / 0.22), b = ease((t - 0.22) / 0.78), c = 1 - b, bend = mix(out, w.x, 0.8), side = CAB.z + 0.1;
    let x = mix(CAB.x + (SEATS[seat] ?? 0), out, a), z = side + 0.16 * (1 - a), face = -PI / 2;
    if (b) {
      const to = atan2(c * (bend - out) + b * (w.x - bend), b * (w.z - side)), turn = (w.face ?? 0) - to;
      x = c * c * out + 2 * b * c * bend + b * b * w.x; z = mix(side, w.z, b * b);
      face = to + atan2(sin(turn), cos(turn)) * ease(b, 0.6, 1);
    }
    crew.put(id, x, y, z, face, seat < 2 ? 1 : ease(t, 0, 0.16));
    crew.step(id, (a * 0.7 + b * hypot(w.x - out, w.z - side)) / STRIDE / (w.kind === ROLL ? 1.5 : 1), ease(t, 0, 0.1) + ease(t, 0.86, 1) * (w.kind === SIT ? 1 : -1));
  };
  const crop = () => (innerWidth < 768 ? 6 : 4.8 * innerHeight / min(innerWidth * 0.6, innerHeight - 142));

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
    if (innerWidth > 767) return { eye, at };
    const aside = 0.5 - 0.5 * clamp(way - 6);
    eye[0] += aside; at[0] += aside;
    return { eye: blend(at, eye, 0.89 - aside * 0.14), at };
  };

  return {
    root, views: [look(0), look(1)], look, alive: true,
    update({ p, time, pick, dt: passed, light }) {
      const u = home ? (p < 0.72 ? mix(0.3, 5.85, p / 0.72) : mix(5.85, 6.95, (p - 0.72) / 0.28)) : p * 7, dt = passed || 9;
      // Whatever is still missing here is cut now: all of it for a still picture, or as much as fits in this frame.
      const now = performance.now();
      while (cut(steps.findIndex(([from]) => u >= from)) && (!passed || performance.now() - now < 7));
      const moved = fresh(0, u);
      let stirs = moved;
      // The old choice packs up quickly while the new one starts.
      const field = pick % PICKS, shown = floor(pick / PICKS);
      picks.forEach((v, i) => { picks[i] = clamp(v + (i === shown ? dt / 1.9 : dt / -0.3)); stirs ||= v !== picks[i]; });

      const slow = home ? 1.5 : 1, start = home ? 0.62 : 0.42;
      const arrival = (i: number) => (i < 1 ? 1 : i === FLOORS ? clamp((u - 5.5) / 0.6) : clamp((u - i + start) / (home ? 1.12 : 0.84)));
      const dusk = ease(u, 5.75, 6.4), still = u < 5.55 && !home, low = still ? look(p).at[1] - crop() : 0, party = ease(u, 3.1, 3.4) * (1 - ease(u, 3.85, 4.1));
      air.time.value = time; air.dusk.value = dusk; air.wire.value = clamp((u - 3.12) / 0.3 / slow);
      light.sun = 1 - party * 0.3 - dusk * 0.05; light.sky = 1 - party * 0.2 - dusk * 0.3;
      light.from = [-9 - dusk * 5, 17 - dusk * 6.5, 11 + dusk * 2];
      if (dusk > 0.5) { light.warm = "#ffc183"; light.cool = "#c6d2f2"; }
      Object.assign(light.lamp, { at: [MID, 1.6, 3.6], power: dusk * 12 });

      let load = 0, hookUp = 0, hookAt = 0;
      floors.forEach((f, i) => {
        const a = arrival(i), v = u - i, n = f.order.length, crew = f.people;
        // Floors far below the picture aren't drawn.
        const here = a > 0.002 && level(i + 1) > low, met = here ? v : -9, on = here ? 1 : 0;
        f.show.forEach((o) => { o.visible = here; });
        // On the way out the floors get small one by one.
        if (moved) crew.far(home || u > 5.5 + i * 0.12);
        glass.p.pose(glass.panes[i], 0, 0, 0, on, on * ease(a, 0.2, 0.7), on);
        if (here && a !== f.a) erect(f.room, f.a = a, i, home);
        air.lamps.value[i] = (i ? ease(a, 0.68, 0.84) : 1) * (0.2 + 0.7 * dusk + (i === 3 ? party * 0.4 : 0));
        if (met !== f.met && min(met, f.met) < 1.2 * slow) f.order.forEach((id, j) => {
          const rides = i > 0 && j < 2, t = i ? clamp((v - 0.05 - (j / n) * 0.2 * slow) / (0.24 * slow)) : 1;
          if (here && t > 0) walk(f, id, level(i) + 0.03, t, rides ? j : 9);
          else if (here && rides && v > -0.5) { crew.put(id, CAB.x + SEATS[j], level(i - 1 + ease(v, -0.34, 0)) + 0.06, CAB.z + 0.26, -PI / 2, ease(v, -0.46, -0.38)); crew.step(id, 0, 0); }
          else crew.put(id);
        });
        f.met = met;
        if ((here || f.here) && f.act?.({ u, v: here ? v / slow : -1, time, dt, field, picks, here }, crew) === true) stirs = true;
        f.here = here;
        // People on the move have moving shadows.
        if (here && (i === 3 || i === 4) && v > 0) stirs = true;
        if (!i) return;
        const w = ease(a, 0, 0.3) * (1 - ease(a, 0.7, 1));
        hookUp += w; hookAt += w * (level(i + 1) + 2.9 - 1.9 * ease(a, 0.38, 0.64)); load += ease(a, 0.2, 0.36) * (1 - ease(a, 0.64, 0.7));
      });

      // The roof, its garden and the mark, which comes last.
      const a = arrival(FLOORS), set = ease(u, 6.12, 6.52), w = ease(a, 0, 0.12) * (1 - ease(a, 0.7, 0.9)), drop = (home ? 0.45 : 1.9) * (1 - ease(a, 0.25, 0.7));
      hookUp += w; hookAt += w * (TOP + 1 + drop); load += ease(a, 0.05, 0.25) * (1 - ease(a, 0.7, 0.76));
      const show = ({ show }: Crowd, on: boolean) => show.forEach((o) => { o.visible = on; });
      if (fresh(1, max(u, 5.45))) {
        if (garden) {
          const open = ease(a, 0.02, 0.24), { p } = garden;
          garden.visible = open > 0;
          p.pose(1, 0, drop, 0, open, 1, open);
          for (let k = GARDEN; k < p.homes.length; k++) p.pose(k, 0, 0, 0, spring(u, 5.9 + k * 0.03, 6.1 + k * 0.03));
        }
        halo?.power(ease(u, 6.1, 6.5) * 0.9);
        if (sign && puff) {
          // Down on two threads, then a soft bounce and a puff of paper. On the home page it only settles in.
          const rung = clamp((u - 6.5) / 0.28), bounce = home ? 0 : sin(rung * 13) * (1 - rung) ** 2 * 0.05, high = (1 - set) * (home ? 0.7 : 7), grow = home ? ease(u, 6.12, 6.45) : 1, off = ease(u, 6.56, 6.76), q = clamp((u - 6.5) / 0.4), { p } = sign;
          sign.visible = set > 0.002; puff.visible = q > 0 && !home;
          p.pose(PLINTH, 0, 0, 0, ease(u, 6.05, 6.2));
          p.pose(EMBLEM, 0, high, 0, grow + bounce, grow - bounce * 1.4, grow + bounce, 0.18 + high * 0.07);
          p.pose(THREADS, 0, high + off * 12, 0, off < 1 && !home ? 1 : 0, undefined, undefined, 0.18 + high * 0.07);
          times(70, (k) => {
            const t = noise(k, 2) * 6.28, r = (0.5 + noise(k, 3)) * 2.6 * (1 - (1 - q) ** 2.4), s = q && 1 + noise(k, 7) * 0.9;
            puff!.put(k, MID - 0.3 + cos(t) * r * 1.2, TOP + 0.13 + (3.2 + noise(k, 5) * 10) * q * (1 - q) * (1 - q * 0.3), clamp(sin(t) * r - 0.1, -1.6, 1.62), s, s, s, k + q * 6, (1 - q) * 9 * noise(k, 8));
          });
        }
        if (up && fresh(2, clamp(u, 6.2, 6.8))) { show(up, u > 6.2); up.who.forEach((w, k) => up!.put(k, w.x, TOP + 0.07, w.z, w.face, spring(u, 6.2 + k * 0.02, 6.32 + k * 0.02))); }
        if (city && heads && fresh(3, clamp(u, 5.6, 6.95))) {
          city.visible = u > 5.6; show(heads, u > 6.6);
          CITY.forEach(({ h, wait }, k) => { const w = heads!.who[k]; city!.p.pose(k + 1, 0, 0, 0, 1, ease(u, 5.75 + wait * 0.35, 6.3 + wait * 0.35), 1); heads!.put(k, w.x, h + 0.1, w.z, w.face, spring(u, 6.62 + wait * 0.16, 6.74 + wait * 0.16)); });
        }
        glass.p.pose(glass.sky, 0, 7 - ease(u, 5.8, 6.7) * 7, 0, 0.6 + dusk * 0.4);
      }
      const full = clamp(home ? (u - 2.2) / 4 : (u - 5.75) / 0.7);
      if (yard && fresh(4, full)) { show(yard, full > 0); yard.who.forEach((w, k) => yard!.put(k, w.x, BASE, w.z, w.face, spring(full, noise(k, 12) * 0.8, noise(k, 12) * 0.8 + 0.2))); }
      // Dashes go as the pieces arrive.
      if (fresh(5, clamp(u, 1.5, 2))) plan.paint.color.lerpColors(gold, blue, home ? 1 : ease(u, 1.5, 2));
      const stay = range(FLOORS + 1).map((i) => { const t = clamp(1.25 - arrival(i) * 3.4); return fresh(6 + i, t) ? t : -1; });
      if (max(...stay) >= 0) plan.list.forEach(({ a: [x, h, z], along, storey }, i) => { const t = stay[storey]; if (t >= 0) plan.mesh.put(i, x, h, z, t, t, t, along === 2 ? PI / 2 : 0, 0, along === 1 ? PI / 2 : 0); });

      // The crane turns aside a little while it waits, and folds down when it is done.
      const gone = ease(u, 6.02, 6.3), idle = 1 - clamp(hookUp);
      // It climbs once, while it's out of sight.
      const high = home ? CRANE.h : mix(CRANE.h, 19.5, ease(u, 2, 3));
      hoist.put(high, idle * (home ? 0.3 : mix(0.3, 2.6, ease(u, 0.2, 0.55))) + gone * 1.2 - 0.29, 8.3 - idle * 1.6, mix(high - hookAt / (hookUp || 1), 1, idle), load, 1 - gone);
      tower.visible = gone < 1 && !home;

      // The elevator: up with each new floor, then on its own round, up and down with a stop at every floor.
      let ride = 0, open = 0;
      for (let i = 1; i < FLOORS; i++) { ride += ease(u - i, -0.34, 0); open += ease(u - i, 0, 0.06) * (1 - ease(u - i, home ? 0.5 : 0.58, home ? 0.6 : 0.66)); }
      const own = ease(u, 6.2, 6.8), m = time / 3.4, t = m % 1, stop = (k: number) => abs(5 - floor(k) % 10), y = level(mix(ride, mix(stop(m), stop(m + 1), ease(t, 0.62, 1)), own));
      cab.put(y, own === 1 ? ease(t, 0.02, 0.12) * (1 - ease(t, 0.46, 0.58)) : open * (1 - own), level(clamp(floor(u + start + 0.6), 1, FLOORS)) - 0.2);
      const both = ease(u, 0.56, 0.64) * (still && u > 5 ? 1 - ease(picks[1], 0, 0.3) * ease(u, 5, 5.05) : 1);
      if (pair) { show(pair, both > 0); if (both) pair.who.forEach((w, k) => pair!.put(k, CAB.x + w.x, y + 0.06, CAB.z + w.z, w.face, both)); }

      return stirs || own > 0;
    },
  };
}
export const models: Models = { world: () => ross(), home: () => ross(true) };
