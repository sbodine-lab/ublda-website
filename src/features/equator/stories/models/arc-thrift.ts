import * as THREE from "three";
import { C, WOODS, between, box, boxShape, chair, clamp, crowdShapes, cut, each, ease, enter, fuse, glow, glows, group, many, mix, noise, paint, polygon, poses, range, roller, seated, sign, sheet, size, solid, turn, walker, walking, type Look, type Making, type Models, type Pose, type V3, type View } from "./kit";
import { RIDER, SCREENS, TALL, area, block, callBar, classroom, clothes as dress, guest, line as stroke, micShape, onScreen, picture, place, route, row, seat, sits, veer, wardrobe, write, type Clothes, type Spot, type Thing } from "./rooms";
import { swing } from "./table";

type Paint = string | THREE.Material;
type Dot = [number, number];
const { navy: NAVY, deep: DEEP, teal: TEAL, mint: MINT, gold: GOLD, paper: PAPER, pine: PINE, honey: HONEY, olive: OLIVE } = C;
const { PI, abs, sin, cos, max, min } = Math, WHITE = "#ffffff", BLUE = "#2d7a86", CLAY = "#c9805a", CREAM = "#fff3d6", LIGHT = "#ffd98a", SLATE = "#29536e", GREEN = "#6aa883", TOPS = [GOLD, PAPER, OLIVE, TEAL, HONEY, BLUE, PINE, CLAY];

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
const ink = (color: string) => new THREE.Color(color);
/** Up and down again. */
const hop = (t: number) => sin(clamp(t) * PI);
/** Goes a little too far, then settles. */
const spring = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)) - 1; return 1 + 2.7 * t ** 3 + 1.7 * t * t; };

/* People */
const both = (arm: number[]): Pose => ({ armL: arm, armR: arm }), REST = both(poses.sit.armL);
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
    /** Strikes a pose and looks at a place, and the shoulders turn a little too. Gives back how far the head nods and turns. Bending a body is slow, so it waits for a change that is big enough to see. */
    act(i: number, pose: Pose, tx: number, tz: number, nod = 0, lean = 0) {
      const [x, z, a, on] = cast[i], b = Math.atan2(tx - x, tz - z) - a, side = clamp(Math.atan2(sin(b), cos(b)), -1.3, 1.3);
      const next = { ...(on === CHAIR ? seated(pose) : pose), head: [(pose.head?.[0] ?? 0) + nod, 0, side * 0.7], back: [lean, 0, side * 0.3] }, key = Object.values(next).flat().map((v) => Math.round(v * 150)).join();
      if (key !== shown[i]) who[i].pose(next);
      shown[i] = key;
      return [next.head[0], side];
    },
  };
}

/* R1240 on the evening of the call. Lloyd Lewis is on all three screens and waves hello. Hands go up, and a
   host takes the microphone from the front of the room to someone with a question. */
function* call(): Making {
  const FAIR = "#eccba6", W = 2.26, T = 1.98, z = -4.245, chairs: Spot[] = [{ x: 1.62, y: 0, z: -2.45, a: -2.35 }, { x: -2.35, y: 0, z: -2.75, a: 2.5 }], level = seat(0, 3.25, 0.1);
  const right = [0, 1].map((k) => row(k, 1)), left = [0, 1].map((k) => row(k, -1)), mid = range(3).map((k) => row(k)), wear = wardrobe(24);
  const cast: [at: Spot, skin: string, clothes: Clothes, look: Look, pose: Pose][] = [
    [right[0][1], "#c08a55", dress.shirt("#f0b9c9"), { hair: "curls", tint: "#17120f" }, sits.listen],
    [mid[0][0], "#e3bd93", dress.plain("#f4f2ee"), { hair: "long", tint: "#33201a" }, sits.write],
    [mid[0][2], FAIR, dress.zip("#4d6382", "#dfe6ea"), { hair: "short", tint: "#6b4628" }, sits.listen],
    [left[0][0], FAIR, dress.shirt("#9fb27c"), { hair: "short", tint: "#b0793f" }, sits.lap],
    [left[0][1], "#6a4227", dress.plain("#e0a63c"), { hair: "bun", tint: "#17120f" }, sits.type],
    [left[1][0], "#e3bd93", dress.plain("#1f2536"), { hair: "long", tint: "#17120f", glasses: true }, sits.listen],
    [left[1][2], "#94613a", dress.shirt("#8ea3c4"), { hair: "curls", tint: "#3b2116" }, sits.crossed],
    [right[1][0], "#e3bd93", dress.zip("#b3262f", "#f0d9a8"), { hair: "long", tint: "#1c1714" }, sits.chin],
    [right[1][2], FAIR, dress.shirt("#e9eef2", "#7fa3bf"), { hair: "short", tint: "#a0703c" }, sits.listen],
    [mid[1][1], FAIR, dress.shirt("#22252b"), { hair: "short", tint: "#17120f" }, sits.chin],
    [mid[1][4], "#8a5a3c", dress.stripes("#efe9da", "#2f6b57"), { hair: "curls", tint: "#1c1310" }, sits.listen],
    [mid[1][6], "#c08a55", dress.plain("#7a5a8c"), { hair: "wrap", tint: "#e6ddca" }, sits.write],
    [mid[2][2], "#dcb27c", dress.plain("#2f7f86"), { hair: "bob", tint: "#1c1714" }, sits.type],
    [mid[2][5], FAIR, dress.hoodie("#c4704a"), { hair: "short", tint: "#7a5230" }, sits.listen],
    [mid[2][8], "#6a4227", dress.zip("#ece4d0", "#7d7563"), { hair: "short", tint: "#17120f" }, sits.lap],
  ];
  const of = (thing: Thing, ...n: number[]) => n.map((i): [Thing, Spot] => [thing, cast[i][0]]);
  const hall = yield* classroom("maple", { tint: "#5d5143", empty: [right[0][2]], loose: chairs, brought: [...of("notes", 1, 11), ...of("laptop", 4, 12), ...of("bottle", 2, 5, 8, 10, 13), ...of("cup", 3, 14), ...of("phone", 6, 9, 10), ...of("bag", 8, 12, 14), ...of("coat", 9), ["pizza", right[0][0]], ["pizza", mid[1][3]], ["papers", mid[0][3]], ["coat", mid[2][6]]] });
  yield;
  // The window of the call, with a study behind Lewis: an arched window, curtains, shelves and a lamp
  const x0 = 0.18, y0 = 0.18, w = W - 0.36, h = 1.1, places = SCREENS.maple.map((x): V3 => [x, 1.4, z]);
  const study = picture(W, T, 220, (c) => {
    const back = c.createLinearGradient(0, 0, 0, 1.54); back.addColorStop(0, "#4e4b45"); back.addColorStop(1, "#6d6659");
    block(c, "#f3f1ea", 0, 0, W, T); block(c, back, 0, 0, W, 1.54);
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.translate(x0, y0);
    const wall = c.createLinearGradient(0, 0, w, 0); wall.addColorStop(0, "#8f826c"); wall.addColorStop(0.5, "#b3a68c"); wall.addColorStop(1, "#8d8069"); block(c, wall, 0, 0, w, h);
    block(c, "#a4977d", 0, 0, w, 0.05);
    block(c, "#f7f3e6", 0.7, 0.06, 0.54, 0.86, [0.27, 0.27, 0, 0]); block(c, "#bfe0ee", 0.735, 0.095, 0.47, 0.8, [0.235, 0.235, 0, 0]); block(c, "#9cc79a", 0.735, 0.62, 0.47, 0.3);
    for (const x of [0.89, 1.05]) block(c, "#f7f3e6", x - 0.01, 0.06, 0.02, 0.86); for (const y of [0.36, 0.62]) block(c, "#f7f3e6", 0.72, y, 0.5, 0.022);
    for (const x of [0.56, 1.22]) { block(c, "#d3bf96", x, 0.03, 0.17, 1.07); range(3).forEach((i) => block(c, "#b8a279", x + 0.03 + i * 0.05, 0.03, 0.014, 1.07)); } block(c, "#6b4a2c", 0.5, 0.015, 0.95, 0.022);
    // Shelves over a white chest of drawers
    block(c, "#7a5836", 0.14, 0.14, 0.36, 0.62); range(4).forEach((k) => { block(c, "#5b3f25", 0.16, 0.16 + k * 0.15, 0.32, 0.13); range(5).forEach((i) => { const t = 0.07 + noise(i, k + 4) * 0.045; block(c, ["#b5533c", "#e8e2d2", "#2f5f86", "#d2a54b", "#4a7a5e"][(i * 2 + k) % 5], 0.18 + i * 0.045 + noise(k, i) * 0.012, 0.29 + k * 0.15 - t, 0.034, t); }); });
    block(c, "#e9e4d6", 0.02, 0.74, 0.54, 0.4); for (const y of [0.78, 0.92]) for (const x of [0.05, 0.31]) { block(c, "#d3cdbb", x, y, 0.22, 0.11); block(c, "#8f8878", x + 0.09, y + 0.05, 0.04, 0.012); }
    const lit = c.createRadialGradient(0.42, 0.6, 0, 0.42, 0.6, 0.3); lit.addColorStop(0, "#ffe09a99"); lit.addColorStop(1, "#ffe09a00"); block(c, lit, 0.1, 0.3, 0.64, 0.6);
    area(c, "#ffdf94", 0.37, 0.54, 0.47, 0.54, 0.5, 0.66, 0.34, 0.66); block(c, "#6b4a2c", 0.41, 0.66, 0.02, 0.08);
    // A framed picture and a tall plant
    block(c, "#3a2c20", 1.52, 0.2, 0.23, 0.29); block(c, "#efe9da", 1.545, 0.225, 0.18, 0.24); block(c, "#5a7f94", 1.585, 0.27, 0.1, 0.15, 0.03);
    range(7).forEach((i) => { const a = (i - 3) * 0.32; stroke(c, "#54794f", 0.03, 1.66, 0.92, 1.66 + sin(a) * 0.15, 0.78 - cos(a) * 0.08, 1.66 + sin(a) * 0.24, 0.72 - cos(a) * 0.06 + abs(a) * 0.12); }); block(c, "#c9805a", 1.57, 0.9, 0.18, 0.22, 0.03);
    c.restore();
    // Small windows with the classroom along the top, and a strip of the desktop below
    for (const x of [0.86, 1.14]) { block(c, "#2a2c30", x, 0.03, 0.24, 0.125); block(c, "#d9b06a", x, 0.08, 0.24, 0.03); block(c, "#eef2f4", x + 0.04, 0.045, 0.06, 0.035); block(c, "#eef2f4", x + 0.13, 0.045, 0.06, 0.035); }
    block(c, "#5fc08b", 1.62, 0.075, 0.035, 0.035, 0.017); block(c, "#dcd9cf", 1.68, 0.083, 0.34, 0.02, 0.01); block(c, "#dcd9cf", 0.1, 0.083, 0.46, 0.02, 0.01);
    block(c, "#ffffff", 0, 1.54, W, 0.13); ["#d2a54b", "#2f7f86", "#24476b", "#c4552d", "#4d8f4f", "#7b6fb0"].forEach((color, i) => block(c, color, 0.72 + i * 0.13, 1.6, 0.05, 0.05, 0.012)); block(c, "#c9ccd0", 0.1, 1.615, 0.3, 0.02, 0.01);
  }, places, 1.12);
  yield;
  const bar = picture(W, 0.26, 200, (c) => { block(c, "#6d6659", 0, 0, W, 0.26); callBar(c, 0, 0.02, W, 0.24, "#6d6659", "#ffffff"); }, places.map(([x, y]): V3 => [x, y + T - 1.54, z + 0.13]), 1.05);
  const tag = picture(0.44, 0.09, 260, (c) => { block(c, "#14161dcc", 0, 0, 0.44, 0.09, 0.02); write(c, "Lloyd Lewis", 0.22, 0.048, 0.06, "#ffffff", "center"); }, places.map(([x, y]): V3 => [x - 0.7, y + T - 1.265, z + 0.132]), 1.05);
  yield;
  const lewis = wardrobe(1)(1, FAIR, dress.shirt("#d3e2e9", "#a3c3d1"), { hair: "short", tint: "#e4e1da", beard: true });
  yield;
  const all = onScreen(lewis, places.map(([x, y]): V3 => [x + 0.04, y + 0.73, z + 0.07]), 1.6, 0.62, 1.12);
  yield;
  // One host stands with the microphone and the other sits by the teacher's desk.
  const host = wear(TALL * 1.02, "#e3bd93", dress.zip("#2c3a30", "#c9c4b4", "#a58f6b"), { hair: "curls", tint: "#2c1c14" }), other = guest(wear(TALL, FAIR, dress.zip("#e6e0cd", "#b9ae93", "#23272e"), { hair: "short", tint: "#5a3a22" }), chairs[0]);
  const [asker] = [cast[0][0]], way = route([[-1.0, -2.45], [0.1, -1.75], [1.2, asker.z - 0.35], [2.16, asker.z]]), mics = [micShape(), micShape()];
  host.hands.R.add(mics[0]);
  yield;
  const wheeler = guest(wear(RIDER, "#6a4227", dress.shirt("#8fb0c9"), { ride: true, power: true, hair: "short", tint: "#17120f", glasses: true }), level, true), rolls = route([[2, -5.95], [4.1, -5.95], [4.68, -5.5], [4.66, -4.3], [4.3, -3.1], [3.75, -2.2], [level.x, level.z]]);
  yield;
  const pupils = yield* each(cast, ([at, tone, clothes, look, pose], i) => Object.assign(flat(guest(wear(TALL * (0.95 + noise(i, 4) * 0.08), tone, clothes, look), at)), { sits: pose }));
  pupils[0].hands.R.add(mics[1]);
  const { model } = swing([-0.24, 0.3, 18.6, 0, 1.4, -1.6], [-0.32, 0.36, 22.8, 0.5, 0.8, -0.5], [-0.18, 0.33, 22, 0.4, 0.8, -0.6]);
  const HOLD_UP: Pose = { armR: [0.72, 0.1, 2.02, 0.62] }, GIVE: Pose = { armL: [0.06, 0.13, 0.22], armR: [1.2, 0.02, 0.22], back: [0.16] }, TAKE: Pose = { armL: [0.5, 0.12, 0.95, 0.6], armR: [1.32, -0.05, 0.12], back: [0.26] };
  /** Who raises a hand, and when they put it down. The last two still wait at the end. */
  const hands = new Map([[0, 0.5], [2, 0.6], [6, 0.63], [4, 2], [13, 2]]);
  let odd = 0;
  return {
    root: bunch(enter(bunch(hall, group([0, 0.1, 0], study, bar, tag, all, host, other, wheeler, ...pupils)), "whole")),
    ...model,
    update({ p, time, dt, light }) {
      odd++;
      light.sun = 0.84; light.sky = 1.02; light.cool = "#fffaf0"; light.lamp = { at: [2.4, 2.5, -1.2], power: 5 * ease(p, 0.5, 0.62), color: "#ffedc9" };
      const hello = 1 - ease(p, 0.17, 0.25), asks = ease(p, 0.58, 0.64) * (1 - ease(p, 0.86, 0.92)), says = ease(p, 0.88, 0.94), u = sin(time * 1.9), v = sin(time * 2.6 + 1), nod = max(0, sin(time * 2.2)) ** 2 * 0.13;
      const quiet: Pose = { armL: [0.5, 0.12, 1.45, 0.75], armR: [0.5, 0.12, 1.45, 0.75], head: [nod * asks, 0, 0.12], back: [0.05] }, talk: Pose = { ...quiet, armR: [0.6 - v * 0.12, 0.32, 1.7 + u * 0.2, 0.1], head: [v * 0.05, u * 0.05, u * 0.12], back: [0.08] };
      lewis.pose(between(between(quiet, talk, says), { ...quiet, armR: [0.1, 1.0, 2.15 + sin(time * 6) * 0.2, -PI / 2], head: [0, 0.06, 0] }, hello));

      const a = clamp((p - 0.02) / 0.22), far = clamp(a / 0.85) * rolls.long, on = rolls.at(far);
      wheeler.visible = a > 0.02;
      if (a < 1) { place(wheeler, { ...on, a: veer(on.a, level.a, ease(a, 0.82, 1)) - PI / 2 }); wheeler.stir(); wheeler.roll(far, min(1, (rolls.long - far) * 2)); } else { place(wheeler, { ...level, a: level.a - PI / 2 }); wheeler.face({ armL: [0.16, 0.12, 1.42, -0.1], armR: [0.16, 0.12, 1.42, -0.1] }, mix(2.15, asker.x, asks), mix(-4.4, asker.z, asks)); }

      // Over to the asker, a hand held out, and the microphone goes from one to the other.
      const t = clamp((p - 0.35) / 0.14), gone = t * way.long, at = way.at(gone), much = min(ease(gone, 0, 0.3), 1 - ease(gone, way.long - 0.5, way.long)), give = ease(p, 0.485, 0.52), given = p > 0.535, rest = ease(p, 0.545, 0.6);
      place(host, { ...at, a: veer(veer(0.25, at.a, ease(gone, 0, 0.45)), PI / 2, ease(gone, way.long - 0.6, way.long)) });
      const intro = 1 - ease(p, 0.26, 0.33), step = between({ ...poses.stand, armR: [0.42, 0.1, 1.3, 0.3], head: [0, 0, mix(-0.75, 0.15, ease(p, 0.2, 0.3)) * (1 - ease(t, 0, 0.2))] }, { ...walking(gone / (1.1 * TALL), much), armR: [0.42, 0.1, 1.3, 0.3] }, much);
      host.pose(between(between(between(step, { ...HOLD_UP, armL: [0.5 + u * 0.1, 0.75, 0.75 + v * 0.12, -0.5], head: [0, 0, -0.45 + u * 0.3] }, intro), GIVE, give), { armL: [0.3, 0.06, 0.95, 0.85], armR: [0.3, 0.06, 1.05, 0.85], head: [0, 0, mix(0, -1, says)] }, rest));
      mics[0].visible = !given; mics[1].visible = given;

      if (!dt || odd % 2) other.face(sits.lap, mix(-0.65, asker.x, asks), mix(-4.4, asker.z, asks), -0.12 * (1 - asks));
      pupils.forEach((who, i) => {
        if (dt && i && (i + odd) % 3) return;
        const down = hands.get(i), up = down ? ease(p, 0.25 + noise(i, 2) * 0.06, 0.31 + noise(i, 2) * 0.06) * (1 - ease(p, down, down + 0.06)) : 0, busy = !up && (who.sits === sits.write || who.sits === sits.type), near = SCREENS.maple[who.at.x < -1.4 ? 0 : who.at.x > 1.4 ? 2 : 1];
        let pose: Pose = between(who.sits, who.at.x < -1.4 ? sits.right : sits.hand, up);
        if (!i) pose = between(between(pose, TAKE, ease(p, 0.49, 0.525)), { ...sits.mic, armL: [0.5 + u * 0.08, 0.3, 1.1 + v * 0.14, 0] }, rest);
        const to = i ? asks * 0.92 : 0, host_ = i ? 0 : ease(p, 0.42, 0.48) * (1 - rest);
        who.face(pose, mix(mix(near, asker.x, to), at.x, host_), mix(mix(-4.4, asker.z, to), at.z, host_), busy && sin(time * 0.35 + i * 1.7) < 0.2 ? 0 : (busy ? -0.22 : -0.07) + sin(time * 1.1 + i) * 0.015);
      });
    },
  };
}

