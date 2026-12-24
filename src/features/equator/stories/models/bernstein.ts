import * as THREE from "three";
import { C, ball, beam, bench, box as soft, car, clamp, cord, crowdShapes, cut, ease, enter, fuse, glows, group, lamppost, many, mix, noise, paint, polygon, poses, range, rod, roller, sheet, sign, sitter, size, solid, tree, turn, walker, wood, type Light, type Making, type Models, type Pose, type PoseName, type V3 } from "./kit";

const { navy, teal, gold, mint, paper, deep, pine, sand, honey, olive } = C, { sin, cos, abs, floor, max, min, atan2, PI } = Math;
const LAWN = "#76a06c", STONE = "#e6dcc0", BRICK = "#b5674a", WOOD = "#a8763b", DARK = "#5b4027", LIT = "#ffe3a0", AMBER = "#ffbd4a", PALE = "#cfe6e2";
const PAINTS = [navy, BRICK, teal, gold, paper];
const box = (w: number, h: number, d: number, color: string, at?: V3) => soft(w, h, d, color, at, 0);
const all = (...things: THREE.Object3D[]) => group([0, 0, 0], ...things);
const join = (...things: THREE.Object3D[]) => fuse(all(...things));
const plain = <T extends THREE.Object3D>(o: T) => { o.traverse((x) => { x.castShadow = false; }); return o; };
/** Ground, walls and small things that need no shadow. */
const lay = (...things: THREE.Object3D[]) => plain(join(...things));
/** A door or window with a round top, twice w wide. */
const arch = (w: number, h: number) => (s: THREE.Path) => { s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, PI, 0, true); s.lineTo(w, 0); };
/** The ground, with round corners. */
const plate = (w: number, h: number, d: number, color: string, [x, y, z]: V3) => turn(cut((s) => range(4).forEach((i) => s.absarc((i % 3 ? -1 : 1) * (w / 2 - 1.2), (i < 2 ? 1 : -1) * (d / 2 - 1.2), 1.2, i * PI / 2, i * PI / 2 + PI / 2)), h, color, [x, y + h / 2, z], 0), 0, -PI / 2);
/** A wheel, or anything round that faces us. */
const disc = (r: number, h: number, color: string, [x, y, z]: V3 = [0, 0, 0]) => turn(rod(r, r, h, color, [x, y, z - h / 2]), 0, PI / 2);
const shapes: Record<string, ReturnType<typeof crowdShapes>> = {};
/** Someone further off, with few enough sides that a street of them costs little. */
function extra(at: V3, facing: number, i: number, pose: PoseName = "stand", h = 1, kind: "stand" | "sit" = "stand") {
  const hair = i % 2 ? "bob" : "short", s = (shapes[kind + pose + hair] ??= crowdShapes(kind, { hair, pose }));
  return turn(size(group(at, solid(s.top, PAINTS[i % 5]), solid(s.legs, i % 3 ? deep : DARK), solid(s.skin, wood(i)), solid(s.hair, i % 3 ? "#2a1a12" : DARK)), h), facing);
}
/** Bernstein: light skin and short dark hair. */
const SKIN = sand, HAIR = { hair: "short", tint: "#2a1a12" } as const;
/** A long white cane with a dark grip and a red end, hanging l down from the hand that holds it. */
const cane = (l: number) => join(rod(0.03, 0.026, 0.3, deep, [0, -0.16, 0]), rod(0.024, 0.02, l * 0.74 - 0.14, "#ffffff", [0, l * -0.74, 0]), rod(0.02, 0.018, l * 0.26 - 0.04, "#c8472f", [0, 0.04 - l, 0]), ball(0.036, "#ffffff", [0, 0.036 - l, 0]));
/** The wheelchair sign, one unit wide. */
const access = (c: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) => {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = color; c.lineWidth = 0.09; c.lineCap = c.lineJoin = "round";
  c.beginPath(); c.arc(0.42, 0.13, 0.075, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0.43, 0.29); c.lineTo(0.45, 0.58); c.lineTo(0.68, 0.58); c.lineTo(0.8, 0.86); c.lineTo(0.9, 0.82); c.moveTo(0.44, 0.4); c.lineTo(0.64, 0.4); c.stroke();
  c.beginPath(); c.arc(0.42, 0.64, 0.27, 0.35, 4.2); c.stroke(); c.restore();
};
/** The sun at a place in the sky, dimmed by `dusk`, and a lamp. */
function sun(day: Light, x: number, y: number, dusk: number, at: V3 = [0, 9, 0], power = 0) {
  day.from = [x, y, 11]; day.sun = 1 - dusk * 0.27; day.sky = 1 - dusk * 0.17; if (dusk > 0.5) day.warm = "#ffd6a6";
  day.lamp = { at, power, color: "#ffd6a6" };
}
/** A row of n buildings with rows of windows `gap` apart. `light` says how lit each window is. */
function skyline(n: number, high: number, gap: number) {
  const wide = 11 / n - 0.15, towers = range(n).map((i) => ({ x: (i + 0.5) * 11 / n - 5.5, h: high * (0.5 + noise(i, 10) * 0.5), color: [navy, mint, BRICK, pine, paper][i % 5] }));
  const spots = towers.flatMap(({ x, h }) => range(floor((h - 0.5) / gap) * 4).map((i): V3 => [x + wide * ((i % 4) / 4 - 0.375), 0.5 + floor(i / 4) * gap, -3.72]));
  const panes = plain(many(new THREE.BoxGeometry(gap * 0.4, gap * 0.55, 0.1), spots.length, () => paper)), cold = new THREE.Color("#56868b"), warm = new THREE.Color(LIT), tint = new THREE.Color();
  panes.place((o, i) => o.position.set(...spots[i]));
  return {
    city: enter(all(panes, join(...towers.flatMap(({ x, h, color }, i) => [box(wide, h, 1.2, color, [x, 0, -4.3]), box(wide + 0.1, 0.1, 1.3, i % 2 ? paper : deep, [x, h, -4.3]), i % 2 ? rod(0, 0.25, 0.5, WOOD, [x, h + 0.1, -4.2]) : box(wide * 0.6, 0.5, 0.7, color, [x, h + 0.1, -4.3])]))), "stands", 0.05),
    light(on: (i: number, x: number, y: number) => number) { spots.forEach(([x, y], i) => panes.setColorAt(i, tint.copy(cold).lerp(warm, on(i, x, y)))); panes.instanceColor!.needsUpdate = true; },
  };
}

