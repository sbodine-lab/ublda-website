import * as THREE from "three";
import { C, WOODS, between, box, chair, clamp, cut, each, ease, enter, fuse, glow, group, hoop, many, mix, noise, paint, polygon, poses, range, roller, rider, seated, size, solid, turn, walker, type Light, type Making, type Models, type Pose, type V3, type View } from "./kit";

type Paint = string | THREE.Material;
type Dot = [number, number];
const { navy: NAVY, deep: DEEP, teal: TEAL, mint: MINT, gold: GOLD, paper: PAPER, pine: PINE, honey: HONEY, olive: OLIVE } = C;
const { PI, sin, cos } = Math, WHITE = "#ffffff", BLUE = "#2d7a86", CLAY = "#c9805a", CREAM = "#fff3d6", LIGHT = "#ffd98a", AMBER = "#ffb93a", SLATE = "#29536e", GREEN = "#6aa883", TOPS = [GOLD, PAPER, OLIVE, TEAL, HONEY, BLUE, PINE, CLAY];

/* Small parts: a box, a round peg, a ball and a disc that faces the viewer. Each
   is one shape stretched to size, because making a shape is the slow part. */
const squash = <T extends THREE.Object3D>(o: T, x: number, y: number, z = x) => { o.scale.multiply(new THREE.Vector3(x, y, z)); return o; };
const cube = new THREE.BoxGeometry().translate(0, 0.5, 0), kept: Record<string, THREE.BufferGeometry> = {};
const bit = (w: number, h: number, d: number, color: Paint, x = 0, y = 0, z = 0) => squash(solid(cube, color, [x, y, z]), w, h, d);
/** With few sides its folds stay sharp, like card. */
const peg = (top: number, foot: number, h: number, color: Paint, x = 0, y = 0, z = 0, sides = 12) => squash(solid(kept[[sides, top / foot].join()] ??= crisp(new THREE.CylinderGeometry(top / foot, 1, 1, sides).translate(0, 0.5, 0), sides < 8), color, [x, y, z]), foot, h);
const crisp = (g: THREE.BufferGeometry, folds: boolean) => { if (folds) { g = g.toNonIndexed(); g.computeVertexNormals(); } return g; };
const orb = (r: number, color: Paint, x = 0, y = 0, z = 0, sides = 10) => squash(solid(kept[sides] ??= new THREE.SphereGeometry(1, sides, Math.ceil(sides * 0.7)), color, [x, y, z]), r, r);
const disc = (r: number, h: number, color: Paint, x = 0, y = 0, z = 0) => turn(peg(r, r, h, color, x, y, z, 24), 0, PI / 2);
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const set = (o: THREE.Object3D, x: number, y: number, z: number, s = 1, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(s, 1e-4)); o.visible = s > 0.001; };
const bunch = (...parts: THREE.Object3D[]) => group([0, 0, 0], ...parts);
const one = (...parts: THREE.Object3D[]) => fuse(bunch(...parts)), still = (...parts: THREE.Object3D[]) => flat(one(...parts));
const form = (o: THREE.Object3D) => (o.children[0] as THREE.Mesh).geometry;
/** Many copies of a shape that has its own colors. */
const flock = (n: number, ...parts: THREE.Object3D[]) => many(form(one(...parts)), n, WHITE);
/** A drawn line, packed small. Two letters are a step right and a step up, in
    twentieths, with "O" for none: String.fromCharCode(79 + step). */
const dots = (steps: string, x = 0, y = 0, grid = 0.05): Dot[] => range(steps.length / 2).map((i) => [(x += (steps.charCodeAt(i * 2) - 79) * grid), (y += (steps.charCodeAt(i * 2 + 1) - 79) * grid)]);
const card = (steps: string, depth: number, color: Paint, at?: V3) => cut(polygon(dots(steps)), depth, color, at, 0);
const ink = (color: string) => new THREE.Color(color);
/** Up and down again. */
const hop = (t: number) => sin(clamp(t) * PI);
/** Goes a little too far, then settles. */
const spring = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.7 * t ** 3 + 1.7 * t * t; };

/** Daybreak. The room gets brighter and a lamp of `power` goes out. */
const wake = (light: Light, day: number, at: V3, power: number) => { light.sun = light.sky = mix(0.75, 1, day); light.from = [mix(-14, -8, day), mix(9, 17, day), 11]; light.lamp = { at, power: power * (1 - day), color: LIGHT }; };

/* People */
const both = (arm: number[]): Pose => ({ armL: arm, armR: arm }), REST = both(poses.sit.armL);
/** Both arms up, and beside a head instead of in front of it. */
const CHEER = both([2.85, -0.42, 0.25]);
const FOOT = 0, WHEELS = 1, CHAIR = 2, HAIR = ["short", "long", "none", "bun", "curls"] as const;
type Cast = [x: number, z: number, faces: number, on: number, pose?: Pose];
/** Someone new for every `i`, with one of the first `cuts` kinds of hair. */
const folk = (i: number, on: number, h: number, pose?: Pose, cuts = 5) => {
  const coat = TOPS[(i * 3) % 8], skin = WOODS[(i * 3) % 5], look = { seed: i, pose, hair: HAIR[on === WHEELS ? 0 : Math.floor(i * 1.35) % cuts] };
  return on === WHEELS ? turn(roller(coat, skin, NAVY, h * 0.9, look), -PI / 2) : walker(coat, skin, h, look);
};
/** Puts people of height `h` in their places, and gives those who sit a chair. */
function* company(cast: Cast[], h: number, y: number, first: number, cuts?: number) {
  const who = yield* each(cast, ([, , , on, pose], i) => folk(i + first, on, h, pose, cuts));
  const shown: string[] = [];
  return {
    who, all: cast.map(([x, z, a, on], i) => enter(group([x, y, z], turn(bunch(who[i], ...(on === CHAIR ? [chair(HONEY, h)] : [])), a)), "stands", 0.25 + i * 0.02)),
    /** Strikes a pose and looks at a place, and the shoulders turn a little too. Bending a body is slow, so it waits for a change that is big enough to see. */
    act(i: number, pose: Pose, tx: number, tz: number, nod = 0, lean = 0) {
      const [x, z, a, on] = cast[i], b = Math.atan2(tx - x, tz - z) - a, side = clamp(Math.atan2(sin(b), cos(b)), -1.3, 1.3);
      const next = { ...(on === CHAIR ? seated(pose) : pose), head: [(pose.head?.[0] ?? 0) + nod, 0, side * 0.7], back: [lean, 0, side * 0.3] }, key = Object.values(next).flat().map((v) => Math.round(v * 150)).join();
      if (key !== shown[i]) who[i].pose(next);
      shown[i] = key;
    },
  };
}

