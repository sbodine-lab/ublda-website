import * as THREE from "three";
import { models as bernstein } from "./bernstein";
import { BLUE, CREAM, DEEP, FERN, LIT, OAK, RUST, SKIN, TAU, TOMATO, WOOD, ball, bubble, card, chair, cloud, copies, disc, dots, fade, flag, flat, grow, hips, lamp, lathe, own, played, pop, press, shines, stage, still, swing, table } from "./table";
import { C, box, clamp, ease, group, many, mix, noise, paint, person, range, rider, size, solid, turn, type Frame, type Model, type Models, type V3 } from "./kit";
import { glow, sitter } from "./shim";

const { PI, sin, cos, abs, hypot, atan2, sign, max, min } = Math;
const O: V3 = [0, 0, 0];

/* The room fills row by row, then the four panelists are in place. */
function room(): Model {
  const HUB = -5.4, BIG = 1.36, dusk = new THREE.Color("#4a688c"), day = new THREE.Color(C.paper);
  const four = [C.teal, C.gold, C.mint, RUST], rows = range(4);
  const seats = rows.flatMap((k) => range(5 + k).map((i) => {
    const a = 0.9 - k * 0.08, angle = ((2 * i + 1) / (5 + k) - 1) * a;
    return { r: 5.6 + k * 1.5, y: k * 0.4, k, i, angle, start: 0.12 + k * 0.14 + abs(angle) * 0.08 };
  }));
  // One place in the level front row has no chair, for someone who brings their own.
  const [mine] = seats.splice(4, 1), people = seats.filter((s) => (s.k * 7 + s.i * 5) % 9 !== 4);
  const stands = rows.map((k) => {
    const y = k * 0.4, a = 0.9 - k * 0.08, r = 4.7 + k * 1.5, m = press();
    if (k) m.color(BLUE).arc(r - 0.2, r + 1.3, a + 0.02, y, 0, HUB);
    if (k > 2) range(25).forEach((i) => { const q = (i - 12) * 0.054; m.color(i % 2 ? WOOD : C.honey).box(0.24, y + 0.08, 0.06, sin(q) * 10.5, 0, HUB + cos(q) * 10.5, q); });
    return m.color(C.honey).arc(r - 0.05, r + 0.03, a, 0.65, y, HUB).color(C.paper).arc(r - 0.1, r + 0.4, a, 0.06, y + 0.65, HUB).mesh();
  });
  const crowd = [C.teal, C.gold, C.paper, RUST].map((color, c) => { const list = people.filter((_, i) => i % 4 === c); return { list, mesh: flat(copies(list.length, sitter(color, SKIN[c % 3]))) }; });
  const wheeler = still(rider(C.gold, SKIN[2], C.paper, 1, false));
  // Laptops open once their owners sit.
  const laptop = copies(people.length, press().color(C.navy).box(0.45, 0.03, 0.3).mesh(), turn(group([0, 0.02, -0.16], press().color(C.navy).box(0.45, 0.3, 0.02).color(C.paper).box(0.4, 0.26, 0.01, 0, 0.03, 0.02).mesh()), 0, -0.3));
  const seating = copies(seats.length, chair(C.teal, DEEP));

  // Lamps hang from two beams, a pair to each row.
  const shade = flat(copies(8, press().color(C.navy).box(0.03, 2.4, 0.03, 0, 0.3).color(C.gold).plate(0.35, 0.3, 0, 0, 0, 20, 0.2).mesh(ball(0.16, CREAM))));
  const halo = flat(many(new THREE.PlaneGeometry(2.4, 2.4), 8, C.paper)); (halo as THREE.Mesh).material = glow(1, LIT, 0.8).material;

  // Where the panel sits
  const spots = rows.map((i): V3 => { const x = i * 1.5 - 2.3; return [x, 0.04, abs(x) * 0.28 - 4.1]; });
  const seat = (i: number, o: THREE.Object3D) => size(turn(group(spots[i], o), -spots[i][0] * 0.16), BIG);
  const wall = press().color(DEEP).box(11, 5.3, 0.24, 0, 0, -6.7);
  range(23).forEach((i) => { const x = i * 0.3 - 3.3, h = abs(x) < 2.5 ? 1.7 : 5; wall.color(i % 2 ? WOOD : C.honey).box(0.2, h, 0.1, x, 0.1, -6.6).box(0.2, 0.7, 0.1, x, 4.4, -6.6); });
  [-1, 1].forEach((s) => {
    wall.color(C.paper).box(1.3, 3.3, 0.1, s * 4.5, 1.2, -6.6).color(BLUE).box(0.12, 0.16, 9.6, s * 4.6, 5.4, -2, s * 0.26);
    range(6).forEach((i) => wall.box(0.5, 0.95, 0.06, s * 4.5 + (i % 2) * 0.6 - 0.3, 1.3 + (i >> 1), -6.5));
  });
  wall.color("#2f8f8c").plate(3.1, 0.03, 0, 0.01, -3.5, 48).color(C.navy).box(5.1, 2.8, 0.08, 0, 1.7, -6.4).plate(0.4, 0.05, 0, 0.03, -2.4).box(0.1, 0.5, 0.1, 0, 0, -2.4).color(C.paper).plate(0.75, 0.05, 0, 0.5, -2.4, 28).color(C.mint);
  range(4).forEach((i) => wall.plate(0.06, 0.18, i * 0.28 - 0.4, 0.55, (i % 2) * 0.24 - 2.5, 10));
  const front = wall.color(C.honey).box(0.95, 1.3, 0.55, 4, 0, -3.7, -0.5).color(C.paper).box(1.1, 0.07, 0.75, 4, 1.3, -3.7, -0.5).color(C.navy).bar([4.2, 1.3, -3.6], [4.1, 1.8, -3.5], 0.02).mesh(disc(0.16, C.sand, 4.8, 4, -6.46), ...rows.map((i) => seat(i, chair(C.paper, DEEP))));
  const screen = lamp(C.paper, 0, box(4.8, 2.5, 0.04, C.paper, [0, 1.85, -6.36], 0)); screen.receiveShadow = false;
  // A sign for each of the four jobs: a gavel, a book, a film camera and a graduation cap
  const signs = [
    [turn(card("M-.2 .24L.2 .24L.2 .04L.03 .04L.03 -.35L-.03 -.35L-.03 .04L-.2 .04", C.navy, 0.04), 0, 0, 0.7), card("M-.1 -.3L.2 -.3L.2 -.26L-.1 -.26", C.navy, 0.04)],
    [-1, 1].map((k) => card(`M${k * 0.02} -0.2Q${k * 0.2} -0.1 ${k * 0.4} -0.2L${k * 0.4} 0.2Q${k * 0.2} 0.3 ${k * 0.02} 0.2`, C.navy, 0.04)),
    [card("M-.28 -.2L.1 -.2L.1 -.08L.29 -.18L.29 .1L.1 0L.1 .08L-.28 .08", C.navy, 0.04), disc(0.09, C.navy, -0.18, 0.18, 0.025), disc(0.09, C.navy, 0.02, 0.18, 0.025)],
    [card("M-.4 .08L0 .24L.38 .08L0 -.08", C.navy, 0.05), card("M-.2 0L.2 0L.2 -.16Q0 -.26 -.2 -.16", C.navy, 0.03), card("M.3 .08L.33 .08L.33 -.2L.3 -.2", C.gold, 0.07)],
  ].map((s, i) => group([i * 1.1 - 1.7, 3.1, -6.3], own({}, disc(0.5, four[i]), ...s)));

  const panel = four.map((color, i) => seat(i, hips(sitter(color))));
  const { shot, model } = swing([-1.15, 0.2, 20, 0.2, 1.3, -0.8], [-0.75, 0.62, 27, 0, 1, -0.7], [0.2, 0.46, 25.5, 0, 1.4, -1.2]);
  const put = (o: THREE.Object3D, r: number, a: number, y: number) => { o.position.set(sin(a) * r, y, HUB + cos(a) * r); o.rotation.y = a; };
  seating.place((o, i) => { const s = seats[i]; put(o, s.r, s.angle, s.y); o.rotation.y += PI; seating.setColorAt(i, dusk); });
  /** They drop into their seats with a small bounce. The wheelchair user rolls in from the side. */
  const sit = (o: THREE.Object3D, s: (typeof seats)[number], p: number, roll = 0) => {
    const t = clamp((p - s.start) / 0.13), left = 1 - ease(t, 0, 0.8);
    put(o, s.r, s.angle + left * roll, s.y + (roll ? 0 : left)); o.rotation.y += PI + left * sin(s.i * 2 + 1);
    grow(o, ease(t, 0, 0.4)); o.scale.y *= 1 - 0.1 * sin(ease(t, 0.7, 1) * PI);
  };
  let last = -1;
  return {
    root: stage(group(O, front, screen, ...signs, press().color(DEEP).arc(0, 10.8, 0.75, 0.16, -0.16, HUB).box(11.6, 0.14, 8, 0, -0.16, -3.1).mesh()), ...stands, group(O, seating, ...crowd.map((c) => c.mesh), laptop, wheeler), ...panel, group(O, shade, halo)),
    ...model,
    update({ p, time }) {
      const lit = (k: number) => pop(p, 0.05 + k * 0.14, 0.14 + k * 0.14);
      const hang = (o: THREE.Object3D, i: number) => {
        const k = i >> 1;
        o.position.set((i % 2 ? 1 : -1) * (4.1 + k * 0.4), 3.3 + k * 0.3, k * 1.6 - 1.9);
        o.rotation.set(sin(time * 0.9 + i) * 0.02, 0, sin(time * 0.7 + i * 2) * 0.03);
      };
      shade.place(hang);
      halo.place((o, i) => { hang(o, i); o.rotation.set(-shot[1], shot[0], 0, "YXZ"); o.scale.setScalar(lit(i >> 1)); });
      panel.forEach((q, i) => { grow(q.children[0], pop(p, 0.7 + i * 0.03, 0.8 + i * 0.03)); q.children[0].rotation.y = sin(time * 0.55 + i * 1.7) * 0.16; });
      signs.forEach((s, i) => { const t = pop(p, 0.6 + i * 0.03, 0.65 + i * 0.03); grow(s.children[0], t); s.children[0].rotation.z = (t - 1) * 0.8 + sin(time * 0.8 + i) * 0.04; });
      if (p === last) return;
      last = p;
      const bright = ease(p, 0.5, 0.65);
      screen.material.color.set(C.paper).multiplyScalar(0.2 + 0.8 * bright); screen.material.emissiveIntensity = bright * 0.5;
      stands.forEach((s, k) => s.material.color.lerpColors(dusk, day, clamp(lit(k))));
      front.material.color.lerpColors(dusk, day, ease(p, 0.02, 0.65));
      seats.forEach((s, i) => seating.setColorAt(i, stands[s.k].material.color));
      seating.instanceColor!.needsUpdate = true;
      crowd.forEach(({ list, mesh }) => mesh.place((o, i) => sit(o, list[i], p)));
      sit(wheeler, mine, p, 0.4); wheeler.rotation.y += PI / 2;
      laptop.place((o, i) => { const s = people[i]; put(o, s.r - 0.7, s.angle, s.y + 0.7); o.scale.setScalar(i % 3 && pop(p, s.start + 0.14, s.start + 0.18)); });
    },
  };
}