/* A student with a white cane walks past the drawings of a giant test and in at the door of a law school. */
function* law(): Making {
  const exam = turn(group([-3.7, 0.13, 3], sheet(2.6, 3.5, (c) => {
    c.fillStyle = c.strokeStyle = navy; c.font = "500 0.42px ClubSans, Arial, sans-serif"; c.fillText("LSAT", 0.26, 0.56); c.fillRect(0.28, 0.7, 2.04, 0.03);
    range(4).forEach((i) => c.fillRect(1.62, 0.98 + i * 0.2, 0.7 - (i % 3) * 0.14, 0.05));
    // A question that has to be drawn, then the answers
    c.lineWidth = 0.045; [[0.68, 1.08], [1.06, 1.08], [0.87, 1.4]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 0.31, 0, 7); c.stroke(); });
    c.lineWidth = 0.025; range(20).forEach((i) => { const y = 2.05 + floor(i / 5) * 0.34; if (i % 5 === 0) c.fillRect(0.3, y - 0.025, 0.14, 0.05); c.beginPath(); c.arc(0.75 + (i % 5) * 0.36, y, 0.11, 0, 7); c.stroke(); });
  })), 0.5, -0.2);
  yield;
  const leaf = group([0.07, 0.72, -1.76], join(cut(arch(0.83, 2.1), 0.1, teal, [0.83, 0, 0], 0), ball(0.1, gold, [1.46, 1.1, 0])));
  yield;
  const hall = lay(group([0.9, 0, -0.6],
    ...range(3).map((i) => soft(8.6 - i * 0.7, 0.24, 5.4 - i * 0.9, [olive, honey, STONE][i], [0, i * 0.24, -0.4 - i * 0.1])),
    cut((s) => { arch(0.85, 2.1)(s); s.lineTo(3.4, 0); s.lineTo(3.4, 4); s.lineTo(-3.4, 4); s.lineTo(-3.4, 0); }, 0.4, paper, [0, 0.7, -1.4], 0),
    box(6.4, 4, 0.1, LIT, [0, 0.7, -3]), ...[-3.2, 3.2].map((x) => box(0.4, 4, 1.5, paper, [x, 0.7, -2.3])),
    // Books inside
    ...range(52).map((i) => box(0.2, 0.34 + noise(i) * 0.2, 0.2, PAINTS[floor(noise(i, 3) * 5)], [(i % 13) * 0.25 - 1.5, 0.75 + floor(i / 13) * 0.6, -2.8])), ...range(5).map((i) => box(3.3, 0.05, 0.4, WOOD, [0, 0.7 + i * 0.6, -2.8])),
    ...[-2.2, 2.2].map((x) => box(0.7, 1.8, 0.1, LIT, [x, 1.7, -1.2])),
    ...[-2.9, -1.5, 1.5, 2.9].flatMap((x) => [box(0.7, 0.2, 0.7, paper, [x, 0.7, 0.4]), rod(0.2, 0.26, 3.6, paper, [x, 0.8, 0.4]), box(0.7, 0.2, 0.7, paper, [x, 4.4, 0.4])]),
    soft(7.3, 0.5, 3.8, navy, [0, 4.56, -1.1]), box(7.5, 0.08, 4, paper, [0, 5, -1.1]), cut(polygon([[-3.9, 0], [3.9, 0], [0, 1.5]]), 3.7, navy, [0, 5.1, -1.1], 0), cut(polygon([[-2.8, 0], [2.8, 0], [0, 1.1]]), 0.1, teal, [0, 5.2, 0.8], 0),
    // Scales in the gable
    rod(0.03, 0.06, 0.8, gold, [0, 5.2, 0.9]), box(1.5, 0.05, 0.05, gold, [0, 5.9, 0.9]), ...[-0.7, 0.7].map((x) => rod(0.2, 0, 0.5, gold, [x, 5.4, 0.9]))));
  yield;
  const TALL = 1.22, LONG = 1.36, student = walker(navy, SKIN, TALL, { ...HAIR, legs: DARK, seed: 7 }), stick = cane(LONG), hand = student.hands.R.add(all()), him = all(student, stick), grip = new THREE.Vector3(), tip = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  /** The height of the ground at z, for the end of the cane. */
  const ground = (z: number) => (z > 1.7 ? 0.15 : z > 1.15 ? 0.24 : z > 0.6 ? 0.48 : 0.72);
  yield;
  const light = beam([0.9, 2.2, -2.8], [0.9, 0.2, 5], 2.1, LIT, 0.7, 0.9), glow = glows(1, AMBER);
  const step = (z: number, at: number) => 0.24 * ease(-z, -at, 0.3 - at);
  let was = -1;
  const root = all(lay(plate(10.4, 0.12, 9.2, LAWN, [0.2, 0, 0.6]), ...range(6).map((i) => box(1.9, 0.05, 0.62, i % 2 ? STONE : sand, [0.9, 0.1, 2.05 + i * 0.66]))), enter(all(hall, leaf), "stands", 0.08), enter(light, "ground", 0.5), glow, enter(exam, "stands", 0.2), enter(him, "whole", 0.45),
      ...[[-4.7, -1.5, 1.9], [-3.8, -2.9, 1.5], [5.2, -1.4, 1.8], [5.2, 1.3, 1.2]].map(([x, z, h], i) => group([x, 0.1, z], tree(i % 3 ? pine : teal, h))));
  yield;
  const talk = [extra([3.1, 0.12, 4.4], 1.1, 2, "talk", 1.15), extra([4.05, 0.12, 4.55], -1.2, 3, "talk", 1.15), extra([1.42, 0.72, -2.75], -0.45, 6, "talk", 1.15)];
  yield;
  root.add(enter(join(...talk, ...range(4).map((i) => group([i % 2 ? 2.35 : -0.55, 0.1, i < 2 ? 2.5 : 5], lamppost(1.55))), ...[-0.5, 2.3].map((x) => soft(0.34, 0.32, 1.75, pine, [x, 0.1, 3.75], 0.09)),
        turn(group([-4.1, 0.24, 4.5], rod(0.12, 0.12, 2, gold, [0, 0, 0], 6), rod(0.02, 0.12, 0.4, sand, [0, 2, 0], 6), rod(0.12, 0.12, 0.25, BRICK, [0, -0.25, 0])), 0, PI / 2, -1.2)), "whole", 0.35));
  yield;
  return {
    root,
    views: [{ eye: [-11, 7.5, 22.5], at: [0, 2.75, 0.4] }, { eye: [3.4, 5.4, 22.4], at: [0, 2.9, 0.4] }],
    update({ p, light: day }) {
      const open = ease(p, 0.12, 0.5);
      sun(day, mix(-14, -7, p), mix(10, 17, p), open * 0.9, [0.9, 3.6, 0.9], open * 20);
      if (p === was) return false;
      was = p;
      leaf.rotation.y = open * -1.9; light.power(open);
      glow.set(0, 0.9, 2, -1.6, open * 0.7, 1.8);
      const go = ease(p, 0, 0.74), z = mix(5.2, -1.5, go), k = min(1, go * 12, (1 - go) * 9);
      const y = 0.12 + step(z, 1.8) / 2 + step(z, 1.3) + step(z, 0.8), there = ease(p, 0.68, 0.78);
      him.position.set(0.9, y, z); him.rotation.y = PI - 0.5 * there;
      student.walk(6.7 * go, k, { armR: [mix(0.42, 0.75, there), 0, mix(0.7, 1, there), 0.42] });
      // The end of the cane sweeps ahead over the ground, to the side of the foot behind.
      grip.setFromMatrixPosition(hand.matrix).multiplyScalar(TALL); tip.x = sin((6.7 * go * PI * 2) / (1.1 * TALL)) * -0.34 * k;
      const far = (floorY: number) => grip.z + Math.sqrt(max(0.01, LONG ** 2 - (grip.y - floorY) ** 2 - (grip.x - tip.x) ** 2));
      tip.y = ground(z - far(0)) - y; tip.z = far(tip.y);
      stick.position.copy(grip); stick.quaternion.setFromUnitVectors(DOWN, tip.sub(grip).normalize());
    },
  };
}

