import * as THREE from "three";
import { C, box, chair, clamp, crowdShapes, each, ease, group, many, mix, noise, pushing, range, roller, rod, seated, sheet, solid, turn, walker, type Frame, type Mover, type Pose, type V3 } from "./kit";
import { BLUE, CREAM, DEEP, RUST, SKIN, TAU, TOMATO, actor, card, disc, lathe, own, press, sit } from "./table";

/* The two places in Justice Bernstein's cases: accessible seats in a football stadium and an airport gate. */
const { PI, sin, cos, atan2, max, min, floor } = Math;
const O: V3 = [0, 0, 0], SLATE = "#33424d", BRICK = "#a9583c";
/** A place and the people in it, who play their part of the scene. `t` runs from 0 to 1. */
type Place = { root: THREE.Group; cast: THREE.Group; play: (t: number, frame: Frame) => void };

/** Something printed on one side: a sign, a screen or a picture on a wall. */
export function print(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at = O, back: string = C.paper) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), sheet(w, h, draw, O, back).material[4]);
  face.position.set(...at); face.receiveShadow = true;
  return face;
}
/** Words in the middle of something printed. */
export const words = (text: string, w: number, h: number, ink: string, tall = 0.62) => (c: CanvasRenderingContext2D) => {
  c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `500 ${h * tall}px ClubSans, Arial, sans-serif`; c.fillText(text, w / 2, h * 0.54);
};