/* The screen is a deep paper theatre with Colorado inside. What people gave
   leaves its sill, turns to coins on the way and ends as a voice. */
function* call(): Making {
  const rock = paint(WHITE, { vertexColors: true }), air = rock.clone(), c = ink("");
  /* Folded paper, three corners a piece and darker at its foot. A fourth number marks snow. */
  const folds = (corners: number[][], low: string, high: string, color: Paint, from = -0.4, to = 1.5) => {
    const g = new THREE.BufferGeometry().setFromPoints(corners.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    g.setAttribute("color", new THREE.Float32BufferAttribute(corners.flatMap(([, y, , snow]) => (snow ? [1, 0.95, 0.9] : c.set(low).lerp(ink(high), ease(y, from, to)).toArray())), 3));
    g.computeVertexNormals();
    return flat(solid(g, color));
  };
  const blend = (a: number[], b: number[], t: number) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + 0.03, 1];
  const ridges = ([["#7fb3c4", 1.9, "Oucca=quk/kee;a[[?"], ["#3c8a94", 2.2, "Oewgg7q_g=omi5"], ["#1f6a5f", 9, "Oi_Um;gUcFgVgIi__G"]] as const).map(([color, snow, line], k) => {
    const faces: number[][] = [], points = dots(line, -4.5);
    for (let i = 1; i < points.length; i += 2) [points[i - 1], points[i + 1]].forEach(([x, y], s) => {
      const add = (a: number[], b: number[], d: number[]) => faces.push(...(s ? [b, a, d] : [a, b, d]));
      const top = [...points[i], 0], side = [x, y, 0], foot = [top[0] + noise(i, k) - 0.5, 0, 0.6];
      add(top, side, foot); add(side, [x, 0, 0.2], foot);
      if (top[1] > snow) add(blend(top, top, 0), blend(top, side, 0.4), blend(top, foot, 0.35));
    });
    return group([0, 1.6, k * 0.6 - 4.35], folds(faces, "#e6eedd", color, rock));
  });
  yield;
  const sky = folds([[-4.6, 0], [4.6, 0], [4.6, 5], [-4.6, 0], [4.6, 5], [-4.6, 5]].map(([x, y]) => [x, y, 0]), CREAM, "#4fabc0", air, 0, 5);
  sky.position.set(0, 1.6, -4.75);
  const sun = bunch(flat(turn(one(...range(4).map((i) => turn(peg(0.95, 0.95, 0.05, paint(GOLD, { emissive: AMBER, emissiveIntensity: 0.6 }), 0, 0, 0, 3), (i * PI) / 6))), 0, PI / 2)));

  yield;
  const pines = flat(flock(22, peg(0, 0.25, 0.5, PINE, 0, 0.1, 0, 7), peg(0, 0.2, 0.4, "#2a7363", 0, 0.4, 0, 7)));
  pines.place((o, i) => { const t = noise(i, 2); set(o, noise(i, 4) * 8.6 - 4.3, 1.6 + t * 0.82, -2.6 - t * 1.4, 1 - t * 0.4, i); });
  const clouds = flat(flock(4, ...[-0.35, 0, 0.35].map((x) => orb(0.3 - Math.abs(x) / 4, PAPER, x)), bit(0.02, 1.3, 0.02, PAPER)));
  const balloon = still(orb(0.4, CLAY, 0, 0, 0, 16), squash(orb(0.41, PAPER, 0, 0, 0, 16), 0.6, 1, 1), bit(0.15, 0.2, 0.15, GOLD, 0, -0.6));
  yield;
  // The frame has the buttons of a call.
  const frame = still(turn(bit(9, 1.8, 0.04, GREEN, 0, 1.6, -2.4), 0, -1.05), ...[1.3, 6.5].map((y) => box(9.7, 0.3, 3, NAVY, [0, y, -3.4])), ...[-1, 1].flatMap((x) => [box(0.35, 5.2, 2.7, NAVY, [x * 4.7, 1.45, -3.55]), bit(0.4, 1.3, 1, NAVY, x * 3.4, 0.1, -3.6)]), bit(9.4, 5.2, 0.05, DEEP, 0, 1.5, -4.85), ...[CLAY, PAPER, TEAL].map((color, i) => disc(0.1, 0.05, color, i * 0.35 - 0.35, 1.45, -1.9)));

  yield;
  // In the order they leave: books, a shirt, a bear and a lamp
  const goods = [
    [NAVY, GOLD, BLUE].flatMap((color, i) => [turn(bit(0.7 - i * 0.1, 0.15, 0.5, color, 0, i * 0.15), i * 0.3), turn(bit(0.7 - i * 0.1, 0.1, 0.5, PAPER, 0.03, 0.03 + i * 0.15, 0.01), i * 0.3)]),
    [card("KOWOOXRMQRJSMOMNMPMOJKQLRQ", 0.1, PAPER)],
    [orb(0.25, CLAY, 0, 0.2), orb(0.2, CLAY, 0, 0.6), orb(0.08, HONEY, 0, 0.55, 0.15), ...[-1, 1].flatMap((k) => [orb(0.07, CLAY, k * 0.15, 0.75), orb(0.08, CLAY, k * 0.25, 0.3, 0.08), orb(0.1, HONEY, k * 0.15, 0.1, 0.2)])],
    [peg(0.2, 0.25, 0.07, NAVY), peg(0.04, 0.04, 0.5, NAVY), peg(0.15, 0.3, 0.35, HONEY, 0, 0.45)]].map((parts) => still(...parts));
  const spots = [2, -2.5, 3.4, -3.7];
  yield;
  // In the aisle, a pile of coins turns into a voice.
  const HERE = 1.3, money = many(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 26), 8, (i) => (i % 2 ? GOLD : HONEY));
  const waves = flat(many(new THREE.TorusGeometry(1, 0.05, 6, 16, 1.3).rotateZ(-0.15), 3, PAPER));
  const voice = bunch(turn(one(peg(0.75, 0.15, 1.6, "#c4552d", 0, 0, 0, 24), peg(0.6, 0.6, 0.02, "#7d2f1d", 0, 1.6, 0, 24), turn(hoop(0.7, 0.08, CREAM, [0, 1.6, 0]), 0, PI / 2), peg(0.25, 0.2, 0.25, NAVY, 0, -0.1)), -0.5, 0, -1.05), waves);

  yield;
  // The class, seen from behind. The seventh has a question.
  const cast = range(8).map((i): Cast => [[-4.05, -2.15, 2.15, 4.05][i % 4], i < 4 ? 1.1 : 3.7, PI, i === 5 ? WHEELS : CHAIR, [{ armR: [0.75, 0.1, 1.9, 0.5] }, poses.crossed, poses.read][i % 3]]);
  const pupils = yield* company(cast, 1.6, 0.15, 7);
  yield;
  const desks = one(peg(0.85, 1, 0.3, NAVY, 0, 0.15, HERE, 32), ...cast.flatMap(([x, z], i) => [bit(1.6, 0.08, 0.75, PAPER, x, 0.85, z - 0.85), ...[-0.7, 0.7].map((k) => bit(0.07, 0.7, 0.55, NAVY, x + k, 0.15, z - 0.85)),
    ...(i % 2 ? [bit(0.55, 0.03, 0.35, NAVY, x + 0.3, 0.95, z - 0.85), turn(bit(0.55, 0.35, 0.02, NAVY, x + 0.3, 0.95, z - 1.05), 0, -0.2), turn(bit(0.5, 0.3, 0.02, CREAM, x + 0.3, 1, z - 1.05), 0, -0.2)] : [bit(0.4, 0.05, 0.5, TOPS[i], x + 0.3, 0.95, z - 0.95)])]));
  yield;
  const floor = still(box(11, 0.15, 10.4, "#7fc4be"), bit(1.7, 0.02, 5.1, "#a6dad0", 0, 0.15, 2.6));
  floor.userData.first = true;

  // What the light does to the rock and the sky, from dawn to noon
  const [dusk, noon, dawn, clear] = ["#a58fb4", WHITE, "#ffb27a", CREAM].map(ink);
  /* From the sill, over the front row's heads and onto the pile. */
  const flight = (p: number, i: number) => (p - 0.2 - i * 0.1) / 0.25;
  const path = (o: THREE.Object3D, v: number, i: number, k: number, s: number, ...spin: number[]) => { const t = clamp(v), up = hop(t); set(o, mix(spots[i], 0, t), mix(1.6, 0.55 + k * 0.2, t * t) + up * 1.5, mix(-2, HERE, t) + up * 0.9, s, ...spin); };
  let before = -1;
  return {
    root: bunch(floor, enter(bunch(frame, sky, sun, ...ridges, pines, clouds, balloon, ...goods), "stands", 0.1), enter(bunch(desks, money, voice), "whole", 0.2), ...pupils.all),
    views: [{ eye: [-4, 4.2, 20.4], at: [0.35, 3.5, -1.4] }, { eye: [2.4, 7.2, 21.4], at: [0.2, 3.1, -0.4] }],
    alive: true,
    update({ p, time, light }) {
      const day = ease(p, 0.02, 0.75), moved = p !== before;
      before = p;
      wake(light, day, [0, 3, -1], 14);
      set(sun, mix(-2.5, 1.7, day), mix(3.4, 5.2, day), -4.55, 1, 0, 0, time * 0.08 + p);
      rock.color.lerpColors(dusk, noon, day); air.color.lerpColors(dawn, clear, day).multiplyScalar(1.3);
      ridges.forEach((r, i) => { r.scale.y = mix(0.35, 1, spring(p, i * 0.05 - 0.15, 0.2 + i * 0.05)); });
      clouds.place((o, i) => { const far = noise(i, 3); set(o, i * 2.1 - 3.1 + sin(time * 0.15 + i * 2) * 0.3 + p * 0.6, 5.4 + far * 0.4, -3.4 - far, 1 - far * 0.3); });
      set(balloon, p * 0.8 - 2.5, mix(3.1, 5.4, day) + sin(time * 0.7) * 0.05, -3.05);
      goods.forEach((o, i) => {
        const t = flight(p, i), gone = t > 1;
        path(o, gone ? 0 : Math.min(t, 0.6), i, 0, 1.25 * (gone ? spring(t, 1.05, 1.25) : (1 + hop(t) * 0.35) * (1 - ease(t, 0.5, 0.6))), gone ? 0 : clamp(t) * -10);
      });
      money.place((o, k) => { const i = k >> 1, t = flight(p, i) - (k % 2) * 0.1; path(o, t, i, k, ease(t, 0.45, 0.6), 0, (1 - ease(t, 0.5, 1)) * 11); });
      set(voice, 0, 2.35, HERE, spring(p, 0.77, 0.82), 0, 0, sin(time * 1.4) * 0.03);
      waves.place((o, i) => set(o, 0, 0.1, 0, spring(p, 0.79 + i * 0.01, 0.84 + i * 0.01) * (2.15 + i * 0.4 + sin(time * 3 - i) * 0.05)));
      // They watch the sun, then turn to the voice.
      cast.forEach(([, , , , pose = {}], i) => {
        const late = noise(i) * 0.05, heard = ease(p, 0.78 + late, 0.84 + late), glad = hop((p - 0.82 - late) / 0.24);
        if (i === 6) pose = between(REST, { ...REST, armL: [2.95, sin(time * 1.7) * 0.1 - 0.35, 0.1] }, ease(p, 0.3, 0.4));
        pupils.act(i, between(pose, i % 3 ? poses.clap : CHEER, glad), mix(mix(-2, 1.7, day), 0, heard), mix(-4.5, HERE, heard), sin(time * 0.6 + i * 2) * 0.03 - 0.05);
      });
      return moved;
    },
  };
}

