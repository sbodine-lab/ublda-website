import * as THREE from "three";
import { clamp, ease, group, many, mix, paint, rider, rod, size, solid, turn, C, type Frame, type V3, type View } from "./kit";
import { fuse, sitter } from "./shim";

/* Pieces that the event scenes share. */
/** Grows from 0 to 1, goes a little past it and settles. */
export const pop = (v: number, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a)) - 1;
  return 1 + 2.7 * t ** 3 + 1.7 * t * t;
};

type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
export const TAU = Math.PI * 2, RUST = "#c4704a", SKIN = ["#e8c9a0", "#8a5a3c", "#c4926a"];
/* Close neighbors of the palette: two woods, two blues, a green, a red and lamplight. */
export const WOOD = "#b07b45", OAK = "#8a5a34", BLUE = "#2b72a8", DEEP = "#174a72", FERN = "#2f6b57", TOMATO = "#c4552d", CREAM = "#fff1c9", LIT = "#ffcf7a";
const none: V3 = [0, 0, 0];
/** How far an option has come since it was picked, from 0 to 1 over two seconds. It undoes the
    engine's easing, so a scene can play at its own pace. Whatever leaves stays finished. */
export const played = ({ on, pick }: Frame, i: number) => (pick === i && on(i) < 1 ? clamp(-Math.log(1 - on(i)) / 7.2) : 1);
export const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { m.castShadow = false; }); return o; };
/** Shows something at a size, and hides it when it has none. */
export const grow = (o: THREE.Object3D, t: number) => { o.visible = t > 0.001; o.scale.setScalar(Math.max(t, 0.001)); };
export const fade = (m: THREE.Mesh, by: number) => { (m.material as THREE.Material).opacity = by; };
export const shines = (m: THREE.Mesh, color: string, by = 1) => { const k = m.material as THREE.MeshStandardMaterial; k.emissive.set(color); k.emissiveIntensity = by; m.castShadow = false; };
/** A figure that turns and leans from the hips. */
export const hips = (o: THREE.Object3D) => group([0, 0.5, 0], group([0, -0.5, 0], still(o)));

/** A card cut along an outline, written with the letters of an SVG path: M, L and Q. */
export const card = (d: string, color: string, z = 0, h = 0.03, x = 0, y = 0) => {
  const edge: THREE.Vector2[] = [];
  for (const step of d.match(/[A-Z][^A-Z]*/g)!) {
    const [a, b, c = a, e = b] = step.slice(1).split(" ").map(Number), from = edge[edge.length - 1];
    if (step[0] === "Q") for (let i = 1; i < 6; i++) { const t = i / 6, u = 1 - t; edge.push(new THREE.Vector2(u * u * from.x + 2 * u * t * a + t * t * c, u * u * from.y + 2 * u * t * b + t * t * e)); }
    edge.push(new THREE.Vector2(c, e));
  }
  if (THREE.ShapeUtils.isClockWise(edge)) edge.reverse();
  const at = ({ x: u, y: v }: THREE.Vector2, w: number): V3 => [x + u, y + v, z + w], [low, high] = [-h / 2, h / 2], it = press().color(color);
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(edge, [])) it.quad(at(edge[i], high), at(edge[j], high), at(edge[k], high)).quad(at(edge[k], low), at(edge[j], low), at(edge[i], low));
  edge.forEach((q, i) => { const r = edge[(i + 1) % edge.length]; it.quad(at(q, low), at(r, low), at(r, high), at(q, high)); });
  return it.mesh();
};
/** Turned on a lathe, from the outline of one side. */
export const lathe = (points: number[][], color: string, at = none, sides = 20) => solid(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), color, at);
/** A small ball. The kit's is made for heads. */
export const ball = (r: number, color: string, at = none) => solid(new THREE.SphereGeometry(r, 14, 10), color, at);
/** A coin of card facing +z. */
export const disc = (r: number, color: string, x = 0, y = 0, z = 0, h = 0.03) => { const m = turn(press().color(color).plate(r, h).mesh(), 0, Math.PI / 2); m.position.set(x, y, z); return m; };
export const bubble = (color: string, side: number, ...sign: THREE.Object3D[]) => own({}, 
  card(`M-.54 0L-.2 0L${side * -0.3} -.34L.2 0L.54 0Q.78 0 .78 .24L.78 .8Q.78 1.04 .54 1.04L-.54 1.04Q-.78 1.04 -.78 .8L-.78 .24Q-.78 0 -.54 0`, color, 0, 0.12), ...sign);
