// Pieces for 3D models that no scene uses. To bring one back, move it to
// src/features/equator/stories/models/props.ts.
import * as THREE from "three";
import { box, C, fuse, gem, group, id, again, many, noise, paint, range, rod, solid, type Color, type V3 } from "./base";

/** A pile of coins. */
export const coins = (n: number, r = 0.32) => group([0, 0, 0], ...range(n).map((i) => rod(r, r, 0.1, i % 2 ? C.gold : C.honey, [noise(i) * 0.04, i * 0.115, noise(i, 2) * 0.04])));
/** Birds. `fly(time, where)` flaps them and puts each one where you say, facing `turn`. */
export function birds(n: number, color: string = C.navy, s = 0.3) {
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
  const all = many(gem(r, 2), n, color);
  all.castShadow = false;
  return Object.assign(all, {
    rise(time: number, [x, y, z]: V3, h = 1.4, much = 1, drift = 0.35) {
      all.place((o, i) => { const t = (time * 0.35 + i / n) % 1; o.position.set(x + Math.sin(t * 5 + i) * 0.08 + drift * t * t, y + t * h, z); o.scale.setScalar(Math.sin(Math.PI * t ** 0.7) * (0.4 + t) * much); });
    },
  });
}
export const table = (w = 1.4, d = 0.7, top: Color = C.paper, leg: Color = "#5b4027", h = 0.5) => again("table" + id(w, d, top, leg, h), () => fuse(group([0, 0, 0], box(w, 0.06, d, top, [0, h - 0.06, 0], 0.02), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.05, h - 0.06, 0.05, leg, [x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07)], 0.01))))));
