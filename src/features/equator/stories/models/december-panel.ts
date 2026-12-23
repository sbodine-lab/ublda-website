import * as THREE from "three";
import { stadium } from "./stadium";
import { BLUE, CREAM, DEEP, FERN, LIT, OAK, RUST, SKIN, TAU, TOMATO, WOOD, actor, ball, bubble, card, cloud, copies, crowd, disc, dots, flat, grow, lamp, lathe, own, palm, played, pop, press, shines, sit, stage, swing, table } from "./table";
import { C, armchair, beam, between, birds, box, boxShape, chair, clamp, each, ease, enter, flag, glow, glows, group, join, many, mix, noise, paint, pushing, range, roller, sitter, size, solid, turn, walker, walking, type Frame, type Making, type Models, type Pose, type V3 } from "./kit";

const { PI, sin, cos, abs, hypot, atan2, sign, max, min } = Math;
const O: V3 = [0, 0, 0];
/** Both arms up and wide. */
const HOORAY = { armL: [2.8, -0.42, 0.25], armR: [2.8, -0.42, 0.25], head: [-0.2] };

/* The room fills row by row, then the four panelists take their seats. */
function* room(): Making {
  const HUB = -5.5, H = 1.38, BIG = 2, STEP = 1.36, dusk = new THREE.Color("#5f7ba6"), day = new THREE.Color("#fffaf0");
  const four = ["#4aa39e", C.gold, "#3f83b5", RUST], rows = range(4), width = (k: number) => [0.86, 0.72, 0.62, 0.54][k];
  const seats = rows.flatMap((k) => range(5 + k).map((i) => {
    const angle = ((2 * i + 1) / (5 + k) - 1) * width(k);
    return { r: 5.6 + k * STEP, y: k * 0.4, k, i, angle, start: 0.12 + k * 0.14 + abs(angle) * 0.08 };
  }));
  // One place in the level front row has no chair, for someone who brings their own.
  const [mine] = seats.splice(4, 1), asking = [seats[4], seats[20]], people = seats.filter((s) => (s.k * 7 + s.i * 5) % 9 !== 4 && !asking.includes(s));
  const put = (o: THREE.Object3D, r: number, a: number, y: number) => { o.position.set(sin(a) * r, y, HUB + cos(a) * r); o.rotation.y = a; return o; };
  // Desks, chairs and bags, one mesh to a row
  const pack = press().color(RUST).box(0.34, 0.4, 0.17).color(C.navy).box(0.26, 0.17, 0.05, 0, 0.04, 0.1).mesh();
  const tote = press().color(C.gold).box(0.32, 0.3, 0.13).bar([-0.1, 0.3, 0], [0, 0.46, 0], 0.012).bar([0, 0.46, 0], [0.1, 0.3, 0], 0.012).mesh();
  const perch = size(press().color("#5fb0a8").box(0.42, 0.05, 0.4, 0, 0.23, 0.02).box(0.42, 0.24, 0.045, 0, 0.5, -0.2).color(DEEP).box(0.36, 0.02, 0.3, 0, 0.02).box(0.05, 0.22, 0.05, 0, 0.02).box(0.05, 0.3, 0.03, 0, 0.24, -0.22).mesh(), H);
  const stands = yield* each(rows, (k) => {
    const y = k * 0.4, a = width(k), r = 5.6 + k * STEP, m = press(), own = seats.filter((s) => s.k === k);
    if (k) m.color(BLUE).arc(r - 0.98, r + 0.36, a + 0.03, y, 0, HUB);
    if (k > 2) range(25).forEach((i) => { const q = (i - 12) * 0.0472; m.color(i % 2 ? WOOD : C.honey).box(0.26, y + 0.08, 0.06, sin(q) * (r + 0.4), 0, HUB + cos(q) * (r + 0.4), q); });
    m.color(C.honey).arc(r - 0.92, r - 0.84, a, 0.64, y, HUB).color(C.paper).arc(r - 0.96, r - 0.38, a, 0.06, y + 0.64, HUB);
    const it = own.map((s) => { const o = put(perch.clone(), r, s.angle, y); o.rotation.y += PI; return o; });
    own.forEach((s, i) => { if ((i + k) % 3 !== 1) it.push(put((i % 2 ? pack : tote).clone(), r + 0.1, s.angle + 0.46 / r, y)); });
    const row = m.mesh(...it); row.material = paint("#ffffff", { vertexColors: true });
    return row;
  });
  // Seven kinds of student, some writing, some typing and some deep in thought
  const kinds = yield* each(["write", "type", "think", "write", "type", "talk", "lap"] as const, (pose, i) => {
    const list = people.filter((_, j) => (j * 3) % 7 === i);
    return { list, mesh: crowd(list.length, sitter([C.teal, C.gold, C.paper, RUST, C.mint, TOMATO, C.honey][i], SKIN[(i * 2) % 5], 1, { pose: sit(pose), seed: [36, 12, 5, 26, 2, 8, 29][i] })) };
  });
  yield;
  const wheeler = roller(C.gold, SKIN[1], C.paper, 1.2, { seed: 71 });
  // Two have a question for the panel.
  const askers = yield* each(asking, (_, i) => actor(walker([RUST, C.mint][i], SKIN[i + 1], 1, { seed: [11, 53][i] }), sit("write"), i ? sit("hand") : "raise"));
  // Laptops open once their owners sit. The others have a notebook and a pen.
  yield;
  const typing = kinds.flatMap((k, i) => (i % 3 === 1 ? k.list : [])), noting = kinds.flatMap((k, i) => (i % 3 === 1 ? [] : k.list));
  const laptop = copies(typing.length, press().color(C.navy).box(0.44, 0.025, 0.28).mesh(), turn(group([0, 0.02, -0.14], press().color(C.navy).box(0.44, 0.29, 0.02).color("#dff3ee").box(0.39, 0.25, 0.01, 0, 0.025, 0.013).mesh()), 0, -0.3));
  const book = press().color(TOMATO).box(0.42, 0.02, 0.3).color(CREAM).box(0.19, 0.03, 0.27, -0.1).box(0.19, 0.03, 0.27, 0.1).color(BLUE); range(4).forEach((i) => book.box(0.13, 0.008, 0.012, -0.1, 0.03, i * 0.05 - 0.08));
  const notes = copies(noting.length, book.color(C.navy).bar([0.06, 0.04, 0.05], [0.14, 0.17, 0.1], 0.01).mesh());

  // Lamps hang from two beams, a pair to each row. Each pair throws light on its own row.
  const at = (i: number): V3 => { const k = i >> 1; return [(i % 2 ? 1 : -1) * (3.9 + k * 0.3), 3.1 + k * 0.36, k * STEP - 0.9]; };
  const shade = flat(copies(8, press().color(C.navy).box(0.03, 2.4, 0.03, 0, 0.3).color(C.gold).plate(0.35, 0.3, 0, 0, 0, 20, 0.2).mesh(ball(0.15, CREAM))));
  const halo = glows(8, LIT, 0.75), cones = rows.map((k) => {
    const [x, y, z] = at(k * 2 + 1), one = beam([0, y, z], [0, 0.5 + k * 0.4, z], 1.5, LIT, 0.42, 0.24);
    (one as THREE.Mesh).geometry = join([x, -x].map((d) => one.geometry.clone().translate(d, 0, 0))); return one;
  });

  // Where the panel sits
  yield;
  const spots = rows.map((i): V3 => { const x = i * 1.72 - 2.86; return [x, 0.27, abs(x + 0.28) * 0.24 - 4.5]; });
  const seat = (i: number, o: THREE.Object3D) => turn(group(spots[i], o), -spots[i][0] * 0.13);
  const wall = press().color(DEEP).box(11, 5.4, 0.24, 0, 0, -6.7);
  range(23).forEach((i) => { const x = i * 0.3 - 3.3, h = abs(x) < 2.5 ? 1.9 : 5; wall.color(i % 2 ? WOOD : C.honey).box(0.2, h, 0.1, x, 0.1, -6.6).box(0.2, 0.5, 0.1, x, 4.6, -6.6); });
  [-1, 1].forEach((s) => {
    wall.color(C.paper).box(1.3, 3.3, 0.1, s * 4.5, 1.2, -6.6).color(BLUE).box(0.12, 0.16, 8.6, s * 4.4, 5.4, -2.3, s * 0.2);
    range(6).forEach((i) => wall.box(0.5, 0.95, 0.06, s * 4.5 + (i % 2) * 0.6 - 0.3, 1.3 + (i >> 1), -6.5));
  });
  // A carpet, a low table with water and notes, a lectern with a microphone and two plants
  wall.color(WOOD).box(7.7, 0.24, 3.3, -0.28, 0, -4.4).color("#2f8f8c").box(7.4, 0.03, 3, -0.28, 0.24, -4.4).color(OAK).box(0.08, 0.4, 0.4, -1.75, 0.27, -3.15).box(0.08, 0.4, 0.4, 1.2, 0.27, -3.15).color(C.paper).box(3.5, 0.06, 0.56, -0.28, 0.67, -3.15);
  range(4).forEach((i) => wall.color(C.mint).plate(0.06, 0.2, i * 0.86 - 1.4, 0.73, -3.25, 10).color(four[i]).box(0.3, 0.03, 0.22, i * 0.86 - 1.7, 0.73, -3.1, 0.2));
  [-5, 5.05].forEach((x) => { wall.color(C.gold).plate(0.24, 0.5, x, 0, -5.6, 16, 1.25).color("#4f9a62"); range(3).forEach((k) => wall.plate((a) => (0.62 - k * 0.12) * (1 + 0.14 * sin(a * 6 + k)), 0.75, x, 0.45 + k * 0.42, -5.6, 24, 0)); });
  yield;
  const front = wall.color(C.honey).box(0.95, 1.3, 0.55, 4.3, 0, -3.9, -0.5).color(C.paper).box(1.1, 0.07, 0.75, 4.3, 1.3, -3.9, -0.5).color(C.navy).bar([4.5, 1.3, -3.8], [4.4, 1.85, -3.7], 0.02).color(C.navy).box(5.1, 2.7, 0.08, 0, 1.95, -6.4)
    .mesh(disc(0.16, C.sand, 4.8, 4, -6.46), ball(0.06, C.navy, [4.39, 1.88, -3.7]), card("M-1.3 0L0 0L0 .24", WOOD, -4.4, 1.5, -4.13, 0), ...rows.map((i) => seat(i, armchair(C.paper, 1.8))));
  front.material = paint("#ffffff", { vertexColors: true });
  yield;
  const screen = lamp(C.paper, 0, box(4.8, 2.4, 0.04, C.paper, [0, 2.1, -6.36], 0)); screen.receiveShadow = false;
  // A sign for each of the four jobs: a gavel, a book, a film camera and a graduation cap
  const ink = CREAM, signs = [
    [turn(group([0.02, 0.05, 0], card("M-.17 .24L.17 .24L.17 .02L-.17 .02", ink, 0.04), card("M-.24 .28L-.17 .28L-.17 -.02L-.24 -.02", ink, 0.045), card("M.17 .28L.24 .28L.24 -.02L.17 -.02", ink, 0.045), card("M-.045 .02L.045 .02L.045 -.4L-.045 -.4", ink, 0.04)), 0, 0, 0.75), card("M-.02 -.31L.3 -.31L.3 -.23L-.02 -.23", ink, 0.04)],
    [-1, 1].map((k) => card(`M${k * 0.025} -.2Q${k * 0.18} -.1 ${k * 0.34} -.18L${k * 0.34} .2Q${k * 0.18} .28 ${k * 0.025} .19`, ink, 0.04)),
    [card("M-.29 -.22L.1 -.22L.1 -.1L.29 -.2L.29 .1L.1 0L.1 .06L-.29 .06", ink, 0.04), disc(0.1, ink, -0.19, 0.17, 0.03), disc(0.1, ink, 0.02, 0.17, 0.03)],
    [card("M-.37 .08L0 .25L.37 .08L0 -.09", ink, 0.05), card("M-.2 -.03L0 -.13L.2 -.03L.2 -.17Q0 -.28 -.2 -.17", ink, 0.03), card("M.29 .08L.33 .08L.33 -.2L.29 -.2", ink, 0.065)],
  ].map((s, i) => group([i * 1.12 - 1.68, 3.3, -6.3], own(null, disc(0.49, four[i]), ...s)));

  // Each has a microphone. They stand, sit down together and take turns to talk.
  const panel = four.map((color, i) => {
    const who = actor(walker(color, SKIN[[2, 4, 0, 1][i]], BIG, { seed: [0, 33, 12, 16][i] }), "stand", sit("lap"), { ...sit("palms"), armR: [0.78, 0.1, 2, 0.6], head: [-0.05, 0.05] }, sit("clap"));
    who.hands.R.add(flat(own(null, turn(press().color(C.navy).plate(0.02, 0.17, 0, -0.04, 0, 10).mesh(ball(0.036, C.gold, [0, 0.15, 0])), 0, PI))));
    return who;
  }), places = panel.map((who, i) => seat(i, group(O, who)));
  const { model } = swing([-0.95, 0.27, 21.8, -0.1, 1.8, -1.6], [-0.6, 0.6, 23.4, 0, 1.3, -1.4], [0.14, 0.36, 21, 0, 1.75, -1.4]);
  /** They drop into their seats with a small bounce. */
  const land = (o: THREE.Object3D, s: (typeof seats)[number], p: number) => {
    const t = clamp((p - s.start) / 0.13), left = 1 - ease(t, 0, 0.8);
    put(o, s.r, s.angle, s.y + left); o.rotation.y += PI + left * sin(s.i * 2 + 1) + (s.i % 2 ? 0.12 : -0.12);
    grow(o, ease(t, 0, 0.4) * H); o.scale.y *= 1 - 0.1 * sin(ease(t, 0.7, 1) * PI);
  };
  let last = -1, odd = 0;
  return {
    root: stage(group(O, front, screen, ...signs, press().color(DEEP).arc(0, 10.15, 0.72, 0.16, -0.16, HUB).box(11.4, 0.14, 7.6, 0, -0.16, -3.2).mesh()), ...stands, group(O, ...kinds.map((c) => c.mesh), laptop, notes, wheeler, ...askers), ...places, enter(group(O, shade, halo, ...cones), "drop", 0.3)),
    ...model,
    update({ p, time, dt, light }) {
      const lit = (k: number) => clamp(pop(p, 0.05 + k * 0.14, 0.14 + k * 0.14), 0, 1.2), all = ease(p, 0.05, 0.6), bright = ease(p, 0.52, 0.66);
      // Dark until the lamps come on, then the screen lights the panel.
      light.sun = mix(0.16, 0.92, all); light.sky = mix(0.5, 0.95, all);
      light.lamp.at[0] = -0.2; light.lamp.at[1] = 3.6; light.lamp.at[2] = -2.2; light.lamp.power = bright * 14; light.lamp.color = "#ffe2ae";
      const hang = (o: THREE.Object3D, i: number) => { o.position.set(...at(i)); o.rotation.set(sin(time * 0.9 + i) * 0.015, 0, sin(time * 0.7 + i * 2) * 0.02); };
      shade.place(hang);
      range(8).forEach((i) => { const [x, y, z] = at(i); halo.set(i, x, y - 0.03, z, 0.85 * lit(i >> 1) * (1 + sin(time * 2 + i) * 0.03)); });
      cones.forEach((c, k) => c.power(lit(k)));
      odd++;
      const t = (time * 0.2) % 4;
      const says = (i: number) => { const d = abs(((t - i + 6) % 4) - 2); return ease(d, 1.3, 1.7) * ease(p, 0.86, 0.9); };
      panel.forEach((who, i) => {
        const t = pop(p, 0.64 + i * 0.02, 0.72 + i * 0.02), down = ease(p, 0.74 + i * 0.02, 0.82 + i * 0.02);
        grow(who, t && t * BIG); who.position.z = (1 - down) * 0.28 * BIG;
        if (t && (!dt || (i + odd) % 2)) who.act((k) => [1 - down, down * (1 - says(i)), down * says(i), 0][k], (q) => {
          let look = 0; range(4).forEach((j) => { look += says(j) * sign(j - i) * 0.55; });
          q.head[2] += look; q.back[2] += look * 0.2; q.head[0] += sin(time * 1.8 + i * 2) * 0.04; q.back[1] += sin(time * 0.6 + i * 2) * 0.03; q.armL[2] += sin(time * 3 + i) * 0.16 * says(i);
          q.back[0] += sin(ease(p, 0.72 + i * 0.02, 0.82 + i * 0.02) * PI) * 0.35;
        });
      });
      signs.forEach((s, i) => { const t = pop(p, 0.58 + i * 0.03, 0.64 + i * 0.03); grow(s.children[0], t); s.children[0].rotation.z = (t - 1) * 0.8 + sin(time * 0.8 + i) * 0.03; });
      if (p === last) return;
      last = p;
      screen.material.color.set(C.paper).multiplyScalar(0.25 + 0.75 * bright); screen.material.emissiveIntensity = bright * 0.45;
      stands.forEach((s, k) => s.material.color.lerpColors(dusk, day, clamp(lit(k))));
      front.material.color.lerpColors(dusk, day, ease(p, 0.02, 0.65));
      kinds.forEach(({ list, mesh }) => mesh.place((o, i) => land(o, list[i], p)));
      askers.forEach((who, i) => {
        const t = clamp((p - asking[i].start) / 0.13), up = pop(p, 0.86 + i * 0.03, 0.93 + i * 0.03);
        land(who, asking[i], p); if (t > 0) who.act((k) => (k ? up : 1 - up), (q) => { q.back[2] += up * 0.12; });
      });
      const far = 0.42 * (1 - ease(p, mine.start - 0.06, mine.start + 0.14));
      // The wheelchair user comes in along the front row to the open place and turns to the stage.
      wheeler.roll(-far * 5.6, min(1, far * 9)); put(wheeler, mine.r, mine.angle + far, 0); wheeler.rotation.y += (1 + ease(far, 0, 0.14)) * PI / 2;
      const things = (list: typeof seats) => (o: THREE.Object3D, i: number) => { const s = list[i]; put(o, s.r - 0.62, s.angle, s.y + 0.7); o.scale.setScalar(pop(p, s.start + 0.13, s.start + 0.17)); };
      laptop.place(things(typing)); notes.place(things(noting));
    },
  };
}