/* Each figure is one employee. They stand on the states they work in, which have
   their true shapes. The first ten are drawn in full and so are the people at the
   newest stores, who are nearest. The rest are seen from afar, in the same
   proportions but with far fewer sides: 600 of the kit's own crowd would be half a
   million triangles. */
/** Units to a degree, east and south of the middle of Colorado. */
const EAST = 0.995, SOUTH = 1.2, onMap = (lon: number, lat: number): Dot => [(lon + 105.55) * EAST, (39 - lat) * SOUTH];
/** Outlines in twentieths of a degree, from Natural Earth. */
const STATES = {
  Colorado: dots("OOrOrOrOrOO4P5O4,O,O+O,O", -109.05, 41), "New Mexico": dots("OOmOmOnOmOO.N-O.+O+OSJ,POF>O", -109.05, 37),
  Texas: dots("OOmOnOO)VKUPSJ]MVPSJTQTLSPQLRS\\JeT_GVOO0Y<LEOFJIPM>ISRJOPSJNQHHGCIGLTRFNKQTJHNMKINQLGLRKLIIQTKP@UDJM-[H[NY?_F`BZ<QGKHCIO;YEd6`EZsOsO", -103.05, 36.5),
};
/** Every Arc store, in twentieths of a unit and in the order that they appear: 17 by 2005, 30 by 2019 and 40 by the end of 2026. Those around Denver stand a little apart so that each one can be seen. The last three are Albuquerque, Rio Rancho and San Antonio. */
const STORES = range(40).map((i): Dot => { const at = [0, -6, 1, 5, 9, 4, 9, -5, 9, -15, 18, -6, 26, -14, 25, -24, -16, -15, -7, -6, 1, 13, -7, 13, -7, -24, 8, 14, 9, 23, 17, 23, 26, 22, 1, -33, 10, -33, 26, -33, -8, -34, 9, -25, 1, -25, -7, -14, -56, -5, 26, 13, 17, 13, -8, 3, 17, 5, -15, -24, 1, -15, -31, -15, 18, -25, 17, -16, 17, -33, 25, 4, 26, -5, -28, 92, -18, 90, 138, 228]; return [at[i * 2] / 20, at[i * 2 + 1] / 20]; });
const opened = [17, 30, 40];
/** Cloth around a body: all of it, or only the front. */
const sheath = (points: Dot[], color: Paint, sides = 6, wide = PI) => solid(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), sides, -wide, wide * 2).scale(1, 1, 0.8), color);
const apron = (on: number) => { const low = on === WHEELS ? 0.35 : 0.55, a = one(sheath([[0.2, low], [0.18, 0.75], [0.18, 0.95], [0.165, 0.95], [0.165, 0.75], [0.185, low]], NAVY, 5, 0.8), bit(0.15, 0.08, 0.012, GOLD, 0, low + 0.1, 0.15)); a.position.y = on * -0.05; return a; };
/** Things people carry in front of them, for someone 1.34 tall. */
const carried = {
  box: () => [bit(0.3, 0.24, 0.26, "#b98a52", 0, 0.76, 0.38), bit(0.06, 0.245, 0.265, CREAM, 0, 0.76, 0.38)],
  shirt: (color: string) => [bit(0.3, 0.42, 0.05, color, 0, 0.55, 0.42), bit(0.52, 0.13, 0.05, color, 0, 0.84, 0.42), bit(0.02, 0.08, 0.02, NAVY, 0, 0.97, 0.42)],
  pile: () => [CLAY, PAPER, TEAL].map((color, i) => bit(0.3 - i * 0.01, 0.09, 0.24, color, 0, 0.78 + i * 0.09, 0.38)),
  lamp: () => [peg(0.1, 0.12, 0.05, NAVY, 0, 0.82, 0.38, 6), bit(0.03, 0.26, 0.03, NAVY, 0, 0.86, 0.38), peg(0.09, 0.17, 0.2, HONEY, 0, 1.08, 0.38, 7)],
};
type Load = keyof typeof carried;

/* A work yard, in units for someone 1.34 tall. From the back: a truck to unload,
   a table to sort at, a rail to hang clothes on and a till. */
const HOLD: Pose = { armL: [0.72, 0.02, 0.98, 0.12], armR: [0.72, 0.02, 0.98, 0.12] }, SORT: Pose = { armL: [0.75, 0.05, 0.55, 0.3], armR: [0.6, 0.05, 0.75, 0.3], back: [0.1], head: [0.3] }, HANG: Pose = { armL: [1.75, 0.02, 0.2, 0.1], armR: [1.2, 0.1, 0.5, 0.2], head: [0.05] };
const yard: [x: number, z: number, faces: number, on: number, pose: Pose, load?: Load][] = [
  [-0.62, -2.6, -PI / 2, FOOT, HOLD, "box"], [-1.62, -2.6, PI / 2, FOOT, { armL: [1, 0.05, 0.5, 0.1], armR: [1, 0.05, 0.5, 0.1] }], [-2.1, -1.5, 0.5, FOOT, HOLD, "box"],
  [-0.75, -0.62, 0.1, FOOT, SORT], [0.35, -0.62, -0.1, FOOT, { ...SORT, head: [0.1] }], [-1.85, 0.1, PI / 2, WHEELS, { armL: [0.85, 0.05, 0.7, 0.2], armR: [0.7, 0.05, 1.1, 0.2] }],
  [1.6, 0.5, -0.9, FOOT, HOLD, "pile"], [-1.35, 1.62, 0.1, FOOT, HANG], [0.25, 2.15, -PI / 2, FOOT, { armL: [1.2, 0.02, 0.45, 0.1], armR: [1.2, 0.02, 0.45, 0.1] }, "shirt"], [1.45, 1.75, -0.05, FOOT, { ...SORT, head: [0.05] }],
];
const props = () => {
  const cloth = (x: number, z: number, y: number, n: number, k: number) => range(n).map((i) => turn(bit(0.36, 0.07, 0.28, TOPS[(i * 3 + k) % 8], x, y + i * 0.07, z), noise(i, k) * 0.5 - 0.25));
  const crate = (x: number, z: number, k: number) => [bit(0.55, 0.3, 0.42, "#b98a52", x, 0, z), ...range(4).map((i) => orb(0.13, TOPS[(i * 5 + k) % 8], x + (i % 2) * 0.24 - 0.12, 0.31, z + (i >> 1) * 0.16 - 0.08, 6))];
  return one(
    // The truck, open at its left end
    bit(2.1, 0.08, 1.24, NAVY, 0.25, 0.3, -2.6), bit(2.1, 0.06, 1.24, PAPER, 0.25, 1.86, -2.6), ...[-3.2, -2].map((z) => bit(2.1, 1.49, 0.05, PAPER, 0.25, 0.375, z)), bit(0.05, 1.49, 1.15, PAPER, 1.27, 0.375, -2.6), bit(2.1, 0.22, 0.02, TEAL, 0.25, 0.85, -1.965),
    box(0.78, 1.15, 1.15, TEAL, [1.71, 0.28, -2.6], 0.12), bit(0.45, 0.4, 1.17, DEEP, 1.78, 0.85, -2.6), ...[-0.4, 0.8, 1.75].flatMap((x) => [-3.1, -2.1].map((z) => disc(0.27, 0.2, DEEP, x, 0.27, z - 0.1))),
    ...[[0.1, -2.9], [0.6, -2.85], [0.2, -2.3], [0.8, -2.35]].flatMap(([x, z], i) => [bit(0.45, 0.4, 0.42, "#b98a52", x, 0.38, z), ...(i % 2 ? [bit(0.4, 0.35, 0.38, "#a67a45", x, 0.78, z)] : [])]),
    // The table
    bit(2.3, 0.06, 0.8, PAPER, -0.2, 0.6, 0.08), ...[-1.2, 0.8].map((x) => bit(0.07, 0.6, 0.6, NAVY, x, 0, 0.08)), ...cloth(-1.05, 0.12, 0.66, 5, 1), ...cloth(-0.2, 0.2, 0.66, 2, 3), ...cloth(0.65, 0.12, 0.66, 4, 6), turn(bit(0.34, 0.03, 0.4, CLAY, -0.62, 0.66, 0.05), 0.2), ...crate(-0.6, 0.85, 1), ...crate(0.35, 0.8, 4),
    // The rail
    ...[-2.4, -0.3].flatMap((x) => [bit(0.05, 1.22, 0.05, NAVY, x, 0, 2.2), bit(0.06, 0.05, 0.6, NAVY, x, 0, 2.2)]), bit(2.15, 0.05, 0.05, NAVY, -1.35, 1.2, 2.2), ...range(14).map((i) => { const long = 0.5 + noise(i) * 0.3; return bit(0.08, long, 0.4, TOPS[(i * 3) % 8], i * 0.14 - 2.24, 1.17 - long, 2.2); }),
    // The till
    bit(1.3, 0.66, 0.55, NAVY, 1.45, 0, 2.35), bit(1.4, 0.06, 0.65, PAPER, 1.45, 0.66, 2.35), bit(0.4, 0.14, 0.34, DEEP, 1.7, 0.72, 2.35), turn(bit(0.36, 0.26, 0.04, DEEP, 1.7, 0.84, 2.42), PI, 0.2), ...cloth(1.1, 2.35, 0.72, 2, 5),
  );
};
/** A figure of the kit with half its sides, for people who are neither near nor far. */
const plain = (i: number, on: number, pose: Pose, load?: Load) => {
  const coat = TOPS[(i * 3 + 1) % 8], skin = WOODS[(i * 3 + 2) % 5], { top, legs, skin: bare, hair, chair: wheels } = crowdShapes(on === WHEELS ? "ride" : "stand", { pose, hair: HAIR[i % 5] });
  const who = bunch(solid(top, coat), solid(legs, [DEEP, "#3f3a2c", "#6e8a93"][i % 3]), solid(bare, skin), solid(hair, ["#2a1a12", "#6b4426", DEEP][i % 3]));
  return bunch(on === WHEELS ? turn(bunch(who, solid(wheels!, NAVY)), -PI / 2) : who, apron(on), ...(load ? carried[load](GOLD) : []));
};