/* Each figure is one employee. The first ten are real people. Everyone after
   them is seen from afar, in the same proportions but with far fewer sides:
   600 of the kit's own crowd would be half a million triangles. */
const totals = [10, 300, 600];
/** Cloth around a body: all of it, or only the front. */
const sheath = (points: Dot[], color: Paint, sides = 6, wide = PI) => solid(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), sides, -wide, wide * 2).scale(1, 1, 0.8), color);
function* hiring(): Making {
  const floors = [1.62, 5.3, 7.2], stick: Pose = { armL: [0.2, 0.2, 0.9], armR: [0.5, 0.12, 0.3] };
  const team = [{}, poses.hips, poses.relaxed, {}, poses.talk, poses.crossed, poses.wave, poses.point, stick, poses.relaxed].map((pose, i): Cast => { const [x, z] = i < 4 ? [i * 0.6 - 0.9, 0.7] : i < 9 ? [i * 0.5 - 3, 0] : [0.25, -0.6]; return [x, z - x * x * 0.15, 0, i % 3 || i > 3 ? FOOT : WHEELS, pose]; });
  const { who, all, act } = yield* company(team, 0.55, 0.12, 0);
  who[8].hands.R.add(turn(peg(0.014, 0.014, 0.8, PAPER, 0, -0.8), 0, 0.1));
  team.forEach(([, , , on], i) => {
    const low = on ? 0.55 : 0.35, apron = still(sheath([[0.2, low], [0.18, 0.75], [0.18, 0.95]], NAVY, 5, 0.8), bit(0.15, 0.08, 0.012, GOLD, 0, low + 0.1, 0.15));
    apron.position.y = on * -0.05;
    all[i].children[0].add(size(apron, on ? 0.5 : 0.55));
  });

  yield;
  // Twelve kinds of people stand in a spiral. The eleventh rolls, and the few of the last kind have a cane.
  const kind = (n: number) => Math.min(11, Math.floor(noise(n, 3) * 11.2)), seen = range(12).map(() => 0), crowd = range(590).map((i) => {
    const n = i + 10, born = n < 300 ? 1 : 2, first = totals[born - 1], late = ((n - first) / (totals[born] - first)) * 0.55 + 0.2, k = kind(i), slot = seen[k]++, rides = k === 10;
    const a = n * 2.39996, r = Math.sqrt(0.068 * n + 2.2), x = sin(a), z = cos(a), face = (noise(n, 11) - 0.5) * 0.9, full = 0.37 + noise(n, 7) * 0.08;
    let last = -1;
    // Each one hops in from the edge when it's their turn. They say if they moved.
    return (clock: number[], wave: number, moved: boolean) => {
      const t = clamp((clock[born] - late) / 0.25), up = t < 1 ? 0 : ease(1 - Math.abs(r - wave) / 1.3), out = r + (1 - t) ** 2, s = full * ease(t, 0, 0.25) + 1e-5;
      if (t && moved) { far[k].count = slot + 1; arms.count = i + 1; }
      if (!t || t + up === last) return false;
      const y = 0.12 - born * 0.02 + (rides ? up * 0.05 : Math.abs(sin(t * PI * 3)) * 0.15 + up * 0.4);
      put(far[k], slot, x * out, y, z * out, face, s);
      put(arms, i, x * out, y + (rides ? 0.87 : 0.985) * s, z * out, face, s, -2.8 * up - 0.1);
      last = t + up;
      return true;
    };
  });
  const far = seen.map((n, k) => {
    const on = k === 10, hair = [DEEP, "#3b2416", "#6b4426", "#d9cdbb"][k % 4], cloth = [SLATE, DEEP, OLIVE][k % 3];
    return flock(n, group([0, on ? -0.115 : 0, 0], sheath([[0.15, 0.5], [0.17, 0.9], [0.1, 1.03], [0.04, 1.1]], TOPS[k % 8]), bit(0.24, 0.45, 0.02, k % 3 ? NAVY : GOLD, 0, 0.42, 0.14),
      squash(orb(0.155, WOODS[k % 5], 0, 1.215, 0, 6), 1, 1.08), squash(orb(0.17, hair, 0, 1.27, -0.04, 5), 1, 0.9), ...(k % 3 ? [] : [peg(0.16, 0.17, 0.25, hair, 0, 1, -0.05, 6)])),
      ...(on ? [bit(0.3, 0.15, 0.4, cloth, 0, 0.4, 0.2), bit(0.25, 0.35, 0.15, cloth, 0, 0.1, 0.35), bit(0.4, 0.45, 0.05, NAVY, 0, 0.4, -0.2), ...[-0.25, 0.25].map((x) => turn(solid(new THREE.TorusGeometry(0.35, 0.04, 3, 10), DEEP, [x, 0.35, 0]), PI / 2))]
        : [-0.08, 0.08].map((x) => bit(0.1, 0.55, 0.15, cloth, x))), ...(k > 10 ? [turn(bit(0.04, 0.95, 0.04, PAPER, -0.2, 0, 0.3), 0, -0.3)] : []));
  });
  yield;
  // Arms turn at the shoulder.
  const arms = flat(many(form(one(...[-0.17, 0.17].map((x) => turn(bit(0.08, 0.46, 0.08, WHITE, x), 0, 0, PI + x)))), 590, (n) => WOODS[kind(n) % 5]));

  yield;
  // The shop floor grows with the team, and a ring stays where each one ended.
  const tops = [AMBER, CREAM, LIGHT].map((color, i) => still(peg(1, 1, 0.12, color, 0, -i * 0.02, 0, 72), peg(1.02, 1.02, 0.11, GOLD, 0, -i * 0.02, 0, 72)));
  // Clothes on a rail, with pots on the shelf above
  const racks = flock(9, ...[-1.4, 1.4].map((x) => bit(0.07, 1.5, 0.55, NAVY, x)), bit(2.86, 0.06, 0.55, PAPER, 0, 1.5), ...range(15).map((i) => { const long = 0.65 + noise(i) * 0.4; return bit(0.11, long, 0.42, TOPS[i % 8], i * 0.18 - 1.26, 1.35 - long); }), ...range(6).map((i) => peg(0.08 + noise(i) * 0.1, 0.15, 0.32, TOPS[(i * 3) % 8], i * 0.46 - 1.15, 1.56, 0, 4 + i)));

  // Writes straight into the list of places. There are too many people for anything slower.
  const put = (o: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turned: number, s: number, up = 0) => {
    const c = cos(turned) * s, k = sin(turned) * s, cu = cos(up), su = sin(up);
    o.instanceMatrix.array.set([c, 0, -k, 0, k * su, cu * s, c * su, 0, k * cu, -su * s, c * cu, 0, x, y, z, 1], i * 16);
    o.instanceMatrix.needsUpdate = true;
  };
  const view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  let was = -1, before = -1;
  return {
    root: bunch(enter(bunch(...tops), "ground"), enter(racks, "stands", 0.1), ...all, enter(bunch(...far, arms), "whole")),
    views: [view, view], alive: true,
    update({ p, step, time }) {
      // Close on the first ten, then back until everyone fits.
      const off = ease(step), then = ease(step, 1, 2), back = 6.2 + 11 * off + 5.6 * then, a = p * 0.75 + step * 0.1 - 0.5, moved = step !== was;
      view.eye[0] = sin(a) * back; view.eye[1] = 2.3 + 9.9 * off + 5.4 * then; view.eye[2] = cos(a) * back; view.at[1] = 0.4 - off * 0.2;
      // A choice slows down as it ends. This evens it out, so the last arrivals aren't a crawl.
      const clock = range(3).map((k) => 1 - (k && (1 - clamp(step - k + 1)) ** 0.5));
      let wide = floors[0], cast = moved || p !== before;
      was = step; before = p;
      tops.forEach((o, k) => { wide = mix(wide, floors[k], ease(clock[k], 0, 0.4)); o.scale.set(wide, 1, wide); o.visible = clock[k] > 0; });
      // The racks close up along the back as it gets longer, so there is room for more.
      if (moved) racks.place((o, n) => {
        const back = wide - 0.3, turned = ((4 - n) * 1.8) / back, born = Math.abs(n - 4) >> 1;
        set(o, -sin(turned) * back, 0.1, -cos(turned) * back, (born ? spring(clock[born], 0.4, 0.8) : 1) * 0.5, turned);
      });
      // Arms go up in a wave that starts in the middle.
      const wave = (time * 1.7) % 13;
      team.forEach(([, , , on, pose = {}], n) => {
        const q = p - n * 0.004, glad = ease(q, 0.65, 0.7) * (1 - ease(q, 0.85, 0.9));
        all[n].position.y = 0.12 + hop((q - 0.65) / 0.05) * (on ? 0.03 : 0.13);
        if (n === 6) pose = { ...pose, armL: [0.1, 2.5, 0.55 + sin(time * 5) * 0.3, -1.55] };
        act(n, between(pose, n === 8 ? { ...stick, armL: CHEER.armL } : CHEER, glad), view.eye[0] + sin(time * 0.5 + n * 2), view.eye[2], sin(time * 0.7 + n) * 0.03);
      });
      if (moved) [arms, ...far].forEach((m) => { m.count = 0; });
      crowd.forEach((go) => { if (go(clock, wave, moved)) cast = true; });
      return cast;
    },
  };
}