/* A bus pulls in, its lift raises a rider to the lit door and the windows of the street come on. */
function* buses(): Making {
  const DOOR = 1.95, PANES = [-2.75, -1.75, -0.75, 0.25];
  // The side facing us is open at its windows and its door.
  const inside: THREE.Object3D[] = [];
  for (const [i, x] of [...PANES, 2.95].entries()) {
    inside.push(group([x, 0.86, 0.45], box(0.1, 1.1, 0.5, teal, [-0.24, 0, 0]), extra([0, 0.35, 0], PI / 2, i + 1, i % 2 ? "sit" : "read", 0.95, "sit")));
    if (i < 2) yield;
  }
  const shell = join(...inside, ...[[-1.05, 0.5, 4.7, 1.2], [3, 0.5, 0.8, 1.1], [DOOR, 0.5, 1.3, 0.3], [0, 2.6, 6.8, 0.4], [1, 1.7, 0.6, 0.9], [-3.3, 1.7, 0.2, 0.9], [-2.25, 1.7, 0.2, 0.9], [-1.25, 1.7, 0.2, 0.9], [-0.25, 1.7, 0.2, 0.9], [2.7, 1.6, 0.2, 1], [3.3, 1.6, 0.2, 1]].map(([x, y, w, h]) => box(w, h, 0.06, paper, [x, y, 1.03])),
    box(6.8, 2.5, 0.06, paper, [0, 0.5, -1]), box(6.7, 1.9, 0.05, LIT, [0, 0.86, -0.94]), box(6.8, 0.14, 2, olive, [0, 0.72, 0]), box(0.08, 2.5, 2, paper, [-3.4, 0.5, 0]), box(0.1, 1.1, 2, paper, [3.39, 0.5, 0]), box(0.14, 0.4, 2, deep, [3.39, 2.6, 0]),
    soft(6.9, 0.2, 2.1, paper, [0, 2.96, 0], 0.09), soft(4.4, 0.24, 1.4, mint, [-0.7, 3.14, 0], 0.09), box(4.5, 0.24, 0.05, gold, [-1.1, 1.26, 1.06]), box(0.7, 0.24, 0.05, gold, [3, 1.26, 1.06]), box(0.06, 0.24, 2.1, gold, [3.45, 1.26, 0]), ...[0.7, -0.7].map((z) => ball(0.12, LIT, [3.45, 0.98, z])));
  yield;
  const wheels = range(4).map(() => join(disc(0.52, 0.32, deep), disc(0.3, 0.36, mint), box(0.5, 0.08, 0.38, navy, [0, -0.04, 0]), box(0.08, 0.5, 0.38, navy, [0, -0.25, 0])));
  const wings = range(2).map(() => join(box(0.64, 1.86, 0.05, gold), box(0.46, 1.1, 0.07, PALE, [0, 0.6, 0])));
  yield;
  const lip = group([0, 0.02, 1.2], box(1.06, 0.05, 0.36, navy, [0, 0, 0.18]));
  const lift = group([DOOR, 0.78, 1.04], join(box(1.16, 0.08, 1.2, gold, [0, 0, 0.6]), ...[-0.55, 0.55].flatMap((x) => [box(0.05, 0.05, 1, gold, [x, 0.66, 0.6]), ...[0.1, 1.1].map((z) => box(0.05, 0.6, 0.05, gold, [x, 0.06, z]))])), lip);
  const bus = group([0, 0, 0.1], shell, ...wheels, ...wings, lift), rider = roller(pine, wood(2), navy, 1.08, { hair: "short", legs: DARK });
  yield;
  const { city, light } = skyline(6, 6.7, 0.5), LAMPS: V3[] = [[-4.95, 0.14, 3.7], [5.2, 0.14, 2]];
  yield;
  const taxi = turn(car(teal, 0.86), PI), shine = glows(3, AMBER), way = new THREE.CatmullRomCurve3([[4.1, 3.1], [2.8, 3.05], [2.45, 2.5], [2.45, 1.75]].map(([x, z]) => new THREE.Vector3(x, 0, z))), v = new THREE.Vector3(), d = new THREE.Vector3();
  yield;
  let was = -1;
  yield;
  const root = all(lay(soft(10.7, 0.1, 9.4, navy, [0.1, -0.04, -0.4]), ...[2.96, -3.75].map((z) => box(10.5, 0.12, 2.4, STONE, [0.1, 0.04, z])), ...range(7).map((i) => box(0.8, 0.02, 0.08, sand, [i * 1.57 - 4.6, 0.055, -1.1]))), city, enter(bus, "whole", 0.15), enter(taxi, "whole", 0.15), enter(rider, "whole", 0.3), shine);
  yield;
  root.add(...LAMPS.map((at) => group(at, lamppost(2.3))), ...[-4.2, 5.1].map((x) => group([x, 0.14, -2.75], tree(pine, 1.1))), turn(group([-3.6, 0.16, 3.4], bench(WOOD, 1.6)), 0.35));
  yield;
  root.add(join(extra([-3.95, 0.16, 3.55], 0.35, 7, "sit", 1.05, "sit"), extra([-3.3, 0.16, 3.3], 0.35, 3, "phone", 1.05, "sit"), extra([5, 0.16, 3.1], -1, 1, "hips", 1.12)),
      // The stop, with a bus for a sign
      lay(rod(0.03, 0.03, 2, deep, [-2.3, 0.16, 2.5]), box(0.6, 0.6, 0.06, gold, [-2.3, 1.7, 2.5]), box(0.4, 0.24, 0.1, navy, [-2.3, 1.9, 2.5])));
  yield;
  return {
    root,
    views: [{ eye: [10.6, 6.8, 21.6], at: [-0.4, 2.6, -0.4] }, { eye: [4.6, 5.3, 22.4], at: [-0.3, 2.85, -0.4] }],
    alive: true,
    update({ p, time, light: day }) {
      const dusk = ease(p, 0.35, 0.75), open = ease(p, 0.26, 0.34), x = mix(0.5, -2.5, (1 - clamp(p / 0.27)) ** 2);
      sun(day, mix(-6, -13, dusk), mix(17, 10, dusk), dusk, [x + 1.7, 2.5, 0.7], 2 + open * 6 - ease(p, 0.68, 0.76) * 4);
      bus.position.y = sin(time * 9) * 0.006 * (1 - open);
      if (p === was) return false;
      was = p;
      bus.position.x = x;
      wheels.forEach((o, i) => { o.position.set(i % 2 ? 0.6 : -2.35, 0.56, i < 2 ? 0.92 : -0.86); o.rotation.z = x / -0.52; });
      wings.forEach((o, i) => o.position.set(DOOR + (i ? 1 : -1) * (0.33 + open * 0.62), 0.84, 1.12));
      // Down to the pavement, then up with the rider
      const up = ease(p, 0.54, 0.66), down = ease(p, 0.36, 0.43) * (1 - up), roll = ease(p, 0.36, 0.54), inside = ease(p, 0.65, 0.75);
      lift.visible = open > 0.4; lift.rotation.x = ease(p, 0.3, 0.37) * 1.5 - 1.5; lift.position.y = mix(0.78, 0.17, down); lip.rotation.x = ease(down, 0.7, 1) * 1.5 - 1.35;
      way.getPointAt(roll, v); way.getTangentAt(roll, d);
      rider.position.set(v.x, inside ? 0.87 : mix(0.16, lift.position.y + 0.09, ease(v.z, 2.62, 2.34)), v.z - inside * 1.4); rider.rotation.y = atan2(-d.z, d.x) - ease(p, 0.7, 0.8) * 2.45;
      rider.roll(roll * 2.6 + inside * 1.4, min(1, sin(roll * PI) * 3 + sin(inside * PI)));
      taxi.position.set(mix(4.9, -4.9, ease(p, 0, 0.8)), 0.06, -1.75);
      light((i, wx, y) => { const far = (abs(wx - 2) + y) / 50; return noise(i, 6) > 0.74 ? 0.12 : ease(p, 0.5 + far, 0.54 + far); });
      LAMPS.forEach(([lx, , lz], i) => shine.set(i, lx, 2.6, lz, 0.25 + dusk * 0.5, 0.75)); shine.set(2, x + DOOR, 2, 0.6, open * 0.45, 1.5);
    },
  };
}