function* hiring(): Making {
  const H = 0.28, TOP = 0.3, NEW = 1.55, names = Object.keys(STATES) as (keyof typeof STATES)[];
  /* The land. A state that Arc hasn't reached yet lies low and has the color of the page. */
  const lie = <T extends THREE.Object3D>(o: T, y: number) => { o.position.y = y; return turn(o, 0, -PI / 2); };
  const bare = ["#ecd29a", "#cfae6c"].map(ink), tones = [["#f8edd2", TEAL], ["#f6d3ab", CLAY], ["#fbefc9", GOLD]].map((pair) => pair.map(ink)), skins = tones.map((pair) => pair.map(() => paint(WHITE)));
  const lands = yield* each(names, (name, k) => {
    const points = STATES[name].map(([lon, lat]) => onMap(lon, lat)), mid = [0, 1].map((d) => points.reduce((sum, at) => sum + at[d], 0) / points.length);
    // A hair apart, so two states never share an edge.
    const outline = polygon(points.map(([x, z]): Dot => [mix(mid[0], x, 0.993), -mix(mid[1], z, 0.993)]));
    return bunch(flat(lie(cut(outline, 0.08, skins[k][0], [0, 0, 0], 0), TOP - 0.04)), lie(cut(outline, 0.22, skins[k][1], [0, 0, 0], 0), TOP - 0.19));
  });
  yield;
  // Names lie on the land, as on a map.
  const LABELS = [[-1.05, 1.98, 0.56], [-0.9, 7.9, 0.66], [5.3, 6.6, 1.15]], words = names.map((name, k) => {
    const board = sign(name, 1, NAVY, WHITE), w = (board.geometry as THREE.BoxGeometry).parameters.width, [x, z, h] = LABELS[k], own = paint(WHITE, { map: ((board.material as THREE.Material[])[4] as THREE.MeshLambertMaterial).map });
    lands[k].add(flat(turn(solid(new THREE.PlaneGeometry(w * h, h), own, [x, TOP + 0.006, z]), 0, -PI / 2)));
    skins[k].push(own);
    return w * h;
  });
  yield;
  // The mountains west of Denver and into New Mexico, mesas in the desert and oaks in Texas
  const PEAKS = [[-1.1, -1.55], [-1.5, -1.25], [-1.05, -0.8], [-1.35, -0.3], [-0.95, 0.2], [-1.5, 0.6], [-0.75, 0.85], [0, 3.1], [-0.28, 3.65], [0.12, 4]];
  const [near, far] = [PEAKS.slice(0, 7), PEAKS.slice(7)].map((list) => { const m = flock(list.length, peg(0, 0.3, 0.6, GREEN, 0, 0, 0, 6), peg(0, 0.14, 0.28, CREAM, 0, 0.34, 0, 6)); m.place((o, i) => set(o, list[i][0], TOP - 0.01, list[i][1], 0.75 + noise(i, 3) * 0.35, i * 1.3)); return m; });
  const oaks = flock(20, peg(0.04, 0.05, 0.2, "#5b4027", 0, 0, 0, 5), squash(orb(0.2, "#5f8f63", 0, 0.32, 0, 6), 1, 0.85), orb(0.13, GREEN, 0.12, 0.24, 0.06, 5));
  oaks.place((o, i) => set(o, 7.7 + (i % 4) * 0.95 + noise(i, 2) * 0.6, TOP, 6.5 + (i >> 2) * 0.92 + noise(i, 5) * 0.5, 0.8 + noise(i) * 0.7, i));
  const MESAS = [[-2.7, 5.3, 1], [-2.85, 6.4, 0.7], [1.75, 7.9, 0.8], [1.5, 9.1, 0.75], [2.5, 10.1, 1], [3.1, 9.1, 0.65]], mesas = flock(6, peg(0.3, 0.42, 0.24, "#c98d62", 0, 0, 0, 7), peg(0.31, 0.31, 0.05, "#e3b184", 0, 0.24, 0, 7));
  mesas.place((o, i) => set(o, MESAS[i][0], TOP - 0.01, MESAS[i][1], MESAS[i][2], i * 2.1));
  yield;
  // Every store has the same front, and its sign says Arc.
  const ink3 = (x: number, y: number, w: number, h: number, tip = 0) => turn(bit(w, h, 0.006, NAVY, x, y, 0.127), 0, 0, tip);
  const shops = flat(flock(40, bit(0.3, 0.4, 0.24, PAPER), bit(0.32, 0.03, 0.26, TEAL, 0, 0.4), bit(0.25, 0.1, 0.02, GOLD, 0, 0.42, 0.115), bit(0.07, 0.19, 0.02, NAVY, 0.08, 0, 0.115), bit(0.14, 0.13, 0.02, LIGHT, -0.05, 0.07, 0.115), ...range(4).map((i) => turn(bit(0.07, 0.012, 0.1, i % 2 ? PAPER : TEAL, i * 0.0725 - 0.109, 0.24, 0.155), 0, 0.5)),
    ink3(-0.075, 0.437, 0.013, 0.066, -0.35), ink3(-0.029, 0.437, 0.013, 0.066, 0.35), ink3(-0.052, 0.455, 0.028, 0.01), ink3(0.004, 0.437, 0.013, 0.046), ink3(0.018, 0.472, 0.022, 0.012), ink3(0.046, 0.44, 0.013, 0.042), ink3(0.062, 0.437, 0.03, 0.012), ink3(0.062, 0.472, 0.03, 0.012)));
  yield;

  // The first ten at work. The newest stores get a yard of the same kind.
  const kit = props(), YARDS = [[2.5, 0.1], [0.75, 5.7], [5.6, 9.4]], yards = YARDS.map(([x, z], k) => size(group([x, TOP, z], k ? kit.clone() : kit), H * (k ? NEW : 1)));
  const { all, act } = yield* company(yard.map(([x, z, a, on, pose]): Cast => [x, z, a, on, pose]), 1, 0, 0);
  yard.forEach(([, , , on, , load], i) => { all[i].children[0].add(size(one(apron(on), ...(load ? carried[load](i % 2 ? GOLD : CLAY) : [])), on === WHEELS ? 0.9 : 1)); });
  // The first of them stands in the truck.
  all[0].position.y = 0.38;
  yards[0].add(...all);
  yield;
  const crew = yield* each(yard, ([, , , on, pose, load], i) => flat(many(form(fuse(plain(i, on, pose, load))), 2, WHITE)));

  /* Everyone else. The eleventh of twelve kinds of people rolls, and the few of the last have a cane. */
  const LOADS: (Load | undefined)[] = ["box", "shirt", "pile", undefined, "lamp", undefined, "shirt", "pile", undefined, undefined, "pile", undefined];
  const kinds = range(570).map((i) => Math.min(11, Math.floor(noise(i, 3) * 11.2)));
  const mobs = yield* each(LOADS, (load, k) => {
    const on = k === 10, hair = [DEEP, "#3b2416", "#6b4426", "#d9cdbb"][k % 4], cloth = [SLATE, DEEP, OLIVE][k % 3];
    const m = flock(kinds.filter((v) => v === k).length, group([0, on ? -0.115 : 0, 0], sheath([[0.15, 0.5], [0.17, 0.9], [0.1, 1.03], [0.04, 1.1]], TOPS[k % 8]), bit(0.24, 0.45, 0.02, NAVY, 0, 0.42, 0.14),
      squash(orb(0.155, WOODS[k % 5], 0, 1.215, 0, 5), 1, 1.08), squash(orb(0.17, hair, 0, 1.27, -0.04, 5), 1, 0.9), ...(k % 3 ? [] : [peg(0.16, 0.17, 0.25, hair, 0, 1, -0.05, 6)]), ...(load ? carried[load](TOPS[(k * 3 + 2) % 8]) : [])),
      ...(on ? [bit(0.3, 0.15, 0.4, cloth, 0, 0.4, 0.2), bit(0.25, 0.35, 0.15, cloth, 0, 0.1, 0.35), bit(0.4, 0.45, 0.05, NAVY, 0, 0.4, -0.2), ...[-0.27, 0.23].flatMap((x) => [turn(peg(0.3, 0.3, 0.04, DEEP, x + 0.04, 0.3, 0, 10), 0, 0, PI / 2), turn(peg(0.2, 0.2, 0.05, "#7d97a3", x + 0.045, 0.3, 0, 8), 0, 0, PI / 2)])]
        : [-0.08, 0.08].map((x) => bit(0.1, 0.55, 0.15, cloth, x))), ...(k > 10 ? [turn(bit(0.04, 0.95, 0.04, PAPER, -0.2, 0, 0.3), 0, -0.3)] : []));
    return flat(m);
  });
  yield;
  // Arms turn at the shoulder. A simple post inside each body and a block in each store throw the shadows, for a tenth of the work.
  const arms = flat(many(form(one(...[-0.17, 0.17].map((x) => turn(bit(0.08, 0.46, 0.08, WHITE, x), 0, 0, PI + x)))), 570, (i) => TOPS[kinds[i] % 8]));
  const posts = many(new THREE.CylinderGeometry(0.1, 0.13, 1.25, 5, 1, true).translate(0, 0.625, 0), 600, NAVY), blocks = many(boxShape(0.28, 0.41, 0.22), 40, NAVY);

  const within = (at: Dot, [x, z]: number[], w: number, d: number) => Math.abs(at[0] - x) < w && Math.abs(at[1] - z) < d, off = (at: Dot, [x, z]: number[]) => Math.hypot(at[0] - x, at[1] - z);
  const taken = (at: Dot) => STORES.some((s, i) => within(at, s, i > 36 ? 0.4 : 0.21, i > 36 ? 0.36 : 0.19)) || YARDS.some((y, k) => within(at, y, k ? 1.2 : 0.86, k ? 1.5 : 1.04)) || LABELS.some((l, k) => within(at, [l[0], l[1] + 0.15], words[k] / 2, 0.44)) || PEAKS.some((peak) => off(at, peak) < 0.24) || MESAS.some((mesa) => off(at, mesa) < 0.5);
  /** Spreads people evenly over a piece of land, clear of what stands there. Any number of the first ones is spread evenly too. */
  const spread = (n: number, [left, back, wide, deep]: number[], gap: number) => {
    const deeper = gap * 0.87, across = Math.round(wide / gap), spots = range(Math.floor(deep / deeper) * across).map((i): Dot => { const row = Math.floor(i / across); return [left + ((i % across) + (row % 2) / 2 + noise(i, 13) * 0.4) * gap, back + (row + noise(i, 14) * 0.4) * deeper]; }).filter((at) => !taken(at));
    return spots.map((at, i) => ({ at, order: (i * 0.618034) % 1 })).sort((a, b) => a.order - b.order).slice(0, n).map(({ at }) => at);
  };
  yield;
  const colorado = spread(545, [-3.38, -2.3, 6.7, 4.6], 0.2);
  yield;
  const others = [...spread(20, [-2.7, 3.7, 2.6, 3], 0.4), ...spread(5, [6.1, 10.8, 2, 1.7], 0.5)];
  /* People walk out of the nearest door in Colorado to where they work. Those who
     work in another state set out from Colorado Springs and Pueblo. */
  type One = { mesh: THREE.InstancedMesh; slot: number; born: number; k: number; from: Dot; by: Dot; to: Dot; face: number; tall: number; grown: number; late: number; long: number };
  const seen = LOADS.map(() => 0), go = (n: number, to: Dot, more: Pick<One, "mesh" | "slot" | "k" | "face" | "tall">): One => {
    const away = to[1] > 2.4, born = n < 300 ? 1 : 2, from = away ? STORES[14 + (n % 3)] : STORES.slice(0, born > 1 ? 37 : 30).reduce((a, b) => (off(to, b) < off(to, a) ? b : a));
    return { ...more, born, from, by: away ? (to[0] > 3 ? [1.6, 5.4] : [0.4, 3]) : [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.15], to, grown: away ? NEW : 1, late: away ? 0.1 + noise(n, 2) * 0.25 : noise(n, 2) * 0.5 + 0.1, long: away ? 0.65 : 0.4 };
  };
  const crowd = [
    ...[...colorado, ...others].map((to, i) => go(i + 10, to, { mesh: mobs[kinds[i]], slot: seen[kinds[i]]++, k: kinds[i], face: (noise(i, 11) - 0.5) * 1.6, tall: H * (0.92 + noise(i, 7) * 0.16) })),
    ...crew.flatMap((mesh, i) => [0, 1].map((slot) => { const [x, z, face] = yard[i], [a, b] = YARDS[slot + 1], s = H * NEW; return go(580 + i * 2 + slot, [a + x * s, b + z * s], { mesh, slot, k: -1, face, tall: H }); })),
  ];
  yield;

  // Writes straight into the list of places. There are too many people for anything slower.
  const put = (o: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turned: number, s: number, up = 0) => {
    const c = cos(turned) * s, k = sin(turned) * s, cu = cos(up), su = sin(up);
    o.instanceMatrix.array.set([c, 0, -k, 0, k * su, cu * s, c * su, 0, k * cu, -su * s, c * cu, 0, x, y, z, 1], i * 16);
    o.instanceMatrix.needsUpdate = true;
  };
  // Close on the first ten, then all of Colorado, then three states
  const SHOTS = [[0.2, 0.2, 13.2, 0.7, 1.4], [0.1, 0.25, 14.2, 0.86, 1.2], [4.3, 7.3, 32, 0.88, 1]], view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  let now = 0, was = -1;
  return {
    root: bunch(...lands.map((l, k) => enter(l, "ground", k * 0.1)), enter(near, "stands", 0.15), far, oaks, mesas, enter(bunch(shops, blocks), "whole", 0.1), ...yards.map((y) => enter(y, "stands", 0.2)), enter(bunch(...mobs, ...crew, arms, posts), "whole")),
    views: [view, view], alive: true,
    update({ p, time, dt, pick }) {
      // The team takes its time to walk in. A still picture has no time, so everyone is there.
      now = time ? now + clamp(pick - now, -dt / 0.8, dt / (now < 1 ? 1.4 : 2.4)) : pick;
      const clock = [1, clamp(now), clamp(now - 1)], moved = now !== was, first = ease(clock[1], 0, 0.8), last = ease(clock[2], 0, 0.6), [x, z, back, high, grand] = range(5).map((i) => mix(mix(SHOTS[0][i], SHOTS[1][i], first), SHOTS[2][i], last));
      was = now;
      const a = (p - 0.5) * 0.3 + 0.06;
      view.at[0] = x; view.at[2] = z; view.at[1] = 0.3;
      view.eye[0] = x + sin(a) * cos(high) * back; view.eye[1] = sin(high) * back; view.eye[2] = z + cos(a) * cos(high) * back;

      const up = ease(clock[2], 0, 0.16);
      if (moved) {
        [far, oaks, mesas].forEach((m) => { m.visible = up > 0.01; m.position.y = (up - 1) * 0.6; });
        lands.forEach((l, k) => { const t = k ? up : 1; l.visible = t > 0.01; l.position.y = (t - 1) * 0.17; skins[k].forEach((m, i) => m.color.lerpColors(bare[i % 2], tones[k][i % 2], t)); });
        [shops, blocks].forEach((m) => m.place((o, i) => { const born = opened.findIndex((n) => i < n), t = born ? spring(clock[born], 0.06 + noise(i, 9) * 0.08, 0.3) : 1, s = i > 36 ? NEW * 1.1 : mix(1, grand, 0.65); set(o, STORES[i][0], TOP, STORES[i][1], s * Math.min(1, t * 3)); o.scale.y = s * t + 1e-5; }));
        yards.forEach((y, k) => { const t = k ? spring(clock[2], 0.14, 0.3) : 1, s = H * (k ? NEW : grand); y.visible = t > 0.01; y.scale.set(s, s * t + 1e-5, s); });
        [...mobs, ...crew, arms, posts].forEach((m) => { m.count = 0; });
      }
      crowd.forEach((o, i) => {
        const t = clamp((clock[o.born] - o.late) / o.long);
        const { mesh, slot, k, from, by, to } = o;
        // Those still to come take up no room.
        if (!t) { if (moved) { put(mesh, slot, 0, 0, 0, 0, 1e-5); put(posts, i, 0, 0, 0, 0, 1e-5); if (k >= 0) put(arms, i, 0, 0, 0, 0, 1e-5); } return; }
        const u = 1 - t, walk = t < 1 ? 1 : 0, far = off(to, from), s = o.tall * mix(grand, o.grown, o.grown > 1 ? ease(t, 0, 0.3) : 0);
        if (moved) { mesh.count = Math.max(mesh.count, slot + 1); posts.count = i + 1; if (k >= 0) arms.count = i + 1; }
        const px = u * u * from[0] + 2 * u * t * by[0] + t * t * to[0], pz = u * u * from[1] + 2 * u * t * by[1] + t * t * to[1];
        const y = TOP + walk * Math.abs(sin(t * far * 9)) * 0.035, face = walk ? mix(Math.atan2(u * (by[0] - from[0]) + t * (to[0] - by[0]), u * (by[1] - from[1]) + t * (to[1] - by[1])), o.face, ease(t, 0.8, 1)) : o.face;
        if (moved) { put(mesh, slot, px, y, pz, face, s); put(posts, i, px, y, pz, face, s); }
        if (k < 0) return;
        // Full hands stay still. Empty ones swing on the way and then fold and sort.
        const reach = LOADS[k] ? -1.3 : walk ? sin(t * far * 9) * 0.6 : -0.3 - sin(time * 1.8 + i) * 0.2;
        put(arms, i, px, y + (k === 10 ? 0.87 : 0.985) * s, pz, face, s, reach);
      });
      // From so far away, the first ten do with the shadow of a post too.
      if (last === 1 && moved) { posts.count = 600; yard.forEach(([x, z], i) => put(posts, 590 + i, YARDS[0][0] + x * H, TOP, YARDS[0][1] + z * H, 0, H)); }
      if (moved) all.forEach((o) => o.traverse((part) => { part.castShadow = last < 1; }));
      // The ten work on, and now and then one of them looks up at us.
      yard.forEach(([x, z, faces, , pose], i) => {
        const beat = sin(time * 1.6 + i * 1.7), rest = i > 2 && i !== 6 && i !== 8, seen = hop((p - 0.3 - ((i * 7) % 10) * 0.035) / 0.16), arm = (v: number[] = [], d: number) => (rest ? [v[0] + d * 0.14, v[1], v[2] - d * 0.18, v[3]] : v);
        act(i, { ...pose, armL: arm(pose.armL, beat), armR: arm(pose.armR, -beat), head: [mix(pose.head?.[0] ?? 0.05, -0.12, seen)] }, mix(x + sin(faces) * 3, x, seen), mix(z + cos(faces) * 3, 14, seen), sin(time * 0.7 + i) * 0.03);
      });
      return moved;
    },
  };
}

