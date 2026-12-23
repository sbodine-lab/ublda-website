import * as THREE from "three";
import { C, STRIDE, WOODS, bench, between, box, clamp, cord, each, ease, enter, grass, group, house, lamppost, mix, noise, paint, poses, pushing, range, roller, sheet, solid, tree, turn, walker, walking, type Frame, type Light, type Look, type Model, type Models, type Pose, type V3, type View } from "./kit";
import { RIDER, SCREENS, TALL, area, block, callBar, classroom, clothes as dress, guest, line, micShape, onScreen, picture, place, route, row, seat, sits, veer, wardrobe, write, type Clothes, type Spot, type Thing } from "./rooms";
import { swing } from "./table";
import { rossHall } from "./ross";
import { INK, PARKER, RITTER, aide, calmly, cuts, during, facade, floor, follow, frames, home, lantern, march, plate, put, roof, route as track, shapeOf, still, stroll } from "./parker";

const { PI, abs, sin, cos, max, min } = Math, UP = PI / 2, v = new THREE.Vector3(), d = new THREE.Vector3();
/** For things too small or too far off to need a shadow. */
const flat = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
/** The one real lamp of a scene. */
const shine = ({ lamp }: Light, at: V3, power: number, color = "#ffcf9a") => Object.assign(lamp, { at, power, color });
const curve = (points: V3[]) => new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
/** A scene, with the camera's way through it: from where, then to what. */
function scene(eyes: V3[], ats: V3[], root: THREE.Group, update: (frame: Frame) => void | boolean): Model {
  const a = curve(eyes), b = curve(ats), view: View = { eye: [0, 0, 0], at: [0, 0, 0] };
  return { root, views: [view, view], look: (p) => { a.getPoint(p, v).toArray(view.eye); b.getPoint(p, v).toArray(view.at); return view; }, alive: true, update };
}

/* B0560 on the night of the first fireside chat. Andrew Parker is on both screens, two hosts with microphones
   sit in front of the class and a third one sits by the white board. */
function* fireside() {
  const LIGHT = "#eccba6", W = 2.74, T = 1.64, LOW = 1.46, z = -4.42, spots: Spot[] = [{ x: 0.85, y: 0, z: -1.05, a: -1.95 }, { x: 1.85, y: 0, z: -0.35, a: -2.05 }, { x: -0.62, y: 0, z: -3.6, a: 0.12 }], level = seat(0, 3.25, 0.1);
  const right = [0, 1].map((k) => row(k, 1)), left = [0, 1].map((k) => row(k, -1)), mid = range(3).map((k) => row(k)), wear = wardrobe(24);
  const cast: [at: Spot, skin: string, clothes: Clothes, look: Look, pose: Pose][] = [
    [mid[0][0], "#e3bd93", dress.stripes("#ece7da", "#b7b1a2"), { hair: "long", tint: "#5a3820" }, sits.listen],
    [mid[0][4], LIGHT, dress.plain("#e9e3d4"), { hair: "bun", tint: "#8a4f2a" }, sits.write],
    [left[0][0], "#c08a55", dress.plain("#1f2227"), { hair: "long", tint: "#1c1714" }, sits.chin],
    [left[0][2], "#6a4227", dress.zip("#3f7a6b", "#dfe6ea"), { hair: "short", tint: "#17120f" }, sits.listen],
    [right[0][0], LIGHT, dress.hoodie("#5f8f4e"), { hair: "short", tint: "#3b2416" }, sits.type],
    [left[1][1], "#94613a", dress.plain("#23262c"), { hair: "short", tint: "#17120f", glasses: true }, sits.listen],
    [left[1][3], "#e3bd93", dress.hoodie("#4a4f58"), { hair: "long", tint: "#2a1a12" }, sits.crossed],
    [right[1][1], "#8a5a3c", dress.plain("#b3543c"), { hair: "curls", tint: "#17120f" }, sits.listen],
    [right[1][3], LIGHT, dress.shirt("#a98f6c", "#5d5648"), { hair: "short", tint: "#4a2f1c" }, sits.chin],
    [mid[1][1], LIGHT, dress.shirt("#7f7362", "#3f4a44"), { hair: "short", tint: "#33211a" }, sits.lap],
    [mid[1][3], "#dcb27c", dress.plain("#c9d3d6"), { hair: "bob", tint: "#1c1714" }, sits.type],
    [mid[1][6], "#6a4227", dress.plain("#a63f34"), { hair: "wrap", tint: "#d9a441" }, sits.write],
    [mid[2][2], "#c08a55", dress.zip("#2f5570", "#dfe6ea"), { hair: "short", tint: "#17120f" }, sits.listen],
    [mid[2][5], LIGHT, dress.hoodie("#ece7da"), { hair: "curls", tint: "#5a3820" }, sits.chin],
    [mid[2][8], "#e3bd93", dress.plain("#2f6b57"), { hair: "long", tint: "#b0793f" }, sits.listen],
  ];
  const of = (thing: Thing, ...n: number[]) => n.map((i): [Thing, Spot] => [thing, cast[i][0]]);
  const hall = yield* classroom("slate", { empty: [right[0][2]], loose: spots, brought: [...of("laptop", 4, 10), ...of("notes", 1, 11), ...of("bottle", 0, 3, 7, 9, 12, 14), ...of("cup", 5, 13), ...of("phone", 2, 6, 9), ...of("coat", 6, 12), ...of("bag", 10, 14), ["pizza", left[0][1]], ["papers", mid[0][2]], ["papers", mid[2][7]], ["bottle", mid[0][3]]] });
  yield;
  // Parker's bright office, inside the window of the call
  const x0 = 0.24, y0 = 0.17, w = W - 0.48, h = 1.23, places = SCREENS.slate.map((x): V3 => [x, LOW, z]);
  const office = picture(W, T, 220, (c) => {
    block(c, "#1d2130", 0, 0, W, T);
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.translate(x0, y0);
    const wall = c.createLinearGradient(0, 0, w, h); wall.addColorStop(0, "#dfe6ef"); wall.addColorStop(1, "#f3f5f8"); block(c, wall, 0, 0, w, h);
    block(c, "#23262d", 0.66, -0.05, 0.52, 0.3, 0.01); block(c, "#3a3f49", 0.68, -0.03, 0.48, 0.26);
    // A framed picture, and a shelf with books, a plant and a box
    block(c, "#1f2126", 1.46, 0.04, 0.26, 0.18); block(c, "#f2efe6", 1.485, 0.065, 0.21, 0.13); block(c, "#7f9ab0", 1.52, 0.09, 0.14, 0.08);
    for (const x of [1.62, 2.1]) line(c, "#4a3527", 0.024, x, 0.32, x, h);
    [0.52, 0.78, 1.04].forEach((y, k) => { block(c, "#8a6038", 1.6, y, 0.52, 0.026); range(k === 1 ? 4 : 6).forEach((i) => { const t = 0.12 + noise(i, k) * 0.06; block(c, ["#c8553a", "#e8e2d2", "#2f5f86", "#d2a54b", "#3f7a6b"][(i + k) % 5], 1.65 + i * 0.05, y - t, 0.042, t); }); });
    block(c, "#5d8f5a", 1.93, 0.9, 0.12, 0.13, 0.05); block(c, "#d8893f", 1.92, 0.4, 0.14, 0.12);
    // A dark table with a sheet of paper
    area(c, "#4b5160", 0, 0.86, 0.72, 0.72, 0.98, 0.8, 0.36, 1.12, 0, 1.12); area(c, "#fbfaf5", 0.22, 0.86, 0.5, 0.79, 0.64, 0.83, 0.38, 0.92); line(c, "#2c303a", 0.03, 0.92, 0.84, 0.92, h);
    c.restore();
    block(c, "#5fc08b", W - 0.9, 0.06, 0.05, 0.05, 0.02); block(c, "#cfd3dc", W - 0.82, 0.072, 0.4, 0.026, 0.01); block(c, "#cfd3dc", 0.12, 0.072, 0.62, 0.026, 0.01);
  }, places, 1.6);
  yield;
  const bar = picture(W, 0.26, 200, (c) => { callBar(c, 0, 0.02, W, 0.24, "#1d2130", "#eef0f4"); block(c, "#1d2130", 0, 0, W, 0.03); }, places.map(([x, y]): V3 => [x, y, z + 0.17]), 1.4);
  const tag = picture(0.56, 0.1, 260, (c) => { block(c, "#14161dcc", 0, 0, 0.56, 0.1, 0.02); write(c, "Andrew Parker", 0.28, 0.053, 0.066, "#ffffff", "center"); }, places.map(([x, y]): V3 => [x - 0.82, y + 0.29, z + 0.172]), 1.4);
  yield;
  const parker = wardrobe(1)(1, LIGHT, dress.zip("#8f8a8e", "#2f3238", "#2c3440", "#9fc0de"), { hair: "short", tint: "#6b4628" });
  yield;
  const both = onScreen(parker, places.map(([x, y]): V3 => [x + 0.22, y + 0.28, z + 0.075]), 1.82, 0.6, 1.45);
  yield;
  const hosts = yield* each([
    () => wear(TALL, LIGHT, dress.zip("#93a1ad", "#4a5560", "#23272e"), { hair: "short", tint: "#5a3a22" }),
    () => wear(TALL * 1.02, "#e6c299", dress.zip("#1f2b4a", "#c9d0da", "#23272e"), { hair: "curls", tint: "#4a2f1c" }),
    () => wear(TALL, LIGHT, dress.zip("#26282d", "#b9bcc0", "#a58f6b"), { hair: "short", tint: "#2a1c14" }),
  ], (make, i) => guest(make(), spots[i]));
  hosts.slice(0, 2).forEach((who) => who.hands.R.add(micShape()));
  const wheeler = guest(wear(RIDER, "#c08a55", dress.hoodie("#c4704a", "#33424d"), { ride: true, hair: "bob", tint: "#1c1714" }), level, true), rolls = route([[2, -5.95], [4.1, -5.95], [4.68, -5.5], [4.66, -4.3], [4.3, -3.1], [3.75, -2.2], [level.x, level.z]]);
  yield;
  const class_ = yield* each(cast, ([at, tone, clothes, look, pose], i) => Object.assign(flat(guest(wear(TALL * (0.95 + noise(i, 5) * 0.08), tone, clothes, look), at)), { sits: pose }));
  const { model } = swing([-0.3, 0.3, 18.6, 0, 1.4, -1.6], [-0.32, 0.36, 22.8, 0.5, 0.8, -0.5], [-0.16, 0.33, 22, 0.4, 0.8, -0.6]), ASKS = 3;
  let odd = 0;
  const root = group([0, 0, 0], enter(group([0, 0, 0], hall, group([0, 0.1, 0], office, bar, tag, both, ...hosts, wheeler, ...class_)), "whole"));
  return {
    root, ...model,
    update({ p, time, dt, light }: Frame) {
      odd++;
      light.sun = 0.54; light.sky = 0.94; light.cool = "#eef3ff"; shine(light, [-1.4, 2.4, -1.6], 5, "#ffedc9");
      // A host asks, Parker answers with both hands, and then someone in the class has a question.
      const hello = 1 - ease(p, 0.12, 0.2), asks = ease(p, 0.24, 0.3) * (1 - ease(p, 0.46, 0.52)), says = ease(p, 0.48, 0.56), hand = ease(p, 0.66, 0.74), u = sin(time * 1.9), v = sin(time * 2.6 + 1), nod = max(0, sin(time * 2.4)) ** 2 * 0.12;
      const quiet: Pose = { armL: [0.5, 0.12, 1.5, 0.7], armR: [0.5, 0.12, 1.5, 0.7], head: [nod * asks, 0, -0.18], back: [0.08] }, talk: Pose = { armL: [0.55 + u * 0.12, 0.3, 1.7 + v * 0.18, 0.1], armR: [0.6 - v * 0.12, 0.3, 1.65 + u * 0.2, 0.1], head: [0.05 + v * 0.05, u * 0.05, -0.15 + u * 0.12], back: [0.12 + u * 0.03] };
      parker.pose(between(between(quiet, talk, says), { armL: [0.5, 0.12, 1.5, 0.7], armR: [0.1, 1.0, 2.15 + sin(time * 6) * 0.2, -UP], head: [0, 0.06, -0.1] }, hello));
      const a = clamp((p - 0.02) / 0.22), far = clamp(a / 0.85) * rolls.long, way = rolls.at(far), screen = SCREENS.slate[0];
      wheeler.visible = a > 0.02;
      if (a < 1) { place(wheeler, { ...way, a: veer(way.a, level.a, ease(a, 0.82, 1)) - UP }); wheeler.stir(); wheeler.roll(far, min(1, (rolls.long - far) * 2)); } else { place(wheeler, { ...level, a: level.a - UP }); wheeler.face(sits.lap, 2.4, -5); }
      hosts.forEach((who, i) => { if (!dt || (i + odd) % 2) who.face(i === 0 ? between(sits.lap, sits.talk, asks) : i === 1 ? { ...sits.lap, armR: [0.4, 0.1, 1.2, 0.5] } : sits.lap, screen + (i === 1 ? asks * 3 : 0), i === 1 ? mix(-5, 0, asks) : -4.4 + (i === 2 ? 0.8 : 0), -0.12 + (i ? 0 : u * 0.03 * asks)); });
      const [host, asker] = [spots[0], cast[ASKS][0]];
      class_.forEach((who, i) => {
        if (dt && (i + odd) % 3) return;
        // Everyone looks at the screen nearer to them, or at whoever asks.
        const near = who.at.x < 0.8 ? screen : SCREENS.slate[1], turnTo = i === ASKS ? 0 : hand * (noise(i, 9) > 0.45 ? 0.8 : 0), busy = who.sits === sits.write || who.sits === sits.type;
        who.face(i === ASKS ? between(who.sits, sits.right, hand) : who.sits, mix(mix(near, host.x, asks * 0.8), asker.x, turnTo), mix(mix(-4.4, host.z - 0.4, asks * 0.8), asker.z, turnTo), busy && sin(time * 0.35 + i * 1.7) < 0.2 ? 0 : (busy ? -0.24 : -0.08) + sin(time * 1.1 + i) * 0.015);
      });
    },
  };
}