/* One mountain of stacked card, four ways up. */
function opening(): Model {
  const TOP = 4.4, HILL = 2.7, W = 0.36, ROAD = 0.6, sx = 3.8, sz = 2.33;
  /** How far a contour bulges, and how wide each hill still is at a height. */
  const bulge = (a: number) => 1 + 0.1 * sin(2 * a + 1) + 0.07 * sin(3 * a + 2);
  const big = (y: number, a: number) => (1.4 + 3.7 * (1 - (y / TOP) ** 0.7)) * bulge(a), small = (y: number, a: number) => (1.5 - (y / HILL) ** 0.8) * bulge(a + 2);
  const land = press().color(FERN).plate((a) => 5.8 * bulge(a), 0.16, 0, -0.1, 0, 72);
  const layers = (n: number, top: number, r: (y: number, a: number) => number, x: number, z: number, to: string) => range(n).forEach((i) => {
    const h = top / n, y = (i + 1) * h, tone = new THREE.Color(FERN).lerp(new THREE.Color(to), (i / (n - 1)) ** 1.5);
    land.color(tone.getStyle()).plate((a) => r(y, a) - 0.025, h, x, y - h, z, 64).color(tone.lerp(new THREE.Color(C.sand), 0.3).getStyle()).plate((a) => r(y, a), 0.055, x, y - 0.045, z, 64);
  });
  layers(10, TOP, big, 0, 0, C.paper); layers(6, HILL + 0.03, small, sx, sz, "#a8c497");

  /** A point on a path of width w, at an angle and a height. */
  const on = (a: number, y: number, w = W): V3 => { const r = big(y, a) + w / 2 - 0.03; return [sin(a) * r, y + 0.03, cos(a) * r]; };
  const beside = (a: number, y: number): V3 => { const r = small(y, a) + W / 2 - 0.03; return [sx + sin(a) * r, y + 0.06, sz + cos(a) * r]; };
  const crest: V3 = [sx - 0.5, HILL + 0.07, sz - 0.3], far = on(1, 2.6);
  // When each sets off, the color of the path and where it goes
  const routes = ([
    [0.25, C.paper, range(9).map((i) => on(0.12 - i * 0.02, mix(0.05, TOP, i / 8)))],
    [0.2, C.gold, range(26).map((i) => { const k = min(4, Math.floor(i / 5)); return on((i / 5 - k - 0.5) * (k % 2 ? -0.5 : 0.5) - 0.65, mix(0.05, TOP, i / 25), i ? W : 1); })],
    [0.14, RUST, [...range(9).map((i) => beside(i * 0.4 - 0.5, mix(0.08, HILL, i / 8))), crest, far, ...range(5).map((i) => on(1 - i * 0.1, mix(2.9, TOP, i / 4)))]],
    [0.02, DEEP, range(57).map((i) => on(i * 0.18 - 1.9, mix(0.04, TOP, i / 56), ROAD))],
  ] as [number, string, V3[]][]).map(([start, top, pts]) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)), false, "centripetal"), n = Math.ceil(curve.getLength() / 0.18);
    return { start, top, n, dots: curve.getSpacedPoints(n) };
  });
  // Where a footpath meets the road, it goes over the top of it.
  const road = routes[3].dots, rope = routes[2].dots, near = (list: THREE.Vector3[], x: number, z: number, r: number) => list.findIndex((d) => hypot(d.x - x, d.z - z) < r);
  routes.slice(0, 3).forEach((r) => r.dots.forEach((d) => road.forEach((q) => { if (abs(d.y - q.y) < 0.5 && hypot(d.x - q.x, d.z - q.z) < 0.4) d.y = max(d.y, q.y + 0.03); })));
  const a0 = near(rope, crest[0], crest[2], 0.12), b0 = near(rope, far[0], far[2], 0.12), u = rope[a0], v = rope[b0], dir = atan2(v.x - u.x, v.z - u.z);
  for (let i = a0 + 1; i < b0; i++) { const t = (i - a0) / (b0 - a0); rope[i].y = mix(u.y, v.y, t) - sin(t * PI) * 0.16; }
  routes.forEach((r, i) => land.strip(r.dots, i > 2 ? ROAD : W, r.top, i > 2 ? FERN : new THREE.Color(r.top).multiplyScalar(0.6).getStyle(), i > 2 ? 1.1 : 0.6, 0, (k) => i !== 2 || k < a0 || k >= b0));
  land.strip(road, 0.07, C.sand, "", 0, 0.014, (i) => i % 4 < 2);
  // A rope bridge over the gap. The road runs under it.
  for (let i = a0; i < b0; i += 0.5) { const p = rope[Math.floor(i)], q = rope[Math.floor(i) + 1], t = (i % 1) + 0.26; land.color(i % 1 ? C.honey : C.gold).box(0.45, 0.05, 0.065, mix(p.x, q.x, t), mix(p.y, q.y, t) - 0.05, mix(p.z, q.z, t), dir); }
  land.color(C.navy);
  [-0.22, 0.22].forEach((s) => {
    const rail = (i: number): V3 => [mix(u.x, v.x, i / 8) + cos(dir) * s, mix(u.y, v.y, i / 8) + 0.5 - sin((i / 8) * PI) * 0.24, mix(u.z, v.z, i / 8) - sin(dir) * s];
    range(9).forEach((i) => { const [x, y, z] = rail(i); if (i) land.bar(rail(i - 1), [x, y, z], 0.018); if (i % 8 < 1) land.box(0.07, 0.8, 0.07, x, y - 0.7, z, dir); });
  });

  // Firs and a few sheep stand clear of every path.
  const woods = press();
  range(200).forEach((i) => {
    const a = i % 3 ? i * 2.4 : noise(i) * 1.2 - 1.3, y = 0.1 + noise(i, 2) ** 1.5 * 3.4, r = big(y, a) + 0.16, x = sin(a) * r, z = cos(a) * r, h = 0.75 + noise(i, 3) * 0.6, low = Math.floor(y / 0.45) * 0.45;
    if (hypot(x - sx, z - sz) < 1.5 || routes.some((r) => near(r.dots, x, z, 0.5) >= 0)) return;
    if (i % 9 === 4) woods.color(C.navy).box(0.12, 0.1, 0.1, x + cos(a) * 0.18, low + 0.18, z - sin(a) * 0.18, a).box(0.2, 0.12, 0.1, x, low, z, a).color(C.paper).box(0.28, 0.18, 0.18, x, low + 0.1, z, a);
    else { woods.color(C.navy).box(0.06, 0.2, 0.06, x, low, z).color(i % 2 ? C.pine : FERN); range(3).forEach((k) => woods.plate((0.28 - k * 0.055) * h, 0.4 * h, x, low + (0.14 + k * 0.22) * h, z, 7, 0)); }
  });
  const clouds = [cloud(1.2, 0), cloud(0.9, 2), cloud(0.75, 4)];
  // Each wing is one triangle, seen from above and from below.
  const wing: [V3, V3, V3] = [[0, 0, 0.12], [0.5, 0.05, -0.08], [0, 0, -0.12]], [u1, u2, u3] = wing;
  const birds = flat(copies(8, press().color(C.navy).quad(...wing).quad(u3, u2, u1).mesh()));
  const sun = group(O, lamp(C.honey, 0.4, disc(1.7, C.gold)), lamp(C.sand, 0.3, disc(2.2, C.gold, 0, 0, -0.08))), dawn = turn(group([-4.6, 0, -6.5], sun), 0.6);

  const climbers = [C.paper, C.gold, RUST, C.teal].map((color, i) => still(i < 3 ? person(color, SKIN[(i + 1) % 3], 1.1) : rider(color, SKIN[0], C.paper, 0.95)));
  const banner = flag(TOMATO);
  return {
    root: stage(land.mesh(), woods.mesh(), group([-0.28, TOP, -0.4], press().color(C.navy).plate(0.04, 2.1, 0, 0, 0, 10).mesh(ball(0.07, C.gold, [0, 2.1, 0])), banner.mesh), ...[...climbers, ...clouds, birds, dawn].map((c) => group(O, c))),
    ...swing([-0.75, 0.24, 23, 0, 2.2, 0], [0.1, 0.6, 22.5, 0, 2, 0], [0.62, 0.3, 20.5, 0.1, 2.8, 0]).model,
    update({ p, time }) {
      climbers.forEach((who, i) => {
        const { dots, n, start } = routes[i], walks = i < 3, t = clamp((p - start) / ((walks ? 0.8 : 0.7) - start)), go = mix(t, ease(t), 0.5), s = go * n, k = min(n - 1, Math.floor(s));
        // They end in an arc around the flag, facing the view.
        const back = dots[max(0, k - 2)], ahead = dots[min(n, k + 3)], home = ease(go, 0.95, 1), step = walks ? sin(s * 1.2) * (1 - home) : 0, end = [0.2, -0.95, 0.8, 1.5][i], q = who.position;
        q.lerpVectors(dots[k], dots[k + 1], s - k);
        // Three of them hop for joy and one spins.
        q.set(mix(q.x, sin(end), home), mix(q.y, TOP + 0.015, home) + abs(step) * 0.06 + (walks ? abs(sin(clamp((p - 0.85 - i * 0.012) / 0.1) * TAU)) * 0.22 : 0), mix(q.z, cos(end), home));
        const way = atan2(ahead.x - back.x, ahead.z - back.z), out = [0.5, 0.75, 0.6, 0.45][i] - way, yaw = way + atan2(sin(out), cos(out)) * ease(go, 0.95, 1);
        who.rotation.set(0, walks ? yaw : yaw - PI / 2 + ease(p, 0.8, 0.95) * TAU, walks ? step * 0.06 : atan2(ahead.y - back.y, hypot(ahead.x - back.x, ahead.z - back.z)) * (1 - home));
      });
      // The flag goes up once everyone is there.
      const up = ease(p, 0.8, 0.9);
      banner.mesh.position.y = 0.75 + up * 0.95; banner.wave(time, up, pop(p, 0.85, 0.95));
      sun.position.y = mix(-2.4, 4.9, ease(p, 0.55, 0.95)); dawn.visible = p > 0.55;
      clouds.forEach((c, i) => {
        const a = [-1.5, 1.8, 2.6][i] + time * 0.025 + p * 0.5;
        c.position.set(sin(a) * 5.1, [2.7, 3.9, 1.9][i] + sin(time * 0.6 + i * 2) * 0.06, cos(a) * 5.1); c.rotation.y = a;
      });
      birds.place((o, i) => {
        const b = i >> 1, a = time * 0.35 + b * 0.5 + p * 3, r = 2.3 + b * 0.35, k = i % 2 ? 1 : -1;
        o.position.set(sin(a) * r, 6.9 + b * 0.28 + sin(time + b) * 0.1, cos(a) * r);
        o.rotation.set(0, a + PI / 2, k * (0.16 + sin(time * 7 + b * 1.3) * 0.45), "YXZ"); o.scale.x = k;
      });
    },
  };
}