/** A bent rod. With `round` at 0 it turns sharp corners. Rings sit at even steps between the joints, which is far quicker to work out than even distances. */
const tube = (joints: number[][], r: number, sides: number, round = 0.5) => {
  const path = new THREE.CatmullRomCurve3(joints.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), false, "catmullrom", round);
  return new THREE.TubeGeometry(Object.assign(path, { getPointAt: path.getPoint, getTangentAt: path.getTangent }), joints.length * 4 - 4, r, sides);
};
/** A poster: one drawing on one flat sheet. `draw` works in units from the top left corner. */
const poster = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, back: string = PAPER) => {
  const { map } = (sheet(w, h, draw, [0, 0, 0], back).material as THREE.MeshLambertMaterial[])[4];
  return flat(solid(new THREE.PlaneGeometry(w, h), paint(WHITE, { map })));
};
const line = (c: CanvasRenderingContext2D, color: string, w: number, ...joints: Dot[]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); joints.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const spot = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number, tall = r) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, tall, 0, 0, PI * 2); c.fill(); };
const word = (c: CanvasRenderingContext2D, text: string, x: number, y: number, h: number, align: CanvasTextAlign = "left") => { c.fillStyle = NAVY; c.textAlign = align; c.font = `500 ${h}px ClubSans, Arial, sans-serif`; c.fillText(text, x, y); };
/** Head and shoulders of someone on a poster. */
const bust = (c: CanvasRenderingContext2D, coat: string, skin: string) => {
  c.fillStyle = coat; c.beginPath(); c.roundRect(-0.36, 1.18, 0.72, 0.62, [0.24, 0.24, 0, 0]); c.fill();
  spot(c, "#3b2416", 0, 0.8, 0.255, 0.28); spot(c, skin, 0, 0.86, 0.215, 0.25); line(c, skin, 0.13, [0, 1.05], [0, 1.2]);
  for (const s of [-1, 1]) spot(c, NAVY, s * 0.075, 0.86, 0.022);
  c.lineCap = "round"; line(c, "#3b2416", 0.02, [-0.06, 0.98], [0, 1], [0.06, 0.98]);
};
/** Someone on a sign language card, with one arm and a flat hand. The arrow shows where the hand goes. */
const signer = (c: CanvasRenderingContext2D, x: number, coat: string, skin: string, arm: Dot[], tip: Dot, way: Dot[]) => {
  c.save(); c.translate(x, 0); bust(c, coat, skin);
  line(c, PAPER, 0.19, ...arm); line(c, coat, 0.15, ...arm);
  const hand = arm[arm.length - 1];
  line(c, "#7a4a2a", 0.115, hand, tip); line(c, skin, 0.09, hand, tip);
  const end = way[way.length - 1], from = way[way.length - 2], b = Math.atan2(end[1] - from[1], end[0] - from[0]);
  line(c, CLAY, 0.05, ...way); for (const s of [-2.5, 2.5]) line(c, CLAY, 0.05, end, [end[0] + cos(b + s) * 0.13, end[1] + sin(b + s) * 0.13]);
  c.restore();
};

/* A class in the back room of a store. The people stay, and each subject brings
   its own poster, its own things on the table and its own way of taking part. */
