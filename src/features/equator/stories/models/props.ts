import * as THREE from "three";
import { C, again, ball, box, cut, fuse, group, many, noise, paint, polygon, range, rod, size, solid, turn, type Color, type V3 } from "./base";

/* Ready-made things for models. Each is one or two drawings. */
const id = (...parts: (Color | number | undefined)[]) => parts.map((p) => (p instanceof THREE.Material ? p.uuid : p)).join();

/* ---- Outdoors ---- */
export function tree(color: Color = C.pine, h = 1) {
  const kind = Math.floor(noise(h * 10) * 3);
  return size(again("tree" + id(color, kind), () => {
    const lump = (r: number, x: number, y: number, z: number) => { const b = solid(new THREE.IcosahedronGeometry(r, 2), color, [x, y, z]); b.scale.y = 1.12; return b; };
    const crown = [
      [lump(0.44, 0, 1.24, 0), lump(0.34, 0.2, 1.58, 0.05), lump(0.3, -0.24, 1.48, -0.06), lump(0.24, -0.02, 1.84, 0)],
      [lump(0.46, 0, 1.36, 0), lump(0.3, 0.28, 1.14, 0.1), lump(0.3, -0.27, 1.2, 0.06), lump(0.33, 0.02, 1.7, -0.04)],
      [lump(0.4, 0.1, 1.2, 0.02), lump(0.36, -0.16, 1.42, 0), lump(0.33, 0.14, 1.66, -0.04)],
    ][kind];
    const branch = (x: number, tip: number) => turn(rod(0.02, 0.035, 0.34, "#5b4027", [x, 0.62, 0]), 0, 0, tip);
    return fuse(group([0, 0, 0], rod(0.05, 0.085, 0.95, "#5b4027"), branch(0.02, -0.7), branch(-0.02, 0.65), ...crown), 0.3);
  }), h);
}
export function pine(color: Color = C.pine, h = 1) {
  return size(again("pine" + id(color), () => fuse(group([0, 0, 0], rod(0.07, 0.11, 0.55, "#5b4027"), ...range(5).map((i) => {
    // Each skirt of needles hangs in points.
    const g = new THREE.ConeGeometry(0.74 - i * 0.12, 0.8 - i * 0.03, 18, 1, true).translate(0, 0.4, 0), at = g.attributes.position;
    for (let k = 0; k < at.count; k++) if (at.getY(k) < 0.1 && k % 2) at.setXYZ(k, at.getX(k) * 0.84, at.getY(k) + 0.1, at.getZ(k) * 0.84);
    g.computeVertexNormals();
    const skirt = solid(g, color, [0, 0.34 + i * 0.41, 0]); skirt.rotation.y = i * 0.6;
    const under = solid(new THREE.CircleGeometry(0.62 - i * 0.1, 18).rotateX(Math.PI / 2), color, [0, 0.45 + i * 0.41, 0]);
    return group([0, 0, 0], skirt, under);
  })), 0.4)), h);
}
export const bush = (color: Color = C.pine, h = 1) => size(again("bush" + id(color), () => fuse(group([0, 0, 0], ...[[0, 0.2, 0, 0.27], [0.24, 0.15, 0.04, 0.2], [-0.23, 0.14, 0.03, 0.19], [0.05, 0.14, 0.2, 0.17]].map(([x, y, z, r]) => solid(new THREE.IcosahedronGeometry(r, 2), color, [x, y, z]))), 0.35)), h);
export function house({ wall = C.paper, roof = C.navy, door = C.gold, pane = C.teal }: { wall?: Color; roof?: Color; door?: Color; pane?: Color } = {}, s = 1) {
  return size(again("house" + id(wall, roof, door, pane), () => {
    const slope = cut(polygon([[-1.06, 0.9], [0, 1.78], [1.06, 0.9], [0.98, 0.82], [0, 1.63], [-0.98, 0.82]]), 1.66, roof, [0, 0, 0], 0.012);
    const pane1 = (x: number, z = 0.7) => group([x, 0.4, z], box(0.4, 0.44, 0.05, "#fffdf6", [0, 0, 0], 0.01), box(0.3, 0.33, 0.07, pane, [0, 0.055, 0], 0.005), box(0.025, 0.33, 0.085, "#fffdf6", [0, 0.055, 0], 0), box(0.3, 0.025, 0.085, "#fffdf6", [0, 0.21, 0], 0), box(0.46, 0.05, 0.12, "#fffdf6", [0, -0.03, 0.02], 0.01));
    const tiles = [-1, 1].flatMap((side) => range(3).map((i) => { const t = 0.25 + i * 0.25; return turn(box(0.03, 0.03, 1.68, roof, [side * t * 1.06, 1.785 - t * 0.88, 0], 0), 0, 0, 0); }));
    return fuse(group([0, 0, 0],
      cut(polygon([[-0.85, 0], [0.85, 0], [0.85, 0.94], [0, 1.64], [-0.85, 0.94]]), 1.36, wall, [0, 0, 0], 0.01), slope, ...tiles,
      box(1.76, 0.1, 1.44, C.olive, [0, 0, 0], 0.01), box(0.44, 0.76, 0.05, "#fffdf6", [0, 0, 0.7], 0.01), box(0.34, 0.68, 0.08, door, [0, 0, 0.71], 0.02), ball(0.025, C.navy, [0.1, 0.33, 0.77]), box(0.5, 0.07, 0.26, C.paper, [0, 0, 0.84], 0.015),
      pane1(-0.55), pane1(0.55), solid(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20).rotateX(Math.PI / 2), "#fffdf6", [0, 1.2, 0.7]), solid(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 20).rotateX(Math.PI / 2), pane, [0, 1.2, 0.7]),
      box(0.22, 0.62, 0.22, wall === C.paper ? "#b5674a" : C.paper, [0.5, 1.14, -0.3], 0.01), box(0.28, 0.07, 0.28, roof, [0.5, 1.74, -0.3], 0.01)));
  }), s);
}
/** Tufts of grass, or anything small, scattered by `at`. */
export function grass(n: number, at: (i: number) => V3, color: string | ((i: number) => string) = "#5f8f63", h = 0.22) {
  const blade = new THREE.ConeGeometry(0.03, 1, 4, 1, true).translate(0, 0.5, 0), tuft = [-0.35, 0, 0.4].map((a, i) => blade.clone().scale(1, 0.75 + i * 0.12, 1).rotateZ(a).translate(-a * 0.09, 0, i * 0.03 - 0.03));
  const all = many(join(tuft), n, color);
  all.castShadow = false;
  all.place((o, i) => { o.position.set(...at(i)); o.rotation.y = noise(i, 11) * 6; o.scale.setScalar(h * (0.7 + noise(i, 12) * 0.7)); });
  return all;
}
/** Several shapes as one, for `many`. */
export function join(shapes: THREE.BufferGeometry[]) {
  const p: number[] = [], n: number[] = [], index: number[] = [];
  for (const g of shapes) {
    const base = p.length / 3, { position, normal } = g.attributes, order = g.index;
    p.push(...position.array); n.push(...normal.array);
    for (let i = 0; i < (order ? order.count : position.count); i++) index.push(base + (order ? order.getX(i) : i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setIndex(index);
  return g;
}
export const cloud = (s = 1, color: Color = "#ffffff") => {
  const c = size(again("cloud" + id(color), () => fuse(group([0, 0, 0], ...[[0, 0, 0, 0.5], [0.52, -0.1, 0.05, 0.36], [-0.5, -0.08, 0, 0.38], [0.18, 0.22, -0.05, 0.38], [-0.2, 0.18, 0.06, 0.34], [0.88, -0.2, 0, 0.2]].map(([x, y, z, r]) => { const b = solid(new THREE.IcosahedronGeometry(r, 3), color, [x, y, z]); b.scale.y = 0.72; return b; })), 0.08)), s);
  c.traverse((o) => { o.castShadow = false; });
  return c;
};
/** Birds. `fly(time, where)` flaps them and puts each one where you say, facing `turn`. */
export function birds(n: number, color = C.navy, s = 0.3) {
  const wing = (side: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.2, side * 0.5, 0, -0.08, side * 0.5, 0, -0.08, side * 0.95, 0, -0.24, side * 0.46, 0, 0.1], 3)); g.setIndex(side > 0 ? [0, 2, 1, 0, 5, 2, 5, 4, 3] : [0, 1, 2, 0, 2, 5, 5, 3, 4]); g.computeVertexNormals(); return g; };
  const [l, r] = [1, -1].map((side) => { const m = many(wing(side), n, color); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = false; return m; });
  const at = new THREE.Vector3();
  return Object.assign(group([0, 0, 0], l, r), {
    fly(time: number, where: (i: number, at: THREE.Vector3) => number) {
      [l, r].forEach((m, k) => m.place((o, i) => {
        const facing = where(i, at), beat = Math.sin(time * (7 + noise(i) * 2.5) + i * 2) * (0.35 + 0.35 * Math.max(0, Math.sin(time * 0.7 + i)));
        o.position.copy(at); o.rotation.set(0, facing, (k ? -1 : 1) * (0.12 + beat), "YXZ"); o.scale.setScalar(s);
      }));
    },
  });
}