/* One mountain of stacked card, four ways up. The layers make room for each. */
function* opening(): Making {
  const TOP = 5.3, HILL = 2.35, W = 0.42, ROAD = 0.66, SIDES = 132, sx = 3.55, sz = 2.55;
  /** How far a contour bulges, and how wide each hill still is at a height. */
  const bulge = (a: number) => 1 + 0.09 * sin(2 * a + 1) + 0.06 * sin(3 * a + 2);
  const big = (y: number, a: number) => (1.45 + 3 * (1 - clamp(y / TOP) ** 0.8)) * bulge(a), small = (y: number, a: number) => (0.62 + 1.15 * (1 - clamp(y / HILL) ** 0.9)) * bulge(a + 2);

  type Dots = THREE.Vector3[];
  /** Dots a fixed way apart along a path that is given as [angle, height] or as a place. */
  const trace = (pts: V3[]) => { const c = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)), false, "centripetal"); return c.getSpacedPoints(Math.ceil(c.getLength() / 0.16)); };
  const climb = 10.1, road = trace(range(64).map((i): V3 => { const t = i / 63, a = t * climb - 1.95, y = mix(0.06, TOP, t), q = big(y, a) + ROAD / 2; return [sin(a) * q, y + 0.02, cos(a) * q]; }));
  /** The road's middle and height where it passes above or below a place. */
  const passes = range(SIDES).map((k) => road.filter((d) => { const a = (atan2(d.x, d.z) / TAU) * SIDES - k; return abs(a - Math.round(a / SIDES) * SIDES) < 1.2; }));
  const slot = (a: number) => ((Math.round((a / TAU) * SIDES) % SIDES) + SIDES) % SIDES;
  /** A footpath up the mountain keeps off the road until it's level with it, then crosses. */
  const foot = (way: (t: number) => [number, number], n: number) => {
    const raw: [number, number, number][] = range(n + 1).map((i) => {
      const [a, y] = way(i / n);
      let q = big(y + 0.2, a) + W / 2;
      for (const d of passes[slot(a)]) { const mid = hypot(d.x, d.z), gap = (ROAD + W) / 2 + 0.04; if (y < d.y) { if (y > d.y - 1.7) q = max(q, mid + gap); } else if (y < d.y + 1) q = min(q, mid - gap); }
      return [a, y, q];
    });
    // Leave headroom under the next bend, then round off the corners.
    for (let i = n; i >= 0; i--) for (let k = i + 4; k <= n; k++) if (abs(raw[k][0] - raw[i][0]) < 0.12 && raw[k][1] - raw[i][1] < 1.6) raw[i][2] = max(raw[i][2], raw[k][2] + 0.6);
    const flat = raw.map(([a, y, q]): V3 => [sin(a) * q, y + 0.05, cos(a) * q]);
    const soft = flat.map((v, i): V3 => { const near = flat.slice(max(0, i - 3), i + 4), pull = min(i, n - i, 3) / 3; return [0, 1, 2].map((k) => mix(v[k], near.reduce((s, u) => s + u[k], 0) / near.length, pull)) as V3; });
    return trace(soft);
  };
  const zig = (a: number, b: number, n: number) => (t: number): [number, number] => { const k = min(n - 1, Math.floor(t * n)), u = t * n - k; return [mix(a, b, k % 2 ? 1 - u : u) * mix(1, 0.86, t), t * TOP]; };
  const gold = foot(zig(-1.3, -0.3, 4), 80), woods = foot(zig(0, 0.68, 4), 70);
  // The third goes up a hill of its own first, then over a bridge.
  const BRIDGE = 2.75, up = trace(range(30).map((i): V3 => { const t = i / 29, a = t * 6.4 - 2.6 + PI, y = mix(0.06, HILL, t), q = small(y, a) + W / 2; return [sx + sin(a) * q, y + 0.03, sz + cos(a) * q]; })), over = foot((t) => [1.02 + min(t, 1 - t) * 1.7, mix(BRIDGE, TOP, t)], 40);
  const u = up[up.length - 1], v = over[0], span = Math.ceil(u.distanceTo(v) / 0.16), planks = range(span + 1).map((i) => { const t = i / span, d = u.clone().lerp(v, t); d.y -= sin(t * PI) * 0.14; return d; });
  const routes = [woods, gold, [...up, ...planks.slice(1, -1), ...over], road].map((dots, i) => ({ dots, start: [0.24, 0.2, 0.12, 0.02][i], n: dots.length - 1 }));
  // Where a footpath meets the road, it goes over the top of it.
  [gold, woods, over].forEach((list) => list.forEach((d) => road.forEach((q) => { if (abs(d.y - q.y) < 0.55 && hypot(d.x - q.x, d.z - q.z) < 0.42) d.y = max(d.y, q.y + 0.025); })));

  const land = press().color(FERN).plate((a) => 5.35 * bulge(a) + max(0, cos(a - 0.95)) ** 4 * 0.7, 0.16, 0, -0.1, 0, 72);
  /** Layers of card that reach out under each path and step back behind it. Gives back the height of the ground at a place. */
  const pile = (n: number, top: number, shape: (y: number, a: number) => number, x: number, z: number, to: string, ways: [Dots, number][]) => {
    const h = top / n, rings = range(n).map((i) => range(SIDES).map((k) => shape((i + 1) * h, (k / SIDES) * TAU))), lids = rings.map((r) => r.map(() => 99));
    ways.forEach(([dots, w]) => dots.forEach((d) => {
      const far = hypot(d.x - x, d.z - z), half = w / 2 + 0.03, k0 = slot(atan2(d.x - x, d.z - z)), wide = min(9, Math.ceil((half * 0.8 / far / TAU) * SIDES));
      for (let q = k0 - wide; q <= k0 + wide; q++) { const k = (q + SIDES) % SIDES; rings.forEach((r, i) => { const under = d.y - (i + 1) * h; if (under > -0.01) r[k] = max(r[k], far + half + min(under, 1) * 0.22); else lids[i][k] = min(lids[i][k], far - half); }); }
    }));
    rings.forEach((r, i) => {
      r.forEach((v, k) => { r[k] = min(v, lids[i][k]); });
      const y = i * h, side = new THREE.Color(FERN).lerp(new THREE.Color(to), (i / (n - 1)) ** 1.4), lip = side.clone().lerp(new THREE.Color(C.sand), 0.35);
      const at = (k: number, y: number, more: number): V3 => { const a = (k / SIDES) * TAU, q = r[k % SIDES] + more; return [x + sin(a) * q, y, z + cos(a) * q]; };
      const [a, b, c, d] = [[y, 0], [y + h, 0], [y + h - 0.05, 0.02], [y + h, 0.02]].map(([y, more]) => range(SIDES + 1).map((k) => at(k, y, more)));
      land.color(side); for (let k = 0; k < SIDES; k++) land.quad(a[k], a[k + 1], b[k + 1], b[k]);
      land.color(lip); for (let k = 0; k < SIDES; k++) land.quad(c[k], c[k + 1], d[k + 1], d[k]).quad(d[k], d[k + 1], [x, y + h, z]);
    });
    return (u: number, v: number) => { const far = hypot(u - x, v - z), k = slot(atan2(u - x, v - z)); for (let i = n - 1; i >= 0; i--) if (far < rings[i][k]) return (i + 1) * h; return 0; };
  };
  yield;
  const high = pile(11, TOP, big, 0, 0, "#f3ecd8", [[road, ROAD], [gold, W], [woods, W], [over, W]]), low = pile(5, HILL, small, sx, sz, "#9dbf90", [[up, W]]), ground = (x: number, z: number) => max(0.06, high(x, z), low(x, z));
  yield;
  const banks = range(13).map((i) => new THREE.Color("#3d6b4f").lerp(new THREE.Color("#cbbf9c"), (i / 12) ** 1.6)), bank = (y: number) => banks[Math.round((y / TOP) * 12)];
  land.strip(road, ROAD, DEEP, bank, 0.5).strip(road, 0.06, C.sand, "", 0, 0.014, (i) => i % 4 < 2);
  [[woods, "#e2d3b0"], [gold, "#c99a52"], [up, "#b96f4b"], [over, "#b96f4b"]].forEach(([list, color]) => land.strip(list as Dots, (i) => W * (0.88 + noise(i, 7) * 0.24), color as string, bank, 0.5));
  /** Something beside a path, to its left or right. */
  const beside = (list: Dots, i: number, far: number) => { const a = list[max(0, i - 1)], b = list[min(list.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1; return [list[i].x + ((b.z - a.z) / l) * far, list[i].z - ((b.x - a.x) / l) * far] as const; };
  const outer = (list: Dots, i: number, far: number) => { const p = beside(list, i, far), q = beside(list, i, -far); return hypot(...p) > hypot(...q) ? p : q; };
  // Guard posts along the road and trail posts along the first path
  road.forEach((d, i) => { if (i % 4 === 2) { const [x, z] = outer(road, i, ROAD / 2 - 0.04); land.color(C.paper).box(0.05, 0.17, 0.05, x, d.y, z); } });
  gold.forEach((d, i) => { if (i % 7 === 4) { const [x, z] = outer(gold, i, W / 2 - 0.02); land.color(OAK).box(0.055, 0.36, 0.055, x, d.y - 0.05, z, i).color(C.gold).box(0.075, 0.07, 0.075, x, d.y + 0.31, z, i); } });
  // Planks and ropes over the gap. The road runs under them.
  const dir = atan2(v.x - u.x, v.z - u.z), hang = (i: number, side: number, rise: number): V3 => { const d = planks[i]; return [d.x + cos(dir) * side, d.y + rise, d.z - sin(dir) * side]; };
  for (let i = 0; i < span; i += 0.5) { const p = planks[Math.floor(i)], q = planks[Math.floor(i) + 1], t = (i % 1) + 0.26; land.color(i % 1 ? C.honey : WOOD).box(0.5, 0.05, 0.068, mix(p.x, q.x, t), mix(p.y, q.y, t) - 0.04, mix(p.z, q.z, t), dir); }
  [-0.24, 0.24].forEach((s) => { land.color(OAK); [0, span].forEach((i) => { const [x, y, z] = hang(i, s, -0.6); land.box(0.08, 1.14, 0.08, x, y, z, dir); }); land.color(C.sand); range(span).forEach((i) => { const drop = (k: number) => 0.46 - sin((k / span) * PI) * 0.16; land.bar(hang(i, s, drop(i)), hang(i + 1, s, drop(i + 1)), 0.016); if (i % 2) land.bar(hang(i, s, 0), hang(i, s, drop(i)), 0.01); }); });

  // Firs stand clear of every path and close in on both sides of the second one.
  yield;
  const thin = routes.flatMap((q) => q.dots.filter((_, i) => i % 2)), clear = (x: number, z: number, r: number) => !thin.some((d) => hypot(d.x - x, d.z - z) < r);
  const fir = (x: number, z: number, h: number, i: number) => {
    const y = ground(x, z) - 0.03;
    if (y > TOP - 1.2) return;
    land.color(OAK).box(0.07, 0.2, 0.07, x, y, z).color([C.pine, FERN, "#3f7d5e"][i % 3]);
    range(3).forEach((k) => land.plate((a) => (0.3 - k * 0.065) * h * (1 + 0.16 * sin(a * 5 + i)), 0.44 * h, x, y + (0.14 + k * 0.24) * h, z, 10, 0));
  };
  woods.forEach((_, i) => [1, -1].forEach((s) => { if (i % 2 === (s > 0 ? 0 : 1)) { const [x, z] = beside(woods, i, s * (0.38 + noise(i, 3) * 0.3)); if (clear(x, z, 0.32)) fir(x, z, 0.6 + noise(i, 4) * 0.4, i); } }));
  yield;
  range(300).forEach((i) => {
    const a = i * 2.4, q = 5.2 * (0.35 + 0.68 * noise(i, 2) ** 0.7) * bulge(a), x = sin(a) * q, z = cos(a) * q;
    if (clear(x, z, 0.44)) fir(x, z, 0.75 + noise(i, 3) * 0.55, i);
  });
  yield;
  const clouds = [cloud(1.2, 0), cloud(0.9, 2), cloud(0.75, 4)], flock = birds(6, C.navy, 0.42);
  const sun = group(O, lamp("#f0b64f", 0.45, disc(1.75, C.gold)), lamp("#f6d489", 0.35, disc(2.25, C.gold, 0, 0, -0.08))), dawn = turn(group([-4.4, 0, -6.4], sun), 0.62);
  yield;
  const climbers = [walker(C.paper, SKIN[1], 1, { seed: 5 }), walker(C.gold, SKIN[3], 1.05, { seed: 30 }), walker(RUST, SKIN[2], 0.98, { seed: 36 }), roller(C.teal, SKIN[0], C.navy, 1.05, { seed: 71 })];
  const banner = flag(1.7, 1, TOMATO);
  yield;
  const hill = land.mesh(), last = [-1, -1, -1, -1];
  yield;
  return {
    root: stage(hill, group([-0.15, TOP, -0.5], press().color(C.navy).plate(0.045, 2.75, 0, 0, 0, 10).mesh(ball(0.08, C.gold, [0, 2.78, 0])), banner), ...climbers.map((c) => group(O, c)), ...clouds.map((c) => group(O, c)), group(O, flock), group(O, dawn)),
    ...swing([-0.8, 0.26, 22.4, 0.2, 2.5, 0], [-0.1, 0.56, 24.4, 0.2, 2.2, 0], [0.5, 0.3, 23.4, 0.2, 3, 0]).model,
    update({ p, time, light }) {
      const day = ease(p, 0.5, 0.95);
      light.warm = day > 0.5 ? "#ffe3b0" : "#fff1da"; light.sun = mix(0.86, 1.08, day);
      climbers.forEach((who, i) => {
        const { dots, n, start } = routes[i], t = clamp((p - start) / ([0.81, 0.77, 0.79, 0.72][i] - start)), go = mix(t, ease(t), 0.5), s = go * n, k = min(n - 1, Math.floor(s));
        const joy = ease(p, 0.82 + i * 0.015, 0.88 + i * 0.015), beat = sin(time * 5 + i * 1.7), still = go === 1 && joy === 0;
        if (last[i] === p && (still || !joy)) return;
        last[i] = p;
        // They end in an arc around the flag, facing the view.
        const back = dots[max(0, k - 2)], ahead = dots[min(n, k + 3)], home = ease(go, 0.95, 1), [u, v] = [[-0.42, 0.72], [-1.18, 0.4], [0.42, 0.75], [1.2, 0.36]][i], q = who.position, tilt = atan2(ahead.y - back.y, hypot(ahead.x - back.x, ahead.z - back.z)) * (1 - home);
        q.lerpVectors(dots[k], dots[k + 1], s - k);
        q.set(mix(q.x, u * 0.88 + v * 0.48, home), mix(q.y, TOP + 0.02, home), mix(q.z, v * 0.88 - u * 0.48, home));
        const way = atan2(ahead.x - back.x, ahead.z - back.z), out = [0.35, 0.3, 0.55, 0.35][i] - way, yaw = way + atan2(sin(out), cos(out)) * home, walks = i < 3;
        if (walks) {
          q.y += max(0, beat) * 0.16 * joy;
          const gait = walking((s * 0.16) / 1.1, (1 - home) * ease(t, 0, 0.02));
          gait.back![0] += 0.08 + tilt * 0.55;
          who.pose(joy ? between(gait, HOORAY, joy) : gait);
          who.rotation.set(0, yaw, 0);
        } else {
          who.roll(s * 0.16, 1 - home);
          if (joy) who.pose(between(pushing(0, 0), HOORAY, joy));
          // A little wheelie at the top
          who.rotation.set(0, yaw - PI / 2, tilt + joy * (0.2 + beat * 0.06));
        }
      });
      // The flag goes up once everyone is there.
      const up = ease(p, 0.78, 0.88);
      banner.visible = up > 0; banner.position.y = mix(0.4, 1.7, up); banner.scale.set(max(0.02, pop(p, 0.82, 0.92)), mix(0.4, 1, up), 1); if (up) banner.wave(time, up);
      sun.position.y = mix(-2.6, 5.9, ease(p, 0.5, 0.92)); dawn.visible = p > 0.5;
      clouds.forEach((c, i) => {
        const a = [-1.5, 1.9, 2.7][i] + time * 0.02 + p * 0.5;
        c.position.set(sin(a) * 5, [3.4, 5.2, 2.3][i] + sin(time * 0.6 + i * 2) * 0.06, cos(a) * 5); c.rotation.y = a;
      });
      flock.fly(time, (i, at) => { const a = time * 0.3 + i * 0.42 + p * 3, r = 2.5 + (i % 3) * 0.35; at.set(sin(a) * r, 7.6 + (i % 3) * 0.3 + sin(time + i) * 0.1, cos(a) * r); return a + PI / 2; });
    },
  };
}

/* The panel's table. Each topic is a small scene of its own. */
function* topics(): Making {
  // A résumé writes itself under a pen, then gets a ribbon.
  let sum = 0;
  const lines = range(11).map((i) => {
    // The name comes first, then nine lines in groups of three.
    const k = i - 2, top = k % 3 === 0, w = k < 0 ? 0.6 - i * 0.16 : top ? 0.35 : 0.7 + noise(i, 5) * 0.65, from = sum;
    sum += w + 0.12;
    return { x: k < 0 ? 0.08 : -0.7, y: k < 0 ? 2 - i * 0.2 : 1.5 - k * 0.14, w, h: k < 0 ? 0.12 : top ? 0.08 : 0.05, from, color: k < 0 ? [C.navy, C.teal][i] : top ? C.gold : C.navy };
  });
  const ink = many(new THREE.BoxGeometry(1, 1, 0.014).translate(0.5, 0.5, 0), 11, (i) => lines[i].color); ink.castShadow = false;
  const pen = own({}, turn(press().color(C.sand).plate(0.01, 0.16, 0, 0, 0, 10, 5).color(C.navy).plate(0.055, 1.1, 0, 0.16, 0, 10).color(C.gold).plate(0.06, 0.12, 0, 1, 0, 10).mesh(), 0, 0.75, -0.5));
  const ribbon = press().color(C.gold).mesh(...[-1, 1].map((k) => turn(card("M-.1 0L.1 0L.1 -.5L0 -.4L-.1 -.5", RUST), 0, 0, k * 0.24)), turn(press().color(C.gold).plate((a) => 0.28 + sin(a * 12) * 0.03, 0.05, 0, 0, 0, 48).mesh(), 0, PI / 2), disc(0.18, C.paper, 0, 0, 0.05), card("M-.1 0L-.07 .04L-.02 -.02L.07 .1L.1 .07L-.02 -.08", C.pine, 0.09));
  ribbon.position.set(0.5, 0.45, 0.08);
  const page = turn(group([0, 0.12, 0.2], press().color(WOOD).box(1.9, 2.6, 0.09, 0, 0, -0.06).bar([0, 2, -0.12], [0, -0.05, -0.85], 0.05).color(C.paper).box(1.7, 2.3, 0.03, 0, 0.08).color(C.navy).box(0.6, 0.16, 0.12, 0, 2.4).box(0.2, 0.1, 0.08, 0, 2.5).mesh(disc(0.26, C.teal, -0.4, 2)), ink, pen, ribbon), 0, -0.16);

  // A manager on a small stage with the team. Light goes out to each of them, and they stand taller.
  const niche = turn(press().color(DEEP).arc(1.42, 1.5, 1.45, 2.05, 0.1, 0).color(C.gold).arc(1.4, 1.52, 1.45, 0.06, 2.15, 0).mesh(), PI);
  const set = press().color(C.gold).plate(1.6, 0.05, 0, 0, 0, 56).color(C.navy).plate(1.54, 0.06, 0, 0.05, 0, 56).color(DEEP).plate(0.42, 0.26, 0, 0.11, -0.55, 28).color(C.gold).plate(0.44, 0.04, 0, 0.37, -0.55, 28).mesh(niche);
  const spots = [[-1.02, 0.12], [-0.42, 0.52], [0.42, 0.52], [1.02, 0.12]], SLUMP = { armL: [0.2, 0.04, 0.12], armR: [0.2, 0.04, 0.12], back: [0.34], head: [0.5] };
  yield;
  const mates = yield* each(spots, ([x, z], i) => {
    const look = { seed: [13, 17, 56, 9][i], legs: ["#6e8a93", "#a08a5a", "#6e8a93", "#8a7a5c"][i] }, coat = [C.teal, C.paper, C.honey, RUST][i], skin = SKIN[[2, 1, 4, 3][i]];
    const who = actor(i ? walker(coat, skin, 0.8, look) : roller(coat, skin, C.mint, 0.84, look), SLUMP, i ? (["raise", "relaxed", "hips"] as const)[i - 1] : { ...pushing(0, 0), armL: [2.9, -0.2, 0.2], head: [-0.1] });
    who.position.set(x, 0.11, z); who.rotation.y = [-1.05, 0.12, -0.12, -0.4][i]; return who;
  });
  const lead = actor(walker(C.gold, SKIN[1], 0.95, { legs: C.paper, seed: 20 }), "stand", { armL: [0.7, 0.75, 0.5, -0.5], armR: [0.7, 0.75, 0.5, -0.5], head: [0.05] }); lead.position.set(0, 0.41, -0.55);
  yield;
  const arcs = spots.map(([x, z], i) => {
    const wide = abs(x) > 0.5, from: V3 = [sign(x) * (wide ? 0.42 : 0.1), wide ? 1.05 : 0.98, wide ? -0.32 : -0.4], to: V3 = [x, i ? 0.92 : 0.86, z + 0.03], up = wide ? 0.62 : 0.36;
    const way = (t: number): V3 => [mix(from[0], to[0], t), mix(from[1], to[1], t) + sin(t * PI) * up, mix(from[2], to[2], t)];
    return { m: lamp("#f3a53a", 0.7, press().line(way, 0.021, 24).mesh()), way };
  });
  const sparks = glows(8, LIT, 0.3), pads = many(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 28), 4, C.gold); shines(pads, "#ffb84d", 0.35);
  const grown = [-1, -1, -1, -1, -1];

  // A pop-up book: pages turn, then two people and their small talk stand up.
  yield;
  const pages = [0, 1].map(() => group(O, card("M0 0Q.6 .16 1.5 .02L1.5 .045Q.6 .2 0 .03", C.paper, 0, 1.9)));
  const cover = press().color(C.navy).box(3.2, 0.06, 2.1); range(8).forEach((i) => cover.color(i % 4 ? C.navy : C.gold).box(0.9 - (i % 4) * 0.1, 0.012, 0.05, i < 4 ? -0.75 : 0.75, 0.26, 0.35 + (i % 4) * 0.16));
  const talker = (color: string, head: string) => own({}, card("M-.35 0Q-.35 .7 0 .7Q.34 .7 .35 0", color, 0, 0.04), disc(0.22, head, 0, 0.95, -0.02, 0.045));
  const stands = [talker(C.teal, SKIN[1]), talker(RUST, SKIN[0]), size(bubble(C.navy, 1, ...dots(C.paper)), 0.75), size(bubble(C.gold, -1, ...dots(C.navy)), 0.75)].map((o, i) => group([(i % 2 ? 0.7 : -0.7) * (i > 1 ? 1.2 : 1), 0.28, i > 1 ? -0.26 : -0.1], o));
  const book = turn(group([0, 0.02, 0.1], cover.mesh(...[-1, 1].map((k) => card(`M0 0.16Q${k * 0.6} 0.35 ${k * 1.5} 0.2L${k * 1.5} .06L0 .06`, C.paper, 0, 1.9))), ...pages, ...stands), 0, 0.12);

  // An envelope that opens and closes. The letter comes halfway out.
  yield;
  const flap = group([0, 1.5, 0], own({}, card("M-1.2 0L1.15 0L.12 -.85L-.12 -.85", C.teal, 0.16), disc(0.18, RUST, 0, -0.7, 0.18)));
  const paper = press().color(C.sand).box(2, 1.4, 0.03); range(4).forEach((i) => paper.color(i ? C.navy : C.gold).box(i ? 1.6 - i * 0.2 : 0.9, 0.06, 0.02, i ? 0.1 - i * 0.1 : -0.35, 1.1 - i * 0.2, 0.016));
  const note = paper.mesh(), letter = turn(group([0, 0.02, 0.1], press().color(C.teal).box(2.3, 1.5, 0.04, 0, 0, -0.08).mesh(card("M-1.2 0L1.15 0L1.15 1.5L0 .6L-1.2 1.5", C.mint, 0.07), card("M-1.2 0L1.15 0L0 .85", C.sea, 0.12)), note, flap), 0, -0.08);

  // Coins on one side, an equals sign on the other. It tips, then finds its balance.
  const m = press().color(C.navy); range(4).forEach((i) => m.bar(O, [(i % 2 - 0.5) * 0.64, -0.9, ((i >> 1) - 0.5) * 0.64], 0.016));
  const pan = m.color(C.gold).plate(0.4, 0.14, 0, -1, 0, 28, 1.5).mesh();
  const money = range(5).map((i) => press().color(i % 2 ? C.gold : C.honey).plate(0.31 - i * 0.04, 0.1).mesh());
  // An equals sign, for the duty to give everyone the same access
  const equal = own(null, disc(0.36, C.teal, 0, 0, 0, 0.09), ...[-0.1, 0.1].map((y) => box(0.36, 0.09, 0.05, CREAM, [0, y - 0.045, 0.1], 0.01))); equal.position.set(0, -0.5, 0.24); equal.rotation.y = -0.1;
  const pans = [group(O, pan, ...money), group(O, pan.clone(), equal)], bar = group([0, 2, 0], press().color(C.navy).box(2.7, 0.09, 0.1, 0, -0.045).mesh(ball(0.075, C.gold, [-1.3, 0, 0]), ball(0.075, C.gold, [1.3, 0, 0]), card("M-.05 .02L.05 .02L0 .35", C.gold)));
  const scale = group(O, press().color(C.navy).plate(0.7, 0.12, 0, 0, 0, 36, 0.9).plate(0.08, 2, 0, 0, 0, 12, 0.7).color(C.gold).plate(0.5, 0.12, 0, 0.12, 0, 28, 0.6).mesh(ball(0.12, C.paper, [0, 2, 0.05])), bar, ...pans);

  yield;
  const crew = group([0, 0, -0.1], set, lead, ...mates, ...arcs.map((l) => l.m), pads, sparks);
  const all = table([page, crew, book, letter, scale].map((o, i) => size(group(O, o), [1.4, 1.36, 1.2, 1.4, 1.4][i])), { top: C.paper, foot: C.navy, people: [C.teal, C.navy, C.pine, RUST] });
  return {
    root: stage(flat(press().color(C.gold).plate(4.5, 0.1, 0, -0.12, -0.5, 72).color(C.honey).plate(4.15, 0.03, 0, -0.015, -0.5, 64).color(C.gold).plate(4.05, 0.03, 0, 0, -0.5, 64).mesh()), ...all.parts),
    ...swing([-0.45, 0.24, 16.4, 0, 2, -0.3], [-0.1, 0.38, 16.4, 0, 2, -0.3], [0.3, 0.27, 16, 0, 2.1, -0.3]).model,
    update(frame) {
      const { p, time, pick, on } = frame, u = range(5).map((i) => played(frame, i));
      // A short round of applause as each thing is done, and a longer one at the end
      all.change(frame, max(sin(ease(u[pick], 0.6, 1) * PI) * 0.9, pick > 3 ? ease(p, 0.86, 0.93) : 0));
      if (on(0) > 0.5) {
        const t = min(u[0], pick ? 1 : ease(p, 0.02, 0.45)) * 1.3, at = (l: (typeof lines)[number]) => clamp((t * sum - l.from) / l.w), k = max(0, lines.filter((l) => l.from <= t * sum).length - 1), l = lines[k];
        ink.place((o, i) => { const q = lines[i]; o.position.set(q.x, q.y, 0.036); o.scale.set(at(q) * q.w, q.h, 1); });
        const done = ease(t, 1, 1.1), r = pop(t, 1, 1.2);
        pen.position.set(mix(l.x + l.w * at(l), 1.1, done), mix(l.y + 0.03 + sin(t * 160) * 0.03 * (1 - done), 0.1, done), 0.05 + done * 0.12); pen.rotation.z = done * 0.4;
        grow(ribbon, r); ribbon.rotation.z = sin(time * 1.6) * 0.06 + (1 - r) * 0.6;
      }
      if (on(1) > 0.5) {
        const part = (i: number) => ease(u[1], 0.32 + i * 0.09, 0.5 + i * 0.09);
        [...mates, lead].forEach((who, i) => {
          const t = i > 3 ? ease(u[1], 0.12, 0.32) : pop(part(i), 0.75, 1);
          if (t === grown[i]) return;
          grown[i] = t; who.act((k) => (k ? t : 1 - t), i > 3 ? undefined : (q) => { q.drop += (1 - t) * 0.03; });
          if (i < 4) who.position.y = 0.11 + sin(clamp(t) * PI) * 0.22;
        });
        arcs.forEach(({ m, way }, i) => {
          const t = part(i), s = t < 1 ? t : (time * 0.4 + i * 0.27) % 1;
          m.visible = t > 0; m.geometry.setDrawRange(0, Math.round(24 * t) * 24);
          const [x, y, z] = way(s); sparks.set(i, x, y, z, t && (t < 1 ? 1 : sin(s * PI)), 0.26);
          sparks.set(i + 4, spots[i][0], 0.72, spots[i][1] + 0.1, ease(t, 0.9, 1) * (0.42 + sin(time * 2 - i) * 0.08), 0.7);
        });
        pads.place((o, i) => { o.position.set(spots[i][0], 0.121, spots[i][1]); o.scale.setScalar(ease(part(i), 0.85, 1)); o.scale.y = 1; });
      }
      if (on(2) > 0.5) {
        pages.forEach((g, i) => { const s = ease(u[2], 0.14 + i * 0.1, 0.4 + i * 0.1); g.rotation.z = 0.02 + s * (PI - 0.04); g.position.y = 0.22 + (i ? 1 : -1) * 0.012 * (2 * s - 1); });
        stands.forEach((g, i) => { const s = pop(u[2], 0.5 + i * 0.07, 0.7 + i * 0.07); grow(g, min(s, 1)); g.rotation.x = (1 - s) * -1.5; if (i > 1) g.position.y = 1.4 + i * 0.12 + sin(time * 1.5 + i * 2.4) * 0.05; });
      }
      if (on(3) > 0.5) {
        // Open most of the time, closed now and then.
        const wave = 3 + 3.2 * cos(time * 0.5);
        flap.rotation.x = min(ease(wave), ease(u[3], 0.2, 0.55)) * -3; note.position.y = 0.05 + min(ease(wave - 0.55), pop(u[3], 0.5, 0.8)) * 0.7;
      }
      if (on(4) > 0.5) {
        const calm = 1 - clamp(u[4] * 2 - 1), tip = ease(u[4], 0.12, 0.5) * 0.24 * cos((1 - calm) * 11) * calm ** 2 + sin(time * 1.1) * 0.022;
        money.forEach((c, i) => { const s = ease(u[4], 0.1 + i * 0.07, 0.2 + i * 0.07); c.position.set((i % 2) * 0.03, i * 0.1 + 0.02 - s * 0.9, 0); grow(c, ease(s, 0, 0.3)); });
        bar.rotation.z = tip; pans.forEach((q, i) => { const k = i ? 1.3 : -1.3; q.position.set(k * cos(tip), 2 + k * sin(tip), 0); q.rotation.z = sin(time * 1.3 + i) * 0.02; });
      }
    },
  };
}

