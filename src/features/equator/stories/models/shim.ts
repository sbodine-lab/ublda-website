/* TEMPORARY. Stands in for what the kit is about to export. Once it does,
   imports move to "./kit" and this file goes away. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, ball, box, group, paint, rod, size, solid } from "./kit";

const inks = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0, vertexColors: true });
const plain = (m: THREE.Material): m is THREE.MeshStandardMaterial =>
  m instanceof THREE.MeshStandardMaterial && !m.map && !m.transparent && m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b) === 0 && m.side === THREE.FrontSide;

/** Turns still pieces into one draw call with a color for every corner. Pieces
    that glow, show a picture or let light through stay as they are, inside the
    same group. Nothing inside can move on its own afterwards. */
export function fuse<T extends THREE.Object3D>(o: T) {
  o.updateMatrixWorld(true);
  const back = o.matrixWorld.clone().invert(), parts: THREE.BufferGeometry[] = [], kept: THREE.Object3D[] = [];
  const m = new THREE.Matrix4();
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    m.multiplyMatrices(back, c.matrixWorld);
    if (c instanceof THREE.InstancedMesh || Array.isArray(c.material) || !plain(c.material)) {
      m.decompose(c.position, c.quaternion, c.scale);
      kept.push(c);
      return;
    }
    const g = c.geometry.index ? c.geometry.clone() : (c.geometry.clone() as THREE.BufferGeometry).setIndex([...Array(c.geometry.attributes.position.count).keys()]);
    Object.keys(g.attributes).forEach((k) => { if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k); });
    g.morphAttributes = {};
    if (!g.attributes.color) {
      const n = g.attributes.position.count, colors = new Float32Array(n * 3), { r, g: green, b } = c.material.color;
      for (let i = 0; i < n; i++) { colors[i * 3] = r; colors[i * 3 + 1] = green; colors[i * 3 + 2] = b; }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    }
    parts.push(g.applyMatrix4(m));
  });
  o.clear();
  if (parts.length) o.add(solid(mergeGeometries(parts), inks));
  kept.forEach((k) => o.add(k));
  return o;
}

/** Someone on an ordinary chair, facing +z. The seat is 0.5 high. */
export function sitter(color: string, head: string = C.sand, h = 1) {
  const body = ball(0.24, color, [0, 0.82, 0]); body.scale.set(1, 1.5, 0.85);
  return size(group([0, 0, 0], body, ball(0.19, head, [0, 1.36, 0]), box(0.44, 0.17, 0.5, color, [0, 0.5, 0.2], 0.07), box(0.4, 0.5, 0.16, C.navy, [0, 0, 0.42], 0.06)), h);
}

/** A soft pool of light lying on the ground or facing the camera. */
export function glow(r: number, color = "#ffd98a", strength = 0.8) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const d = c.getContext("2d")!, g = d.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  d.fillStyle = g; d.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity: strength, depthWrite: false }));
  m.renderOrder = 2;
  return m;
}
void paint; void rod;