/* The panel's table. Each topic is a small scene of its own. */
function topics(): Model {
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

  // A manager in the middle of the team. The lines between them light up.
  const team = [[-1.1, 0.4], [-0.5, -0.8], [0.5, -0.8], [1.1, 0.4]];
  const mates = team.map(([x, z], i) => { const m = still(i ? person([C.navy, C.paper, C.gold, RUST][i], SKIN[i % 3], 1.2) : rider(C.teal, SKIN[0], C.navy, 1, false)); m.position.set(x, 0.05, z); m.rotation.y = [-0.3, 0.35, -0.35, -0.5][i]; return m; });
  const plates = team.map(([x, z]) => lamp(C.gold, 0, press().plate(0.4, 0.05, x, 0, z, 28).mesh())), glowing = paint(TOMATO, { emissive: TOMATO, emissiveIntensity: 0.6 });
  const links = [[4, 0], [4, 1], [4, 2], [4, 3], [0, 1], [2, 3]].map(([a, b]) => { const [[x, z], [u, v]] = [team[a] ?? [0, 0.8], team[b]]; const at = (t: number): V3 => [mix(x, u, t * 0.6 + 0.2), 0.8 + sin(t * PI) * 0.55, mix(z, v, t * 0.6 + 0.2)], m = flat(press().line(at, 0.028, 24).mesh()); m.material = glowing; return { m, at }; });
  const beads = many(new THREE.SphereGeometry(0.08, 10, 8), 6, CREAM); shines(beads, LIT);
  const lead = still(person(C.navy, SKIN[2], 1.3)); lead.position.z = 0.8;

  // A pop-up book: pages turn, then two people and their small talk stand up.
  const pages = [0, 1].map(() => group(O, card("M0 0Q.6 .16 1.5 .02L1.5 .045Q.6 .2 0 .03", C.paper, 0, 1.9)));
  const cover = press().color(C.navy).box(3.2, 0.06, 2.1); range(8).forEach((i) => cover.color(i % 4 ? C.navy : C.gold).box(0.9 - (i % 4) * 0.1, 0.012, 0.05, i < 4 ? -0.75 : 0.75, 0.26, 0.35 + (i % 4) * 0.16));
  const talker = (color: string, head: string) => own({}, card("M-.35 0Q-.35 .7 0 .7Q.34 .7 .35 0", color, 0, 0.04), disc(0.22, head, 0, 0.95, -0.02, 0.045));
  const stands = [talker(C.teal, SKIN[1]), talker(RUST, SKIN[0]), size(bubble(C.navy, 1, ...dots(C.paper)), 0.75), size(bubble(C.gold, -1, ...dots(C.navy)), 0.75)].map((o, i) => group([(i % 2 ? 0.7 : -0.7) * (i > 1 ? 1.2 : 1), 0.28, i > 1 ? -0.26 : -0.1], o));
  const book = turn(group([0, 0.02, 0.1], cover.mesh(...[-1, 1].map((k) => card(`M0 0.16Q${k * 0.6} 0.35 ${k * 1.5} 0.2L${k * 1.5} .06L0 .06`, C.paper, 0, 1.9))), ...pages, ...stands), 0, 0.12);

  // An envelope that opens and closes. The letter comes halfway out.
  const flap = group([0, 1.5, 0], own({}, card("M-1.2 0L1.15 0L.12 -.85L-.12 -.85", C.teal, 0.16), disc(0.18, RUST, 0, -0.7, 0.18)));
  const paper = press().color(C.sand).box(2, 1.4, 0.03); range(4).forEach((i) => paper.color(i ? C.navy : C.gold).box(i ? 1.6 - i * 0.2 : 0.9, 0.06, 0.02, i ? 0.1 - i * 0.1 : -0.35, 1.1 - i * 0.2, 0.016));
  const note = paper.mesh(), letter = turn(group([0, 0.02, 0.1], press().color(C.teal).box(2.3, 1.5, 0.04, 0, 0, -0.08).mesh(card("M-1.2 0L1.15 0L1.15 1.5L0 .6L-1.2 1.5", C.mint, 0.07), card("M-1.2 0L1.15 0L0 .85", C.sea, 0.12)), note, flap), 0, -0.08);

  // Coins on one side, a person on the other. It tips, then finds its balance.
  const m = press().color(C.navy); range(4).forEach((i) => m.bar(O, [sin(i * PI / 2) * 0.45, -0.9, cos(i * PI / 2) * 0.45], 0.016));
  const pan = m.color(C.gold).plate(0.4, 0.14, 0, -1, 0, 28, 1.5).mesh();
  const money = range(5).map((i) => press().color(i % 2 ? C.gold : C.honey).plate(0.3, 0.1).mesh()), weigher = size(mates[0].clone(), 0.75); weigher.position.set(-0.06, -0.9, 0);
  const pans = [group(O, pan, ...money), group(O, pan.clone(), weigher)], bar = group([0, 2, 0], press().color(C.navy).box(2.7, 0.09, 0.1, 0, -0.045).mesh(ball(0.075, C.gold, [-1.3, 0, 0]), ball(0.075, C.gold, [1.3, 0, 0]), card("M-.05 .02L.05 .02L0 .35", C.gold)));
  const scale = group(O, press().color(C.navy).plate(0.7, 0.12, 0, 0, 0, 36, 0.9).plate(0.08, 2, 0, 0, 0, 12, 0.7).color(C.gold).plate(0.5, 0.12, 0, 0.12, 0, 28, 0.6).mesh(ball(0.12, C.paper, [0, 2, 0.05])), bar, ...pans);

  const crew = group(O, flat(press().color(C.mint).plate(1.55, 0.02, 0, -0.005, 0, 48).mesh()), lead, ...mates, ...plates, ...links.map((l) => l.m), beads);
  const all = table([page, crew, book, letter, scale].map((o, i) => size(group(O, o), [1.4, 1.3, 1.2, 1.4, 1.4][i])), { top: C.paper, foot: C.navy, people: [C.teal, C.navy, C.pine, RUST] });
  return {
    root: stage(flat(press().color(C.gold).plate(4.9, 0.1, 0, -0.12, -0.5, 72).color(C.honey).plate(4.5, 0.03, 0, -0.015, -0.5, 64).color(C.gold).plate(4.4, 0.03, 0, 0, -0.5, 64).mesh()), ...all.parts),
    ...swing([-0.45, 0.22, 18, 0, 2.2, -0.3], [-0.1, 0.36, 17.8, 0, 2.2, -0.3], [0.3, 0.27, 17.4, 0, 2.3, -0.3]).model,
    update(frame) {
      const { p, time, pick, on } = frame, u = range(5).map((i) => played(frame, i));
      all.change(frame);
      if (on(0) > 0.5) {
        const t = min(u[0], pick ? 1 : ease(p, 0.02, 0.45)) * 1.3, at = (l: (typeof lines)[number]) => clamp((t * sum - l.from) / l.w), k = max(0, lines.filter((l) => l.from <= t * sum).length - 1), l = lines[k];
        ink.place((o, i) => { const q = lines[i]; o.position.set(q.x, q.y, 0.036); o.scale.set(at(q) * q.w, q.h, 1); });
        const done = ease(t, 1, 1.1), r = pop(t, 1, 1.2);
        pen.position.set(mix(l.x + l.w * at(l), 1.1, done), mix(l.y + 0.03 + sin(t * 160) * 0.03 * (1 - done), 0.1, done), 0.05 + done * 0.12); pen.rotation.z = done * 0.4;
        grow(ribbon, r); ribbon.rotation.z = sin(time * 1.6) * 0.06 + (1 - r) * 0.6;
      }
      if (on(1) > 0.5) {
        links.forEach((l, i) => l.m.geometry.setDrawRange(0, Math.round(24 * ease(u[1], i < 4 ? 0.22 + i * 0.07 : 0.6, i < 4 ? 0.4 + i * 0.07 : 0.8)) * 24));
        plates.forEach((m, i) => { const s = 0.4 + i * 0.07; m.material.emissiveIntensity = ease(u[1], s, s + 0.1) * (0.75 + sin(time * 2 - i) * 0.12); mates[i].position.y = 0.05 + sin(ease(u[1], s, s + 0.22) * PI) * 0.3; });
        lead.rotation.y = sin(time * 0.7) * 0.5;
        beads.place((o, i) => { const s = (time * 0.35 + i * 0.35 + 0.5) % 1; o.position.set(...links[i].at(s)); o.scale.setScalar(sin(s * PI) * ease(u[1], 0.7, 0.9)); });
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
function cases(): Model {
  const ground = bernstein.stadium();
  // The body is turned on a lathe. Everything painted on it follows the same outline.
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
  const body = skin.mesh(tube, fin("M.62 0L-.4 0L-.85 1.3L-.4 1.3", C.navy, 0.07, -1.6, 0.4, 0), fin("M.1 .7L-.65 .7L-.7 .9L-.05 .9", C.gold, 0.09, -1.6, 0.4, 0),
    ...[1, -1].flatMap((s) => [fin("M.62 .2L-.4 .2L-1.3 2.8L-1 2.8", C.paper, 0.06, 0.16, -0.14, s), fin("M-1 2.8L-1.3 2.8L-1.5 3.1L-1.2 3.1", C.gold, 0.06, 0.16, -0.14, s), fin("M.22 0L-.26 0L-.65 1.1L-.4 1.1", C.gold, 0.05, -1.9, 0.22, s, 0.2),
      turn(lathe([[0.14, -0.45], [0.2, -0.2], [0.22, 0.24], [0.18, 0.26], [0.18, 0.12], [0, 0.12]], C.navy, [0.3, -0.4, s * 1.1]), 0, 0, -PI / 2), box(0.5, 0.4, 0.05, C.paper, [0.2, -0.28, s * 1.1], 0)]));
  const blades = press().color(C.mint); range(9).forEach((i) => blades.bar(O, [0.02, sin(i * TAU / 9) * 0.18, cos(i * TAU / 9) * 0.18], 0.018));
  const fans = flat(copies(2, blades.color(C.gold).bar(O, [0.08, 0, 0], 0.035).mesh())), strobe = lamp(CREAM, 1, ...[-1, 1].map((s) => ball(0.06, C.paper, [-1.2, 0.35, s * 2.9])));
  const shine = glow(0.8, LIT, 0.7); shine.position.set(1.3, -0.45, 0.3);
  const plane = group(O, body, fans, lamp(LIT, 1.2, ball(0.075, C.paper, [1.2, -0.45, 0])), strobe, shine), clouds = [cloud(1.5, 0), cloud(1.2, 2), cloud(0.95, 4)];
  const beat = {} as Frame;
  return {
    root: group(O, ...ground.root.children.slice(), plane, group(O, ...clouds)),
    ...swing([-0.5, 0.36, 26, -0.8, 2, 0.4], [0.05, 0.62, 25, 0, 2, 0.2], [0.34, 0.62, 25, 0, 2.1, 0]).model,
    update(frame) {
      const { p, time } = frame, t = ease(p, -0.1, 1.1), x = mix(-6.2, 2.9, t), z = mix(4.2, -2.4, t);
      Object.assign(beat, frame).step = Math.round(ease(p, 0.12, 0.8) * 160) / 80;
      ground.update!(beat);
      plane.position.set(x, mix(3.6, 5.9, t) + sin(time * 0.9) * 0.06, z);
      // It banks into the turn and levels out.
      plane.rotation.set(sin(t * PI) * -0.22 + sin(time * 0.7) * 0.025, mix(0.75, 0.4, t), mix(0.02, 0.16, t));
      fans.place((o, i) => { o.position.set(0.5, -0.4, i ? 1.1 : -1.1); o.rotation.x = time * 9; });
      strobe.material.emissiveIntensity = max(0, sin(time * 3)) ** 8 * 1.5;
      clouds.forEach((c, i) => {
        // They drift, and the plane pushes them aside as it comes through.
        const [cx, cy, cz] = [[-4.6, 4, 2.7], [5, 5.6, -3.4], [0.5, 6.9, -5]][i], close = max(0, 1 - hypot(x - cx, z - cz) / 3), gone = i ? 0 : ease(p, 0.2, 0.6);
        c.position.set(cx + sin(time * 0.16 + i * 2) * 0.4 - gone * 3.2, cy - close * 0.35 + gone * 1.6, cz + close * 0.9 - gone * 6); c.scale.y = 1 - close * 0.3;
      });
    },
  };
}

/* Dinner. Talk rises from around the table until all of it glows. */
function dinner(): Model {
  const TOP = 1.2, leaf = "#5f9a5a", crust = "#c98a48", bend = PI / 2;
  // Where they sit. The first is in a wheelchair, which faces +x by itself.
  const seats = [[-4.5, 0], [-2.8, -1.8], [-0.9, -1.8], [0.9, -1.8], [2.8, -1.8], [4.5, 0], [2.4, 1.8], [-2.4, 1.8]];
  const bodies = seats.map((_, i) => hips(i ? sitter([C.teal, RUST, C.paper, C.gold, C.mint, C.olive][i % 6], SKIN[(i * 2) % 3]) : rider(C.teal, SKIN[2], C.navy)));
  const guests = seats.map(([x, z], i) => size(turn(group([x, 0, z], bodies[i], ...(i ? [chair(C.honey, OAK)] : [])), i === 5 ? -bend : z > 0 ? PI : 0), 1.56));

  // A place each: pizza, spaghetti or salad, a glass, a napkin and a fork
  const spots = seats.map(([x, z]) => (abs(x) > 4 ? [x * 0.8, 0, sign(x) * bend] : [x, z * 0.45, z > 0 ? 0 : PI]));
  /** Bite number i of a pile, `far` from its middle. */
  const bite = (it: ReturnType<typeof press>, i: number, r: number, color: string, far: number, y: number, x = 0) => it.color(color).plate(r, r * 1.5, x + sin(i * 2.4) * far, y, cos(i * 2.4) * far, 5 + i % 2, 0.4);
  const plates = range(3).map((k) => {
    const it = press().color(RUST).box(0.2, 0.014, 0.4, -0.55).color(C.navy).box(0.028, 0.02, 0.35, -0.55, 0.014).color(C.paper).plate(0.28, 0.045, 0, 0, 0, 28, 1.4).color(C.mint).plate(0.28, 0.012, 0, 0.041);
    if (!k) it.color(C.honey).plate(0.27, 0.05, 0, 0.05, 0, 3).color(crust).box(0.45, 0.07, 0.07, 0, 0.05, -0.14);
    range(3).forEach((i) => { if (k === 1) bite(it.color(C.sand).plate((a) => 0.22 - i * 0.05 + sin(a * 9 + i) * 0.015, 0.05, 0, 0.05 + i * 0.05), i, 0.08, OAK, 0.08, 0.2); });
    if (k > 1) range(7).forEach((i) => bite(it, i, 0.1, i % 4 === 1 ? TOMATO : leaf, 0.03 * i, i < 3 ? 0.12 : 0.05));
    const list = spots.filter((_, i) => i % 3 === k), m = copies(list.length, it.mesh());
    m.place((o, i) => { const [x, z, a] = list[i]; o.position.set(x, TOP, z); o.rotation.y = a; }); return m;
  });
  const cups = spots.map(([x, z, a]): V3 => [x + cos(a) * 0.5 - sin(a) * 0.24, TOP, z - sin(a) * 0.5 - cos(a) * 0.24]);
  const glass = (r: number, h: number, color: string) => many(new THREE.CylinderGeometry(r, r * 0.8, h, 14).translate(0, h / 2, 0), 8, color);
  const glasses = glass(0.1, 0.3, C.mint), water = glass(0.085, 0.22, C.teal); Object.assign(glasses.material, { transparent: true, opacity: 0.45 }); glasses.castShadow = false; glasses.place((o, i) => o.position.set(...cups[i]));

  // On the table: a pizza, a loaf, a bowl of salad and candles
  const wicks = [-2.5, -0.7, 0.7, 2.5], board = press().color(WOOD).box(8.4, 0.14, 2.5, 0, TOP - 0.14).color(OAK).box(7.8, 0.2, 2, 0, TOP - 0.35).color(C.paper).box(8.5, 0.014, 0.75, 0, TOP);
  [-1, 1].forEach((s) => board.color(OAK).box(0.16, 1, 0.16, s * 3.5, 0, 0.75).box(0.16, 1, 0.16, s * 3.5, 0, -0.75).color(RUST).box(8.5, 0.02, 0.05, 0, TOP, s * 0.3).color(C.paper).box(0.02, 0.4, 0.75, s * 4.24, TOP - 0.4));
  board.color(OAK).box(0.95, 0.05, 0.5, 0, TOP + 0.01).plate(0.7, 0.03, -1.6, TOP + 0.02, 0, 32).color(crust).plate(0.6, 0.07, -1.6, TOP + 0.05, 0, 32).color(C.honey).plate(0.55, 0.02, -1.6, TOP + 0.12, 0, 28).color(TOMATO);
  range(9).forEach((i) => board.plate(0.075, 0.018, sin(i * 2.4) * (0.12 + i * 0.04) - 1.6, TOP + 0.14, cos(i * 2.4) * (0.12 + i * 0.04), 10));
  board.color(OAK); range(3).forEach((i) => board.box(1.1, 0.006, 0.018, -1.6, TOP + 0.14, 0, i * 1 + 0.2));
  wicks.forEach((x) => board.color(C.gold).plate(0.14, 0.05, x, TOP + 0.014, 0.04, 16).color(C.paper).plate(0.05, 0.4, x, TOP + 0.06, 0.04, 12));
  board.color(C.teal).plate(0.32, 0.3, 1.6, TOP, 0, 30, 1.9); range(16).forEach((i) => bite(board, i, 0.17, i % 5 === 3 ? TOMATO : leaf, 0.12 * i ** 0.5, TOP + 0.4 - i * 0.012, 1.6));
  const feast = board.mesh(...range(5).map((i) => { const m = solid(new THREE.SphereGeometry(0.16, 10, 8), i % 2 ? C.gold : crust, [i * 0.16 - 0.3, TOP + 0.18, 0]); m.scale.set(0.7, 0.85, 1.3); return m; }));
  const flames = many(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1.9, 1).translate(0, 0.09, 0), 4, CREAM); shines(flames, "#ff9a2e", 0.7);
  const flare = glow(1.2, LIT, 0), warm = wicks.map((x) => { const g = flare.clone(); g.position.set(x, TOP + 0.55, 0.04); return g; });
  const pool = turn(glow(1, LIT, 0), 0, -bend); pool.scale.set(5.2, 1.7, 1); pool.position.y = TOP + 0.025;

  // A paneled wall, a rug and a string of lights
  const hall = press().color(C.pine).box(10.8, 5.6, 0.2, 0, 0, -3.3).color(C.deep).box(10.9, 1.5, 0.24, 0, 0, -3.3).color(C.gold).box(10.9, 0.07, 0.3, 0, 1.5, -3.3).box(11, 0.12, 0.3, 0, 5.6, -3.3).color(C.pine); range(7).forEach((i) => hall.box(1.2, 0.95, 0.03, i * 1.5 - 4.4, 0.3, -3.1));
  range(3).forEach((i) => hall.color(i % 2 ? C.gold : DEEP).box(11.3 - i * 0.35, 0.02, 6.6 - i * 0.35, 0, 0.02 + i * 0.012, 0.16));
  const wire = (t: number): V3 => [mix(-5.3, 5.3, t), 5.4 - abs(sin(t * PI * 3)) * 0.6, -3]; hall.color(C.navy); 
  const back = hall.line(wire, 0.018, 48).mesh();
  const bulbs = many(new THREE.SphereGeometry(0.12, 12, 10).translate(0, -0.14, 0), 18, CREAM); shines(bulbs, "#ff9a2e", 0.55);
  const wash = glow(1, LIT, 0); wash.scale.set(5.3, 1.5, 1); wash.position.set(0, 4.1, -3);

  // The pitcher goes from place to place and fills each glass.
  const pitcher = own({}, lathe([[0, 0], [0.2, 0], [0.26, 0.16], [0.16, 0.45], [0.2, 0.6], [0.12, 0.45], [0, 0.45]], C.gold), solid(new THREE.TorusGeometry(0.16, 0.03, 6, 14), C.gold, [0.24, 0.35, 0]));
  const steam = flat(own({}, ...range(3).map((i) => press().color(C.paper).line((t) => [i * 0.3 - 0.3 + sin(t * 7 + i) * 0.07, t * 0.9, 0], 0.022).mesh())));

  // What they kept talking about: internships, disclosing and a campus everyone can get into
  const talk = [
    bubble(C.mint, -1, press().color(C.gold).box(0.85, 0.5, 0.06, 0, 0.24, 0.08).box(0.05, 0.14, 0.06, -0.16, 0.75, 0.08).box(0.05, 0.14, 0.06, 0.16, 0.75, 0.08).box(0.35, 0.05, 0.06, 0, 0.85, 0.08).color(C.navy).box(0.85, 0.05, 0.075, 0, 0.45, 0.08).color(C.paper).box(0.12, 0.12, 0.09, 0, 0.4, 0.08).mesh()),
    bubble(C.gold, -1, ...dots(C.navy)),
    bubble(C.paper, -1, box(0.9, 0.6, 0.05, C.teal, [0, 0.22, 0.08], 0), card("M-.45 .8L.46 .8L0 .45", C.mint, 0.12), disc(0.07, RUST, 0, 0.5, 0.12)),
    bubble(C.teal, -1, card("M-.08 .2L.4 .2L.4 .65Q.4 .9 .16 .9Q-.08 .9 -.08 .65", C.paper, 0.08), disc(0.035, C.navy, 0.3, 0.5, 0.09), card("M-.65 .12L.52 .12L.52 .2L-.08 .2", C.gold, 0.1, 0.09)),
    bubble(RUST, -1, ...dots(C.paper)),
  ].map((b, i) => group([i * 1.9 - 3.3, 3 + (i % 2) * 0.35 - (i > 3 ? 0.35 : 0), i > 3 ? -0.6 : -2], flat(b)));
  const { shot, model } = swing([-0.62, 0.24, 21, -0.2, 2.2, -0.4], [-0.3, 0.42, 21, 0, 2.3, -0.4], [0.22, 0.27, 21, 0, 2.6, -0.4]);
  return {
    root: stage(group(O, back, wash, bulbs), group(O, feast, ...plates, glasses, water, pool, flames, steam, pitcher), ...guests, ...talk, group(O, ...warm)),
    ...model,
    update({ p, time }) {
      const end = ease(p, 0.65, 0.9);
      back.material.color.setScalar(1 - end * 0.45);
      talk.forEach((b, i) => {
        const k = [0, 3, 1, 2, 4][i] * 0.12, t = pop(p, 0.14 + k, 0.26 + k), g = b.children[0];
        grow(g, t); g.position.y = sin(time * 1.3 + i * 1.7) * 0.06; g.rotation.set(0, shot[0] * 0.6, (1 - t) * 0.5);
      });
      // They turn to one another, and nod.
      bodies.forEach((b, i) => {
        const to = ease(sin(time * 0.45 + (i >> 1) * 1.6 + 1), -0.5, 0.5) * (i > 5 ? -0.35 : 0.4), nod = sin(time * 1.9 + i) * 0.02;
        b.rotation.set(i ? nod + 0.04 : 0, i ? (i % 2 ? to : -to) : sin(time * 0.6) * 0.2, i ? 0 : -nod);
      });
      const way = clamp((p - 0.08) / 0.7) * 8, k = min(7, Math.floor(way)), go = ease(way - k, 0, 0.5), from = k ? cups[(9 - k) % 8] : [0, 0, 0.9], to = cups[(8 - k) % 8], pour = sin(ease(way - k, 0.45, 1) * PI);
      pitcher.position.set(mix(from[0], to[0], go) + pour * 0.2, TOP + 0.02 + sin(go * PI) * 0.45 + pour * 0.3, mix(from[2], to[2], go) * 0.8);
      pitcher.rotation.z = pour * 0.9;
      water.place((o, i) => { const s = clamp((way - ((8 - i) % 8) - 0.55) / 0.4), [x, y, z] = cups[i]; o.position.set(x, y + 0.02, z); o.scale.set(s && 1, s, 1); });
      flames.place((o, i) => { const s = 0.85 + end * 0.5 + sin(time * 9 + i * 2) * 0.06; o.position.set(wicks[i], TOP + 0.5, 0.04); o.scale.set(s, s + sin(time * 13 + i) * 0.1, s); });
      warm.forEach((g) => { g.rotation.y = shot[0]; }); fade(flare, 0.35 + end * 0.5 + sin(time * 7) * 0.03);
      fade(pool, end * 0.75); fade(wash, 0.12 + ease(p, 0.45, 0.85) * 0.55);
      bulbs.place((o, i) => { o.position.set(...wire((i + 0.5) / 18)); o.rotation.z = sin(time * 0.9 + i) * 0.12; o.scale.setScalar(mix(0.55, 1.1, pop(p, 0.4 + i * 0.018, 0.5 + i * 0.018))); });
      // Steam stretches up from the pizza, lets go and thins out.
      const s = (time * 0.22 + 0.4) % 1; steam.scale.set(1, sin(s * PI) ** 0.4, 1); steam.position.set(-1.6, TOP + 0.16 + s * s * 0.8, 0); steam.rotation.y = shot[0];
    },
  };
}
export const models: Models = { room, opening, topics, cases, dinner };
