import * as THREE from "three";
import { RIDER, SCREENS, TALL, arrive, before, block, callBar, caneShape, classroom, clothes as dress, crutchShape, guest, micShape, picture, place, pole, portrait, route, row, seat, sits, veer, wardrobe, write, type Clothes, type Spot, type Thing } from "./rooms";
import { gate, print, stadium } from "./stadium";
import { CREAM, DEEP, FERN, LIT, OAK, RUST, SKIN, TAU, TOMATO, WOOD, actor, ball, card, disc, flat, lathe, own, pop, press, shines, sit, stage, swing } from "./table";
import { C, STRIDE, armchair, between, box, bush, chair, clamp, cut, each, ease, enter, glows, group, lamppost, many, mix, noise, person, polygon, poses, pushing, range, rod, roller, seated, sitter, size, solid, tree, turn, walker, walking, type Look, type Making, type Models, type Mover, type Pose, type V3, type View } from "./kit";

const { PI, sin, cos, abs, hypot, atan2, floor, max, min } = Math;
const O: V3 = [0, 0, 0];
const RED = "#b23b34", BRICK = "#a9583c", STONE = "#e9e0c9";
/** A long white cane that goes from someone's right hand to the ground ahead. */
function cane(who: Mover) {
  const stick = own(null, rod(0.015, 0.012, 0.98, "#ffffff", [0, -1.1, 0]), rod(0.017, 0.017, 0.16, RED, [0, -1.1, 0]), rod(0.02, 0.02, 0.2, C.deep, [0, -0.12, 0]));
  who.hands.R.add(stick);
  return stick;
}
/** Forearm crutches: a cuff around the arm, a grip in the hand and a stick straight down to the ground. */
const GRIP = 0.75;
function crutches(who: Mover) {
  return [who.hands.L, who.hands.R].map((hand) => {
    const leg = turn(group(O, rod(0.017, 0.015, 0.62, "#c9d3d6", [0, -0.62, 0]), rod(0.02, 0.028, 0.05, C.deep, [0, -0.635, 0]), box(0.03, 0.035, 0.15, C.deep, [0, -0.02, 0], 0.01)), 0, GRIP);
    const stick = own(null, leg, rod(0.016, 0.016, 0.17, "#c9d3d6", [0, 0, -0.045]), turn(solid(new THREE.TorusGeometry(0.056, 0.014, 6, 14), C.deep, [0, 0.16, 0]), 0, PI / 2));
    hand.add(stick);
    return stick;
  });
}
/** Someone's arms on crutches, and the crutches with them. `swing` runs from -1 to 1 in time with the legs. */
function lean(sticks: THREE.Object3D[], swing: number): Pose {
  const arm = (s: number) => [0.2 - s * 0.26, 0.19, GRIP - 0.2 + s * 0.26];
  sticks.forEach((o, i) => { o.rotation.x = swing * (i ? -0.32 : 0.32); });
  return { armL: arm(swing), armR: arm(-swing) };
}
/** A leaf with a fold along the middle, seen from both sides. */
const leaf = (it: ReturnType<typeof press>, [x, y, z]: V3, a: number, up: number, long: number, wide: number, color: string) => {
  const at = (u: number, v: number, lift: number): V3 => { const q = up - u * 0.7, f = cos(q) * u * long, h = sin(q) * u * long + lift; return [x + sin(a) * f + cos(a) * v * wide, y + h, z + cos(a) * f - sin(a) * v * wide]; };
  const [b, m, l, r, n, o, t] = [at(0, 0, 0), at(0.55, 0, 0), at(0.35, -0.5, 0.035), at(0.35, 0.5, 0.035), at(0.75, -0.42, 0.045), at(0.75, 0.42, 0.045), at(1, 0, 0.01)];
  it.color(color); ([[b, r, m], [b, m, l], [m, r, o], [m, n, l], [m, o, t], [m, t, n]] as const).forEach(([p, q, s]) => it.quad(p, q, s).quad(p, s, q));
};
/** A mug on its base. */
const mug = (at: V3, color: string, s = 1) => size(group(at, rod(0.05, 0.043, 0.1, color), rod(0.041, 0.041, 0.004, "#4a2f1c", [0, 0.097, 0]), solid(new THREE.TorusGeometry(0.03, 0.009, 5, 10), color, [0.058, 0.05, 0])), s);

/* R1210 on the evening of the panel. The five come in from the hallway and sit down in front of the class.
   Whoever is chosen talks, and everyone turns to them. */
function* room(): Making {
  // As they sat, from left to right. The reader's choices go by the order in the copy.
  const LIGHT = "#eccba6", CREW = [0, 4, 1, 3, 2], spots = range(5).map((i): Spot => { const x = i * 1.05 - 2.6; return { x, y: 0, z: x * x * 0.05 - 3, a: x * -0.1 }; });
  const mods: Spot[] = [{ x: 2.2, y: 0, z: -1.45, a: -2.1 }, { x: 1.95, y: 0, z: -0.1, a: -2.55 }], level = seat(0, 2 + 1.25, 0.1);
  const right = [0, 1].map((k) => row(k, 1)), left = [0, 1].map((k) => row(k, -1)), mid = range(3).map((k) => row(k));
  const wear = wardrobe(32);
  const cast: [at: Spot, skin: string, clothes: Clothes, look: Look, pose: Pose][] = [
    [mid[0][1], LIGHT, dress.hoodie("#26365c", "#33373d", C.gold), { hair: "short", tint: "#1c1714" }, sits.listen],
    [mid[0][3], "#8a5a3c", dress.zip("#efe9d6", "#b9ae93"), { hair: "curls", tint: "#2c1c14" }, sits.chin],
    [right[0][0], "#c08a55", dress.plain("#6b2438"), { hair: "long", tint: "#1c1714" }, sits.write],
    [left[0][0], LIGHT, dress.shirt("#dfe6ea", "#9db4c6"), { hair: "short", tint: "#5f3f26" }, sits.listen],
    [left[0][2], "#6a4227", dress.plain("#3f7a6b"), { hair: "bun", tint: "#1c1714" }, sits.type],
    [mid[1][0], "#dcb27c", dress.stripes("#efe9da", "#365a7d"), { hair: "bob", tint: "#3b2416" }, sits.chin],
    [mid[1][2], "#c08a55", dress.plain("#22252b"), { hair: "short", tint: "#17120f", glasses: true }, sits.type],
    [mid[1][5], "#e3bd93", dress.hoodie("#7a8f6b"), { hair: "long", tint: "#6b4426" }, sits.listen],
    [mid[1][7], "#94613a", dress.zip("#2f5570", "#dfe6ea"), { hair: "short", tint: "#17120f" }, sits.crossed],
    [right[1][1], LIGHT, dress.jacket("#2b2f36", "#f2efe6"), { hair: "short", tint: "#6b4628" }, sits.listen],
    [right[1][3], "#6a4227", dress.zip("#ece4d0", "#7d7563"), { hair: "curls", tint: "#17120f" }, sits.chin],
    [left[1][1], "#dcb27c", dress.plain("#b3543c"), { hair: "wrap", tint: "#4f7fa3" }, sits.write],
    [left[1][3], LIGHT, dress.plain("#1f4a4e"), { hair: "short", tint: "#7a5230" }, sits.crossed],
    [mid[2][1], "#e3bd93", dress.plain("#e9e3d4"), { hair: "long", tint: "#2a1a12" }, sits.listen],
    [mid[2][4], "#c08a55", dress.stripes("#2f3f5c", "#e9e3d4"), { hair: "bun", tint: "#17120f" }, sits.write],
    [mid[2][8], LIGHT, dress.hoodie("#a63f34"), { hair: "curls", tint: "#5a3820" }, sits.listen],
  ];
  const brought: [Thing, Spot][] = [
    ...[4, 6, 13].map((i): [Thing, Spot] => ["laptop", cast[i][0]]), ...[2, 11, 14].map((i): [Thing, Spot] => ["notes", cast[i][0]]), ...[1, 5, 8, 13, 15].map((i): [Thing, Spot] => ["bottle", cast[i][0]]),
    ...[0, 9, 15].map((i): [Thing, Spot] => ["cup", cast[i][0]]), ...[3, 7, 13].map((i): [Thing, Spot] => ["phone", cast[i][0]]), ...[3, 13].map((i): [Thing, Spot] => ["coat", cast[i][0]]), ["coat", mid[2][6]], ["coat", mid[1][4]],
    ...[12, 6, 15].map((i): [Thing, Spot] => ["bag", cast[i][0]]), ["pizza", left[0][1]], ["papers", mid[0][2]], ["papers", mid[2][5]], ["bottle", mid[2][7]],
  ];
  const hall = yield* classroom("maple", { empty: [right[0][2]], brought, loose: [...spots, ...mods] });
  yield;
  // The slide with the five of them, and the call that carries the evening to people at home, with captions
  const [skin, brown, dark] = ["#edcfa4", "#c08a55", "#2a1a12"], z = -4.245, W = 2.26, T = 1.98, faces: Parameters<typeof portrait> extends [unknown, ...infer R] ? R[] : never = [];
  const names = ["Scott Page", "Richard Bernstein", "Aparna Joshi", "Zach Damon", "Rashi Wathore"];
  names.forEach((_, i) => faces.push([0.28 + i * 0.425, 0.92, 0.36, [skin, skin, brown, skin, brown][i], ["", "#3b2a20", "#17120f", "#2b1d16", dark][i], ["#1f3354", "#24262b", "#f4f1ea", "#24304a", "#332a28"][i], i === 2 || i === 4, i ? "#fff" : "#cfdcea", !i]));
  const slide = picture(W, T, 230, (c) => {
    const sky = c.createLinearGradient(0, 0, W, T); sky.addColorStop(0, "#ffffff"); sky.addColorStop(1, "#dcecf4");
    block(c, "#f6f5f0", 0, 0, W, T); block(c, sky, 0, 0, W, 1.62);
    write(c, "Meet the panel", 0.1, 0.35, 0.16, "#23416b", "left", 700); write(c, "UBLDA", W - 0.1, 0.16, 0.08, "#2f7f86", "right", 700);
    faces.forEach((f, i) => { portrait(c, ...f); names[i].split(" ").forEach((n, k) => write(c, n, f[0], 1.19 + k * 0.075, 0.066, "#23416b", "center")); });
  }, [[SCREENS.maple[1], 1.4, z]], 1.12);
  yield;
  const call = picture(W, T, 180, (c) => {
    block(c, "#f1f0ea", 0, 0, W, T); block(c, "#a3a5a4", 0, 0, W, 1.62);
    // The room as the camera at the back sees it
    block(c, "#3e3f43", 0.42, 0.18, 1.42, 0.82); block(c, "#d9b06a", 0.42, 0.44, 1.42, 0.16); block(c, "#e9e4d6", 0.42, 0.18, 1.42, 0.05);
    for (const x of [0.5, 0.92, 1.34]) block(c, "#f3f6f8", x, 0.2, 0.36, 0.22);
    range(5).forEach((i) => { block(c, ["#1f3354", "#8fc79b", "#9fb0bc", "#2e3035", "#cfc6b0"][i], 0.66 + i * 0.2, 0.62, 0.1, 0.14, 0.03); block(c, i % 2 ? "#6b4a33" : "#d9b48c", 0.685 + i * 0.2, 0.56, 0.05, 0.06, 0.03); });
    range(9).forEach((i) => block(c, ["#26365c", "#efe9d6", "#22252b", "#a63f34"][i % 4], 0.48 + i * 0.15, 0.84 + (i % 2) * 0.05, 0.1, 0.16, 0.04));
    // Captions, two lines at a time
    block(c, "#2b2d31", 0.36, 1.06, 1.54, 0.21, 0.03); [[0.44, 1.11, 1.32], [0.44, 1.19, 0.86]].forEach(([x, y, w]) => { for (let u = 0, i = 0; u < w; i++) { const l = 0.05 + noise(i, y * 9) * 0.12; block(c, "#ffffff", x + u, y, min(l, w - u), 0.03, 0.01); u += l + 0.03; } });
    callBar(c, 0, 1.36, W, 0.26, "#6f7271", "#ffffff");
  }, [[SCREENS.maple[0], 1.4, z], [SCREENS.maple[2], 1.4, z]], 1.05);
  yield;
  // A frame around whoever has the floor
  const mark = press().color("#1f8f8a").box(0.4, 0.018, 0.012).box(0.4, 0.018, 0.012, 0, 0.44).box(0.018, 0.44, 0.012, -0.2).box(0.018, 0.458, 0.012, 0.2).mesh();
  mark.castShadow = false;
  yield;

  const five = yield* each([
    () => wear(TALL * 1.03, LIGHT, dress.jacket("#22355a", "#cfdcea", undefined, "#23272f"), { hair: "none", glasses: true }),
    () => wear(TALL * 0.95, "#c08a55", dress.bows("#93cba0", "#24352b", "#23252b"), { hair: "long", tint: "#2a1a12" }),
    () => wear(TALL, LIGHT, dress.jacket("#3c3f45", "#b4c8d8", undefined, "#2b2d32"), { hair: "short", tint: "#3b2a20" }),
    () => wear(TALL * 0.97, LIGHT, dress.jacket("#2d3036", "#b7cfe8", "#70242f"), { hair: "short", tint: "#231712" }),
    () => wear(TALL * 0.97, "#c08a55", dress.zigzag("#1b1b1f", "#efe6cf", "#1b1b1f"), { hair: "long", tint: "#15100e" }),
  ], (make, i) => guest(make(), spots[i]));
  const ways = spots.map((s, i) => route([[2, -5.95], [4.1, -5.95], [4.68, -5.5], [4.68, -4.4], [4.1, -3], [3.1, -2.2], ...(i < 4 ? [[s.x + 0.7, -2.15] as [number, number]] : []), before(s)]));
  const stick = pole(five[2], "R", caneShape(), 1), props = (["L", "R"] as const).map((side) => pole(five[3], side, crutchShape(), 0.62));
  yield;
  const hosts = [wear(TALL, LIGHT, dress.zip("#ece5cf", "#1d2126", "#1f2227"), { hair: "short", tint: "#96683a" }), wear(TALL * 0.95, "#e3bd93", dress.plain("#a69a8f", "#1f2227"), { hair: "long", tint: "#17120f" })].map((who, i) => guest(who, mods[i]));
  hosts[0].hands.R.add(micShape());
  yield;
  const wheeler = guest(wear(RIDER, "#8a5a3c", dress.zip("#d2a54b", "#fff3d6", "#33424d"), { ride: true, hair: "short", tint: "#17120f" }), level, true), rolls = route([[2, -5.95], [4.1, -5.95], [4.68, -5.5], [4.66, -4.3], [4.3, -3.1], [3.75, -2.2], [level.x, level.z]]);
  const students = yield* each(cast, ([at, tone, clothes, look, pose], i) => // The desks hide most of their shadows, so they throw none.
    Object.assign(flat(guest(wear(TALL * (0.95 + noise(i, 3) * 0.08), tone, clothes, look), at)), { sits: pose }));

  const { model } = swing([-0.44, 0.42, 22.8, 0.4, 0.8, -0.2], [-0.3, 0.37, 22.6, 0.5, 0.8, -0.5], [-0.15, 0.33, 22, 0.4, 0.8, -0.6]);
  /** When each one comes in at the door, all at the same pace. */
  const PACE = 30, sets = ways.map((w, i) => { const from = 0.1 + i * 0.041; return [from, from + w.long / PACE / 0.78]; });
  let odd = 0;
  return {
    root: group(O, enter(group(O, hall, group([0, 0.1, 0], slide, call, mark, ...five, ...hosts, wheeler, ...students)), "whole")),
    ...model,
    update({ p, time, dt, on, light }) {
      odd++;
      const live = ease(p, 0.56, 0.64), says = CREW.map((_, i) => on(CREW.indexOf(i))), sum = says.reduce((a, b) => a + b, 0) || 1;
      light.sun = 0.84; light.sky = 1.04 - live * 0.08; light.cool = "#fffaf0";
      let tx = 0, tz = 0;
      says.forEach((s, i) => { tx += (spots[i].x * s) / sum; tz += (spots[i].z * s) / sum; });
      // Until everyone sits, the class watches them come in.
      const last = five.reduce((n, _, i) => (p > sets[i][0] ? i : n), 0), lead = ways[last].at(clamp((p - sets[last][0]) / (sets[last][1] - sets[last][0]) / 0.78) * ways[last].long);
      const lx = mix(mix(-0.5, lead.x, ease(p, 0.08, 0.14)), tx, live), lz = mix(mix(-3, max(lead.z, -5), ease(p, 0.08, 0.14)), tz, live);
      light.lamp.at[0] = tx; light.lamp.at[1] = 2.5; light.lamp.at[2] = -1.4; light.lamp.power = live * 6; light.lamp.color = "#ffedc9";

      const a = clamp((p - 0.01) / 0.2), far = clamp(a / 0.85) * rolls.long, way = rolls.at(far), round = ease(a, 0.82, 1);
      wheeler.visible = a > 0.02;
      if (a < 1) { place(wheeler, { ...way, a: veer(way.a, level.a, round) - PI / 2 }); wheeler.stir(); wheeler.roll(far, min(1, (rolls.long - far) * 2)); } else { place(wheeler, { ...level, a: level.a - PI / 2 }); wheeler.face(sits.lap, lx, lz); }

      five.forEach((who, i) => {
        const t = clamp((p - sets[i][0]) / (sets[i][1] - sets[i][0])), talks = says[i] * live, k = time * 1.9 + i * 2, u = sin(k), v = sin(k * 1.37 + 1);
        who.visible = t > 0;
        // One hand stays with the cane or the crutches.
        const rest: Pose = i === 2 ? { armL: [0.55, 0.05, 1.0, 0.55], armR: [0.4, 0.08, 1.05, 0.6] } : i === 3 ? { armL: [0.62, 0.2, 0.75, 0.1], armR: [0.3, 0.1, 1.05, 0.5] } : i === 1 ? sits.lap : { armL: [0.3, 0.1, 1.1, 0.6], armR: [0.36, 0.1, 1.0, 0.66] };
        const free = i === 2 || i === 3, speak: Pose = { armL: free ? rest.armL : [0.55 + u * 0.12, 0.38, 1.2 + v * 0.2, -0.1], armR: [0.62 + v * 0.14, 0.36, 1.3 + u * 0.22, -0.1], head: [-0.04 + v * 0.05, u * 0.05], back: [0.1 + u * 0.02] };
        const legs = (steps: number, much: number): Pose => { const s = sin(steps * PI * 2) * much; return i === 2 ? { armR: [0.5, 0.02, 0.62, 0.35] } : i === 3 ? { armL: [0.3 - s * 0.26, 0.17, 0.42], armR: [0.3 + s * 0.26, 0.17, 0.42] } : {}; };
        const down = arrive(who, ways[i], t, TALL, legs, i === 2 ? { ...poses.stand, armR: [0.5, 0.02, 0.62, 0.35] } : i === 3 ? { ...poses.stand, armL: [0.3, 0.17, 0.42], armR: [0.3, 0.17, 0.42] } : poses.stand, rest);
        // The one who talks looks around the room, and the rest look at them.
        if (t >= 1 && (!dt || talks > 0.02 || (i + odd) % 2)) who.face(between(rest, speak, talks), mix(lx, sin(time * 0.45 + i) * 2.6, talks), mix(lz, 3, talks), sin(time * 1.6 + i * 2) * 0.02 * (1 - talks));
        const s = sin((clamp(t / 0.78) * ways[i].long / (1.1 * TALL)) * PI * 2) * (1 - down) * (t < 0.72 ? 1 : 0);
        if (i === 2) stick.reach(mix(s * 0.3 - 0.1, 0.04, down), mix(0.86, 0.5, down), down);
        if (i === 3) props.forEach((o, j) => o.reach(mix(j ? -0.23 : 0.23, 0.3 + j * 0.05, down), mix(0.16 + (j ? s : -s) * 0.3, 0.42, down), j * down, j * down * 0.05));
      });
      hosts.forEach((who, i) => { if (!dt || (i + odd) % 2) who.face(i ? sits.write : sits.lap, lx, lz, i ? -0.2 : 0); });
      students.forEach((who, i) => { if (!dt || (i + odd) % 3 === 0) who.face(who.sits, lx, lz, who.sits === sits.write || who.sits === sits.type ? sin(time * 0.35 + i * 1.7) > 0.2 ? 0.02 : -0.18 : sin(time * 1.1 + i) * 0.015); });
      mark.visible = live > 0.01;
      mark.position.set(SCREENS.maple[1] - W / 2 + 0.28 + 0.425 * says.reduce((s, w, i) => s + w * CREW.indexOf(i), 0) / sum, 1.4 + T - 0.92 - 0.22, z + 0.012);
    },
  };
}

