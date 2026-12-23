import * as THREE from "three";
import { C, each, armchair, ball, beam, bench, between, boxShape, chair, clamp, cord, cut, dye, ease, fuse, glows, group, hoop, house, box, join, many, mix, noise, paint, person, polygon, poses, range, rod, seated, sign, size, solid, tree, turn, walker, walking, type Backdrop, type Making, type Models, type Mover, type Pose, type V3 } from "./kit";
import { land } from "./land";

const BRICK = "#b5674a", WOOD = "#8a5a34", OAK = "#a8763b", BARK = "#6b4426", PLANK = "#c79a62", BOARD = "#bf8f56", BRASS = "#c4963f", TAN = "#dcb27c", LEAF = "#5f8f63", LAWN = "#84b596", SAGE = "#5c9a94", BLUE = "#124a74", GREY = "#7b8f86", ASH = "#d9d4c8", SNOW = "#fffdf6", GLASS = "#dcefec", GLOW = "#ffd98a", LIT = "#fff0c4", COOL = "#e3ebee";
/** Hair, trousers and three of the woods that people are made of. */
const HAIR = "#3b2416", KHAKI = "#8a7a5c", AMBER = "#c08a55", UMBER = "#94613a", EBONY = "#6a4227";
const v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

/* ---- Shared by these models ---- */
/** A box with sharp edges, the cheapest shape there is. */
const block = (wide: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) => box(wide, h, d, color, [x, y, z], 0);
/** Still pieces in one drawing. */
const set = (...parts: THREE.Object3D[]) => fuse(group([0, 0, 0], ...parts));
/** Up and down again as t goes from 0 to 1. */
const arc = (t: number) => Math.sin(t * Math.PI);
/** How much each of three options is chosen, adding up to one. */
const shares = (on: (i: number) => number) => { const all = [on(0), on(1), on(2)], sum = all[0] + all[1] + all[2] || 1; return all.map((n) => n / sum); };
/** Swells from nothing and is not drawn at all when it is gone. */
const show = (o: THREE.Object3D, s: number, tall = s) => { o.visible = s > 0.002; o.scale.set(s, tall, s); };
/** Too small or too flat for a shadow. */
const hush = (...all: THREE.Object3D[]) => all.forEach((o) => { o.castShadow = false; });
/** On stage before the rest. */
const first = <T extends THREE.Object3D>(o: T) => { o.userData.first = true; return o; };
/** Where someone's right hand is. */
function hand(who: Mover, to: THREE.Vector3) {
  who.updateMatrix();
  return to.setFromMatrixPosition(who.hands.R.matrix).applyMatrix4(who.matrix);
}
/** Takes a pose only when `now` has changed since the last one. */
const strike = (who: Mover, now: number, pose: () => Pose) => { if (who.userData.now !== now) who.pose(pose()); who.userData.now = now; };
const plant = (x: number, y: number, z: number) => group([x, y, z], rod(0.24, 0.18, 0.4, C.gold), ...range(9).map((i) => turn(group([0, 0.35, 0], turn(solid(new THREE.SphereGeometry(0.55, 8, 6).scale(0.2, 1, 0.06).translate(0, 0.55, 0), i % 2 ? LEAF : C.pine), 0, 0.3 + (i % 3) * 0.2)), i * 2.4)));
const laptop = (x: number, y: number, z: number) => group([x, y, z], block(0.52, 0.02, 0.34, GREY), turn(block(0.52, 0.34, 0.02, C.navy, 0, 0, 0.17), 0, 0.2));
/** A top on two sides. */
const desk = (x: number, y: number, z: number, wide: number, d: number, color: string, ...on: THREE.Object3D[]) => group([x, y, z], block(wide, 0.08, d, color, 0, 0.86), ...[-1, 1].map((k) => block(0.08, 0.86, d - 0.12, WOOD, k * (wide / 2 - 0.1))), block(wide - 0.3, 0.4, 0.04, OAK, 0, 0.44, 0.1 - d / 2), group([0, 0.94, 0], ...on));
const boards = (x: number, y: number, z: number, wide: number, d: number, n: number) => range(n).map((i) => block(wide / n - 0.002, 0.08, d, i % 2 ? PLANK : BOARD, x + ((i + 0.5) / n - 0.5) * wide, y - 0.08, z));
/** A window on a wall, with nine panes and something to see. */
const sash = (x: number, y: number, z: number, wide: number, h: number, ...seen: THREE.Object3D[]) => group([x, y, z], block(wide, h, 0.04, GLASS), ...seen, ...range(4).map((i) => block(0.08, h, 0.3, SNOW, (i / 3 - 0.5) * wide)), ...[0, 0.68, 1].map((k) => block(wide + 0.08, 0.08, 0.32, SNOW, 0, k * h - 0.04)), block(wide + 0.3, 0.08, 0.6, OAK, 0, -0.12));