/** The deck at the front of the stand has places for wheelchairs with a seat for a friend beside each, and nothing between them and the field. */
export function* stadium(): Generator<void, Place> {
  const H = 1.15, DECK = 1, EDGE = 0.75, CONCRETE = "#b7c2c3", TURF = "#5f9a58";
  // The rows behind it, as [height, back, front]
  const rows = range(4).map((k) => [1.5 + k * 0.46, -1.85 - k * 0.66, -1.2 - k * 0.66]);
  const m = press();
  rows.forEach(([y, from, to]) => {
    m.color(CONCRETE).box(7.45, y, to - from, -0.775, 0, (from + to) / 2).color(DEEP).box(7.45, 0.3, 0.02, -0.775, y - 0.3, to + 0.005).color(BLUE).box(7.35, 0.05, 0.24, -0.775, y + 0.31, from + 0.24);
    range(7).forEach((k) => m.color(SLATE).box(0.05, 0.31, 0.16, k * 1.1 - 4.1, y, from + 0.24));
  });
  // The deck, its padded front and a low rail
  m.color("#efe6d0").box(9, DECK, EDGE + 1.2, 0, 0, (EDGE - 1.2) / 2).color(DEEP); range(6).forEach((i) => m.box(1.46, DECK - 0.16, 0.08, i * 1.5 - 3.75, 0, EDGE + 0.04)); m.color(C.gold).box(9, 0.1, 0.1, 0, DECK - 0.1, EDGE + 0.03).color("#dfe6e4");
  range(10).forEach((i) => m.box(0.035, 0.62, 0.035, i * 0.98 - 4.41, DECK, EDGE - 0.06)); [0.24, 0.43, 0.6].forEach((y) => m.box(8.86, 0.03, 0.03, 0, DECK + y, EDGE - 0.06));
  // A level way in from the concourse behind
  const IN = -2.52; m.color("#efe6d0").box(1.4, DECK, 2.64, 3.65, 0, IN).color(CONCRETE).box(0.14, 3, 2.64, 2.95, 0, IN).box(0.2, 3, 2.64, 4.4, 0, IN).box(1.65, 0.7, 2.64, 3.67, 2.9, IN).color("#f8dfa6").box(1.4, 1.9, 0.04, 3.65, DECK, -3.82);
  m.color(BRICK).box(9.1, 4.2, 0.2, 0, 0, -3.94).color(C.paper).box(9.2, 0.1, 0.3, 0, 4.2, -3.94);
  yield;
  // The field, its sideline and the lines every five yards
  range(8).forEach((i) => m.color(i % 2 ? TURF : "#6aa662").box(1.2, 0.1, 4.1, i * 1.2 - 4.2, -0.1, 2.85)); m.color("#f3f1e6").box(9.6, 0.008, 0.16, 0, 0, 1.3);
  range(9).forEach((i) => { m.box(0.05, 0.008, 3.52, i * 1.2 - 4.8, 0, 3.14); range(4).forEach((k) => i < 8 && m.box(0.03, 0.008, 0.16, i * 1.2 - 4.56 + k * 0.24, 0, 1.62)); });
  const pads = [-3.3, -0.8, 1.7], still = m.mesh(...pads.map((x) => group([x + 0.86, DECK, 0.06], chair(C.navy, H))), ...range(5).map((i) => group([i * 2.1 - 4.2, 4.3, -3.94], rod(0.02, 0.02, 0.9, C.paper), card("M0 0L.6 -.16L0 -.34", i % 2 ? C.gold : BLUE, 0, 0.015, 0, 0.88))));
  const yard = turn(print(1.1, 0.62, (c) => { c.fillStyle = TURF; c.fillRect(0, 0, 0.55, 0.62); c.fillStyle = "#f3f1e6"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 0.62px ClubSans, Arial, sans-serif"; c.fillText("5", 0.27, 0.34); c.fillText("0", 0.83, 0.34); }, [0, 0.004, 2.9], "#6aa662"), 0, -PI / 2);
  // The sign over the way in has the wheelchair symbol on it.
  const symbol = print(1.3, 0.46, (c) => {
    words("23", 0.5, 0.46, CREAM)(c); c.translate(0.78, 0.06); c.strokeStyle = c.fillStyle = "#ffffff"; c.lineWidth = 0.034; c.fillStyle = "#1f5f9a"; c.fillRect(-0.1, -0.03, 0.42, 0.4); c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(0.08, 0.025, 0.034, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0.08, 0.08); c.lineTo(0.09, 0.19); c.lineTo(0.18, 0.19); c.lineTo(0.22, 0.31); c.moveTo(0.085, 0.13); c.lineTo(0.16, 0.13); c.stroke(); c.beginPath(); c.arc(0.09, 0.23, 0.09, 0.35, 3.9); c.stroke();
  }, [3.67, 3.02, -1.19], DEEP);
  yield;

  // Fans on the benches, in quieter colors than the people on the deck
  const back = rows.flatMap(([y, from], k) => range(12).map((i) => ({ x: i * 0.58 - 4.12 + (k % 2) * 0.28 + noise(i, k) * 0.1, y: y + 0.045, z: from + 0.26, i: i + k * 12 }))).filter((s) => noise(s.i, 9) > 0.07);
  const { top, legs, skin, hair } = crowdShapes("sit", { pose: { armL: [0.55, 0.1, 1.2, 0.5], armR: [0.55, 0.1, 1.2, 0.5] } }), of = (list: string[], k: number) => (i: number) => list[floor(noise(i, k) * list.length)];
  const fans = [many(top, back.length, of(["#1d4a6d", "#2c638c", "#3d6f90", "#c49a4a", "#1d4a6d", "#8fa9b5", "#2c638c"], 3)), many(legs, back.length, of([C.deep, "#3f3a2c", "#4a5a66"], 4)), many(skin, back.length, of(SKIN, 5)), many(hair, back.length, of(["#2a1a12", "#1c1714", "#6b4426", "#8f6234"], 6))];
  /** Everyone behind stands half up, in a wave from one side to the other. */
  const seatFans = (up: number) => fans.forEach((f) => f.place((o, i) => { const s = back[i], k = sin(clamp(up * 2.2 - (s.x + 4.2) * 0.14 - noise(i, 2) * 0.12) * PI); o.position.set(s.x, s.y + k * 0.16, s.z + k * 0.04); o.rotation.y = -s.x * 0.05 + (noise(i, 7) - 0.5) * 0.5; o.scale.setScalar(H * (0.94 + noise(i, 8) * 0.1)); o.scale.y *= 1 + k * 0.05; }));
  fans.forEach((f) => { f.castShadow = false; }); seatFans(0);
  yield;

  // Three wheelchair users, each with someone beside them. The third is on the way to their place.
  const ride = [roller(C.teal, SKIN[4], C.navy, H, { hair: "bob", tint: "#6b4426", legs: C.deep, seed: 1 }), roller(BLUE, SKIN[1], SLATE, H, { hair: "short", tint: "#8d8a84", power: true, legs: "#4a4038", seed: 2 }), roller(C.gold, SKIN[2], C.navy, H, { hair: "long", tint: "#2a1a12", legs: C.navy, seed: 3 })];
  yield;
  const CALM = seated({ armL: [0.4, 0.1, 1.1, 0.5], armR: [0.4, 0.1, 1.1, 0.5] }), WAVE = seated({ armL: [0.4, 0.1, 1.1, 0.5], armR: [2.7, 0.35, 0.5] }), CLAP = sit("clap");
  const beside = yield* each([[TOMATO, SKIN[0], 1, "short", "#8f6234"], [C.gold, SKIN[1], 0.72, "curls", "#1c1714"], [C.paper, SKIN[3], 1, "bun", "#1c1714"]] as const, ([coat, skin, h, hair, tint], i) => {
    const who = actor(walker(coat, skin, h * H, { hair, tint, child: h < 1, legs: [C.navy, "#4d7f78", "#7a4a5a"][i], seed: i + 5 }), CALM, i === 2 ? WAVE : { ...CLAP, back: [0.12] }, CLAP);
    who.position.set(pads[i] + 0.86, DECK + (h < 1 ? 0.1 : 0), 0.06 + (h < 1 ? 0.03 : 0)); return who;
  });
  const riders = ride.map((who) => actor(who, pushing(0, 0), { armL: [0.95, 0.05, 0.95, 0.75], armR: [0.95, 0.05, 0.95, 0.75], head: [-0.05] }, { armL: [2.6, 0.15, 0.6], armR: [0.4, 0.2, 1.1, 0.4], head: [-0.08] }));
  const path = new THREE.CatmullRomCurve3([[3.65, -3.2], [3.62, -1.6], [3.2, -0.8], [2.3, -0.72], [1.8, -0.5], [1.7, 0.04]].map(([x, z]) => new THREE.Vector3(x, DECK, z)), false, "centripetal"), long = path.getLength(), at = new THREE.Vector3(), way = new THREE.Vector3();
  yield;

  // One player throws to another.
  const kit = (x: number, z: number, yaw: number, seed: number, ...ways: Pose[]) => {
    const who = actor(walker(seed ? C.paper : C.navy, SKIN[seed ? 1 : 2], H * 1.06, { hair: "none", legs: C.gold, shoes: "#1c1714", seed }), ...ways);
    const helmet = own(null, solid(new THREE.SphereGeometry(0.182, 16, 10, 0, TAU, 0, 1.95).rotateX(-0.55), C.navy, [0, 1.235, -0.012]), ...[-0.02, 0.035].map((y) => turn(solid(new THREE.TorusGeometry(0.155, 0.009, 5, 14, PI), CREAM, [0, 1.16 + y, 0.03]), 0, PI / 2)), turn(solid(new THREE.TorusGeometry(0.18, 0.014, 5, 14, 2.3), C.gold, [0, 1.235, -0.012]), PI / 2, 0, 0.55));
    who.add(helmet); who.position.set(x, 0, z); who.rotation.y = yaw; return who;
  };
  const RUN: Pose = { armL: [0.6, 0.12, 1.3], armR: [-0.4, 0.12, 1.3], legL: [-0.5, 0.05, 0.8], legR: [0.75, 0.05, 0.75], drop: 0.04 };
  const passer = kit(-3.3, 2.75, PI / 2 - 0.35, 0, { armL: [0.8, 0.15, 1.2, 0.3], armR: [0.8, 0.15, 1.2, 0.3], legL: [0.2, 0.1, 0.2], legR: [-0.25, 0.1, 0.25] }, { armL: [1.3, 0.3, 0.3], armR: [2.2, 0.75, 1.5, 0.3], legL: [0.4, 0.1, 0.2], legR: [-0.4, 0.1, 0.35] }, { armL: [0.2, 0.3, 0.5], armR: [1.35, 0.05, 0.2], legL: [0.45, 0.1, 0.4], legR: [-0.5, 0.1, 0.3] });
  const taker = kit(3.3, 3, PI / 2 - 0.5, 1, RUN, { armL: [2.2, 0.05, 0.5, 0.2], armR: [2.2, 0.05, 0.5, 0.2], legL: [-0.4, 0.08, 0.3], legR: [0.5, 0.08, 0.5] }, { armL: [0.75, 0.05, 1.5, 0.6], armR: [0.2, 0.2, 0.6], legL: [0.1, 0.08], legR: [-0.15, 0.08, 0.1] });
  const ball = own(null, solid(new THREE.SphereGeometry(0.1, 12, 8).scale(1.65, 1, 1), "#7a4527"), box(0.14, 0.01, 0.02, CREAM, [0, 0.098, 0], 0));
  const cast = group(O, ...fans, ...riders, ...beside, passer, taker, ball);
  let was = 0;
  return {
    root: group(O, still, yard, symbol, cast), cast,
    play(t, { time }) {
      const wind = ease(t, 0.4, 0.5), free = ease(t, 0.5, 0.54), fly = clamp((t - 0.53) / 0.17), caught = ease(t, 0.69, 0.75), up = ease(t, 0.68, 0.8);
      passer.act((k) => [1 - wind, wind * (1 - free), free][k]);
      const run = ease(t, 0.42, 0.7); taker.position.x = 2.5 + run * 0.85; taker.act((k) => [1 - ease(t, 0.58, 0.68), ease(t, 0.58, 0.68) * (1 - caught), caught][k]);
      // The ball goes from one pair of hands to the other.
      const a = [mix(-3.02, -3.46, wind), mix(1.02, 1.86, wind), mix(2.98, 2.55, wind)], b = [taker.position.x + 0.24, mix(1.75, 1.12, caught), 3.2];
      const f = fly; ball.position.set(mix(a[0], b[0], f), mix(a[1], b[1], f) + sin(f * PI) * 1.05, mix(a[2], b[2], f)); ball.rotation.set(f * 14, 0.1, mix(0.45, -0.45, f) * (f > 0 && f < 1 ? 1 : 0.4));
      const eyes = (x: number, z: number) => clamp(atan2(ball.position.x - x, ball.position.z - z), -0.9, 0.9) * 0.75, clap = sin(time * 9) * 0.12 * up;
      if (was !== up) { was = up; seatFans(up); }
      const s = ease(t, 0.02, 0.42), far = s * long;
      path.getPointAt(s, at); path.getTangentAt(min(0.999, s), way);
      riders.forEach((who, i) => {
        const cheer = i < 2 || t > 0.6 ? up : 0;
        if (i < 2) { who.position.set(pads[i], DECK, 0.04); who.rotation.y = -PI / 2; } else { who.position.copy(at); who.rotation.y = atan2(-way.z, way.x); if (s < 1) { who.roll(far, 1); return; } }
        who.act((k) => (k ? (k === 1 + (i % 2) ? cheer : 0) : 1 - cheer), (q) => { q.head[2] += eyes(who.position.x, 0.04); q.armL[3] += i % 2 ? 0 : clap; q.armR[3] += i % 2 ? 0 : clap; });
      });
      beside.forEach((who, i) => {
        const hail = i === 2 ? ease(t, 0.06, 0.12) * (1 - ease(t, 0.34, 0.42)) : 0;
        who.act((k) => [1 - hail - up, i === 2 ? hail : up, i === 2 ? up : 0][k], (q) => { q.head[2] += mix(eyes(who.position.x, 0.04), 0.95, hail); q.back[2] += hail * 0.3; q.armR[2] += hail * sin(time * 7) * 0.3; q.armL[3] += clap; q.armR[3] += clap; });
      });
    },
  };
}

/** A gate with an airliner parked outside the window. A traveler goes to the open door. */
export function* gate(): Generator<void, Place> {
  const H = 1.15, UP = 0.9, WALL = -1.9;
  const m = press().color("#8c9aa0").box(8.6, UP - 0.06, 3.8, 0, 0, 0).color("#74858d").box(8.7, 0.12, 3.9, 0, UP - 0.12, 0);
  // Carpet tiles inside, a service door and vents below
  range(8).forEach((i) => range(4).forEach((k) => m.color(["#3d6c86", "#35627b", "#417390"][(i * 5 + k * 3) % 3]).box(1.05, 0.02, 0.93, i * 1.06 - 3.71, UP, k * 0.94 - 1.41)));
  range(3).forEach((i) => { m.color("#5f7079").box(1.3, 0.56, 0.04, i * 2.6 - 2.6, 0.1, 1.91).color("#a9b6ba"); range(4).forEach((k) => m.box(1.2, 0.05, 0.03, i * 2.6 - 2.6, 0.16 + k * 0.13, 1.935)); });
  // The window wall and the open door beside it
  m.color("#e9e5d8").box(8.6, 0.42, 0.3, 0, UP + 2.55, WALL).box(0.28, 2.55, 0.3, -4.16, UP, WALL).box(0.3, 2.55, 0.3, 2.35, UP, WALL).box(0.34, 2.55, 0.3, 4.13, UP, WALL).box(1.32, 0.55, 0.3, 3.24, UP + 2, WALL).box(6.3, 0.24, 0.26, -0.9, UP, WALL).color(SLATE);
  range(4).forEach((i) => m.box(0.06, 2.35, 0.1, i * 1.26 - 2.76, UP + 0.24, WALL)); m.box(6.3, 0.05, 0.1, -0.9, UP + 1.95, WALL).color(C.gold).box(0.06, 2, 0.34, 2.53, UP, WALL).box(0.06, 2, 0.34, 3.93, UP, WALL).box(1.46, 0.06, 0.34, 3.23, UP + 1.97, WALL);
  // The jet bridge starts at the same level as the floor.
  m.color("#b9b29f").box(1.5, UP + 0.02, 1.7, 3.23, 0, WALL - 1).color("#d7d2c4").box(0.08, 2.1, 1.7, 2.5, UP, WALL - 1).box(0.08, 2.1, 1.7, 3.98, UP, WALL - 1).box(1.6, 0.1, 1.8, 3.23, UP + 2.1, WALL - 1);
  m.color("#b9b29f").box(3.3, 0.16, 1.35, 2.35, UP - 0.14, WALL - 2.5).color("#d7d2c4").box(3.3, 2, 0.08, 2.35, UP + 0.02, WALL - 3.2).box(1.6, 2, 0.08, 1.7, UP + 0.02, WALL - 1.84).box(3.4, 0.1, 1.5, 2.35, UP + 2.02, WALL - 2.5).color("#f6e4bd").box(1.3, 1.9, 0.03, 3.2, UP + 0.05, WALL - 3.13).color("#35627b").box(1.34, 0.012, 1.6, 3.24, UP + 0.022, WALL - 0.98).color(SLATE).box(0.2, UP, 0.2, 1.4, 0, WALL - 2.5);
  yield;
  // Seats in two rows, a desk with a screen and some bags
  const seat = (x: number, z: number, yaw: number) => turn(group([x, UP + 0.02, z], ...range(3).map((i) => group([i * 0.62 - 0.62, 0, 0], box(0.52, 0.06, 0.48, C.navy, [0, 0.29, 0.02], 0.025), box(0.52, 0.46, 0.06, C.navy, [0, 0.38, -0.23], 0.025))), box(1.8, 0.05, 0.08, "#c4ccce", [0, 0.23, 0], 0), ...[-0.7, 0.7].map((x) => box(0.05, 0.24, 0.42, "#c4ccce", [x, 0, 0], 0))), yaw);
  const desk = group([1.6, UP + 0.02, -0.95], box(1.05, 0.86, 0.46, C.navy, O, 0.02), box(1.15, 0.05, 0.56, C.honey, [0, 0.86, 0], 0.01), box(0.42, 0.28, 0.03, SLATE, [-0.2, 0.96, -0.08], 0), box(0.06, 0.06, 0.06, SLATE, [-0.2, 0.91, -0.1], 0));
  const bag = (x: number, z: number, color: string, yaw: number) => turn(group([x, UP + 0.02, z], box(0.36, 0.52, 0.22, color, [0, 0.05, 0], 0.04), ...[-0.12, 0.12].map((k) => box(0.02, 0.3, 0.02, SLATE, [k, 0.56, -0.06], 0)), box(0.26, 0.03, 0.03, SLATE, [0, 0.85, -0.06], 0), ...[-0.13, 0.13].map((k) => rod(0.04, 0.04, 0.05, SLATE, [k, 0, 0]))), yaw);
  const plant = group([-3.75, UP + 0.02, -1.4], rod(0.2, 0.15, 0.34, C.paper), ...range(11).map((i) => turn(card("M0 0Q.13 .4 0 .85Q-.13 .4 0 0", ["#3f7d5e", "#5d9a6a", C.pine][i % 3], 0, 0.012, 0, 0.3), i * 0.7, 0, (i % 2 ? 1 : -1) * (0.12 + noise(i, 4) * 0.45))));
  const room = m.mesh(seat(-2.55, -0.72, 0), seat(-2.55, 0.5, PI), desk, bag(-1.28, -0.7, RUST, 0.2), bag(-3.75, 0.55, C.teal, -0.4), plant);
  const board = print(1.5, 0.62, (c) => { c.fillStyle = C.gold; c.fillRect(0.1, 0.1, 0.42, 0.42); words("12", 0.62, 0.62, C.deep, 0.5)(c); c.fillStyle = C.paper; c.textAlign = "left"; c.font = "500 0.135px ClubSans, Arial, sans-serif"; c.fillText("Now boarding", 0.6, 0.24); c.fillStyle = C.teal; c.fillRect(0.62, 0.4, 0.62, 0.05); c.fillRect(0.62, 0.49, 0.4, 0.05); }, [1.35, UP + 1.98, WALL + 0.2], C.deep);
  const frame = own(null, box(1.6, 0.72, 0.06, SLATE, [1.35, UP + 1.93, WALL + 0.16], 0));
  yield;

  // A short airliner, nose to the window
  const shape = [[0, -4.6], [0.16, -4.4], [0.45, -3.6], [0.85, -2.6], [1.18, -1.5], [1.25, -0.5], [1.25, 1.6], [1.16, 2.3], [0.92, 2.95], [0.6, 3.38], [0.3, 3.6], [0, 3.68]];
  const girth = (x: number) => { const k = clamp(shape.findIndex((q) => q[1] >= x), 1, shape.length - 1), [a, b] = [shape[k - 1], shape[k]]; return mix(a[0], b[0], clamp((x - a[1]) / (b[1] - a[1]))); };
  const tube = lathe(shape, "#f4f3ee", O, 32); tube.geometry.rotateZ(-PI / 2);
  const skin = press();
  /** A patch of paint on both sides of the body, from x0 to x1 and between two angles. */
  const patch = (color: string, x0: number, x1: number, a0: number, a1: number, n = 1, more = 0.02) => {
    const at = (i: number, a: number): V3 => { const x = mix(x0, x1, i / n), r = girth(x) + more; return [x, sin(a) * r, cos(a) * r]; };
    range(n).forEach((i) => range(4).forEach((k) => { const [u, v] = [mix(a0, a1, k / 4), mix(a0, a1, (k + 1) / 4)]; skin.color(color).quad(at(i, u), at(i + 1, u), at(i + 1, v), at(i, v)).quad(at(i, PI - v), at(i + 1, PI - v), at(i + 1, PI - u), at(i, PI - u)); }));
  };
  patch(C.gold, -4.2, 3.3, -0.3, -0.18, 16); patch(C.navy, 2.72, 3.12, 0.55, 0.98, 3); patch(C.navy, 2.72, 3.12, 1.04, 1.5, 3); range(13).forEach((i) => patch(C.navy, i * 0.34 - 2.6, i * 0.34 - 2.43, 0.16, 0.36)); patch("#c9cfcf", 2.05, 2.5, -0.12, 0.62, 2, 0.012);
  yield;
  const fin = (d: string, color: string, h: number, x: number, y: number, s: number, tilt = 0.1) => turn(card(d, color, 0, h, x, y), 0, s * (PI / 2 - tilt));
  const engine = (s: number) => group([0.5, -0.86, s * 2.2], turn(solid(new THREE.LatheGeometry([[0.34, -0.8], [0.44, -0.3], [0.46, 0.4], [0.4, 0.5], [0.36, 0.42], [0.36, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 22), C.navy), 0, 0, -PI / 2), turn(disc(0.36, "#56656e", 0, 0, 0), PI / 2), turn(rod(0.02, 0.1, 0.16, CREAM), 0, 0, -PI / 2), box(0.7, 0.4, 0.1, "#f4f3ee", [-0.1, 0.4, 0], 0));
  const body = skin.mesh(tube, fin("M.7 0L-.7 0L-1.25 1.9L-.6 1.9", C.navy, 0.12, -3.3, 0.7, 0, PI / 2), fin("M.12 .95L-.98 .95L-1.09 1.3L-.23 1.3", C.gold, 0.15, -3.3, 0.7, 0, PI / 2),
    ...[1, -1].flatMap((s) => [fin("M1 .8L-.7 .8L-1.6 4.4L-1 4.4", "#eceae2", 0.12, 0.2, -0.4, s), fin("M.35 .2L-.5 .2L-1.1 1.7L-.65 1.7", "#eceae2", 0.08, -3.7, 0.35, s, 0.15), engine(s)]), ...[-0.4, 2.3].flatMap((x) => (x > 0 ? [0] : [-0.6, 0.6]).flatMap((z) => [box(0.08, 0.7, 0.08, "#9aa6a9", [x, -1.75, z], 0), turn(rod(0.2, 0.2, 0.18, "#1c1714", [x, -1.78, z - 0.09]), 0, PI / 2)])));
  // The roof would throw a shadow like a mouth on its nose.
  body.receiveShadow = false;
  const plane = turn(group([-0.75, 1.98, WALL - 4.75], body), -PI / 2 - 0.3);
  const apron = press().color("#aab4b3").box(10.4, 0.06, 9.4, -0.6, -0.06, WALL - 4.7).color(C.gold).box(0.12, 0.012, 7.6, -0.75, 0, WALL - 4.4, -0.3).mesh();
  yield;

  const waiting = yield* each([[-3.17, 0, "#4d7f78", 0, "read", "bob"], [-1.93, 0, C.honey, 3, "think", "short"], [-2.55, 1, "#7a4a5a", 1, "lap", "long"]] as const, ([x, far, coat, skin, way, hair], i) => {
    const who = walker(coat, SKIN[skin], H, { hair, legs: [C.navy, "#4a4038", "#3f4a55"][i], pose: way === "read" ? seated("read") : sit(way), seed: i + 20 });
    who.position.set(x, UP + 0.02, far ? 0.5 : -0.72); who.rotation.y = far ? PI : 0; return who;
  });
  const agent = actor(walker("#2b4f70", SKIN[2], H, { hair: "bun", tint: "#2a1a12", legs: "#2b3a47", seed: 30 }), { armL: [0.7, 0.05, 0.9, 0.3], armR: [0.7, 0.05, 0.9, 0.3], head: [0.12] }, { armL: [0.75, 1.05, 0.3, -0.4], armR: [0.5, 0.05, 1, 0.3], head: [0.04, 0.05] });
  agent.position.set(1.72, UP + 0.02, -1.44); agent.rotation.y = 0.1;
  const guest = actor(roller(RUST, SKIN[0], C.navy, H, { hair: "short", tint: "#6b4426", legs: C.navy, seed: 31 }), pushing(0, 0), { ...pushing(0, 0), armR: [1.15, 0.15, 0.5, -0.2] });
  const pack = own(null, box(0.3, 0.32, 0.14, C.teal, [-0.35, 0.5, 0], 0.05)); guest.add(pack);
  const walks = walker(C.gold, SKIN[3], H * 1.03, { hair: "short", tint: "#1c1714", legs: "#3a3f47", seed: 32 });
  walks.hands.R.add(own(null, rod(0.015, 0.012, 0.98, "#ffffff", [0, -1.1, 0]), rod(0.017, 0.017, 0.16, "#b23b34", [0, -1.1, 0]), rod(0.02, 0.02, 0.2, C.deep, [0, -0.12, 0])));
  const path = new THREE.CatmullRomCurve3([[-4, 1.17], [-1.6, 1.17], [0.6, 1.05], [2, 0.55], [2.85, 0.05]].map(([x, z]) => new THREE.Vector3(x, UP + 0.02, z)), false, "centripetal"), long = path.getLength(), at = new THREE.Vector3(), way = new THREE.Vector3();
  const along = (who: Mover, s: number, rolls: boolean) => { path.getPointAt(s, at); path.getTangentAt(min(0.999, s), way); who.position.copy(at); who.rotation.y = rolls ? atan2(-way.z, way.x) : atan2(way.x, way.z); };
  const cast = group(O, ...waiting, agent, guest, walks);
  return {
    root: group(O, room, frame, board, apron, plane, cast), cast,
    play(t, { time }) {
      const s = mix(0.26, 1, ease(t, 0, 0.8)), there = ease(t, 0.72, 0.9), k = 0.62 * ease(t, 0.12, 0.95) - 0.02;
      along(guest, s, true); guest.roll(s * long, 1); if (s === 1) guest.act((i) => (i ? there : 1 - there), (q) => { q.head[2] += 0.35 * there; q.head[0] += sin(time * 1.6) * 0.04; });
      // Another traveler follows with a cane.
      along(walks, max(0, k), false); const beat = sin((max(0, k) * long * TAU) / (1.1 * H * 1.03)), busy = ease(t, 0.12, 0.2) * (1 - ease(t, 0.86, 0.95));
      walks.walk(max(0, k) * long, busy, { armR: [0.5, 0.1 + beat * 0.16 * busy, 0.42, 0.1] });
      agent.act((i) => (i ? there : 1 - there), (q) => { q.head[2] += mix(-0.6, 0.6, ease(t, 0.35, 0.75)); q.head[0] += sin(time * 1.8) * 0.05 * there; });
    },
  };
}