/* Four people leave four places of their own and meet at one table, where Scott Page opens the evening. */
function* opening(): Making {
  const H = 1.3, MID = 0.35, TOP = 0.88, LAWN = "#74a883", WALK = STONE, KERB = "#cbbd9c", GLASS = "#cfe9e4";
  /** The way from someone's door to their place at the table. The two on the right mirror the two on the left. */
  const back: V3[] = [[-4.35, 0, -3.35], [-4.3, 0, -2.25], [-3.5, 0, -1.7], [-2.4, 0, -1.4], [-1.02, 0, -0.98]], front: V3[] = [[-4.95, 0, 3.35], [-4.1, 0, 2.5], [-3.2, 0, 2.3], [-2.5, 0, 1.45], [-1.64, 0, 0.42]];
  const flip = (pts: V3[]) => pts.map(([x, y, z]): V3 => [-x, y, z]);
  const routes = [back, front, flip(back), flip(front)].map((pts) => { const c = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)), false, "centripetal"); return { dots: c.getSpacedPoints(60), long: c.getLength() }; });

  // A lawn, a paved circle and four smooth paths of the same width, each with a lamp
  const edge = (r: number) => (a: number) => r / hypot(sin(a) / 7.3, cos(a) / 5.9);
  const land = press().color(FERN).plate(edge(1.015), 0.14, 0, -0.3, -0.25, 96).color(LAWN).plate(edge(1), 0.16, 0, -0.16, -0.25, 96);
  const posts: V3[] = [];
  routes.forEach(({ dots }, i) => {
    const path = dots.filter((d) => hypot(d.x, d.z - MID) > 2.35);
    land.strip(path, 1.02, KERB, KERB, 0.1, 0.02).strip(path, 0.9, WALK, "", 0, 0.034);
    [i % 2 ? 17 : 36].forEach((k) => { const a = dots[k - 1], b = dots[k + 1], l = hypot(b.x - a.x, b.z - a.z), s = (i > 1 ? 0.75 : -0.75) * (i % 2 ? 1 : -1); posts.push([dots[k].x + ((b.z - a.z) / l) * s, 0, dots[k].z - ((b.x - a.x) / l) * s]); });
  });
  land.color(KERB).plate(2.62, 0.045, 0, 0, MID, 64).color(WALK).plate(2.5, 0.052, 0, 0, MID, 64).color(KERB);
  range(20).forEach((i) => { const a = (i / 20) * TAU; land.box(0.02, 0.056, 1.25, sin(a) * 1.85, 0, MID + cos(a) * 1.85, a); });
  land.color("#d9ccae").plate(1.1, 0.058, 0, 0, MID, 48);
  yield;

  // Bernstein's court. Its door is level with the path.
  const court = group([-4.35, 0, -3.3],
    box(3.5, 0.03, 2.4, KERB, [0, 0, -0.75], 0.01), box(3, 2.5, 0.08, "#f3ecda", [0, 0, -1.75], 0), ...[-1, 1].flatMap((s) => [box(0.08, 2.5, 1.2, "#f3ecda", [s * 1.46, 0, -1.15], 0), box(1.02, 2.5, 0.1, "#f3ecda", [s * 0.95, 0, -0.55], 0), box(0.12, 1.86, 0.16, C.gold, [s * 0.47, 0, -0.52], 0.01), ...[1.27, 0.66].map((x) => rod(0.115, 0.135, 2.1, C.paper, [s * x, 0.1, 0.05])), ...[1.27, 0.66].flatMap((x) => [box(0.36, 0.1, 0.36, C.paper, [s * x, 0, 0.05], 0.02), box(0.34, 0.09, 0.34, C.paper, [s * x, 2.18, 0.05], 0.02)]), box(0.42, 0.95, 0.04, GLASS, [s * 0.97, 0.72, -0.49], 0), box(0.52, 0.06, 0.08, C.paper, [s * 0.97, 0.66, -0.48], 0)]),
    box(0.88, 0.64, 0.1, "#f3ecda", [0, 1.86, -0.55], 0), box(3.3, 0.42, 1.05, C.paper, [0, 2.27, -0.35], 0.02), box(3.3, 0.42, 1, C.paper, [0, 2.27, -1.3], 0.02),
    card("M-1.72 0L1.72 0L0 .82", C.paper, 0.1, 0.16, 0, 2.7), card("M-1.3 .12L1.3 .12L0 .66", "#d8c9a4", 0.2, 0.02, 0, 2.7),
    ...[-1, 1].map((s) => turn(box(1.98, 0.09, 2.15, C.navy, [s * 0.9, 3.09, -0.85], 0.02), 0, 0, s * -0.445)), card("M-1.6 0L1.6 0L0 .76", "#e2d6ba", -1.78, 0.05, 0, 2.69), box(0.2, 0.09, 2.18, C.navy, [0, 3.52, -0.85], 0.03),
    // Oak inside, and a door that stands open
    box(2.86, 0.04, 1.1, OAK, [0, 0.03, -1.15], 0), box(2.84, 2.2, 0.04, WOOD, [0, 0.06, -1.68], 0), box(1.1, 0.75, 0.34, OAK, [0, 0.06, -1.45], 0.02), turn(box(0.8, 1.8, 0.06, OAK, [-0.72, 0.03, -0.16], 0.01), -1.35));
  const name = print(2.7, 0.3, (c) => { c.fillStyle = C.navy; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 0.21px ClubSans, Arial, sans-serif"; c.letterSpacing = "0.03px"; c.fillText("SUPREME COURT", 1.36, 0.165); }, [-4.35, 2.33, -3.12], C.paper);
  yield;

  // Wathore's school: brick, a tall glass front and a bicycle outside
  const school = group([4.35, 0, -3.3], box(1.16, 0.46, 0.05, C.navy, [0, 2.07, -0.11], 0.01), box(3.5, 0.03, 2.4, KERB, [0, 0, -0.75], 0.01), box(3.1, 3, 0.1, BRICK, [0, 0, -1.8], 0), ...[-1, 1].flatMap((s) => [box(0.1, 3, 1.4, BRICK, [s * 1.5, 0, -1.1], 0), box(0.5, 3, 0.16, BRICK, [s * 1.3, 0, -0.42], 0)]),
    box(3.2, 0.34, 1.6, BRICK, [0, 2.72, -1.1], 0.01), box(3.34, 0.1, 1.74, C.paper, [0, 3.04, -1.1], 0.02), box(2.1, 0.1, 0.6, C.navy, [0, 1.95, -0.2], 0.02),
    ...range(4).map((i) => box(0.05, 2.7, 0.07, C.navy, [[-1.04, -0.46, 0.46, 1.04][i], 0, -0.42], 0)), box(2.1, 0.05, 0.07, C.navy, [0, 1.92, -0.42], 0), box(2.1, 0.05, 0.07, C.navy, [0, 2.68, -0.42], 0), ...[-1, 1].map((s) => box(0.54, 0.05, 0.07, C.navy, [s * 0.75, 0.9, -0.42], 0)),
    box(2.96, 0.04, 1.3, "#c9b489", [0, 0.03, -1.1], 0), box(2.9, 2.6, 0.04, "#f6e3b6", [0, 0.06, -1.72], 0), ...range(3).map((i) => box(2.2, 0.05, 0.28, WOOD, [0, 0.8 + i * 0.55, -1.56], 0)),
    ...range(36).map((i) => box(0.13, 0.26 + noise(i, 2) * 0.16, 0.18, [C.navy, C.gold, C.teal, RUST, C.paper, C.pine][i % 6], [(i % 12) * 0.178 - 0.98, 0.85 + (i % 3) * 0.55, -1.56], 0)));
  const board = print(1.1, 0.4, (c) => { c.fillStyle = C.paper; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 0.32px ClubSans, Arial, sans-serif"; c.fillText("Ross", 0.55, 0.22); }, [4.35, 2.1, -3.38], C.navy);
  yield;

  // Damon's film set: a painted backdrop, lights, a camera and a chair
  const tripod = (x: number, z: number, h: number, color: string) => range(3).map((i) => { const a = i * 2.1 + 0.4, m = press().color(color).bar([x, h, z], [x + sin(a) * 0.3, 0.05, z + cos(a) * 0.3], 0.016).mesh(); return m; });
  const film = group([-5.05, 0, 2.75], box(2.1, 0.05, 2.5, "#3c4a55", [0, 0, 0], 0.01),
    turn(group([-0.75, 0.03, -0.5], box(1.7, 1.75, 0.05, C.teal, [0, 0.1, 0], 0.01), box(1.8, 0.07, 0.07, OAK, [0, 1.84, 0], 0.01), ...[-0.88, 0.88].map((x) => rod(0.03, 0.03, 1.9, OAK, [x, 0, 0])), card("M-.7 0Q-.5 .5 -.15 .3Q.15 .75 .7 .1L.7 0", C.pine, 0.05, 0.03, 0, 0.12), disc(0.24, "#f0c77a", 0.36, 0.78, 0.028)), 0.75));
  const kit = group([-5.05, 0, 2.75], ...tripod(0.5, 0.75, 0.95, C.deep), turn(group([0.5, 0.95, 0.75], box(0.22, 0.24, 0.42, C.deep, [0, 0, 0], 0.03), turn(rod(0.08, 0.09, 0.2, "#26323b", [0, 0.12, 0.2]), 0, PI / 2), ...[-0.1, 0.1].map((z) => turn(rod(0.11, 0.11, 0.05, "#26323b", [0.03, 0.34, z]), 0, 0, PI / 2))), -2.25),
    ...tripod(-0.05, -0.95, 1.5, C.deep), turn(group([-0.05, 1.5, -0.95], box(0.5, 0.5, 0.12, "#26323b", [0, -0.1, 0], 0.02), box(0.42, 0.42, 0.05, LIT, [0, -0.06, 0.07], 0)), -0.9),
    // A folding chair with a canvas back
    turn(group([-0.35, 0.03, 0.45], ...[-1, 1].flatMap((s) => [press().color(OAK).bar([s * 0.22, 0, -0.16], [s * 0.22, 0.42, 0.16], 0.016).bar([s * 0.22, 0, 0.16], [s * 0.22, 0.42, -0.16], 0.016).bar([s * 0.22, 0.4, -0.17], [s * 0.22, 0.85, -0.2], 0.016).mesh()]), box(0.44, 0.03, 0.34, C.navy, [0, 0.4, 0], 0.01), box(0.46, 0.18, 0.03, C.navy, [0, 0.66, -0.19], 0.01)), 1.9));
  yield;

  // Joshi's study: full bookshelves, a desk and a chart on the board
  const study = group([5.05, 0, 2.75], box(2.1, 0.05, 2.5, WOOD, [0, 0, 0], 0.01), box(1.7, 0.012, 1.5, RUST, [-0.05, 0.05, 0.1], 0),
    turn(group([0.55, 0.03, -0.75], box(1.9, 1.75, 0.05, OAK, [0, 0, -0.16], 0), ...[-0.95, 0, 0.95].map((x) => box(0.05, 1.78, 0.32, OAK, [x, 0, 0], 0)), ...range(5).map((i) => box(1.9, 0.045, 0.32, OAK, [0, i * 0.43, 0], 0)),
      ...range(56).map((i) => { const h = 0.24 + noise(i, 2) * 0.12; return box(0.085, h, 0.2, [C.navy, C.gold, C.teal, RUST, C.paper, C.pine, RED][floor(noise(i, 5) * 7)], [(i % 14) * 0.128 - 0.83 + (i % 14 > 6 ? 0.02 : -0.02), 0.045 + floor(i / 14) * 0.43, 0.02], 0); })), -0.55),
    turn(group([-0.1, 0.03, 0.25], box(1.15, 0.06, 0.6, C.honey, [0, 0.6, 0], 0.02), ...[-0.5, 0.5].flatMap((x) => [-0.23, 0.23].map((z) => box(0.05, 0.6, 0.05, OAK, [x, 0, z], 0.01))), box(0.34, 0.02, 0.24, "#33424d", [0.05, 0.66, 0.02], 0), turn(box(0.34, 0.24, 0.015, "#33424d", [0.05, 0.67, 0.14], 0), 0, 0.25), ...range(3).map((i) => box(0.26, 0.05, 0.2, [C.teal, C.paper, C.gold][i], [-0.36, 0.66 + i * 0.05, 0], 0)), rod(0.08, 0.09, 0.02, C.deep, [0.44, 0.66, -0.1]), rod(0.012, 0.012, 0.34, C.deep, [0.44, 0.66, -0.1]), rod(0.05, 0.12, 0.12, C.gold, [0.44, 0.98, -0.1])), -0.5));
  yield;

  // The table, the drawing they all look at and what each of them brought along
  const at = (a: number, r: number, y = TOP): V3 => [sin(a) * r, y, MID + cos(a) * r];
  const desk = press().color(OAK).plate(0.62, 0.07, 0, 0.05, MID, 32).plate(0.13, TOP - 0.1, 0, 0.05, MID, 16).color(C.honey).plate(1.08, 0.035, 0, TOP - 0.035, MID, 56).color(OAK).plate(1.05, 0.05, 0, TOP - 0.085, MID, 48);
  // A folder, a clapper, a laptop and a stack of papers
  const things: THREE.Object3D[] = [turn(group(at(-2.5, 0.8), box(0.36, 0.035, 0.28, C.navy, O, 0.01)), 0.8),
    turn(group(at(-1.6, 0.8), turn(group(O, box(0.36, 0.03, 0.28, "#26323b", O, 0.005), ...range(4).map((i) => turn(box(0.05, 0.034, 0.075, C.paper, [i * 0.09 - 0.14, 0, -0.17], 0), 0.5)), box(0.36, 0.028, 0.08, "#26323b", [0, 0, -0.17], 0)), 0)), 1.25),
    turn(group(at(2.5, 0.8), box(0.38, 0.02, 0.26, "#5c6b75", O, 0.005), turn(box(0.38, 0.26, 0.015, "#5c6b75", [0, 0.01, 0.13], 0), 0, 0.3)), -0.8 + PI + 0.0),
    turn(group(at(1.6, 0.8), ...range(3).map((i) => turn(box(0.26, 0.02, 0.34, i === 2 ? C.paper : [C.mint, C.gold][i], [0, i * 0.021, 0], 0), i * 0.14))), 1.2)];
  things.push(mug([-0.55, TOP, MID + 0.62], C.teal, 1.1), mug([0.62, TOP, MID + 0.55], RUST, 1.1), ...range(3).map((i): THREE.Object3D => turn(rod(0.012, 0.012, 0.2, [C.gold, RED, C.navy][i], [i * 0.09 - 0.1, TOP + 0.012, MID + 0.56 + (i % 2) * 0.05], 6), i * 0.5 - 0.5, PI / 2)));
  const plan = turn(print(1.1, 0.8, (c) => {
    // One hill with four ways up it
    c.fillStyle = "#cfe3c4"; [[0.4, 0.31], [0.28, 0.22], [0.16, 0.12]].forEach(([w, h], i) => { c.fillStyle = ["#d5e6cb", "#b5d3ab", "#93bd8c"][i]; c.beginPath(); c.ellipse(0.55, 0.4, w, h, 0, 0, TAU); c.fill(); });
    c.lineWidth = 0.028; [[0.1, 0.08, C.navy], [1, 0.08, BRICK], [0.1, 0.72, C.teal], [1, 0.72, C.gold]].forEach(([x, y, ink]) => { c.strokeStyle = ink as string; c.beginPath(); c.moveTo(x as number, y as number); c.quadraticCurveTo(x as number, 0.4, 0.55 + ((x as number) - 0.55) * 0.12, 0.4 + ((y as number) - 0.4) * 0.14); c.stroke(); });
    c.fillStyle = RED; c.beginPath(); c.arc(0.55, 0.4, 0.045, 0, TAU); c.fill();
  }), 0, -PI / 2);
  plan.position.set(0, TOP + 0.007, MID + 0.44);
  yield;

  // Trees behind, low plants in front
  const green = yield* each([[-1.5, -4.3, 1.25], [0.1, -4.75, 1.5], [1.7, -4.25, 1.2], [-6.1, -1.7, 0.95], [6.1, -1.75, 1], [-6.3, 0.2, 0.75], [6.3, 0.3, 0.8]], ([x, z, h], i) => group([x, -0.02, z], tree(["#3f7d5e", C.pine, "#4f8f63"][i % 3], h)));
  const low = [[-2.2, 3.9, 1], [-1.6, 4.1, 0.7], [2.2, 3.9, 0.9], [2.8, 3.6, 0.7], [-2.55, -3.2, 0.9], [2.5, -3.2, 0.9], [-5.9, 1.2, 0.7], [6, 1.2, 0.7]].map(([x, z, h], i) => group([x, 0, z], bush(i % 2 ? "#3f7d5e" : C.pine, h)));
  yield;
  // Flowers along the front of the circle
  const bed = press(); range(3).forEach((k) => bed.color(["#4f8f63", FERN, "#4f8f63"][k]).arc(2.7 + k * 0.12, 2.82 + k * 0.12, 0.5, 0.09 + (k % 2) * 0.05, 0, MID, 20));
  range(96).forEach((i) => { const a = (i / 95 - 0.5) * 0.97, q = 2.74 + noise(i, 4) * 0.28; leaf(bed, [sin(a) * q, 0.09, MID + cos(a) * q], noise(i, 6) * TAU, 1 + noise(i, 7) * 0.4, 0.13 + noise(i, 8) * 0.07, 0.07, ["#4f8f63", "#5fa06a", "#3f7d5e"][i % 3]); });
  range(34).forEach((i) => { const a = (i / 33 - 0.5) * 0.93, q = 2.77 + noise(i, 2) * 0.22, y = 0.17 + noise(i, 5) * 0.06, at = [sin(a) * q, MID + cos(a) * q]; bed.color(["#f3efe2", "#e58f7c", "#f3efe2", "#d9665a"][i % 4]).plate((b) => 0.02 + 0.045 * abs(cos(b * 2.5)), 0.012, at[0], y, at[1], 20).color(C.gold).plate(0.017, 0.02, at[0], y, at[1], 8); });
  yield;
  const lamps = posts.map((v) => group(v, lamppost(1.6)));
  const still = land.mesh(), town = own(null, court, school, film, kit, study);
  yield;
  const garden = own(null, desk.mesh(...things), bed.mesh(), ...green, ...low, ...lamps);
  yield;

  const crew = yield* each([
    ["#5c6771", "#e8c39c", 1, { hair: "short", tint: "#33241b", legs: "#4a545d", seed: 3 }],
    ["#34506e", "#eac7a2", 0.97, { hair: "short", tint: "#2a1d16", legs: "#3a3f47", seed: 4 }],
    ["#4f9a6b", "#c08a55", 0.97, { hair: "long", tint: "#2a1a12", legs: "#33383f", seed: 5 }],
    ["#f1e6d0", "#c08a55", 1, { hair: "long", tint: "#1c1410", legs: "#26262b", seed: 6 }],
  ] as [coat: string, skin: string, tall: number, look: Look][], ([coat, skin, tall, look]) => walker(coat, skin, H * tall, look));
  const page = walker("#31353c", C.sand, H * 1.04, { hair: "none", glasses: true, legs: C.navy, seed: 7 }), stick = cane(crew[0]), props = crutches(crew[1]);
  page.position.set(0, 0.052, MID - 1.5);
  const halo = glows(4, LIT, 0.5), order = [0, 1, 2, 3], FACE = [0.72, 1.12, -0.72, -1.12];
  posts.forEach(([x, , z], i) => halo.set(i, x, 1.77, z, 0.8));
  yield;
  /** What each of them does once they are at the table. */
  const rest: Pose[] = [
    { armL: [0.5, 0.1, 0.85, 0.35], armR: [0.1, 0.34, 1.05, -0.35], back: [0.06] }, {},
    { armL: [0.3, 0.1, 1.6, 1], armR: [0.95, 0.02, 0.35, 0.1], back: [0.14], head: [0.12] },
    { armL: [0.95, 0.02, 0.4, 0.1], armR: [0.55, 0.05, 2, 0.75], back: [0.12], head: [0.12] },
  ];
  const { model } = swing([-0.24, 0.52, 26.5, 0, 0.8, -0.4], [-0.04, 0.42, 22.6, 0, 0.9, -0.2], [0.14, 0.27, 12.8, 0, 1.1, 0]);
  const level = new THREE.Quaternion();
  let odd = 0;
  return {
    root: stage(still, enter(group(O, town, name, board), "stands", 0.16), enter(group(O, garden, plan, halo), "stands", 0.26), ...[...crew, page].map((c, i) => enter(group(O, c), "stands", 0.32 + i * 0.03))),
    ...model,
    update({ p, time, dt, light }) {
      const dusk = ease(p, 0, 0.7), talk = ease(p, 0.68, 0.78);
      light.sun = mix(0.98, 0.72, dusk); light.sky = mix(1, 0.82, dusk); light.warm = dusk > 0.5 ? "#ffdcae" : "#fff1da";
      light.lamp.at[1] = 2.6; light.lamp.at[2] = MID + 0.6; light.lamp.power = dusk * 7; light.lamp.color = "#ffcf8c";
      halo.power(0.35 + dusk * 0.65);
      odd++;
      order.forEach((i) => {
        const t = clamp((p - 0.02 - [0, 0.04, 0.02, 0.06][i]) / 0.56), who = crew[i];
        if (dt && t === 1 && (i + odd) % 2) return;
        const { dots, long } = routes[i], go = mix(t, ease(t), 0.6), s = go * 60, k = min(59, floor(s)), home = ease(go, 0.86, 1), much = ease(t, 0, 0.06) * (1 - ease(t, 0.93, 1));
        const a = dots[max(0, k - 2)], b = dots[min(60, k + 3)], way = atan2(b.x - a.x, b.z - a.z), off = FACE[i] - way, q = who.position;
        q.lerpVectors(dots[k], dots[k + 1], s - k); q.y = hypot(q.x, q.z - MID) < 2.5 ? 0.052 : 0.034;
        who.rotation.y = way + atan2(sin(off), cos(off)) * home;
        const far = go * long, turns = far / (STRIDE * H), beat = sin(turns * TAU);
        // The cane sweeps ahead on the way and stands upright at the table.
        const arms: Pose = i === 0 ? { armR: [0.5, 0.1 + beat * 0.16, 0.42, 0.1] } : i === 1 ? lean(props, beat * much) : {};
        const now = between(walking(turns, much, arms), { ...rest[i], ...(i === 1 ? { ...arms, back: [0.1], head: [0.08] } : {}) }, home);
        now.head![0] += home * sin(time * 1.4 + i * 2) * 0.05; now.head![2] += home * (sin(time * 0.6 + i * 1.8) * 0.12 + talk * [-0.3, -0.2, 0.3, 0.2][i]); now.back![2] += home * sin(time * 0.5 + i) * 0.04;
        who.pose(now);
        if (i === 0) { stick.quaternion.setFromRotationMatrix(stick.parent!.matrix).invert().slerp(level, 1 - home); stick.position.set(0, 0.36 * home, 0).applyQuaternion(stick.quaternion); }
      });
      if (dt && odd % 2) return;
      // Page looks from one to the next as they come, then opens the evening.
      const from = sin(time * 0.55) * 0.35, wave = sin(time * 1.9) * 0.14;
      page.pose(between({ armL: [0.15, 0.14, 0.4], armR: [0.35, 0.2, 1.5, 0.9], head: [0.02, 0, sin(p * 16) * 0.55] }, { armL: [0.62 + wave * 0.4, 0.42, 1.15 + wave, -0.35], armR: [0.62 - wave * 0.3, 0.42, 1.15 - wave, -0.35], back: [0.06, 0, from * 0.3], head: [0.05 + sin(time * 1.7) * 0.03, 0.04, from] }, talk));
    },
  };
}

/* One building cut open like a dollhouse. Each topic is a moment in one of its rooms, and that room has its lights on. */
function* topics(): Making {
  const H = 1.2, W = 4.1, BACK = -1.5, FRONT = 1.2, TALL = 2.2, UP = [4.85, 4.85, 2.5, 2.5, 0], MIDX = [-2.1, 2.1, -2.1, 2.1, 0], TRIM = "#f3e9d2", SLATE = "#33424d";
  const dim = (color: string, k: number) => "#" + new THREE.Color(color).multiplyScalar(k).getHexString(), folk = (top: string, skin: string, look: Look, [x, y, z]: V3, yaw: number) => turn(group([x, y, z], person(top, skin, H, look)), yaw);
  /** A room's walls, floor and skirting. Everything in it that stands still is drawn with it, so its lights can go down. */
  const shell = (i: number, wall: string, floors: [string, string], ...inside: THREE.Object3D[]) => {
    const m = press().color(wall).box(W, TALL, 0.06, 0, 0, BACK).color(dim(wall, 0.82)).box(0.05, TALL, FRONT - BACK, W / 2, 0, (FRONT + BACK) / 2).box(0.05, TALL, FRONT - BACK, -W / 2, 0, (FRONT + BACK) / 2)
      .color(TRIM).box(W, 0.1, 0.03, 0, 0, BACK + 0.045).box(W, 0.05, 0.05, 0, TALL - 0.07, BACK + 0.05);
    m.color("#f4ecd9").quad([-W / 2, TALL, BACK], [W / 2, TALL, BACK], [W / 2, TALL, FRONT], [-W / 2, TALL, FRONT]);
    range(9).forEach((k) => m.color(floors[k % 2]).box(W, 0.02, 0.3, 0, 0, FRONT - 0.15 - k * 0.3));
    const it = own({}, m.mesh(), ...inside);
    it.position.set(MIDX[i], UP[i], 0); return it;
  };
  const pane = (w: number, h: number, x: number, y: number, view: string) => group([x, y, BACK + 0.05], box(w + 0.14, h + 0.14, 0.04, TRIM, [0, -0.07, 0], 0), box(w, h, 0.02, view, [0, 0, 0.022], 0), box(0.035, h, 0.03, TRIM, [0, 0, 0.03], 0), box(w, 0.035, 0.03, TRIM, [0, h * 0.55, 0.03], 0), box(w + 0.24, 0.05, 0.14, TRIM, [0, -0.1, 0.05], 0));
  const door = (x: number, color: string) => group([x, 0, BACK + 0.04], box(0.98, 1.94, 0.05, TRIM, O, 0), box(0.82, 1.84, 0.06, color, [0, 0.02, 0.01], 0), ...[0.2, 1.05].map((y) => box(0.56, 0.62, 0.02, dim(color, 0.84), [0, y, 0.045], 0)), rod(0.03, 0.03, 0.07, C.gold, [0.32, 0.92, 0.03]));
  const pendant = (x: number, z: number, y: number, color: string) => group([x, 0, z], rod(0.01, 0.01, TALL - y - 0.1, C.deep, [0, y + 0.1, 0]), rod(0.05, 0.24, 0.16, color, [0, y, 0]), ball(0.075, CREAM, [0, y, 0]));
  const plant = (x: number, z: number, h = 1, pot: string = C.paper) => group([x, 0, z], rod(0.15, 0.11, 0.26, pot, O), ...range(9).map((i) => turn(size(card("M0 0Q.09 .3 0 .62Q-.09 .3 0 0", ["#3f7d5e", "#5d9a6a", C.pine][i % 3], 0, 0.012), h * (0.8 + noise(i, 3) * 0.5)), i * 0.7, 0, (i % 2 ? 1 : -1) * (0.15 + noise(i, 4) * 0.5))).map((o) => { o.position.y = 0.24; return o; }));
  const picture = (w: number, h: number, x: number, y: number, ...hues: string[]) => group([x, y, BACK + 0.045], box(w, h, 0.04, OAK, O, 0), box(w - 0.08, h - 0.08, 0.03, C.paper, [0, 0.04, 0.012], 0), ...hues.map((c, i) => box((w - 0.16) * (1 - i * 0.28), (h - 0.2) / hues.length, 0.01, c, [-(w - 0.16) * i * 0.14, 0.08 + i * ((h - 0.14) / hues.length), 0.03], 0)));

  // Getting hired. A candidate and an interviewer, with the spare chair moved out of the way
  const hire = shell(0, "#9cc7bc", ["#b98552", "#ad7a49"], pane(1.15, 0.95, -0.55, 0.88, "#cfe6ee"), ...range(5).map((i) => box(0.18, 0.2 + noise(i, 3) * 0.4, 0.012, ["#8fb3c4", "#7fa5b8"][i % 2], [i * 0.22 - 0.99, 0.88, BACK + 0.078], 0)), door(1.35, "#55786f"), picture(0.4, 0.5, 0.5, 1.05, C.gold, C.teal),
    box(1.7, 0.012, 1.7, "#e6d3a8", [0, 0.02, 0], 0), box(1.5, 0.06, 0.8, C.honey, [0, 0.58, 0], 0.02), ...[-0.62, 0.62].flatMap((x) => [-0.3, 0.3].map((z) => box(0.06, 0.58, 0.06, OAK, [x, 0, z], 0))), turn(group([1.02, 0, 0], chair(C.navy, H)), 0.24 - PI / 2), turn(group([-1.72, 0, -1.12], chair(C.navy, H)), 0.35),
    turn(box(0.27, 0.008, 0.36, C.paper, [0.12, 0.64, 0.05], 0), 0.25), turn(box(0.16, 0.011, 0.02, C.navy, [0.09, 0.64, -0.06], 0), 0.25), rod(0.04, 0.035, 0.12, "#bfe0df", [-0.42, 0.64, -0.2]), rod(0.04, 0.035, 0.12, "#bfe0df", [0.5, 0.64, -0.24]), pendant(0, -0.1, 1.72, C.gold), plant(1.78, -1, 0.95));
  yield;

  // Managers. Two chairs turned towards each other beside a desk
  const team = shell(1, "#e8b98c", ["#6f8791", "#6a818b"], pane(1, 0.95, -1.15, 0.88, "#cfe6ee"), picture(0.62, 0.42, 1.25, 1.2, C.teal, C.honey, C.navy),
    box(2.1, 0.06, 0.62, OAK, [0.1, 0.62, -1.12], 0.015), box(0.5, 0.6, 0.56, WOOD, [0.86, 0.02, -1.12], 0.01), ...range(3).map((i) => box(0.42, 0.15, 0.02, C.honey, [0.86, 0.07 + i * 0.18, -0.835], 0)), ...[-1.32, -0.82].map((z) => box(0.06, 0.6, 0.06, WOOD, [-0.88, 0.02, z], 0)),
    box(0.62, 0.4, 0.035, SLATE, [0.02, 0.8, -1.22], 0.01), box(0.56, 0.34, 0.01, "#bfe3df", [0.02, 0.83, -1.2], 0), ...range(3).map((i) => box(0.36 - i * 0.08, 0.03, 0.008, [C.navy, C.teal, C.gold][i], [-0.06 - i * 0.04, 1.06 - i * 0.08, -1.193], 0)), box(0.06, 0.14, 0.06, SLATE, [0.02, 0.68, -1.24], 0), box(0.24, 0.015, 0.16, SLATE, [0.02, 0.68, -1.22], 0), box(0.5, 0.02, 0.16, C.paper, [0.02, 0.68, -0.95], 0),
    mug([0.55, 0.68, -0.98], RUST), box(0.24, 0.06, 0.3, C.teal, [0.9, 0.68, -1.12], 0), box(0.22, 0.05, 0.28, C.gold, [0.91, 0.74, -1.12], 0), rod(0.09, 0.1, 0.02, C.deep, [-0.66, 0.68, -1.15]), rod(0.012, 0.012, 0.36, C.deep, [-0.66, 0.68, -1.15]), rod(0.06, 0.13, 0.13, C.gold, [-0.66, 1.02, -1.15]),
    box(2, 0.012, 1.3, "#c8694a", [0, 0.02, 0.2], 0), box(1.86, 0.014, 1.16, "#d9835f", [0, 0.022, 0.2], 0), turn(group([-0.62, 0.02, 0.12], chair(C.teal, H)), 0.85), turn(group([0.62, 0.02, 0.12], chair(C.teal, H)), -0.85), pendant(0.1, -0.2, 1.74, C.navy),
    // Coats on hooks
    box(0.9, 0.08, 0.04, OAK, [1.42, 1.02, BACK + 0.05], 0), ...[C.navy, C.gold].map((c, i) => group([1.22 + i * 0.42, 0.36, BACK + 0.13], cut(polygon([[-0.15, 0], [0.15, 0], [0.11, 0.42], [0.14, 0.6], [0.03, 0.68], [-0.03, 0.68], [-0.14, 0.6], [-0.11, 0.42]]), 0.07, c, O, 0.015), ...[-1, 1].map((k) => turn(rod(0.032, 0.042, 0.46, dim(c, 0.85), [k * 0.15, 0.14, 0.03]), 0, 0, k * 0.05)), box(0.012, 0.5, 0.012, dim(c, 0.7), [0, 0.04, 0.05], 0))), plant(-1.75, -0.2, 0.9, C.navy));
  yield;

  // Unwritten rules. A coffee machine on a counter, cups on a shelf and a door to the hall
  const brew = shell(2, "#7fa9c4", ["#cfc09c", "#bfae88"], box(0.96, 1.92, 0.04, TRIM, [-1.4, 0, BACK + 0.04], 0), box(0.8, 1.83, 0.045, "#4d6f86", [-1.4, 0.02, BACK + 0.045], 0), box(0.8, 0.3, 0.05, "#3f5d72", [-1.4, 0.02, BACK + 0.045], 0), turn(box(0.78, 1.82, 0.05, OAK, [-1.86, 0.02, BACK + 0.42], 0), PI / 2 - 0.12),
    box(2.7, 0.74, 0.5, "#e9dcc0", [0.62, 0.02, -1.18], 0.01), box(2.8, 0.05, 0.58, OAK, [0.62, 0.76, -1.16], 0.01), ...range(5).map((i) => box(0.48, 0.6, 0.02, "#d8c79f", [-0.46 + i * 0.54, 0.09, -0.925], 0)), ...range(5).map((i) => box(0.12, 0.02, 0.03, C.navy, [-0.46 + i * 0.54, 0.6, -0.91], 0)),
    // The machine
    box(0.56, 0.56, 0.4, RED, [0.5, 0.81, -1.2], 0.04), box(0.44, 0.18, 0.06, SLATE, [0.5, 1.13, -0.98], 0.01), box(0.46, 0.04, 0.2, SLATE, [0.5, 0.81, -0.92], 0.005), rod(0.03, 0.03, 0.07, SLATE, [0.42, 1.05, -0.92]), rod(0.03, 0.03, 0.07, SLATE, [0.58, 1.05, -0.92]), mug([0.42, 0.85, -0.92], C.paper), rod(0.14, 0.17, 0.2, "#8a5a34", [0.5, 1.37, -1.2]), rod(0.15, 0.15, 0.03, SLATE, [0.5, 1.57, -1.2]),
    box(1.2, 0.045, 0.24, OAK, [1.3, 1.4, BACK + 0.15], 0), ...range(5).map((i) => mug([0.86 + i * 0.22, 1.445, BACK + 0.16], [C.gold, C.paper, RUST, C.teal, C.honey][i])), box(1.2, 0.045, 0.24, OAK, [1.3, 1.78, BACK + 0.15], 0), ...range(4).map((i) => rod(0.075, 0.075, 0.2, [C.mint, C.honey, C.paper, C.mint][i], [0.9 + i * 0.25, 1.825, BACK + 0.16])),
    rod(0.13, 0.1, 0.12, C.gold, [1.45, 0.81, -1.15]), ...range(5).map((i) => ball(0.06, [RED, C.honey, "#7fa35c"][i % 3], [1.45 + sin(i * 2) * 0.07, 0.94 + (i > 3 ? 0.06 : 0), -1.15 + cos(i * 2) * 0.07])), picture(0.44, 0.34, -0.42, 1.22, C.honey, RUST), pendant(0.7, -0.15, 1.76, C.gold), rod(0.14, 0.11, 0.34, "#8f9aa0", [-0.93, 0.02, -1.2]));
  yield;

  // Disclosure. The door is shut and the blind is down
  const quiet = shell(3, "#a8b98f", ["#8f6440", "#875d3a"], door(-1.4, "#5f7350"), pane(1.1, 0.95, 0.35, 0.9, "#efe2c0"), ...range(9).map((i) => box(1.12, 0.085, 0.03, "#f6eed8", [0.35, 0.92 + i * 0.105, BACK + 0.1], 0)), picture(0.46, 0.56, 1.5, 1, C.teal, C.mint, C.gold),
    rod(1.25, 1.25, 0.008, "#33607c", [0, 0.02, 0]), rod(1.12, 1.12, 0.008, "#3f7696", [0, 0.026, 0]), turn(group([-0.85, 0.02, 0], armchair(C.gold, H * 0.96)), 0.95), turn(group([0.85, 0.02, 0], armchair(C.gold, H * 0.96)), -0.95), rod(0.3, 0.3, 0.035, OAK, [0, 0.44, 0.42]), rod(0.03, 0.03, 0.42, OAK, [0, 0.03, 0.42]), rod(0.17, 0.19, 0.03, OAK, [0, 0.02, 0.42]), mug([-0.12, 0.475, 0.4], C.paper), mug([0.13, 0.475, 0.46], C.teal),
    rod(0.15, 0.17, 0.03, C.deep, [1.72, 0.02, -0.95]), rod(0.014, 0.014, 1.35, C.deep, [1.72, 0.02, -0.95]), rod(0.12, 0.23, 0.24, CREAM, [1.72, 1.32, -0.95]), plant(-0.62, -1.15, 1), box(0.9, 0.5, 0.3, OAK, [0.4, 0.02, -1.28], 0.01), ...range(6).map((i) => box(0.09, 0.22 + noise(i) * 0.1, 0.2, [C.navy, C.gold, RUST, C.teal][i % 4], [0.14 + i * 0.1, 0.52, -1.28], 0)));
  yield;

  // Two shops on the street. One has a step at its door and the other is level.
  const LOW = 2.35, FACE = 0.3, STEP = 0.3, street = press().color("#d9cdb4").box(9.3, 0.16, 4.1, 0, -0.16, 0.75).color("#c3b596").box(9.3, 0.1, 0.12, 0, -0.1, 2.76);
  range(7).forEach((i) => street.color("#c9bc9e").box(0.02, 0.012, 2.35, i * 1.3 - 3.9, 0, 1.5));
  const front = (x: number, skin: string, trimmed: string, gate: number, wide: number, up: number, glassFrom: number, glassTo: number) => {
    const m = press(), [l, r] = [x - W / 2, x + W / 2], [g0, g1] = [gate - wide / 2, gate + wide / 2], put = (a: number, b: number, y: number, h: number, c = skin) => { if (b - a > 0.01) m.color(c).box(b - a, h, 0.12, (a + b) / 2, y, FACE); };
    const holes = [[g0, g1], [glassFrom, glassTo]].sort((a, b) => a[0] - b[0]);
    put(l, holes[0][0], 0, 1.85); put(holes[0][1], holes[1][0], 0, 1.85); put(holes[1][1], r, 0, 1.85); put(l, r, 1.85, LOW - 1.85); put(glassFrom, glassTo, 0, 0.42);
    [[glassFrom, glassTo, 0.42]].forEach(([a, b, y]) => { m.color(trimmed).box(b - a + 0.1, 0.06, 0.2, (a + b) / 2, y, FACE + 0.02); range(3).forEach((i) => m.box(0.05, 1.4, 0.06, mix(a + 0.02, b - 0.02, i / 2), y, FACE)); });
    m.color(trimmed).box(0.07, 1.85 - up, 0.16, g0, up, FACE).box(0.07, 1.85 - up, 0.16, g1, up, FACE).box(wide, 0.07, 0.16, gate, 1.82, FACE);
    // A back wall, a floor and a striped awning over the window
    range(8).forEach((i) => { const a = mix(glassFrom - 0.1, glassTo + 0.1, i / 8), b = mix(glassFrom - 0.1, glassTo + 0.1, (i + 1) / 8); m.color(i % 2 ? C.paper : trimmed).quad([a, 1.72, FACE + 0.5], [b, 1.72, FACE + 0.5], [b, 1.94, FACE + 0.06], [a, 1.94, FACE + 0.06]).quad([a, 1.63, FACE + 0.5], [b, 1.63, FACE + 0.5], [b, 1.72, FACE + 0.5], [a, 1.72, FACE + 0.5]); });
    return m.color("#efdcb4").box(W, LOW, 0.06, x, 0, BACK).box(0.05, LOW, FACE - BACK, l, 0, (FACE + BACK) / 2).box(0.05, LOW, FACE - BACK, r, 0, (FACE + BACK) / 2).color(WOOD).box(W, up + 0.02, FACE - BACK, x, 0, (FACE + BACK) / 2).color("#f4ecd9").quad([l, LOW, BACK], [r, LOW, BACK], [r, LOW, FRONT], [l, LOW, FRONT]);
  };
  const books = front(-2.1, C.pine, C.honey, -0.9, 0.95, STEP, -3.85, -1.75), breads = front(2.1, "#2b6f86", C.gold, 1.1, 1.4, 0, 2.05, 3.85);
  yield;
  // The step, and shelves and counters inside
  books.color("#b7a98c").box(1.2, STEP, 0.6, -0.9, 0, FACE + 0.36).color(C.honey).box(1.2, 0.012, 0.1, -0.9, STEP, FACE + 0.61).color(OAK); range(4).forEach((i) => books.box(3.8, 0.045, 0.3, -2.1, STEP + 0.3 + i * 0.42, BACK + 0.2));
  range(112).forEach((i) => books.color([C.navy, C.gold, C.teal, RUST, C.paper, RED, C.mint][floor(noise(i, 5) * 7)]).box(0.1, 0.24 + noise(i, 2) * 0.12, 0.2, (i % 28) * 0.133 - 3.9, STEP + 0.345 + floor(i / 28) * 0.42, BACK + 0.22));
  books.color(OAK).box(0.5, 0.62, 1, -2.55, STEP, -0.45).color(C.honey).box(0.6, 0.05, 1.1, -2.55, STEP + 0.62, -0.45);
  breads.color(OAK).box(0.55, 0.66, 1.25, 3.05, 0.02, -0.55).color(C.paper).box(0.66, 0.05, 1.35, 3.05, 0.68, -0.55).color(OAK); range(2).forEach((i) => breads.box(3.7, 0.045, 0.3, 2.1, 1 + i * 0.42, BACK + 0.2)); breads.color(SLATE).box(1, 0.44, 0.04, 1.1, 1.86, BACK + 0.06);
  range(28).forEach((i) => breads.color(["#c98a48", "#dba75c", "#b5713a"][i % 3]).plate((a) => 0.085 + 0.012 * cos(a * 2), 0.1, (i % 14) * 0.255 + 0.45, 1.045 + floor(i / 14) * 0.42, BACK + 0.2, 10, 0.55));
  yield;
  const sale = own({}, street.mesh(), books.mesh(), breads.mesh(), ...[-3.2, 3.4].map((x) => pendant(x, -0.5, 1.6, C.gold)),
    // The bookseller sits behind the counter and reads.
    turn(group([-3.1, STEP + 0.02, -0.45], chair(OAK, H), sitter("#8a6b4a", SKIN[0], H, { hair: "short", tint: "#8d8a84", glasses: true, pose: "read", seed: 4 })), PI / 2 - 0.3), box(0.26, 0.05, 0.34, RED, [-2.62, STEP + 0.67, -0.3], 0),
    folk(C.gold, SKIN[3], { hair: "curls", pose: "relaxed", seed: 9 }, [0.72, 0.02, -0.95], 0.9), folk("#7c5a86", SKIN[2], { hair: "bun", pose: "carry", seed: 12 }, [4.05, 0, 1.45], 0.5), box(0.2, 0.26, 0.14, "#d9b98a", [4.2, 0.83, 1.78], 0.01),
    rod(0.2, 0.16, 0.36, "#8a5a34", [0.12, 0, 0.62]), group([0.12, 0.3, 0.62], bush("#4f8f63", 0.6)));
  yield;
  const label = (text: string, x: number, back: string, ink: string) => print(2.3, 0.36, (c) => { c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 0.27px ClubSans, Arial, sans-serif"; c.fillText(text, 1.15, 0.2); }, [x, 1.955, FACE + 0.066], back);
  const labels = [label("Books", -2.1, C.pine, C.paper), label("Bakery", 2.1, "#2b6f86", C.paper)];

  yield;
  // Brick around the rooms, floors between them and a flat roof with a small garden
  const hull = press().color(BRICK).box(0.2, 7.1, 2.85, -4.28, 0, -0.18).box(0.2, 7.1, 2.85, 4.28, 0, -0.18).box(8.76, 7.1, 0.1, 0, 0, -1.6).color(TRIM).box(0.1, 4.7, 0.05, 0, 2.38, FRONT + 0.01).box(0.05, 4.7, 2.7, 0, 2.38, -0.15);
  [LOW, 4.7].forEach((y) => hull.color(TRIM).box(8.4, 0.15, 2.72, 0, y, -0.14));
  hull.color(TRIM).box(8.9, 0.16, 3, 0, 7.05, -0.16).color(BRICK).box(8.76, 0.34, 0.12, 0, 7.21, 1.22).box(8.76, 0.34, 0.12, 0, 7.21, -1.56).box(0.12, 0.34, 2.8, -4.32, 7.21, -0.16).box(0.12, 0.34, 2.8, 4.32, 7.21, -0.16).color(TRIM).box(8.9, 0.06, 0.2, 0, 7.55, 1.22).color("#8f9aa0").box(1.1, 0.7, 0.8, -2.6, 7.21, -0.6).color(OAK).box(1.7, 0.4, 0.5, 1.8, 7.21, 0.4);
  const crown = [bush("#3f7d5e", 1.1), bush(C.pine, 0.95), bush("#4f8f63", 1)].map((o, i) => { o.position.set(1.3 + i * 0.5, 7.55, 0.4); return o; }), ends = [-1, 1].flatMap((s) => { const t = tree("#4f8f63", 0.95), l = lamppost(1.9); t.position.set(s * 5.35, -0.02, 0.2); l.position.set(s * 4.95, 0, 2.2); return [t, l]; });
  yield;
  const block = hull.mesh(...crown, ...ends, box(2.2, 0.1, 2.2, FERN, [-5.2, -0.16, 0.2], 0.02), box(2.2, 0.1, 2.2, FERN, [5.2, -0.16, 0.2], 0.02));
  yield;

  // The people in each room, and where they are in it
  const cup = (who: Mover, color: string) => { who.hands.R.add(own(null, turn(group(O, mug([0, -0.02, 0.02], color)), 0, 1.5))); return who; };
  const HOLD = { armR: [0.35, 0.12, 1.2, 0.3] }, TELL: Pose = { armL: [0.7, 0.4, 1.15, -0.25], armR: [0.55, 0.2, 1.1, 0.2], head: [-0.04, 0.05], back: [0.06] }, HEAR: Pose = { armL: [0.4, 0.08, 1.15, 0.6], armR: [0.4, 0.08, 1.15, 0.6], back: [0.12], head: [0.04, 0.08] };
  const NOTE: Pose = { armL: [0.52, 0.02, 1.2, 0.5], armR: [0.52, 0.02, 1.2, 0.5], back: [0.08], head: [0.42] }, SHOW: Pose = { armL: [0.85, 0.02, 0.8, 0.42], armR: [0.85, 0.02, 0.8, 0.42], back: [0.14], head: [0] };
  const put = (room: number, who: Mover, [x, y, z]: V3, yaw: number, ...ways: Pose[]) => { who.position.set(MIDX[room] + x, UP[room] + y, z); who.rotation.y = yaw; return Object.assign(actor(who, ...ways), { room }); };
  const cast = yield* each([
    () => put(0, roller("#355a7a", SKIN[1], SLATE, H, { hair: "curls", tint: "#1c1714", legs: "#3a3f47", seed: 1 }), [-1.1, 0.02, 0.02], -0.22, HEAR, TELL), () => put(0, walker(RUST, SKIN[0], H, { hair: "bob", tint: "#6b4426", glasses: true, legs: C.deep, seed: 2 }), [1.02, 0.02, 0], 0.24 - PI / 2, sit("lap"), sit("talk")),
    () => put(1, walker(C.gold, SKIN[2], H, { hair: "short", tint: "#2a1a12", legs: C.navy, seed: 3 }), [-0.62, 0.02, 0.12], 0.85, seated(HEAR), seated(TELL)), () => put(1, walker("#4d7f78", SKIN[3], H, { hair: "bun", tint: "#1c1714", legs: "#4a4038", seed: 4 }), [0.62, 0.02, 0.12], -0.85, seated({ ...HEAR, back: [0.24] }), seated(TELL)),
    () => put(2, walker("#c98a4a", SKIN[0], H, { hair: "short", tint: "#8f6234", legs: C.navy, seed: 5 }), [0.28, 0.02, -0.2], 1, HOLD, { ...TELL, ...HOLD }), () => put(2, walker(C.paper, SKIN[3], H * 1.03, { hair: "curls", legs: "#4a5a66", seed: 6 }), [0.98, 0.02, -0.52], 0.05, HOLD, { ...TELL, ...HOLD }), () => put(2, walker("#3f7d5e", SKIN[4], H * 0.97, { hair: "long", tint: "#2a1a12", legs: "#33383f", seed: 7 }), [1.62, 0.02, -0.02], -1.1, HOLD, { ...TELL, ...HOLD }),
    () => put(2, walker(TOMATO, SKIN[1], H, { hair: "short", tint: "#1c1714", legs: "#3a3f47", seed: 8 }), [-1.2, 0.02, 0.35], 1.3, { armL: [0.42, 0.02, 1.3, 0.5], armR: [0.42, 0.02, 1.3, 0.5], head: [0.1] }, { armL: [0.42, 0.02, 1.3, 0.5], armR: [0.42, 0.02, 1.3, 0.5], head: [0.42], back: [0.05] }),
    () => put(3, walker("#7fb0c9", SKIN[4], H, { hair: "bob", tint: "#3b2416", legs: C.deep, seed: 9 }), [-0.82, 0.02, 0.02], 0.95, seated(NOTE), seated(SHOW)), () => put(3, walker("#5b4a6b", SKIN[1], H, { hair: "short", tint: "#8d8a84", legs: "#4a4038", seed: 10 }), [0.82, 0.02, 0.02], -0.95, seated(HEAR), seated({ ...HEAR, back: [0.02], head: [0, -0.06] })),
    () => put(4, roller(RUST, SKIN[4], C.navy, H, { hair: "long", tint: "#6b4426", seed: 11 }), O, 0, pushing(0, 0)), () => put(4, roller(C.teal, SKIN[3], SLATE, H, { hair: "short", power: true, seed: 12 }), O, 0, {}), () => put(4, walker(C.paper, SKIN[2], H, { hair: "bun", tint: "#2a1a12", legs: C.navy, seed: 13 }), [3.62, 0.02, -0.5], -PI / 2, { armL: [0.9, 0.05, 0.55, 0.2], armR: [0.9, 0.05, 0.55, 0.2] }),
  ], (make) => make());
  [4, 5, 6, 7].forEach((i) => cup(cast[i], [C.gold, RED, C.teal, C.paper][i - 4]));
  yield;
  // A note folded once, and a loaf in a bag
  cast[8].hands.R.add(own(null, turn(group([0.045, -0.05, 0.03], turn(box(0.15, 0.2, 0.006, C.paper, [0, -0.1, 0.02], 0), 0.22), turn(box(0.15, 0.2, 0.006, "#e6dcc2", [0.02, -0.1, 0.035], 0), -0.22)), 0, 1.1)));
  cast[12].hands.R.add(own(null, turn(group([0.12, -0.05, 0], box(0.17, 0.22, 0.11, "#d9b98a", [0, -0.06, 0], 0.01), rod(0.05, 0.05, 0.12, "#c98a48", [0, 0.12, 0])), 0, 1.45)));
  const rooms = [hire, team, brew, quiet, sale], bulbs: V3[] = [[-2.1, 6.55, -0.1], [2.2, 6.57, -0.2], [-1.4, 4.26, -0.15], [3.82, 3.94, -0.95], [-3.2, 1.6, -0.5], [3.4, 1.6, -0.5]], halo = glows(6, LIT, 0.5);
  // The camera goes to whichever room is on.
  const stops = [[-2.1, 5.85, -0.2, 11.6], [2.1, 5.85, -0.2, 11.6], [-2.1, 3.5, -0.2, 11.6], [2.1, 3.5, -0.2, 11.6], [0.1, 1.5, 0.4, 14]], aim = [...stops[0]], view: View = { eye: O, at: O };
  const look = (p: number) => {
    const near = mix(0.45, 1, ease(p, 0, 0.3)), [x, y, z, far] = aim.map((v, i) => mix([0, 3.7, 0, 23.5][i], v, near)), yaw = mix(-0.26, 0.2, ease(p)) - x * 0.03, tilt = 0.13;
    view.at = [x, y, z]; view.eye = [x + sin(yaw) * cos(tilt) * far, y + sin(tilt) * far, z + cos(yaw) * cos(tilt) * far];
    return view;
  };
  const enterShop = new THREE.CatmullRomCurve3([[-0.2, 1.9], [0.75, 1.35], [1.02, 0.55], [1.12, -0.1], [1.4, -0.42]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), at = new THREE.Vector3(), way = new THREE.Vector3(), seen: number[] = [];
  return {
    root: stage(block, ...[[4], [2, 3], [0, 1]].flatMap((ones, i) => [enter(group(O, ...ones.map((k) => rooms[k]), ...(i ? [] : labels)), "rise", 0.1 + i * 0.1), enter(group(O, ...cast.filter((who) => ones.includes(who.room))), "rise", 0.2 + i * 0.1)]), enter(halo, "whole", 0.45)),
    views: [view, view], look, alive: true,
    update({ p, time, on, light }) {
      const lit = range(5).map(on), sum = lit.reduce((a, b) => a + b, 0) || 1, best = max(...lit);
      for (let k = 0; k < 4; k++) aim[k] = stops.reduce((v, s, i) => v + (s[k] * lit[i]) / sum, 0);
      light.sun = 0.5; light.sky = 0.66; light.warm = "#ffe2b8"; light.cool = "#dfe6ff"; light.from = [-6, 12, 16];
      light.lamp.at = [aim[0], aim[1] + 0.55, mix(0.9, 3.4, lit[4])]; light.lamp.power = mix(5.5, 13, lit[4]) * best ** 3; light.lamp.color = "#ffd79a";
      // Nobody misses the shadows inside a dark room, and leaving them out saves a third of the drawing.
      rooms.forEach((o, i) => { o.material.color.setScalar(mix(0.5, 1.12, lit[i])); o.castShadow = i > 3 || lit[i] > 0.02; });
      bulbs.forEach(([x, y, z], i) => halo.set(i, x, y, z, 0.12 + 0.75 * lit[min(4, i)]));
      cast.forEach((who, i) => {
        // Only the room with its lights on moves. In the dark ones people come to rest.
        const live = clamp(lit[who.room] * 3 - 0.06), step = live + (who.room > 3 ? p : 0);
        if (step === seen[i] && !live) return;
        seen[i] = step;
        who.traverse((o) => { o.castShadow = who.room > 3 || live > 0; });
        const say = mix(1 - (i % 2), ease(sin(time * 0.62 + (i % 2) * PI), -0.25, 0.25), live), nod = sin(time * 2.3 + i) * 0.05 * live, stirs = (t: Record<"head" | "back", number[]>) => { t.head[0] += nod * (1 - say * 0.4); t.head[2] += sin(time * 0.5 + i * 2) * 0.08 * live; t.back[1] += sin(time * 0.8 + i) * 0.02 * live; };
        if (i === 7) {
          // Half a step forward, a look down at the cup, half a step back
          const near = ease(sin(time * 0.7), -0.5, 0.5) * live;
          who.position.x = MIDX[2] - 1.28 + near * 0.26;
          who.act((n) => (n ? 1 - near : near), (t) => { t.legL[0] += near * 0.22; t.legL[2] += near * 0.12; t.legR[0] -= near * 0.2; t.head[2] += (1 - near) * 0.35; t.back[0] += near * 0.04; });
        } else if (i === 8) { const offer = ease(sin(time * 0.45), 0.25, 0.75) * live; who.act((n) => (n ? offer : 1 - offer), (t) => { t.head[0] += nod * offer; }); }
        else if (i === 10) { const s = ease(p, 0.05, 0.4), far = (1 - s) * 2.1; who.position.set(-2.02 - far, 0, 1.22); who.rotation.y = 0.16 * ease(p, 0.3, 0.45); who.roll(-far, 1 - ease(p, 0.33, 0.42)); if (s === 1) who.act(() => 1, (t) => { t.head[2] += 0.25 + sin(time * 0.6) * 0.3 * live; t.head[0] += 0.1; }); }
        else if (i === 11) { const s = ease(p, 0.12, 0.62); enterShop.getPointAt(s, at); enterShop.getTangentAt(s, way); who.position.set(at.x, 0.02 * s, at.z); who.rotation.y = atan2(-way.z, way.x); who.roll(s * 3.6, 1); }
        else if (i === 12) who.act(() => 1, (t) => { const s = ease(p, 0.5, 0.66); t.armL[0] += s * 0.25 - 0.2; t.armR[0] += s * 0.25 - 0.2; t.head[0] += nod; t.back[0] += s * 0.12; });
        else who.act((n) => (n ? say : 1 - say), stirs);
      });
    },
  };
}

/* The two cases side by side. First the accessible seats in the stadium, then a gate with a plane at the window. */
function* cases(): Making {
  const seats = yield* stadium();
  yield;
  const flight = yield* gate();
  yield;
  // The stadium stands in front on the left and the gate behind it on the right.
  const A: V3 = [-4.3, 0, 3], B: V3 = [5.8, 0, -4.2], stops = [[A[0] + 0.3, 1.75, A[2], 15.5, 0.38, 0.2], [A[0] - 0.1, 1.75, A[2], 13.6, 0.08, 0.17], [B[0], 2.2, B[2] - 0.6, 18, 0.05, 0.2], [B[0] + 0.1, 2.2, B[2] - 0.6, 17.2, 0.15, 0.2], [0.15, 1.6, -1, 32, 0.1, 0.33]], when = [0, 0.36, 0.5, 0.72, 0.86];
  const here = [seats, flight].map((q, i) => { q.root.position.set(...[A, B][i]); return q.root; });
  const view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  const look = (p: number) => {
    const k = max(1, when.findIndex((w, i) => p < w || i === 4)), t = ease(p, when[k - 1], when[k]), [x, y, z, far, yaw, tilt] = stops[k - 1].map((v, i) => mix(v, stops[k][i], t));
    view.at = [x, y, z]; view.eye = [x + sin(yaw) * cos(tilt) * far, y + sin(tilt) * far, z + cos(yaw) * cos(tilt) * far];
    return view;
  };
  return {
    root: group(O, ...here), views: [view, view], look, alive: true,
    update(frame) {
      const { p, light } = frame, now = [p < 0.52 || p > 0.72, p > 0.34];
      // Nobody is drawn in the place that is out of sight. The buildings stay, for their shadows reach further.
      [seats, flight].forEach((q, i) => { q.cast.visible = now[i]; });
      light.from = [-7, 15, 13];
      if (now[0]) seats.play(clamp(p / 0.38), frame);
      if (now[1]) flight.play(clamp((p - 0.46) / 0.26), frame);
    },
  };
}

/* Dinner. Students pass the salad and the bread from hand to hand while it gets dark outside. A guide dog rests beside its handler. */
function* dinner(): Making {
  const TOP = 1.2, H = 2.1, SIDE = PI / 2, GREENS = ["#6fa84f", "#4f8f45", "#93bf5f", "#3f7d3e"], CRUST = "#c98a48", TRIM = "#f3e9d2";
  // Where they sit and which way they face, clockwise from the left end. The first uses a wheelchair.
  const seats = [[-4.15, 0, SIDE], [-2.55, -1.66, 0], [-0.85, -1.66, 0], [0.85, -1.66, 0], [2.55, -1.66, 0], [4.12, 0, -SIDE], [-0.75, 1.66, PI], [-2.45, 1.66, PI]], chat = [7, 2, 1, 4, 3, 4, 7, 6];
  /** How far someone turns to face a place. */
  const toward = (i: number, x: number, z: number) => { const a = atan2(x - seats[i][0], z - seats[i][1]) - seats[i][2]; return atan2(sin(a), cos(a)); };
  const HOLD: Pose = { armL: [1.1, 0.06, 0.8, 0.25], armR: [1.1, 0.06, 0.8, 0.25], head: [0.12] }, GIVE: Pose = { armL: [1.35, 0.03, 0.25, 0.1], armR: [1.35, 0.03, 0.25, 0.1], back: [0.14] };
  const ways: Pose[] = [sit("eat"), sit("talk"), sit("laugh"), seated(HOLD), seated(GIVE), seated({ armL: [0.12, 0.6, 0.12], armR: [0.45, 0.1, 1.05, 0.5], back: [0.06, 0.28], head: [0.1, 0.06, 0.8] })];
  const guests = yield* each(seats, ([x, z, yaw], i) => {
    const look: Look = { hair: (["bun", "short", "curls", "long", "wrap", "short", "long", "curls"] as const)[i], tint: ["#1c1714", "#3b2416", "#1c1714", "#8f6234", RUST, "#1c1714", "#2a1a12", "#4a2c1a"][i], legs: [C.deep, C.navy, "#4a4038", "#4d7f78", C.deep, "#3f4a55", C.navy, "#4a4038"][i], seed: i + 40 };
    const coat = [C.teal, RUST, C.paper, C.gold, "#3f83b5", C.olive, C.mint, TOMATO][i], skin = SKIN[[2, 0, 1, 4, 0, 3, 0, 1][i]];
    const who = actor(i ? walker(coat, skin, H, look) : roller(coat, skin, C.navy, 1.86, look), ...ways);
    who.position.set(x, 0, z); who.rotation.y = i ? yaw : 0; who.updateWorldMatrix(true, true);
    const { L, R } = who.hands, from = L.parent!.matrixWorld.clone(), a = new THREE.Vector3(), b = new THREE.Vector3();
    L.add(new THREE.Group()); R.add(new THREE.Group());
    /** The place between both hands, a little further out. */
    const grasp = (out: THREE.Vector3) => { out.addVectors(a.setFromMatrixPosition(L.matrix), b.setFromMatrixPosition(R.matrix)).multiplyScalar(0.5).applyMatrix4(from); const u = out.x - x, v = out.z - z, k = 0.16 / hypot(u, v); out.x += u * k; out.z += v * k; return out; };
    return Object.assign(who, { grasp });
  });
  yield;

  const greens = (it: ReturnType<typeof press>, n: number, r: number, x: number, y: number, z: number, s: number) => range(n).forEach((i) => { const a = i * 2.4, k = (i / n) ** 0.5; leaf(it, [x + sin(a) * k * r, y + (1 - k) * 0.12 * s, z + cos(a) * k * r], a + noise(i, 3) - 0.5, 1.25 - k * 0.7 + noise(i, 5) * 0.3, (0.24 + noise(i, 7) * 0.1) * s, (0.17 + noise(i, 9) * 0.06) * s, i % 9 === 4 ? "#7c4260" : GREENS[i % 4]); });
  // What gets passed around: a bowl of salad and a basket of rolls
  const salad = press().color("#3f7d3e").plate(0.3, 0.02, 0, 0.17, 0, 16); greens(salad, 30, 0.27, 0, 0.17, 0, 1);
  range(5).forEach((i) => salad.color("#cfe3a0").plate(0.065, 0.02, sin(i * 1.3 + 0.4) * 0.2, 0.3 + noise(i, 2) * 0.03, cos(i * 1.3 + 0.4) * 0.2, 10));
  const bowl = own(null, lathe([[0, 0.01], [0.15, 0], [0.18, 0.03], [0.32, 0.13], [0.385, 0.26], [0.36, 0.265], [0.3, 0.17]], TRIM, O, 26), salad.mesh(...range(7).map((i) => ball(0.05, TOMATO, [sin(i * 2.2) * 0.2, 0.3 + noise(i, 4) * 0.05, cos(i * 2.2) * 0.2]))));
  yield;
  const weave = press(); range(4).forEach((k) => weave.color(k % 2 ? "#b98a4e" : OAK).plate(0.3 + k * 0.022, 0.055, 0, k * 0.055, 0, 20, 1.07));
  range(8).forEach((i) => leaf(weave, [sin(i * 0.785) * 0.2, 0.21, cos(i * 0.785) * 0.2], i * 0.785, 0.45, 0.26, 0.26, i % 2 ? C.paper : "#e9d9c2"));
  const bun = (x: number, y: number, z: number, i: number) => { const m = ball(0.115, ["#d29a54", CRUST, "#dcab66"][i % 3], [x, y, z]); m.scale.set(1.15, 0.8, 1); return m; };
  const basket = own(null, weave.color("#e9d9c2").plate(0.3, 0.01, 0, 0.19, 0, 16).mesh(...range(6).map((i) => (i < 5 ? bun(sin(i * 1.257) * 0.17, 0.27, cos(i * 1.257) * 0.17, i) : bun(0, 0.36, 0, i)))));
  yield;

  // The table, with a runner, candles, a pizza and a loaf
  const wicks = [-2.35, -0.72, 1.3, 2.72], board = press().color(WOOD).box(7.2, 0.13, 2.2, 0, TOP - 0.13).color(OAK).box(6.5, 0.12, 1.4, 0, TOP - 0.25).color(C.paper).box(7.3, 0.012, 0.7, 0, TOP);
  [-1, 1].forEach((s) => board.color(OAK).box(0.15, TOP - 0.13, 0.15, s * 3.1, 0, 0.75).box(0.15, TOP - 0.13, 0.15, s * 3.1, 0, -0.75).color(RUST).box(7.3, 0.017, 0.045, 0, TOP, s * 0.28).color(C.paper).box(0.02, 0.36, 0.7, s * 3.64, TOP - 0.36));
  wicks.forEach((x) => board.color(C.gold).plate(0.13, 0.05, x, TOP + 0.014, 0, 16).color(C.paper).plate(0.045, 0.36, x, TOP + 0.06, 0, 12));
  const PIE = [0.32, TOP, 0.02];
  board.color(OAK).plate(0.62, 0.035, PIE[0], TOP + 0.02, PIE[2], 32).color(CRUST).plate(0.54, 0.07, PIE[0], TOP + 0.055, PIE[2], 32).color("#e8b04f").plate(0.48, 0.02, PIE[0], TOP + 0.12, PIE[2], 28);
  range(9).forEach((i) => { const a = i * 2.4, q = 0.12 + i * 0.036; board.color(TOMATO).plate(0.066, 0.014, PIE[0] + sin(a) * q, TOP + 0.14, PIE[2] + cos(a) * q, 10); if (i % 2) leaf(board, [PIE[0] + sin(a + 1.1) * q, TOP + 0.145, PIE[2] + cos(a + 1.1) * q], a, 0.35, 0.13, 0.09, GREENS[1]); });
  board.color("#a5703c"); range(3).forEach((i) => board.box(0.96, 0.006, 0.014, PIE[0], TOP + 0.14, PIE[2], i * PI / 3 + 0.2));
  board.color(OAK).box(1.05, 0.04, 0.46, 1.75, TOP, 0.66, 0.12); range(3).forEach((i) => board.color(CRUST).plate(0.125, 0.034, 2.02 + i * 0.085, TOP + 0.04 + i * 0.02, 0.6 + i * 0.02, 16).color(CREAM).plate(0.106, 0.004, 2.02 + i * 0.085, TOP + 0.074 + i * 0.02, 0.6 + i * 0.02, 16));
  yield;
  // A place each, with something different on every third plate
  const pasta: THREE.Object3D[] = [];
  seats.forEach(([x, z, a], i) => {
    const at = (f: number, s: number) => [x + sin(a) * f + cos(a) * s, z + cos(a) * f - sin(a) * s] as const, far = i ? 0.98 : 0.95, [u, v] = at(far, 0), [n, o] = at(far, 0.36), [f, g] = at(far, -0.36), [c, d] = at(far + 0.3, -0.4);
    board.color([RUST, C.teal][i % 2]).box(0.15, 0.012, 0.34, n, TOP, o, a).color("#c9d3d6").box(0.022, 0.012, 0.3, f, TOP, g, a).color(C.paper).plate(0.25, 0.04, u, TOP, v, 26, 1.3).color("#e4ddc8").plate(0.24, 0.008, u, TOP + 0.036, v, 24);
    if (i % 3 === 0) { board.color("#e8b04f").plate(0.22, 0.035, u, TOP + 0.045, v, 3).color(TOMATO).plate(0.05, 0.012, u, TOP + 0.08, v, 8); leaf(board, [u - 0.06, TOP + 0.08, v], 2, 0.3, 0.12, 0.09, GREENS[1]); }
    if (i % 3 === 1) { range(6).forEach((k) => pasta.push(turn(solid(new THREE.TorusGeometry(0.17 - k * 0.023, 0.024, 5, 16), k % 2 ? "#ecc67c" : "#e3b765", [u + sin(k * 2.3) * 0.022, TOP + 0.065 + k * 0.026, v + cos(k * 2.3) * 0.022]), k * 2, SIDE + 0.12 * sin(k)))); board.color(TOMATO).plate(0.08, 0.035, u, TOP + 0.19, v, 9, 0.6); leaf(board, [u, TOP + 0.22, v], 1, 0.4, 0.12, 0.08, GREENS[1]); }
    if (i % 3 === 2) greens(board, 9, 0.13, u, TOP + 0.045, v, 0.72);
    board.color("#7fc3cf").plate(0.075, 0.17, c, TOP + 0.015, d, 12, 1.12);
  });
  yield;
  const glasses = many(new THREE.CylinderGeometry(0.098, 0.082, 0.29, 14).translate(0, 0.145, 0), 8, "#d8f0ee"); Object.assign(glasses.material, { transparent: true, opacity: 0.4 }); glasses.castShadow = false;
  glasses.place((o, i) => { const [x, z, a] = seats[i], f = (i ? 0.98 : 0.95) + 0.3; o.position.set(x + sin(a) * f - cos(a) * 0.4, TOP + 0.005, z + cos(a) * f + sin(a) * 0.4); });
  const loaf = ball(0.17, CRUST, [1.6, TOP + 0.17, 0.68]); loaf.scale.set(1.9, 0.85, 0.95); loaf.rotation.y = 0.12;
  const feast = board.mesh(loaf, ...pasta, ...seats.slice(1).map(([x, z, a]) => turn(group([x, 0, z], chair(C.honey, H)), a)));
  yield;
  const flames = many(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.9, 1).translate(0, 0.08, 0), 4, CREAM); shines(flames, "#ff9a2e", 0.7);

  // The guide dog lies beside the chair on its handler's left, with its harness on.
  const FUR = "#dcb673", lump = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, color: string = FUR) => { const m = ball(r, color, [x, y, z]); m.scale.set(sx, sy, sz); return m; };
  const strap = press().color("#6b3a22").bar([-0.16, 0.5, 0.2], [0.16, 0.48, 0.2], 0.022).bar([-0.16, 0.5, -0.2], [0.16, 0.48, -0.2], 0.022).color("#f4efe2").bar([0.12, 0.49, 0.2], [-0.34, 0.66, 0.15], 0.018).bar([0.12, 0.49, -0.2], [-0.34, 0.66, -0.15], 0.018).bar([-0.34, 0.66, 0.16], [-0.34, 0.66, -0.16], 0.024).mesh();
  const body = own(null, strap, lump(0.25, -0.12, 0.24, 0, 2.2, 0.98, 1.02), lump(0.262, 0.12, 0.26, 0, 0.2, 1.02, 1.04, "#6b3a22"), lump(0.262, -0.1, 0.26, 0, 0.14, 1.02, 1.03, "#6b3a22"), lump(0.2, 0.4, 0.34, 0, 0.95, 1.3, 0.9), lump(0.17, 0.44, 0.5, 0, 0.62, 0.3, 0.92, RED),
    ...[1, -1].flatMap((k) => [lump(0.065, 0.62, 0.065, k * 0.13, 3.3, 1, 1.05), lump(0.07, 0.84, 0.06, k * 0.13, 1.2, 0.8, 1.05, "#ecd09a"), lump(0.17, -0.42, 0.17, k * 0.19, 1.35, 1, 0.72), lump(0.06, -0.16, 0.06, k * 0.3, 2.2, 0.9, 0.9)]));
  const head = group([0.44, 0.54, 0], own(null, lump(0.165, 0.05, 0.12, 0, 1.02, 0.95, 0.98), lump(0.09, 0.22, 0.06, 0, 1.35, 0.82, 0.98, "#ecd09a"), lump(0.034, 0.34, 0.09, 0, 0.9, 0.8, 1.2, "#241a16"), ...[1, -1].flatMap((k) => [lump(0.021, 0.185, 0.16, k * 0.075, 0.8, 1.1, 1, "#241a16"), turn(group([0, 0.17, k * 0.145], lump(0.085, 0, -0.07, 0, 0.75, 1.35, 0.32, "#b98a4a")), 0, k * -0.2)])));
  const tail = group([-0.62, 0.12, 0], own(null, lump(0.06, -0.2, 0, 0, 3.6, 1, 1)));
  const dog = turn(group([4.44, 0.045, 1.12], body, head, tail), PI + 0.06);
  yield;

  // A paneled wall with two windows on a winter evening, a floor of boards and a rug
  const BACK = -2.95, TALL = 4.9, hall = press().color("#8f6440").box(11.2, 0.14, 5.75, 0, -0.16, -0.12);
  range(13).forEach((i) => hall.color(["#a87a4c", "#9d7044", "#b18253"][(i * 2) % 3]).box(11.2, 0.02, 0.43, 0, -0.02, i * 0.4423 - 2.78));
  range(3).forEach((i) => hall.color(i % 2 ? C.gold : DEEP).box(10.2 - i * 0.3, 0.014, 4.6 - i * 0.3, 0, i * 0.013, 0.12));
  hall.color(C.pine).box(11.2, TALL, 0.2, 0, 0, BACK - 0.1).color(C.deep).box(11.2, 1.42, 0.05, 0, 0, BACK + 0.02).color(C.gold).box(11.2, 0.07, 0.12, 0, 1.42, BACK + 0.04).box(11.3, 0.12, 0.32, 0, TALL, BACK - 0.08);
  range(7).forEach((i) => hall.color("#1d4a4a").box(1.25, 0.9, 0.03, i * 1.52 - 4.56, 0.28, BACK + 0.05));
  yield;
  const PANE = [2.1, 2.05, 1.95], view = (x: number, k: number) => print(PANE[0], PANE[1], (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 2.1); sky.addColorStop(0, "#22376a"); sky.addColorStop(1, "#8d86b8"); c.fillStyle = sky; c.fillRect(0, 0, 2.1, 2.1);
    // A hall across the street with its lights on, and a tree with snow on it
    c.fillStyle = "#43365c"; c.fillRect(k ? 0 : 0.5, 0.95, 1.6, 0.9); c.beginPath(); c.moveTo(k ? 0.5 : 1, 0.95); c.lineTo(k ? 0.8 : 1.3, 0.45); c.lineTo(k ? 1.1 : 1.6, 0.95); c.fill(); c.fillStyle = "#e9eef8"; c.fillRect(k ? 0 : 0.47, 0.92, 1.63, 0.05);
    range(10).forEach((i) => { c.fillStyle = noise(i, k + 3) > 0.35 ? "#ffd98a" : "#5a4c78"; c.fillRect((k ? 0.12 : 0.62) + (i % 5) * 0.29, 1.07 + floor(i / 5) * 0.36, 0.15, 0.22); });
    c.strokeStyle = "#2b2140"; c.lineCap = "round"; const X = k ? 1.78 : 0.3; [[0, 1.95, 0, 0.75, 0.07], [0, 1.35, -0.24, 0.95, 0.04], [0, 1.2, 0.22, 0.8, 0.04], [0, 1, -0.14, 0.62, 0.03], [0, 0.9, 0.12, 0.52, 0.03]].forEach(([a, b, d, e, w]) => { c.lineWidth = w; c.beginPath(); c.moveTo(X + a, b); c.lineTo(X + d, e); c.stroke(); });
    c.fillStyle = "#e9eef8"; c.beginPath(); c.moveTo(0, 1.82); c.quadraticCurveTo(1, 1.7, 2.1, 1.84); c.lineTo(2.1, 2.1); c.lineTo(0, 2.1); c.fill();
  }, [x, PANE[2], BACK + 0.012]);
  const panes = [-2.65, 2.65].map((x, k) => {
    const [w, h, y] = PANE; hall.color(TRIM).box(0.12, h + 0.24, 0.1, x - w / 2 - 0.06, y - 0.12, BACK + 0.05).box(0.12, h + 0.24, 0.1, x + w / 2 + 0.06, y - 0.12, BACK + 0.05).box(w, 0.12, 0.1, x, y + h, BACK + 0.05).box(w + 0.5, 0.09, 0.3, x, y - 0.12, BACK + 0.13).box(0.05, h, 0.05, x, y, BACK + 0.035).box(w, 0.05, 0.05, x, y + h * 0.5, BACK + 0.034).color(C.gold).box(w + 1.1, 0.05, 0.05, x, y + h + 0.24, BACK + 0.2);
    // Curtains, drawn to the sides
    [-1, 1].forEach((s) => range(6).forEach((i) => { const e = (q: number, up: number): V3 => [x + s * (w / 2 - 0.08 + (q / 6) * (0.5 - (up < 0.4 && up > 0.3 ? 0.16 : 0))), y - 0.35 + up * (h + 0.6), BACK + 0.2 + (q % 2) * 0.07], [a, b] = s > 0 ? [i, i + 1] : [i + 1, i]; hall.color(i % 2 ? RUST : "#b5633f").quad(e(a, 0), e(b, 0), e(b, 1), e(a, 1)); }));
    return view(x, k);
  });
  yield;
  // A picture of the hill with four ways up, coats on hooks and a tall plant
  const wire = (t: number): V3 => [mix(-5.3, 5.3, t), TALL - 0.08 - abs(sin(t * PI * 4)) * 0.38, BACK + 0.3];
  const back = hall.color(C.navy).line(wire, 0.015, 56).mesh(
    group([0, 2.35, BACK + 0.03], box(1.05, 1.25, 0.06, C.gold, O, 0), box(0.93, 1.13, 0.05, "#cfe0dc", [0, 0.06, 0.012], 0), card("M-.46 .07L.46 .07L.46 .3L.12 .82L0 .9L-.14 .78L-.46 .32", "#4f8f7a", 0.04, 0.03), ...[-0.33, -0.1, 0.13, 0.34].map((x, i) => card(`M${x} .07L${x + 0.05} .07L${x * 0.5 + (i % 2 ? 0.1 : -0.02)} .42L.02 .8L-.01 .8L${x * 0.5 + (i % 2 ? 0.05 : -0.07)} .42`, CREAM, 0.052, 0.03))),
    box(0.95, 0.09, 0.05, OAK, [4.85, 2.75, BACK + 0.05], 0), ...[RUST, "#3f5f7d"].map((c, i) => group([4.62 + i * 0.5, 1.5, BACK + 0.15], cut(polygon([[-0.23, 0], [0.23, 0], [0.18, 0.75], [0.2, 1.06], [0.06, 1.2], [-0.06, 1.2], [-0.2, 1.06], [-0.18, 0.75]]), 0.12, c, O, 0.02), ...[-1, 1].map((k) => turn(rod(0.05, 0.062, 0.72, c, [k * 0.205, 0.34, 0.02]), 0, 0, k * 0.02)), box(0.02, 0.95, 0.01, C.deep, [0, 0.05, 0.075], 0), box(0.16, 0.1, 0.15, i ? C.gold : CREAM, [0, 1.1, 0.01], 0.03), box(0.09, 0.7, 0.03, i ? C.gold : CREAM, [0.08, 0.45, 0.085], 0.01))),
    group([-4.85, 0, BACK + 0.6], rod(0.28, 0.2, 0.5, C.gold), ...range(13).map((i) => turn(size(card("M0 0Q.16 .55 0 1.15Q-.16 .55 0 0", ["#3f7d5e", "#5d9a6a", "#2f6b57"][i % 3], 0, 0.015, 0, 0.42), 0.95 + noise(i, 4) * 0.75), i * 0.7, 0, (i % 2 ? 1 : -1) * (0.1 + noise(i, 6) * 0.42)))));
  yield;
  const bulbs = many(new THREE.SphereGeometry(0.1, 12, 10).translate(0, -0.12, 0), 20, CREAM); shines(bulbs, "#ff9a2e", 0.55);
  const halos = glows(24, LIT, 0.5);

  // Who hands it on to whom, and when. It goes clockwise around the table.
  const W = 0.07, trips = [{ dish: bowl, by: [0, 1, 2, 3, 4], at: [0.17, 0.35, 0.53, 0.71] }, { dish: basket, by: [6, 7, 0], at: [0.3, 0.56] }], here = new THREE.Vector3(), there = new THREE.Vector3();
  const { model } = swing([-0.5, 0.36, 21.5, -0.1, 1.75, -0.2], [-0.22, 0.42, 20.8, 0.05, 1.75, -0.2], [0.2, 0.31, 20, 0.2, 1.8, -0.1]);
  let odd = 0;
  return {
    root: stage(group(O, back, ...panes, bulbs), enter(group(O, feast, glasses, flames), "stands", 0.06), dog, ...guests, bowl, basket, group(O, halos)),
    ...model,
    update({ p, time, dt, light }) {
      const night = ease(p, 0.05, 0.6), flicker = sin(time * 7) * 0.02 + sin(time * 11.3) * 0.015;
      light.sun = mix(0.8, 0.36, night); light.sky = mix(0.95, 0.74, night); light.cool = night > 0.4 ? "#cdd9ff" : "#f4f8ff"; light.warm = "#ffdcae";
      light.lamp.at[1] = 3.1; light.lamp.at[2] = 0.2; light.lamp.power = (3 + night * 13) * (1 + flicker); light.lamp.color = "#ffb765";
      const pat = ease(p, 0.76, 0.84) + ease(p, 0.02, 0.1) * (1 - ease(p, 0.3, 0.38));
      odd++;
      guests.forEach((who, i) => {
        let holds = 0, gives = 0, twist = 0;
        for (const { by, at } of trips) {
          const j = by.indexOf(i);
          if (j < 0) continue;
          const [from, to] = [at[j - 1] ?? -1, at[j] ?? 2]; holds += ease(p, from - W, from - W * 0.3) * (1 - ease(p, to + W * 0.3, to + W));
          ([[by[j - 1], from], [by[j + 1], to]] as const).forEach(([other, t]) => {
            const near = ease(p, t - W, t - W * 0.2) * (1 - ease(p, t + W * 0.2, t + W));
            if (!near) return;
            // They meet halfway, over the table.
            const [a, b] = [seats[i], seats[other]], mz = (a[1] + b[1]) / 2;
            gives += near; twist += near * toward(i, (a[0] + b[0]) / 2, a[1] === b[1] ? mz * 0.62 : mz);
          });
        }
        // Whoever has their hands full moves on every frame, the others on every second one.
        if (dt && !holds && (i + odd) % 2) return;
        const free = 1 - holds, down = i === 5 ? pat : 0, turns = ease(sin(time * 0.5 + min(i, chat[i]) * 1.7), -0.25, 0.25), says = i < chat[i] ? turns : 1 - turns, fun = (1 - says) * ease(sin(time * 0.37 + i * 2.6 + 1), 0.2, 0.7);
        who.act((k) => [free * (1 - says) * (1 - fun), free * says, free * fun, holds * (1 - gives), holds * gives, 0][k] * (1 - down) + (k === 5 ? down : 0), (q) => {
          // They lean in to whoever they talk to and look at each other.
          const a = toward(i, seats[chat[i]][0], seats[chat[i]][1]), to = clamp(a, -1.15, 1.15) * free * (1 - down);
          q.back[1] += sin(a) * 0.13 * free * (1 - down); q.back[0] += 0.06 * free; q.back[2] += to * 0.3 + twist * 0.88; q.head[2] += to * 0.62 + twist * 0.2;
          q.head[0] += sin(time * 1.9 + i) * 0.04 + sin(time * 9 + i) * 0.03 * fun * free; q.back[0] += sin(time * 9 + i) * 0.012 * fun * free;
          q.armL[2] += sin(time * 2.1 + i * 2) * 0.12 * free * says; q.armR[2] += sin(time * 1.7 + i) * 0.1 * free * says; q.armL[0] += sin(time * 3) * 0.06 * down;
        });
      });
      trips.forEach(({ dish, by, at }) => {
        const k = at.filter((t) => p > t + W * 0.2).length, t = k < at.length ? ease(p, at[k] - W * 0.2, at[k] + W * 0.2) : 0;
        guests[by[k]].grasp(here); if (t) here.lerp(guests[by[k + 1]].grasp(there), t);
        dish.position.copy(here); dish.position.y -= 0.14; dish.rotation.y = k + t;
      });
      flames.place((o, i) => { const s = 0.95 + sin(time * 9 + i * 2) * 0.06; o.position.set(wicks[i], TOP + 0.45, 0); o.scale.set(s, s + sin(time * 13 + i) * 0.1, s); });
      wicks.forEach((x, i) => halos.set(i, x, TOP + 0.53, 0.02, 0.35 + night * 0.4 + flicker, 0.45 + night * 0.35));
      bulbs.place((o, i) => { const [x, y, z] = wire((i + 0.5) / 20), t = pop(p, 0.1 + i * 0.015, 0.2 + i * 0.015); o.position.set(x, y, z); o.scale.setScalar(mix(0.6, 1, t)); halos.set(i + 4, x, y - 0.12, z + 0.1, clamp(t) * (0.5 + sin(time * 1.7 + i * 2) * 0.05), 0.5); });
      // It looks up when it gets a pat, and its tail goes.
      head.rotation.set(0, 0, 0.1 + pat * 0.25 + sin(time * 1.1) * 0.03); tail.rotation.y = sin(time * 7) * 0.3 * pat - 1;
    },
  };
}
export const models: Models = { room, opening, topics, cases, dinner };