/* A brass globe turns under a paper plane, from Mumbai to Ann Arbor. Each stop springs out as a little souvenir. */
function* route(): Making {
  const R = 3.7, MID = 5.25, H = 0.4, RAD = Math.PI / 180;
  const roof = (wide: number, h: number, color: string, x: number, y: number) => cut(polygon([[-wide / 2, 0], [wide / 2, 0], [0, h]]), 0.5, color, [x, y, 0], 0);
  const arch = (x: number, h: number, a: number, color: string) => cut(polygon([[-x, 0], [-a, 0], [-a, h / 2], [0, h * 0.8], [a, h / 2], [a, 0], [x, 0], [x, h], [-x, h]]), 0.34, color, [0, 0, 0], 0);
  const masts = (x: number, h: number, color: string, tip: string) => [-x, x].flatMap((k) => [rod(0.05, 0.05, h, color, [k, 0, 0.1]), ball(0.08, tip, [k, h, 0.1])]);
  const stops: [name: string, lat: number, lon: number, x: number, y: number, ...THREE.Object3D[]][] = [
    ["Mumbai", 19, 73, -1.8, -1, arch(0.42, 0.7, 0.17, TAN), ...masts(0.4, 0.8, TAN, C.gold)],
    ["New Delhi", 29, 77, 1.4, 1, arch(0.32, 0.5, 0.1, C.paper), ball(0.24, C.paper, [0, 0.6, 0]), ...masts(0.5, 0.7, BRICK, C.paper)],
    ["New Jersey", 40, -74, 1.9, -1.2, block(1.1, 0.4, 0.4, BRICK), roof(1.3, 0.24, C.teal, 0, 0.4), block(0.24, 0.8, 0.6, C.paper), rod(0, 0.2, 0.3, C.gold, [0, 0.8, 0.1], 8)],
    ["Illinois", 40, -88, -2, -0.8, block(0.56, 0.4, 0.4, BRICK), roof(0.7, 0.3, C.paper, 0, 0.4), block(0.2, 0.3, 0.5, C.paper), rod(0.12, 0.12, 0.8, C.paper, [0.45, 0, 0]), ball(0.12, C.navy, [0.45, 0.8, 0])],
    ["Pennsylvania", 41, -78, 2.1, 0.6, block(0.9, 0.4, 0.3, C.paper), ...range(6).map((i) => rod(0.03, 0.03, 0.4, SNOW, [i * 0.15 - 0.375, 0, 0.2])), block(1, 0.1, 0.5, TAN, 0, 0.4), roof(1, 0.24, C.paper, 0, 0.5)],
    ["Ann Arbor", 42, -84, -0.4, 1, block(0.36, 0.9, 0.36, C.sand), block(0.27, 0.3, 0.27, C.sand, 0, 0.9), rod(0, 0.2, 0.3, C.teal, [0, 1.2, 0], 8), ball(0.11, C.paper, [0, 0.7, 0.1]), ...range(3).map((i) => block(0.04, 0.4, 0.4, WOOD, i * 0.1 - 0.1, 0.15)), block(0.4, 0.3, 0.3, BRICK, 0.4), roof(0.5, 0.2, C.navy, 0.4, 0.3), rod(0.02, 0.03, 0.4, BARK, [-0.45, 0, 0]), ball(0.17, LEAF, [-0.45, 0.42, 0]), ball(0.12, LEAF, [-0.4, 0.6, 0])],
  ];
  yield;
  const cards = stops.map(([name, , , , , ...bits], i) => {
    const back = i > 4 ? C.gold : C.paper, { geometry, material } = sign(name, H, C.navy, back), { width } = geometry.parameters, face = solid(new THREE.PlaneGeometry(width, H), material[4], [0, H / 2, 0.345]);
    face.castShadow = false;
    return group([0, 0, 0], set(block(width + 0.06, H + 0.06, 0.66, back, 0, -0.03), block(width + 0.16, 0.05, 0.76, LEAF, 0, H + 0.03), group([0, H + 0.08, 0], ...bits)), face);
  });
  yield;
  // Land in even dots and night as two dark skins on the far side.
  const onGlobe = (lat: number, lon: number, r: number, to = new THREE.Vector3()) => to.setFromSphericalCoords(r, (90 - lat) * RAD, lon * RAD);
  const place = (o: THREE.Object3D, lat: number, lon: number, r: number) => o.quaternion.setFromUnitVectors(up, v.copy(onGlobe(lat, lon, r, o.position)).normalize());
  const spots = land().filter(([lat, lon]) => { const k = Math.cos(lat * RAD), n = lon / 2.5 + 72; return Math.floor((n + 1) * k) > Math.floor(n * k); });
  const dots = many(new THREE.CylinderGeometry(0.062, 0.072, 0.16, 7), spots.length, (i) => { const a = Math.abs(spots[i][0]); return a > 64 ? SNOW : a > 45 || a < 12 ? LAWN : C.sand; });
  yield; dots.place((o, i) => place(o, ...spots[i], R));
  yield;
  const sea = solid(new THREE.SphereGeometry(R, 56, 36), C.teal);
  const DARK = new THREE.Vector3(0.78, -0.35, -0.52), night = [0.1, 0.3].map((k) => { const skin = solid(new THREE.SphereGeometry(R + k / 2, 48, 20, 0, 7, 0, 1.68 - k), paint(C.deep, { transparent: true, opacity: 0.5 }), [0, MID, 0]); skin.quaternion.setFromUnitVectors(up, DARK); return skin; });
  // The line that joins them. `u` counts hops and the second one is the long one.
  const LAND = [0.11, 0.48, 0.565, 0.645, 0.73];
  const along = (u: number, r = 0, to?: THREE.Vector3) => { const leg = Math.min(4, Math.floor(u)), t = u - leg, [, a, b] = stops[leg], [, c, d] = stops[leg + 1], far = arc(t) * (leg === 1 ? 1 : 0.1); return onGlobe(mix(a, c, t) + far * 24, mix(b, d, t), R + 0.1 + far * 0.24 + r, to); };
  const line = Object.assign(new THREE.CatmullRomCurve3(), { getPoint: (t: number) => along(t * 5), getUtoTmapping: (t: number) => t });
  const wire = solid(new THREE.TubeGeometry(line, 160, 0.042, 6), C.gold), globe = group([0, 0, 0], sea, dots, wire);
  yield;
  const clouds = many(join([-1, 0, 1].map((k) => new THREE.SphereGeometry(0.15 - k * k * 0.04, 9, 6).scale(1.15, 0.62, 1).translate(k * 0.17, 0, 0))), 11, "#ffffff");
  const ring = set(cut((s) => { s.absarc(0, 0, R + 0.72, 0, Math.PI * 2); s.holes.push(new THREE.Path().absarc(0, 0, R + 0.44, 0, Math.PI * 2, true)); }, 0.18, BRASS), rod(0.08, 0.08, 0.7, C.gold, [0, R + 0.1, 0]));
  yield;
  const ticks = many(boxShape(0.022, 0.1, 0.012), 72, C.deep); ticks.place((o, i) => { const a = i * 5 * RAD; o.position.set(Math.sin(a) * (R + 0.5), Math.cos(a) * (R + 0.5), 0.115); o.rotation.z = -a; o.scale.y = i % 6 ? 1 : 2; });
  const tilt = group([0, MID, 0], globe, ring, ticks, clouds), pins = many(rod(0.022, 0.022, 1, BRASS).geometry, 6, BRASS);
  const stand = set(rod(1.8, 2, 0.2, WOOD), rod(1.5, 1.7, 0.4, BARK), rod(0.4, 0.9, 0.6, WOOD), hoop(R + 1, 0.1, BRASS, [0, MID, 0], -Math.PI), ...[1, -1].map((k) => block(0.8, 0.2, 0.2, C.gold, k * (R + 0.8), MID - 0.1)),
    box(0.6, 0.8, 0.3, BRICK, [-4.8, 0, 2.5]), hoop(0.1, 0.03, BARK, [-4.8, 0.8, 2.5]),
    group([3.8, 0, 2.6], ...[C.navy, C.paper, C.pine, C.gold].map((color, i) => turn(block(1.25 - i * 0.09, 0.18, 0.86, color, 0, i * 0.18), Math.sin(i * 2 + 1) * 0.3)), rod(0.24, 0.24, 0.2, C.deep, [0, 0.7, 0]), turn(block(0.7, 0.05, 0.7, C.deep, 0, 0.9), 0.6)));
  yield;
  const guest = person(C.gold, AMBER, 1.75, { hair: "long", tint: HAIR, legs: C.navy, pose: { ...poses.wave, head: [-0.35] } }), plane = solid(new THREE.ConeGeometry(0.5, 1.2, 3).rotateX(Math.PI / 2).scale(1, 0.3, 1), SNOW);
  yield;
  guest.position.set(-3.95, 0, 2.6); hush(dots, ticks, wire, clouds, ...night);
  const at = new THREE.Vector3(), ahead = new THREE.Vector3();
  const root = group([0, 0, 0], first(stand), first(tilt), ...night.map(first), pins, ...cards, guest, plane);
  yield;
  return {
    root,
    views: [{ eye: [-3, 7.2, 25], at: [0, 4.9, 0] }, { eye: [2, 7.6, 22], at: [0, 4.75, 0] }],
    alive: true,
    update({ p, time, light }) {
      const go = ease(p, 0.12, 0.52), spin = globe.matrixWorld;
      light.from = [-12, 16, 12];
      globe.rotation.y = mix(-76, 82, go) * RAD; tilt.rotation.x = mix(0.24, 0.5, go); tilt.updateMatrixWorld();
      clouds.place((o, i) => place(o, (i * 37) % 70 - 45, i * 33 + time - go * 60, R + 0.29));
      const u = LAND.reduce((hops, land, i) => hops + ease(p, (LAND[i - 1] ?? 0) + 0.02, land), 0);
      wire.geometry.setDrawRange(0, Math.floor(u * 32) * 36);
      // Each souvenir springs out on its pin. The first two fold away as India turns out of sight.
      pins.place((o, i) => {
        const [, lat, lon, x, y] = stops[i], here = LAND[i - 1] ?? -1, out = ease(p, here - 0.03, here + 0.05) * (i < 2 ? 1 - ease(p, 0.21, 0.31) : 1), card = cards[i];
        onGlobe(lat, lon, R, o.position).applyMatrix4(spin);
        v.set(x, y + Math.sin(time * 0.8 + i) * 0.02, 0.75).multiplyScalar(out);
        card.position.copy(o.position).add(v); card.rotation.y = (1 - out) * 1.2 - x * 0.08; show(card, i > 4 ? out * 1.22 : out);
        o.scale.set(out, v.length(), out); o.quaternion.setFromUnitVectors(up, v.normalize());
      });
      // The plane leads the line, then goes round the tower at home.
      const home = ease(p, 0.73, 0.82), a = time * 0.45 + p * 6 - 2.2;
      [at, ahead].forEach((to, i) => { along(u + i * 0.02, 0.25, to).applyMatrix4(spin); to.lerp(v.set(Math.cos(a + i) * 1.75, 1.35, -Math.sin(a + i)).add(cards[5].position), home); });
      plane.position.copy(at); plane.up.copy(at).setY(at.y - MID + 9 * home); plane.lookAt(ahead); guest.lookAt(at.x, 0, 9);
    },
  };
}