/* Michigan Stadium. Rows climb outwards from a field below. */
function* stadium(): Making {
  const N = 96, BLUE = "#134a73", FIELD = "#6f7d3a", rounds: Record<number, THREE.CatmullRomCurve3> = {};
  const height = (r: number) => 0.2 + r * 0.088, top = height(16), pow = (v: number) => Math.sign(v) * abs(v) ** 0.645;
  /** The line all the way round, a number of rows out. It starts at the north. */
  const round = (r: number) => (rounds[r] ??= new THREE.CatmullRomCurve3(range(80).map((i) => { const t = (i / 40 - 0.5) * PI; return new THREE.Vector3((2.05 + r * 0.19) * pow(cos(t)), 0, (3.15 + r * 0.19) * pow(sin(t))); }), true));
  const spot = (r: number, share: number) => round(r + 0.5).getPointAt((share + 1) % 1).setY(height(r));
  // One long fold of paper: up the outside, over the rim and down every row
  const fold = [[17, 0, "#bd8763"], [17, top, STONE], [15, top, STONE], ...range(15).flatMap((i) => [[15 - i, height(14 - i), i % 5 ? BLUE : teal], [14 - i, height(14 - i), i % 5 ? BLUE : teal]]), [0, 0.1, BLUE]] as [number, number, string][];
  const sheets = new THREE.PlaneGeometry(1, 1, N, fold.length - 1), tint = new THREE.Color();
  yield;
  fold.forEach(([r, y], k) => round(r).getSpacedPoints(N).forEach(({ x, z }, i) => sheets.attributes.position.setXYZ(k * (N + 1) + i, x, y, z)));
  yield;
  const bowl = sheets.toNonIndexed();
  yield;
  bowl.computeVertexNormals();
  yield;
  // Stairs run up between the sections.
  bowl.setAttribute("color", new THREE.Float32BufferAttribute(range(N * (fold.length - 1)).flatMap((i) => { const color = fold[floor(i / N)][2], rgb = tint.set(color === BLUE && i % 8 === 3 ? "#4f86a3" : color).toArray(); return range(6).flatMap(() => rgb); }), 3));
  yield;
  const field = turn(sheet(3.5, 6, (c) => {
    range(13).forEach((i) => { c.fillStyle = i % 12 ? (i % 2 ? FIELD : olive) : navy; c.fillRect(0.5, 0.12 + i * 0.45, 2.5, 0.44); });
    c.strokeStyle = paper; c.lineWidth = 0.035; c.strokeRect(0.5, 0.12, 2.5, 5.83);
  }, [0, 0.03, 3], FIELD), 0, -PI / 2);
  // One marker for each pair of accessible seats, by section and season
  const seats = [[0, 41, -0.09, 0.09, 9], [0, 40, 0.41, 0.59, 9], [1, 48, 0.14, 0.36, 6], [1, 48, 0.14, 0.36, 7], [2, 56, 0.14, 0.36, 11], [2, 24, 0.86, 0.9, 9], [2, 36, 0.65, 0.85, 7], [2, 36, 0.65, 0.85, 11]]
    .flatMap(([from, n, a, b, r]) => range(n).map((i) => ({ v: spot(r, mix(a, b, (i + 0.5) / n)), from, order: i / n })));
  const dots = plain(many(new THREE.SphereGeometry(0.07, 8, 5), 329, AMBER)), shine = glows(335, AMBER, 0.2);
  yield;
  // Everyone in the bowl, then 64 in the marching band
  const fans = range(15).flatMap((r) => range(104 + r * 9).map((i) => { const share = (i + noise(i, r) * 0.5) / (104 + r * 9); return { v: spot(r, share), share }; })).filter(({ v, share }) => abs(((share * N) % 8) - 3.5) > 0.7 && !seats.some((s) => s.v.distanceTo(v) < 0.13)), total = fans.length + 64;
  yield;
  const people = plain(many(new THREE.CylinderGeometry(0.03, 0.052, 0.11, 5, 1, true).translate(0, 0.055, 0), total, (i) => (fans[i] ? [navy, "#2c6b96", teal, mint, paper][floor(noise(i) * 5)] : i % 4 ? paper : teal))), heads = plain(many(new THREE.OctahedronGeometry(0.038).translate(0, 0.137, 0), total, wood));
  yield;
  people.place((o, i) => (fans[i] ? o.position.copy(fans[i].v) : o.scale.setScalar(1.7)));
  heads.instanceMatrix = people.instanceMatrix;
  const spots = people.instanceMatrix.array;
  const flags = plain(many(cut(polygon([[0, 0], [0.4, 0.4], [0, 0.5]]), 0.01, paper, undefined, 0).geometry, 26, (i) => PAINTS[2 + (i % 3)]));
  yield;
  const boards = ["81", "177", "329"].map((n) => sheet(3.9, 2, (c) => {
    c.fillStyle = AMBER; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 1.25px ClubSans, Arial, sans-serif"; c.fillText(n, 1.4, 0.82);
    c.font = "500 0.5px ClubSans, Arial, sans-serif"; c.fillText("pairs of seats", 1.95, 1.66); access(c, 2.68, 0.2, 1.06, paper);
  }, undefined, deep));
  yield;
  const whole = all(solid(bowl, paint("#fff", { vertexColors: true })), field, people, heads, dots, shine, flags, turn(group([0, top + 0.2, -6.4], ...boards), 0, -0.2), join(box(4.5, 0.05, 6.8, FIELD), ...[-1.2, 1.2].map((x) => rod(0.07, 0.07, 2, deep, [x, 0, -6.4])),
    ...range(23).map((i) => { const { x, z } = spot(16.5, i / 23), d = round(17).getTangentAt(i / 23); return turn(group([x, 0, z], box(0.2, 1.1, 0.06, DARK), box(0.14, top, 0.14, STONE, [0.6, 0, 0])), atan2(-d.z, d.x)); }),
    // Suites on the two long sides, with floodlights along their roofs
    ...[-5.5, 5.5].flatMap((x) => [box(0.75, 3.5, 6.4, navy, [x, 0, 0]), ...range(3).map((i) => box(0.8, 0.3, 6, LIT, [x, 1.95 + i * 0.48, 0])), ...range(12).map((i) => box(0.83, 1.4, 0.05, navy, [x, 1.9, i * 0.55 - 3])), box(0.95, 0.14, 6.7, paper, [x, 3.5, 0]), ...[-2.2, 0, 2.2].flatMap((z) => { shine.set(seats.length + (x > 0 ? 1 : 4) + z / 2.2, x, 4.4, z, 0.5, 0.85, LIT); return [rod(0.04, 0.04, 0.7, deep, [x, 3.6, z]), box(0.12, 0.3, 0.9, LIT, [x, 4.2, z])]; })])));
  yield;
  let last = -1;
  // Lawn all round, with a path to the gates at each end
  const root = all(enter(lay(plate(13, 0.14, 14.6, LAWN, [0, -0.14, -0.15]), box(1.7, 0.02, 0.8, STONE, [0, 0, 6.72])), "ground"), enter(whole, "whole"),
    ...[[4.9, 6.2], [5.6, 5.3], [-4.1, 6.4], [-5.5, 5.4], [5.5, -5.9], [-5.3, -6]].map(([x, z], i) => group([x, 0, z], tree(i % 3 ? pine : teal, i % 2 ? 0.7 : 1))));
  yield;
  return {
    root,
    views: [{ eye: [7, 9.6, 23.4], at: [0, 1.2, 0] }, { eye: [-3, 23, 15.4], at: [0.1, 0.75, -0.1] }],
    alive: true,
    update({ step, p, time, light: day }) {
      sun(day, mix(-13, -6, p), mix(11, 17, p), 0.2);
      flags.place((o, i) => { o.position.copy(spot(16, i / 26)); o.rotation.y = sin(time * 1.6 + i * 0.7) * 0.35 - 0.5; });
      // A wave goes round, and everyone jumps when seats arrive.
      fans.forEach(({ v, share }, i) => { const rise = max(0, cos((share - time * 0.07) * PI * 2)) ** 30 * 0.12 + sin((step % 1) * PI) * abs(sin(time * 8 + i)) * 0.07; spots[i * 16 + 13] = v.y + rise; spots[i * 16 + 5] = 1 + rise * 4; });
      // The band stands in ranks, then as a wheel of eight spokes that turns.
      for (let k = 0; k < 64; k++) { const row = floor(k / 8), a = row * PI / 4 + time * 0.1, far = 0.25 + (k % 8) * 0.14, i = (fans.length + k) * 16, move = ease(step); spots[i + 12] = mix((k % 8) * 0.25 - 0.9, cos(a) * far, move); spots[i + 14] = mix(row * 0.33 - 1.2, sin(a) * far, move); spots[i + 13] = 0.07 + abs(sin(time * 2.4 + k)) * 0.025; }
      people.instanceMatrix.needsUpdate = true;
      if (step === last) return false;
      last = step;
      boards.forEach((o, i) => { o.visible = i === Math.round(step); });
      dots.place((o, i) => {
        const { v, from, order } = seats[i], t = from ? clamp((step - from + 1) * 1.7 - order * 0.7) : 1, flash = sin(t * PI);
        o.position.set(v.x, v.y + 0.07, v.z); o.scale.setScalar(ease(t));
        shine.set(i, v.x, o.position.y, v.z, ease(t) * 0.3 + flash * 0.5, 0.2 + flash * 0.2);
      });
      return false;
    },
  };
}