function* classes(): Making {
  const H = 1.5, TOP = 0.86, WALL = -4, [W, D] = [3.9, 2.35], LAMPS = [-3, 1.38];
  // What hangs at the front: a budget, a bus route, a portrait and three signs
  const posters = yield* each([
    () => poster(W, D, (c) => {
      word(c, "My budget", 0.3, 0.5, 0.34);
      [["Rent", CLAY, 1.9], ["Food", GOLD, 1.25], ["Bus", TEAL, 0.5], ["Savings", PINE, 0.85]].forEach(([name, color, long], i) => {
        const y = 0.95 + i * 0.36;
        word(c, name as string, 0.3, y, 0.21); line(c, "#e4dcc8", 0.17, [1.35, y - 0.07], [3.5, y - 0.07]); line(c, color as string, 0.17, [1.35, y - 0.07], [1.35 + (long as number), y - 0.07]);
      });
    }),
    () => poster(W, D, (c) => {
      c.lineCap = "butt"; line(c, "#bfe0e6", 0.3, [0, 1.95], [1.2, 1.8], [2.4, 2.1], [W, 1.9]);
      for (const x of [0.45, 1.05, 1.65, 2.25, 2.85, 3.45]) line(c, "#ddd5c2", 0.07, [x, 0.65], [x, D]);
      for (const y of [0.85, 1.25, 1.65, 2.15]) line(c, "#ddd5c2", 0.07, [0, y], [W, y]);
      c.lineCap = "round"; line(c, GOLD, 0.11, [0.45, 1.65], [1.65, 1.65], [1.65, 1.25], [2.85, 1.25], [2.85, 0.98]);
      for (const [x, y] of [[0.45, 1.65], [1.05, 1.65], [1.65, 1.25], [2.25, 1.25], [2.85, 0.98]]) { spot(c, NAVY, x, y, 0.09); spot(c, PAPER, x, y, 0.05); }
      word(c, "Bus 15 to work", 0.3, 0.46, 0.32); word(c, "Home", 0.45, 1.98, 0.2, "center"); word(c, "Work", 3.02, 1.05, 0.2);
    }),
    () => poster(W, D, (c) => {
      // A face in the viewfinder, with light from a window
      word(c, "Portraits", 0.3, 0.5, 0.34); c.fillStyle = "#cfe5df"; c.fillRect(1.05, 0.72, 2.3, 1.4); c.fillStyle = LIGHT; c.fillRect(2.72, 0.85, 0.42, 0.62); line(c, PAPER, 0.04, [2.93, 0.85], [2.93, 1.47]); line(c, PAPER, 0.04, [2.72, 1.16], [3.14, 1.16]);
      c.save(); c.translate(1.95, 0.05); c.scale(1.15, 1.15); bust(c, CLAY, WOODS[2]); c.restore();
      for (const [x, y, u, v] of [[0.9, 0.62, 1, 1], [3.5, 0.62, -1, 1], [0.9, 2.2, 1, -1], [3.5, 2.2, -1, -1]]) line(c, NAVY, 0.05, [x + u * 0.3, y], [x, y], [x, y + v * 0.3]);
    }),
    () => poster(W, D, (c) => {
      signer(c, 0.8, TEAL, WOODS[1], [[-0.27, 1.32], [-0.5, 1.62], [-0.38, 1.05]], [-0.2, 0.72], [[-0.38, 0.6], [-0.46, 0.44], [-0.6, 0.36]]);
      signer(c, 2, CLAY, WOODS[3], [[-0.27, 1.32], [-0.46, 1.66], [-0.14, 1.36]], [-0.02, 1.12], [[0.12, 1.2], [0.24, 1.4], [0.27, 1.62]]);
      // The hand for “I love you”: thumb, index and little finger out
      c.translate(3.22, 1.12);
      for (const l of ["<AMZLYL]QTSMQCQRSOQLPSSOQLP_RSRLO=QIWUUOPKGGFFLJ", ">ZOHRMQQPV", "EZOHRMQQPV", "LQILMF"]) { const at = dots(l, 0, 0, 0.026); c.strokeStyle = NAVY; c.lineWidth = 0.035; c.beginPath(); at.forEach(([x, y], i) => { const [u, v] = at[Math.min(i + 1, at.length - 1)]; c.quadraticCurveTo(x, -y, (x + u) / 2, -(y + v) / 2); }); c.stroke(); }
      c.translate(-3.22, -1.12);
      ["Hello", "Thank you", "I love you"].forEach((text, i) => word(c, text, [0.8, 2, 3.2][i], 2.12, 0.21, "center"));
    }),
  ], (make) => make());
  yield;
  const names = [poster(2.3, 0.4, (c) => word(c, "Arc University", 1.15, 0.29, 0.27, "center"), "#f3e6c8"), poster(0.95, 0.3, (c) => word(c, "Store", 0.475, 0.215, 0.2, "center"))];
  names[0].position.set(-0.9, 4.33, WALL + 0.02); names[1].position.set(-3.85, 3.3, WALL + 0.09);
  yield;

  /* The room. A door leads to the shop and a window looks out on the bus stop. */
  const CREAMY = "#f3e6c8", LOW = "#7fb5ac", wall = (x: number, w: number, low: number, high: number) => [
    ...(low < 1 ? [bit(w, 1.05, 0.16, LOW, x, 0, WALL - 0.08), bit(w, 0.07, 0.2, PAPER, x, 1.05, WALL - 0.07)] : []), bit(w, high - Math.max(low, 1.12), 0.16, CREAMY, x, Math.max(low, 1.12), WALL - 0.08)];
  const shell = still(
    ...wall(-4.57, 0.26, 0, 4.7), ...wall(-0.78, 4.84, 0, 4.7), ...wall(4.22, 0.26, 0, 4.7), bit(1.24, 1.5, 0.16, CREAMY, -3.82, 3.2, WALL - 0.08), bit(2.45, 1.35, 0.16, CREAMY, 2.865, 3.35, WALL - 0.08), bit(2.45, 1.05, 0.16, LOW, 2.865, 0, WALL - 0.08), bit(2.45, 0.07, 0.16, CREAMY, 2.865, 1.05, WALL - 0.08), bit(9.15, 0.12, 0.3, NAVY, -0.17, 4.7, WALL - 0.08),
    // The frame that the posters hang in
    bit(W + 0.24, D + 0.24, 0.02, NAVY, -0.9, 1.6, WALL), bit(W + 0.24, 0.14, 0.2, HONEY, -0.9, 1.72 + D, WALL + 0.08), bit(W + 0.24, 0.05, 0.16, HONEY, -0.9, 1.6, WALL + 0.06),
    // Around the door and the window
    ...[-4.42, -3.22].map((x) => bit(0.1, 3.2, 0.26, HONEY, x, 0, WALL - 0.05)), bit(1.3, 0.1, 0.26, HONEY, -3.82, 3.15, WALL - 0.05),
    ...[1.66, 2.86, 4.06].map((x) => bit(0.09, 2.2, 0.24, PAPER, x, 1.15, WALL - 0.05)), ...[1.1, 3.32].map((y) => bit(2.62, 0.1, 0.34, PAPER, 2.86, y, WALL)),
    // The wall at the side, with a counter for coffee and hooks for coats
    bit(0.16, 1.05, 5.6, LOW, -4.78, 0, -1.35), bit(0.2, 0.07, 5.6, PAPER, -4.77, 1.05, -1.35), bit(0.16, 3.58, 5.6, CREAMY, -4.78, 1.12, -1.35), bit(0.3, 0.12, 5.7, NAVY, -4.78, 4.7, -1.35),
    // The side of the building, seen through the window
    bit(0.16, 4.3, 2.6, "#c08a6c", 4.27, 0, WALL - 1.45),
  );
  yield;
  const dry = (z: number, color: string, long: number) => [bit(0.05, 0.06, 0.16, NAVY, -4.62, 2.5, z), bit(0.16, long, 0.42, color, -4.56, 2.5 - long, z), bit(0.13, long * 0.62, 0.62, color, -4.6, 2.46 - long * 0.62, z)];
  const things = still(
    bit(0.75, 0.95, 2.6, BLUE, -4.3, 0, -2.2), bit(0.82, 0.07, 2.7, PAPER, -4.28, 0.95, -2.2), ...range(4).map((i) => bit(0.02, 0.72, 0.56, "#3b8a96", -3.92, 0.12, i * 0.63 - 3.14)), ...range(4).map((i) => bit(0.03, 0.03, 0.2, GOLD, -3.9, 0.74, i * 0.63 - 3.14)),
    // Coffee, a microwave, mugs and a shelf of plants and books
    bit(0.42, 0.62, 0.36, DEEP, -4.4, 1.02, -3.2), bit(0.2, 0.26, 0.28, "#7a4a2a", -4.12, 1.06, -3.2), bit(0.5, 0.42, 0.75, NAVY, -4.38, 1.02, -2.45), bit(0.02, 0.28, 0.46, TEAL, -4.12, 1.09, -2.52), ...range(4).map((i) => peg(0.075, 0.065, 0.14, TOPS[i * 2], -4.2 + (i % 2) * 0.12, 1.02, -1.75 + i * 0.2)),
    bit(0.36, 0.06, 2.4, HONEY, -4.52, 2.75, -2.2), ...range(9).map((i) => bit(0.24, 0.34 + noise(i) * 0.14, 0.09, TOPS[(i * 3) % 8], -4.52, 2.81, i * 0.1 - 3.2)), peg(0.15, 0.11, 0.2, CLAY, -4.5, 2.81, -1.35), ...range(5).map((i) => turn(bit(0.05, 0.42, 0.12, GREEN, -4.5, 2.98, -1.35), i * 1.26, 0.55)), ...range(3).map((i) => peg(0.08, 0.07, 0.15, TOPS[i * 3], -4.5, 2.81, -2 + i * 0.2)),
    bit(0.06, 0.12, 2, HONEY, -4.67, 2.5, 0.35), ...dry(-0.4, NAVY, 1.15), ...dry(0.25, CLAY, 1.3), ...dry(0.9, GOLD, 1.2),
    // The shop beyond the door
    bit(2.2, 3.4, 0.05, CREAM, -4.1, 0, WALL - 0.68), bit(2.2, 0.05, 0.6, HONEY, -4.1, 0, WALL - 0.4), bit(1.1, 0.05, 0.05, NAVY, -3.82, 1.75, WALL - 0.45), ...range(8).map((i) => { const long = 0.7 + noise(i, 4) * 0.35; return bit(0.1, long, 0.4, TOPS[(i * 5) % 8], i * 0.14 - 4.31, 1.72 - long, WALL - 0.45); }), bit(1.1, 0.05, 0.3, PAPER, -3.82, 2.15, WALL - 0.55), ...range(5).map((i) => peg(0.05 + noise(i) * 0.05, 0.1, 0.28, TOPS[(i * 3) % 8], i * 0.22 - 4.26, 2.2, WALL - 0.55, 7)),
    // A clock, a tall plant and the lamps
    ...[[0.27, 0.06, NAVY], [0.22, 0.07, PAPER]].map(([w, h, color]) => turn(peg(w as number, w as number, h as number, color as string, -4.2, 4.12, WALL + 0.01, 24), 0, PI / 2)), bit(0.03, 0.16, 0.02, NAVY, -4.2, 4.12, WALL + 0.08), turn(bit(0.03, 0.12, 0.02, NAVY, -4.2, 4.12, WALL + 0.08), 0, 0, -1.9),
    peg(0.3, 0.22, 0.45, CLAY, 3.85, 0, -3.4, 18), ...range(11).map((i) => turn(bunch(turn(bit(0.13, 0.55 + noise(i) * 0.35, 0.025, i % 2 ? GREEN : PINE, 0, 0, 0.06), 0, 0.25 + noise(i, 3) * 0.6)), i * 2.4)).map((leaf) => { leaf.position.set(3.85, 0.42, -3.4); return leaf; }),
    ...LAMPS.flatMap((x) => [bit(0.03, 0.55, 0.03, NAVY, x, 4.3, -2.2), peg(0.1, 0.36, 0.26, GOLD, x, 4.05, -2.2, 20)]),
  );
  const bulbs = LAMPS.map((x) => glow(0.7, [x, 4, -2.2], LIGHT, 0.5));
  yield;
  const table = one(box(3.5, 0.09, 1.5, HONEY, [-0.7, TOP - 0.09, 0.35]), ...[-1.5, 1.5].flatMap((x) => [-0.55, 0.55].map((z) => bit(0.1, TOP - 0.09, 0.1, NAVY, x - 0.7, 0, z + 0.35))), ...[[-2.15, -0.12, 0], [0.75, 0.75, 5]].map(([x, z, k]) => peg(0.085, 0.07, 0.17, TOPS[k], x, TOP, z)));
  const floor = still(bit(9.25, 0.15, 6.9, NAVY, -0.17, -0.16, -0.7), ...range(13).map((i) => bit(9.15, 0.03, 0.5, i % 2 ? "#c69b63" : "#bd9059", -0.17, -0.02, i * 0.52 - 3.84)), squash(peg(2.9, 2.9, 0.025, "#2f6f7d", -0.7, 0.005, 0.3, 48), 1, 1, 0.75), squash(peg(2.7, 2.7, 0.03, "#3d8390", -0.7, 0.005, 0.3, 48), 1, 1, 0.73));
  floor.userData.first = true;
  yield;

  // Outside, the bus comes to its stop. It waits behind the wall until then.
  const street = still(bit(4.2, 0.1, 2.5, SLATE, 2.1, -0.1, WALL - 1.45), bit(4.2, 4.2, 0.05, "#bfe3ec", 2.1, 0, WALL - 2.6), ...[0.6, 1.7, 2.6, 3.4].flatMap((x, i) => [bit(0.1, 1.2, 0.1, "#7a5a3a", x, 0, WALL - 2.35), orb(0.45 + noise(i) * 0.15, i % 2 ? GREEN : "#7fb58c", x, 1.75, WALL - 2.3, 8)]), bit(0.06, 2.7, 0.06, NAVY, 3.7, 0, WALL - 0.35), bit(0.4, 0.4, 0.05, TEAL, 3.7, 2.4, WALL - 0.33), bit(0.24, 0.16, 0.02, PAPER, 3.7, 2.52, WALL - 0.3));
  const route = poster(1.05, 0.26, (c) => word(c, "15 City Center", 0.525, 0.185, 0.145, "center"), HONEY);
  route.position.set(-0.02, 2.79, 0.57);
  const bus = group([0, 0, WALL - 1.35], still(box(4, 1.35, 1.1, GOLD, [0, 0.35, 0], 0.1), box(4, 1.35, 1.1, PAPER, [0, 1.6, 0], 0.1), bit(3.6, 0.8, 0.03, NAVY, 0.05, 1.78, 0.54), ...range(5).map((i) => bit(0.62, 0.7, 0.03, "#a9d8e2", i * 0.72 - 1.4, 1.83, 0.55)), bit(0.75, 1.95, 0.03, NAVY, 0.76, 0.5, 0.56), ...[0.58, 0.94].map((x) => bit(0.3, 1.8, 0.03, "#a9d8e2", x, 0.57, 0.57)), ...[-1.25, 1.5].map((x) => disc(0.36, 0.2, DEEP, x, 0.36, 0.42))), route);
  yield;

  // What each subject puts on the table
  const lay = (x: number, z: number, w: number, d: number, color: string, tip = 0, h = 0.015) => turn(bit(w, h, d, color, x, TOP, z), tip);
  const price = poster(0.3, 0.2, (c) => word(c, "$6", 0.15, 0.155, 0.17, "center")); price.position.set(0.06, -0.52, 0.1);
  const shirt = (color: string) => [bit(0.5, 0.62, 0.07, color, 0, -0.78), ...[-1, 1].map((s) => turn(bit(0.24, 0.36, 0.065, color, s * 0.3, -0.5), 0, 0, s * 0.5)), bit(0.5, 0.03, 0.03, NAVY, 0, -0.17), bit(0.02, 0.14, 0.02, NAVY, 0, -0.15)];
  const notebook = (x: number, z: number, color: string) => [lay(x, z, 0.62, 0.46, color, 0.06), ...[-0.15, 0.15].map((s) => turn(bit(0.27, 0.02, 0.4, PAPER, x + s, TOP + 0.012, z - s * 0.06), 0.06)), ...range(4).map((i) => turn(bit(0.2, 0.004, 0.012, "#8fa9b5", x - 0.15, TOP + 0.032, z - 0.1 + i * 0.07), 0.06))];
  const sets = [
    one(...notebook(-1.45, -0.02, TEAL), lay(-0.75, 0.55, 0.32, 0.46, NAVY, -0.2, 0.05), turn(bit(0.26, 0.02, 0.1, MINT, -0.75 + 0.03, TOP + 0.05, 0.55 - 0.15), -0.2), ...range(9).map((i) => turn(bit(0.06, 0.02, 0.05, i > 7 ? CLAY : PAPER, -0.75 + ((i % 3) - 1) * 0.085 - (Math.floor(i / 3) * 0.08) * 0.2, TOP + 0.05, 0.56 + Math.floor(i / 3) * 0.08), -0.2)),
      lay(-0.05, 0.62, 0.3, 0.19, GOLD, 0.25, 0.02), turn(bit(0.3, 0.004, 0.045, NAVY, -0.05, TOP + 0.02, 0.57), 0.25), ...[0, 1, 2].map((i) => lay(0.3 + i * 0.22, 0.2 + (i % 2) * 0.16, 0.16, 0.26, PAPER, i * 0.5 - 0.4)), ...[0, 1, 2].map((i) => turn(bit(0.09, 0.004, 0.04, CLAY, 0.3 + i * 0.22, TOP + 0.015, 0.2 + (i % 2) * 0.16), i * 0.5 - 0.4))),
    one(lay(-0.7, 0.2, 1.5, 0.85, PAPER, 0.05), ...[-0.4, 0, 0.35].map((x) => turn(bit(0.03, 0.005, 0.8, "#cfc7b3", -0.7 + x, TOP + 0.015, 0.2), 0.05)), ...[-0.22, 0.15].map((z) => turn(bit(1.4, 0.005, 0.03, "#cfc7b3", -0.7, TOP + 0.015, 0.2 + z), 0.05)), turn(bit(0.85, 0.01, 0.05, GOLD, -0.9, TOP + 0.015, 0.35), 0.05), turn(bit(0.05, 0.01, 0.45, GOLD, -0.48, TOP + 0.015, 0.12), 0.05), lay(0.55, 0.3, 0.28, 0.18, TEAL, 0.4, 0.02), lay(-1.9, 0.75, 0.28, 0.18, TEAL, -0.2, 0.02)),
    one(...[MINT, HONEY, BLUE, CLAY].flatMap((color, i) => { const x = -1.35 + i * 0.5, z = 0.45 + (i % 2) * 0.22, a = noise(i, 6) - 0.5; return [lay(x, z, 0.36, 0.42, WHITE, a), turn(bit(0.29, 0.005, 0.29, color, x, TOP + 0.015, z - 0.03), a), turn(peg(0.07, 0.07, 0.006, WOODS[i], x, TOP + 0.02, z - 0.02), a)]; })),
    one(...[-1.6, -0.1].flatMap((x, i) => [lay(x, 0.5, 0.36, 0.48, TOPS[i * 4], i * 0.5 - 0.2, 0.05)]), turn(peg(0.012, 0.012, 0.4, GOLD, -1.25, TOP + 0.02, 0.5, 6), 0.3, PI / 2)),
  ].map((o) => { o.position.set(0.7, -TOP, -0.35); return bunch(o); });
  yield;
  // Portraits from the class hang on a line over the window.
  const prints = range(4).map((i) => still(bit(0.46, 0.56, 0.02, WHITE, 0, -0.6), bit(0.38, 0.4, 0.02, [MINT, HONEY, BLUE, CLAY, GOLD][i], 0, -0.53, 0.006), turn(peg(0.15, 0.15, 0.02, [CLAY, PINE, GOLD, PAPER, NAVY][i], 0, -0.53, 0.006, 16), 0, PI / 2), bit(0.38, 0.14, 0.03, WHITE, 0, -0.67, 0.006), turn(peg(0.1, 0.1, 0.02, ["#3b2416", DEEP, "#6b4426", DEEP, "#3b2416"][i], 0, -0.29, 0.012, 16), 0, PI / 2), turn(peg(0.082, 0.082, 0.02, WOODS[(i * 2) % 5], 0, -0.315, 0.02, 16), 0, PI / 2), bit(0.04, 0.12, 0.05, HONEY, 0, -0.08)));
  const string = flat(bit(2.4, 0.015, 0.015, NAVY, 2.86, 4.22, WALL + 0.1));
  const camera = still(box(0.34, 0.22, 0.13, DEEP, [0, -0.1, 0], 0.03), bit(0.14, 0.07, 0.1, DEEP, 0, 0.11), disc(0.09, 0.17, SLATE, 0, 0, 0.05), disc(0.07, 0.175, "#a9d8e2", 0, 0, 0.05), bit(0.05, 0.03, 0.05, CLAY, -0.12, 0.12)), burst = glow(0.7, [0, 0.1, 0.25], CREAM, 0.9);
  yield;
  // Hands for signing. One is flat, for “hello” and “thank you”. The other has thumb, index and little finger out, for “I love you”.
  const skin = WOODS[2], finger = (r: number, ...at: V3[]) => [solid(tube(at, r, 7), skin), orb(r, skin, ...at[at.length - 1])];
  const curl = (x: number, y: number, r: number) => finger(r, [x, y - 0.1, -0.02], [x, y + 0.08, 0.1], [x, y + 0.04, 0.3], [x * 0.94, y - 0.2, 0.34], [x * 0.86, y - 0.36, 0.22]);
  const wrist = squash(peg(0.38, 0.36, 0.5, skin, 0, 0, 0, 16), 1, 1, 0.62);
  const love = form(one(box(1, 1.1, 0.4, skin, [0, 0.2, 0], 0.2), ...curl(0.1, 1.1, 0.15), ...curl(-0.15, 1.1, 0.15), ...finger(0.13, [0.35, 0.9, 0], [0.37, 1.55, 0.02], [0.4, 2.02, 0]), ...finger(0.115, [-0.38, 0.85, 0], [-0.43, 1.38, 0.02], [-0.49, 1.72, 0]), ...finger(0.15, [0.22, 0.42, 0.06], [0.52, 0.66, 0.1], [0.8, 0.92, 0.08], [1.04, 1.12, 0.03]), wrist));
  const open = form(one(box(1, 1.1, 0.36, skin, [0, 0.2, 0], 0.17), ...[[-0.38, 1.75], [-0.13, 2.02], [0.13, 2.08], [0.38, 1.95]].flatMap(([x, y]) => finger(0.125, [x, 0.9, 0], [x, (y + 0.9) / 2, 0.02], [x, y, 0])), ...finger(0.14, [0.32, 0.4, 0.05], [0.58, 0.8, 0.1], [0.62, 1.25, 0.08]), wrist.clone()));
  yield;

  // The teacher, four people at the table and one on their feet
  const spots = [[3.05, 1, -0.62], [3.05, -2.5, -PI - 0.05], [3, 1.75, -2.13], [2.9, 0.75, -PI / 2]];
  const cast: Cast[] = [[1.32, -3.25, 0.12, FOOT], [-1.17, -0.78, 0.05, CHAIR], [-0.25, -0.78, -0.05, CHAIR], [-2.98, 0.4, PI / 2, WHEELS], [1.62, 0.4, -PI / 2, CHAIR], [3.05, 1, -0.62, FOOT]];
  const { who, all, act } = yield* company(cast, H, 0, 5), P = 5;
  all[P].children[0].add(size(apron(FOOT), H));
  const flats = who.map((o, i) => { const m = flat(solid(i === 0 || i === 3 ? love : open, WOODS[((i + 5) * 3) % 5])); o.hands.R.add(m); return m; });
  yield;
  /** Something for one person to hold in one subject, at a place measured on their body or in their hand. */
  const held: [thing: THREE.Object3D, subject: number][] = [];
  const give = (i: number, subject: number, at: V3, thing: THREE.Object3D, hand?: "L" | "R") => { (hand ? who[i].hands[hand] : all[i].children[0]).add(thing); thing.position.set(...at.map((v) => v * (hand ? 1 : H)) as V3); held.push([thing, subject]); };
  give(P, 0, [-0.1, 1.04, 0.42], bunch(still(...shirt(CLAY), bit(0.34, 0.24, 0.02, NAVY, 0.06, -0.64, 0.08), bit(0.012, 0.3, 0.012, PAPER, 0.06, -0.42, 0.07)), price));
  give(2, 0, [0, -0.05, 0.02], still(bit(0.17, 0.11, 0.012, GOLD), bit(0.17, 0.025, 0.014, NAVY, 0, 0.07), bit(0.035, 0.025, 0.016, PAPER, -0.045, 0.035)), "R");
  give(P, 1, [0, 0.68, -0.27], one(box(0.5, 0.62, 0.24, CLAY, [0, 0, 0], 0.09), box(0.36, 0.26, 0.1, "#a8542f", [0, 0.06, -0.14], 0.04)));
  give(3, 1, [0, -0.05, 0.02], still(bit(0.14, 0.2, 0.015, TEAL), bit(0.1, 0.03, 0.02, PAPER, 0, 0.13)), "R");
  give(P, 2, [0, 1.17, 0.31], bunch(camera, burst));
  give(0, 2, [-0.04, 0.7, 0.36], turn(still(turn(peg(0.5, 0.5, 0.02, NAVY, 0, 0, 0, 32), 0, PI / 2), turn(peg(0.47, 0.47, 0.03, LIGHT, 0, 0, 0, 32), 0, PI / 2)), -0.55, -0.35));
  for (const i of [3, 4]) give(i, 2, [0, -0.02, 0.03], turn(still(bit(0.24, 0.28, 0.012, WHITE), bit(0.2, 0.2, 0.014, i > 3 ? MINT : HONEY, 0, 0.06), turn(peg(0.055, 0.055, 0.02, WOODS[i], 0, 0.17, -0.002, 12), 0, PI / 2)), i > 3 ? 0 : 0.6, 0.9), "R");
  yield;

  /* How each of them takes part: finance, transportation, photography, sign language. */
  const DESK: Pose = both([0.83, 0.01, 1.02, 0.35]), REACH = [1.26, -0.05, 0.36, 0.7], HOLD_UP = [1.05, 0.02, 1.41, 0.4], SHOW = [0.6, 1.25, 0.3, -0.4], SIDE = [0.06, 0.13, 0.22];
  const LOVE = [0.35, 0.3, 2.35, -0.35], TEMPLE = [1.79, 0, 1.81, -0.31], AWAY = [1.6, 0.25, 1.3, -0.6], CHIN = [0.96, -0.04, 1.89, 0.75], FORTH = [1.2, 0, 0.62, 0.4];
  /** One turn in a talk of six seconds: “hello”, a wait, “thank you” and a wait. */
  const say = (time: number, from: number[]) => {
    const t = ((time % 6) + 6) % 6, [a, b, u] = t < 3 ? [TEMPLE, AWAY, t] : [CHIN, FORTH, t - 3], out = ease(u, 0.75, 1.25), up = ease(u, 0, 0.45) * (1 - ease(u, 1.35, 1.8));
    return from.map((v, k) => mix(v, mix(a[k], b[k], out), up));
  };
  const moods = (time: number): Pose[][] => {
    const stir = sin(time * 1.8), jot = sin(time * 5) * 0.05;
    return [
      [{ armL: SIDE, armR: SHOW }, { armL: DESK.armL, armR: [1.15 + jot, -0.05, 0.75, 1.1 + jot] }, { armL: DESK.armL, armR: HOLD_UP }, { armL: DESK.armL, armR: [1 + stir * 0.03, 0, 0.75, 0.3] }, { armL: [2.9, 0.1, 0.15 + stir * 0.05], armR: DESK.armR }, { armR: [1.35, 0, 0.75, 0.25], armL: [1.1, 0.02, 0.95, 0.35] }],
      [{ armL: SIDE, armR: SHOW }, { armL: DESK.armL, armR: [REACH[0], 0, REACH[2] + stir * 0.08, 0.5 + stir * 0.15] }, { armR: DESK.armR, armL: REACH }, { armL: DESK.armL, armR: HOLD_UP }, { armL: DESK.armL, armR: [0.5, 1.35, 0.15, 0] }, { armL: SIDE, armR: [2.7, 0.25, 0.35 + stir * 0.15, 0] }],
      [both([0.45, 0.25, 0.75, 0]), { armL: DESK.armL, armR: [0.35, 0.3, 2.3 - stir * 0.06, -0.3], back: [0, -0.14] }, { armL: [0.35, 0.3, 2.3 + stir * 0.06, -0.3], armR: DESK.armR, back: [0, 0.14] }, { armL: DESK.armL, armR: HOLD_UP }, { armL: HOLD_UP, armR: HOLD_UP }, both([1.58, 0.2, 1.15, 0.12])],
      [{ armL: SIDE, armR: [LOVE[0], LOVE[1], LOVE[2], LOVE[3] + stir * 0.12] }, { armL: DESK.armL, armR: say(time + 0.6, DESK.armR!) }, { armL: DESK.armL, armR: say(time - 0.9, DESK.armR!) }, { armL: DESK.armL, armR: LOVE }, { armL: DESK.armL, armR: say(time + 2.1, DESK.armR!) }, { armL: SIDE, armR: say(time + 3.6, SIDE.concat(0)) }],
    ];
  };
  // Where each of them looks: x, z and how far down
  const BOARD = [-0.9, -3.9, -0.2], EYES = [
    [[0, 3, 0.05], [-1.3, 0.3, 0.4], [-0.3, 0.2, 0.15], [-0.7, 0.4, 0.25], BOARD, [2.2, 2.4, 0.3]],
    [[0, 3, 0.05], [-0.8, 0.4, 0.4], [-0.6, 0.4, 0.4], BOARD, [3, -4, -0.05], [3.2, -8, -0.05]],
    [[-0.7, -0.5, 0.15], [2.3, 2, -0.05], [2.3, 2, -0.05], [-1.9, 0.5, 0.3], [0.9, 0.6, 0.3], [-0.7, -0.8, 0.05]],
    [[0, 3, 0], [0.4, -0.7, 0], [-1.9, -0.7, 0], [1.32, -3.2, -0.15], [2.9, 0.75, -0.15], [1.62, 0.4, 0.15]],
  ];
  let before = -1;
  return {
    root: bunch(floor, enter(bunch(shell, things, street, bus, string, ...posters, ...names, ...prints, ...bulbs), "stands", 0.08), enter(bunch(table, ...sets), "whole", 0.2), ...all),
    views: [{ eye: [5.4, 5.6, 17.9], at: [-0.65, 1.95, -0.8] }, { eye: [1.1, 6.1, 18.4], at: [-0.6, 1.95, -0.8] }],
    alive: true,
    update({ p, time, on, light }) {
      const busy = Math.max(...range(4).map((k) => hop(on(k)))), moved = p !== before || busy > 0.001;
      before = p;
      // One poster rolls up before the next comes down.
      posters.forEach((o, k) => { const t = ease(on(k), 0.45, 1); o.visible = t > 0.01; o.scale.y = t; o.position.set(-0.9, 1.72 + D - (D * t) / 2, WALL + 0.03 + k * 0.012); });
      sets.forEach((o, k) => set(o, -0.7, TOP, 0.35, ease(on(k), 0.5, 0.95)));
      prints.forEach((o, i) => { const t = ease(on(2), 0.35 + i * 0.09, 0.62 + i * 0.09); o.visible = t > 0.01; o.position.set(2.05 + i * 0.54, 4.25, WALL + 0.11); o.scale.y = t; o.rotation.z = sin(time * 0.9 + i * 2) * 0.03; });
      held.forEach(([o, k]) => { const t = ease(on(k), 0.55, 0.85); o.visible = t > 0.01; o.scale.setScalar(Math.max(t, 1e-3)); });
      flats.forEach((o) => { const t = ease(on(3), 0.55, 0.85); set(o, 0, 0.05, 0, t * 0.088, 0, PI); });
      const come = ease(on(1), 0.2, 1);
      bus.position.x = mix(-2.6, 2.3, come); bus.visible = come > 0.001;

      const flash = hop(((time / 4.2 + 0.1) % 1 - 0.02) / 0.07) * ease(on(2), 0.8, 1);
      burst.power(flash);
      light.sun = 0.72; light.sky = 0.85; light.from = [9, 15, 12]; light.lamp = { at: [-0.5, 3.5, 0.6], power: 9 + flash * 14, color: LIGHT };

      // The one on their feet walks between the table, the window and the camera's place.
      const total = range(4).reduce((sum, k) => sum + on(k), 0) || 1, [x, z, faces] = range(3).map((d) => range(4).reduce((sum, k) => sum + spots[k][d] * on(k), 0) / total);
      Object.assign(cast[P], [x, z, faces]);
      all[P].position.set(x, 0, z); all[P].children[0].rotation.y = faces;
      const now = moods(time);
      cast.forEach((_, i) => {
        let pose = now[0][i], [ex, ez, down] = EYES[0][i];
        for (const k of [1, 2, 3]) { const t = ease(on(k), 0.25, 0.95); if (t) { pose = between(pose, now[k][i], t); const [a, b, c] = EYES[k][i]; ex = mix(ex, a, t); ez = mix(ez, b, t); down = mix(down, c, t); } }
        const step = i === P ? busy : 0;
        if (step > 0.01) { const { legL, legR } = walking((x + z) * 0.6, step); pose = { ...pose, legL, legR }; }
        act(i, pose, ex, ez, down + sin(time * 0.7 + i * 2) * 0.025);
      });
      return moved || on(3) > 0.5;
    },
  };
}