export const dots = (color: string) => [-0.36, 0, 0.36].map((x) => disc(0.09, color, x, 0.52, 0.05));
/** A cloud of stacked card. */
export const cloud = (w: number, k: number) => {
  const c = press().color(C.paper);
  [1, 0.76, 0.42].forEach((s, i) => c.plate((a) => w * s * (0.74 + 0.1 * Math.sin(a * 5 + s * 9 + k) + 0.28 * Math.abs(Math.sin(a + 0.1 * k))), 0.17, w * 0.07 * i, i * 0.19, -0.03 * i * i, 40));
  return flat(c.mesh());
};

/** A whole scene. The ground comes up first and goes away last. */
export const stage = (ground: THREE.Object3D, ...rest: THREE.Object3D[]) => { ground.userData.first = true; return group(none, ground, ...rest); };
/** Pieces fused into one mesh with a paint of its own. */
export function own(more: THREE.MeshStandardMaterialParameters, ...parts: THREE.Object3D[]) {
  const mesh = press().mesh(...parts);
  mesh.material.setValues(more);
  return mesh;
}
/** A figure as one mesh. One with see-through or printed parts goes to the kit. */
export function still(o: THREE.Object3D) {
  let plain = true;
  o.traverse((c) => { const k = (c as Mesh).material; if (k && (k.map || k.transparent)) plain = false; });
  return plain ? own({}, o) : fuse(o);
}
/** Pieces that shine in one color. */
export function lamp(color: string, shine: number, ...parts: THREE.Object3D[]) {
  const mesh = own({ vertexColors: false, color, emissive: color, emissiveIntensity: shine }, ...parts);
  mesh.castShadow = false;
  return mesh;
}
/** Many copies of a finished piece, colors and all. */
export function copies(n: number, ...parts: THREE.Object3D[]) {
  const mesh = many(own({}, ...parts).geometry, n, "#ffffff");
  (mesh.material as THREE.MeshStandardMaterial).vertexColors = true;
  return mesh;
}

/** Copies the corners of a piece to where they are in the whole. */
function take(p: ArrayLike<number>, q: ArrayLike<number>, k: ArrayLike<number> | undefined, { r, g, b }: THREE.Color, e: number[], f: number[], pos: Float32Array, up: Float32Array, ink: Float32Array, at: number) {
  for (let i = 0, o = at; i < p.length; i += 3, o += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], a = q[i], c = q[i + 1], d = q[i + 2], u = f[0] * a + f[3] * c + f[6] * d, v = f[1] * a + f[4] * c + f[7] * d, w = f[2] * a + f[5] * c + f[8] * d, l = Math.sqrt(u * u + v * v + w * w) || 1;
    pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    up[o] = u / l; up[o + 1] = v / l; up[o + 2] = w / l;
    ink[o] = k ? k[i] : r; ink[o + 1] = k ? k[i + 1] : g; ink[o + 2] = k ? k[i + 2] : b;
  }
}

function link(steps: ArrayLike<number> | undefined, count: number, from: number, order: Uint32Array, at: number) {
  for (let i = 0; i < count; i++) order[at + i] = from + (steps ? steps[i] : i);
}

/** Cuts card straight into one mesh, corner by corner, and takes in finished pieces
    where they stand. That is many times quicker than making and merging each one. */