/* Parker walks out of Ross, past the law school and an apartment building, to a house
   where Tad Ritter waits. The town is as small as the Ross building on a table. */
function* path() {
  const K = 0.46, HOUSE: [number, number, number, number] = [4.15, 0.01, -0.55, -0.55], small = <T extends THREE.Object3D>(o: T, k = K) => { o.scale.multiplyScalar(k); return o; };
  const ross = put(yield* rossHall(1.12), -4.05, 0, 0, 0.55);
  yield;
  // The law school has columns, tall windows and a ramp beside the steps
  const bays = [-188, -94, 94, 188], tall = lantern(bays.map((x) => `bw 50 170 2 ${x} 70 91`).join("|") + "|bw 92 214 2 0 20 91|" + [-1, 1].map((s) => `bw 2 170 52 ${s * 241} 70 -110|bw 2 170 52 ${s * 241} 70 10`).join("|"));
  const law = small(put(group([0, 0, 0], still("bu 620 20 420 0 0 -10|bu 210 13 30 0 0 215|bu 210 7 30 0 0 245|bc 480 320 260 0 20 -40|bs 486 10 266 0 20 -40|" + range(6).map((i) => { const x = -240 + i * 96; return `oc 16 19 284 ${x} 32 160|bc 46 12 46 ${x} 20 160|bc 46 12 46 ${x} 316 160`; }).join("|") + "|bc 570 38 420 0 328 0|bs 590 8 436 0 366 0|" + bays.map((x) => `bw 4 170 3 ${x} 70 92|bw 50 3 3 ${x} 150 92|bs 62 6 8 ${x} 64 93|bs 62 8 6 ${x} 240 93`).join("|") + "|bs 12 226 8 -52 20 93|bs 12 226 8 52 20 93|bs 128 12 10 0 246 93|bn 3 214 3 0 20 93|" + [-1, 1].flatMap((s) => [-110, 10].map((z) => `bs 5 6 62 ${s * 242} 64 ${z}|bs 5 6 62 ${s * 242} 240 ${z}|bw 3 170 4 ${s * 242} 70 ${z}`)).join("|") + "|sn -300 22 291 -300 96 291|sn -420 12 291 -420 86 291|sn -535 3 291 -535 77 291|sn -535 77 291 -300 96 291|sn -300 96 291 -112 96 291|sn -112 20 291 -112 96 291|bu 200 20 92 -210 0 246|on 12 16 18 -150 374 0 2 300",
    plate([[-2.95, 3.74], [2.95, 3.74], [0, 4.9]], 3.9, "c"), plate([[-3.15, 3.72], [0, 4.96], [3.15, 3.72], [3.15, 3.9], [0, 5.14], [-3.15, 3.9]], 4.3, "n"), plate([[-5.5, 0], [-3.1, 0.2], [-3.1, 0]], 0.92, "u", 2.46)), tall, put(picture(5.7, 0.38, 120, (c) => { block(c, INK.c, 0, 0, 5.7, 0.38); write(c, "Law School", 2.85, 0.2, 0.27, C.navy, "center", 600); }), 0, 3.28, 2.11)), -1.1, 0, -2.3, 0.12));
  yield;
  // Affordable apartments. The floors light up one after another
  const cols = [-140, 0, 140], floors = [[0], [1, 2], [3, 4]].map((list) => lantern(list.flatMap((f) => [...(f ? cols : [-140, 140]).map((x) => `bw 74 84 2 ${x} ${44 + f * 138} 151`), ...[-75, 60].flatMap((z) => [-1, 1].map((s) => `bw 2 84 70 ${s * 221} ${44 + f * 138} ${z}`))]).join("|") + (list[0] ? "" : "|bw 92 100 2 0 6 151")));
  const flats = small(put(group([0, 0, 0], still("bb 440 696 300 0 0 0|bc 450 9 310 0 132 0 5 0 138|bc 456 22 316 0 696 0|be 420 4 280 0 700 0|bu 90 40 60 -90 700 -40|be 124 30 60 90 704 20|dl 24 60 744 20 3 34|" + range(5).flatMap((f) => (f ? cols : [-140, 140]).map((x) => { const y = 44 + f * 138; return `bn 3 84 3 ${x} ${y} 152|bc 86 5 9 ${x} ${y - 5} 153|bc 82 5 5 ${x} ${y + 84} 153`; })).join("|") + "|" + [[-140, 1], [140, 2], [-140, 3], [140, 4]].map(([x, f]) => { const y = 30 + f * 138; return `bc 112 6 56 ${x} ${y} 178|bn 112 4 4 ${x} ${y + 48} 204|bn 3 48 3 ${x - 54} ${y + 4} 204 9 13.5|bn 3 4 52 ${x - 54} ${y + 48} 178|bn 3 4 52 ${x + 54} ${y + 48} 178|bo 30 14 16 ${x + 30} ${y + 6} 192|dl 13 ${x + 24} ${y + 26} 192 2 14`; }).join("|") + "|bn 130 7 64 0 118 178|bn 6 112 6 -58 6 204 2 116|bn 3 100 3 0 6 153|bc 104 6 5 0 106 153|ba 130 6 90 0 0 190|dl 20 -150 16 178 3 0|dl 20 130 16 178 2 34"), ...floors), 1.75, 0, -2.35, -0.18));
  yield;
  // Their own house, an ordinary one
  const own = yield* home(1.8, 1.98, 3.05, false, "h", "n", [[0, 0, 98, 160], [-114, 64, 72, 88], [114, 64, 72, 88], [0, 216, 38, 38]], "ba 374 8 236 0 -8 -114|bt 13 88 4 -161 64 2|bt 13 88 4 161 64 2|bb 40 96 40 96 240 -150|bo 80 14 18 -114 40 13|bo 80 14 18 114 40 13|dr 8 -142 57 15 7 9|dr 8 87 57 15 7 9|bw 140 7 46 0 184 22|bnm 5 5 46 64 178 22",
    "bh 350 194 3 0 0 -106|bf 350 1.5 104 0 -1 -54|bt 96 32 42 -114 0 -84|bt 96 32 12 -114 28 -98|bo 76 44 30 114 0 -84|ow 10 16 18 114 58 -84|ot 7 5 14 114 44 -84|be 44 34 3 0 120 -103|bs 36 26 1 0 124 -101|oo 2 6 20 0 178 -56|ow 11 18 17 0 163 -56", () => []);
  const leaf = put(still("be 94 156 5 47 0 0|bh 62 58 1 47 86 3|bh 62 48 1 47 20 3|dg 3.5 84 78 5"), -0.47, 0, -0.02), home_ = small(put(group([0, 0, 0], ...own.parts, leaf), ...HOUSE));
  yield;
  // A smooth footpath with a way in to every door
  const lane = cord([[-2.95, 0, 0.92], [-2.5, 0, 1.12], [-1.9, 0, 0.75], [-1.1, 0, 0.02], [-0.2, 0, -0.3], [0.8, 0, -0.38], [1.7, 0, -0.28], [2.5, 0, 0.12], [3.16, 0, 0.62]], 0.26, INK.a);
  lane.scale.y = 0.05; lane.position.y = -0.004; lane.castShadow = false;
  const spur = (x: number, z: number, w: number, long: number, a: number) => put(still(`ba ${w} 1.4 ${long} 0 -0.4 0`), x, 0, z, a), plaza = still("oa 62 62 1.6 0 -0.4 0");
  yield;
  const trees = yield* each([[-6, -1.2, 1], [-2.75, -2.6, 1.15], [0.35, -3.3, 1.2], [3.2, -2.9, 1.1], [5.75, -1.3, 0.95], [5.5, 1.5, 0.7], [-5.3, 2.2, 0.75]], ([x, z, h], i) => still("", put(tree(i % 2 ? INK.v : C.pine, h), x, 0, z)));
  const green = still("dl 14 -40 5 130 6 17|di 5 -36 17 134 6 17|dg 5 -46 16 136 6 17|dl 11 226 4 150 4 16|dw 4 230 13 154 4 16", ...[[-1.75, 1.5, 2.9], [1.35, 0.55, 3.4]].map(([x, z, a]) => put(small(bench()), x, 0, z, a)), ...[[-1.25, 0.62], [0.3, 0.32], [2.35, 0.85]].map(([x, z]) => put(small(lamppost(2.3)), x, 0, z)));
  yield;
  const [top, skin, , look] = PARKER, parker = walker(top, skin, K, look), ritter = walker(RITTER[0], RITTER[1], K * 1.02, RITTER[3]);
  parker.add(put(still("bb 28 38 15 0 0 0|bo 22 16 6 0 4 -9|bk 28.6 2 15.6 0 26 0"), 0, 0.62, -0.21));
  yield;
  const root = group([0, 0, 0], floor("", put(solid(new THREE.CylinderGeometry(6.75, 6.6, 0.26, 72), INK.l), 0, -0.14, 0)), lane, floor("", spur(-1.02, -0.68, 96, 60, 0.12), spur(1.68, -0.88, 58, 84, -0.18), spur(3.68, 0.14, 50, 96, -0.55), put(plaza, 3.36, 0, 0.62)), ross, law, flats, home_, ...trees, green, parker, ritter);
  root.children[0].position.z = -0.4; root.children[0].scale.z = 0.8;
  yield;
  const start = track([[-3.24, 0.135, 0.28], [-3.06, 0.135, 0.58], [-2.9, 0, 0.92], [-2.5, 0, 1.12], [-1.9, 0, 0.75], [-1.1, 0, 0.02], [-0.2, 0, -0.3], [0.8, 0, -0.38], [1.7, 0, -0.28], [2.5, 0, 0.12], [3.2, 0, 0.54]]), long = start.getLength(), meet = track([[4, 0.02, -0.3], [3.85, 0.02, -0.06], [3.7, 0.02, 0.3], [3.52, 0.02, 0.69]]);
  return scene([[-0.7, 2.1, 7.4], [-0.2, 2.2, 8], [0.9, 2.5, 8.6], [2.4, 1.7, 5.4], [-0.3, 5.7, 22.4]], [[-3.5, 1.15, 0.2], [-1.5, 1.1, -0.5], [1.1, 1.35, -0.7], [3.2, 0.75, 0.3], [-0.45, 1.3, -0.4]], root, ({ p, time, light }) => {
    // Past one building after another, a little slower at every door
    const t = 0.44 * ease(p, 0.02, 0.32) + 0.27 * ease(p, 0.32, 0.5) + 0.29 * ease(p, 0.5, 0.72), walks = min(1, t * 24, (1 - t) * 24) * (1 - 0.35 * max(0, 1 - abs(p - 0.32) * 24, 1 - abs(p - 0.5) * 24)), u = min(t, 0.9999), shake = sin(time * 5) * 0.05 * ease(sin(time * 0.9), 0, 0.4), ready = ease(p, 0.72, 0.77);
    start.getPointAt(u, parker.position); start.getTangentAt(u, d); parker.position.y = max(parker.position.y, 0.012); parker.rotation.y = veer(Math.atan2(d.x, d.z), UP, ready);
    const grip: Pose = { armR: [0.92 + shake, 0.02, 0.35 + shake, 0.12], armL: [0.05, 0.13, 0.2], head: [0.05] }, look_: Pose = { ...walking(t * long / (STRIDE * K), walks), head: [-0.08, 0, 0.35 * (1 - abs(1 - 2 * ease(p, 0.12, 0.3)))] };
    parker.pose(between(look_, grip, ready));
    // Tad Ritter steps out of the house and they shake hands
    const out = ease(p, 0.56, 0.74), open = ease(p, 0.52, 0.6);
    meet.getPointAt(min(out, 0.9999), ritter.position); meet.getTangentAt(min(out, 0.9999), d); ritter.rotation.y = veer(Math.atan2(d.x, d.z), -UP, ease(out, 0.85, 1)); ritter.pose(between(walking(out * 1.1 / (STRIDE * K), min(1, out * 9, (1 - out) * 9)), grip, ready)); ritter.visible = open > 0;
    leaf.rotation.y = 1.7 * open;
    // Lights come on as Parker gets there
    ross.light(0.5 * (1 - ease(p, 0.3, 0.6)) + 0.3); tall.lit(0.15 + 0.75 * ease(p, 0.14, 0.26), light); floors.forEach((o, i) => o.lit(0.1 + 0.8 * ease(p, 0.36 + i * 0.05, 0.44 + i * 0.05), light)); own.lit(0.2 + 0.7 * ease(p, 0.54, 0.66), light);
    light.from = [mix(-9, 6, p), 13, 11]; shine(light, [3.6, 0.7, 0.9], 1.2 * ready);
  });
}