/** A bent rod. With `round` at 0 it turns sharp corners. Rings sit at even steps between the joints, which is far quicker to work out than even distances. */
const tube = (joints: number[][], r: number, sides: number, round = 0.5) => {
  const path = new THREE.CatmullRomCurve3(joints.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), false, "catmullrom", round);
  return new THREE.TubeGeometry(Object.assign(path, { getPointAt: path.getPoint, getTangentAt: path.getTangent }), joints.length * 4 - 4, r, sides);
};
/** Chalk lines on the left and right half of the board. Lines that start with ~ are round, and $ is a small circle. */
function chalk(color: string, ...halves: string[]) {
  const lines = halves.flatMap((all, half) => all.replaceAll("$", "QNPMNMMNMPNQPQQP").split(" ").map((l) => { const round = +(l[0] === "~"); return solid(tube(dots(l.slice(round), half * 4.7 - 2.35, 1), 0.04, 4, round / 2), color); }));
  return flat(solid(form(one(...lines)), paint(color, { emissive: color, emissiveIntensity: 0.25 }), [0, 2.3, 0.1]));
}
/** Puts the lines of a drawing down one after another. */
const draw = (o: THREE.Mesh, t: number) => { o.visible = t > 0; o.geometry.setDrawRange(0, Math.ceil((o.geometry.index!.count * t) / 3) * 3); };