/* A traveler follows a stripe on the floor from the garage, onto a shuttle, through the terminal and up to the plane. */
function* airport(): Making {
  const ROAD = 2.95, BACK = -4.15, SILL = 0.34, SEAT = 0.34;
  /** The floor under a place: flat, then a gentle way up to the door of the plane. */
  const floorAt = (z: number) => 0.12 + clamp((-1.6 - z) / 2) * (SILL - 0.12);
  const route = (...points: [number, number][]) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const out = route([-4.75, 1.4], [-3.9, 1.38], [-3.42, 1.55], [-3.3, 2.05], [-3.3, ROAD]), into = route([1.1, ROAD], [1.1, 1.6], [1.1, 0.4], [0.95, -0.5], [0.5, -1], [-0.2, -1.12], [-0.58, -1.45], [-0.62, -2.1], [-0.62, -3.3]);
  /** A painted stripe along part of a route. */
  const stripe = (way: THREE.CatmullRomCurve3, from: number, to: number) => {
    const n = 48, at: number[] = [], index: number[] = [], v = new THREE.Vector3(), d = new THREE.Vector3();
    range(n + 1).forEach((i) => { const u = mix(from, to, i / n); way.getPointAt(u, v); way.getTangentAt(u, d); for (const k of [-0.12, 0.12]) at.push(v.x + d.z * k, floorAt(v.z) + 0.012, v.z - d.x * k); if (i < n) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1); });
    const g = new THREE.BufferGeometry().setIndex(index).setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(at.map((_, i) => +(i % 3 === 1)), 3));
    return solid(g, gold);
  };
  yield;
  const fin = (points: [number, number][], color: string, at: V3, x = 0) => turn(cut(polygon(points), 0.09, color, at, 0), 0, x);
  const pod = (r: number, l: number, color: string, at?: V3) => turn(solid(new THREE.CapsuleGeometry(r, l, 8, 24), color, at), 0, 0, PI / 2);
  // The plane waits with its door at the end of the bridge.
  const jet = size(group([-2.1, 0.98, BACK], pod(0.5, 4.1, paper), fin([[0, 0], [0.9, 0], [0, 1.4], [-0.5, 1.4]], teal, [-2.2, 0.35, 0]),
    ...[1, -1].flatMap((s) => [fin([[0, 0], [1, 0], [-0.4, 1.6], [-0.9, 1.6]], paper, [-0.4, -0.1, s * 0.3], s * PI / 2), fin([[0, 0], [0.5, 0], [-0.2, 1], [-0.5, 1]], teal, [-2.1, 0, s * 0.3], s * PI / 2), pod(0.17, 0.5, navy, [0, -0.3, s * 0.95]), ...range(9).map((i) => box(0.13, 0.16, 0.06, navy, [i * 0.3 - 1.65, 0.08, s * 0.47]))]),
    box(0.3, 0.16, 0.7, navy, [2.25, 0.16, 0]), box(4.6, 0.09, 1.02, gold, [0, -0.13, 0]), box(0.46, 0.68, 0.06, LIT, [1.23, -0.52, 0.47]), ...[[1.7, 0], [-0.5, 0.34], [-0.5, -0.34]].flatMap(([x, z]) => [rod(0.03, 0.03, 0.32, deep, [x, -0.72, z], 6), disc(0.1, 0.12, deep, [x, -0.62, z])])), 1.2);
  yield;
  // The shuttle is open at its sides, so its rider stays in view. Its ramp folds up to close the door.
  const van = size(join(box(2.1, 0.1, 0.96, teal, [0, 0.09, 0]), soft(2.2, 0.14, 1.04, teal, [0, 1.5, 0]), soft(0.5, 0.5, 0.94, teal, [0.8, 0.19, 0]), ...[0.44, -0.44].flatMap((z) => [...[-1, 0.45, 1].map((x) => box(0.06, 1.34, 0.06, teal, [x, 0.19, z])), ...[-0.72, 0.68].map((x) => disc(0.18, 0.14, deep, [x, 0.18, z * 1.06]))]), box(1.4, 0.26, 0.04, gold, [-0.26, 0.19, 0.46]),
    extra([0.72, 0.32, 0], PI / 2, 5, "sit", 0.75, "sit")), 1.12);
  const ramp = group([-0.34, SEAT - 0.14, -0.54], box(0.86, 0.03, 1.14, gold, [0, 0, -0.57])), shuttle = all(van, ramp);
  yield;
  const garage = join(box(3.1, 0.14, 2.7, paper, [-3.75, 0.82, -0.35]), ...[1.31, -1.31].map((z) => box(3.1, 0.3, 0.08, paper, [-3.75, 0.82, z - 0.35])), ...range(3).flatMap((k) => [0, 1].map((i) => box(0.17, 0.75, 0.17, olive, [k * 1.4 - 5.1, 0.1, i * 2.3 - 1.5]))),
      ...range(6).map((i) => group([(i % 3) * 0.95 - 4.7, 0.1 + floor(i / 3) * 0.86, noise(i) - 0.7], soft(0.56, 0.2, 0.98, PAINTS[(i * 2) % 5], [0, 0.05, 0], 0.06), box(0.46, 0.17, 0.5, PALE, [0, 0.24, 0]))),
      group([-4.95, 0.1, -2.6], rod(0.3, 0.42, 3.1, paper), rod(0.6, 0.3, 0.3, paper, [0, 3.1, 0], 8), rod(0.6, 0.6, 0.4, navy, [0, 3.4, 0], 8), rod(0.4, 0.7, 0.3, teal, [0, 3.8, 0], 8))),
    terminal = join(cut((s) => { s.moveTo(-3.1, 0); s.quadraticCurveTo(0, 1.6, 3.3, 0.45); s.lineTo(3.3, 0.66); s.quadraticCurveTo(0, 1.84, -3.1, 0.2); }, 2.9, navy, [2.5, 2.05, -0.4]), group([2.5, 0.1, -0.4], box(5.7, 0.02, 2.4, paper), box(5.7, 2.05, 0.1, teal, [0, 0.02, -1.18]), box(0.1, 2.05, 2.4, teal, [2.8, 0.02, 0]), ...[-2.8, -2, -0.8, 0.4, 1.6, 2.8].map((x) => box(0.09, 2.1, 0.09, paper, [x, 0.02, 1.18])), box(5.7, 0.12, 0.14, paper, [0, 2.02, 1.18]),
      // The way to the gate is open. Beside it are a desk and the board of flights.
      box(0.1, 0.4, 2.4, teal, [-2.8, 1.67, 0]), box(0.09, 0.5, 1.1, teal, [-2.8, 0.02, 0.6]), box(2, 0.55, 0.4, navy, [1.65, 0.02, -0.55]), box(1.9, 0.62, 0.05, deep, [1.3, 1.1, -1.1]), ...range(4).map((i) => box(1.5, 0.05, 0.03, honey, [1.3, 1.18 + i * 0.13, -1.07])), extra([1.6, 0.02, -0.9], 0, 3, "talk", 0.84), extra([1.3, 0.02, 0], PI, 1, "talk", 0.86)));
  yield;
  // An open ramp with rails goes up to the plane, about 1 in 9.
  const bridge = join(turn(cut(polygon([[0, 0], [0, 0.02], [2.05, SILL - 0.1], [2.05, 0]]), 0.74, paper, [-0.62, 0.1, -1.6], 0), PI / 2), box(0.72, 0.02, 0.98, paper, [-0.62, 0.1, -1.11]),
    ...[-0.97, -0.27].flatMap((x) => [...[-1.62, -2.6, -3.55].map((z) => box(0.05, 0.62, 0.05, navy, [x, 0.1, z])), box(0.05, 0.05, 1.98, navy, [x, 0.7, -2.6])]), box(0.05, 0.62, 0.05, navy, [-0.97, 0.1, -0.64]), box(0.05, 0.05, 1, navy, [-0.97, 0.7, -1.12]), box(0.66, 0.05, 0.05, navy, [-0.62, 0.7, -0.64]));
  yield;
  const traveler = roller(BRICK, wood(2), deep, 0.96, { hair: "curls", legs: DARK });
  yield;
  const beacon = glows(2, AMBER), v = new THREE.Vector3(), d = new THREE.Vector3();
  let was = -1;
  yield;
  const root = all(lay(plate(10.8, 0.1, 9.7, STONE, [0, 0, -0.35]), box(10.2, 0.05, 1.8, navy, [0, 0.07, 3.1]), box(9.8, 0.05, 2, pine, [0, 0.07, -4.02]), ...range(16).map((i) => box(0.6, 0.014, 0.08, paper, [(i % 8) * 1.35 - 4.7, 0.12, i < 8 ? BACK : 3.75])), stripe(out, 0, 0.74), stripe(into, 0.17, 0.99)),
      enter(garage, "stands", 0.2), beacon, enter(terminal, "stands", 0.2), enter(bridge, "stands", 0.2), enter(join(jet), "stands", 0.1), enter(shuttle, "whole", 0.3), enter(traveler, "whole", 0.3));
  yield;
  const chair = crowdShapes("ride").chair!;
  yield;
  const people = [extra([-2.35, 0.1, 1.75], 0.3, 2, "relaxed", 0.86), extra([1.95, 0.1, 1.45], -0.5, 3, "show", 0.86)];
  yield;
  root.add(join(...people,
        // Wheelchairs under a sign that can be found
        ...[0.95, 1.6].map((z) => size(group([-1.6, 0.1, z], solid(chair, navy)), 0.82)), rod(0.03, 0.03, 1.4, deep, [-1.75, 0.1, 0.3])));
  yield;
  root.add(sheet(0.7, 0.7, (c) => access(c, 0.05, 0.03, 0.64, paper), [-1.75, 1.1, 0.3], navy), group([0.1, 1.66, 0.86], sign("Gate", 0.42, paper, navy)));
  yield;
  return {
    root,
    views: [{ eye: [-12, 8.8, 20.4], at: [0, 1.9, -0.3] }, { eye: [-4.4, 7.7, 20.8], at: [0, 1.75, -0.3] }],
    alive: true,
    update({ p, time, light: day }) {
      const a = ease(p, 0.02, 0.2), ride = ease(p, 0.24, 0.42), b = ease(p, 0.46, 0.9), off = ease(p, 0.6, 0.74);
      sun(day, mix(-13, -8, p), mix(10, 16, p), 0, [2.6, 1.7, -0.3], 5);
      beacon.set(0, -4.95, 4.2, -2.6, 0.5 + sin(time * 2) * 0.4, 0.6); beacon.set(1, -0.62, 0.85, -3.5, 0.55 * ease(p, 0.6, 0.85), 0.75);
      if (p === was) return false;
      was = p;
      shuttle.position.set(mix(-3.3, 1.1, ride) + 0.34 + off * 2.5, 0.12, ROAD);
      ramp.rotation.x = mix(-0.19, 1.45, ease(p, 0.19, 0.24) - ease(p, 0.41, 0.46) + ease(p, 0.55, 0.6));
      // Up the ramp, a turn to ride facing forward, then a turn to roll down again
      const way = b ? into : out; way.getPointAt(b || a, v); way.getTangentAt(b || a, d);
      const up = v.z > 1.2 ? clamp((v.z - 1.27) / 1.14) : 0, facing = a < 1 || b ? atan2(-d.z, d.x) : mix(-PI / 2, PI / 2, (ease(p, 0.2, 0.25) + ease(p, 0.38, 0.45)) / 2);
      traveler.position.set(a < 1 || b ? v.x : mix(-3.3, 1.1, ride), mix(floorAt(v.z) + 0.013, SEAT, up), v.z); traveler.rotation.y = facing;
      traveler.roll(a * out.getLength() + b * into.getLength(), min(1, 6 * sin(PI * (b || a))));
    },
  };
}