/* The two cases together. An airliner crosses the stadium and seats light up in its wake. */
function* cases(): Making {
  // Whatever stands still in the stadium is drawn in one go.
  const ground = yield* stadium(), kept = group(O), treads: THREE.Vector3[] = [], at = new THREE.Vector3(), turned = new THREE.Matrix4();
  let seats: THREE.InstancedMesh | undefined;
  yield;
  ground.update!({ step: 2 } as Frame);
  // Its trees stand far to the side there. Here they gather at the corners.
  ground.root.children.filter((o) => o.position.x > 6).forEach((o, i) => { const k = i % 4; o.position.set((k % 2 ? 1 : -1) * (5.1 + noise(i, 5) * 0.4), 0, (k > 1 ? -1 : 1) * (5.5 + (i >> 2) * 0.75 - noise(i, 6) * 0.3)); });
  ground.root.updateMatrixWorld(true);
  const all: THREE.Object3D[] = []; ground.root.traverse((o) => { all.push(o); });
  for (const o of all) {
    if (o instanceof THREE.InstancedMesh && !seats) { seats = o; o.geometry = new THREE.SphereGeometry(0.078, 8, 6); }
    const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined;
    if (o.userData.apart || (!(o instanceof THREE.Group) && (o instanceof THREE.InstancedMesh || !(m instanceof THREE.MeshLambertMaterial) || m.map || m.transparent))) { flat(o); kept.attach(o); continue; }
    // A row of the stands is 200 steps of two squares, and the second is where people sit.
    const row = (o as THREE.Mesh).geometry?.attributes.position;
    if (row?.count === 2400) for (let i = treads.length % 5; i < 200; i += 3) treads.push(new THREE.Vector3().fromBufferAttribute(row, i * 12 + 6).add(at.fromBufferAttribute(row, i * 12 + 8)).multiplyScalar(0.5));
  }
  yield;
  const spots = range(seats?.count ?? 0).map((i) => { seats!.getMatrixAt(i, turned); return new THREE.Vector3().setFromMatrixPosition(turned); });
  // Fans fill the other rows, clear of the accessible seats.
  const fans = treads.filter((v, i) => noise(i, 3) > 0.12 && spots.every((q) => abs(q.x - v.x) > 0.15 || abs(q.z - v.z) > 0.15)), stand = many(join([boxShape(0.1, 0.12, 0.08), boxShape(0.055, 0.055, 0.055).translate(0, 0.125, 0)]), max(1, fans.length), (i) => ["#4d8fbd", "#2f6f9f", "#5fa9a8", "#3a6288", "#6d9fc0", "#2f6f9f", "#dfe6df"][Math.floor(noise(i, 9) * 6.4)]);
  stand.castShadow = false; stand.place((o, i) => { if (fans[i]) o.position.copy(fans[i]); o.rotation.y = i; });
  const halos = glows(max(1, spots.length), "#ffb83a", 0.3);
  // The body is turned on a lathe. Everything painted on it follows the same outline.
  yield;
  const shape = [[0, -2.5], [0.07, -2.4], [0.2, -2], [0.35, -1.4], [0.45, -0.8], [0.45, 0], [0.45, 1.2], [0.4, 1.7], [0.3, 2], [0.18, 2.2], [0, 2.3]];
  const girth = (x: number) => { const k = clamp(shape.findIndex((q) => q[1] >= x), 1, 10), [a, b] = [shape[k - 1], shape[k]]; return mix(a[0], b[0], clamp((x - a[1]) / (b[1] - a[1]))); };
  const tube = lathe(shape, C.paper, O, 28); tube.geometry.rotateZ(-PI / 2);
  const skin = press();
  /** A patch of paint on both sides of the body, from x0 to x1 and between two angles. */
  const patch = (color: string, x0: number, x1: number, a0: number, a1: number, n = 1, more = 0.012) => {
    const at = (i: number, a: number): V3 => { const x = mix(x0, x1, i / n), r = girth(x) + more; return [x, sin(a) * r, cos(a) * r]; };
    range(n).forEach((i) => skin.color(color).quad(at(i, a0), at(i + 1, a0), at(i + 1, a1), at(i, a1)).quad(at(i, PI - a1), at(i + 1, PI - a1), at(i + 1, PI - a0), at(i, PI - a0)));
  };
  patch(C.mint, -2.1, 2.2, -1.5, -0.5, 12, 0.006); patch(C.gold, -2.3, 2.1, -0.35, -0.22, 14); patch(C.navy, 1.8, 2, 0.35, 0.85, 2, 0.014); patch(C.navy, 1.8, 2, 0.9, 1.5, 2, 0.014);
  range(15).forEach((i) => patch(C.navy, i * 0.2 - 1.4, i * 0.2 - 1.3, 0.1, 0.35));
  const fin = (d: string, color: string, h: number, x: number, y: number, s: number, up = 0.12) => turn(card(d, color, 0, h, x, y), 0, s * (PI / 2 - up));
  yield;
  const body = skin.mesh(tube, fin("M.62 0L-.4 0L-.85 1.3L-.4 1.3", C.navy, 0.07, -1.6, 0.4, 0), fin("M.1 .7L-.65 .7L-.7 .9L-.05 .9", C.gold, 0.09, -1.6, 0.4, 0),
    ...[1, -1].flatMap((s) => [fin("M.62 .2L-.4 .2L-1.3 2.8L-1 2.8", C.paper, 0.06, 0.16, -0.14, s), fin("M-1 2.8L-1.3 2.8L-1.5 3.1L-1.2 3.1", C.gold, 0.06, 0.16, -0.14, s), fin("M.22 0L-.26 0L-.65 1.1L-.4 1.1", C.gold, 0.05, -1.9, 0.22, s, 0.2),
      turn(lathe([[0.14, -0.45], [0.2, -0.2], [0.22, 0.24], [0.18, 0.26], [0.18, 0.12], [0, 0.12]], C.navy, [0.3, -0.4, s * 1.1]), 0, 0, -PI / 2), box(0.5, 0.4, 0.05, C.paper, [0.2, -0.28, s * 1.1], 0)]));
  yield;
  const blades = press().color(C.mint); range(9).forEach((i) => blades.bar(O, [0.02, sin(i * TAU / 9) * 0.18, cos(i * TAU / 9) * 0.18], 0.018));
  const props = flat(copies(2, blades.color(C.gold).bar(O, [0.08, 0, 0], 0.035).mesh())), strobe = lamp(CREAM, 1, ...[-1, 1].map((s) => ball(0.06, C.paper, [-1.2, 0.35, s * 2.9])));
  const plane = group(O, body, props, lamp(LIT, 1.2, ball(0.075, C.paper, [1.2, -0.45, 0])), strobe, glow(0.55, [1.3, -0.45, 0.2])), clouds = [cloud(1.5, 0), cloud(1.2, 2), cloud(0.95, 4)];
  yield;
  const beat = {} as Frame, room = enter(group(O, press().mesh(ground.root), kept, stand, halos), "whole");
  let shown = -1, waved = false;
  return {
    root: group(O, room, enter(plane, "drop", 0.4), group(O, ...clouds)),
    ...swing([-0.5, 0.36, 26.2, -0.2, 1.5, 0.4], [0.05, 0.62, 26.4, 0, 1.5, 0.2], [0.34, 0.6, 27.2, 0, 1.6, 0]).model,
    update(frame) {
      const { p, time, light } = frame, t = ease(p, -0.1, 1.1), late = ease(p, 0.35, 0.85);
      light.sun = mix(1, 0.88, late); light.sky = mix(1, 0.94, late); light.warm = late > 0.4 ? "#ffe4b8" : "#fff1da"; light.from = [mix(-9, -13, late), mix(17, 13, late), 11];
      const x = mix(-6.2, 2.9, t), z = mix(4.2, -2.4, t);
      Object.assign(beat, frame).step = Math.round(ease(p, 0.12, 0.8) * 160) / 80;
      ground.update!(beat);
      if (shown !== beat.step && seats) { shown = beat.step; spots.forEach((v, i) => { seats!.getMatrixAt(i, turned); halos.set(i, v.x, v.y + 0.02, v.z, turned.elements[0] * 0.75); }); }
      // Once the seats are lit, a wave goes around the stands.
      const joy = ease(p, 0.72, 0.82);
      if (joy || waved) {
        const list = stand.instanceMatrix.array;
        for (let i = 0; i < fans.length; i++) { const v = fans[i], up = joy * max(0, cos(atan2(v.x, v.z) + time * 1.5 + p * 9)) ** 10; list[i * 16 + 13] = v.y + up * 0.2; list[i * 16 + 5] = 1 + up * 0.75; }
        stand.instanceMatrix.needsUpdate = true;
      }
      waved = joy > 0;
      plane.position.set(x, mix(3.6, 5.9, t) + sin(time * 0.9) * 0.06, z);
      // It banks into the turn and levels out.
      plane.rotation.set(sin(t * PI) * -0.22 + sin(time * 0.7) * 0.025, mix(0.75, 0.4, t), mix(0.02, 0.16, t));
      props.place((o, i) => { o.position.set(0.5, -0.4, i ? 1.1 : -1.1); o.rotation.x = time * 9; });
      strobe.material.emissiveIntensity = max(0, sin(time * 3)) ** 8 * 1.5;
      clouds.forEach((c, i) => {
        // They drift, and the plane pushes them aside as it comes through.
        const [cx, cy, cz] = [[-4.6, 4, 2.7], [5, 5.6, -3.4], [0.5, 6.9, -5]][i], close = max(0, 1 - hypot(x - cx, z - cz) / 3), gone = i ? 0 : ease(p, 0.2, 0.6);
        c.position.set(cx + sin(time * 0.16 + i * 2) * 0.4 - gone * 3.2, cy - close * 0.35 + gone * 1.6, cz + close * 0.9 - gone * 6); c.scale.y = 1 - close * 0.3;
      });
    },
  };
}