/* One scientist, eight colleagues. In each of their lenses the same person is another size. */
function* raters(): Making {
  const look = { hair: "bun", tint: HAIR, legs: KHAKI, cut: "coat" } as const, skin = UMBER, tints = [C.gold, C.teal, BRICK, C.pine];
  const flask = (liquid: string) => group([0, 0, 0], rod(0.13, 0.2, 0.2, liquid), rod(0.05, 0.13, 0.2, GLASS, [0, 0.2, 0]), rod(0.05, 0.05, 0.2, GLASS, [0, 0.35, 0]), rod(0.07, 0.07, 0.03, GLASS, [0, 0.55, 0]));
  // The bench goes round behind the scientist and leaves the front open.
  const arc = (r1: number, r2: number, h: number, color: string, y: number) => turn(cut((s) => { s.absarc(0, 0, r2, 2.7, 6.7); s.absarc(0, 0, r1, 6.7, 2.7, true); }, h, color, [0, y, 0], 0), 0, Math.PI / 2);
  const flasks = yield* each(range(10), (i) => { const a = 1.2 + i * 0.42; return size(group([Math.sin(a) * 1.85, 1.08, Math.cos(a) * 1.85], flask(tints[i % 4])), 0.9 + (i % 3) * 0.2); });
  yield;
  const lab = set(...flasks, rod(5.4, 5.4, 0.2, WOOD, [0, 0, -0.2], 72), rod(5.3, 5.3, 0.22, BRASS, [0, 0, -0.2], 72), ...range(4).map((i) => turn(block(10.2, 0.02, 0.04, WOOD, 0, 0.21), (i + 0.5) * Math.PI / 4)), rod(1.3, 1.3, 0.44, C.paper), rod(1.1, 1.1, 0.5, C.teal), arc(1.6, 2.1, 0.8, SAGE, 0.6), arc(1.5, 2.2, 0.1, SNOW, 1.03), box(0.7, 0.3, 0.4, BRICK, [0.2, 0.2, 3.7]), hoop(0.14, 0.02, C.deep, [0.2, 0.5, 3.7]));
  yield;
  const star = walker(C.navy, skin, 2.35, look), cup = flask(C.gold); star.position.y = 0.5; star.hands.R.add(size(turn(cup, 0, Math.PI), 0.6));
  const peers = yield* each([0.92, 0.33, 0.72, 0.23, 0.84, 0.52, 0.64, 0.42], (s, i) => {
    // Eight in a ring, wider at the sides so that no lens hides another.
    const a = (i - 3.5) * Math.PI / 4, who = walker(i % 2 ? tints[i >> 1] : C.paper, i % 3 ? C.sand : EBONY, 1.6 + noise(i, 3) * 0.2, { hair: (["bob", "cap", "short", "wrap", "curls", "cap", "long", "short"] as const)[i], cut: i % 2 ? undefined : "coat" });
    who.position.set(-Math.sin(a) * (4.7 + 1.7 * Math.cos(a)), 0.22, Math.cos(a) * 3.3 - Math.sin(Math.abs(a)) * 0.7); who.rotation.y = Math.PI - a; who.hands.R.add(group([0, 0, 0])); who.hands.L.add(turn(set(block(0.24, 0.32, 0.03, C.navy, 0, 0, 0.06), block(0.2, 0.27, 0.03, SNOW, 0, 0.02, 0.07)), 0, 1.2));
    const twin = person(C.navy, skin, 1, look), pane = solid(new THREE.CircleGeometry(0.72, 40), paint(SNOW, { transparent: true, opacity: 0.66 }), [0, 1.5, 0]);
    twin.position.set(0, 0.86, 0.03); hush(twin.children[0], pane);
    return { s, a, who, twin, lens: group([0, 0, 0], set(hoop(0.75, 0.055, BRASS, [0, 1.5, 0]), rod(0.05, 0.06, 0.9, WOOD, [0, -0.15, 0]), block(1.06, 0.32, 0.05, SNOW, 0, 0.32, 0.09), ...range(5).map((k) => solid(new THREE.CircleGeometry(0.07, 12), k < s * 5 - 0.5 ? C.navy : ASH, [k * 0.19 - 0.38, 0.48, 0.13]))), pane, twin) };
  });
  const root = group([0, 0, 0], first(lab), star, ...peers.flatMap(({ who, lens }) => [who, lens]));
  yield;
  return {
    root,
    views: [{ eye: [-6.6, 9, 20.4], at: [0, 1.6, 0] }, { eye: [4.2, 10, 21], at: [0, 1.75, 0] }],
    alive: true,
    update({ p, time }) {
      peers.forEach(({ s, a, who, twin, lens }, i) => {
        const wait = ((i * 3) % 8) * 0.07, t = ease(p, 0.03 + wait, 0.15 + wait), h = mix(0.4, s, t);
        strike(who, t, () => between(poses.read, { ...poses.read, armR: [2, 0.3, 0.5], head: [-0.1] }, t));
        // Every lens faces the reader.
        hand(who, lens.position); lens.rotation.set(-0.12, mix(-0.31, 0.2, p), Math.sin(a) * 0.07, "YXZ"); lens.scale.setScalar(mix(0.4, 1, t)); twin.scale.set(h, h, h * 0.3);
      });
      star.pose({ ...poses.stand, armR: [1, 0.75, 1.1, Math.sin(time * 1.6) * 0.12 - 0.5], head: [0, 0.06, p - 0.5 + Math.sin(time * 0.5) * 0.1] });
    },
  };
}