/* A class at work. Each subject has an object on the table that performs, a
   drawing on the board and a class that takes to it in its own way. */
function* classes(): Making {
  // Finance: a coin goes from pile to pile.
  const tall = [2, 4, 6, 8], piles = range(8).flatMap((k) => range(4).filter((s) => k < tall[s]).map((s) => [s, k]));
  const cash = many(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20), 21, (i) => (i % 2 ? GOLD : HONEY));
  const finance = bunch(cash, turn(group([1.4, 0.2, 0.6], one(box(1.25, 0.15, 1.55, NAVY), bit(1.05, 0.05, 0.35, MINT, 0, 0.15, -0.5), ...range(12).map((i) => bit(0.2, 0.08, 0.15, i % 4 > 2 ? TEAL : PAPER, (i % 4) * 0.25 - 0.4, 0.15, (i >> 2) * 0.25 - 0.05)))), -0.3, 0.35));

  yield;
  // Transportation: the bus stops and lets its ramp down.
  const LOOP = 1.25, ramp = group([0.4, 0.15, 0.3], bit(0.3, 0.02, 0.4, TEAL, 0, 0, 0.2));
  const bus = bunch(one(box(1.4, 0.6, 0.5, GOLD, [0, 0.1, 0], 0.08), ...range(3).map((i) => bit(0.25, 0.2, 0.55, NAVY, i * 0.3 - 0.5, 0.4)), bit(0.3, 0.45, 0.55, DEEP, 0.4, 0.15), bit(0.04, 0.25, 0.4, NAVY, 0.7, 0.4), ...[-0.4, 0.15].map((x) => disc(0.15, 0.55, DEEP, x, 0.15, -0.3))), ramp);
  yield;
  const rolling = bunch(turn(rider(TEAL, WOODS[3], NAVY, 1, { hair: "short" }), -PI / 2));
  yield;
  const town = one(peg(1.75, 1.75, 0.03, SLATE, 0, 0, 0, 48), peg(0.8, 0.8, 0.05, GREEN, 0, 0, 0, 32), bit(1.7, 0.07, 0.6, PAPER, 0.3, 0, 2.05), bit(0.05, 0.85, 0.05, NAVY, 1, 0.07, 2.05), bit(0.3, 0.25, 0.05, TEAL, 1, 0.85, 2.05), bit(0.5, 0.4, 0.4, PAPER, 0, 0.05), turn(peg(0.35, 0.35, 0.55, CLAY, 0, 0.55, 0.3, 3), 0, -PI / 2), ...[-0.5, 0.45].map((x) => peg(0, 0.2, 0.6, PINE, x, 0.05, 0, 7)));

  yield;
  // Photography: a flash, then the picture slides out and goes up on the line.
  const burst = glow(1.6, [0, 0, 0], CREAM, 1);
  const camera = one(peg(0.08, 0.4, 1.2, GOLD), box(1.8, 1.1, 0.6, PAPER, [0, 1.2, 0], 0.1), box(1.8, 0.35, 0.65, TEAL, [0, 1.55, 0]), box(0.7, 0.3, 0.45, NAVY, [0, 2.25, 0]), bit(0.5, 0.15, 0.05, CREAM, 0, 2.3, 0.2), peg(0.1, 0.1, 0.1, CLAY, 0.6, 2.25),
    ...[DEEP, GOLD, BLUE, DEEP].map((color, i) => disc(0.45 - i * 0.08, 0.3 + i * 0.02, color, 0, 1.8, 0.25)), ...[-1.6, 1.6].map((x) => peg(0.04, 0.05, 1, HONEY, x, 0, 1.05)), bit(3.25, 0.02, 0.02, NAVY, 0, 0.95, 1.05));
  yield;
  const prints = [MINT, HONEY, BLUE, CLAY].map((sky, i) => one(bit(0.6, 0.7, 0.02, PAPER, 0, -0.7), bit(0.5, 0.45, 0.02, sky, 0, -0.5, 0.01), disc(0.1, 0.02, CREAM, i * 0.1 - 0.1, -0.2, 0.02)));

  yield;
  // "I love you" in ASL, palm to the viewer: thumb, index and little finger out.
  const skin = WOODS[2], finger = (r: number, ...at: V3[]) => [solid(tube(at, r, 10), skin), orb(r, skin, ...at[at.length - 1])];
  const curl = (x: number, y: number, r: number) => finger(r, [x, y - 0.1, -0.02], [x, y + 0.08, 0.1], [x, y + 0.04, 0.3], [x * 0.94, y - 0.2, 0.34], [x * 0.86, y - 0.36, 0.22]);
  const palm = form(one(box(1, 1.1, 0.4, skin, [0, 0.2, 0], 0.2), squash(orb(0.25, skin, 0.25, 0.5, 0.1, 16), 1, 1.25, 0.6), squash(orb(0.25, skin, -0.25, 0.5, 0.08, 16), 0.95, 1.4, 0.6), ...curl(0.1, 1.1, 0.15), ...curl(-0.15, 1.1, 0.15),
    ...finger(0.13, [0.35, 0.9, 0], [0.37, 1.55, 0.02], [0.4, 2.02, 0]), ...finger(0.115, [-0.38, 0.85, 0], [-0.43, 1.38, 0.02], [-0.49, 1.72, 0]), ...finger(0.15, [0.22, 0.42, 0.06], [0.52, 0.66, 0.1], [0.8, 0.92, 0.08], [1.04, 1.12, 0.03]), squash(peg(0.38, 0.36, 0.5, skin, 0, 0, 0, 24), 1, 1, 0.62)));
  const hand = bunch(size(bunch(solid(palm, skin), squash(peg(0.4, 0.45, 0.5, TEAL, 0, -0.35, 0, 24), 1, 1, 0.75)), 1.25));

  yield;
  // Four people around a table. What stands on it changes with the subject.
  const TOP = 1.3, holders = [finance, bunch(town, bus, rolling), bunch(camera, burst, ...prints), hand].map((o) => group([0, TOP, 0.15], o));
  const cast: Cast[] = [[-3.3, 1, 1.5, WHEELS], [-2.3, -2.3, 0.7, CHAIR], [2.3, -2.3, -0.7, CHAIR], [3.3, 0.9, -1.5, CHAIR]], people = yield* company(cast, 2.35, 0, 5);
  // Everyone signs with their own right hand, palm to the people they face.
  const signs = people.who.map((o, i) => { const s = flat(turn(solid(palm, WOODS[((i + 5) * 3) % 5]), 0, PI)); o.hands.R.add(s); return s; });
  yield;
  const desk = one(peg(2.75, 2.75, 0.08, HONEY, 0, TOP - 0.08, 0, 56), peg(2.7, 2.6, 0.1, PAPER, 0, TOP - 0.2, 0, 56), peg(0.25, 0.3, 1.1, TEAL), peg(1.2, 1.35, 0.1, TEAL, 0, 0, 0, 40),
    ...cast.map(([x, z], i) => turn(bunch(bit(0.5, 0.05, 0.5, TOPS[i * 2 + 1], 0.3, TOP, 2.2)), Math.atan2(x, z))));
  // How each of them takes to finance, transportation, photography and sign language
  const sign = { ...REST, armR: [0.3, 0.35, 2.4, -0.55] }, moods: Pose[][] = [[poses.point, poses.talk, { ...REST, armR: [0.95, 0.1, 2.1, 0.75] }, poses.crossed], [REST, poses.show, REST, poses.wave], [CHEER, poses.wave, CHEER, poses.raise], [sign, sign, sign, sign]];

  const drawings = [
    // A piggy bank and a rising chart
    ["~cSIZAS@KIEUD^K]RUZ Y`XUND DGOIUOOT TFOJUOOV J_YO ~:UKMNSRP ~cV$ ~Om$ [WPO", "7BgOgO ;BOYVOOE FBO`VOO> QBOgVOO7 \\BOnVOO0 ;X_WWM`` ]oVOOH"],
    // A bus, and a line with its stops
    ["7GOhRRxORLPBOC7O7O ;TWOOYGOOE FTWOOYGOOE QTWOOYGOOE \\IVOOdHOO: ~AI$ ~WI$", "~7EW]_KWY[P ~cZIYPVTQTMPHIE ~7H$ ~CU$ ~RU$ ~ci$"],
    // A camera, and a photo of mountains
    ["9G{OOk#OO3 GcRUYORI =[UOOSIOOK CmLT OnOU [mRT ~O_VLRHLHHLHRLVRVVR ~OX$", "9E{OOu#OO) =LsOOj+OO4 =PY]UGW[[> ~Ee$"],
    // The same handshape, and a heart
    ["~<AMZLYL]QTSMQCQRSOQLPSSOQLP_RSRLO=QIWUUOPKGGFFLJ ~>ZOHRMQQPV ~EZOHRMQQPV ~LQILMF", "~OE>aP\\XRVG ~O_VWXLPB>="]].map((d) => chalk(PAPER, ...d)), star = chalk(GOLD, "}tMJJOSLNJSRSLNTSRJOMT");
  yield;
  const wall = still(bit(10.6, 6.5, 0.15, "#165279", 0, 0, -0.2), bit(10.6, 0.15, 0.3, HONEY, 0, 6.5, -0.15), bit(8.4, 3.6, 0.1, HONEY, 0, 1.95, -0.05), bit(8.1, 3.3, 0.05, PINE, 0, 2.1, 0.03), bit(8.4, 0.08, 0.35, HONEY, 0, 1.9, 0.15),
    ...[-2.3, 2.3].flatMap((x) => [bit(0.05, 0.05, 0.9, GOLD, x, 6.15, 0.35), peg(0.05, 0.3, 0.25, GOLD, x, 5.9, 0.8, 18)]));
  yield;
  const floor = still(box(10.4, 0.15, 9.4, "#0f4468", [0, -0.15, 0.1]), peg(3.6, 3.6, 0.04, "#165279", 0, 0, 0.1, 56));
  floor.userData.first = true;
  let before = -1;
  return {
    root: bunch(floor, enter(group([0, 0, -4.5], wall, star, ...drawings, ...[-2.3, 2.3].map((x) => glow(2.1, [x, 5.2, 0.3], LIGHT, 0.4))), "stands", 0.1), enter(bunch(desk, ...holders), "whole", 0.2), ...people.all),
    views: [{ eye: [-6.2, 5.4, 18], at: [0.1, 2.9, -0.7] }, { eye: [4.4, 6.4, 19], at: [0.1, 2.8, -0.6] }],
    alive: true,
    update({ p, time, on, light }) {
      let swap = 0;
      const moved = p !== before;
      before = p;
      holders.forEach((h, i) => { const t = on(i); set(h, 0, TOP + hop((t - 0.5) * 2) * 0.5, 0.15, t > 0.5 ? spring(t, 0.5, 1) : 0, (1 - ease(t, 0.5, 0.95)) * -0.9); draw(drawings[i], ease(t, 0.5, 1)); swap = Math.max(swap, hop(t)); });
      draw(star, ease(p, 0.7, 0.8));

      const u = 3 - Math.abs(((time * 0.6 + 4) % 6) - 3), from = Math.min(2, Math.floor(u)), go = ease(u - from, 0.1, 0.9);
      if (on(0) > 0.5) cash.place((o, i) => {
        if (i > 19) { set(o, (from + go) * 0.7 - 1.7, (from + go) * 0.2 + 0.25 + hop(go) * 0.7, 0.1, ease(p, 0.2, 0.25), 0, go * PI * 2); return; }
        const [s, k] = piles[i], t = clamp((p + 0.2 - i * 0.017) / 0.1), drop = 1 - t * t;
        set(o, s * 0.68 - 1.7, k * 0.11 + 0.05 + drop * 1.7, 0.1, ease(t, 0, 0.2), 0, drop * 4);
      });

      const lap = (time + 1.1) % 9.5, way = ease(lap, 3.9, 9.4) * PI * 2, aboard = ease(lap, 1.2, 2.8);
      set(bus, sin(way) * LOOP, 0.03, cos(way) * LOOP, 1, way);
      ramp.rotation.x = mix(-1.5, 0.15, ease(lap, 0, 0.8) * (1 - ease(lap, 3, 3.7)));
      set(rolling, 0.4, 0.07 + ease(aboard, 0.3, 0.6) * 0.08, mix(2.1, 1.2, aboard), aboard < 1 ? ease(lap, 0, 0.5) * 0.3 : 0, PI);

      const roll = time / 4.6 + 0.6, flash = hop(((roll % 1) - 0.02) / 0.1);
      set(burst, 0, 2.4, 0.5, flash);
      prints.forEach((o, i) => {
        const age = (roll - i + 4) % 4, hang = ease(age, 0.4, 0.7);
        set(o, mix(0, i * 0.7 - 1.1, hang), mix(1.3, 0.95, hang), mix(0.4, 1.1, hang), ease(age, 0.1, 0.15) * (1 - ease(age, 3.9, 4)), 0, sin(time + i * 2) * 0.04);
        o.scale.y *= ease(age, 0.15, 0.4) + 1e-5;
      });
      hand.rotation.y = sin(time * 0.75) * 0.25;

      light.sun = 0.8; light.sky = 0.85; light.lamp = { at: [0, 5, 0.5], power: 14 + flash * on(2) * 30, color: LIGHT };
      // Their eyes follow the bus. A new subject makes them lean in, and the star makes them cheer.
      const bravo = hop((p - 0.75) / 0.1) * (1 - on(3));
      cast.forEach((_, i) => {
        const pose = moods.reduce<Pose>((a, b, k) => between(a, b[i], ease(on(k), 0.3, 0.9)), REST);
        people.act(i, between(pose, i % 2 ? poses.clap : CHEER, bravo), sin(way) * LOOP * on(1), mix(i % 3 ? 2.5 : 1, cos(way) * LOOP, on(1)), 0.05 + sin(time * 0.7 + i * 2) * 0.03, swap * 0.15);
        set(signs[i], 0, 0, 0, ease(on(3), 0.6, 1) * 0.1, 0, PI);
      });
      return moved || on(3) < 1;
    },
  };
}