/* Someone who needs a home looks at a run-down house with steps in front. Nestidd buys
   it, a crew paints it and builds a ramp, an agency leases it and two people move in. */
function* street() {
  const Y = 0.05, F = 0.22, W = 1.75, H = 2, FOOT = 3.35, HOLES = [[-25, 0, 98, 160], [-120, 60, 80, 94], [92, 60, 104, 94, 1]];
  const HOUSE: [number, number, number] = [0.1, Y + F, -0.3], show = (o: THREE.Object3D, t: number) => { o.visible = t > 0.002; o.scale.setScalar(max(t, 0.001)); };
  // Every part of the house that gets a new color: walls, roof, trim, doors and shutters, lawn
  const coats = [["#aeb0a4", C.paper], ["#747b80", C.teal], ["#8d8f86", "#ffffff"], ["#7b7568", C.gold], ["#a3915a", INK.l]], hues = coats.map(([c]) => paint(c)), hue = new THREE.Color();
  const tinted = (i: number, ...shape: Parameters<typeof shapeOf>) => { const m = new THREE.Mesh(shapeOf(...shape), hues[i]); m.castShadow = m.receiveShadow = true; return m; };
  const tilt = Math.atan2(1.44, 1.55), slope = (x: number, t: number, high: number, o: THREE.Object3D) => { o.position.set(x, 1.86 + 1.44 * t + high * cos(tilt), 0.4 - 1.55 * t + high * sin(tilt)); o.rotation.x = tilt; return o; };
  const walls = tinted(0, "bwm 8 200 102 171 0 -60", facade([[-W, 0], [W, 0], [W, H], [-W, H]], HOLES, "w"), plate([[-W, 0], [W, 0], [W, H], [-W, H]], 1.2, "w", -1.7), turn(plate([[0, H], [2.3, H], [1.15, 3.1]], W * 2, "w"), UP));
  yield;
  const shingles = range(8).map((i) => { const o = slope(0, (i + 0.5) / 8, 0.03, box(W * 2 + 0.36, 0.035, 0.3, C.paper, [0, 0, 0], 0)); o.rotation.x -= 0.09; return o; });
  const top = tinted(1, "", roof([[-0.4, H - 0.14], [1.15, 3.3], [2.6, H - 0.14]], W * 2 + 0.3, "t", 0, true), ...shingles), trim = tinted(2, "bwm 9 200 9 172 0 2|bw 366 9 5 0 180 38" + frames(HOLES)), shutters = tinted(3, "bg 14 94 4 -170 60 2|bg 14 94 4 31 60 2");
  yield;
  const leaf = put(tinted(3, "bg 94 156 5 47 0 0|bh 62 56 1 47 86 3|bh 62 48 1 47 20 3|dn 3.5 84 78 5"), -0.72, 0, -0.02), loose = put(tinted(3, "bg 14 94 4 0 -94 0"), 1.54, 1.54, 0.03), lawn = tinted(4, "bl 386 3 460 8 3 -80");
  const base = still("ba 358 22 240 0 -22 -114|bb 42 100 42 95 262 -170"), room = lantern("bh 340 190 3 0 0 -106|bf 340 1.5 104 0 -1 -54|bt 104 30 46 94 0 -74|bt 104 40 14 94 28 -94|bg 26 22 10 70 32 -66|be 50 38 3 96 104 -103|bs 40 28 1 96 109 -101|bo 44 70 26 -122 0 -84|ow 9 15 18 -122 88 -84|ot 7 5 18 -122 70 -84|oo 2 6 30 -20 160 -60|ow 11 18 18 -20 146 -60");
  yield;
  // What is wrong with it: boards on a window, a tarp on the roof, weeds and steps
  const boards = put(still("", ...[[-0.3, 0.06], [0.02, -0.09], [0.32, 0.13]].map(([y, a]) => turn(cuts(`bo 112 17 3 0 ${y * 100} 0|dk 2 -48 ${y * 100 + 8} 2 2 96`), 0, 0, a))), -1.2, 1.02, 0.11);
  const tarp = slope(0.75, 0.42, 0.09, still("by 128 2 96 0 0 0|bb 22 9 11 -52 2 38 2 104|bb 22 9 11 -52 2 -40 2 104")), bare = slope(-1, 0.3, 0.075, still("bk 46 2 26 0 0 0|bk 34 2 24 16 0 -26|bk 24 2 22 78 0 -44"));
  const weeds = grass(110, (i) => { const x = noise(i, 5) * 3.6 - 1.7; return [x > -0.85 && x < 0.55 ? x - 1.1 : x, Y, noise(i, 6) * 1.2 + 0.26]; }, (i) => [INK.l, "#b9a24a", INK.x, "#8a7f3f"][i % 4], 0.42);
  const steps = put(still("ba 110 14.5 34 0 0 -17", turn(cuts("bu 114 7.5 36 0 14.5 -17"), 0, 0, 0.012), turn(cuts("ba 112 8 34 0 0 17"), 0.05, 0, -0.03), cuts("ba 98 3 116 0 0 92")), -0.15, Y, 0.1);
  yield;
  // The sign, and the board that Parker hangs below it
  const plank = (text: string, w: number, h: number, ink: string, back: string) => sheet(w, h, (c) => { c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `500 ${h * 0.46}px ClubSans, Arial, sans-serif`; c.fillText(text, w / 2, h * 0.54); }, [0, 0, 0], back);
  const sign = put(group([0, 0, 0], still("bw 8 172 8 -52 0 0|bw 112 7 7 6 156 0|bn 1.5 8 1.5 -28 148 0 2 72|bn 1.5 12 1.5 -28 94 0 2 72"), put(plank("For Sale", 0.92, 0.44, "#fffdf6", INK.r), 0.08, 1.05, 0)), -2.05, Y, 1.05), sold = plank("Sold", 0.84, 0.28, C.navy, C.honey);
  yield;
  // One unit up for every thirteen along
  const ramp = put(still(range(6).map((i) => { const x = -95 + i * 86, y = 22 * min(1, (335 - x) / 280); return `sn ${x + 95} ${y} 80 ${x + 95} ${y + 74} 80`; }).join("|") + "|sn 0 96 80 150 96 80|sn 150 96 80 430 74 80|sn 0 60 80 150 60 80|sn 150 60 80 430 38 80|sn 300 10 -20 300 84 -20|sn 430 0 -20 430 74 -20|sn 300 84 -20 430 74 -20" + range(15).map((i) => `|bo 8.4 1 99 ${5 + i * 10} 21.6 30`).join(""),
    plate([[0, 0], [0, F], [1.5, F], [4.3, 0]], 1, "f", 0.3), plate([[0, 0], [0, F + 0.06], [1.5, F + 0.06], [4.3, 0.06], [4.3, 0]], 0.05, "n", 0.825)), -0.95, Y, 0);
  const planting = still("ba 96 3 180 390 5 70|dl 15 -150 10 26 5 30|di 5 -148 22 32 5 30|dg 5 -136 21 34 4 30|dl 14 205 9 104 5 26|dw 5 205 20 110 5 26");
  yield;
  const ladder = still("bom 5 262 6 22 0 0" + range(8).map((i) => `|bo 44 3.4 5 0 ${24 + i * 31} 0`).join("")), LEAN = 0.24, work = group([0, Y, 0], put(ladder, -1.2, 0, 0.74), still("bc 170 1 110 -125 0 88|ot 12 10 20 -178 1 96|ow 10.5 10.5 1 -178 20.5 96|bo 150 7 9 -290 44 100|so -350 0 92 -346 46 100|so -350 0 108 -346 46 100|so -230 0 92 -234 46 100|so -230 0 108 -234 46 100"));
  ladder.rotation.x = -LEAN;
  yield;
  const parker = walker(...PARKER), agent = aide(WOODS[3], "bob");
  agent.hands.L.add(still("bg 3 28 36 1 -30 2"));
  yield;
  const crew = yield* each([[INK.q, WOODS[1]], [C.gold, WOODS[4]]], ([color, skin], i) => walker(color, skin, 1, { hair: "cap", legs: C.deep, shoes: i ? INK.r : C.gold }));
  crew[0].hands.R.add(still("bo 3 40 3 0 -32 0|bu 26 9 9 0 -40 0")); crew[1].hands.R.add(still("bo 3 24 3 0 -14 6|bn 6 7 16 0 -18 8"));
  yield;
  const resident = roller(C.pine, C.sand, C.navy, 1, { hair: "curls", tint: "#5a3a22" }), keys = put(still("cg 4.5 1.4 0 -6 0|bg 2.2 11 1.2 -2.4 -20 0|bg 5 2 1.2 -1 -20 0|cg 3 1.4 -2.4 -9 0|bh 2.2 10 1.2 3 -19 1|bh 5 2 1.2 4.4 -19 1|ch 3 1.4 3 -9 1"), 0, -0.02, 0.03), bag = put(still("bb 16 34 28 0 0 0|bo 17 13 21 -1 4 0|bk 16.6 2 28.6 0 24 0"), -0.27, 0.42, 0);
  resident.add(bag); resident.hands.R.add(keys);
  yield;
  const friend = walker(INK.i, WOODS[2], 1, { hair: "long", tint: INK.k, legs: C.navy });
  friend.hands.R.add(still("bk 2.5 7 2.5 0 -9 -7 2 0 0 14|bk 2.5 2.5 16 0 -3 0|bb 16 38 52 0 -47 0|bk 16.8 6 6 0 -47.4 -23.6 2 0 0 47|bk 16.8 6 6 0 -14.6 -23.6 2 0 0 47|bg 16.6 4 3 0 -20 -10 2 0 0 20"));
  yield;
  const around = yield* each([-1, 1], (s) => put(house(s < 0 ? { wall: C.mint } : { wall: C.sand, roof: C.pine, door: C.navy }, 1.66), s < 0 ? -4.75 : 5.75, Y, -1.1));
  yield;
  const ground = floor("bl 1350 24 540 50 -19 -110|ba 1350 23.5 100 50 -19 210|ba 90 3 120 -475 4 100|ba 90 3 120 575 4 100|bn 1350 14 130 50 -19 325|bh 90 0.8 8 -540 -5 325 7 180" + range(9).map((i) => `|bu 1 0.6 100 ${i * 155 - 540} 4 210`).join(""));
  yield;
  const waiting = track([[1.05, 0, 2.1], [1.9, 0, 2.2], [3, 0, 2.2], [4, 0, 2]]), home_ = track([[4, 0, 2], [4.35, 0, 1.35], [4.15, 0, 0.6], [3.4, 0, 0.3], [2, 0, 0.3], [0.3, 0, 0.3], [-0.1, 0, 0.32]]), half = waiting.getLength(), long = half + home_.getLength();
  const buying = track([[-6, Y, 2.3], [-4.2, Y, 2.15], [-2.85, Y, 1.42]]), leaving = track([[-2.85, Y, 1.42], [-3.2, Y, 1.7], [-3.05, Y, 1.9]]), joining = track([[-6, Y, 1.8], [-4.6, Y, 1.5], [-2.9, Y, 1.35], [-2.31, Y, 2.22]]), moving = track([[6.1, Y, 2.35], [5, Y, 2.25], [3.85, Y, 1.4]]);
  const root = group([0, 0, 0], ground, ...around, ...[-2.65, 2.95, -6, 7].map((x, i) => put(tree(i % 2 ? INK.v : C.pine, 1.7), x * 0.99, Y, -2.9)), lawn, put(group([0, 0, 0], base, walls, top, trim, shutters, loose, leaf, room, boards, tarp, bare), ...HOUSE), steps, weeds, ramp, planting, sign, sold, work, parker, agent, ...crew, resident, friend);
  yield;
  const [bought, built, leased] = [calmly(2.2), calmly(2.4), calmly(2.8)], eyes: [View, View][] = [
    [{ eye: [-4.4, 4.2, 16.4], at: [-0.1, 1.3, 0.3] }, { eye: [2.6, 4, 17], at: [-0.1, 1.3, 0.3] }], [{ eye: [-4, 3, 13], at: [-1.3, 1.2, 0.6] }, { eye: [0.6, 3, 13.4], at: [-1.3, 1.2, 0.6] }],
    [{ eye: [-3, 3.9, 14.6], at: [0.4, 1.35, 0.4] }, { eye: [3.4, 3.9, 15], at: [0.4, 1.35, 0.4] }], [{ eye: [-3, 3.6, 14.4], at: [0.5, 1.25, 0.5] }, { eye: [3.4, 3.6, 14.8], at: [0.5, 1.25, 0.5] }]];
  const model: Model = {
    root, views: [{ eye: [0, 0, 0], at: [0, 0, 0] }, { eye: [0, 0, 0], at: [0, 0, 0] }], alive: true,
    update({ step, on, time, dt, light }) {
      const blend = follow(model, eyes, on), buy = bought(clamp(step), dt), fix = built(clamp(step - 1), dt), move = leased(clamp(step - 2), dt), near = (t: number) => min(1, t * 9), old = 1 - ease(fix, 0.1, 0.35);
      light.from = [-7, 12, 13]; light.lamp.at = blend((i) => [i === 1 ? -2 : -0.1, 1.5, 1.5]); light.lamp.power = 1.6 * ease(move, 0.6, 1);
      // Old things go, then new paint goes on from the roof down
      hues.forEach((m, i) => m.color.set(coats[i][0]).lerp(hue.set(coats[i][1]), ease(fix, 0.25 + [0.12, 0, 0.2, 0.3, 0.1][i], 0.62 + [0.12, 0, 0.2, 0.3, 0.1][i])));
      [boards, tarp, bare, steps].forEach((o, i) => show(o, clamp(old * 1.6 - i * 0.15))); weeds.scale.y = old + 0.001; weeds.visible = old > 0; loose.rotation.z = 0.3 * old;
      ramp.visible = fix > 0.3; ramp.scale.x = ease(fix, 0.3, 0.85) + 0.001; planting.scale.y = ease(fix, 0.7, 1) + 0.001; planting.visible = fix > 0.7;
      const open = ease(move, 0.3, 0.6); leaf.rotation.y = -1.75 * open; room.lit(0.4 * fix + 0.6 * ease(move, 0.2, 0.7), light);
      // Parker hangs the board, then makes room. At last Parker and the agency shake hands on the lease
      const hung = ease(buy, 0.72, 0.9), shake = sin(time * 5) * 0.05 * ease(sin(time * 0.9), 0, 0.4), grip: Pose = { armR: [0.92 + shake, 0.02, 0.35 + shake, 0.12], armL: [0.05, 0.13, 0.2], head: [0.05] }, hold: Pose = { armL: [0.95, 0.02, 0.55, 0.25], armR: [0.95, 0.02, 0.55, 0.25], head: [0.1] };
      parker.scale.setScalar(near(buy) + 0.0001);
      if (move < 0.02) stroll(parker, buying, ease(buy, 0, 0.72), 1.5, 1.75, between(hold, { ...poses.relaxed, head: [-0.08, 0, -0.1] }, ease(buy, 0.9, 1)), hold); else stroll(parker, leaving, ease(move, 0.02, 0.5), 1.75, UP, between(poses.stand, grip, ease(move, 0.5, 0.7)));
      const give = new THREE.Vector3(sin(parker.rotation.y) * 0.5, 0.66, cos(parker.rotation.y) * 0.5).add(parker.position);
      sold.position.set(mix(give.x, -1.97, hung), mix(give.y, Y + 0.66, hung), mix(give.z, 1.05, hung)); sold.rotation.y = mix(parker.rotation.y - 0.4, 0, hung); show(sold, near(buy) * (1 - ease(move, 0, 0.2))); show(sign, 1 - ease(move, 0, 0.2));
      agent.scale.setScalar(near(move) + 0.0001); stroll(agent, joining, ease(move, 0, 0.78), 1.4, -UP, between(poses.stand, grip, ease(move, 0.72, 0.9)));
      // The painter rolls paint on the front, the builder fixes the rail at the end of the ramp
      const here = near(fix) * (1 - ease(move, 0, 0.12)), roll = sin(time * 2.2), foot = 0.55;
      show(work, here); crew.forEach((o) => o.scale.setScalar(here + 0.0001));
      crew[0].position.set(-1.2, Y + foot * cos(LEAN), 0.74 - foot * sin(LEAN) + 0.24); crew[0].rotation.y = PI; crew[0].pose({ legL: [0.12, 0.03, 0.12], legR: [0.5, 0.03, 0.95], armL: [1.25, 0.08, 0.5], armR: [1.75 + roll * 0.25, 0.12, 0.6 - roll * 0.3], back: [0.06], head: [-0.2, 0, -0.1] });
      crew[1].position.set(2.75, Y, 1.42); crew[1].rotation.y = PI + 0.5; crew[1].pose({ legL: [1.42, 0.05, 1.5], legR: [-0.05, 0.05, 1.5], drop: 0.27, back: [0.12], armL: [1.2, 0.1, 0.3, 0.1], armR: [1.35 + 0.12 * sin(time * 7), 0.02, 0.6], head: [0.05] });
      // The one who waited goes up the ramp first and shows the keys
      const s = half * ease(fix, 0.05, 0.75) + (long - half) * ease(move, 0.02, 0.86), way = s < half ? waiting : home_, u = s < half ? s / half : (s - half) / (long - half), up = s < half ? 0 : F * clamp((FOOT - way.getPointAt(u, v).x) / 2.8), going = during(ease(fix, 0.05, 0.75)) + during(ease(move, 0.02, 0.86)), done = ease(move, 0.8, 0.95);
      way.getPointAt(u, resident.position); way.getTangentAt(u, d); resident.position.y = Y + up;
      const along = Math.atan2(-d.z, d.x), rest = move > 0.5 ? -1.05 : fix > 0.5 ? 2.3 : 2.5;
      resident.rotation.set(0, veer(rest, along, going), up > 0.001 && up < F - 0.001 ? Math.atan(F / 2.8) : 0); resident.roll(s, going);
      if (going < 0.02) resident.pose(between({ ...pushing(0, 0), head: [-0.1, 0, 0.1] }, { ...pushing(0, 0), armR: [0.6, 0.75, 1.2 + sin(time * 2) * 0.05, -0.1], head: [0, 0.06, -0.15] }, done));
      show(keys, 1.25 * ease(move, 0.8, 0.9)); keys.rotation.x = 1.6;
      friend.scale.setScalar(near(clamp(move * 2 - 0.5)) + 0.0001); stroll(friend, moving, ease(move, 0.25, 1), -1.5, -1.2, { armR: [0.02, 0.1, 0.05], armL: [0.3, 0.1, 0.7, 0.2], head: [-0.06, 0, -0.1] }, { armR: [0.02, 0.1, 0.05] });
      return true;
    },
  };
  return model;
}