/* One life in five steps, from a garden to an office. The letter comes early or late, lights the years that follow and is carried to a manager's desk. */
function* disclose(): Making {
  const F = 1.1, Z = 1.9, xs = range(5).map((i) => i * 1.15 - 4.5), tops = range(5).map((i) => 0.3 + i * 0.2), tall = [0.9, 1.15, 1.4, 1.65, 1.8], skin = TAN, hair = { hair: "curls", tint: HAIR, legs: C.navy } as const;
  const me = (i: number, top: string, pose: Pose, ...held: THREE.Object3D[]) => turn(group([xs[i], tops[i], Z], person(top, skin, tall[i], { ...hair, pose, cut: i > 2 ? "coat" : undefined }), size(group([0, 0, 0], ...held), tall[i])), 0.2);
  // The same person at four ages, with a balloon, a book, a skateboard and a degree.
  const ages = yield* each([
    () => me(0, C.gold, { ...poses.wave, armL: [0.2, 2.2, 0.3] }, rod(0.01, 0.01, 0.7, SNOW, [0.42, 1.2, 0]), ball(0.28, BRICK, [0.42, 2.1, 0])),
    () => me(1, C.gold, poses.read, ...[-1, 1].map((k) => turn(block(0.16, 0.01, 0.2, C.teal, k * 0.08, 0.76, 0.32), 0, 0.5, k * -0.2))),
    () => me(2, C.gold, { armL: [0.2, 1.2, 0.2], armR: [0.2, 1.1, 0.4], legL: [0.2, 0.3, 0.3], legR: [0.2, 0.3, 0.3] }, block(0.7, 0.03, 0.2, BRICK, 0, 0.02)),
    () => me(3, C.navy, { ...poses.stand, armL: [0.1, 2.6, 0.2] }, block(0.42, 0.03, 0.42, C.deep, 0, 1.46), rod(0.14, 0.14, 0.14, C.deep, [0, 1.33, 0]), rod(0.04, 0.04, 0.3, SNOW, [0.36, 1.36, 0])),
  ], (make) => make());
  yield;
  const home = turn(group([-3.4, 0.1, -0.8], house({ roof: BRICK }, 0.95)), 0.2);
  yield;
  const lawn = set(...ages, home, block(10.5, 0.1, 6.6, LAWN), ...xs.map((x, i) => block(1.1, tops[i] - 0.1, 1.7, i % 2 ? C.mint : C.paper, x, 0.1, Z)), group([-4.6, 0.1, -1.5], tree(LEAF, 1.75)), ...[1.4, 4.2, 4.8].map((x) => group([x, 0.1, 2], ...[[0, 0.3], [0.3, 0.22], [-0.3, 0.2]].map(([a, r]) => ball(r, LEAF, [a, r * 0.6, 0])))), group([2.9, 0.1, 2], bench()), ...range(12).map((i) => ball(0.06, [C.gold, C.paper, BRICK][i % 3], [1.1 + i * 0.3, 0.2, 2.6 + noise(i) * 0.4])));
  yield;
  const office = set(block(7.2, 0.9, 4.2, SAGE, 1.6, 0.1, -1), ...boards(1.6, F, -1, 7.2, 4.3, 12), block(1.9, 0.02, 1.4, BRICK, 1.1, F, -1.7), block(7.2, 3.7, 0.2, C.paper, 1.6, F, -3), sash(1.7, F + 1.2, -2.86, 2.2, 1.9, block(2.2, 0.5, 0.1, LEAF), ball(0.5, LEAF, [-0.6, 0.7, -0.4])), block(7.4, 0.1, 0.2, WOOD, 1.6, F + 3.7, -3),
    // Shelves, a board of notes and a plant.
    block(1.3, 2.5, 0.5, WOOD, 4.4, F, -2.8), ...range(28).map((i) => block(0.1, 0.34 + noise(i) * 0.14, 0.1, [C.navy, C.gold, C.teal, BRICK, C.pine, SNOW][i * i % 6], 4 + (i % 7) * 0.13, F + 0.1 + Math.floor(i / 7) * 0.6, -2.55)), block(1.1, 0.8, 0.1, OAK, -1, F + 1.7, -2.9), ...range(6).map((i) => block(0.2, 0.26, 0.02, i % 4 ? SNOW : C.gold, (i % 3) * 0.3 - 1.3, F + 1.8 + (i % 2) * 0.35, -2.84)), plant(3.4, F, -2.5),
    turn(desk(3.5, F, -0.4, 2.5, 1, C.paper, laptop(0.4, 0, 0), rod(0.08, 0.07, 0.15, BRICK, [-0.3, 0, -0.2])), -0.2));
  yield;
  const [boss, mate, other, self] = ([[C.navy, UMBER, "short", 1.9, 3.9, -1.4], [C.pine, C.sand, "bob", 1.75, 2.4, -2.1], [BRICK, EBONY, "cap", 1.8, 4.6, 0.7], [C.gold, skin, "curls", 1.8, 0, 0]] as const).map(([top, wood, style, h, x, z]) => { const who = walker(top, wood, h, style === "curls" ? hair : { hair: style }); who.position.set(x, F, z); return who; });
  yield;
  // A letter with a flap that opens, and the copy that is handed over.
  const [letter, copy] = [0, 1].map(() => group([0, 0, 0], set(block(1.1, 0.7, 0.03, SNOW, 0, 0, -0.05), cut(polygon([[-0.55, 0], [0.55, 0], [0.55, 0.7], [0, 0.34], [-0.55, 0.7]]), 0.02, C.paper, [0, 0, 0.04], 0)), group([0, 0.7, 0.06], cut(polygon([[-0.54, 0], [0.54, 0], [0, -0.44]]), 0.02, C.gold, [0, 0, 0], 0)), set(block(0.9, 0.6, 0.02, SNOW), ...range(3).map((i) => block(0.6, 0.03, 0.03, GREY, 0, 0.5 - i * 0.1)))));
  yield;
  // Years lit in gold, a worry, someone's own quiet corner and a desk by itself.
  const known = many(boxShape(1, 1, 1), 5, C.gold), knot = cord(range(26).map((i): V3 => [Math.sin(i * 2.3) * 0.3, Math.cos(i * 1.7) * 0.2, 0]), 0.02, C.navy), glow = glows(2, GLOW, 0.9);
  yield;
  const nook = set(...[-1, 0, 1].map((k) => turn(block(0.64, 1.75, 0.05, k ? C.teal : SAGE, k * 0.6, 0, -0.4), k * -0.3)), armchair(C.gold, 1.15), rod(0.02, 0.02, 1.4, C.deep, [0.9, 0, 0]), rod(0.12, 0.22, 0.24, LIT, [0.9, 1.3, 0])), own = set(desk(0, 0, 0, 1.5, 0.7, C.paper, laptop(0, 0, 0)), group([0, 0, -0.6], chair(C.navy, 1.35)));
  const out = { armR: [1, 0.1, 0.6, 0.1] };
  nook.position.set(1, F, -2); self.hands.R.add(group([0, 0, 0])); own.position.copy(nook.position);
  const root = group([0, 0, 0], first(lawn), first(office), self, mate, boss, other, letter, copy, known, knot, nook, own, glow);
  yield;
  return {
    root,
    views: [{ eye: [-4.4, 7.9, 21.9], at: [0.15, 2.15, 0] }, { eye: [2.8, 8, 22.2], at: [-0.1, 2.2, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const late = on(1) / (on(0) + on(1) || 1), told = ease(p, 0.62, 0.75), warm = told * (1 - late), cool = told * late;
      light.sun = 1 - cool * 0.3; if (cool > 0.5) light.warm = COOL; light.from = [p * 5 - 9, 17, 12]; light.lamp = { ...light.lamp, at: [1.7, 3, -1.5], power: 4 * warm };
      // Walking in with it, holding it out, then hands together or down.
      const go = ease(p, 0.36, 0.56), stride = arc(go) ** 0.5, reach = ease(p, 0.3, 0.36) * (1 - told), give = ease(p, 0.55, 0.64), held = ease(p, 0.29, 0.36), open = ease(p, 0.05, 0.16);
      self.position.set(xs[4] + go * 1.7, F, mix(Z, 0, go)); self.rotation.y = mix(0.2, 2.3, ease(p, 0.33, 0.42)) - ease(p, 0.52, 0.6) * 1.1;
      const now = told + late * 3; strike(self, p + late * 3, () => between(between(between(poses.stand, poses.clap, warm), out, reach), walking(go * 1.3, 1, out), stride));
      // The letter opens over the age it came at. Its copy passes from age to age, then from hand to desk.
      const over = (u: number, to: THREE.Vector3) => to.set(xs[0] + u * 1.15, 1.8 + u * 0.55 + arc(u) ** 2 * 0.4, Z);
      over(1 + 3 * late, letter.position).lerp(v.copy(self.position).setY(4), late); letter.position.y += Math.sin(time) * 0.05; letter.rotation.y = Math.sin(time * 0.7) * 0.08; letter.children[1].rotation.x = open * -2.9; letter.children[2].position.y = open * 0.36;
      over(mix(1 + ease(p, 0.15, 0.34) * 3, 4, late), copy.position).lerp(hand(self, v), held).lerp(v.set(2.6, F + 1, -0.1), give); copy.position.y += arc(give) * 0.3; copy.position.z += (1 - held) * 0.4; copy.position.x -= arc(held) * 0.5;
      copy.rotation.set(give * -1.55, held * (1 - give), 0); copy.children[1].rotation.x = told * -2.2; show(copy, 0.5 * ease(p, 0.13, 0.18));
      known.place((o, i) => { o.position.set(xs[i], 0.12, 2.58); o.scale.set(ease(p, 0.1 + i * 0.05, 0.16 + i * 0.05) * 1.08 * (i > 3 ? 1 : i && clamp(1 - late * 1.1)), tops[i] - 0.1, 0.4); });
      show(nook, warm); show(own, cool); show(knot, warm); knot.position.copy(self.position).setY(4); knot.rotation.set(0, Math.sin(time * 0.8) * 0.3, Math.sin(time) * 0.1);
      // The room makes space or turns away.
      boss.rotation.y = -0.75; strike(boss, now, () => between(poses.carry, late > 0.5 ? poses.crossed : poses.talk, told * Math.abs(1 - 2 * late)));
      mate.rotation.y = mix(-0.5 * warm, 2.7, cool); strike(mate, now, () => between(poses.phone, poses.wave, warm)); mate.rotation.z = Math.sin(time * 2) * 0.03 * warm;
      other.rotation.y = mix(-0.7 - warm * 0.4, 1, cool); strike(other, now, () => between(poses.read, poses.show, warm));
      glow.set(0, 1.9, 2.6, -2, 0.75 * warm, 0.9); glow.set(1, letter.position.x, letter.position.y + 0.7, letter.position.z - 0.2, 0.55 * open, 0.9);
    },
  };
}

/* A boardroom and three ways to take over. A key changes hands and one walks out, two build at one table or a leaking roof is mended before the numbers climb again. */
function* ceo(): Making {
  const G = 0.2, TOP = G + 0.94, LX = 2.8, LZ = -1.3;
  const face = (x: number, top: string, skin: string, tint: string) => group([x, G + 4, -2.9], block(0.68, 0.86, 0.06, OAK), block(0.56, 0.74, 0.02, GLASS, 0, 0.06, 0.04), block(0.44, 0.2, 0.04, top, 0, 0.06, 0.05), block(0.3, 0.27, 0.03, tint, 0, 0.36, 0.06), block(0.22, 0.24, 0.04, skin, 0, 0.29, 0.07));
  const faces = [C.navy, GREY, BARK, C.pine].map((top, i) => face(i * 0.77 - 4.35, top, i % 2 ? AMBER : C.sand, i > 2 ? ASH : HAIR));
  yield;
  const room = set(...faces, block(10, 0.1, 6.9, WOOD), ...boards(0, G, 0, 10, 6.8, 16), block(5.5, 0.02, 2.9, C.pine, -1.3, G, 1.6), block(9.8, 5.1, 0.2, C.paper, 0, G, -3), sash(0.75, G + 0.9, -2.86, 3.3, 3, ...[2, 2.8, 1.4, 2.4, 1.8].flatMap((h, i) => [block(0.6, h, 0.1, i % 2 ? BLUE : SAGE, i * 0.6 - 1.25), ...range(12).map((k) => block(0.1, 0.2, 0.12, noise(i + k * 5) > 0.3 ? GLASS : GLOW, i * 0.6 - 1.42 + (k % 3) * 0.17, h - 0.3 - Math.floor(k / 3) * 0.35))])), block(10, 0.2, 0.3, OAK, 0, G + 5.1, -3), block(1.6, 3.3, 0.3, OAK, 3.75, G, -3), block(1.3, 3.1, 0.34, C.deep, 3.75, G, -3),
    // A roof with one board missing.
    ...range(6).map((i) => block(0.12, 0.2, 1.4, WOOD, 1 + i * 0.78, G + 4.9, -2.4)), ...[-2.9, -1.9].map((z) => block(4.1, 0.1, 0.44, BOARD, 2.95, G + 5.1, z)), block(1, 0.1, 0.44, PLANK, 1.3, G + 5.1, -2.4), block(1.8, 0.1, 0.44, PLANK, 4.1, G + 5.1, -2.4),
    block(3.7, 0.5, 0.8, OAK, -3, G, -2.4), ...[[-3, 0.5, 0], [-1, 0.5, 0], [-4.3, 1.7, 1.5]].map(([x, z, spin]) => turn(group([x, G, z], chair(C.teal, 2)), spin)), plant(-4.4, G, 2.9),
    desk(-1.7, G, 1.6, 3.9, 1.5, OAK, laptop(-1.3, 0, 0), ...range(3).map((i) => turn(block(0.38, 0.02, 0.5, i % 2 ? C.mint : SNOW, i * 0.5 - 0.7, 0, 0.1), i - 0.4))));
  yield;
  // Blocks, one for each step up the chart. The last three bars are the years after the handover.
  const LEVEL = [[4, 5, 6, 7, 8, 9], [4, 5, 5, 6, 7, 8], [7, 5, 3, 2, 5, 8]], cubes = many(boxShape(0.5, 0.3, 0.5), 54, (i) => i < 27 ? C.teal : C.gold), tower = many(boxShape(0.3, 0.2, 0.3), 5, (i) => i % 2 ? C.teal : C.gold), rain = many(boxShape(0.04, 0.2, 0.04), 12, SAGE);
  const her = walker(C.gold, AMBER, 1.95, { hair: "long", tint: HAIR, legs: C.navy }), him = walker(C.pine, C.sand, 2.1, { hair: "short", tint: ASH, legs: KHAKI });
  yield;
  const seat = set(...range(5).map((i) => turn(block(0.1, 0.1, 1, C.deep), i * 1.26)), rod(0.05, 0.05, 0.4, C.deep), box(1, 0.1, 0.9, C.navy, [0, 0.4, 0]), box(1, 1.7, 0.2, C.navy, [0, 0.4, -0.5], 0.08), ...[-0.5, 0.5].map((x) => block(0.1, 0.4, 0.6, C.deep, x, 0.5))), door = set(block(1.3, 3.1, 0.1, SAGE, -0.65), ...[0.2, 1.6].map((y) => block(0.9, 1.2, 0.14, C.teal, -0.65, y)), ball(0.1, C.navy, [-1.15, 1.45, 0]));
  const key = set(hoop(0.2, 0.06, C.gold), block(0.1, 0.6, 0.1, C.gold, 0, -0.8), ...[-0.8, -0.6].map((y) => block(0.2, 0.1, 0.1, C.gold, 0.1, y))), pic = set(face(0, C.gold, AMBER, HAIR));
  yield;
  const ladder = set(...[-1, 1].map((k) => turn(group([k * 0.7, 0, 0], ...[-0.27, 0.27].map((z) => block(0.1, 2.5, 0.1, C.teal, 0, 0, z)), ...range(6).map((i) => block(0.1, 0.1, 0.5, C.paper, 0, 0.3 + i * 0.36))), 0, 0, k * 0.24)), block(0.4, 0.1, 0.7, C.paper, 0, 2.4), rod(0.5, 0.4, 0.4, GREY, [-0.2, 0, -0.9])), plank = solid(boxShape(1.36, 0.1, 0.42), C.gold), hammer = set(block(0.05, 0.5, 0.05, WOOD, 0, -0.1), block(0.3, 0.1, 0.1, C.deep, 0, 0.36));
  seat.position.set(1, G, 1.4); seat.rotation.y = -0.6; door.position.set(4.4, G, -2.76); ladder.position.set(LX, G, LZ); her.hands.R.add(hammer); hammer.rotation.x = -2.5; him.hands.R.add(group([0, 0, 0]));
  const root = group([0, 0, 0], first(room), cubes, her, him, seat, door, key, pic, ladder, plank, tower, rain);
  yield;
  return {
    root,
    views: [{ eye: [-4.6, 7.1, 21.4], at: [0.3, 2.3, 0] }, { eye: [3.1, 6.9, 22], at: [-0.3, 2.35, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const [a, b, c] = shares(on), busy = Math.min(1, (1 - Math.max(a, b, c)) * 3), wet = c * (1 - ease(p, 0.5, 0.62));
      light.sun = 1 - wet * 0.4; if (wet > 0.3) light.warm = COOL; light.from = [p * 4 - 9, 13, 14];
      cubes.place((o, i) => { const bar = Math.floor(i / 9), wait = bar * 0.17 + c * 0.12 - 0.45, s = clamp((LEVEL[0][bar] * a + LEVEL[1][bar] * b + LEVEL[2][bar] * c) * (bar < 3 ? 1 : ease(p, wait, wait + 0.28)) - i % 9); o.position.set(bar * 0.58 - 4.4, G + 0.5 + (i % 9) * 0.315, -2.4); o.scale.set(s && 1, s, 1); });
      // She takes the key and the chair, or climbs the ladder.
      const sit = mix(ease(p, 0.44, 0.56), 1, b) * (1 - ease(c, 0, 0.3)), foot = ease(c, 0.4, 0.85), climb = ease(c, 0.78, 1);
      her.rotation.y = mix(mix(1, -0.6, sit), 1.35, foot);
      her.position.set(mix(1.9 - sit * 0.95, LX - 1 + climb * 0.65, foot) + arc(foot) * 0.5, G + climb * 2.1, mix(1.9 - sit * 0.4, LZ, foot));
      const lift = mix(1, ease(p, 0.2, 0.56), c), now = p + b * 3 + c * 9; strike(her, now + (c > 0.5 && p > 0.6 ? time : 0), () => between(between(c > 0.5 ? { armL: [mix(3, 1.4, lift), 0.2], armR: [2.9 - Math.max(0, Math.sin(time * 5)) * (p > 0.6 ? 0.25 : 0), 0.2, 0.25], head: [-0.4], legL: [0.4, 0, 0.8] } : { ...poses.stand, armR: [1 - ease(p, 0.36, 0.46), 0.2, 0.4] }, seated(b > 0.5 ? "talk" : "sit"), sit), walking(c * 1.4), busy * (1 - sit)));
      // He leaves by the door, stays beside her or holds the ladder.
      const go = ease(p, 0.3, 0.64), pass = ease(p, 0.12, 0.3), bye = ease(p, 0.63, 0.73), much = Math.max(arc(go) ** 0.5 * a, busy); him.rotation.y = (mix(-0.95, 3.2, ease(p, 0.28, 0.36)) + bye * 2.4) * a + 0.4 * b - 1.25 * c;
      him.rotation.z = Math.sin(time * 2) * 0.03 * (1 - c); him.position.set(mix(3.3, 3.7, go) * a - b + (LX + 1) * c, G, mix(1.95, -2.5, go) * a + 0.6 * b + LZ * c - arc(b) * 0.8);
      strike(him, now, () => between(b > 0.5 ? seated("talk") : a > 0.5 ? between({ ...poses.stand, armR: [1.3 - pass, 0.1, 0.4] }, { armR: poses.wave.armL }, bye) : { ...poses.push, head: [-0.5] }, walking(go * 2.5 * a + b * 3 + c), much));
      door.rotation.y = 0.1 + ease(p, 0.36, 0.5) * 1.4 * ease(a, 0, 0.35);
      // The key flies to her hand, then lies on the table.
      const lay = ease(p, 0.6, 0.7), seen = ease(p, 0.56, 0.7);
      hand(him, key.position).lerp(hand(her, w), pass).setY(key.position.y + 0.4).lerp(v.set(-0.8, TOP + 0.1, 1.7), lay); key.position.y += arc(pass) * 0.9 + arc(lay) * 0.5; key.rotation.set(lay * -1.57, pass * 6.28, lay, "YXZ"); show(key, ease(a, 0.4, 1));
      // One table and one tower, a block from each in turn.
      tower.place((o, i) => { const s = p - i * 0.11, t = ease(s, 0.1, 0.24); o.position.set((i % 2 ? -0.5 : 0.3) * (1 - t) - 0.3, TOP + i * 0.2 * t + arc(t) * 0.6, 1.8); o.rotation.y = i * 0.35; o.scale.setScalar(ease(b, 0.4, 1) * ease(s, 0.02, 0.1)); });
      // Rain through the roof and the gold plank that ends it.
      show(ladder, climb); show(hammer, climb); plank.position.set(2.5, G + mix(4.6, 5.1, lift) + arc(lift) * 0.6, mix(-1.2, -2.4, ease(lift, 0.3, 1)));
      rain.place((o, i) => { const t = (time + noise(i)) % 1; o.position.set(LX + noise(i, 2) - 0.7, G + mix(5, 0.4, t * t), LZ - 0.9); o.scale.setScalar(wet); });
      show(pic, seen); pic.position.set(-1.27, 1 - seen, 0.05);
    },
  };
}

/* The office after hours, desks pushed back for a dance. One floor and three ways across: a straight line alone, a partner's steps copied a beat behind or a calm lit circle of the dancer's own. */
function* dance(): Making {
  const Y = 0.3, TILE = 1.1, TURN = Math.PI * 2, POST = 4.5;
  const tiles = many(boxShape(TILE - 0.02, 0.1, TILE - 0.02), 49, (i) => (i % 2 ? BLUE : "#2470a0")); tiles.place((o, i) => o.position.set(((i % 7) - 3) * TILE, Y - 0.1, (Math.floor(i / 7) - 3) * TILE));
  // Lights on wires, from post to post and in to the middle.
  const posts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => new THREE.Vector3(a * POST, a ? 5.3 : 5.9, b * POST)), wires = [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1], [1, 2], [3, 0]].map(([a, b]) => range(11).map((i) => { const at = posts[a].clone().lerp(posts[b], i / 10); at.y -= arc(i / 10) * 0.6; return at; })), bulbs = wires.flatMap((points) => points.filter((_, i) => i % 2));
  const lights = [...wires.map((points) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.014, 4), C.deep)), ...bulbs.map(({ x, y, z }) => ball(0.06, LIT, [x, y - 0.07, z]))];
  yield;
  const hall = set(...lights, block(9.8, 0.2, 9.8, C.deep), ...posts.slice(0, 4).map(({ x, z }) => rod(0.05, 0.1, 5.2, WOOD, [x, 0, z])), turn(rod(0.2, 0.13, 0.4, C.deep, [-POST, 5.1, -POST]), 2.1, 0, -0.7),
    // A gramophone, a screen, files and a plant.
    desk(-0.4, 0.2, -4.4, 1.9, 0.8, OAK, block(0.7, 0.2, 0.6, BARK, -0.2), rod(0.24, 0.24, 0.24, C.deep, [-0.3, 0, 0]), turn(rod(0.44, 0.05, 0.6, C.gold, [0.2, 0.5, -0.2]), 0, 0.95, 0.35)), desk(2.1, 0.2, -4.4, 1.9, 0.8, OAK, laptop(-0.3, 0, 0)),
    block(0.6, 1.5, 0.6, SAGE, -3, 0.2, -4.4), ...[0.3, 1].map((y) => block(0.5, 0.6, 0.6, C.teal, -3, y, -4.38)), plant(-3, 1.7, -4.4));
  yield;
  // The ball, and the patches of light it throws.
  const facets = new THREE.SphereGeometry(0.66, 24, 15).toNonIndexed(), tint = new THREE.Color(); facets.computeVertexNormals();
  yield; facets.setAttribute("color", new THREE.Float32BufferAttribute(range(facets.attributes.position.count).flatMap((i) => tint.setScalar(0.4 + noise(Math.floor(i / 6)) * 0.6).toArray()), 3));
  const mirror = solid(facets, dye, [0, 4.8, 0]), specks = many(rod(0.13, 0.13, 0.01, GLASS).geometry, 40, (i) => (i % 4 ? GLASS : GLOW)), prints = many(join([new THREE.CylinderGeometry(0.2, 0.2, 0.04).scale(1, 1, 1.6).translate(0, 0, 0.16), new THREE.CylinderGeometry(0.15, 0.15, 0.04).translate(0, 0, -0.32)]), 12, () => "#ffffff");
  const ring = set(rod(2.4, 2.4, 0.03, C.gold, [0, 0, 0], 72), rod(2.3, 2.3, 0.05, C.pine, [0, 0, 0], 72)), lamp = set(rod(0.3, 0.3, 0.1, C.deep), rod(0.04, 0.04, 2.7, C.gold), block(1, 0.05, 0.05, C.gold, 0.45, 2.7), rod(0.14, 0.4, 0.34, LIT, [0.9, 2.4, 0]));
  yield;
  ring.position.y = Y; lamp.position.set(-2, Y, -1.7);
  const self = walker(C.gold, AMBER, 2.3, { hair: "bun", legs: C.paper }), pal = walker(C.teal, EBONY, 2.4, { hair: "short", legs: KHAKI });
  yield;
  // People who watch and rock to the music.
  const crowd = ([[-1.7, -4.3, 0.2, C.pine, "cap", "show"], [0.9, -4.3, 0, BRICK, "curls", "clap"], [3.2, -4.2, -0.4, C.paper, "bob", "talk"], [4.4, -0.7, -1.5, GREY, "short", "crossed"], [-4.4, -0.7, 1.4, C.honey, "wrap", "clap"]] as const).map(([x, z, spin, top, hair, pose], i) => turn(group([x, 0.2, z], person(top, i % 2 ? UMBER : C.sand, 2 + noise(i) * 0.1, { hair, pose })), spin));
  yield;
  const n = bulbs.length, shine = glows(n + 1, GLOW, 0.34), spot = beam([0, 0, 0], [0, -1, 0], 1, GLOW, 0.36, 0.14); bulbs.forEach(({ x, y, z }, i) => shine.set(i, x, y - 0.07, z, 0.7, 0.3)); spot.position.copy(posts[0]); hush(tiles, specks, prints, ring);
  // The three routes, mixed by how much each is chosen. Gives back the way they face.
  let W: number[];
  const here = new THREE.Vector3(), way = (t: number, to: THREE.Vector3) => { const a = (1 - t) * 6 - 0.5; return to.set((t * 4 - 2.8 + Math.sin(t * TURN) * 0.75) * W[1] + Math.sin(a) * 1.4 * W[2], 0, (t * 6 - 3) * W[0] + (t * 4.4 - 1.9) * W[1] + Math.cos(a) * 1.4 * W[2]); }, facing = (t: number, to: THREE.Vector3) => { way(t + 0.01, v).sub(way(t, to)); return Math.atan2(v.x, v.z); };
  // Each way has a move of its own, thrown in on the beat and held at the end.
  const high = [0.05, 2.75, 0.1], MOVES: Pose[] = [{ ...poses.hips, armL: high, legL: [0, 0.2] }, { ...poses.hips, armR: high, legR: [0, 0.2] }, { armL: [0.2, 1.5, 0.4], armR: [0.2, 1.5, 0.4], head: [-0.2, -0.1] }];
  const root = group([0, 0, 0], first(hall), tiles, ring, prints, ...crowd, lamp, mirror, specks, self, pal, spot, shine);
  yield;
  return {
    root,
    views: [{ eye: [-4.6, 10.6, 20.4], at: [0.45, 1.9, 0] }, { eye: [3.6, 11, 20.8], at: [-0.4, 1.8, 0] }],
    alive: true,
    update({ p, on, time, light }) {
      const [solo, pair, calm] = W = shares(on), t = ease(p, 0.04, 0.72), going = arc(clamp((p - 0.04) / 0.68)) ** 0.5, end = ease(p, 0.64, 0.76), hop = Math.abs(Math.sin(time * 1.6)) * 0.03;
      light.sun = 0.6; light.sky = 0.8; light.warm = LIT; light.from = [-7, 17, 9]; light.lamp = { ...light.lamp, at: [-0.9, 3.3, 1.8], power: 11 * calm };
      // Each print lights up as a foot comes down on it. The partner's lie to one side.
      prints.place((o, i) => { const k = i % 6, a = (k + 0.5) / 6, side = k % 2 ? -0.25 : 0.25, spin = facing(a, o.position), pal = i > 5; o.position.add(w.set(Math.cos(spin) * side + (pal ? 1.75 : 0), Y + 0.03 + calm * 0.05, -Math.sin(spin) * side - (pal ? 0.6 : 0))); o.rotation.y = spin; o.scale.setScalar(pal ? ease(pair, 0.4, 1) : 1); prints.setColorAt(i, tint.set(pal ? C.teal : k % 2 ? C.gold : GLOW).multiplyScalar(0.4 + 0.6 * ease(t, a - 0.09, a))); }); prints.instanceColor!.needsUpdate = true;
      const spin = facing(t, here), move = (late: number, much: number, to: Pose) => between(walking(t * 3 * much, going * much), to, mix(0.4 + 0.4 * Math.sin(t * 19 + time * 1.6 - late), 1, end) * much), pose = move(0, 1, between(between(MOVES[0], MOVES[1], pair), MOVES[2], calm)); pose.head![2] += pair * 0.8;
      self.position.copy(here).lerp(v.set(0, 0, 0), end * calm).setY(Y + 0.06 + hop); self.rotation.y = mix(spin, Math.abs(spin) > 2 ? Math.sign(spin) * TURN : 0.12, end); const now = p + pair * 3 + calm * 9 + (end < 1 ? time : 0); strike(self, now, () => pose);
      // The partner leads, dances with the others or gives room.
      pal.position.set((here.x + 1.75) * pair + 2.1 * solo + 3.1 * calm, Y + 0.05 + hop, (here.z - 0.6) * pair - 2.8 * solo + 1.5 * calm); pal.rotation.y = mix(spin, 0.1, end) * pair + 2.6 * solo - 1.35 * calm; strike(pal, now, () => move(-0.5, pair, MOVES[1]));
      crowd.forEach((o, i) => { o.rotation.z = Math.sin(time * 1.6 + i) * 0.04; }); show(lamp, calm); show(ring, calm, Math.min(1, calm * 9)); mirror.rotation.y = time * 0.35 + p;
      specks.place((o, i) => { const far = Math.sqrt(i / 40) * 3.7, a = i * 2.4 + time * 0.16 + p; o.position.set(Math.sin(a) * far, Y + 0.012, Math.cos(a) * far); o.scale.setScalar(far < 2.6 ? 1 - calm : 1); });
      // One light: tight on someone alone, wide over two, soft over the circle.
      const wide = solo + 1.8 * pair + 2.2 * calm; v.copy(self.position).lerp(w.set(0, Y, 0), calm).sub(spot.position); v.x += pair * 0.6; spot.scale.set(wide, v.length(), wide); spot.quaternion.setFromUnitVectors(w.set(0, -1, 0), v.normalize());
      shine.set(n, -1.1, 2.9, -1.7, 0.85 * calm, 1.1);
    },
  };
}
export const models: Models = { route, raters, disclose, ceo, dance };
export const backdrop: Backdrop = { key: "raters", p: 1, pick: 0, view: { eye: [2, 13, 21.5], at: [0, 0.2, 1] } };