const LOWER48 = "OOTLQSuFzKYOXLQFUOTRRQML[PQNNLFINLRTMCPITRNVQVQSTMPJNLRQQJMI[R[YSW[RQUQWTOQHSLFGNISJKMGKUPHKMGMQQJMHLWQFTGGFCDOGX>OGKNF[HYJM=PPIEP?LEHPGFRE`GLISHZHPOLBQAXEQKWGTM[L^RaSW", ALASKA = "OOR:TMSOUKOMLNEWGQIKQSHFILIMURTUIONYSRJPNRUOLTXUTM";

/* One laptop on a map of the country, reaching people a line at a time. */
function* question(): Making {
  const H = 1.15, NOD = -0.28, lie = (o: THREE.Mesh, y: number) => { o.position.y = y; return flat(turn(o, 0, -PI / 2)); };
  const lands = [dots(LOWER48, -5.02, 3.5, 0.054), dots(ALASKA, -4.1, -2.75, 0.054)].map(polygon), islands = [[-2.05, 4.05, 0.4], [-2.5, 3.72, 0.2], [-2.8, 3.55, 0.13]];
  yield;
  const peaks = flock(12, peg(0, 0.3, 0.6, GREEN, 0, 0, 0, 5), peg(0, 0.15, 0.25, CREAM, 0, 0.35, 0, 5));
  yield;
  const map = bunch(one(...lands.map((l) => lie(cut(l, 0.05, TEAL, [0, 0, 0], 0.1), 0.1)), ...islands.map(([x, z, r]) => peg(r + 0.1, r + 0.1, 0.25, TEAL, x, 0, z, 9))), ...lands.map((l) => lie(cut(l, 0.15, LIGHT, [0, 0, 0], 0), 0.2)), ...islands.map(([x, z, r]) => flat(peg(r, r, 0.07, LIGHT, x, 0.25, z, 9))), peaks);
  map.userData.first = true;
  yield;
  const screen = group([0, 0.3, 0.1], one(box(2.7, 0.15, 1.7, NAVY, [0, 0, 0.45]), ...range(36).map((k) => bit(0.2, 0.03, 0.15, TEAL, (k % 9) * 0.25 - 1.05, 0.15, Math.floor(k / 9) * 0.2 - 0.15))),
    turn(group([0, 0.1, -0.4], one(box(2.7, 1.8, 0.1, NAVY), card("O^aU=V=H", 0.04, NAVY, [0, 0, 0.1]), card("F\\XLXROTFLFR", 0.03, SLATE, [0, 0, 0.09]), bit(0.04, 0.4, 0.03, GOLD, 0.75, 0.6, 0.15)), flat(bit(2.5, 1.6, 0.03, paint(CREAM, { emissive: LIGHT, emissiveIntensity: 0.4 }), 0, 0.1, 0.05))), 0, -0.2));

  yield;
  // Everyone, nearest first: on their feet with a tablet, or with a laptop on their lap.
  const spots = dots("\\cV@YXYBRBWA4_EE:IEP9REd]YFkgR_@xR", 0, 0, 0.1).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)), n = spots.length;
  const cast = spots.map(([x, z], i): Cast => [x, z, Math.atan2(-x, 7), i % 3, i % 3 ? REST : poses.carry]), { all, act } = yield* company(cast, H, 0.4, 0, 3);
  yield;
  // How high and how far ahead of its owner each screen is
  const held = cast.map(([, , , on]) => [[0.88, 0.36], [0.65, 0.45], [0.58, 0.5]][on].map((v) => v * H)), glass = cast.map(() => paint(WHITE, { vertexColors: true }));
  cast.forEach(([, , , on], i) => {
    const [y, z] = held[i], pane = bit(0.4, 0.3, 0.01, CREAM, 0, -0.15, -0.02), back = bit(0.5, 0.35, 0.03, NAVY, 0, -0.15);
    all[i].children[0].add(turn(group([0, y, z], flat(solid(form(one(pane, back, ...(on ? [turn(bit(0.5, 0.03, 0.3, NAVY, 0, -0.2, -0.15), 0, 0.3)] : []))), glass[i]))), 0, on ? 0.3 : 1.25));
  });
  yield;
  const seats = flock(n, peg(0.45, 0.5, 0.1, WHITE, 0, 0, 0, 28)), beads = flat(flock(n, orb(0.1, AMBER))), dashes = flat(many(cube, n * 15, "#b57f22"));
  yield;
  const caps = flock(n, turn(bit(0.4, 0.025, 0.4, NAVY, 0, 0.1), PI / 4), peg(0.15, 0.2, 0.1, NAVY), bit(0.02, 0.15, 0.02, GOLD, 0.25, -0.02, 0.05), bit(0.25, 0.02, 0.02, GOLD, 0.1, 0.15, 0.03));
  /* A place on the line from the laptop to someone's screen. */
  const along = (i: number, t: number) => {
    const [x, z, a] = cast[i], [y, far] = held[i], bend = t * t + 0.9 * (1 - t) * t, u = 1 - t;
    return new THREE.Vector3((x + sin(a) * far) * bend, u * u * 1.95 + 2 * u * t * (2.8 + Math.hypot(x, z) * 0.2) + t * t * (y + 0.5), (z + cos(a) * far) * bend - u * u * 0.35);
  };
  const [dim, rest, won] = [MINT, "#c9d8cc", AMBER].map(ink), bright = new THREE.Color(1.7, 1.35, 0.75), c = ink("");
  const reach = (p: number, i: number) => (p - 0.05 - i * 0.03) / 0.2;
  // Dashes lie in the order that the lines get to them, so growing the lines is only a matter of how many to show.
  const steps = range(n * 15).map((k) => [k % n, k / n / 15.5]).sort(([i, t], [j, u]) => i * 0.15 + t - j * 0.15 - u);
  dashes.place((o, k) => { const [i, t] = steps[k]; o.position.copy(along(i, t)); o.lookAt(along(i, t + 0.02)); o.scale.set(0.05, 0.04, 0.15); });
  let before = -1;
  return {
    root: bunch(map, enter(screen, "stands", 0.15), ...all, enter(bunch(seats, dashes, beads, caps), "whole", 0.25)),
    views: [{ eye: [-5, 7.8, 19.4], at: [-0.2, 0.6, 0.2] }, { eye: [1.4, 17.4, 17.4], at: [0, 0, 0.5] }],
    alive: true,
    update({ p, time, light }) {
      // It starts in the evening, by the light of the screen, and ends in the morning.
      const day = ease(p, 0.3, 0.8), moved = p !== before;
      wake(light, day, [0, 1.7, 1.5], 13);
      before = p;
      // The first light goes ahead with the line, and then more keep coming.
      beads.place((o, i) => { const t = reach(p, i), go = (time * 0.3 + i * 0.35) % 1; o.position.copy(along(i, t < 1 ? clamp(t) : go)); o.scale.setScalar(t < 1 ? hop(t) : hop(go) * ease(t, 1, 1.3)); });
      const lit = (i: number) => ease(reach(p, i), 0.9, 1.1), toss = (i: number) => (p - 0.75 - i * 0.002) / 0.06;
      // They read, look up at us when the light reaches them and throw a cap.
      cast.forEach(([x, z, a, on, pose = {}], i) => {
        const t = toss(i), up = lit(i);
        if (!on) all[i].position.y = 0.4 + (hop(reach(p, i) * 2.7 - 2.55) + hop(t * 1.4)) * 0.2;
        act(i, between(pose, { ...pose, armR: CHEER.armR }, hop(t * 1.2)), mix(x + sin(a) * 9, sin(time * 0.5 + i * 2) * 2, up), mix(z + cos(a) * 9, 20, up), mix(0.45, NOD, up) - hop(t) * 0.2);
      });
      if (!moved) return false;
      peaks.place((o, i) => set(o, -2.1 - noise(i, 4) * 1.1, 0.3, 0.9 - i * 0.33, (0.8 + noise(i) * 0.6) * spring(p, i * 0.004 - 0.12, 0.05 + i * 0.004), i * 1.3));
      dashes.count = steps.filter(([i, t]) => reach(p, i) > t).length;
      seats.place((o, i) => { set(o, cast[i][0], 0.3, cast[i][1]); seats.setColorAt(i, c.lerpColors(rest, won, lit(i))); glass[i].color.lerpColors(dim, bright, lit(i)); });
      seats.instanceColor!.needsUpdate = true;
      // The mortarboards go up together and come down on their heads.
      caps.place((o, i) => {
        const [x, z, a, on] = cast[i], t = clamp(toss(i)), h = on === WHEELS ? H * 0.9 : H, far = 0.235 * sin(NOD) * h;
        o.position.set(x + sin(a) * far, all[i].position.y + (1.06 - [0, 0.115, 0.25][on] + 0.235 * cos(NOD)) * h + hop(t) * 1.2, z + cos(a) * far);
        o.rotation.set(NOD, a, 0, "YXZ"); o.rotateY((1 - t) * 6 - a); o.scale.setScalar(ease(t, 0, 0.3) * h);
      });
    },
  };
}
export const models: Models = { call, hiring, classes, question };