const LOWER48 = "OOTLQSuFzKYOXLQFUOTRRQML[PQNNLFINLRTMCPITRNVQVQSTMPJNLRQQJMI[R[YSW[RQUQWTOQHSLFGNISJKMGKUPHKMGMQQJMHLWQFTGGFCDOGX>OGKNF[HYJM=PPIEP?LEHPGFRE`GLISHZHPOLBQAXEQKWGTM[L^RaSW", ALASKA = "OOR:TMSOUKOMLNEWGQIKQSHFILIMURTUIONYSRJPNRUOLTXUTM";

/* Laptops light up in homes and break rooms, from one coast to the other. Each
   room is one shape, and only the people, the caps and the screens move. */
function* question(): Making {
  const LAND = 0.3, DESK = 0.57, [W, D] = [2.1, 1.6], lie = (o: THREE.Mesh, y: number) => { o.position.y = y; return flat(turn(o, 0, -PI / 2)); };
  const lands = [dots(LOWER48, -5.21, 3.56, 0.056), dots(ALASKA, -3.25, -2.82, 0.07)].map(polygon), islands = [[-1.2, 4.25, 0.82], [-1.95, 3.35, 0.18], [-2.25, 3.12, 0.12]];
  yield;
  const under = yield* each(lands, (l) => lie(cut(l, 0.05, TEAL, [0, 0, 0], 0.1), 0.1)), over = yield* each(lands, (l) => lie(cut(l, 0.15, LIGHT, [0, 0, 0], 0), 0.2));
  const map = bunch(one(...under, ...islands.map(([x, z, r]) => peg(r + 0.1, r + 0.1, 0.25, TEAL, x, 0, z, 9))), still(...over, ...islands.map(([x, z, r]) => peg(r, r, 0.07, LIGHT, x, 0.25, z, 9))));
  map.userData.first = true;
  yield;

  /* What the rooms are made of. A room is open at the front and at one side. */
  const back = -D / 2 + 0.07;
  const walls = (wall: string, floor: string, side: number) => [bit(W, 0.05, D, floor, 0, 0, 0), bit(W, 1.28, 0.07, wall, 0, 0.05, back - 0.035), bit(0.07, 1.28, D * 0.6, wall, side * (W / 2 - 0.035), 0.05, back + D * 0.3), bit(W + 0.06, 0.08, 0.13, NAVY, 0, 1.31, back - 0.035), bit(0.13, 0.08, D * 0.6, NAVY, side * (W / 2 - 0.035), 1.31, back + D * 0.3 + 0.02)];
  const desk = (x: number, z: number, w: number, d: number, color: string) => [bit(w, 0.05, d, color, x, DESK - 0.05, z), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => bit(0.05, DESK - 0.05, 0.05, "#5b4027", x + i * (w / 2 - 0.06), 0, z + j * (d / 2 - 0.06))))];
  const pane = (x: number, w: number, view = "#a9d8e2") => [bit(w + 0.1, 0.62, 0.05, PAPER, x, 0.63, back), bit(w, 0.52, 0.06, view, x, 0.68, back), bit(0.03, 0.52, 0.07, PAPER, x, 0.68, back)];
  const lamp = (x: number, z: number) => [peg(0.12, 0.14, 0.04, NAVY, x, 0.05, z), bit(0.03, 1.05, 0.03, NAVY, x, 0.05, z), peg(0.1, 0.18, 0.2, HONEY, x, 1.05, z, 16)];
  const plant = (x: number, y: number, z: number, s = 1) => [peg(0.1 * s, 0.07 * s, 0.14 * s, CLAY, x, y, z), ...range(6).map((i) => { const leaf = turn(bunch(turn(bit(0.05 * s, 0.34 * s, 0.015, i % 2 ? GREEN : PINE), 0, 0.3 + noise(i) * 0.4)), i * 1.05); leaf.position.set(x, y + 0.12 * s, z); return leaf; })];
  const books = (x: number, y: number, n: number) => [bit(n * 0.07 + 0.2, 0.03, 0.2, HONEY, x, y, back + 0.08), ...range(n).map((i) => bit(0.05, 0.17 + noise(i, 7) * 0.08, 0.14, TOPS[(i * 3 + n) % 8], x + (i - n / 2) * 0.065, y + 0.03, back + 0.08))];
  const rug = (color: string, x = 0, z = 0.15) => squash(peg(0.75, 0.75, 0.02, color, x, 0.045, z, 28), 1, 1, 0.75);
  const counter = (x: number, w: number, color: string) => [bit(w, 0.5, 0.36, color, x, 0.05, back + 0.2), bit(w + 0.04, 0.04, 0.4, PAPER, x, 0.55, back + 0.2), ...range(Math.round(w / 0.3)).map((i) => bit(0.24, 0.36, 0.02, WHITE, x - w / 2 + 0.16 + i * 0.3, 0.12, back + 0.385))];
  const palm = (x: number, z: number, h: number) => [turn(peg(0.05, 0.08, h, "#8a6242", x, 0, z, 7), 0, 0, 0.08), ...range(7).flatMap((i) => { const leaf = turn(bunch(turn(bit(0.13, 0.03, 0.42, i % 2 ? GREEN : PINE, 0, 0.02, 0.2), 0, -0.1), turn(bit(0.1, 0.025, 0.32, i % 2 ? GREEN : PINE, 0, 0.05, 0.52), 0, 0.55)), i * 0.9); leaf.position.set(x - h * 0.08, h, z); return leaf; })];
  const pines = (...at: [number, number, number][]) => at.flatMap(([x, z, h]) => [peg(0.03, 0.04, 0.12, "#7a5a3a", x, 0, z, 6), ...[0, 1, 2].map((k) => peg(0.01, 0.2 - k * 0.04, 0.3 * h, PINE, x, 0.1 + k * 0.17 * h, z, 7))]);

  /** Something flat in a window. */
  const thin = <T extends THREE.Object3D>(o: T) => { o.scale.z *= 0.1; return o; };

  /* The rooms, from west to east. Everyone sits at a table beside a laptop and a cap of their own. */
  type Seat = [x: number, z: number, faces: number, on: number];
  const LEFT: Seat = [-0.58, 0.08, PI / 2, CHAIR], RIGHT: Seat = [0.58, 0.08, -PI / 2, CHAIR], OUT: Seat = [0.1, -0.32, 0, CHAIR], ride = ([x, z, a]: Seat): Seat => [x * 1.08, z, a, WHEELS];
  const rooms: { at: V3; seats: Seat[]; laptop: V3; light: V3; parts: () => THREE.Object3D[] }[] = [
    // Alaska: a cabin with the mountains in the window
    { at: [-3.85, 3.4, 0.3], seats: [ride(LEFT)], laptop: [0.06, 0.05, -1.1], light: [0.8, 1.12, -0.5], parts: () => [...walls("#c69b63", "#8f6540", -1), ...range(4).map((i) => bit(W, 0.02, 0.09, "#b08650", 0, 0.3 + i * 0.27, back - 0.03)), ...pane(0.05, 0.8, "#8fc3d0"), ...[-0.2, 0.12, 0.3].map((x, i) => thin(peg(0, 0.17, 0.3 + i * 0.04, PAPER, x, 0.68, back + 0.03, 6))), rug(CLAY), ...desk(0.12, 0.2, 1, 1.1, HONEY), ...lamp(0.8, -0.5)] },
    // Seattle: a living room with a couch
    { at: [-4.4, -2.25, 0.3], seats: [LEFT], laptop: [0.06, 0.05, -1.1], light: [0.82, 1.12, -0.45], parts: () => [...walls("#cfe5df", "#c69b63", -1), ...pane(0.1, 0.75), ...pines([-0.1, back + 0.03, 0.6]).map((o) => { o.scale.multiplyScalar(0.6); o.position.y = 0.68 + o.position.y * 0.6; return thin(o); }), ...books(-0.65, 0.95, 5), rug("#3d8390"), ...desk(0.12, 0.2, 1, 1.1, HONEY), ...lamp(0.82, -0.45), ...plant(-0.85, 0.05, 0.6, 1.2)] },
    // Los Angeles: a table outside under a palm
    { at: [-3.85, 0.55, 0.5], seats: [OUT], laptop: [0.1, 0.3, PI], light: [-0.75, 1.12, -0.5], parts: () => [...walls("#e8a47e", "#e4d3ae", 1), ...pane(0.35, 0.6), bit(0.42, 1.02, 0.05, TEAL, -0.55, 0.05, back), orb(0.025, GOLD, -0.42, 0.5, back + 0.04), ...desk(-0.12, 0.28, 1.35, 0.62, PAPER), ...lamp(-0.86, -0.45), ...plant(0.8, 0.05, 0.45, 1.5)] },
    // Hawaii
    { at: [-1.2, 4.2, 0.35], seats: [OUT], laptop: [0.1, 0.3, PI], light: [0.62, 1.05, -0.2], parts: () => [...desk(-0.12, 0.28, 1.2, 0.6, HONEY), ...palm(-0.62, -0.3, 1.5), peg(0.03, 0.03, 1, "#8a6242", 0.62, 0, -0.2), peg(0.09, 0.07, 0.12, HONEY, 0.62, 0.98, -0.2, 8)] },
    // Denver: the break room of an Arc store
    { at: [-1.6, -0.65, 0.12], seats: [[-0.7, 0.05, PI / 2, CHAIR], ride([0.7, 0.05, -PI / 2, CHAIR])], laptop: [0, -0.18, 0], light: [0, 1.25, 0], parts: () => [...walls("#f3e6c8", "#bd9059", -1), ...counter(-0.35, 1.2, BLUE), bit(0.2, 0.26, 0.2, DEEP, -0.75, 0.59, back + 0.2), ...[0, 1, 2].map((i) => peg(0.035, 0.03, 0.07, TOPS[i * 3], -0.4 + i * 0.12, 0.59, back + 0.2)), ...[0.55, 0.72, 0.89].map((x, i) => bit(0.13, 0.5, 0.1, [GOLD, NAVY, CLAY][i], x, 0.5, back + 0.06)), bit(0.55, 0.04, 0.05, "#5b4027", 0.72, 1.01, back + 0.03), ...desk(0, 0.15, 1.02, 1.12, HONEY)] },
    // San Antonio: another one, with lockers
    { at: [-0.6, 1.95, 0], seats: [ride([-0.7, 0.05, PI / 2, CHAIR]), [0.7, 0.05, -PI / 2, CHAIR]], laptop: [0, -0.18, 0], light: [0, 1.25, 0], parts: () => [...walls("#f3e6c8", "#c69b63", 1), ...range(4).flatMap((i) => [bit(0.23, 1, 0.26, i % 2 ? TEAL : "#5fa39b", -0.88 + i * 0.24, 0.05, back + 0.13), bit(0.03, 0.09, 0.02, PAPER, -0.81 + i * 0.24, 0.55, back + 0.27), bit(0.13, 0.02, 0.02, NAVY, -0.88 + i * 0.24, 0.88, back + 0.27)]), ...desk(0, 0.15, 1.02, 1.12, PAPER), ...plant(0.7, 0.05, -0.42, 1.2)] },
    // Chicago: a kitchen
    { at: [1.35, -1.35, -0.2], seats: [RIGHT], laptop: [-0.06, 0.05, 1.1], light: [-0.1, 1.25, 0.1], parts: () => [...walls("#f0c987", "#7fa9a4", 1), ...counter(-0.3, 1.3, TEAL), ...pane(-0.35, 0.6), bit(0.4, 1.05, 0.38, PAPER, 0.62, 0.05, back + 0.2), bit(0.02, 0.2, 0.03, NAVY, 0.48, 0.6, back + 0.4), bit(0.4, 0.015, 0.39, "#cfc7b3", 0.62, 0.52, back + 0.2), peg(0.09, 0.08, 0.12, CLAY, 0.15, 0.59, back + 0.2), ...desk(-0.12, 0.2, 1, 1.1, HONEY)] },
    // Atlanta: a bedroom
    { at: [2.5, 1.05, -0.3], seats: [ride(RIGHT)], laptop: [-0.06, 0.05, 1.1], light: [0.3, 1.12, -0.5], parts: () => [...walls("#b9d3dc", "#c69b63", 1), bit(1.05, 0.22, 0.62, "#5b4027", -0.42, 0.05, back + 0.36), bit(1, 0.12, 0.58, PAPER, -0.42, 0.27, back + 0.36), bit(0.7, 0.14, 0.6, CLAY, -0.27, 0.27, back + 0.36), bit(0.2, 0.1, 0.42, WHITE, -0.8, 0.39, back + 0.36), bit(0.05, 0.6, 0.62, "#5b4027", -0.96, 0.05, back + 0.36), ...pane(-0.3, 0.55), ...lamp(0.3, -0.5), ...desk(-0.12, 0.22, 1, 1.06, HONEY), ...books(0.7, 0.8, 4)] },
    // New York: tall buildings in the window
    { at: [3.95, -1.45, -0.5], seats: [OUT], laptop: [0.1, 0.3, PI], light: [0.8, 1.12, -0.45], parts: () => [...walls("#e3a58a", "#8f6540", 1), ...pane(-0.1, 1, "#a9d8e2"), ...[-0.5, -0.33, -0.2, 0.05, 0.2, 0.33].map((x, i) => bit(0.12, 0.2 + noise(i, 3) * 0.26, 0.02, i % 2 ? SLATE : BLUE, x, 0.68, back + 0.03)), ...desk(-0.12, 0.28, 1.35, 0.62, HONEY), ...lamp(0.82, -0.45), rug(TEAL, 0, 0.1), ...plant(-0.85, 0.05, -0.35, 1.4)] },
  ];
  const within = ([x, z, a]: V3, u: number, v: number): Dot => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)];
  // A room and the people in it share one paint, so that they can go from dusk to lamplight together.
  const tones = rooms.map(() => paint(WHITE, { vertexColors: true })), litBy = <T extends THREE.Object3D>(k: number, o: T) => { o.traverse((m) => { if (m instanceof THREE.Mesh) m.material = tones[k]; }); return o; };
  const built = yield* each(rooms, ({ at: [x, z, a], laptop: [u, v, b], parts }, k) => {
    const laptop = turn(group([u, DESK, v], bit(0.46, 0.02, 0.3, SLATE), bit(0.38, 0.006, 0.15, NAVY, 0, 0.02, -0.03), turn(group([0, 0.02, -0.15], bit(0.46, 0.3, 0.014, SLATE, 0, 0, -0.008)), 0, -0.25)), b);
    return enter(turn(group([x, LAND, z], litBy(k, one(...parts(), laptop))), a), "stands", 0.1 + (x + 6) * 0.02);
  });
  yield;

  // A lesson on every screen. Each has its own paint, so that each can light up by itself.
  const lesson = poster(4.2, 2.6, (c) => {
    c.fillStyle = "#d3e8e2"; c.fillRect(0.2, 0.6, 2.5, 1.65); c.save(); c.translate(1.45, 0.42); bust(c, CLAY, WOODS[1]); c.restore();
    word(c, "Arc University", 0.2, 0.42, 0.3); line(c, GOLD, 0.08, [0.2, 2.42], [1.7, 2.42]); line(c, "#d8d2c0", 0.08, [1.7, 2.42], [2.7, 2.42]);
    for (const [y, w] of [[0.8, 3.95], [1.1, 3.7], [1.4, 3.9], [1.7, 3.5]]) line(c, "#8fa9b5", 0.09, [2.95, y], [w, y]);
  }), page = (lesson.material as THREE.MeshLambertMaterial).map;
  const screens = rooms.map(({ laptop: [u, v, b] }, k) => {
    const face = flat(solid(lesson.geometry, paint(WHITE, { map: page })));
    face.scale.setScalar(0.1); face.position.set(0, 0.16, 0.004);
    built[k].add(turn(group([u, DESK, v], turn(group([0, 0.02, -0.15], face), 0, -0.25)), b));
    return face.material as THREE.MeshLambertMaterial;
  });
  [[4, 0.3], [5, 0.45]].forEach(([k, x]) => { const arc = poster(0.4, 0.22, (c) => word(c, "Arc", 0.2, 0.17, 0.17, "center"), HONEY); arc.position.set(x - 0.05, 1.12, back + 0.01); built[k].add(arc); });
  const shine = glows(rooms.length * 2, LIGHT, 0.5);
  yield;
  // The Rockies, and trees where they belong
  const peaks = still(...range(11).map((i) => { const h = 0.45 + noise(i) * 0.35, x = -3 + noise(i, 4) * 0.8, z = -2.9 + i * 0.15; return turn(bunch(peg(0, 0.26, h, GREEN, x, LAND, z, 5), peg(0, 0.26 * 0.42, h * 0.42, PAPER, x, LAND + h * 0.585, z, 5)), 0); }), ...pines([-5.35, -1.2, 0.9], [-5.1, -1, 1.1], [0, -2.6, 1], [0.25, -2.75, 0.8], [4.95, -2.45, 0.9], [5.2, -2.7, 1.1], [2.45, -0.35, 0.9], [2.7, -0.5, 0.7]).map((o) => { o.position.y += LAND; return o; }), ...palm(3.15, 2.5, 0.9).map((o) => { o.position.y += LAND; return o; }));
  yield;

  const homes = rooms.flatMap(({ seats }, k) => seats.map((seat) => ({ seat, k })));
  const cast = homes.map(({ seat: [u, v, a, on], k }): Cast => [...within(rooms[k].at, u, v), a + rooms[k].at[2], on]), { who, all, act } = yield* company(cast, 1, LAND + 0.05, 1, 3);
  homes.forEach(({ k }, i) => litBy(k, all[i]));
  yield;
  /* Everyone has a cap on the table. One hand brings it over and both put it on. */
  const cap = form(one(turn(bit(0.42, 0.025, 0.42, NAVY, 0, 0.1), PI / 4), peg(0.155, 0.175, 0.11, NAVY, 0, 0, 0, 16), bit(0.03, 0.02, 0.03, GOLD, 0, 0.125), turn(bit(0.24, 0.012, 0.02, GOLD, 0.12, 0.122), 0.5), bit(0.02, 0.11, 0.02, GOLD, 0.21, 0.015, -0.115)));
  const caps = who.map(({ hands }, i) => { const o = solid(cap, tones[homes[i].k]); hands.L.add(new THREE.Object3D()); hands.R.add(new THREE.Object3D()); hands.L.parent!.add(o); return o; });
  const TYPE = [[1.18, -0.05, 0.51, 0.87], [1.01, -0.05, 0.37, 0.97]], GRAB = [[0.56, 0.66, 1.07, -0.55], [0.63, 0.46, 0.64, -0.74]], CHEST = [1.07, 0.09, 1.25, -0.13], OVER = [2.68, -0.05, 0.18, -0.23], ON = [2.46, 0, 1.1, -0.13], WAVE = [0.1, 2.5, 0.55, -1.57];
  const at = [0, 1].map(() => new THREE.Vector3()), home = new THREE.Vector3(), head = new THREE.Object3D(), carried = new THREE.Vector3(), put = new THREE.Vector3();
  head.rotation.order = "YXZ";
  const from = Math.min(...rooms.map((r) => r.at[0])), span = Math.max(...rooms.map((r) => r.at[0])) - from;
  /** When the light gets to a place, and when someone reaches for their cap. All of it is over before the page scrolls the map away. */
  const reach = (x: number) => 0.08 + ((x - from) / span) * 0.3, turnOf = (i: number) => 0.44 + ((i * 5) % 11) * 0.006;
  const [dusk, lamplit, white] = [[0.58, 0.67, 0.84], [1.3, 1.12, 0.86], [1, 1, 1]].map(([r, g, b]) => new THREE.Color(r, g, b));
  let before = -1;
  return {
    root: bunch(map, enter(peaks, "stands", 0.05), ...built, ...all, enter(shine, "whole", 0.4)),
    views: [{ eye: [-1.9, 12.9, 17.2], at: [-0.3, 0.1, 0.7] }, { eye: [0.6, 13.7, 16.6], at: [-0.25, 0.1, 0.7] }],
    alive: true,
    update({ p, time, light }) {
      // It starts in the evening and ends in the morning. The lamp goes along with the laptops.
      const day = ease(p, 0.38, 0.6), moved = p !== before, front = from + clamp((p - 0.08) / 0.3) * span;
      before = p;
      light.sun = mix(0.5, 1, day); light.sky = mix(0.66, 1, day); light.from = [mix(-14, -8, day), mix(9, 17, day), 11];
      light.lamp = { at: [front, 2.8, 0.6], power: 5 * (1 - day) * ease(p, 0.03, 0.1), color: LIGHT };
      const lit = rooms.map(({ at: [x] }) => ease(p, reach(x), reach(x) + 0.05));
      if (moved) rooms.forEach(({ at: spot, laptop: [u, v, b], light: [x, y, z] }, k) => {
        tones[k].color.copy(dusk).lerp(lamplit, lit[k]).lerp(white, day);
        screens[k].color.setScalar(mix(0.1, 1.55, lit[k]));
        const [sx, sz] = within(spot, u + sin(b) * 0.05, v + cos(b) * 0.05), [lx, lz] = within(spot, x, z);
        shine.set(k * 2, sx, LAND + DESK + 0.18, sz, 0.55 * lit[k] * (1 - day * 0.6), 0.5); shine.set(k * 2 + 1, lx, LAND + y, lz, 0.6 * lit[k] * (1 - day), 0.55);
      });
      homes.forEach(({ seat: [, , a, on], k }, i) => {
        const [x] = cast[i], [u, v] = rooms[k].laptop, [lx, lz] = within(rooms[k].at, u, v), wheels = on === WHEELS ? 1 : 0, left = a < 0;
        const t = (p - turnOf(i)) / 0.17, awake = lit[k], see = ease(t, 0.55, 0.95), jot = awake * (1 - ease(t, -0.1, 0)) * 0.05;
        const type = both(TYPE[wheels].map((w, j) => w + (j === 2 ? sin(time * 7 + i) * jot : 0)));
        const wave = WAVE.map((w, j) => w + (j === 1 ? sin(time * 5 + i) * 0.12 : 0));
        const near: Pose = left ? { armL: GRAB[wheels], armR: TYPE[wheels] } : { armR: GRAB[wheels], armL: TYPE[wheels] }, end: Pose = i % 3 ? type : left ? { armR: wave, armL: TYPE[wheels] } : { armL: wave, armR: TYPE[wheels] };
        let pose = between(REST, type, awake);
        for (const [next, a, b] of [[near, 0, 0.2], [both(CHEST), 0.2, 0.42], [both(OVER), 0.42, 0.62], [both(ON), 0.62, 0.76], [end, 0.8, 1]] as const) pose = between(pose, next, ease(t, a, b));
        const [nod, side] = act(i, pose, mix(lx, x * 0.3, see), mix(lz, 14, see), mix(mix(0.12, 0.3, awake), -0.22, see) + sin(time * 0.8 + i * 2) * 0.02);
        // The cap goes from the table to the hands, and from the hands to the head.
        const drop = wheels ? 0.115 : 0.25, grip = ease(t, 0.2, 0.42), worn = ease(t, 0.62, 0.76), s = left ? 1 : -1;
        [who[i].hands.L, who[i].hands.R].forEach((hand, j) => at[j].setFromMatrixPosition(hand.matrix));
        home.set(s * 0.53, (wheels ? 0.633 : 0.57), 0.4);
        if (t > 0.2) carried.addVectors(at[0], at[1]).multiplyScalar(0.5); else carried.copy(home);
        head.position.set(0, 1.06 - drop, 0); head.rotation.set(nod, side, 0); head.updateMatrix();
        put.set(0, 0.235, -0.01).applyMatrix4(head.matrix);
        caps[i].position.copy(home).lerp(carried, grip).lerp(put, worn);
        caps[i].quaternion.identity().slerp(head.quaternion, worn);
      });
      return moved;
    },
  };
}
export const models: Models = { call, hiring, classes, question };