/* An office with three counters. Parker takes a growing pile of papers from one to the
   next, the last clerk stamps it and outside someone goes up the ramp to an open door. */
function* rules() {
  const Y = 0.05, F = 0.15, TOP = 0.7, desks = [-4.1, -2.05, 0];
  // Binders from wall to wall
  const shelf = (k: number) => still(`bo 622 4 26 -216 ${118 + k * 46} -212|` + range(69).flatMap((i) => { const h = 27 + noise(i, k + 1) * 8, x = -522 + i * 9; return noise(i, k + 4) > 0.9 ? [] : [`b${"ntebrgcyav"[Math.floor(noise(i, k + 7) * 10)]} 8 ${h} 20 ${x} ${122 + k * 46} -210|bw 5 8 0.6 ${x} ${132 + k * 46} -200`]; }).join("|"));
  const shelves = yield* each([0, 1, 2], shelf);
  yield;
  const stack = (x: number, z: number, n: number, y: number) => range(n).map((i) => `b${i % 4 === 2 ? "h" : i % 2 ? "w" : "c"} ${26 + noise(i, x) * 3} 3.6 ${35 + noise(i, z) * 3} ${x + (noise(i, 3) - 0.5) * 4} ${y + i * 3.7} ${z + (noise(i, 9) - 0.5) * 4}`).join("|");
  // The number of each counter, as on a screen in a waiting room
  const digits = [[[1, 0], [1, 1]], [[0, 0], [1, 1], [2, 0], [2, 1], [2, 2]], [[1, 0], [1, 1], [2, 0], [2, 1], [2, 2]]], number = (i: number, x: number) => digits[i].map(([kind, b]) => { return kind === 2 ? `bh 11 3 1 ${x} ${23 + b * 11.5} -28.5` : `bh 3 13 1 ${x + (i ? (kind ? 5.5 : -5.5) : 0)} ${24 + (i === 1 ? (kind ? 1 : 0) : b) * 11.5} -28.4`; }).join("|");
  const counters = yield* each(desks, (x, i) => { const X = x * 100; return still(`bt 154 ${TOP * 100 - 5} 46 ${X} 0 -58|bw 164 5 60 ${X} ${TOP * 100 - 5} -58|bn 40 40 2 ${X} 18 -34|${number(i, X)}|bn 28 22 3 ${X + 40} ${TOP * 100 + 6} -70|bj 24 18 1 ${X + 40} ${TOP * 100 + 8} -72|bn 5 8 5 ${X + 40} ${TOP * 100} -70|${stack(X + 64, -62, 7 + i * 4, TOP * 100)}|bk 96 2 24 ${X} 40 -78`); });
  yield;
  const office = still("bf 723 24 440 -178.5 -19 -10|ba 723 262 10 -178.5 5 -232|bu 709 88 2 -178.5 5 -226|bw 709 5 4 -178.5 92 -225|ba 10 262 225 -535 5 -118|ba 10 262 205 178 5 -128"
    + `|be 60 124 44 138 5 -196|bw 50 2 1 138 40 -173.5 3 0 38|bg 12 3 2 138 30 -173 3 0 38|oo 13 16 30 146 5 -66|dl 24 146 58 -66|dp 18 156 80 -70|dl 15 136 84 -60|${stack(-306, -190, 18, 5)}|${stack(-104, -190, 24, 5)}|${stack(-86, -150, 9, 5)}|${stack(88, -192, 15, 5)}`);
  yield;
  // The clock over the shelves goes round while Parker waits
  const clock = still("cn 25 5 0 0 0|cw 21 6 0 0 0.5|bn 2 5 1 0 14 6.4|bn 2 5 1 0 -19 6.4|bn 5 2 1 16 -1 6.4|bn 5 2 1 -16 -1 6.4"), hands = [15, 10].map((h, i) => still(`bn ${2 + i} ${h} 1 0 -2 ${7 + i * 0.6}`));
  yield;
  const front = yield* home(1.6, 1.98, 3, false, "j", "n", [[2, 0, 98, 160], [-98, 66, 62, 86], [100, 66, 62, 86], [0, 214, 36, 36]], "ba 330 15 230 0 -15 -114|bt 12 86 4 -140 66 2|bt 12 86 4 142 66 2|bb 38 90 38 86 224 -150|bo 70 14 16 -98 44 12|bo 70 14 16 100 44 12|dr 7 -124 60 14 7 9|dg 7 74 60 14 7 9",
    "bh 312 194 3 0 0 -106|bf 312 1.5 104 0 -1 -54|oo 34 34 4 -86 44 -58|oo 4 4 44 -86 0 -58|ow 9 15 18 -86 66 -58|bt 90 34 40 92 0 -84|bt 90 34 12 92 30 -98|be 40 30 3 0 120 -103|bs 32 22 1 0 124 -101|oo 2 5 20 6 178 -56|ow 10 17 16 6 164 -56", () => []);
  const leaf = put(still("bg 94 156 5 47 0 0|bo 62 56 1 47 86 3|bo 62 48 1 47 20 3|dn 3.5 84 78 5"), -0.45, 0, -0.02);
  yield;
  // One unit up for every thirteen along
  const outside = still("bl 385 24 440 430 -19 -10|ba 110 2.5 200 293 5 70|dl 14 366 11 156 5 26|di 5 368 22 160 5 26" + range(4).map((i) => { const x = 345 + i * 66.7, y = 5 + 15 * min(1, i / 3); return `|sn ${x} ${y} 128 ${x} ${y + 74} 128`; }).join("") + "|sn 345 79 128 545 94 128|sn 345 46 128 545 60 128|sn 545 94 128 610 94 128|sn 545 60 128 610 60 128|sn 610 20 128 610 94 128|sn 610 94 128 610 94 44|sn 610 60 128 610 60 44",
    plate([[3.45, Y], [5.45, Y + F], [6.15, Y + F], [6.15, 0]], 0.94, "a", 0.82), plate([[3.45, 0], [3.45, Y + 0.05], [5.45, Y + F + 0.05], [6.15, Y + F + 0.05], [6.15, 0]], 0.05, "n", 1.31));
  yield;
  const parker = walker(...PARKER);
  yield;
  const clerks = yield* each([[INK.i, WOODS[3], { hair: "curls" }], [C.pine, C.sand, { hair: "none", glasses: true, beard: true, tint: INK.a }], [INK.b, WOODS[1], { hair: "bun", glasses: true, tint: INK.k }]] as [string, string, Look][], ([top, skin, look]) => walker(top, skin, 1, { legs: C.navy, ...look }));
  yield;
  const resident = roller(C.gold, WOODS[2], C.navy, 1, { hair: "bob", power: true });
  yield;
  // The pile and what the first two clerks add to it
  const sheaf = (color: string, k: number) => still(`b${color} 27 1.6 36 0 0 0|` + range(3).map((i) => `bw ${26 - i * 0.4} 1.4 ${35 - i * 0.3} ${noise(i, k) * 2 - 1} ${1.6 + i * 1.4} ${noise(i, k + 2) * 2 - 1}`).join("|") + range(6).map((i) => `|bn ${i ? 17 - noise(i, k) * 5 : 10} 0.3 1.2 -1 5.8 ${i * 4.4 - 11}`).join(""));
  const papers = [sheaf("n", 1), sheaf("t", 2), sheaf("r", 3)], seal = still("or 8.5 8.5 0.5 5 6 7|ow 7 7 0.4 5 6.3 7|sr 1.5 7 7 4 7 9.5|sr 4 7 9.5 9 7 3.5"), pile = group([0, 0, 0], ...papers, seal), stamp = still("bk 9 3 12 0 -13 0|ob 2 3 8 0 -10 0|db 3.6 0 -1 0");
  clerks[2].hands.R.add(stamp); seal.castShadow = false;
  yield;
  const root = group([0, 0, 0], floor("", office, put(outside, -0.55, 0, 0)), ...shelves, ...counters, put(clock, 1.38, 2.02, -2.24), put(group([0, 0, 0], ...hands), 1.38, 2.02, -2.24), ...front.parts.map((o) => put(o, 4.55, Y + F, 0.3)), put(group([0, 0, 0], leaf), 4.55, Y + F, 0.3), put(tree(C.pine, 1.3), 2.6, Y, -2.3), parker, ...clerks.map((o, i) => put(o, desks[i], Y, -1.18)), resident, pile);
  yield;
  const way = track([[2.4, 0, 1.62], [2.5, 0, 1.1], [2.95, 0, 0.84], [4.05, 0, 0.84], [4.45, 0, 0.8], [4.57, 0, 0.42], [4.57, 0, 0.1]]);
  return {
    root, views: [{ eye: [-5, 5.4, 18.5], at: [-0.1, 1.3, 0] }, { eye: [5, 4.8, 19.6], at: [0.1, 1.3, 0] }], alive: true,
    update({ p, time, light }) {
      // Parker lays the pile on a counter, a clerk adds to it and Parker takes it along
      const at = [0.13, 0.33, 0.52], till = [0.23, 0.42, 0.7], rest = desks.map((_, i) => ease(p, at[i] - 0.005, at[i] + 0.02) * (1 - ease(p, till[i] - 0.02, till[i] + 0.005))), laid = rest.reduce((a, b) => a + b), a = 2.7, hold: Pose = { armL: [0.72, 0.03, 0.95, 0.2], armR: [0.72, 0.03, 0.95, 0.2] };
      march(parker, p, [[-0.06, -5.2, Y, 1.3, UP], ...desks.flatMap((x, i) => [[at[i], x - 0.45, Y, 0.05, a], [till[i], x - 0.45, Y, 0.05, a]] as [number, number, number, number, number][]), [0.84, 2.05, Y, 0.75, UP - 0.2]], between({ ...poses.stand, ...hold, head: [0.1] }, { ...poses.stand, armL: [0.75, 0.05, 0.4], armR: [0.75, 0.05, 0.4], head: [0.16] }, laid), hold);
      const added = [1, ease(p, 0.16, 0.2), ease(p, 0.355, 0.395)], turn_ = parker.rotation.y;
      pile.position.set(parker.position.x + sin(turn_) * (0.36 + 0.38 * laid), Y + mix(0.68, TOP, laid), parker.position.z + cos(turn_) * (0.36 + 0.38 * laid)); pile.rotation.y = turn_ + PI;
      papers.forEach((o, i) => { const t = added[i], side = 1 - t; o.visible = i < 1 || p > at[i - 1] - 0.12; o.position.set(-0.42 * side, i * 0.062 * t + 0.1 * sin(t * PI), -0.12 * side); if (i && t < 0.001) { pile.worldToLocal(o.position.set(desks[i - 1] - 0.32, Y + TOP, -0.75)); } });
      // The third clerk stamps the papers
      const hits = [0.565, 0.605, 0.645], down = max(...hits.map((h) => 1 - ease(abs(p - h), 0.002, 0.018))), ready = ease(p, 0.53, 0.56) * (1 - ease(p, 0.66, 0.69));
      seal.position.y = 0.124; seal.visible = p > hits[0];
      clerks.forEach((o, i) => { const give = i < 2 ? sin(PI * ease(p, at[i] + 0.02, at[i] + 0.09)) : 0, near = ease(p, at[i] - 0.08, at[i]) * (1 - ease(p, till[i], till[i] + 0.08)), idle: Pose = { armL: [0.75, 0.05, 0.75, 0.3], armR: [0.75, 0.05, 0.75 + 0.05 * sin(time * 3 + i * 2) * (1 - near), 0.3], head: [mix(0.3, 0.08, near) + sin(time * 1.1 + i) * 0.03, 0, 0.1 - near * 0.2], back: [0.05] };
        o.pose(i < 2 ? between(idle, { ...idle, armR: [1.05, -0.02, 0.35, 0.2], back: [0.2], head: [0.25, 0, -0.1] }, give) : between(idle, { ...idle, armL: [0.8, 0.02, 0.5, 0.2], armR: [mix(1.5, 1.33, down), 0, mix(1.1, 0.7, down), 0.1], back: [mix(0.1, 0.16, down)], head: [0.3] }, ready)); });
      stamp.rotation.x = ready * mix(2.5, 1.9, down); hands.forEach((o, i) => { o.rotation.z = -(i ? 0.6 + p * 4.6 : p * 55); });
      // Then the door opens and the one who waited goes up
      const open = ease(p, 0.72, 0.82), go = ease(p, 0.76, 0.98), x = way.getPointAt(go, v).x; way.getTangentAt(go, d);
      leaf.rotation.y = 1.7 * open; front.lit(0.35 + 0.65 * open, light); light.lamp.at = [4.15, 1.5, 1.3]; light.lamp.power = 2 * open;
      resident.position.set(x, Y + F * clamp((x - 2.9) / 2), v.z); resident.rotation.set(0, veer(2.7, Math.atan2(-d.z, d.x), ease(go, 0.01, 0.15)), x > 2.9 && x < 4.85 ? F / 2 * (1 - ease(go, 0.6, 0.72)) : 0); resident.roll(go * 3.4, during(go));
      light.from = [-7, 12, 13];
      return true;
    },
  } satisfies Model;
}

