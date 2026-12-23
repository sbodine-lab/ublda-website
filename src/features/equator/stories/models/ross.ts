import * as THREE from "three";
import { box, cut, fuse, gem, group, join, noise, paint, polygon, range, rod, sign, size, solid, turn, type Color, type V3 } from "./kit";

/* The Ross building, small enough to stand on a table. Its parts follow photos
   of the Tappan Street front: the glass canopy on sandstone pillars, the lit
   entrance behind it, terracotta blades over windows and the long glass box
   that hangs over the corner. */
const PI = Math.PI, CLAY = ["#d1653e", "#bf5534", "#dc7649"], STONE = ["#dcb980", "#d0a76b", "#e3c591"], SLATE = "#8a979a", FRAME = "#e9ece8", FROST = ["#bfe2f2", "#a9d2e8", "#d3eef8"], CLEAR = ["#4597b8", "#62aeca"], DARK = "#2b4653";
const cube = (w: number, h: number, d: number, color: Color, at?: V3) => box(w, h, d, color, at, 0);
const from = (colors: string[], i: number, k: number) => colors[Math.floor(noise(i, k) * colors.length)];
type Wall = (across: number) => THREE.Object3D[];
/** Hangs a front on each side of a block: the long sides get `across` = w, the short ones d. */
const around = (w: number, d: number, at: V3, wall: Wall) => group(at, ...[[0, w, d], [PI / 2, d, w], [PI, w, d], [-PI / 2, d, w]].map(([a, across, deep]) => turn(group([(Math.sin(a) * deep) / 2, 0, (Math.cos(a) * deep) / 2], ...wall(across)), a)));
/** Upright terracotta panels, every other one a little proud. */
const clay = (w: number, h: number, d: number, at: V3) => group([0, 0, 0], cube(w, h, d, CLAY[1], at), around(w, d, at, (across) => {
  const n = Math.round(across / 0.095), step = across / n;
  return range(n).map((i) => cube(step * 0.86, h - 0.012, 0.03 + (i % 2) * 0.03, CLAY[(i * 2) % 3], [(i + 0.5) * step - across / 2, 0.012, 0]));
}), cube(w + 0.05, 0.035, d + 0.05, "#b04a2d", [at[0], at[1] + h, at[2]]));
/** Split sandstone in courses. */
const stone = (w: number, h: number, d: number, at: V3) => group([0, 0, 0], cube(w, h, d, STONE[1], at), around(w, d, at, (across) => range(Math.round(h / 0.085)).flatMap((r, _, rows) => {
  const n = Math.max(1, Math.round(across / 0.26)), step = across / n, tall = h / rows.length;
  return range(n + (n > 1 ? r % 2 : 0)).map((i) => {
    const a = Math.max(0, (i - (n > 1 ? (r % 2) / 2 : 0)) * step), b = Math.min(across, (i + 1 - (n > 1 ? (r % 2) / 2 : 0)) * step);
    return cube(b - a - 0.012, tall - 0.012, 0.03, from(STONE, i + r * 7, n), [(a + b) / 2 - across / 2, r * tall + 0.006, 0]);
  });
})));
/** Glass in panes with pale joints. `rows` are the heights from the bottom. */
const glass = (w: number, d: number, rows: number[], at: V3, step: number, colors: string[]) => {
  const h = rows.reduce((a, b) => a + b);
  return group([0, 0, 0], cube(w, h, d, FRAME, at), around(w, d, at, (across) => {
    const n = Math.round(across / step), wide = across / n;
    let y = 0;
    return rows.flatMap((tall, r) => { y += tall; return range(n).map((i) => cube(wide - 0.018, tall - 0.018, 0.024, from(colors, i * 3 + r, n), [(i + 0.5) * wide - across / 2, y - tall + 0.009, 0])); });
  }));
};

/** The building on its own plinth, standing on y = 0 and facing +z. At scale 1:
    - 3.1 wide (x -1.55 to 1.55, a tree reaches 1.95), 2.5 deep (z -1.15 to 1.35), 2.6 tall
    - the door is at x 0.55, z 0.32 and 0.52 tall, on a floor 0.12 up
    - its steps meet the ground at x 0.55, z 1.23 and its ramp at x -1.5, z 1.14
    - people of 0.4 fit through the door
    Use it as `const hall = yield* rossHall(0.8)`. `hall.light(0 to 1)` turns on the lamps inside. */