/* ---- Light ---- */
const haze = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { tall: { value: 600 }, power: { value: 1 } },
  vertexShader: `attribute float wide; attribute vec4 tint; varying vec4 vTint; uniform float tall;
    void main() { vTint = tint; vec4 at = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * at;
      gl_PointSize = min( 500.0, wide * length( modelMatrix[0].xyz ) * projectionMatrix[1][1] * tall / - at.z ); }`,
  fragmentShader: `varying vec4 vTint; uniform float power;
    void main() { float far = 1.0 - clamp( length( gl_PointCoord - 0.5 ) * 2.0, 0.0, 1.0 ); float a = far * far * ( 0.35 + 0.65 * far ) * vTint.a * power;
      if ( a < 0.004 ) discard; gl_FragColor = vec4( mix( vTint.rgb, vec3( 1.0, 0.98, 0.9 ), far * far * far * 0.75 ), a );
      #include <colorspace_fragment>
    }`,
});
/** Soft light around lamps, windows and fire, all in one drawing. It shows on
    pale and dark grounds. `set` places one, `power` dims them all. */
export function glows(n: number, color = "#ffc860", r = 0.6) {
  const g = new THREE.BufferGeometry(), at = new Float32Array(n * 3), wide = new Float32Array(n).fill(r * 2), tint = new Float32Array(n * 4), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(color).toArray(tint, i * 4); tint[i * 4 + 3] = 0.8; }
  for (const [name, list, k] of [["position", at, 3], ["wide", wide, 1], ["tint", tint, 4]] as const) g.setAttribute(name, new THREE.BufferAttribute(list, k));
  const material = haze(), points = new THREE.Points(g, material), room = new THREE.Vector2();
  points.frustumCulled = false; points.renderOrder = 2;
  points.onBeforeRender = (renderer) => { material.uniforms.tall.value = renderer.getDrawingBufferSize(room).y / 2; material.uniformsNeedUpdate = true; };
  return Object.assign(points, {
    set(i: number, x: number, y: number, z: number, alpha = 0.8, radius = r, own?: string) {
      at.set([x, y, z], i * 3); wide[i] = radius * 2; tint[i * 4 + 3] = alpha;
      if (own) c.set(own).toArray(tint, i * 4);
      for (const k of ["position", "wide", "tint"]) g.attributes[k].needsUpdate = true;
    },
    power(v: number) { material.uniforms.power.value = v; points.visible = v > 0.004; },
  });
}
export function glow(r: number, at: V3, color = "#ffc860", alpha = 0.8) {
  const one = glows(1, color, r);
  one.set(0, ...at, alpha);
  return one;
}
/** A beam of light from one place to another, wide at its end and soft at its sides. */
export function beam(from: V3, to: V3, r: number, color = "#ffeebc", strength = 0.5, start = 0.1) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)], way = b.clone().sub(a), h = way.length();
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { tint: { value: new THREE.Color(color) }, power: { value: 1 }, strength: { value: strength }, tall: { value: h } },
    vertexShader: `varying vec3 vN; varying vec3 vEye; varying float vFar; uniform float tall;
      void main() { vec4 at = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal; vEye = - at.xyz; vFar = - position.y / tall; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vEye; varying float vFar; uniform vec3 tint; uniform float power; uniform float strength;
      void main() { float side = abs( dot( normalize( vN ), normalize( vEye ) ) ); gl_FragColor = vec4( tint, side * side * pow( 1.0 - vFar, 1.3 ) * strength * power );
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(start, r, h, 28, 1, true).translate(0, -h / 2, 0), material);
  mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), way.normalize());
  mesh.renderOrder = 1;
  return Object.assign(mesh, { power: (v: number) => { material.uniforms.power.value = v; mesh.visible = v > 0.004; } });
}
export function lamppost(h = 2.4, color: Color = C.deep) {
  return again("lamppost" + id(color, h), () => fuse(group([0, 0, 0], rod(0.12, 0.16, 0.14, color), rod(0.035, 0.055, h, color), rod(0.13, 0.05, 0.07, color, [0, h - 0.02, 0]), solid(new THREE.SphereGeometry(0.15, 16, 12), "#fff3d2", [0, h + 0.17, 0]), rod(0.02, 0.16, 0.09, color, [0, h + 0.28, 0]))));
}

/* ---- Cloth, paper and air ---- */
/** A flag or banner on its left edge. `wave(time)` moves it in the wind. */
export function flag(w: number, h: number, color: Color, at: V3 = [0, 0, 0]) {
  const g = new THREE.PlaneGeometry(w, h, 14, 5).translate(w / 2, h / 2, 0), p = g.attributes.position, flat = p.array.slice();
  const m = solid(g, typeof color === "string" ? paint(color, { side: THREE.DoubleSide }) : color, at);
  const wave = (time: number, much = 1) => {
    for (let i = 0; i < p.count; i++) { const x = flat[i * 3], y = flat[i * 3 + 1], k = x / w; p.setXYZ(i, x - k * k * 0.05 * w, y - k * k * 0.06 * h, Math.sin(x * 5.2 - time * 5 + y * 1.1) * 0.13 * k * much * Math.min(w, 1.4)); }
    p.needsUpdate = true; g.computeVertexNormals();
  };
  wave(0);
  return Object.assign(m, { wave });
}
/** Paper confetti. `fall(t, from, wide)` with t from 0 to 1 throws it up and lets it drift down. */
export function confetti(n: number, colors: string[] = [C.gold, C.teal, C.mint, C.paper, C.honey]) {
  const all = many(new THREE.BoxGeometry(0.09, 0.012, 0.055), n, (i) => colors[i % colors.length]);
  all.castShadow = false;
  const fall = (t: number, [x, y, z]: V3, wide = 4, up = 2.4) => {
    all.visible = t > 0.001 && t < 0.999;
    if (all.visible) all.place((o, i) => {
      const a = noise(i) * 6.28, far = Math.sqrt(noise(i, 2)) * wide * (1 - (1 - t) ** 3), rise = up * (0.6 + noise(i, 3) * 0.6);
      o.position.set(x + Math.cos(a) * far + Math.sin(t * 9 + i) * 0.12, Math.max(0.02, y + rise * 4 * t * (1 - t) - (y + 0.4) * t * t), z + Math.sin(a) * far * 0.6);
      o.rotation.set(t * 14 * noise(i, 4) + i, t * 9 + i, t * 11 * noise(i, 5)); o.scale.setScalar(Math.min(1, t * 14) * Math.min(1, (1 - t) * 8));
    });
  };
  fall(0, [0, 0, 0]);
  return Object.assign(all, { fall });
}
/** Puffs that rise, for steam, smoke or dust. */
export function puffs(n: number, color = "#ffffff", r = 0.2) {
  const all = many(new THREE.IcosahedronGeometry(r, 2), n, color);
  all.castShadow = false;
  return Object.assign(all, {
    rise(time: number, [x, y, z]: V3, h = 1.4, much = 1, drift = 0.35) {
      all.place((o, i) => { const t = (time * 0.35 + i / n) % 1; o.position.set(x + Math.sin(t * 5 + i) * 0.08 + drift * t * t, y + t * h, z); o.scale.setScalar(Math.sin(Math.PI * t ** 0.7) * (0.4 + t) * much); });
    },
  });
}

/* ---- Furniture and streets ---- */
/** An ordinary chair whose seat suits a `sitter` of the same height. It faces the viewer. */
export const chair = (color: Color = C.honey, h = 1, leg: Color = "#5b4027") => size(again("chair" + id(color, leg), () => fuse(group([0, 0, 0],
  box(0.4, 0.05, 0.4, color, [0, 0.265, 0.02], 0.02), box(0.4, 0.24, 0.045, color, [0, 0.55, -0.2], 0.02), ...[-0.17, 0.17].flatMap((x) => [box(0.04, 0.27, 0.04, leg, [x, 0, 0.18], 0.01), box(0.04, 0.72, 0.04, leg, [x, 0, -0.17], 0.01)])))), h);
export const armchair = (color: Color = C.gold, h = 1) => size(again("armchair" + id(color), () => fuse(group([0, 0, 0],
  box(0.86, 0.2, 0.66, color, [0, 0.07, 0.02], 0.08), box(0.56, 0.1, 0.54, color, [0, 0.2, 0.06], 0.05), box(0.86, 0.66, 0.2, color, [0, 0.14, -0.27], 0.09), box(0.18, 0.36, 0.64, color, [-0.36, 0.12, 0.02], 0.08), box(0.18, 0.36, 0.64, color, [0.36, 0.12, 0.02], 0.08), ...[-0.33, 0.33].flatMap((x) => [0.24, -0.26].map((z) => rod(0.025, 0.018, 0.08, "#5b4027", [x, 0, z])))))), h);
export const bench = (color: Color = "#a8763b", w = 1.5) => again("bench" + id(color, w), () => fuse(group([0, 0, 0], ...[-0.12, 0.02, 0.16].map((z) => box(w, 0.045, 0.11, color, [0, 0.28, z], 0.015)), ...[0.42, 0.56].map((y) => box(w, 0.1, 0.04, color, [0, y, -0.2], 0.015)), ...[-w / 2 + 0.14, w / 2 - 0.14].map((x) => group([x, 0, 0], box(0.05, 0.28, 0.36, C.deep, [0, 0, 0.02], 0.01), box(0.05, 0.4, 0.05, C.deep, [0, 0.27, -0.22], 0.01))))));
export const table = (w = 1.4, d = 0.7, top: Color = C.paper, leg: Color = "#5b4027", h = 0.5) => again("table" + id(w, d, top, leg, h), () => fuse(group([0, 0, 0], box(w, 0.06, d, top, [0, h - 0.06, 0], 0.02), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.05, h - 0.06, 0.05, leg, [x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07)], 0.01))))));
/** A small car facing right. */
export const car = (color: Color = C.gold, s = 1) => size(again("car" + id(color), () => fuse(group([0, 0, 0],
  box(1.7, 0.36, 0.74, color, [0, 0.16, 0], 0.13), cut((p) => { p.moveTo(-0.62, 0); p.quadraticCurveTo(-0.5, 0.36, -0.3, 0.38); p.lineTo(0.18, 0.38); p.quadraticCurveTo(0.4, 0.34, 0.56, 0); p.closePath(); }, 0.6, color, [-0.06, 0.48, 0], 0.03),
  ...[0.345, -0.345].map((z) => cut((p) => { p.moveTo(-0.48, 0.03); p.quadraticCurveTo(-0.4, 0.29, -0.26, 0.31); p.lineTo(0.14, 0.31); p.quadraticCurveTo(0.3, 0.28, 0.42, 0.03); p.closePath(); }, 0.03, "#cfe6e2", [-0.06, 0.48, z], 0)),
  ...[-0.52, 0.52].flatMap((x) => [0.33, -0.33].map((z) => group([x, 0.17, z], solid(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 18).rotateX(Math.PI / 2), "#12283a"), solid(new THREE.CylinderGeometry(0.08, 0.08, 0.135, 12).rotateX(Math.PI / 2), C.paper)))),
  ...[0.24, -0.24].flatMap((z) => [ball(0.055, "#fff3cf", [0.83, 0.36, z]), box(0.04, 0.08, 0.12, "#b5674a", [-0.84, 0.32, z], 0.01)])))), s);