export function press() {
  let n = 0, m = 0, pos = new Float32Array(288), up = new Float32Array(288), ink = new Float32Array(288), order = new Uint32Array(144);
  const shade = new THREE.Color();
  const wider = <T extends Float32Array | Uint32Array>(a: T, to: number) => { const b = new (a.constructor as new (n: number) => T)(to); b.set(a); return b; };
  const room = (corners: number, steps: number) => {
    if ((n + corners) * 3 > pos.length) { const to = Math.max(pos.length * 2, (n + corners) * 3); pos = wider(pos, to); up = wider(up, to); ink = wider(ink, to); }
    if (m + steps > order.length) order = wider(order, Math.max(order.length * 2, m + steps));
  };
  const put = (x: number, y: number, z: number, u: number, v: number, w: number) => {
    const i = n++ * 3;
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; up[i] = u; up[i + 1] = v; up[i + 2] = w; ink[i] = shade.r; ink[i + 1] = shade.g; ink[i + 2] = shade.b;
  };
  /** Corners run counterclockwise as seen from outside. Without the last one it's a triangle. */
  const quad = (a: V3, b: V3, c: V3, d?: V3) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1, k = n;
    room(4, 6);
    put(a[0], a[1], a[2], x / l, y / l, z / l); put(b[0], b[1], b[2], x / l, y / l, z / l); put(c[0], c[1], c[2], x / l, y / l, z / l);
    order[m++] = k; order[m++] = k + 1; order[m++] = k + 2;
    if (d) { put(d[0], d[1], d[2], x / l, y / l, z / l); order[m++] = k; order[m++] = k + 2; order[m++] = k + 3; }
  };
  /** Four corners below, four above, both counterclockwise from above. */
  const block = (l: V3[], h: V3[]) => { quad(h[0], h[1], h[2], h[3]); l.forEach((_, i) => quad(l[i], l[(i + 1) % 4], h[(i + 1) % 4], h[i])); };
  const it = {
    color(c: string) { shade.set(c); return it; },
    quad(a: V3, b: V3, c: V3, d?: V3) { quad(a, b, c, d); return it; },
    /** A box on its base, turned around its middle. */
    box(w: number, h: number, d: number, x = 0, y = 0, z = 0, a = 0) {
      const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, up: number): V3 => [x + u * w * c + v * d * s, y + up, z - u * w * s + v * d * c];
      const ring = (up: number) => [at(-0.5, 0.5, up), at(0.5, 0.5, up), at(0.5, -0.5, up), at(-0.5, -0.5, up)];
      block(ring(0), ring(h));
      return it;
    },
    /** A thin square bar between two points. */
    bar([x, y, z]: V3, [u, v, w]: V3, r: number) {
      const way = new THREE.Vector3(u - x, v - y, w - z).normalize(), { x: a, y: b, z: c } = new THREE.Vector3(0, Math.abs(way.y) > 0.9 ? 0 : r, Math.abs(way.y) > 0.9 ? r : 0).cross(way).setLength(r), { x: d, y: e, z: f } = way.cross(new THREE.Vector3(a, b, c));
      const end = (i: number, j: number, k: number): V3[] => [[i - a + d, j - b + e, k - c + f], [i + a + d, j + b + e, k + c + f], [i + a - d, j + b - e, k + c - f], [i - a - d, j - b - e, k - c - f]];
      const p = end(x, y, z), q = end(u, v, w);
      p.forEach((_, i) => quad(p[i], q[i], q[(i + 1) % 4], p[(i + 1) % 4]));
      return it;
    },
    /** A thin line along a curve. Each of its n parts has 24 corners in the drawing order. */
    line(at: (t: number) => V3, r: number, n = 16) { for (let i = 0; i < n; i++) it.bar(at(i / n), at((i + 1) / n), r); return it; },
    /** A flat card with a round or wavy outline. With `top` below 1 it tapers, down to a cone. */
    plate(r: number | ((a: number) => number), h: number, x = 0, y = 0, z = 0, sides = 24, top = 1) {
      const at = (i: number, k: number, up: number): V3 => { const a = (i / sides) * Math.PI * 2, q = (typeof r === "number" ? r : r(a)) * k; return [x + Math.sin(a) * q, y + up, z + Math.cos(a) * q]; };
      for (let i = 0; i < sides; i++) {
        quad(at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, top, h), top ? at(i, top, h) : undefined);
        // A round side is smooth. Wavy ones, cones and lumps keep their folds.
        if (top && sides > 9 && typeof r === "number") for (let k = 1; k < 5; k++) { const q = (n - k) * 3, l = Math.hypot(pos[q] - x, pos[q + 2] - z); up[q] = (pos[q] - x) / l; up[q + 1] = 0; up[q + 2] = (pos[q + 2] - z) / l; }
        if (top) quad(at(i, top, h), at(i + 1, top, h), [x, y + h, z]);
      }
      return it;
    },
    /** Part of a ring around a point on the z axis, `a` to each side of the front. */
    arc(from: number, to: number, a: number, h: number, y: number, z: number, n = 24) {
      const at = (i: number, r: number, up: number): V3 => { const q = mix(-a, a, i / n); return [Math.sin(q) * r, y + up, z + Math.cos(q) * r]; };
      for (let i = 0; i < n; i++) {
        const j = i + 1;
        quad(at(i, to, h), at(j, to, h), at(j, from, h), at(i, from, h)); quad(at(i, to, 0), at(j, to, 0), at(j, to, h), at(i, to, h)); quad(at(j, from, 0), at(i, from, 0), at(i, from, h), at(j, from, h));
      }
      quad(at(0, from, 0), at(0, to, 0), at(0, to, h), at(0, from, h)); quad(at(n, to, 0), at(n, from, 0), at(n, from, h), at(n, to, h));
      return it;
    },
    /** A strip of card along a path. Its sides reach down as far as `deep`, but not below the ground. */
    strip(path: THREE.Vector3[], w: number, top: string, side = "", deep = 0, lift = 0, keep = (i: number) => i >= 0) {
      const rib = path.map((d, i): V3[] => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = (Math.hypot(b.x - a.x, b.z - a.z) * 2) / w, x = (b.z - a.z) / l, z = (a.x - b.x) / l, y = d.y + lift, low = Math.max(0, d.y - deep);
        return [[d.x + x, y, d.z + z], [d.x - x, y, d.z - z], [d.x - x, low, d.z - z], [d.x + x, low, d.z + z]];
      });
      for (let i = 1; i < path.length; i++) if (keep(i - 1)) {
        const u = rib[i - 1], v = rib[i];
        shade.set(top); quad(u[1], v[1], v[0], u[0]);
        if (deep) { shade.set(side); quad(v[1], u[1], u[2], v[2]); quad(u[0], v[0], v[3], u[3]); }
      }
      return it;
    },
    /** The finished mesh, with any other pieces taken in. */
    mesh(...parts: THREE.Object3D[]) {
      const turned = new THREE.Matrix3();
      parts.forEach((part) => {
        part.updateMatrixWorld(true);
        part.traverse((c) => {
          if (!(c instanceof THREE.Mesh)) return;
          const { index, attributes: { position, normal, color } } = c.geometry as THREE.BufferGeometry, p = position.array, q = normal.array, steps = index?.array, count = steps?.length ?? position.count;
          room(position.count, count);
          take(p, q, color?.array, (c.material as THREE.MeshStandardMaterial).color, c.matrixWorld.elements, turned.getNormalMatrix(c.matrixWorld).elements, pos, up, ink, n * 3);
          link(steps, count, n, order, m);
          n += position.count; m += count;
        });
      });
      const g = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(order.slice(0, m), 1));
      [["position", pos], ["normal", up], ["color", ink]].forEach(([name, a]) => g.setAttribute(name as string, new THREE.BufferAttribute((a as Float32Array).slice(0, n * 3), 3)));
      return solid(g, paint("#ffffff", { vertexColors: true })) as Mesh;
    },
  };
  return it;
}