/* A student ends a video call with Parker, packs up and goes up a long ramp to a
   community center, where someone holds the door. */
function* advice() {
  const Y = 0.05, F = 0.3, HOUSE: [number, number, number] = [2.75, Y + F, 0.05];
  // A low brick building with a front of glass
  const front = yield* home(2.6, 2.35, 0, false, "b", "n", [[0, 0, 104, 166], [-160, 50, 164, 116, 1], [158, 50, 160, 116, 1]], "bn 542 16 260 0 235 -112|bu 548 6 266 0 250 -112|bu 60 30 44 120 256 -150|bn 62 4 46 120 286 -150|bw 150 8 62 0 190 30|bnm 5 5 62 70 183 30|ba 524 30 230 0 -30 -114|bw 520 5 3 0 30 4",
    "bh 512 232 3 0 0 -106|bf 512 1.5 104 0 -1 -54|bo 150 5 30 -160 56 -90|bo 150 5 30 -160 100 -92|" + range(11).map((i) => `b${"rtgbewhqcny"[i]} ${8 + noise(i, 1) * 4} ${14 + noise(i, 2) * 14} 12 ${-226 + i * 13} 61 -90`).join("|") + "|" + range(9).map((i) => `o${"rhwtqbgec"[i]} 5.5 5.5 ${13 + noise(i, 4) * 3} ${-224 + i * 15} 105 -90`).join("|") + "|be 110 68 3 164 108 -103|bw 30 38 1 128 122 -101|bh 26 30 1 164 126 -101|bi 28 34 1 200 122 -101|bo 130 5 44 162 52 -56|bw 26 16 20 128 57 -56|bg 22 20 18 158 57 -58|bw 24 14 20 190 57 -54|oo 2 6 26 -160 206 -50|ow 12 20 18 -160 188 -50|oo 2 6 26 158 206 -50|ow 12 20 18 158 188 -50", () => []);
  const leaf = put(still("bn 98 162 5 -49 0 0|bj 70 118 1 -49 30 3|bj 70 118 1 -49 30 -3|bg 3 40 5 -88 66 4"), HOUSE[0] + 0.49, HOUSE[1], HOUSE[2] - 0.06), name = picture(2.6, 0.36, 200, (c) => { block(c, C.navy, 0, 0, 2.6, 0.36); write(c, "Community center", 1.3, 0.19, 0.25, "#fffdf6", "center"); }, [[HOUSE[0], HOUSE[1] + 1.99, HOUSE[2] + 0.62]]);
  yield;
  // One unit up for every twelve along, with a rail on both sides
  const ramp = still(range(7).map((i) => { const x = -170 + i * 87, y = 5 + 30 * min(1, (x + 170) / 360); return `sn ${x} ${y} 128 ${x} ${y + 76} 128`; }).join("|") + "|sn -170 81 128 190 111 128|sn -170 46 128 190 76 128|sn 190 111 128 352 111 128|sn 190 76 128 352 76 128|sn 352 35 128 352 111 128|sn -170 5 20 -170 81 20|sn -80 12.5 20 -80 88.5 20|sn 10 20 20 10 96 20|sn -170 81 20 10 96 20|sn -170 46 20 10 61 20|ba 180 30 110 440 5 74|sn 352 111 128 528 111 128|sn 352 76 128 528 76 128|sn 440 35 128 440 111 128|sn 528 35 128 528 111 128|sn 528 111 128 528 111 20|sn 528 76 128 528 76 20",
    plate([[-1.7, Y], [1.9, Y + F], [3.5, Y + F], [3.5, 0]], 1.1, "a", 0.74), ...[1.31, 0.165].map((z) => plate([[-1.7, 0], [-1.7, Y + 0.06], [z > 1 ? 1.9 : 0.14, Y + (z > 1 ? F : 0.153) + 0.06], ...(z > 1 ? [[5.3, Y + F + 0.06], [5.3, 0]] : [[0.14, 0]]) as [number, number][]], 0.05, "n", z)));
  yield;
  // The table under a tree, and a board with posters
  const yard = floor("bl 1160 24 620 20 -19 -10|ba 170 2.5 140 -255 5 90|ba 195 2.5 230 -437.5 5 78|oo 10 13 44 -428 7.5 44|oo 62 62 5 -428 51 44|bn 9 118 9 -215 5 -78|bn 9 118 9 -95 5 -78|bo 128 86 7 -155 50 -78|bn 138 6 14 -155 134 -78|dl 14 220 11 154 9 36|di 5 224 22 158 9 36",
    put(bench(INK.o, 1.4), -4.9, Y, -1.5), put(lamppost(2.3), -3.35, Y, -1.45), ...[[-4.9, -0.75], [-0.3, -2.1]].map(([x, z], i) => put(tree(i ? INK.v : C.pine, i ? 1.7 : 1.95), x, Y, z)));
  const poster = picture(1.16, 0.76, 200, (c) => {
    block(c, "#d9b98a", 0, 0, 1.16, 0.76);
    ([[0.05, 0.06, 0.48, 0.64, "#fffdf6"], [0.6, 0.05, 0.24, 0.3, C.honey], [0.88, 0.09, 0.22, 0.28, C.mint], [0.6, 0.42, 0.5, 0.28, "#f3d9d2"]] as [number, number, number, number, string][]).forEach(([x, y, w, h, color]) => { block(c, color, x, y, w, h, 0.01); block(c, INK.r, x + w / 2 - 0.012, y + 0.015, 0.024, 0.024, 0.012); });
    write(c, "Volunteer", 0.29, 0.2, 0.095, C.navy, "center", 600); range(4).forEach((i) => block(c, "#9fb1b8", 0.11, 0.33 + i * 0.08, i === 3 ? 0.2 : 0.36, 0.025)); write(c, "Internships", 0.85, 0.56, 0.075, C.navy, "center", 600);
  }, [[-1.55, 0.55, -0.735]], 1.05);
  yield;
  // The laptop, with Parker on the screen
  const lid = put(group([0, 0, 0], still("bn 54 35 2 0 0 0"), picture(0.5, 0.31, 420, (c) => { block(c, "#dfe6ef", 0, 0, 0.5, 0.31); block(c, "#8a6038", 0.36, 0.1, 0.12, 0.006); block(c, "#c8553a", 0.38, 0.05, 0.014, 0.05); block(c, "#2f5f86", 0.4, 0.058, 0.014, 0.042); block(c, "#d2a54b", 0.42, 0.054, 0.014, 0.046); block(c, "#7f9ab0", 0.04, 0.05, 0.09, 0.07); }, [[0, 0.02, 0.012]], 1.35)), 0, 0.02, -0.17);
  const caller = wardrobe(1)(1, "#eccba6", dress.zip("#4a7fb0", "#2f3238", "#2c3440", "#9fc0de"), { hair: "short", tint: "#6b4628" }), call = onScreen(caller, [[0, 0.115, 0.016]], 0.3, 0.62, 1.3);
  lid.add(call);
  yield;
  const laptop = put(group([0, 0, 0], still("bu 54 2 35 0 0 0|bn 46 0.6 16 0 2 -4"), lid), -4.02, Y + 0.51, 0.5, -0.12), things = put(still("be 26 4 34 0 0 0|bh 24 4 32 1 4 1|br 25 4 33 0 8 -1"), -4.56, Y + 0.51, 0.2, 0.3), cup = put(still("ow 4.5 3.6 11 0 0 0|ok 4 4 0.6 0 10.6 0"), -3.82, Y + 0.51, 0.16);
  yield;
  const student = roller(C.gold, WOODS[2], C.navy, 1, { hair: "curls", tint: INK.k, legs: "#3a4a63" }), bag = put(still("bt 17 36 30 0 0 0|be 18 14 22 -1 4 0|bk 17.6 2 30.6 0 26 0"), -0.27, 0.42, 0);
  student.add(bag);
  yield;
  const host = walker(INK.q, WOODS[4], 1, { hair: "short", tint: "#1d1a18", legs: INK.z });
  const root = group([0, 0, 0], yard, ramp, ...front.parts.map((o) => put(o, ...HOUSE)), leaf, name, poster, laptop, things, cup, student, put(host, HOUSE[0] + 0.18, HOUSE[1], HOUSE[2] - 0.72, -0.2));
  yield;
  const way = track([[-4.72, 0, 1.12], [-4.45, 0, 1.42], [-3.7, 0, 1.3], [-2.5, 0, 0.86], [-1.6, 0, 0.75], [0.4, 0, 0.75], [2, 0, 0.75], [2.38, 0, 0.68], [2.6, 0, 0.5]]), long = way.getLength(), idle = pushing(0, 0);
  return scene([[-2.6, 2.1, 5.4], [-2, 2.7, 8.6], [0.6, 4.4, 16.6], [3.6, 4.6, 18.6]], [[-4, 0.75, 0.5], [-3.2, 0.95, 0.5], [-0.3, 1.25, 0.3], [0.1, 1.3, 0.3]], root, ({ p, time, light }) => {
    // Parker talks, the student nods, writes and closes the laptop
    const u = sin(time * 1.9), w = sin(time * 2.6 + 1), shut = ease(p, 0.2, 0.27), reach = ease(p, 0.15, 0.2) * (1 - ease(p, 0.27, 0.3)), go = ease(p, 0.3, 0.86), rolling = during(go), nod = max(0, sin(time * 2.4)) ** 2 * 0.12 * (1 - shut);
    caller.pose({ armL: [0.55 + u * 0.12, 0.3, 1.7 + w * 0.18, 0.1], armR: [0.6 - w * 0.12, 0.3, 1.65 + u * 0.2, 0.1], head: [0.05 + w * 0.05, u * 0.05, u * 0.12], back: [0.06 + u * 0.03] });
    lid.rotation.x = mix(-0.22, 1.56, shut); call.visible = shut < 0.6;
    const x = way.getPointAt(go, v).x, on = x > -1.7 && x < 1.9; way.getTangentAt(go, d);
    student.position.set(x, Y + F * clamp((x + 1.7) / 3.6), v.z); student.rotation.set(0, veer(0.72, Math.atan2(-d.z, d.x), ease(go, 0.005, 0.1)), on ? Math.atan(1 / 12) : 0); student.roll(go * long, rolling);
    const greet = ease(p, 0.86, 0.92);
    if (rolling < 0.02) student.pose(between({ ...idle, armL: [0.55, 0.05, 1, 0.4], armR: [0.7, 0.02, 0.9 + 0.04 * sin(time * 7), 0.35], head: [0.12 + nod, 0, 0.05] }, go < 0.5 ? { ...idle, armL: [1.05, 0.05, 0.35, 0.2], armR: [1.05, 0.05, 0.35, 0.2], back: [0.2], head: [0.15] } : { ...idle, head: [-0.12, 0, 0.1] }, go < 0.5 ? reach : greet)); student.updateWorldMatrix(true, false);
    // The laptop comes along on the lap
    const taken = ease(p, 0.265, 0.3), lap = student.localToWorld(d.set(0.27, 0.49, 0)); laptop.position.set(-4.02, Y + 0.51, 0.5).lerp(lap, taken); laptop.position.y += 0.05 * sin(taken * PI); laptop.rotation.y = mix(-0.12, student.rotation.y - UP, taken);
    // Someone opens the door and says hello
    const open = ease(p, 0.66, 0.77); leaf.rotation.y = -1.7 * open; host.visible = open > 0; front.lit(0.55 + 0.35 * open, light); shine(light, [2.7, 1.8, 1.5], 1.5 * open);
    host.pose(between(poses.stand, { armL: [0.04, 0.13, 0.2], armR: [0.1, 1, 2.1 + 0.18 * sin(time * 5) * (1 - ease(p, 0.93, 1)), -UP], head: [0.12, 0.05, 0] }, ease(p, 0.74, 0.8) * (1 - ease(p, 0.93, 0.98))));
    light.from = [-7, 12, 13];
  });
}

export const models: Models = { fireside, path, street, rules, advice };