/* Dinner. It gets dark, the lights come on and talk rises from around the table. */
function* dinner(): Making {
  const TOP = 1.2, H = 2.15, leaf = "#5f9a5a", crust = "#c98a48", bend = PI / 2;
  // Where they sit and which way they face. The first uses a wheelchair.
  const seats = [[-4.55, 0, bend], [-2.8, -1.8, 0], [-0.9, -1.8, 0], [0.95, -1.8, 0], [2.8, -1.8, 0], [4.5, 0, -bend], [2.4, 1.8, -PI], [-2.4, 1.8, -PI]];
  // Eating, talking, laughing, pouring, reaching for a glass and lifting it
  const ways: Pose[] = [sit("eat"), sit("talk"), sit("laugh"), { ...sit("eat"), armR: [1.72, -0.12, 0.3, 0.2] }, { ...sit("eat"), armR: [1.2, 0.24, 0.3] }, { ...sit("lap"), armR: [2.05, 0.02, 0.4, 0.1], head: [-0.16], back: [0.03] }];
  const guests = yield* each(seats, ([x, z, yaw], i) => {
    const look = { seed: [16, 0, 26, 33, 8, 11, 2, 71][i] }, coat = [C.teal, RUST, C.paper, C.gold, "#3f83b5", C.olive, C.mint, TOMATO][i], skin = SKIN[[2, 0, 1, 4, 0, 3, 0, 1][i]];
    const who = actor(i ? walker(coat, skin, H, look) : roller(coat, skin, C.navy, 1.86, look), ...ways);
    who.position.set(x, 0, z); who.rotation.y = i ? yaw : 0; return Object.assign(who, { hand: palm(who) });
  });

  // A place each: pizza, spaghetti or salad, a napkin and a fork, and a glass where their hand comes down
  const spots = seats.map(([x, z, a], i) => { const far = i ? 1.02 : 0.98; return [x + sin(a) * far, z + cos(a) * far, a + PI]; });
  /** Bite number i of a pile, `far` from its middle. */
  const bite = (it: ReturnType<typeof press>, i: number, r: number, color: string, far: number, y: number, x = 0) => it.color(color).plate(r, r * 1.5, x + sin(i * 2.4) * far, y, cos(i * 2.4) * far, 5 + i % 2, 0.4);
  yield;
  const plates = range(3).map((k) => {
    const it = press().color(RUST).box(0.18, 0.014, 0.4, -0.5).color(C.navy).box(0.028, 0.02, 0.35, -0.5, 0.014).color(C.paper).plate(0.25, 0.045, 0, 0, 0, 28, 1.4).color(C.mint).plate(0.25, 0.012, 0, 0.041);
    if (!k) it.color(C.honey).plate(0.27, 0.05, 0, 0.05, 0, 3).color(crust).box(0.45, 0.07, 0.07, 0, 0.05, -0.14);
    range(3).forEach((i) => { if (k === 1) bite(it.color(C.sand).plate((a) => 0.22 - i * 0.05 + sin(a * 9 + i) * 0.015, 0.05, 0, 0.05 + i * 0.05), i, 0.08, OAK, 0.08, 0.2); });
    if (k > 1) range(7).forEach((i) => bite(it, i, 0.1, i % 4 === 1 ? TOMATO : leaf, 0.03 * i, i < 3 ? 0.12 : 0.05));
    const list = spots.filter((_, i) => i % 3 === k), m = copies(list.length, it.mesh());
    m.place((o, i) => { const [x, z, a] = list[i]; o.position.set(x, TOP, z); o.rotation.y = a; }); return m;
  });
  const cups = guests.map((who) => { who.act((k) => +(k === 4)); const { x, z } = who.hand(); return new THREE.Vector3(x, TOP, z); });
  const glass = (r: number, h: number, color: string) => many(new THREE.CylinderGeometry(r, r * 0.8, h, 14).translate(0, h / 2, 0), 8, color);
  const glasses = glass(0.1, 0.3, C.mint), water = glass(0.085, 0.22, C.teal); Object.assign(glasses.material, { transparent: true, opacity: 0.45 }); glasses.castShadow = water.castShadow = false;

  // On the table: a pizza, a loaf, a bowl of salad and candles
  yield;
  const wicks = [-2.5, -0.7, 0.7, 2.5], board = press().color(WOOD).box(8.4, 0.14, 2.5, 0, TOP - 0.14).color(OAK).box(7.6, 0.12, 1.5, 0, TOP - 0.25).color(C.paper).box(8.5, 0.014, 0.75, 0, TOP);
  [-1, 1].forEach((s) => board.color(OAK).box(0.16, 1, 0.16, s * 3.5, 0, 0.75).box(0.16, 1, 0.16, s * 3.5, 0, -0.75).color(RUST).box(8.5, 0.02, 0.05, 0, TOP, s * 0.3).color(C.paper).box(0.02, 0.4, 0.75, s * 4.24, TOP - 0.4));
  board.color(OAK).box(0.95, 0.05, 0.5, 0, TOP + 0.01).plate(0.7, 0.03, -1.6, TOP + 0.02, 0, 32).color(crust).plate(0.6, 0.07, -1.6, TOP + 0.05, 0, 32).color(C.honey).plate(0.55, 0.02, -1.6, TOP + 0.12, 0, 28).color(TOMATO);
  range(9).forEach((i) => board.plate(0.075, 0.018, sin(i * 2.4) * (0.12 + i * 0.04) - 1.6, TOP + 0.14, cos(i * 2.4) * (0.12 + i * 0.04), 10));
  board.color(OAK); range(3).forEach((i) => board.box(1.1, 0.006, 0.018, -1.6, TOP + 0.14, 0, i * 1 + 0.2));
  wicks.forEach((x) => board.color(C.gold).plate(0.14, 0.05, x, TOP + 0.014, 0.04, 16).color(C.paper).plate(0.05, 0.4, x, TOP + 0.06, 0.04, 12));
  board.color(C.teal).plate(0.32, 0.3, 1.6, TOP, 0, 30, 1.9); range(16).forEach((i) => bite(board, i, 0.17, i % 5 === 3 ? TOMATO : leaf, 0.12 * i ** 0.5, TOP + 0.4 - i * 0.012, 1.6));
  yield;
  const feast = board.mesh(...seats.slice(1).map(([x, z, a]) => turn(group([x, 0, z], chair(C.honey, H)), a)), ...range(5).map((i) => { const m = solid(new THREE.SphereGeometry(0.16, 10, 8), i % 2 ? C.gold : crust, [i * 0.16 - 0.3, TOP + 0.18, 0]); m.scale.set(0.7, 0.85, 1.3); return m; }));
  yield;
  const flames = many(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1.9, 1).translate(0, 0.09, 0), 4, CREAM); shines(flames, "#ff9a2e", 0.7);
  // A guide dog lies on the rug with its harness on.
  const lump = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, color: string = C.honey) => { const m = ball(r, color, [x, y, z]); m.scale.set(sx, sy, sz); return m; };
  const tail = group([-0.62, 0.2, 0], own(null, lump(0.07, -0.2, 0.03, 0, 3, 1, 1))), rug = 0.06;
  const dog = turn(group([0.15, rug, 2.75], own(null, press().color(RUST).bar([-0.05, 0.5, 0.13], [0.2, 0.44, 0.13], 0.02).bar([-0.05, 0.5, -0.13], [0.2, 0.44, -0.13], 0.02).bar([-0.05, 0.5, 0.13], [-0.05, 0.5, -0.13], 0.024).mesh(),
    lump(0.24, -0.1, 0.23, 0, 2.3, 0.95, 1.05), lump(0.245, 0.2, 0.25, 0, 0.36, 1, 1.05, RUST), lump(0.2, 0.42, 0.36, 0, 1, 1.25, 0.9), lump(0.17, 0.52, 0.62, 0, 1.05, 0.95, 0.95), lump(0.09, 0.69, 0.57, 0, 1.4, 0.9, 1), lump(0.035, 0.81, 0.6, 0, 1, 1, 1, C.deep), lump(0.02, 0.655, 0.68, 0.085, 1, 1, 1, C.deep), lump(0.02, 0.655, 0.68, -0.085, 1, 1, 1, C.deep),
    ...[1, -1].flatMap((k) => [lump(0.08, 0.47, 0.6, k * 0.16, 0.8, 1.6, 0.4, "#c79a56"), lump(0.07, 0.62, 0.07, k * 0.12, 3.2, 0.9, 1), lump(0.14, -0.42, 0.14, k * 0.2, 1.5, 0.95, 0.8)])), tail), -0.35);

  // A paneled wall, a rug and a string of lights
  yield;
  const hall = press().color(C.pine).box(10.8, 5.6, 0.2, 0, 0, -3.3).color(C.deep).box(10.9, 1.5, 0.24, 0, 0, -3.3).color(C.gold).box(10.9, 0.07, 0.3, 0, 1.5, -3.3).box(11, 0.12, 0.3, 0, 5.6, -3.3).color(C.pine); range(7).forEach((i) => hall.box(1.2, 0.95, 0.03, i * 1.5 - 4.4, 0.3, -3.1));
  range(3).forEach((i) => hall.color(i % 2 ? C.gold : DEEP).box(10.9 - i * 0.35, 0.02, 6.4 - i * 0.35, 0, 0.02 + i * 0.012, 0.1));
  const wire = (t: number): V3 => [mix(-5.3, 5.3, t), 5.4 - abs(sin(t * PI * 3)) * 0.6, -3], back = hall.color(C.navy).line(wire, 0.018, 48).mesh();
  const bulbs = many(new THREE.SphereGeometry(0.12, 12, 10).translate(0, -0.14, 0), 18, CREAM); shines(bulbs, "#ff9a2e", 0.55);
  const halos = glows(22, LIT, 0.55);

  // The pitcher goes from place to place and fills each glass.
  const TABLE = new THREE.Vector3(0.1, TOP + 0.02, 0.75), pitcher = own({}, lathe([[0, 0], [0.2, 0], [0.26, 0.16], [0.16, 0.45], [0.2, 0.6], [0.12, 0.45], [0, 0.45]], C.gold), solid(new THREE.TorusGeometry(0.16, 0.03, 6, 14), C.gold, [0.24, 0.35, 0]));
  const steam = flat(own({}, ...range(3).map((i) => press().color(C.paper).line((t) => [i * 0.3 - 0.3 + sin(t * 7 + i) * 0.07, t * 0.9, 0], 0.022).mesh())));

  // What they kept talking about: internships, disclosing and a campus everyone can get into
  const talk = [
    bubble(C.mint, -1, press().color(C.gold).box(0.85, 0.5, 0.06, 0, 0.24, 0.08).box(0.05, 0.14, 0.06, -0.16, 0.75, 0.08).box(0.05, 0.14, 0.06, 0.16, 0.75, 0.08).box(0.35, 0.05, 0.06, 0, 0.85, 0.08).color(C.navy).box(0.85, 0.05, 0.075, 0, 0.45, 0.08).color(C.paper).box(0.12, 0.12, 0.09, 0, 0.4, 0.08).mesh()),
    bubble(C.gold, -1, ...dots(C.navy)),
    bubble(C.paper, -1, box(0.9, 0.6, 0.05, C.teal, [0, 0.22, 0.08], 0), card("M-.45 .8L.46 .8L0 .45", C.mint, 0.12), disc(0.07, RUST, 0, 0.5, 0.12)),
    bubble(C.teal, -1, card("M-.08 .2L.4 .2L.4 .65Q.4 .9 .16 .9Q-.08 .9 -.08 .65", C.paper, 0.08), disc(0.035, C.navy, 0.3, 0.5, 0.09), card("M-.65 .12L.52 .12L.52 .2L-.08 .2", C.gold, 0.1, 0.09)),
    bubble(RUST, -1, ...dots(C.paper)),
  ].map((b, i) => group([i * 1.9 - 3.3, 3 + (i % 2) * 0.35 - (i > 3 ? 0.35 : 0), i > 3 ? -0.6 : -2], flat(b)));
  const { shot, model } = swing([-0.62, 0.25, 22.4, -0.3, 2.2, -0.2], [-0.3, 0.42, 21.5, 0, 2.2, -0.4], [0.2, 0.28, 21.8, 0, 2.4, -0.4]);
  const turnTo = (i: number) => (i % 2 ? -1 : 1), filled = new THREE.Vector3();
  let odd = 0;
  return {
    root: stage(group(O, back, bulbs), group(O, feast, ...plates, glasses, water, flames, steam, pitcher), dog, ...guests, ...talk, group(O, halos)),
    ...model,
    update({ p, time, dt, light }) {
      const night = ease(p, 0.12, 0.72), end = ease(p, 0.65, 0.9), flicker = sin(time * 7) * 0.02 + sin(time * 11.3) * 0.015;
      light.sun = mix(1, 0.34, night); light.sky = mix(1, 0.72, night); light.cool = night > 0.4 ? "#cdd9ff" : "#f4f8ff"; light.warm = night > 0.4 ? "#ffd9a8" : "#fff1da";
      light.lamp.at[1] = 3; light.lamp.at[2] = -0.1; light.lamp.power = (night * 12 + end * 6) * (1 + flicker); light.lamp.color = "#ffb765";
      talk.forEach((b, i) => {
        const k = [0, 3, 1, 2, 4][i] * 0.12, t = pop(p, 0.14 + k, 0.26 + k), g = b.children[0];
        grow(g, t); g.position.y = sin(time * 1.3 + i * 1.7) * 0.06; g.rotation.set(0, shot[0] * 0.6, (1 - t) * 0.5);
      });
      // The pitcher goes from hand to hand and fills each glass.
      const way = clamp((p - 0.06) / 0.7) * 8, k = min(7, Math.floor(way)), pass = ease(way - k, 0, 0.45), pour = sin(ease(way - k, 0.45, 1) * PI);
      const reach = ease(p, 0.8, 0.86), lift = ease(p, 0.86, 0.93), cheers = sin(ease(p, 0.93, 1) * PI) * 0.1;
      odd++;
      guests.forEach((who, i) => {
        const busy = p > 0.79 ? 0 : ease(way - i, -0.35, 0.25) * (1 - ease(way - i, 1, 1.45));
        // Whoever has their hands full moves on every frame, the others on every second one.
        if (dt && !busy && !reach && (i + odd) % 2) return;
        const said = ease(sin(time * 0.5 + i * 1.9), 0.1, 0.7), fun = ease(sin(time * 0.37 + i * 2.6 + 1), 0.55, 0.95), free = (1 - busy) * (1 - reach);
        who.act((k) => [free * (1 - said) * (1 - fun), free * said * (1 - fun), free * fun, busy, reach * (1 - lift), reach * lift][k], (q) => {
          const to = turnTo(i) * ease(sin(time * 0.33 + (i >> 1) * 1.6 + 1), -0.6, 0.4) * (0.5 - lift * 0.35);
          q.head[2] += to; q.back[2] += to * 0.35; q.head[0] += sin(time * 1.9 + i) * 0.04 + sin(time * 9 + i) * 0.03 * fun * free;
          q.back[0] += sin(time * 9 + i) * 0.012 * fun * free; q.armL[2] += sin(time * 2.1 + i * 2) * 0.12 * free; q.armR[2] += sin(time * 1.7 + i) * 0.1 * free; q.armR[0] += cheers + sin(time * 1.5 + i) * 0.03 * lift;
        });
      });
      const a = guests[max(0, k - (way > k ? 1 : 0))], b = guests[k], home = ease(way, 7.98, 8), from = filled.copy(k ? a.hand() : TABLE), to = b.hand();
      from.lerp(to, k ? pass : pass); from.y += sin(pass * PI) * 0.12 - 0.34 * (k ? 1 : pass);
      const yaw = mix(k ? seats[k - 1][2] : bend, seats[k][2], pass);
      pitcher.position.copy(from); pitcher.position.x -= cos(yaw) * 0.12; pitcher.position.z += sin(yaw) * 0.12; pitcher.position.lerp(TABLE, home);
      pitcher.rotation.set(0, yaw, pour * 0.85, "YXZ");
      const hold = (o: THREE.Object3D, i: number, up: number) => { if (lift) { o.position.copy(guests[i].hand()); o.position.y += up - 0.14; } else { o.position.copy(cups[i]); o.position.y += up; } };
      glasses.place((o, i) => hold(o, i, 0));
      water.place((o, i) => { const s = clamp((way - i - 0.55) / 0.4); hold(o, i, 0.02); o.scale.set(s && 1, s, 1); });
      flames.place((o, i) => { const s = 0.85 + end * 0.5 + sin(time * 9 + i * 2) * 0.06; o.position.set(wicks[i], TOP + 0.5, 0.04); o.scale.set(s, s + sin(time * 13 + i) * 0.1, s); });
      wicks.forEach((x, i) => halos.set(i, x, TOP + 0.58, 0.06, 0.35 + night * 0.4 + flicker, 0.5 + night * 0.4));
      bulbs.place((o, i) => {
        const [x, y, z] = wire((i + 0.5) / 18), t = pop(p, 0.3 + i * 0.018, 0.4 + i * 0.018);
        o.position.set(x, y, z); o.rotation.z = sin(time * 0.9 + i) * 0.12; o.scale.setScalar(mix(0.55, 1.05, t)); halos.set(i + 4, x, y - 0.14, z + 0.12, clamp(t) * (0.6 + sin(time * 1.7 + i * 2) * 0.06), 0.62);
      });
      tail.rotation.y = sin(time * 6) * 0.35 * ease(sin(time * 0.6), -0.3, 0.3) + 0.3;
      // Steam stretches up from the pizza, lets go and thins out.
      const s = (time * 0.22 + 0.4) % 1; steam.scale.set(1, sin(s * PI) ** 0.4, 1); steam.position.set(-1.6, TOP + 0.16 + s * s * 0.8, 0); steam.rotation.y = shot[0];
    },
  };
}
export const models: Models = { room, opening, topics, cases, dinner };