/* Two runners on a tether circle the lake and a lamp comes on at each of 25 posts. */
function* park(): Making {
  const road = cord([[-3.6, 0, 3], [-4.4, 0, 0.8], [-3.5, 0, -1.4], [-1.4, 0, -2.4], [0.8, 0, -1.9], [2.8, 0, -2.6], [4.4, 0, -1.3], [4.2, 0, 0.8], [2.6, 0, 1.8], [1.8, 0, 3.2], [-0.8, 0, 3.7]], 0.52, sand, true), long = road.curve.getLength();
  yield;
  road.scale.y = 0.1; road.position.y = 0.16; plain(road);
  const TALL = 1.22, at = (t: number) => road.curve.getPointAt((0.9 + t) % 1), way = (t: number) => road.curve.getTangentAt((0.9 + t) % 1);
  // Posts stand on the inside of the loop.
  const spots = range(25).map((i) => { const t = (i + 0.5) / 25, v = at(t), d = way(t); return [v.x - d.z * 0.72, v.z + d.x * 0.72]; });
  const shine = glows(25, AMBER, 0.5), bulbs = plain(many(new THREE.SphereGeometry(0.125, 12, 8), 25, AMBER));
  yield;
  const runner = walker(gold, SKIN, TALL, { ...HAIR, legs: navy, seed: 7 });
  yield;
  const guide = walker(teal, wood(1), TALL, { hair: "curls", legs: DARK });
  yield;
  runner.position.set(0.31, 0, -0.14); guide.position.set(-0.31, 0, 0.14);
  const tether = turn(rod(0.022, 0.022, 0.3, paper), 0, PI / 2, 0.41), pair = all(runner, guide, tether), held = runner.hands.R.add(all());
  /** Running, a full step of each foot for every turn. */
  const running = (turns: number): Pose => {
    const a = turns * PI * 2, leg = (k: number) => [0.28 + sin(a + k) * 0.8, 0.02, 0.32 + max(0, cos(a + k)) * 1.45], arm = (k: number) => [sin(a + k) * -0.62 - 0.08, 0.14, 1.55, 0.15];
    return { legL: leg(0), legR: leg(PI), armL: arm(0), armR: arm(PI), back: [0.17, 0, 0], head: [-0.1, 0, 0], drop: 0.05 - abs(sin(a)) * 0.1 };
  };
  const { city, light } = skyline(9, 5, 0.36);
  yield;
  const lake = (grow: number, y: number, color: string) => turn(cut((s) => { s.absellipse(0, 0, 2.5 * grow, 1.15 * grow, 0, PI * 2); }, 0.03, color, [-0.3, y, 0.45], 0), 0, -PI / 2);
  const boats = range(2).map((i) => lay(solid(new THREE.SphereGeometry(0.5, 16, 6, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.44, 0.42), i ? BRICK : navy, [0, 0.24, 0]), solid(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 20).scale(1, 1, 0.43), WOOD, [0, 0.23, 0]), extra([0, 0.1, 0], -PI / 2, i + 3, "carry", 0.7, "sit"), ...[1, -1].map((k) => turn(rod(0.03, 0.014, 0.5, honey, [0, 0.34, 0], 5), 0, k * 1.95))));
  yield;
  // A stone bridge over the waist of the lake
  const bridge = turn(group([0.55, 0.12, 0.45], ...range(13).map((i) => { const u = i / 6 - 1; return turn(group([u * 1.4, 0.6 * (1 - u * u), 0], box(0.27, 0.12, 0.8, STONE), ...[0.36, -0.36].flatMap((z) => [box(0.04, 0.3, 0.04, paper, [0, 0.1, z]), box(0.27, 0.06, 0.06, paper, [0, 0.38, z])])), 0, 0, u * -0.7); }), extra([0, 0.72, 0], 0.4, 3, "relaxed", 0.84)), 1.25);
  yield;
  let was = -1;
  const root = all(lay(plate(10.8, 0.16, 9.7, LAWN, [0, -0.02, -0.3]), lake(1.06, 0.14, STONE), lake(1, 0.157, teal)), road, city, bulbs, shine, ...boats, enter(pair, "whole", 0.3));
  yield;
  for (const [i, [x, z]] of [[-4.9, 3.1], [-4.9, -0.7], [-4.9, -2.9], [-2.9, -3.3], [-0.3, -3.2], [1.5, -3.3], [4.9, -3], [-3.3, 0.3], [4.9, 3.4]].entries()) {
    root.add(group([x, 0.14, z], tree([pine, BRICK, teal, olive][i % 4], 0.8 + noise(i) * 0.4)));
    if (i % 3 === 1) yield;
  }
  const fans = [extra([-2.98, 0.14, 4.35], 2.2, 1, "wave", 1.05), extra([-2.32, 0.14, 4.42], 2.5, 7, "clap", 1.03)];
  yield;
  root.add(enter(join(bridge, ...fans, ...spots.flatMap(([x, z]) => [rod(0.024, 0.05, 0.7, deep, [x, 0.14, z], 6), ball(0.115, paper, [x, 0.86, z])])), "whole", 0.3));
  yield;
  return {
    root,
    views: [{ eye: [7, 10, 21.5], at: [0, 1, -0.3] }, { eye: [-6, 10.4, 21.5], at: [0, 1.35, -0.3] }],
    alive: true,
    update({ p, time, light: day }) {
      const far = ease(p, 0, 0.8), dusk = ease(p, 0.3, 0.8), v = at(far), d = way(far), turns = (far * long) / 2.32;
      sun(day, mix(10, -14, p), mix(17, 9, dusk), dusk);
      boats.forEach((o, i) => { const a = time * 0.09 + i * 3; o.position.set(cos(a) * 0.7 - 1.45, 0.13 + sin(time + i) * 0.01, 0.45 + sin(a) * 0.45); o.rotation.y = -a - PI / 2; });
      bulbs.place((o, i) => { const [x, z] = spots[i], lit = ease(far * 25.5 - i - 0.4), spark = sin(lit * PI) * 0.4; shine.set(i, x, 0.86, z, lit * 0.8 + spark, 0.42 + spark * 0.5); o.position.set(x, 0.86, z); o.scale.setScalar(lit); });
      if (p === was) return false;
      was = p;
      pair.position.set(v.x, 0.2, v.z); pair.rotation.y = atan2(d.x, d.z);
      runner.pose(running(turns)); guide.pose(running(turns + 0.5));
      tether.position.setFromMatrixPosition(held.matrix).multiplyScalar(TALL).add(runner.position);
      light((i) => (noise(i, 6) > 0.7 ? 0.1 : ease(dusk, noise(i, 9) * 0.7, noise(i, 9) * 0.7 + 0.2)));
    },
  };
}

