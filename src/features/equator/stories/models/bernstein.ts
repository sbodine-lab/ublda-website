import * as THREE from "three";
import { C, ball, beam, bench, box as soft, car, clamp, cord, crowdShapes, cut, ease, enter, fuse, glows, group, hoop, lamppost, many, mix, noise, paint, polygon, poses, range, rod, roller, sheet, sign, sitter, size, solid, tree, turn, walker, wood, type Backdrop, type Light, type Making, type Models, type Pose, type PoseName, type V3 } from "./kit";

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

/* A student with a white cane walks into a law school while the test's drawings drift off the page. */
function* law(): Making {
  const marks = plain(many(new THREE.TorusGeometry(0.36, 0.045, 6, 24), 28, navy));
  /** Where a drawing is on the page and its size. Three rings, then the answers. */
  const drawn = (i: number): V3 => (i < 3 ? [0.75 + i * 0.22, i % 2 ? 1.1 : 0.75, 1] : [0.75 + (i % 5) * 0.38, 1.8 + floor((i - 3) / 5) * 0.32, 0.33]);
  // Only a pale print stays on the paper, under the drawings that leave.
  const exam = turn(group([-3.7, 0.13, 3], marks, sheet(2.6, 3.5, (c) => {
    c.fillStyle = navy; range(8).forEach((i) => (i < 3 ? c.fillRect(1.75, 0.5 + i * 0.25, 0.5, 0.06) : c.fillRect(0.3, 0.8 + i * 0.32, 0.12, 0.05)));
    c.strokeStyle = STONE; c.lineWidth = 0.03;
    range(28).forEach((i) => { const [x, y, s] = drawn(i); c.beginPath(); c.arc(x, y, s * 0.36, 0, 7); c.stroke(); });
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
  const student = walker(navy, wood(7), 1.22, { hair: "short", legs: DARK });
  yield;
  student.hands.R.add(rod(0.024, 0.024, 1.1, "#fff", [0, -1.1, 0]), rod(0.03, 0.03, 0.25, BRICK, [0, -1.11, 0]));
  yield;
  const light = beam([0.9, 2.2, -2.8], [0.9, 0.2, 5], 2.1, LIT, 0.7, 0.9), glow = glows(1, AMBER);
  const step = (z: number, at: number) => 0.24 * ease(-z, -at, 0.3 - at);
  let was = -1;
  const root = all(lay(plate(10.4, 0.12, 9.2, LAWN, [0.2, 0, 0.6]), ...range(6).map((i) => box(1.9, 0.05, 0.62, i % 2 ? STONE : sand, [0.9, 0.1, 2.05 + i * 0.66]))), enter(all(hall, leaf), "stands", 0.08), enter(light, "ground", 0.5), glow, enter(exam, "stands", 0.2), enter(student, "whole", 0.45),
      ...[[-4.7, -1.5, 1.9], [-3.8, -2.9, 1.5], [5.2, -1.4, 1.8], [5.2, 1.3, 1.2]].map(([x, z, h], i) => group([x, 0.1, z], tree(i % 3 ? pine : teal, h))));
  yield;
  const talk = [extra([3.1, 0.12, 4.4], 1.1, 2, "talk", 1.15), extra([4.05, 0.12, 4.55], -1.2, 3, "talk", 1.15), extra([1.5, 0.74, -2.35], -0.45, 6, "talk", 1.15)];
  yield;
  root.add(enter(join(...talk, ...range(4).map((i) => group([i % 2 ? 2.35 : -0.55, 0.1, i < 2 ? 2.5 : 5], lamppost(1.55))), ...[-0.5, 2.3].map((x) => soft(0.34, 0.32, 1.75, pine, [x, 0.1, 3.75], 0.09)),
        turn(group([-1.9, 0.24, 4.6], rod(0.12, 0.12, 2, gold, [0, 0, 0], 6), rod(0.02, 0.12, 0.4, sand, [0, 2, 0], 6), rod(0.12, 0.12, 0.25, BRICK, [0, -0.25, 0])), 0, PI / 2, -1.2)), "whole", 0.35));
  yield;
  return {
    root,
    views: [{ eye: [-11, 7.5, 22.5], at: [0, 2.75, 0.4] }, { eye: [3.4, 5.4, 22.4], at: [0, 2.9, 0.4] }],
    alive: true,
    update({ p, time, light: day }) {
      const open = ease(p, 0.12, 0.5);
      sun(day, mix(-14, -7, p), mix(10, 17, p), open * 0.9, [0.9, 3.6, 0.9], open * 20);
      // They rise like smoke, and each comes round again.
      marks.place((o, i) => {
        const [x, y, s] = drawn(i), n = noise(i), t = ease(p, 0.1 + n * 0.25, 0.45 + n * 0.3), u = (i * 0.618 + time * 0.018) % 1;
        o.position.set(mix(x - 1.3, sin(u * 5) * 0.4 + noise(i, 5) * 1.6 - 0.8, t), mix(3.5 - y, 3.4 + u * 2.3, t), 0.05 + sin(t * PI) * 0.7);
        o.rotation.y = t * sin(time * 0.5 + i * 2) * 0.8;
        o.scale.setScalar(s * mix(1, min(1, u * 7, (1 - u) * 5), t));
      });
      if (p === was) return false;
      was = p;
      leaf.rotation.y = open * -1.9; light.power(open);
      glow.set(0, 0.9, 2, -1.6, open * 0.7, 1.8);
      const go = ease(p, 0, 0.74), z = mix(5.2, -1.5, go), k = min(1, go * 12, (1 - go) * 9);
      student.position.set(0.9, 0.12 + step(z, 1.8) / 2 + step(z, 1.3) + step(z, 0.8), z); student.rotation.y = PI - 0.75 * ease(p, 0.7, 0.8);
      student.walk(6.7 * go, k, { armR: [0.2, 0.05, 0.75, 0.15 + sin(go * 32) * 0.3 * k] });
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
  const root = all(lay(soft(10.7, 0.1, 9.4, navy, [0.1, -0.04, -0.4]), ...[2.96, -3.75].map((z) => box(10.5, 0.12, 2.4, STONE, [0.1, 0.04, z])), ...range(7).map((i) => box(0.8, 0.02, 0.08, sand, [i * 1.57 - 4.6, 0.055, -1.1]))), city, enter(bus, "whole"), enter(taxi, "whole"), enter(rider, "whole", 0.3), shine);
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
  const boards = ["81", "177", "329"].map((n) => sign(n, 1.9, AMBER, deep));
  yield;
  const whole = all(solid(bowl, paint("#fff", { vertexColors: true })), field, people, heads, dots, shine, flags, turn(group([0, top + 0.2, -6.4], ...boards), 0, -0.2), join(box(4.5, 0.05, 6.8, FIELD), ...[-1, 1].map((x) => rod(0.07, 0.07, 2, deep, [x, 0, -6.4])),
    ...range(23).map((i) => { const { x, z } = spot(16.5, i / 23), d = round(17).getTangentAt(i / 23); return turn(group([x, 0, z], box(0.2, 1.1, 0.06, DARK), box(0.14, top, 0.14, STONE, [0.6, 0, 0])), atan2(-d.z, d.x)); }),
    // Suites on the two long sides, with floodlights along their roofs
    ...[-5.5, 5.5].flatMap((x) => [box(0.75, 3.5, 6.4, navy, [x, 0, 0]), ...range(3).map((i) => box(0.8, 0.3, 6, LIT, [x, 1.95 + i * 0.48, 0])), ...range(12).map((i) => box(0.83, 1.4, 0.05, navy, [x, 1.9, i * 0.55 - 3])), box(0.95, 0.14, 6.7, paper, [x, 3.5, 0]), ...[-2.2, 0, 2.2].flatMap((z) => { shine.set(seats.length + (x > 0 ? 1 : 4) + z / 2.2, x, 4.4, z, 0.5, 0.85, LIT); return [rod(0.04, 0.04, 0.7, deep, [x, 3.6, z]), box(0.12, 0.3, 0.9, LIT, [x, 4.2, z])]; })])));
  yield;
  let last = -1;
  const root = all(enter(whole, "whole"), ...[[4.9, 6], [5.4, 5.2], [-3.7, 6.4]].map(([x, z], i) => group([x, 0, z], tree(i % 3 ? pine : teal, i % 2 ? 0.7 : 1))));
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
        o.position.set(v.x, v.y + 0.97 - t * 0.9, v.z); o.scale.setScalar(ease(t));
        shine.set(i, v.x, o.position.y, v.z, ease(t) * 0.3 + flash * 0.5, 0.2 + flash * 0.2);
      });
      return false;
    },
  };
}

/* One gold line runs from the garage to the gate, then the plane pulls it up into the air. */
function* airport(): Making {
  const ROAD = 2.95, BACK = -4.15, ON = 0.21, OFF = 0.45;
  const way = cord([[-4.6, 0.16, 1.5], [-4.3, 0.16, 2.6], [-3.3, 0.16, ROAD], [-1.9, 0.16, ROAD], [0.3, 0.16, ROAD], [0.8, 0.16, 1.9], [1, 0.16, 0.6], [2.3, 0.16, -0.2], [2.5, 0.16, -1], [0.9, 0.16, -1], [-0.4, 0.16, -1.3], [-0.4, 0.16, -3.4]], 0.06, gold);
  yield;
  const sky = cord([[-3.9, 0.2, BACK], [-2.4, 0.2, BACK], [-1.4, 0.7, BACK], [-0.6, 1.8, BACK], [0.2, 3.1, BACK]], 0.06, gold), long = way.curve.getLength(), v = new THREE.Vector3(), d = new THREE.Vector3();
  const fin = (points: [number, number][], color: string, at: V3, x = 0) => turn(cut(polygon(points), 0.09, color, at, 0), 0, x);
  const pod = (r: number, l: number, color: string, at?: V3) => turn(solid(new THREE.CapsuleGeometry(r, l, 8, 24), color, at), 0, 0, PI / 2);
  yield;
  const jet = join(pod(0.5, 4.1, paper), fin([[0, 0], [0.9, 0], [0, 1.4], [-0.5, 1.4]], teal, [-2.2, 0.35, 0]),
    ...[1, -1].flatMap((s) => [fin([[0, 0], [1, 0], [-0.4, 2], [-0.9, 2]], paper, [-0.1, 0, s * 0.3], s * PI / 2), fin([[0, 0], [0.5, 0], [-0.2, 1], [-0.5, 1]], teal, [-2.1, 0, s * 0.3], s * PI / 2), pod(0.19, 0.5, navy, [0.35, -0.2, s]), ...range(9).map((i) => box(0.13, 0.16, 0.06, navy, [i * 0.36 - 1.6, 0.08, s * 0.47]))]), box(0.3, 0.16, 0.7, navy, [2.25, 0.16, 0]), box(4.6, 0.09, 1.02, gold, [0, -0.13, 0]));
  yield;
  // The shuttle is open at its sides, so its rider stays in view.
  const shuttle = size(join(box(2.1, 0.12, 0.96, teal, [0, 0.2, 0]), soft(2.2, 0.14, 1.04, teal, [0, 1.5, 0]), soft(0.5, 0.5, 0.94, teal, [0.8, 0.3, 0]), ...[0.44, -0.44].flatMap((z) => [...[-1, 0.45, 1].map((x) => box(0.06, 1.24, 0.06, teal, [x, 0.3, z])), ...[-0.55, 0.62].map((x) => disc(0.18, 0.14, deep, [x, 0.18, z]))]), box(1.4, 0.28, 0.04, gold, [-0.26, 0.3, 0.46]),
    turn(box(0.5, 0.03, 0.8, gold, [-1.26, 0.13, 0]), 0, 0, 0.42), extra([0.72, 0.42, 0], PI / 2, 5, "sit", 0.75, "sit")), 1.12);
  yield;
  const garage = join(...range(2).flatMap((i) => [box(3.1, 0.14, 2.7, paper, [-3.75, 0.82 + i * 0.86, -0.35]), ...[1.31, -1.31].map((z) => box(3.1, 0.34, 0.08, paper, [-3.75, 0.82 + i * 0.86, z - 0.35])), ...range(3).map((k) => box(0.17, 1.6, 0.17, olive, [k * 1.4 - 5.1, 0.1, i * 2.3 - 1.5]))]),
      ...range(9).map((i) => group([(i % 3) * 0.95 - 4.7, 0.1 + floor(i / 3) * 0.86, noise(i) - 0.7], soft(0.56, 0.2, 0.98, PAINTS[(i * 2) % 5], [0, 0.05, 0], 0.06), box(0.46, 0.17, 0.5, PALE, [0, 0.24, 0]))),
      group([-4.95, 0.1, -2.6], rod(0.3, 0.42, 3.1, paper), rod(0.6, 0.3, 0.3, paper, [0, 3.1, 0], 8), rod(0.6, 0.6, 0.4, navy, [0, 3.4, 0], 8), rod(0.4, 0.7, 0.3, teal, [0, 3.8, 0], 8))),
    terminal = join(cut((s) => { s.moveTo(-3.1, 0); s.quadraticCurveTo(0, 1.6, 3.3, 0.45); s.lineTo(3.3, 0.66); s.quadraticCurveTo(0, 1.84, -3.1, 0.2); }, 2.9, navy, [2.5, 2.05, -0.4]), group([2.5, 0.1, -0.4], box(5.7, 0.06, 2.4, paper), box(5.7, 2.05, 0.1, teal, [0, 0.06, -1.18]), ...[-2.8, 2.8].map((x) => box(0.1, 2.05, 2.4, teal, [x, 0.06, 0])), ...[-2.8, -2, -0.8, 0.4, 1.6, 2.8].map((x) => box(0.09, 2.1, 0.09, paper, [x, 0.02, 1.18])), box(5.7, 0.12, 0.14, paper, [0, 2.02, 1.18]),
      // A desk under the board of flights
      box(2, 0.55, 0.4, navy, [1.65, 0.06, -0.55]), box(1.9, 0.62, 0.05, deep, [1.3, 1.1, -1.1]), ...range(4).map((i) => box(1.5, 0.05, 0.03, honey, [1.3, 1.18 + i * 0.13, -1.07])), extra([1.6, 0.06, -0.9], 0, 3, "talk", 0.75), extra([1.3, 0.06, 0], PI, 1, "talk", 0.76)));
  yield;
  const bridge = group([-0.35, 0, -1.5], join(soft(0.62, 0.72, 2.1, paper, [0, 0.62, -1.05]), box(0.66, 0.26, 1.8, navy, [0, 0.88, -1.05])));
  yield;
  const traveler = roller(BRICK, wood(2), deep, 0.96, { hair: "curls", legs: DARK });
  yield;
  const beacon = glows(1, AMBER);
  let was = -1;
  yield;
  const root = all(lay(plate(10.8, 0.1, 9.7, STONE, [0, 0, -0.35]), box(10.2, 0.05, 1.8, navy, [0, 0.07, 3.1]), box(9.8, 0.05, 2, pine, [0, 0.07, -4.02]), ...range(16).map((i) => box(0.6, 0.014, 0.08, paper, [(i % 8) * 1.35 - 4.7, 0.12, i < 8 ? BACK : 3.75]))),
      enter(garage, "stands", 0.2), beacon, enter(terminal, "stands", 0.2), bridge, way, sky, enter(jet, "whole", 0.15), enter(shuttle, "whole", 0.3), enter(traveler, "whole", 0.3));
  yield;
  root.add(join(extra([-2.9, 0.1, 1.75], 0.3, 2, "wave", 0.8), extra([1.9, 0.1, 1.5], -0.5, 3, "show", 0.86),
        // Wheelchairs under a sign that can be found
        ...[0.95, 1.6].map((z) => size(group([-1.55, 0.1, z], solid(crowdShapes("ride").chair!, navy)), 0.82)), rod(0.03, 0.03, 1.4, deep, [-0.75, 0.1, 0.95])), sheet(0.74, 0.74, (c) => { c.strokeStyle = paper; c.lineWidth = 0.06; c.arc(0.33, 0.14, 0.03, 0, 7); c.moveTo(0.34, 0.2); c.lineTo(0.35, 0.42); c.lineTo(0.5, 0.42); c.lineTo(0.58, 0.62); c.stroke(); c.beginPath(); c.arc(0.34, 0.45, 0.17, 0.4, 4.2); c.stroke(); }, [-0.75, 1.2, 0.95], navy));
  yield;
  return {
    root,
    views: [{ eye: [-12, 8.8, 20.4], at: [0, 1.9, -0.3] }, { eye: [-4.6, 8.2, 22.4], at: [0, 2.6, -0.3] }],
    alive: true,
    update({ p, time, light: day }) {
      const far = ease(p, 0.48, 0.77), here = ease(p, 0.01, 0.14) * ON + ease(p, 0.16, 0.28) * (OFF - ON) + ease(p, 0.29, 0.47) * (1 - OFF);
      sun(day, mix(-13, -8, p), mix(10, 16, p), 0, [2.6, 1.7, -0.3], 5);
      beacon.set(0, -4.95, 4.2, -2.6, 0.5 + sin(time * 2) * 0.4, 0.6);
      if (p === was) return false;
      was = p;
      way.curve.getPointAt(here, v); way.curve.getTangentAt(here, d);
      way.grow(max(0.015, here));
      shuttle.position.set((here < OFF ? max(v.x, -1.9) : 0.6) + ease(p, 0.3, 0.4) * 3.2, 0.12, ROAD);
      traveler.position.set(v.x, 0.13 + min(ease(here, ON - 0.1, ON - 0.02), 1 - ease(here, OFF, OFF + 0.04)) * 0.36, v.z); traveler.rotation.y = atan2(-d.z, d.x); traveler.visible = here < 0.92;
      traveler.roll((here - clamp(here - ON, 0, OFF - ON)) * long, here > ON && here < OFF ? 0 : min(1, 8 * sin(PI * clamp(p / 0.48))));
      // The plane leads its line along the runway and up.
      sky.grow(far); sky.curve.getPointAt(far, v); sky.curve.getTangentAt(far, d);
      const tip = atan2(d.y, d.x) * 0.45;
      jet.position.set(v.x + cos(tip) * 2.35, v.y + sin(tip) * 2.35 + 0.8 - ease(far, 0.36, 0.7) * 0.75, BACK); jet.rotation.z = tip;
      bridge.scale.z = 1 - ease(p, 0.46, 0.51) * 0.8;
    },
  };
}

/* Two runners on a tether circle the lake and a lamp comes on at each of 25 posts. */
function* park(): Making {
  const road = cord([[-3.6, 0, 3], [-4.4, 0, 0.8], [-3.5, 0, -1.4], [-1.4, 0, -2.4], [0.8, 0, -1.9], [2.8, 0, -2.6], [4.4, 0, -1.3], [4.2, 0, 0.8], [2.6, 0, 1.8], [1.8, 0, 3.2], [-0.8, 0, 3.7]], 0.52, sand, true), long = road.curve.getLength();
  yield;
  road.scale.y = 0.1; road.position.y = 0.16; plain(road);
  const TALL = 1.42, at = (t: number) => road.curve.getPointAt((0.9 + t) % 1), way = (t: number) => road.curve.getTangentAt((0.9 + t) % 1);
  // Posts stand on the inside of the loop.
  const spots = range(25).map((i) => { const t = (i + 0.5) / 25, v = at(t), d = way(t); return [v.x - d.z * 0.72, v.z + d.x * 0.72]; });
  const shine = glows(25, AMBER, 0.5), bulbs = plain(many(new THREE.SphereGeometry(0.125, 12, 8), 25, AMBER));
  yield;
  const runner = walker(gold, wood(7), TALL, { hair: "short", legs: navy });
  yield;
  const guide = walker(teal, wood(1), TALL, { hair: "curls", legs: DARK });
  yield;
  runner.position.set(0.36, 0, -0.16); guide.position.set(-0.36, 0, 0.16);
  const tether = turn(rod(0.022, 0.022, 0.35, paper), 0, PI / 2, 0.41), pair = all(runner, guide, tether), held = runner.hands.R.add(all());
  /** Running, a full step of each foot for every turn. */
  const running = (turns: number): Pose => {
    const a = turns * PI * 2, leg = (k: number) => [0.28 + sin(a + k) * 0.8, 0.02, 0.32 + max(0, cos(a + k)) * 1.45], arm = (k: number) => [sin(a + k) * -0.62 - 0.08, 0.14, 1.55, 0.15];
    return { legL: leg(0), legR: leg(PI), armL: arm(0), armR: arm(PI), back: [0.17, 0, 0], head: [-0.1, 0, 0], drop: 0.05 - abs(sin(a)) * 0.1 };
  };
  const { city, light } = skyline(9, 5, 0.36);
  yield;
  const lake = (grow: number, y: number, color: string) => turn(cut((s) => { s.absellipse(0, 0, 2.5 * grow, 1.15 * grow, 0, PI * 2); }, 0.03, color, [-0.3, y, 0.45], 0), 0, -PI / 2);
  const boats = range(2).map((i) => lay(solid(new THREE.SphereGeometry(0.5, 16, 6, 0, PI * 2, PI / 2, PI / 2).scale(1, 0.44, 0.42), i ? BRICK : navy, [0, 0.24, 0]), solid(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 20).scale(1, 1, 0.43), WOOD, [0, 0.23, 0]), extra([0, 0.1, 0], -PI / 2, i + 3, "carry", 0.6, "sit"), ...[1, -1].map((k) => turn(rod(0.03, 0.014, 0.5, honey, [0, 0.34, 0], 5), 0, k * 1.95))));
  yield;
  // A stone bridge over the waist of the lake
  const bridge = turn(group([0.55, 0.12, 0.45], ...range(13).map((i) => { const u = i / 6 - 1; return turn(group([u * 1.4, 0.6 * (1 - u * u), 0], box(0.27, 0.12, 0.8, STONE), ...[0.36, -0.36].flatMap((z) => [box(0.04, 0.3, 0.04, paper, [0, 0.1, z]), box(0.27, 0.06, 0.06, paper, [0, 0.38, z])])), 0, 0, u * -0.7); }), extra([0, 0.72, 0], 0.4, 3, "relaxed", 0.8)), 1.25);
  yield;
  let was = -1;
  const root = all(lay(plate(10.8, 0.16, 9.7, LAWN, [0, -0.02, -0.3]), lake(1.06, 0.14, STONE), lake(1, 0.157, teal)), road, city, bulbs, shine, ...boats, enter(pair, "whole", 0.3));
  yield;
  for (const [i, [x, z]] of [[-4.9, 3.1], [-4.9, -0.7], [-4.9, -2.9], [-2.9, -3.3], [-0.3, -3.2], [1.5, -3.3], [4.9, -3], [-3.3, 0.3], [4.9, 3.4]].entries()) {
    root.add(group([x, 0.14, z], tree([pine, BRICK, teal, olive][i % 4], 0.8 + noise(i) * 0.4)));
    if (i % 3 === 1) yield;
  }
  const fans = [extra([-0.3, 0.14, 4.4], 2.75, 1, "cheer", 0.84), extra([0.3, 0.14, 4.4], 3.3, 7, "clap", 0.86)];
  yield;
  root.add(enter(join(bridge, ...fans, ...spots.flatMap(([x, z]) => [rod(0.024, 0.05, 0.7, deep, [x, 0.14, z], 6), ball(0.115, paper, [x, 0.86, z])])), "whole", 0.3));
  yield;
  return {
    root,
    views: [{ eye: [7, 10, 21.5], at: [0, 1, -0.3] }, { eye: [-6, 10.4, 21.5], at: [0, 1.35, -0.3] }],
    alive: true,
    update({ p, time, light: day }) {
      const far = ease(p, 0, 0.8), dusk = ease(p, 0.3, 0.8), v = at(far), d = way(far), turns = (far * long) / 2.75;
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

/* Sound rings out from the gold chair and wakes the lamps of a dark hall. */
function* court(): Making {
  const arc = (i: number) => { const a = (i - 3) * 0.2; return { x: sin(a) * 7.4, z: 3.6 - cos(a) * 7.4, a }; }, { x: hx, z: hz } = arc(4), near = arc(4.5);
  const bench: THREE.Object3D[] = [];
  for (const i of range(7)) {
    const { x, z, a } = arc(i), his = i === 4, color = his ? gold : mint;
    const justice = sitter(deep, wood(i + 4), 1.5, { hair: i % 2 ? "bob" : i % 3 ? "short" : "bun", seed: i, pose: { ...poses.carry, head: [0.05, 0, his ? 0.5 : (i - 3) * 0.05] } });
    yield;
    bench.push(turn(group([x, 0, z], cut(arch(0.5, 1.5), 0.2, color, [0, 1.3, -0.35]), cut(arch(0.34, 1.34), 0.1, his ? honey : teal, [0, 1.45, -0.2]), box(1, 0.2, 0.8, color, [0, 1.2, 0]), box(0.5, 0.8, 0.5, DARK, [0, 0.45, 0]),
      group([0, 0.98, 0.05], justice)), -a),
    // The desk before it, with papers and a lamp
    turn(group([x * 0.86, 0, z + 1.5 - abs(i - 3) * 0.12], box(1.5, 1.75, 0.5, WOOD), soft(1.62, 0.14, 0.86, paper, [0, 1.75, 0]), box(1.1, 1.1, 0.06, honey, [0, 0.3, 0.25]), box(1.5, 0.1, 0.1, gold, [0, 1.6, 0.24]), box(0.42, 0.02, 0.3, paper, [0.1, 1.89, 0]), rod(0.02, 0.05, 0.3, gold, [-0.5, 1.89, -0.1]), rod(0.06, 0.13, 0.12, pine, [-0.5, 2.18, -0.1])), a * -0.92));
  }
  yield;
  const waves = range(4).map(() => plain(hoop(1, 0.026, paint(gold, { transparent: true, emissive: gold, emissiveIntensity: 0.55 }), [hx, 2.9, hz - 0.12], PI)));
  yield;
  const BAYS = range(7).map((i) => (i - 3) * 1.44), COLUMNS = range(8).map((i) => (i - 3.5) * 1.44), glass = paint("#7fb2bd", { emissive: PALE });
  const hall = lay(box(10.8, 6.2, 0.3, pine, [0, 0.1, -4.7]), soft(11.1, 0.42, 1, paper, [0, 6.1, -4.4]), box(10.9, 0.12, 0.8, gold, [0, 5.98, -4.4]),
    ...COLUMNS.flatMap((x) => [soft(0.62, 0.3, 0.62, paper, [x, 0.16, -4.2]), rod(0.2, 0.24, 5.2, teal, [x, 0.46, -4.2], 10), soft(0.62, 0.3, 0.62, paper, [x, 5.66, -4.2]), rod(0.12, 0.04, 0.36, LIT, [x, 3.16, -3.88])]),
    ...BAYS.flatMap((x) => [box(0.04, 1.5, 0.06, pine, [x, 3.85, -4.48]), box(0.72, 0.04, 0.06, pine, [x, 4.6, -4.48]), box(0.92, 0.09, 0.18, paper, [x, 3.75, -4.5])]));
  yield;
  const lamps = glows(10, AMBER, 0.7), drop = beam([hx, 6.6, hz + 0.5], [hx, 1.6, hz + 0.45], 1.25, LIT, 0.5, 0.12);
  const shafts = [0, 2, 4].map((i) => beam([BAYS[i], 5.1, -4.4], [BAYS[i] + 2.6, 0.2, 2.6], 0.85, PALE, 0.6, 0.3));
  const root = all(enter(lay(plate(10.5, 0.16, 9.7, "#7d5a30", [0, 0, -0.2]), box(1.6, 0.02, 5.6, gold, [0, 0.155, 1.9]), box(1.45, 0.02, 5.5, "#8f3f35", [0, 0.17, 1.9]), box(10.6, 0.3, 3.5, pine, [0, 0.16, -2.75])), "ground"),
      enter(all(hall, ...BAYS.map((x) => plain(cut(arch(0.36, 1.15), 0.03, glass, [x, 3.85, -4.54], 0)))), "stands", 0.1), enter(all(...waves, drop, ...shafts), "whole", 0.5), lamps);
  yield;
  root.add(enter(lay(...bench), "stands", 0.2));
  yield;
  const listening: THREE.Object3D[] = [];
  for (const i of range(10)) {
    const x = (i < 5 ? -4.4 : 2.6) + (i % 5) * 0.45;
    listening.push(extra([x, 0.24, 3 + (i % 2) * 0.9], PI + (hx - x) * 0.05, i + 1, "sit", 1.12, "sit"));
    if (i % 3 === 0) yield;
  }
  const reader = extra([0, 0, 0], 0, 2, "read", 1.42), speaker = extra([-1.15, 0.16, 2.35], PI - 0.42, 2, "talk", 1.45);
  yield;
  root.add(
      // Someone reads to the justice in the gold chair, and someone speaks to them all.
      enter(join(...listening, turn(group([near.x, 0.78, near.z], reader, turn(box(0.34, 0.03, 0.46, paper, [0, 1.17, 0.43]), 0, 0.7)), -0.5), speaker, group([-1.15, 0.16, 1.65], box(1.1, 1.25, 0.6, WOOD), turn(box(1.2, 0.08, 0.76, paper, [0, 1.28, 0]), 0, 0.16)),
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
      waves.forEach((w, i) => { const t = (time * 0.16 + i / 4) % 1; w.scale.setScalar(0.5 + t * 4.4 * mix(0.5, 1, out)); (w.material as THREE.Material).opacity = sin(t * PI) ** 1.4 * wake * 0.85; });
      drop.power(wake * 0.9); shafts.forEach((s, i) => s.power(mix(0.45, 1, dawn) * (0.92 + sin(time * 0.4 + i) * 0.08)));
      glass.emissiveIntensity = mix(0.3, 0.75, dawn);
      COLUMNS.forEach((x, i) => { const on = ease(out, abs(x - hx) / 8, abs(x - hx) / 8 + 0.2); lamps.set(i, x, 3.4, -3.75, on * 0.72, 0.62 + on * 0.35); });
      lamps.set(8, hx, 6.4, hz + 0.5, wake * 0.8, 0.6); lamps.set(9, hx, 2.6, hz + 0.6, wake * 0.28, 1.7);
      return false;
    },
  };
}

export const models: Models = { law, buses, stadium, airport, park, court };

/* Behind the portrait. */
export const backdrop: Backdrop = { key: "stadium", p: 1, pick: 2, view: { eye: [-1, 15, 21], at: [0, -1.6, 2] } };