export function* rossHall(scale = 1): Generator<void, THREE.Group & { light: (v: number) => void }> {
  const F = 0.12, lit = paint("#e9c98d", { emissive: "#ffb54d", emissiveIntensity: 0 }), panes: THREE.BufferGeometry[] = [];
  /** A window with the lamps on behind it. */
  const pane = (w: number, h: number, [x, y, z]: V3, a = 0) => { panes.push(new THREE.BoxGeometry(w, h, 0.02).translate(0, h / 2, 0).rotateY(a).translate(x, y, z)); };

  // The office wing at the back: windows behind terracotta blades
  const tower = group([0, 0, 0], stone(1.86, 0.42, 0.95, [0.5, F, -0.62]), cube(1.8, 1.2, 0.88, DARK, [0.5, F + 0.42, -0.62]),
    ...range(3).flatMap((r) => [cube(1.84, 0.05, 0.03, FRAME, [0.5, F + 0.44 + r * 0.38, -0.165]), cube(0.03, 0.05, 0.92, FRAME, [-0.415, F + 0.44 + r * 0.38, -0.62])]),
    ...range(19).flatMap((i) => [-0.13, -1.11].map((z) => cube(0.034, 1.2, 0.1, CLAY[i % 3], [-0.4 + i * 0.1, F + 0.42, z]))), ...range(9).flatMap((i) => [-0.42, 1.42].map((x) => cube(0.1, 1.2, 0.034, CLAY[i % 3], [x, F + 0.42, -1.03 + i * 0.1]))),
    clay(0.5, 1.98, 0.9, [1.25, F + 0.42, -0.68]));
  range(3).forEach((r) => range(12).forEach((i) => { if (noise(i, r + 3) > 0.35) pane(0.066, 0.26, [-0.35 + i * 0.1, F + 0.52 + r * 0.38, -0.18]); }));
  yield;
  // The long glass box on top hangs out over the corner.
  const crown = group([0, 0, 0], glass(1.95, 1.08, [0.15, 0.36, 0.15], [-0.02, F + 1.62, -0.56], 0.17, FROST), cube(1.99, 0.03, 1.12, FRAME, [-0.02, F + 2.28, -0.56]), cube(1.9, 0.05, 1.02, "#c9cfca", [-0.02, F + 2.31, -0.56]), cube(1.95, 0.03, 1.08, "#b04a2d", [-0.02, F + 1.6, -0.56]), cube(0.5, 0.12, 0.4, SLATE, [0, F + 2.36, -0.7]),
    // Its near end is clear.
    ...range(4).map((i) => cube(0.03, 0.6, 0.15, CLEAR[i % 2], [-0.998, F + 1.65, -0.14 - i * 0.17])), ...range(2).map((i) => cube(0.15, 0.6, 0.03, CLEAR[i % 2], [-0.905 + i * 0.17, F + 1.65, -0.018])));
  yield;
  // The auditorium wing with a green roof
  const wing = group([0, 0, 0], stone(1.02, 0.4, 1.1, [-0.98, F, -0.38]), clay(1.02, 0.72, 1.1, [-0.98, F + 0.4, -0.38]), cube(0.9, 0.03, 0.98, "#8aa15a", [-0.98, F + 1.13, -0.38]), ...range(5).map((i) => cube(0.05, 0.72, 0.09, DARK, [-1.24 + i * 0.13, F + 0.18, 0.165])));
  range(5).forEach((i) => pane(0.034, 0.64, [-1.24 + i * 0.13, F + 0.22, 0.208]));
  yield;
  // The entrance: tall panes with the hall alight behind them
  const [L, R, Z, D] = [-0.44, 1.42, 0.3, 0.55], bays = 9, bay = (R - L) / bays;
  const hall = group([0, 0, 0], cube(R - L, 1.04, 0.44, DARK, [(L + R) / 2, F, Z - 0.24]), cube(R - L + 0.03, 0.05, 0.48, FRAME, [(L + R) / 2, F + 1.04, Z - 0.23]), ...range(bays + 1).map((i) => cube(0.022, 1.04, 0.05, FRAME, [L + i * bay, F, Z])), ...[0.54, 0.8].map((y) => cube(R - L, 0.022, 0.04, FRAME, [(L + R) / 2, F + y, Z])),
    ...[0.02, 0.22].map((y) => cube(0.03, 0.02, 0.4, FRAME, [R + 0.005, F + y * 2 + 0.5, Z - 0.24])),
    // Behind the glass: a gallery and hanging lights
    ...[0.585, 0.665].map((y) => cube(R - L, y > 0.6 ? 0.012 : 0.045, 0.02, "#b9793f", [(L + R) / 2, F + y, Z - 0.004])), ...range(7).map((i) => cube(0.012, 0.16 + noise(i, 2) * 0.1, 0.02, "#fffaf0", [L + 0.15 + i * 0.26, F + 0.76 + noise(i) * 0.08, Z - 0.002])),
    // Two doors with long handles
    ...[-0.23, 0.23].map((x) => cube(0.05, 0.56, 0.05, SLATE, [D + x, F, Z + 0.015])), cube(0.51, 0.05, 0.05, SLATE, [D, F + 0.53, Z + 0.015]), cube(0.022, 0.52, 0.05, SLATE, [D, F, Z + 0.015]), ...[D - 0.04, D + 0.04].map((x) => cube(0.014, 0.2, 0.03, FRAME, [x, F + 0.17, Z + 0.04])));
  range(bays).forEach((i) => [[0.01, 0.52], [0.565, 0.225], [0.825, 0.2]].forEach(([y, h]) => pane(bay - 0.03, h, [L + (i + 0.5) * bay, F + y, Z - 0.012])));
  pane(0.4, 0.96, [R + 0.002, F + 0.04, Z - 0.24], PI / 2);
  yield;
  // The canopy: glass slats in a thin frame on sandstone pillars
  const canopy = group([0, 0, 0], ...[0.36, 1.03].map((z) => cube(2.62, 0.05, 0.035, FRAME, [0.24, F + 1.12, z])), ...[-1.06, 1.54].map((x) => cube(0.035, 0.05, 0.66, FRAME, [x, F + 1.12, 0.695])), ...range(6).map((i) => cube(2.6, 0.02, 0.075, FROST[i % 3], [0.24, F + 1.135, 0.43 + i * 0.107])),
    ...range(5).flatMap((i) => { const x = -0.97 + i * 0.605; return [stone(0.13, 1, 0.13, [x, F, 0.86]), cube(0.17, 0.05, 0.17, SLATE, [x, F, 0.86]), cube(0.03, 0.045, 0.66, FRAME, [x, F + 1.085, 0.695]), turn(cube(0.025, 0.2, 0.025, FRAME, [x, F + 0.98, 0.86]), 0, -0.75)]; }));
  yield;
  // Up to it by three wide steps or a ramp, 1 in 10
  const way = group([0, 0, 0], cube(3.1, F, 2.16, SLATE, [0, 0, -0.07]), ...range(2).map((i) => cube(1.05, F - 0.04 * (i + 1), 0.11, i ? "#a3aeb0" : "#97a3a5", [D, 0, 1.065 + i * 0.11])), cut(polygon([[0, 0], [1.3, 0], [1.3, F], [0, 0.002]]), 0.26, "#a3aeb0", [-1.5, 0, 1.14], 0), cube(0.22, F, 0.26, SLATE, [-0.09, 0, 1.14]),
    ...[1.02, 1.26].map((z) => group([-0.85, 0, z], turn(cube(1.3, 0.016, 0.016, FRAME, [0, 0.26, 0]), 0, 0, Math.atan(F / 1.3)), turn(cube(1.3, 0.03, 0.016, SLATE, [0, 0.05, 0]), 0, 0, Math.atan(F / 1.3)), ...range(5).map((i) => cube(0.016, 0.22, 0.016, FRAME, [-0.62 + i * 0.31, 0.055 + i * 0.0286, 0])))),
    ...[D - 0.52, D + 0.52].flatMap((x) => [cube(0.016, 0.24, 0.016, FRAME, [x, F, 1]), cube(0.016, 0.24, 0.016, FRAME, [x, 0, 1.28]), turn(cube(0.016, 0.016, 0.31, FRAME, [x, 0.285, 1.14]), 0, 0.4)]));
  const lump = (color: Color, r: number, x: number, y: number, z: number) => { const o = solid(gem(r, 2), color, [x, y, z]); o.scale.y = 1.1; return o; };
  const tree = (h: number, at: V3) => size(group(at, rod(0.045, 0.075, 0.8, "#5b4027"), lump("#6f9a4e", 0.42, 0, 1.12, 0), lump("#7ba658", 0.33, 0.2, 1.42, 0.04), lump("#648f47", 0.3, -0.22, 1.36, -0.05)), h);
  const beds = group([0, 0, 0], tree(0.52, [-1.34, F, 0.86]), tree(0.66, [1.66, 0, 0.2]), ...[[-1.36, 0.56, 0.1], [-1.44, 0.4, 0.08], [-1.27, 0.42, 0.07]].map(([x, z, r]) => lump("#5f8f5f", r, x, F + r * 0.6, z)));
  // A low sandstone sign
  const name = sign("Ross", 0.96, "#f7f4ec", "#0a3658"), face = size(solid(name.geometry, (name.material as THREE.Material[])[4], [1.36, 0.05, 1.27]), 0.25);
  yield;
  const lamps = solid(join(panes), lit), back = fuse(group([0, 0, 0], tower, crown, wing));
  lamps.castShadow = lamps.receiveShadow = face.castShadow = false;
  yield;
  const front = fuse(group([0, 0, 0], way, hall, canopy, beds, stone(0.62, 0.07, 0.12, [1.36, 0, 1.25])));
  return Object.assign(size(group([0, 0, 0], back, front, lamps, face), scale), { light: (v: number) => { lit.emissiveIntensity = v; } });
}