/* Someone at Bernstein's side reads to them, and the lamps of a dark hall come on. */
function* court(): Making {
  const HIS = 4, READER = 5, arc = (i: number) => { const a = (i - 3.5) * 0.178; return { x: sin(a) * 7.4, z: 3.6 - cos(a) * 7.4, a }; }, { x: hx, z: hz } = arc(HIS);
  const bench: THREE.Object3D[] = [];
  for (const i of range(8)) {
    const { x, z, a } = arc(i), his = i === HIS, color = his ? gold : mint, pose: Pose = { ...poses.carry, head: his ? [0.1, 0.14, 0.12] : [0.05, 0, (i - 3.5) * 0.05] };
    const who = i === READER ? sitter(teal, "#c08a55", 1.45, { hair: "bob", seed: 2, pose: { ...poses.read, head: [0.3, 0, 0], back: [0, 0, 0] } }) : sitter(deep, his ? SKIN : wood(i + 4), 1.5, { ...(his ? HAIR : { hair: i % 2 ? "bob" : i % 3 ? "short" : "bun", tint: ["#2a1a12", "#6b4426", "#1c1714", "#b9b4aa"][i % 4] } as const), seed: i, pose });
    yield;
    bench.push(turn(group([x, 0, z], box(0.5, 0.8, 0.5, DARK, [0, 0.45, 0]),
      // The reader has a plain chair, turned to the justice.
      ...(i === READER ? [turn(group([0, 0, 0], box(0.84, 0.16, 0.76, WOOD, [0, 1.24, 0]), box(0.84, 0.8, 0.09, WOOD, [0, 1.4, -0.36]), group([0, 0.98, 0.05], who), turn(box(0.42, 0.02, 0.54, paper, [0, 1.86, 0.5]), 0, 0.95)), -0.5)]
        : [cut(arch(0.5, 1.5), 0.2, color, [0, 1.3, -0.35]), cut(arch(0.34, 1.34), 0.1, his ? honey : teal, [0, 1.45, -0.2]), box(1, 0.2, 0.8, color, [0, 1.2, 0]), group([0, 0.98, 0.05], who)])), -a),
    // The desk before it, with papers and a lamp
    turn(group([x * 0.86, 0, z + 1.5 - abs(i - 3.5) * 0.105], box(1.36, 1.75, 0.5, WOOD), soft(1.46, 0.14, 0.86, paper, [0, 1.75, 0]), box(0.96, 1.1, 0.06, honey, [0, 0.3, 0.25]), box(1.36, 0.1, 0.1, gold, [0, 1.6, 0.24]), box(0.42, 0.02, 0.3, paper, [0.1, 1.89, 0]), rod(0.02, 0.05, 0.3, gold, [-0.5, 1.89, -0.1]), rod(0.06, 0.13, 0.12, pine, [-0.5, 2.18, -0.1])), a * -0.92));
    // A long white cane leans on the gold chair, where a hand finds it.
    if (his) { const stick = cane(2.05); stick.position.set(x - 0.5, 2.48, z - 0.12); stick.rotation.set(-0.14, -a, -0.06, "YXZ"); bench.push(stick); }
  }
  yield;
  const BAYS = range(7).map((i) => (i - 3) * 1.44), COLUMNS = range(8).map((i) => (i - 3.5) * 1.44), glass = paint("#7fb2bd", { emissive: PALE });
  const hall = lay(box(10.8, 6.2, 0.3, pine, [0, 0.1, -4.7]), soft(11.1, 0.42, 1, paper, [0, 6.1, -4.4]), box(10.9, 0.12, 0.8, gold, [0, 5.98, -4.4]),
    ...COLUMNS.flatMap((x) => [soft(0.62, 0.3, 0.62, paper, [x, 0.16, -4.2]), rod(0.2, 0.24, 5.2, teal, [x, 0.46, -4.2], 10), soft(0.62, 0.3, 0.62, paper, [x, 5.66, -4.2]), rod(0.12, 0.04, 0.36, LIT, [x, 3.16, -3.88])]),
    ...BAYS.flatMap((x) => [box(0.04, 1.5, 0.06, pine, [x, 3.85, -4.48]), box(0.72, 0.04, 0.06, pine, [x, 4.6, -4.48]), box(0.92, 0.09, 0.18, paper, [x, 3.75, -4.5])]));
  yield;
  const lamps = glows(10, AMBER, 0.7), drop = beam([hx, 6.6, hz + 0.5], [hx, 1.6, hz + 0.45], 1.25, LIT, 0.5, 0.12);
  const shafts = [0, 2, 4].map((i) => beam([BAYS[i], 5.1, -4.4], [BAYS[i] + 2.6, 0.2, 2.6], 0.85, PALE, 0.6, 0.3));
  const root = all(enter(lay(plate(10.5, 0.16, 9.7, "#7d5a30", [0, 0, -0.2]), box(1.6, 0.02, 5.6, gold, [0, 0.155, 1.9]), box(1.45, 0.02, 5.5, "#8f3f35", [0, 0.17, 1.9]), box(10.6, 0.3, 3.5, pine, [0, 0.16, -2.75])), "ground"),
      enter(all(hall, ...BAYS.map((x) => plain(cut(arch(0.36, 1.15), 0.03, glass, [x, 3.85, -4.54], 0)))), "stands", 0.18), enter(all(drop, ...shafts), "whole", 0.5), lamps);
  yield;
  root.add(enter(lay(...bench), "stands", 0.26));
  yield;
  const listening: THREE.Object3D[] = [];
  for (const i of range(10)) {
    const x = (i < 5 ? -4.4 : 2.6) + (i % 5) * 0.45;
    listening.push(extra([x, 0.24, 3 + (i % 2) * 0.9], PI + (hx - x) * 0.05, i + 1, "sit", 1.12, "sit"));
    if (i % 3 === 0) yield;
  }
  const speaker = extra([-1.15, 0.16, 2.35], PI - 0.42, 2, "talk", 1.45);
  yield;
  root.add(
      // Someone speaks to them all.
      enter(join(...listening, speaker, group([-1.15, 0.16, 1.65], box(1.1, 1.25, 0.6, WOOD), turn(box(1.2, 0.08, 0.76, paper, [0, 1.28, 0]), 0, 0.16)),
        ...[-3.5, 3.5].flatMap((x) => [3.1, 4].flatMap((z) => [box(2.4, 0.4, 0.4, WOOD, [x, 0.16, z]), box(2.4, 0.9, 0.07, WOOD, [x, 0.16, z + 0.24])]))), "whole", 0.3));
  yield;
  return {
    root,
    views: [{ eye: [-6.5, 7.6, 23.4], at: [0.1, 3, -0.3] }, { eye: [2.4, 5.7, 21.8], at: [-0.25, 3.05, -0.3] }],
    alive: true,
    update({ time, p, light: day }) {
      const wake = ease(p, 0.04, 0.24), out = ease(p, 0.12, 0.72), dawn = ease(p, 0.35, 0.85);
      sun(day, -10, 14, 0, [hx - 0.1, 4.6, hz + 2.1], 3 + wake * 27);
      day.sun = mix(0.12, 0.26, out); day.sky = mix(0.26, 0.42, out); day.warm = dawn > 0.4 ? "#ffd6a6" : "#a9cdf0";
      drop.power(wake * 0.9); shafts.forEach((s, i) => s.power(mix(0.45, 1, dawn) * (0.92 + sin(time * 0.4 + i) * 0.08)));
      glass.emissiveIntensity = mix(0.3, 0.75, dawn);
      COLUMNS.forEach((x, i) => { const on = ease(out, abs(x - hx) / 8, abs(x - hx) / 8 + 0.2); lamps.set(i, x, 3.4, -3.75, on * 0.72, 0.62 + on * 0.35); });
      lamps.set(8, hx, 6.4, hz + 0.5, wake * 0.8, 0.6); lamps.set(9, hx, 2.6, hz + 0.6, wake * 0.28, 1.7);
      return false;
    },
  };
}

export const models: Models = { law, buses, stadium, airport, park, court };