/** A flag on a pole behind it. It goes up as `up` runs from 0 to 1, unrolls with `open` and waves on. */
export function flag(color: string) {
  const cloth = new THREE.PlaneGeometry(1.35, 0.8, 9, 1).translate(0.7, 0, 0), at = cloth.attributes.position, rest = at.array.slice(), mesh = flat(solid(cloth, paint(color, { side: THREE.DoubleSide })));
  const wave = (time: number, up: number, open: number) => {
    mesh.visible = up > 0.01;
    if (!mesh.visible) return;
    for (let i = 0; i < at.count; i++) {
      const x = rest[i * 3];
      at.setXYZ(i, x * Math.max(open, 0.05), rest[i * 3 + 1] * mix(0.5, 1, up) - x * 0.06, (Math.sin(x * 4.2 - time * 4) * 0.1 + (1 - open) * 0.2 * Math.sin(x * 14)) * x);
    }
    at.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  return { mesh, wave };
}

type Shot = [turn: number, tilt: number, far: number, x: number, y: number, z: number];
/** A camera that swings around the model from a to c, drawn toward b on the way. */
export function swing(a: Shot, b: Shot, c: Shot) {
  const s = [...a], view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  const look = (p: number) => {
    const t = p * p * (3 - 2 * p);
    for (let i = 0; i < 6; i++) s[i] = mix(mix(a[i], b[i], t), mix(b[i], c[i], t), t);
    const flat = Math.cos(s[1]) * s[2];
    for (let i = 0; i < 3; i++) view.at[i] = s[i + 3];
    view.eye[0] = s[3] + Math.sin(s[0]) * flat; view.eye[1] = s[4] + Math.sin(s[1]) * s[2]; view.eye[2] = s[5] + Math.cos(s[0]) * flat;
    return view;
  };
  return { shot: s, model: { look, views: [view, view] as [View, View], alive: true } };
}

/** A plain chair for a `sitter`, facing +z with its seat 0.5 high. */
export const chair = (color: string, legs: string = C.navy) => press().color(color).box(0.56, 0.08, 0.54, 0, 0.42, 0).box(0.54, 0.46, 0.07, 0, 0.66, -0.27)
  .color(legs).box(0.05, 0.42, 0.05, -0.22, 0, 0.21).box(0.05, 0.42, 0.05, 0.22, 0, 0.21).box(0.05, 0.7, 0.05, -0.22, 0, -0.26).box(0.05, 0.7, 0.05, 0.22, 0, -0.26).mesh();

/** Four people at a round table. The object in the middle changes with each choice. */
export function table(things: THREE.Group[], { top, foot, people }: { top: string; foot: string; people: string[] }) {
  const holders = things.map((thing) => group([0, 1.5, 0.15], thing));
  const edge = top === C.paper ? C.honey : C.paper;
  // Where they sit, which way they look and how big they are
  const seats = [[-3.75, 0.95, 0.24, 1.72], [-2.3, -2.85, 0.62, 1.78], [2.3, -2.85, -0.62, 1.7], [3.75, 0.85, -1.36, 1.74]];
  // Everyone has a notepad, a pencil and a microphone in front of them.
  const setting = (angle: number, color: string) => turn(group([0, 1.5, 0],
    press().color(color).box(0.5, 0.035, 0.5, 0.2, 0, 2.31).color(edge).box(0.44, 0.02, 0.42, 0.2, 0.035, 2.33).color(foot).box(0.035, 0.03, 0.36, 0.32, 0.055, 2.33, 0.5)
      .plate(0.13, 0.05, -0.36, 0, 2.2, 14).bar([-0.36, 0.04, 2.2], [-0.36, 0.36, 2.32], 0.016).mesh(ball(0.062, C.gold, [-0.36, 0.38, 2.33]))), angle);
  // They lean from the hips, and only the wheelchair moves with its owner.
  const bodies = people.map((color, i) => hips(i ? sitter(color) : rider(color, C.sand, foot)));
  return {
    parts: [
      group(none, own({}, rod(2.75, 2.75, 0.08, top, [0, 1.42, 0], 56), rod(2.7, 2.62, 0.12, edge, [0, 1.3, 0], 56),
        rod(0.24, 0.3, 1.2, foot, [0, 0.12, 0], 20), rod(0.62, 0.24, 0.24, foot, [0, 1.06, 0], 24), rod(1.2, 1.35, 0.14, foot, [0, 0, 0], 40),
        ...seats.map(([x, z], i) => setting(Math.atan2(x, z), people[i]))), ...holders),
      ...seats.map(([x, z, look, s], i) => group([x, 0, z], size(turn(group(none, bodies[i], ...(i ? [chair(edge, foot)] : [])), look), s))),
    ],
    change({ on, time }: Frame) {
      let swap = 0;
      for (let i = 0; i < holders.length; i++) {
        const h = holders[i], t = on(i), s = pop(t, 0.5, 1);
        h.visible = t > 0.51;
        h.scale.setScalar(Math.max(s, 0.0001));
        h.position.y = 1.5 + Math.sin(ease(t, 0.5, 0.97) * Math.PI) * 0.5;
        h.rotation.y = (1 - ease(t, 0.5, 0.97)) * -0.9;
        swap = Math.max(swap, Math.sin(Math.PI * t));
      }
      // Everyone leans in as the object changes.
      for (let i = 0; i < 4; i++) {
        const lean = swap * 0.13 + Math.sin(time * 0.8 + i * 1.9) * 0.02, body = bodies[i];
        if (i) body.rotation.x = lean; else body.rotation.z = -lean * 0.4;
        body.rotation.y = Math.sin(time * 0.5 + i * 2.4) * 0.06;
      }
    },
  };
}

