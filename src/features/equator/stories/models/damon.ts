import * as THREE from "three";
import { C, armchair, ball, beam, between, birds, box, car, clamp, confetti, cord, crowdShapes, cut, ease, enter, fuse, gem, glows, group, hoop, lamppost, many, mix, noise, paint, polygon, person, poses, puffs, range, rider, rod, roller, seated, sheet, size, slab, solid, tree, turn, walker, wood, type Backdrop, type Color, type Hair, type Making, type Models, type Pose, type V3 } from "./kit";

const BRICK = "#b5674a", WOOD = "#a8763b", WALNUT = "#5b4027", SLATE = "#23425a", cloth = [C.teal, C.gold, C.navy, BRICK, C.mint, C.paper, C.pine], { sin, cos, PI } = Math;
/** Arms thrown up in a V. */
const UP: Pose = { armL: [0.2, 2.4, 0.3, -1.57], armR: [0.2, 2.4, 0.3, -1.57], head: [-0.15] };
/** Boxes with square edges, a row for each: width, height, depth, color, x, y, z. */
const boxes = (...rows: [number, number, number, Color, number?, number?, number?][]) => rows.map(([w, h, d, color, x = 0, y = 0, z = 0]) => box(w, h, d, color, [x, y, z], 0));
const still = (...parts: THREE.Object3D[]) => fuse(group([0, 0, 0], ...parts));
const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, way = 0) => { o.position.set(x, y, z); o.rotation.y = way; return o; };
/** Casts no shadow, which is one drawing less. */
const quiet = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { c.castShadow = false; }); return o; };
const apart = <T extends THREE.Object3D>(o: T) => { o.userData.apart = true; return o; };
/** A round plate facing the viewer. */
const disc = (r: number, d: number, color: Color, at: V3 = [0, 0, 0], sides = 24) => solid(new THREE.CylinderGeometry(r, r, d, sides).rotateX(PI / 2), color, at);
/** A thin straight piece from one point to another. */
const stick = (a: V3, b: V3, r: number, color: Color) => { const way = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), s = rod(r, r, way.length(), color, a, 8); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()); return s; };
/** A drawing with no thickness. */
const picture = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: V3) => quiet(solid(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), (sheet(w, h, draw).material as THREE.Material[])[4], at));
const year = (c: CanvasRenderingContext2D, text: string, x: number, y: number, h: number) => { c.textAlign = "center"; c.textBaseline = "middle"; c.font = `500 ${h}px ClubSans, Arial, sans-serif`; c.fillText(text, x, y); };
const bulb = (color: string, power = 0) => paint(color, { emissive: color, emissiveIntensity: power });
/** True when `v` is new, so the shadows have to follow. */
const news = () => { let last = -1; return (v: number) => v !== last && ((last = v), true); };
/** Many people in the same pose, put in their places by `place`. */
const crowd = (n: number, kind: "stand" | "sit", pose: Pose, hair: Hair = "short") => {
  const s = crowdShapes(kind, { pose, hair }), all = [many(s.top, n, (i) => cloth[(i * 3) % 7]), ...[many(s.legs, n, C.deep), many(s.skin, n, wood), many(s.hair, n, (i) => ["#2a1a12", "#6b4426", "#8f6234"][i % 3])].map(quiet)];
  return Object.assign(group([0, 0, 0], ...all), { place: (f: (o: THREE.Object3D, i: number) => void) => all.forEach((m) => m.place(f)) });
};
/** A lighter figure for small scenes. */
const extra = (i: number, h: number, pose: Pose | keyof typeof poses, kind: "stand" | "sit" = "stand") => {
  const s = crowdShapes(kind, { pose, hair: i % 2 ? "short" : "bun" });
  return size(still(solid(s.top, cloth[i % 7]), solid(s.legs, C.deep), solid(s.skin, wood(i)), solid(s.hair, "#3b2416"), ...[0.05, -0.05].map((x) => box(0.02, 0.03, 0.02, C.deep, [x, kind === "sit" ? 0.97 : 1.22, 0.143], 0))), h);
};
/** A film camera on its three legs, looking along +z. */
const filming = (h: number) => still(...range(3).map((i) => stick([0, h, 0], [sin(i * 2.1) * 0.5, 0, cos(i * 2.1) * 0.5], 0.035, C.paper)), box(0.4, 0.46, 0.75, SLATE, [0, h, 0], 0.05), disc(0.15, 0.4, C.navy, [0, h + 0.24, 0.5]), disc(0.11, 0.41, C.teal, [0, h + 0.24, 0.51]), ...[-0.18, 0.2].map((z) => turn(disc(0.19, 0.1, C.navy, [0, h + 0.62, z]), PI / 2)));
const holding: Pose = { armL: [1.25, 0.05, 0.7, 0.3], armR: [1.25, 0.05, 0.7, 0.3], back: [0.1], head: [0.08], legL: [0.25, 0.1, 0.15], legR: [-0.2, 0.1, 0.1] };

/* The Art Fair. The camera flashes and its photo flutters down to an easel. */
function* fair(): Making {
  const urns = [[0, 0, 0.1, 0, 0.18, 0.12, 0.16, 0.25, 0.07, 0.34, 0.1, 0.42, 0, 0.4], [0, 0, 0.12, 0, 0.16, 0.2, 0.1, 0.34, 0, 0.32]].map((l) => new THREE.LatheGeometry(range(l.length / 2).map((i) => new THREE.Vector2(l[i * 2], l[i * 2 + 1])), 16));
  const art = (i: number, w: number, h: number, at: V3) => group(at, ...boxes([w + 0.12, h + 0.12, 0.05, WALNUT, 0, -0.06], [w, h, 0.05, cloth[(i * 3 + 5) % 7], 0, 0, 0.015], [w, h * 0.35, 0.05, cloth[(i * 2 + 2) % 7], 0, 0, 0.03]), disc(w * 0.23, 0.05, cloth[(i + 1) % 7], [w * (noise(i) - 0.5) * 0.5, h * 0.65, 0.03]));
  const tent = (x: number, z: number, a: string, b: string, ...goods: THREE.Object3D[]) => still(group([x, 0.2, z],
    ...[-1.2, 1.2].flatMap((px) => [0.95, -0.95].map((pz) => rod(0.045, 0.045, 2.35, C.deep, [px, 0, pz]))),
    ...range(6).flatMap((k) => { const c = k % 2 ? C.paper : a, q = -1.125 + k * 0.45; return [...[1, -1].map((s) => turn(box(0.45, 0.06, 1.35, c, [q, 2.66, s * 0.57], 0), 0, s / 2)), box(0.45, 0.2, 0.05, c, [q, 2.2, 1.18], 0), disc(0.225, 0.05, c, [q, 2.2, 1.18])]; }),
    ...boxes([2.36, 1.85, 0.04, "#efe3c2", 0, 0.35, -0.9], [2.2, 0.8, 0.62, b, 0, 0, 0.42], [2.3, 0.06, 0.74, WOOD, 0, 0.8, 0.42]), ...goods));
  // Mobiles turn in the wind.
  const mobiles = [-0.6, 0.5].map((x, i) => apart(quiet(still(...boxes([0.02, 0.5, 0.02, C.deep, 0, -0.5], [1, 0.025, 0.025, C.deep, 0, -0.5]), ...range(3).flatMap((k) => [box(0.02, 0.4, 0.02, C.deep, [k * 0.5 - 0.5, -0.9, 0], 0), disc(0.15 + k * 0.03, 0.03, cloth[(i + k * 2) % 4], [k * 0.5 - 0.5, -1, 0])])).translateX(x).translateY(2.6).translateZ(0.6))));
  yield;
  const rope = cord([[-5.5, 4.8, -3.5], [-2.7, 4.4, -3.5], [0, 4.5, -3.5], [2.7, 4.4, -3.5], [5.5, 4.8, -3.5]], 0.014, C.deep);
  yield;
  const balloons = quiet(still(...range(7).flatMap((i) => { const at: V3 = [cos(i * 2.4) * 0.45, 3.5 + noise(i, 3) * 0.8, sin(i * 2.4) * 0.4]; return [ball(0.28, cloth[i % 4], at), stick([0, 1, 0], at, 0.009, C.deep)]; })));
  yield;
  balloons.position.set(4.9, 0.2, -0.5);

  const flash = bulb("#fff4d4"), way = 1.08;
  const camera = fuse(turn(group([-3.3, 0.2, 1.2], ...range(3).map((i) => stick([0, 2.75, 0], [sin(i * 2.1 + 0.5) * 1.05, 0, cos(i * 2.1 + 0.5) * 1.05], 0.07, C.deep)), rod(0.26, 0.2, 0.22, C.gold, [0, 2.62, 0]), box(2.1, 1.36, 1.02, C.navy, [0, 2.84, 0], 0.14), box(2.12, 0.5, 0.9, SLATE, [0, 3.2, 0.08], 0.06), box(0.76, 0.34, 0.7, C.navy, [0, 4.14, 0], 0.08), box(0.5, 0.2, 0.05, C.teal, [0, 4.2, 0.34], 0),
    ...([[0.6, C.paper], [0.52, C.navy], [0.44, C.teal], [0.3, C.deep]] as const).map(([r, c], i) => disc(r, 0.5 + i * 0.06, c, [0, 3.5, 0.66], 36)), ball(0.06, C.paper, [-0.14, 3.64, 1]),
    rod(0.05, 0.05, 0.5, C.gold, [0.8, 4.1, 0]), disc(0.44, 0.1, C.paper, [0.8, 4.75, 0.05]), disc(0.38, 0.1, C.gold, [0.8, 4.75, 0.07]), apart(quiet(disc(0.22, 0.2, flash, [0.8, 4.75, 0.12]))),
    // The photographer needs a ladder to reach.
    ...[-0.32, 0.32].flatMap((x) => [0.05, -0.14].map((tip, i) => turn(box(0.07, 2.05, 0.08, WOOD, [x - 0.95, 0, -0.75 - i * 0.9], 0), 0, -tip))), ...range(5).map((i) => box(0.7, 0.06, i > 3 ? 0.6 : 0.2, WOOD, [-0.95, 0.35 + i * 0.41, i > 3 ? -1.07 : -0.8], 0))), way));
  yield;
  const snapper = put(walker(BRICK, C.sand, 1.35, { hair: "cap", legs: C.deep, seed: 4 }), -4.67, 2.25, 1.54, way);
  yield;
  const child = put(walker(C.gold, C.sand, 1.12, { hair: "short", legs: C.navy, seed: 2 }), 3.9, 0.68, 1.7, -0.42);
  const easel = (x: number, z: number) => group([x, 0.2, z], ...[-0.55, 0.55].map((k) => stick([k, 0, 0.1], [k * 0.2, 2.1, -0.1], 0.04, WOOD)), stick([0, 0, -0.75], [0, 2, -0.1], 0.035, WOOD), box(1.3, 0.07, 0.2, WOOD, [0, 0.72, 0.1], 0));

  const shot = picture(1.2, 1.2, (c) => {
    const spot = (color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, line = (color: string, w: number, ...[x, y, u, v]: number[]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); };
    c.fillStyle = C.honey; c.fillRect(0, 0, 1.2, 1.2); c.fillStyle = C.teal; c.fillRect(0, 0.85, 1.2, 0.4); range(7).forEach((i) => { c.fillStyle = i % 2 ? C.paper : BRICK; c.fillRect(i * 0.18, 0, 0.18, 0.22); spot(i % 2 ? C.paper : BRICK, i * 0.18 + 0.09, 0.22, 0.09); });
    line(C.gold, 0.34, 0.67, 0.68, 0.67, 1.2); line(C.gold, 0.09, 0.79, 0.74, 1, 0.46); spot("#3b2416", 0.67, 0.46, 0.18); spot(C.sand, 0.67, 0.52, 0.16); spot(C.sand, 1, 0.43, 0.05); [0.61, 0.73].forEach((x) => spot("#3b2416", x, 0.52, 0.018)); line(C.navy, 0.04, 0.3, 1.2, 0.36, 0.76); spot(C.navy, 0.38, 0.7, 0.075);
  }, [0, -0.5, 0.035]), veil = paint("#5d6b60", { transparent: true });
  yield;
  const photo = group([0, 0, 0], box(1.46, 1.74, 0.05, "#fffdf6", [0, -0.87, 0], 0), shot, quiet(solid(new THREE.PlaneGeometry(1.2, 1.2), veil, [0, 0.1, 0.05]))), [slot, out, rest] = [[-3.3, 3.2, 1.2], [-1.8, 3.1, 2], [0.6, 1.88, 2.9]].map((v) => new THREE.Vector3(...v));

  const clay = solid(urns[0], BRICK, [-1.2, 0.78, 0.3]), potter = put(walker(C.pine, "#94613a", 1.35, { hair: "bun", seed: 11 }), -1.5, 0.2, -0.3, 0.5), ann = walker(C.teal, "#6a4227", 1.35, { hair: "long", cut: "dress", seed: 21 });
  yield;
  const flock = birds(7, C.navy, 0.42), shine = glows(2, "#fff3cf"), ray = beam([-2.7, 4.95, 0.6], [4, 1.3, 2], 1.8, "#fff8e2", 0.55, 0.12), fresh = news();
  const root = group([0, 0, 0], quiet(still(slab(11.1, 7.5, C.sand, [0, 0, -0.35], 0.2), ...range(40).map((i) => box(0.5, 0.014, 0.26, i % 3 ? BRICK : "#c98a63", [-5.2 + (i >> 1) * 0.54 + (i % 2) * 0.1, 0.2, 2.8 + (i % 2) * 0.29], 0)))));
  yield;
  root.add(tent(-4.12, -2.1, C.teal, C.navy, ...range(12).map((i) => box(0.6, 0.3, 0.05, cloth[(i * 5 + 1) % 7], [-0.72 + (i % 3) * 0.72, 0.9 + Math.floor(i / 3) * 0.3, -0.84], 0)), ...range(4).map((i) => box(0.42, 0.12 + (i % 2) * 0.1, 0.4, cloth[i], [-0.75 + i * 0.5, 0.86, 0.42]))));
  yield;
  root.add(tent(-1.38, -2.75, C.gold, C.pine, box(2.2, 0.05, 0.34, WOOD, [0, 1.35, -0.7], 0), ...range(10).map((i) => size(solid(urns[i % 2], cloth[(i * 3) % 7], [-0.85 + (i % 5) * 0.42, i > 4 ? 1.4 : 0.86, i > 4 ? -0.7 : 0.42]), 1.3)), put(person(C.gold, "#c08a55", 1.3, { hair: "bun", pose: "show", seed: 1 }), 0.4, 0, -0.35)));
  yield;
  root.add(tent(1.38, -2.75, C.navy, C.gold, ...range(6).map((i) => art(i + 1, 0.55, i > 2 ? 0.42 : 0.7, [-0.7 + (i % 3) * 0.7, i > 2 ? 0.93 : 1.1, i > 2 ? 0.5 : -0.84])), put(person(C.teal, C.sand, 1.3, { hair: "cap", pose: "relaxed", seed: 7 }), -0.25, 0, -0.3)));
  yield;
  root.add(tent(4.12, -2.1, C.teal, C.navy, ...mobiles, ...range(4).flatMap((i) => [rod(0.02, 0.1, 0.3, WALNUT, [-0.8 + i * 0.52, 0.86, 0.42]), hoop(0.13, 0.03, cloth[i], [-0.8 + i * 0.52, 1.28, 0.42])])));
  yield;
  root.add(still(rope, ...range(3).map((i) => rod(0.05, 0.07, 4.85, C.deep, [-5.5 + i * 5.5, 0, -3.5])), ...range(22).map((i) => { const { x, y, z } = rope.curve.getPoint((i + 0.5) / 22); return solid(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 3).rotateX(PI / 2), cloth[i % 5], [x, y - 0.1, z]); })),
      ...[-5.3, -2.8, 2.8].map((x, i) => group([x, 0.1, i ? -3.4 : -0.6], tree(C.pine, i ? 2 : 1.3))), camera, snapper, child);
  yield;
  root.add(still(group([3.65, 0.2, 1.8], rod(1.5, 1.56, 0.26, C.paper, [0, 0, 0], 40), rod(1.52, 1.52, 0.05, C.gold, [0, 0.26, 0], 40), rod(1.24, 1.24, 0.17, C.teal, [0, 0.31, 0], 40), ...range(12).map((i) => ball(0.09, i % 2 ? C.gold : BRICK, [sin(i * 0.27 - 1.4) * 1.54, 0.13, cos(i * 0.27 - 1.4) * 1.54])),
        // Set low, for someone small.
        rod(0.24, 0.27, 0.05, C.deep, [-0.55, 0.48, 0.42]), rod(0.026, 0.026, 1, C.deep, [-0.55, 0.5, 0.42]), stick([-0.55, 1.4, 0.42], [-0.45, 1.65, 0.47], 0.045, C.deep), ball(0.13, C.paper, [-0.43, 1.7, 0.48])),
        easel(0.6, 2.75), group([-1.2, 0.2, 0.3], rod(0.26, 0.3, 0.5, WALNUT), rod(0.4, 0.4, 0.06, C.paper, [0, 0.52, 0]))),
      put(rider(C.gold, "#94613a", C.navy, 1.3, { hair: "bun", pose: "clap" }), 2.1, 0.2, 0.45, 0.1), potter, ann, clay, balloons, photo, flock, ray, shine);
  yield;
  return {
    root,
    views: [{ eye: [-7.4, 6.2, 20.9], at: [-0.1, 2.35, 0] }, { eye: [4.95, 5.5, 21.3], at: [0, 2.35, 0] }],
    alive: true,
    update({ p, time, light }) {
      const f = Math.max(0, 1 - Math.abs(p - 0.6) / 0.05) ** 0.6;
      flash.emissiveIntensity = f * 2; ray.power(f); shine.power(f); [2.6, 0.9].forEach((r, i) => shine.set(i, -2.76, 4.95, 0.56, 1, r));
      light.from = [mix(-13, -4, p), 14, 12]; light.sun = mix(1, 0.72, f); light.sky = mix(1, 0.85, f); light.lamp = { at: [-2, 4.8, 2.4], power: f * 46, color: "#fff4dc" };
      mobiles.forEach((m, i) => { m.rotation.y = time * (i ? -0.35 : 0.45) + i + p * 3; }); balloons.rotation.z = sin(time * 0.6) * 0.04;
      // A lump of clay grows into a pot.
      const made = ease(p, 0.05, 0.55), knead = sin(time * 6) * 0.03, arm = [1 + made * 0.2 + knead, -0.12, 0.45, 0.25];
      clay.scale.set(1.45 + knead, mix(0.55, 1.7, made), 1.45 - knead); clay.rotation.y = time * 5; potter.pose(seated({ armL: arm, armR: arm, back: [0.22], head: [0.3] }));
      snapper.pose(between({ ...holding, armL: [1.75, 0.02, 0.7, 0.3], armR: [1.75, 0.02, 0.7, 0.3] }, { ...poses.wave, back: [0, 0, 0.3] }, ease(p, 0.66, 0.74)));
      child.pose(between(poses.talk, { ...poses.wave, armL: [0.2, 2.45 + sin(time * 5) * 0.13, 0.45, -1.57], head: [-0.05, 0.1, -0.25] }, ease(p, 0.36, 0.5)));
      put(ann, p * 5 - 3.5, 0.2, -0.75, PI / 2); ann.walk(p * 5);
      // Out of its slot, down like a leaf, then onto the easel.
      const go = ease(p, 0.63, 0.67), fall = ease(p, 0.66, 0.755), sway = sin(fall * PI * 3) * (1 - fall);
      photo.visible = p > 0.625; photo.position.lerpVectors(slot, out, go).lerp(rest, fall); photo.position.y += sin(fall * PI) * 0.5; photo.position.x += sway / 2;
      photo.rotation.set(mix(-1.57, -0.12, fall) + sway * 0.6, mix(way, 0.08, fall), sway * 0.5, "YXZ"); photo.scale.setScalar(mix(0.52, 1, ease(fall, 0, 0.6))); veil.opacity = 1 - ease(p, 0.72, 0.82);
      const gone = clamp((p - 0.6) / 0.4); flock.visible = gone > 0.01;
      flock.fly(time + p * 9, (i, at) => { at.set((i * 0.8 - 2.4) * (1 + gone), 2.5 + (1 - (1 - gone) ** 2) * (3 + noise(i) * 2), -2.6 - gone * 2 + noise(i, 4)); return i > 3 ? 1 : -1; });
      return fresh(p);
    },
  };
}

/* The Ann Arbor Tonight pilot. A guest jumps on the desk and it gives way. */
function* show(): Making {
  const F = 0.6, X = -1.75, Z = 0.45, TOP = F + 1.02, red = bulb("#d9573a"), spots = [[-3.6, -2.2], [-1.2, -1.3], [2.2, 1], [4, 3.5]], OCHRE = "#bf8f38";
  // The city, two streets deep, with a light in half the windows.
  const towers = range(18).map((i) => ({ x: -4.9 + (i % 9) * 1.18 + (i > 8 ? 0.55 : 0), h: (i > 8 ? 1.1 : 1.7) + noise(i, 2) * (i > 8 ? 1 : 1.7), z: i > 8 ? -3.35 : -3.75 }));
  const panes = towers.flatMap(({ x, h, z }, i) => range(Math.floor((h - 0.6) / 0.3) * 3).filter((k) => noise(i * 40 + k, 6) > 0.5).map((k): V3 => [x + ((k % 3) - 1) * 0.27, 1.42 + Math.floor(k / 3) * 0.3, z + 0.18]));
  const lit = quiet(many(new THREE.BoxGeometry(0.12, 0.15, 0.02), panes.length, "#ffd98c")), folds = many(new THREE.CylinderGeometry(0.27, 0.31, 5.25, 14).translate(0, 2.62, 0), 24, (i) => (i % 2 ? C.gold : OCHRE));
  Object.assign(lit.material, { emissive: new THREE.Color("#ffc65c"), emissiveIntensity: 0.75 });
  yield;
  const set = still(...boxes([10.6, 4.6, 0.1, "#123f4b", 0, 0.9, -4.1], [0.1, 5.7, 5.8, "#0d2f45", -5.3, 0, -1.1], [0.1, 5.7, 5.8, "#0d2f45", 5.3, 0, -1.1], ...towers.map(({ x, h, z }, i): [number, number, number, string, number, number, number] => [0.95, h, 0.34, i > 8 ? "#0f3550" : "#1b4f63", x, 0.9, z]), [10.5, 0.62, 0.3, WALNUT, 0, F, -2.95], [10.5, 0.1, 0.42, C.paper, 0, F + 0.62, -2.9], [10.5, 0.6, 0.3, C.pine, 0, 5.1, -2.95], ...[-3.4, 0, 3.4].map((x): [number, number, number, string, number, number, number] => [0.12, 3.9, 0.14, C.paper, x, 1.2, -2.95])), disc(0.42, 0.06, C.sand, [3.2, 4.45, -4]));
  yield;
  const floor = group([0, 0, -0.5], rod(5.9, 6.1, F, C.pine, [0, 0, 0], 80), rod(6.02, 6.04, 0.06, C.gold, [0, F - 0.14, 0], 80)); floor.scale.z = 0.72;
  const arch = still(...[-5.3, 5.3].map((x) => box(0.5, 6, 0.5, WOOD, [x, 0, 2.05])), box(11.2, 0.62, 0.62, WOOD, [0, 5.85, 2.05], 0.1), box(10.8, 0.12, 0.7, C.gold, [0, 6.02, 2.05], 0), ...range(9).map((i) => disc(0.6, 0.2, i % 2 ? C.gold : OCHRE, [-4.56 + i * 1.14, 5.86, 1.95])), box(1.5, 0.6, 0.3, C.deep, [0, 6.44, 2.05], 0.08), ...spots.map(([x, to]) => stick([x, 5.65, 1.75], [x + (to - x) * 0.1, 5.2, 1.7], 0.17, SLATE)));
  yield;

  // The desk: two halves of a top and a front that falls.
  const tops = [-1, 1].map((s) => still(...boxes([1.545, 0.12, 1.15, C.paper, -s * 0.775], [1.5, 0.1, 1.05, WALNUT, -s * 0.77, -0.08]), ...(s < 0 ? [rod(0.13, 0.13, 0.04, C.deep, [0.55, 0.12, 0.2]), rod(0.02, 0.02, 0.4, C.deep, [0.55, 0.14, 0.2]), stick([0.55, 0.5, 0.2], [0.55, 0.7, 0.25], 0.09, C.deep)] : [])));
  const front = put(still(box(2.84, 0.9, 0.09, C.teal, [0, 0, 0], 0.03), ...range(3).map((i) => disc(0.15, 0.06, i === 1 ? C.gold : C.mint, [-0.7 + i * 0.7, 0.45, 0.03]))), X, F + 0.02, Z + 0.52);
  yield;
  const mug = still(rod(0.13, 0.11, 0.26, BRICK, [0, -0.13, 0]), hoop(0.075, 0.022, BRICK, [0.14, 0, 0])), papers = quiet(many(new THREE.BoxGeometry(0.3, 0.012, 0.38), 22, (i) => (i % 6 ? C.paper : C.honey))), dust = puffs(16, "#e9dcc0", 0.17);
  yield;
  const drum = (r: number, h: number, x: number, y: number, z: number) => [rod(r, r, h, C.gold, [x, y, z]), rod(r + 0.01, r + 0.01, 0.04, C.paper, [x, y + h, z])];
  const band = still(...boxes([3, 0.24, 1.9, C.deep], [3.06, 0.05, 1.96, C.gold, 0, 0.12]), disc(0.6, 0.55, C.teal, [0, 0.86, 0.5]), disc(0.62, 0.05, C.gold, [0, 0.86, 0.78], 32), disc(0.54, 0.06, C.paper, [0, 0.86, 0.79], 32), disc(0.2, 0.06, C.teal, [0, 0.86, 0.81]), ...drum(0.27, 0.27, -0.36, 1.4, 0.4), ...drum(0.27, 0.27, 0.34, 1.4, 0.4), ...drum(0.36, 0.7, 0.98, 0.17, 0.1), ...drum(0.3, 0.8, -0.9, 0.17, 0.05), ...[-1.25, 1.25].flatMap((x) => [rod(0.022, 0.03, 1.7, C.paper, [x, 0.24, -0.15]), turn(rod(0.05, 0.5, 0.08, C.honey, [x, 1.92, -0.15]), 0, 0.2)]));
  yield;

  const host = put(walker(C.navy, C.sand, 1.5, { hair: "short", seed: 1 }), 0, 0, 0);
  yield;
  const guest = walker(BRICK, "#94613a", 1.5, { hair: "curls", legs: "#e6d9b8", seed: 6 }), drummer = put(quiet(walker(C.mint, "#c08a55", 1.5, { hair: "short", seed: 9 })), 3.05, F + 0.5, -1.75), bass = put(walker(C.gold, "#94613a", 1.5, { hair: "bun", legs: C.deep, seed: 14 }), 3.85, F, 0.85, -0.55);
  yield;
  host.add(still(rod(0.03, 0.18, 0.6, C.deep, [0, -0.36, 0]), box(0.4, 0.06, 0.36, BRICK, [0, 0.2, 0]), box(0.38, 0.52, 0.07, BRICK, [0, 0.34, -0.2])));
  for (const h of [drummer.hands.L, drummer.hands.R]) h.add(quiet(stick([0, 0, 0], [0, -0.32, 0.26], 0.018, WALNUT)));
  bass.add(turn(group([0.02, 0.72, 0.21], still(...boxes([0.46, 0.34, 0.09, C.teal, -0.12, -0.17], [0.9, 0.055, 0.05, WALNUT, 0.45, -0.03, 0.02]))), 0, 0, 0.32));
  // 18 in the audience, in six groups that swap for ones with their arms up.
  const rows = range(6).map((k) => crowd(6, "sit", k % 2 ? UP : {}, (["short", "bob", "curls"] as const)[k >> 1])), seat = (i: number): V3 => { const a = ((i % 9) - (i > 8 ? 3.4 : 3.9)) * 0.12, d = i > 8 ? 8.5 : 7.4; return [sin(a) * d, 0, cos(a) * d - 3.2]; };
  yield;
  const chairs = still(...range(18).map((i) => { const [x, , z] = seat(i); return turn(group([x, 0, z], ...boxes([0.5, 0.36, 0.42, WALNUT], [0.5, 0.42, 0.05, WALNUT, 0, 0.4, -0.25])), PI + x * 0.1); }));
  yield;
  const operator = put(quiet(walker(C.pine, C.sand, 1.4, { hair: "cap", legs: C.deep, seed: 77 })), -5.1, 0, 3.2, 2.35), rig = put(quiet(filming(1.45)), -4.5, 0, 2.6, 2.35);
  yield;
  const shine = glows(5, "#ffd98c"), beams = spots.map(([x, to]) => beam([x, 5.4, 1.75], [to, F, x > 3 ? -1 : 0.3], 1.3, "#ffeebc", 0.4)), fresh = news(), at = new THREE.Vector3(), [sofa, desk] = [new THREE.Vector3(0.95, F + 0.05, 0.3), new THREE.Vector3(X, TOP + 0.12, Z - 0.05)];
  const sitting = seated({}), laugh = seated({ ...UP, armL: [0.5, 0.2, 1.7, 0.9], back: [-0.28], head: [-0.4] }), leap: Pose = { ...UP, legL: [0.9, 0.12, 1.3], legR: [0.5, 0.12, 1.3] }, tada: Pose = { ...UP, legL: [0.1, 0.2], legR: [0.1, 0.2] }, down: Pose = { ...UP, legL: [1.95, 0.22, 0.5], legR: [2.1, 0.22, 0.7], back: [-0.18], drop: 0.42 };
  const root = group([0, 0, 0], enter(still(floor, ...boxes([4.7, 0.02, 2.5, BRICK, -1.1, F, 0.25], [4.4, 0.02, 2.2, "#c98a63", -1.1, F + 0.013, 0.25])), "ground", 0), enter(group([0, 0, 0], set, lit), "stands", 0.08), turn(group([0.95, F, 0.15], armchair(C.gold, 1.75)), -0.35), enter(group([0, 0, 0], put(band, 3.05, F, -1.2), drummer), "whole", 0.3),
      enter(group([0, 0, 0], still(...boxes(...[-1.5, 1.5].map((x): [number, number, number, string, number, number, number] => [0.12, 0.9, 1, "#4f9f9a", X + x, F, Z]))), ...tops, front, mug, papers), "whole", 0.2), host, guest, bass, enter(group([0, 0, 0], arch, quiet(box(1.28, 0.4, 0.1, red, [0, 6.54, 2.2])), folds), "whole", 0.15), enter(group([0, 0, 0], ...rows, chairs), "whole", 0.42), rig, operator, dust, ...beams, shine);
  yield;
  return {
    root,
    views: [{ eye: [-7.5, 6.85, 23.3], at: [0, 2.9, 0.6] }, { eye: [3.85, 6, 22.2], at: [0, 2.9, 0.5] }],
    alive: true,
    update({ p, time, light }) {
      const moved = fresh(p), open = ease(p, 0.02, 0.3), up = ease(p, 0.42, 0.51), crash = clamp((p - 0.555) / 0.05) ** 2, fun = ease(p, 0.6, 0.68), hop = Math.abs(sin(time * 6.5)) * fun, beat = time * 7.5;
      light.sun = mix(0.3, 0.42, open); light.sky = 0.62; light.warm = "#ffe6c0"; light.cool = "#cfe0f5"; light.from = [-7, 15, 15]; light.lamp = { at: [-0.8 * open, mix(3.4, 4.6, open), mix(6.5, 1.7, ease(open, 0.3))], power: 30, color: "#ffd79a" };
      folds.place((o, i) => { const k = i >> 1; o.position.set((i % 2 ? 1 : -1) * mix(0.22 + k * 0.45, 4.42 + k * 0.055, open), F, 1.75 + (k % 2) * 0.14); o.scale.x = mix(1, 0.52, open); });
      // The city wakes up window by window.
      lit.place((o, i) => { o.position.set(...panes[i]); o.scale.setScalar(ease(p, 0.05 + noise(i) * 0.3, 0.12 + noise(i) * 0.3)); });
      const on = (i: number) => ease(p, 0.1 + i * 0.05, 0.16 + i * 0.05); red.emissiveIntensity = on(0) * 1.1; shine.set(4, 0, 6.72, 2.35, 0.75 * on(0), 1.1, "#ff7a55"); beams.forEach((b, i) => { b.power(on(i)); shine.set(i, spots[i][0], 5.32, 1.85, 0.8 * on(i), 0.5); });

      tops.forEach((t, i) => { const s = i * 2 - 1; t.position.set(X + s * 1.55, TOP, Z); t.rotation.z = s * crash * 0.7; }); front.rotation.x = clamp((p - 0.565) / 0.055) ** 2 * 1.54;
      // A leap from the armchair to the desk, and through it.
      at.lerpVectors(sofa, desk, up); put(guest, at.x, at.y + sin(up * PI) * 1.05 - crash * 1.12 + hop * 0.03, at.z, mix(-0.5, 0, up));
      guest.pose(p < 0.46 ? between(seated("talk"), leap, ease(p, 0.41, 0.46)) : p < 0.555 ? between(leap, tada, ease(p, 0.47, 0.53)) : between(tada, down, ease(p, 0.555, 0.6)));
      const back = ease(p, 0.53, 0.63); put(host, X - 1.3 - back * 0.12, F + 0.4 + hop * 0.035, Z - 1 - back * 0.22); host.pose(between({ ...sitting, head: [0, 0, 0.35 + sin(time) * 0.08] }, laugh, back));
      // The mug lands in the empty armchair.
      const fly = ease(p, 0.56, 0.7); mug.position.set(mix(X + 1, 1, fly), mix(TOP + 0.25, F + 0.66, fly) + sin(fly * PI) * 1.9, mix(Z + 0.25, 0.32, fly)); mug.rotation.z = -fly * PI * 4;
      papers.place((o, i) => {
        const go = clamp((p - 0.56 - noise(i, 2) * 0.02) / (0.14 + noise(i, 3) * 0.06)), a = i * 2.4, r = (1 + noise(i) * 2.1) * go, wild = sin(go * PI);
        o.position.set(X - 0.35 + cos(a) * r, mix(TOP + 0.13 + i * 0.013, F + 0.05 + i * 0.003, go * go) + wild * (1.5 + noise(i, 4) * 1.4), Z - 0.15 + sin(a) * r * 0.5 + 0.55 * go); o.rotation.set(wild * (2 + noise(i, 5) * 5), go * (i % 5), wild * (1 + noise(i, 6) * 4));
      });
      const smoke = clamp((p - 0.56) / 0.17); dust.place((o, i) => { const a = i * 0.4 - 3.1, r = 0.4 + smoke * 1.5; o.position.set(X + cos(a) * r, F + 0.15 + smoke * (0.4 + noise(i) * 0.7), Z + 0.5 - sin(a) * r * 0.6); o.scale.setScalar(sin(PI * smoke) * (0.6 + noise(i, 2) * 0.7)); });

      const hit = (s: number) => [1.25 + Math.max(0, s * sin(beat)) * 0.4, 0.4, 0.75, -0.6]; drummer.pose({ ...sitting, armL: hit(1), armR: hit(-1), head: [0.1 + sin(beat) * 0.05, 0, -0.25] });
      bass.pose({ armL: [0.62, 0.42, 1.35, -0.1], armR: [0.15, 0.16, 1.15 + sin(beat) * 0.09, 0.65], legL: [0, 0.12, 0.1], legR: [0, 0.1], head: [sin(beat) * 0.05, 0.12] });
      // Leaning in, then shaking with laughter.
      rows.forEach((c, k) => { c.visible = k % 2 === +(p > 0.6 + k * 0.01 && k !== 3) || (k === 2 && p < 2); c.place((o, i) => { const n = i * 3 + (k >> 1), [x, , z] = seat(n), bob = Math.abs(sin(time * (5.4 + noise(n) * 2) + n * 2)) * fun; put(o, x, bob * 0.07, z); o.rotation.set(-0.05 - bob * 0.1, PI + x * 0.1, sin(time * 0.8 + n) * 0.03, "YXZ"); o.scale.setScalar(1.12 + noise(n) * 0.12); }); });
      operator.pose(holding);
      return moved;
    },
  };
}

/* Gravity lets go. The crutches drift off and the sun comes up behind the Earth. */
function* space(): Making {
  const Y = 4.35, D = 1.25, S = 2.65;
  /** Things in a ring round the middle of the cabin, with their feet to the wall. */
  const around = (n: number, r: number, make: (i: number) => THREE.Object3D[]) => range(n).map((i) => { const a = (i / n) * PI * 2; return turn(group([cos(a) * r, Y + sin(a) * r, 0], ...make(i)), 0, 0, a + PI / 2); });
  const panels = around(14, 3.9, (i) => [box(1.95, 0.1, 4.5, "#e6e0cf", [0, -0.2, -1.05], 0), ...range(3).map((k) => box(1.6, 0.14, 1.16, (i + k) % 5 ? "#f1ecde" : C.mint, [0, 0, -2.05 + k * 1.2], 0.07)),
    // Rails to pull along.
    ...(i % 7 === 2 || i % 7 === 5 ? [stick([0, 0.3, -2.3], [0, 0.3, 0.9], 0.045, C.gold), stick([0, 0, -1.8], [0, 0.3, -1.8], 0.04, C.gold), stick([0, 0, 0.4], [0, 0.3, 0.4], 0.04, C.gold)] : [])]);
  yield;
  const hull = still(...panels, ...range(5).map((i) => hoop(4.12, i > 3 ? 0.3 : 0.25, i % 2 ? C.mint : C.paper, [0, Y, -2.4 + i * 0.9])),
    cut((q) => { q.absarc(0, 0, 3.98, 0, PI * 2); const h = new THREE.Path(); h.absarc(0, 0, 2.75, 0, PI * 2, true); q.holes.push(h); }, 0.12, "#e6e0cf", [0, Y, -2.55], 0), hoop(2.78, 0.13, C.navy, [0, Y, -2.48]), hoop(2.98, 0.045, C.gold, [0, Y, -2.47]),
    ...around(5, 3.4, (i) => i > 3 ? [] : [box(0.8, 0.5, 0.16, C.navy, [0, -0.25, -2.44]), box(0.68, 0.38, 0.06, cloth[i], [0, -0.19, -2.365], 0)]), box(4.7, 0.16, 3.5, C.navy, [0, D - 0.16, -0.65], 0.03));
  yield;
  const base = still(box(5.6, 1, 4.4, C.navy, [0, 0, -0.6], 0.08), turn(cut(polygon([[0, 0], [3.5, 0], [3.5, D - 0.03], [3.4, D - 0.03]]), 2.1, C.gold, [0, 0, 4.6], 0), PI / 2), ...[-1, 1].flatMap((s) => [stick([s, 0.55, 4.45], [s, D + 0.5, 1.35], 0.035, C.paper), rod(0.03, 0.03, 0.55, C.paper, [s, 0, 4.45]), rod(0.03, 0.03, 0.55, C.paper, [s, D - 0.05, 1.35])]), rod(0.05, 0.08, 0.8, C.navy, [1.2, Y + 4.2, -1.6]), turn(rod(0.46, 0.1, 0.2, C.paper, [1.2, Y + 5, -1.6]), 0, 0.7, -0.4));
  const night = quiet(disc(4.02, 0.08, C.deep, [0, Y, -4.05], 64));
  // The Earth, painted with soft made-up clouds over land.
  const map = picture(4, 2, (c) => {
    c.fillStyle = "#3f97a0"; c.fillRect(0, 0, 4, 2);
    range(120).forEach((i) => { const cloud = i > 80, near = i % 5; c.fillStyle = cloud ? "#f7fbf6" : i % 3 ? "#7fae7b" : "#d9c48a"; c.beginPath(); c.ellipse(near * 0.75 + 0.2 + noise(i) * 0.6, cloud ? noise(i, 2) * 2 : 0.3 + noise(near, 3) + noise(i, 4) * 0.5, 0.1 + noise(i, 5) * 0.2, cloud ? 0.03 : 0.12, cloud ? 0 : i, 0, 7); c.fill(); });
  }, [0, 0, 0]).material as THREE.MeshLambertMaterial;
  yield;
  const earth = quiet(solid(new THREE.SphereGeometry(2.7, 48, 32), map)), globe = turn(group([0.5, Y - 2.45, -3.2], earth), 0, 0, 0.35); globe.scale.z = 0.22; earth.receiveShadow = night.receiveShadow = false;

  const suit = (color: string, skin: string, h: number, hair: Hair) => walker(color, skin, h, { hair, tint: "#3b2416", legs: color, shoes: C.navy, seed: 1 }), body = suit(C.gold, C.sand, S, "short");
  yield;
  const mates = [suit(C.teal, "#94613a", 1.5, "bun"), suit(BRICK, "#c08a55", 1.5, "curls")], flyers = [body, ...mates].map((m, i) => { m.position.y = i ? -1.14 : -2; return group([0, 0, 0], m); });
  yield;
  const belt = quiet(rod(0.18, 0.18, 0.055, C.navy, [0, 0.565, 0], 20)); belt.scale.z = 0.88; body.add(belt);
  const grip = [0.3, 0.2, 0.62, 0.1], stood: Pose = { armL: grip, armR: grip, legL: [0, 0.06], legR: [0, 0.06] }, reach: Pose = { armL: [1.5, 0.3, 0.1], armR: [0.4, 1.2, 0.6, -0.8], legL: [0.15, 0.15, 0.7], legR: [-0.2, 0.1, 0.9] }, hug = [0.9, 0.1, 1.3, 0.6], knee = [1.9, 0.1, 1.9], tuck: Pose = { armL: hug, armR: hug, legL: knee, legR: knee, back: [0.35], head: [0.3] };
  const crutches = range(2).map(() => size(still(rod(0.045, 0.045, 1.75, C.paper, [0, -1.1, 0]), rod(0.075, 0.09, 0.13, C.navy, [0, -1.18, 0]), stick([0, 0.14, -0.18], [0, 0.14, 0.2], 0.05, C.navy), stick([0, 0.62, 0], [0, 1.02, -0.12], 0.042, C.paper), turn(hoop(0.15, 0.04, C.teal, [0, 1.02, 0.02], 4.7), 2.2, 1.3)), 1.24));
  const loose = [still(...boxes([0.5, 0.64, 0.07, BRICK], [0.44, 0.6, 0.05, C.paper, 0.02, 0.02, 0.025])), still(rod(0.13, 0.13, 0.4, C.teal, [0, -0.2, 0]), rod(0.08, 0.08, 0.08, C.paper, [0, 0.2, 0])), still(rod(0.04, 0.04, 0.6, C.gold), rod(0.04, 0.01, 0.12, C.navy, [0, -0.12, 0]))], straps = quiet(many(new THREE.BoxGeometry(0.1, 0.7, 0.03).translate(0, 0.35, 0), 6, (i) => (i % 2 ? C.gold : BRICK))), drops = quiet(many(gem(0.13, 3), 12, "#c4eeee"));
  yield;
  const sky = glows(64, "#fff3d0"), dawn = glows(2, "#ffd27a"), ray = beam([1.9, Y + 0.1, -2.3], [-1.7, D, 1.6], 1.7, "#ffd99a", 0.4, 0.2), star = quiet(ball(0.27, bulb("#fff1cf", 1))), fresh = news();
  range(64).forEach((i) => { const r = Math.sqrt(noise(i)) * 3.7; sky.set(i, cos(i * 2.4) * r, Y + sin(i * 2.4) * r, -3.96, 0.9, 0.05 + noise(i, 2) ** 3 * 0.14); });
  const root = group([0, 0, 0], base, enter(group([0, 0, 0], hull, night, globe, star, sky, quiet(still(...around(14, 3.75, (i) => (i === 3 || i === 4 ? [box(0.34, 0.08, 3, "#fffbe8", [0, 0.1, -0.9], 0)] : []))))), "whole"), ...flyers, ...crutches, ...loose, straps, drops, ray, dawn);
  yield;
  return {
    root,
    views: [{ eye: [-8.1, 5.7, 21.1], at: [0, 4.3, 0] }, { eye: [4.9, 5.1, 21.2], at: [0, 4.3, 0] }],
    alive: true,
    update({ p, time, light }) {
      const free = ease(p, 0.1, 0.38), sun = ease(p, 0.42, 0.72), turned = ease(p, 0.14, 0.8), rise = (i: number) => ease(p, 0.1 + i * 0.03, 0.4 + i * 0.03), bob = (i: number, much = 0.08) => sin(time * 0.6 + i * 2) * much * free;
      light.sun = mix(0.72, 0.62, sun); light.sky = mix(0.82, 0.7, sun); light.cool = "#e4f0f5"; light.from = [mix(-7, -4, p), 11, 19]; light.lamp = { at: [1.6 * sun, mix(Y + 2.3, Y + 0.3, sun), mix(0.4, -1.5, sun)], power: mix(15, 32, sun), color: sun ? "#ffc977" : "#fff0d2" };
      // One slow cartwheel, from the floor to the middle of the cabin.
      const [me, a, b] = flyers;
      me.position.set(-0.15 * free, mix(D + 2, Y + 0.1, free) + bob(0), 0.25); me.rotation.set(bob(1), 0.15 * p + sin(turned * PI) * 0.5, -turned * (PI * 2 + 0.38) + bob(2, 0.04));
      body.pose(between(stood, { armL: [0.35, 1.75 + bob(3), 0.35, -1.2], armR: [0.5, 1.35, 0.4, -0.9], legL: [0.55, 0.22, 0.75], legR: [-0.12, 0.2, 0.55 + bob(4)], back: [-0.12], head: [-0.2] }, free));
      a.position.set(mix(-1.65, -2.3, free), mix(D + 1.14, Y + 1.55, rise(1)) + bob(5), -1.25); a.rotation.set(0, mix(0.4, 1.9, free), -0.35 * free); mates[0].pose(between(poses.stand, reach, free));
      b.position.set(mix(1.6, 1.95, free), mix(D + 1.14, Y + 1.95, rise(2)) + bob(6), -1); b.rotation.set(rise(2) * 2.4 + turned * 4.4, mix(-0.4, -0.9, free), 0); mates[1].pose(between(poses.relaxed, tuck, rise(3)));
      // Let go of at last, the crutches wander apart.
      crutches.forEach((c, i) => { const s = i ? -1 : 1, t = rise(i); c.position.set(s * mix(0.7, 2.1, t), mix(D + 1.46, Y - 1.3, t) + bob(i), mix(1, 0.75, t)); c.rotation.set(t * s * 0.4, t * s * 0.6, s * -t * (0.1 + p * 0.45) + bob(i + 1)); });
      loose.forEach((o, i) => { const t = rise(i * 2); o.position.set(mix([-1.3, -1.75, 1.1][i], [0.5, -2.75, 1.4][i], t), mix(D + (i ? 0.2 : 0.05), Y - [2.6, 0.2, 1][i], t) + bob(i), mix(0.3, i === 1 ? 0.3 : 1, t)); o.rotation.set(t * 1.3 - (i ? 0 : PI / 2), p * t, t * (0.3 + p)); });
      straps.place((o, i) => { const a = i * 0.92 - 0.7, x = cos(a), y = sin(a); o.position.set(x * 3.7, Y + y * 3.7, i % 2 ? 0.7 : -0.9); o.rotation.z = mix(y > 0 ? PI * Math.sign(x) : 0, Math.atan2(x, -y), free * 0.85) + bob(i, 0.2); });
      drops.place((o, i) => { const t = ease(p, 0.3 + i * 0.018, 0.52 + i * 0.018), r = (0.12 + noise(i) * 0.75) * t, w = sin(time * 2.2 + i * 2) * 0.12; o.position.set(-2.6 + cos(i * 2.4) * r + t * 0.3, Y - 0.1 + sin(i * 2.4) * r + noise(i, 3) * t * 0.6, 0.3 + t * 0.6); o.scale.set(1 + w, 1 - w, 1).multiplyScalar(t * (0.35 + noise(i, 4))); });
      // Sunrise.
      const up = Y - 0.9 + sun * 0.95; earth.rotation.y = p * 1.6 + time * 0.03; dawn.power(sun); ray.power(sun); [1.9, 0.8].forEach((r, i) => dawn.set(i, 1.95, up, -3.93, 1, r)); star.position.set(1.95, up, -3.93); star.visible = sun > 0; map.color.setScalar(1 - sun * 0.4);
      return fresh(p) || Math.floor(time * 15) % 2 === 0;
    },
  };
}

/* A knock, a door and a shape that melts from a hare to a goat to a horse. Five lamps, one for each day of the contest. */
const wings = (half: number[]) => { const out = [...half]; for (let i = half.length - 4; i >= 0; i -= 2) out.push(-half[i], half[i + 1]); return out; };
/** Three outlines with the same number of points, so each can turn into the next. */
const FORMS = [
  wings([-0.5, 0, -0.86, 0.1, -0.9, 0.6, -0.7, 1.2, -0.4, 1.5, -0.34, 1.6, -0.46, 1.8, -0.5, 1.95, -0.47, 2.1, -0.4, 2.2, -0.32, 2.3, -0.37, 2.55, -0.5, 2.95, -0.5, 3.3, -0.35, 3.5, -0.2, 3.2, -0.12, 2.7, -0.08, 2.4, 0, 2.3]),
  wings([-0.6, 0, -0.8, 0.4, -0.85, 1.1, -0.65, 1.6, -0.3, 1.8, -0.1, 1.9, -0.2, 2.15, -0.33, 2.6, -0.6, 2.5, -0.95, 2.4, -0.7, 2.75, -0.36, 2.95, -0.56, 3.4, -1, 3.45, -1.25, 3, -1.15, 3.65, -0.6, 3.8, -0.14, 3.2, 0, 3.1]),
  [-0.75, 0, -0.8, 0.6, -0.8, 1.3, -0.56, 1.95, -0.3, 2.4, -0.4, 2.55, -0.7, 2.35, -1, 2.05, -1.2, 2, -1.3, 2.1, -1.3, 2.35, -1, 2.8, -0.65, 3.4, -0.56, 3.6, -0.5, 4, -0.3, 3.65, -0.2, 3.7, -0.06, 4.05, 0, 3.6, 0.35, 3.6, 0.3, 3.35, 0.6, 3.3, 0.5, 3, 0.8, 2.9, 0.7, 2.6, 0.95, 2.45, 0.8, 2.15, 1, 2, 0.9, 1.7, 1.05, 1.5, 1, 1.2, 1.05, 0.9, 1, 0.6, 1, 0.4, 1, 0.3, 1, 0.2, 1, 0],
];
function* thriller(): Making {
  const LOW = "#143f4b", TRIM = "#2f6d72", Z = -2, F = 0.2, N = FORMS[0].length / 2, FINE = 4;
  const floor = still(...boxes([10.9, 0.18, 8.1, "#2a1d18", 0, 0, -0.65], ...range(17).map((i): [number, number, number, string, number, number, number] => [0.61, 0.02, 7.9, i % 3 ? "#5d4030" : "#523829", -5.04 + i * 0.63, 0.18, -0.65]), [2.5, 0.014, 4.7, BRICK, 0, F, 0.62], [0.12, 0.028, 4.7, C.gold, -1.05, F, 0.62], [0.12, 0.028, 4.7, C.gold, 1.05, F, 0.62]));
  yield;
  const frame = (x: number, y: number, w: number) => group([x, y, Z + 0.16], ...boxes([w, w * 1.3, 0.09, C.gold], [w - 0.16, w * 1.3 - 0.16, 0.05, C.deep, 0, 0.08, 0.035], [w * 0.55, w * 0.3, 0.05, "#3d6a6c", 0, 0.08, 0.05]), disc(w * 0.18, 0.05, "#4f7f7c", [0, w * 0.68, 0.05]));
  const hall = still(cut(polygon([[-5.42, 0], [-1.58, 0], [-1.58, 4.54], [1.58, 4.54], [1.58, 0], [5.42, 0], [5.42, 5.7], [-5.42, 5.7]]), 0.24, "#1d5560", [0, F, Z], 0), ...boxes([10.84, 0.18, 0.2, TRIM, 0, 5.7, Z + 0.14], [3.7, 0.26, 0.46, "#e4dcc6", 0, F + 4.42, Z + 0.04]),
    ...[-1, 1].flatMap((s) => boxes([0.24, 4.5, 0.42, "#e4dcc6", s * 1.63, F, Z + 0.04], [3.84, 1.5, 0.08, LOW, s * 3.5, F, Z + 0.14], [3.84, 0.1, 0.16, TRIM, s * 3.5, F + 1.5, Z + 0.15], [0.16, 5.7, 2.6, "#1d5560", s * 5.36, F, -0.65], [0.24, 1.5, 2.6, LOW, s * 5.34, F, -0.65], [0.3, 0.1, 2.62, TRIM, s * 5.34, F + 1.5, -0.65])), quiet(box(10.9, 0.24, 0.24, "#3a2a20", [0, 5.8, 0.5], 0)), frame(4.55, 2.75, 0.95), frame(3.55, 3.3, 0.75), frame(-4.3, 3, 1),
    // A tall clock.
    group([2.62, F, Z + 0.48], ...boxes([0.78, 0.5, 0.5, WALNUT], [0.6, 1.75, 0.4, "#4d3423", 0, 0.5], [0.82, 0.8, 0.52, WALNUT, 0, 2.2], [0.4, 1.35, 0.05, C.deep, 0, 0.7, 0.19], [0.03, 0.22, 0.02, C.deep, 0, 2.62, 0.3], [0.14, 0.03, 0.02, C.deep, 0.06, 2.62, 0.3]), disc(0.29, 0.05, "#e4dcc6", [0, 2.62, 0.26])));
  yield;
  const leaf = group([-1.47, F + 0.03, Z + 0.12], still(box(2.94, 4.36, 0.15, C.gold, [1.47, 0, 0]), ...[-1, 1].flatMap((s) => [0.78, 2.16].flatMap((x) => [0.3, 2.2].flatMap((y) => boxes([1.12, 1.7, 0.05, "#a87b2e", x, y, s * 0.075], [0.86, 1.44, 0.05, "#c59440", x, y + 0.13, s * 0.095])))), ball(0.13, C.deep, [2.7, 2.02, 0.18]), hoop(0.2, 0.045, C.deep, [1.47, 2.95, 0.15])));

  // What waits outside: a gold night, a low moon and one shape.
  const skin = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(N * FINE * 3), 3), outline = range(N * FINE).map(() => new THREE.Vector2());
  skin.setAttribute("position", at); skin.setAttribute("normal", new THREE.Float32BufferAttribute(range(N * FINE).flatMap(() => [0, 0, 1]), 3)); skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 3);
  const shade = solid(skin, paint("#061a26", { side: THREE.DoubleSide })), eyes = quiet(many(new THREE.SphereGeometry(0.08, 12, 8), 2, "#fff0c0")), EYES = [[-0.2, 0.2, 1.98], [-0.17, 0.17, 2.6], [-0.56, -0.56, 3.02]]; Object.assign(eyes.material, { emissive: new THREE.Color("#ffd070"), emissiveIntensity: 1.5 });
  let now = -1;
  /** 0 is the hare, 1 the goat, 2 the horse and anything between is on its way. */
  const melt = (k: number) => {
    if (k === now) return;
    now = k;
    const i = Math.min(1, Math.floor(k)), t = k - i, pt = (n: number, c: number) => { const q = ((n + N) % N) * 2 + c; return mix(FORMS[i][q], FORMS[i + 1][q], t); };
    outline.forEach((o, m) => {
      const n = Math.floor(m / FINE), u = (m % FINE) / FINE, [x, y] = [0, 1].map((c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((j) => pt(n + j, c)); return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3); });
      o.set(x + sin(y * 5 + k * 9) * 0.07 * sin(t * PI), Math.max(0, y)); at.setXYZ(m, o.x, o.y, 0);
    });
    skin.setIndex(THREE.ShapeUtils.triangulateShape(outline, []).flat()); at.needsUpdate = true;
  };

  const wire = bulb("#fff0c8"), pendant = put(group([0, 0, 0], quiet(still(rod(0.016, 0.016, 1.25, C.deep, [0, -1.25, 0]), rod(0.07, 0.42, 0.26, C.teal, [0, -1.5, 0]))), quiet(ball(0.13, wire, [0, -1.56, 0]))), -3.2, 5.8, 0.6);
  yield;
  const one = put(walker(C.teal, C.sand, 1.5, { hair: "bob", legs: C.navy, seed: 3 }), 0, F, 0.7, 2.15);
  yield;
  const two = roller(C.mint, "#94613a", C.gold, 1.45, { hair: "curls", legs: C.navy, seed: 8 });
  yield;
  // The film crew: camera, light and clapper.
  const shooter = put(walker(C.navy, "#c08a55", 1.45, { hair: "cap", legs: "#6e8a93", seed: 12 }), 4, F, 1.45, -2.25), holder = put(walker(BRICK, C.sand, 1.45, { hair: "bun", seed: 15 }), 4.7, F, -0.3, -1.45);
  yield;
  const arm = group([-1, 1.12, 0.03], still(box(2.05, 0.3, 0.12, C.paper, [1, 0, 0], 0), ...range(4).map((i) => turn(box(0.23, 0.3, 0.15, C.navy, [0.32 + i * 0.5, 0, 0], 0), 0, 0, -0.35)))), clap = size(put(group([0, 0, 0], still(...boxes([2.05, 1.12, 0.12, "#164a6e"], ...range(3).map((i): [number, number, number, string, number, number] => [1.6 - i * 0.34, 0.06, 0.14, C.paper, -0.1 - i * 0.17, 0.22 + i * 0.28]))), arm), 4.25, F, 2.75, -0.3), 0.74);
  const lit = quiet(many(new THREE.SphereGeometry(0.21, 20, 14), 5, "#ffe2a4")), LX = (i: number) => -4.95 + i * 1.55; Object.assign(lit.material, { emissive: new THREE.Color("#ffb84a"), emissiveIntensity: 0.75 });
  const mist = glows(14, "#cfe3d6"), halo = glows(9, "#ffcb6b", 0.7), key = beam([4.42, 3.12, -0.88], [1, 1.6, Z + 0.2], 0.95, "#ffeebc", 0.3, 0.2), knocks = [0.045, 0.095, 0.145], shield: Pose = { armL: [0.2, 0.35, 0.7], armR: [1.6, -0.05, 1.5, 0.7], back: [-0.16], legL: [0.35, 0.1, 0.1], legR: [-0.3, 0.1, 0.25] }, fresh = news();
  const root = group([0, 0, 0], floor, enter(group([0, 0, 0], quiet(box(8, 6.1, 0.1, bulb("#d99b3c", 0.6), [0, F - 0.5, -4.8], 0)), quiet(disc(1.75, 0.06, bulb("#fbe2a4", 0.75), [0.2, 2.75, -4.7], 48)), shade, eyes), "stands", 0.3), enter(hall, "stands", 0.05), leaf, one, two, shooter, put(filming(1.4), 3.35, F, 0.9, -2.25), holder, still(stick([4.75, F, -0.95], [4.75, 3.1, -0.95], 0.04, C.paper), stick([4.85, 3.2, -0.95], [4.4, 3.08, -0.88], 0.24, C.navy)), clap,
      enter(group([0, 0, 0], quiet(still(...range(5).flatMap((i) => [rod(0.17, 0.22, 0.1, C.gold, [LX(i), F, 2.95]), rod(0.04, 0.04, 0.5, C.gold, [LX(i), F, 2.95]), ball(0.2, "#4d7f8c", [LX(i), F + 0.74, 2.95])]))), lit), "stands", 0.45), enter(pendant, "drop", 0.15), mist, halo, key);
  yield;
  return {
    root,
    views: [{ eye: [-6.4, 5.2, 21.5], at: [-0.1, 2.8, 0] }, { eye: [3.7, 4.7, 21.7], at: [0, 2.8, 0] }],
    alive: true,
    update({ p, time, light }) {
      // Three knocks. Everything in the hall jumps with each one.
      const hit = knocks.reduce((sum, k) => sum + (p > k ? Math.exp((k - p) * 90) : 0), 0), shake = hit * sin(p * 700), open = ease(p, 0.2, 0.42), swing = sin(time * 1.1) * 0.05 + shake * 0.09, dim = (1 - 0.5 * hit) * (1 - ease(p, 0.24, 0.31)), gust = ease(p, 0.31, 0.46);
      leaf.rotation.y = -Math.abs(shake) * 0.035 - open * 1.92; leaf.position.z = Z + 0.12 + hit * 0.03; pendant.rotation.set(swing / 2, 0, swing);
      light.sun = 0.2 + 2.5 * open; light.sky = mix(0.56, 0.46, open); light.warm = "#ffcf7a"; light.cool = "#a9cfe0"; light.from = [3.6, 14.8, -16];
      // The lamp goes out and the light comes from behind the door instead.
      wire.emissiveIntensity = dim; light.lamp = gust ? { at: [0.4, 2.7, -3.3], power: 42 * gust, color: "#ffbf5e" } : { at: [-3.2 + swing * 1.5, 3.95, 0.8], power: 32 * dim, color: "#ffcf85" };
      melt(ease(p, 0.46, 0.55) + ease(p, 0.62, 0.72));
      const step = ease(p, 0.36, 0.72), i = Math.min(1, Math.floor(now)), t = now - i, seen = ease(p, 0.33, 0.4) * (sin(time * 1.3) > 0.985 ? 0.1 : 1) * (1 - 0.85 * sin(t * PI)); shade.position.set(sin(time / 2) * 0.03, F, mix(-3.05, -2.55, step)); shade.scale.setScalar(mix(0.92, 1.02, step));
      eyes.place((o, n) => { o.position.set(mix(EYES[i][n], EYES[i + 1][n], t), mix(EYES[i][2], EYES[i + 1][2], t), 0.05).multiplyScalar(shade.scale.x).add(shade.position); o.scale.set(1, seen, 0.6); const { x, y, z } = o.position; halo.set(7 + n, x, y, z, seen * 0.5, 0.36, "#ffb648"); });
      halo.set(5, -3.2 + swing * 1.5, 4.22, 0.72, 0.85 * dim, 1.1); halo.set(6, 0.2, 2.9, -4.5, open * 0.7, 2.9, "#ffdf9a");
      lit.place((o, n) => { const on = ease(p, 0.1 + n * 0.14, 0.16 + n * 0.14); o.position.set(LX(n), F + 0.74, 2.95); o.scale.setScalar(on); halo.set(n, LX(n), F + 0.76, 3, on * (0.75 + 0.06 * sin(time * 5 + n * 2)), 0.62); });
      // Mist creeps in over the threshold.
      range(14).forEach((n) => { const out = clamp(open * 1.5 - (n % 8) * 0.07); mist.set(n, (noise(n) * 2 - 1) * (1 + out * 3.3) + sin(time * 0.25 + n) * 0.35, 0.35 + noise(n, 3) * 0.45, mix(-3.4, -1.4 + noise(n, 2) * 5.4, out), 0.04 + 0.13 * out, 1.4, n % 3 ? "#cfe3d6" : "#ffd694"); });
      const back = ease(p, 0.24, 0.38); one.pose(between(poses.stand, shield, back)); one.position.x = -3.7 - back * 0.45; put(two, -2.15 - back * 0.75, F, 1.75 + back * 0.15, 0.75); two.roll(-back * 0.75, 0.25);
      shooter.pose(holding); holder.pose({ ...holding, head: [0, 0, sin(time * 0.4) * 0.12] });
      // The clapper starts the scene and ends it.
      arm.rotation.z = 0.5 * Math.max(ease(p, 0.2, 0.3) * (1 - ease(p, 0.9, 0.94)), 1 - ease(p, 0.01, 0.035));
      return fresh(p) || Math.floor(time * 12) % 2 === 0;
    },
  };
}

/* Six moments from the film, each a small stage on the reel, with the film running over them. */
function* reel(): Making {
  type Act = { set: THREE.Group; moves: THREE.Object3D[]; go: (on: number, time: number, p: number) => void };
  const STONE = "#e9e2cf", T = 0.1, K = T + 0.14;
  const stage = (color: string, ...inner: THREE.Object3D[]) => still(rod(1.56, 1.56, T - 0.03, C.mint, [0, 0, 0], 44), rod(1.46, 1.46, 0.05, color, [0, T - 0.05, 0], 44), ...inner);
  const at = (o: THREE.Object3D, x: number, y: number, z: number, way = 0) => put(group([0, 0, 0], o), x, y, z, way);
  /** Pavement as high as a kerb, drawn from above. */
  const laid = (draw: (s: THREE.Shape) => void) => turn(cut(draw, 0.14, STONE, [0, T + 0.07, 0], 0), 0, -PI / 2);
  /** The new way up, from the road at x to the top of the kerb. */
  const ramp = (x: number, to: number, z: number) => cut(polygon([[x, 0], [to, 0], [to, 0.14]]), 0.5, C.gold, [0, T, z], 0);
  const shop = (x: number, z: number, w: number, h: number, wall: string, awning: string) => group([x, K, z], ...boxes([w, h, 0.4, wall], [w + 0.08, 0.09, 0.48, C.paper, 0, h], [w * 0.5, 0.4, 0.03, "#cfe6e2", -w * 0.16, 0.14, 0.2], [0.2, 0.52, 0.03, C.navy, w * 0.33, 0, 0.2], ...[-0.3, 0, 0.3].map((k): [number, number, number, string, number, number, number] => [0.16, 0.2, 0.03, "#cfe6e2", k * w, h - 0.32, 0.2])), ...range(5).map((i) => turn(box(w * 0.19, 0.02, 0.3, i % 2 ? C.paper : awning, [(i - 2) * w * 0.19, 0.66, 0.3], 0), 0, 0.45)));

  // 1940. A veteran rolls up a new cut in the kerb.
  const soldier = roller("#7a7440", "#dcb27c", C.navy, 0.72, { hair: "cap", shoes: "#5f5a30", legs: "#7a7440", seed: 3 });
  yield;
  const kalamazoo: Act = { moves: [soldier, at(extra(0, 0.72, "wave"), 1.06, K, 0.12, -0.9), at(car("#3b5a73", 0.62), -0.85, T, -0.72, 1.2), at(size(lamppost(), 0.4), 0.25, K, 1.15)], set: stage("#4b6470", laid((s) => { [[-0.12, -1.4], [-0.12, -0.56], [0.34, -0.56], [0.34, -0.04], [-0.12, -0.04], [-0.12, 1.4]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.absarc(0, 0, 1.4, 1.65, -1.65, true); }), ramp(-0.12, 0.34, 0.3), shop(0.62, -0.72, 1.2, 1.5, BRICK, C.teal)),
    go(on, _, p) { const t = on * ease(p, 0.05, 0.5), x = mix(-0.98, 0.5, ease(t)), up = clamp((x + 0.12) / 0.46); put(soldier, x, T + 0.14 * up, 0.31); soldier.rotation.z = 0.3 * sin(up * PI); soldier.roll(x + 1); } };
  yield;

  // 1969. Hands go up along the bench.
  const bench = (i: number, r: number) => { const a = (i - 2) * 0.34; return [sin(a) * r, 0.72 - cos(a) * r, -a] as const; }, members = range(5).map((i) => { const [x, z, way] = bench(i, 1.5); return put(quiet(walker(cloth[i], wood(i * 3 + 2), 0.76, { hair: (["bob", "short", "bun"] as const)[i % 3], seed: i + 30 })), x, T + 0.12, z, way); });
  yield;
  const council: Act = { moves: [...members, ...[-0.62, -0.05].map((x, i) => at(extra(i, 0.7, {}, "sit"), x, T, 0.95, PI)), at(rider(C.paper, "#94613a", C.navy, 0.72, { hair: "bun", seed: 5 }), 0.62, T, 0.8, 1.75)], set: stage("#c98a63", ...boxes([2.3, 1.75, 0.08, C.pine, 0, T, -1.08], ...[-0.62, -0.05].map((x): [number, number, number, string, number, number, number] => [0.3, 0.2, 0.28, C.honey, x, T, 0.95])), disc(0.27, 0.05, C.gold, [0, 1.52, -1.02]), disc(0.2, 0.05, C.paper, [0, 1.52, -1]),
      ...range(5).map((i) => { const [x, z, way] = bench(i, 1.16); return turn(group([x, T, z], ...boxes([0.46, 0.46, 0.1, C.olive], [0.47, 0.05, 0.28, C.paper, 0, 0.46, -0.04], [0.02, 0.16, 0.02, C.deep, -0.12, 0.5])), way); })),
    go(on, time) { members.forEach((m, i) => { const nod = sin(time * 1.3 + i * 2) * 0.05; m.pose(between({ ...poses.carry, head: [0.12 + nod] }, { ...poses.carry, armL: [0.1, 2.85 + nod, 0.14], head: [nod] }, ease(on, 0.35 + Math.abs(i - 2) * 0.12, 0.7 + Math.abs(i - 2) * 0.12))); }); } };
  yield;

  // 1973. Every corner gets its cut.
  const digger = put(walker(C.gold, "#94613a", 0.72, { hair: "cap", shoes: BRICK, legs: C.deep, seed: 6 }), -0.78, K, 0.42, 0.75), drill = turn(still(rod(0.02, 0.012, 0.28, "#8b949a", [0, -0.28, 0]), rod(0.055, 0.05, 0.3, C.deep), stick([-0.15, 0.33, 0], [0.15, 0.33, 0], 0.018, C.deep)), 0.75, 0.12), corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]], ramps = put(still(...corners.map(([x, z]) => ramp(x * 0.12, x * 0.43, z * 0.62))), 0, 0, 0), grit = puffs(7, "#e9dcc0", 0.07);
  yield;
  const state: Act = { moves: [digger, drill, ramps, grit, at(extra(7, 0.74, "relaxed"), 0.98, K, 0.62, -0.7), at(tree(C.pine), -0.85, K, -0.8), picture(0.72, 0.36, (c) => { c.fillStyle = C.navy; c.fillRect(0, 0, 1, 1); c.fillStyle = C.paper; year(c, "1973", 0.36, 0.19, 0.24); }, [0, 1.12, -1.05])], set: stage("#4b6470", ...corners.map(([x, z]) => laid((s) => { s.moveTo(x * 0.42, -z * 0.3); s.lineTo(x * 1.36, -z * 0.3); s.absarc(0, 0, 1.4, Math.atan2(-z * 0.3, x * 1.36), Math.atan2(-z * 1.36, x * 0.42), x * z > 0); })), ...boxes(...range(5).map((i): [number, number, number, string, number, number, number] => [0.09, 0.012, 0.42, C.paper, -0.26 + i * 0.13, T, 0.76]), [0.78, 0.42, 0.04, C.navy, 0, 1.09, -1.08], [0.05, 1.1, 0.03, C.deep, 0, T, -1.08]), shop(0.86, -0.78, 0.8, 0.95, C.teal, C.gold)),
    go(on, time) { const buzz = sin(time * 55) * 0.012 * on; drill.position.set(-0.5, T + 0.42 + buzz, 0.66); digger.pose({ ...holding, armL: [0.85, 0.12, 0.35, 0.15], armR: [0.85, 0.12, 0.35, 0.15], back: [0.28 + buzz], head: [0.2] }); ramps.scale.y = 0.01 + ease(on, 0.25, 0.9); ramps.position.y = T * (1 - ramps.scale.y) - 0.01; grit.rise(time * 1.6, [-0.42, T, 0.72], 0.34, on, 0.12); } };
  yield;

  // 1976. The act gets its signature.
  const line = quiet(cord(range(9).map((i) => [i * 0.1 - 0.42, 0.35 + (i % 2) * 0.12 + noise(i, 3) * 0.14, 0]), 0.018, C.gold)), pen = still(stick([0, 0, 0], [0.1, 0.14, 0.12], 0.02, C.gold), stick([0.1, 0.14, 0.12], [0.6, 0.85, 0.6], 0.06, C.navy)), tip = new THREE.Vector3(); line.position.z = 0.05;
  const act: Act = { moves: [turn(group([0, T + 0.22, -0.35], picture(1.36, 1.8, (c) => { c.fillStyle = C.navy; c.fillRect(0.2, 0.2, 0.96, 0.13); range(5).forEach((i) => c.fillRect(0.2, 0.5 + i * 0.15, 0.96 - noise(i) * 0.34, 0.05)); }, [0, 0, 0.032]), line, pen), 0, -0.1), at(rider(C.gold, "#94613a", C.navy, 0.76, { hair: "bun", pose: "clap", seed: 1 }), 1.02, T, 0.42, 2.7), ...[[0, -1.02, 0.42], [4, -0.62, 0.95], [3, 0.42, 1.02]].map(([i, x, z]) => at(extra(i, 0.75, i ? UP : "clap"), x, T, z, -x * 0.5))],
    set: stage(C.pine, rod(1.02, 1.08, 0.12, WALNUT, [0, T, -0.25], 40), turn(box(1.5, 1.98, 0.06, WALNUT, [0, T + 0.12, -0.36], 0), 0, -0.1)), go(on) { const t = clamp((on - 0.3) / 0.68); line.grow(t); line.curve.getPoint(t, tip); pen.position.set(tip.x, tip.y, 0.06); } };
  yield;

  // 1990. A crowd on the steps of the Capitol.
  const folk = crowd(11, "stand", { ...UP, armR: [0.7, 0.1, 1.2, 0.5] }), party = confetti(54);
  const capitol: Act = { moves: [folk, party, at(rider(BRICK, C.sand, C.navy, 0.64, { hair: "short", pose: UP, seed: 3 }), 0.8, T, 0.84, -2.1), at(rider(C.teal, "#6a4227", C.navy, 0.64, { hair: "bun", pose: "clap", seed: 8 }), -0.8, T, 0.84, -0.8)], set: stage("#7fa07a", ...boxes(...range(5).map((i): [number, number, number, string, number, number, number] => [2.3 - i * 0.12, 0.09 * (i + 1), 0.16, STONE, 0, T, 0.36 - i * 0.15]), [2.55, 0.45, 0.82, STONE, 0, T, -0.68], [2.5, 0.62, 0.6, C.paper, 0, T + 0.45, -0.72], [2.56, 0.07, 0.66, STONE, 0, T + 1.07, -0.72], [0.24, 0.42, 0.03, C.navy, 0, T + 0.45, -0.41], [1.28, 0.08, 0.72, STONE, 0, T + 1.12, -0.6], ...[-1.1, -0.9, -0.7, 0.7, 0.9, 1.1].map((x): [number, number, number, string, number, number, number] => [0.09, 0.3, 0.02, C.teal, x, 0.7, -0.41])),
      ...range(6).map((i) => rod(0.042, 0.05, 0.67, C.paper, [-0.52 + i * 0.208, T + 0.45, -0.32], 12)), cut(polygon([[-0.66, 0], [0.66, 0], [0, 0.24]]), 0.66, C.paper, [0, T + 1.2, -0.6], 0), rod(0.42, 0.44, 0.3, C.paper, [0, T + 1.28, -0.62], 28), rod(0.47, 0.47, 0.05, STONE, [0, T + 1.57, -0.62], 28), ball(0.42, C.navy, [0, T + 1.6, -0.62]), rod(0.09, 0.1, 0.16, C.paper, [0, T + 2, -0.62]), rod(0.005, 0.07, 0.16, C.gold, [0, T + 2.16, -0.62])),
    go(on, time) { folk.place((o, i) => { const row = i % 4, x = ((i * 0.618) % 1) * 1.9 - 0.95; put(o, row ? x : x * 0.3, T + 0.09 * row + Math.abs(sin(time * (3 + noise(i)) + i)) * 0.05 * on, row ? 0.62 - row * 0.15 : 0.72 + noise(i, 3) * 0.3, noise(i, 4) - 0.5 - x * 0.3); o.scale.setScalar(0.54 + noise(i, 5) * 0.07); }); party.fall(on > 0.3 ? (0.3 + time * 0.14) % 1 : 0, [0, 0.9, 0.2], 1.4, 0.5); } };
  yield;

  // 2025. The ball goes up, over and in.
  const RUST = "#c9772c", X = 0.92, Y = 1.5, guard = put(roller(C.navy, "#6a4227", C.deep, 0.76, { hair: "short", seed: 21 }), 0.12, T, -0.12, 2.75), ace = put(roller(C.gold, "#dcb27c", C.navy, 0.8, { hair: "bun", seed: 20 }), -0.78, T, 0.52, 0.12), shot = still(ball(0.115, RUST), hoop(0.115, 0.005, C.deep)), fans = crowd(9, "sit", UP);
  fans.place((o, i) => { const k = i % 3; o.position.set(-0.95 + k * 0.17 + Math.floor(i / 3) * 0.6, T + 0.05 + k * 0.2, -0.68 - k * 0.2); o.scale.setScalar(0.58); });
  const court: Act = { moves: [ace, guard, shot, fans], set: stage("#dfb573", ...boxes([0.03, 0.012, 1.3, C.paper, 0.72, T, 0.05], [0.62, 0.012, 0.6, BRICK, 1.05, T, 0.05], ...range(3).map((k): [number, number, number, string, number, number, number] => [2.1 - k * 0.34, 0.2, 0.22, k % 2 ? SLATE : C.navy, -0.1, T + k * 0.2, -0.74 - k * 0.2]), [0.035, 0.6, 0.86, C.paper, 1.1, 1.38, 0.05], [0.05, 0.26, 0.34, BRICK, 1.1, 1.48, 0.05], [0.06, 0.2, 0.28, C.paper, 1.1, 1.51, 0.05]), turn(hoop(0.62, 0.014, C.paper, [0.72, T, 0.05], PI), PI / 2, -PI / 2),
      stick([1.36, T, 0.05], [1.3, 1.35, 0.05], 0.045, C.navy), stick([1.3, 1.3, 0.05], [1.12, 1.62, 0.05], 0.03, C.navy), turn(hoop(0.15, 0.016, RUST, [X, Y, 0.05]), 0, PI / 2), ...range(9).map((i) => stick([X + sin(i * 0.7) * 0.145, Y, 0.05 + cos(i * 0.7) * 0.145], [X + sin(i * 0.7 + 0.5) * 0.08, Y - 0.25, 0.05 + cos(i * 0.7 + 0.5) * 0.08], 0.006, "#fffdf6"))),
    go(_, time) {
      // Held, thrown, through the net and back on a bounce.
      const t = (time / 3.6 + 0.36) % 1, fly = clamp((t - 0.22) / 0.34), drop = clamp((t - 0.56) / 0.12), back = clamp((t - 0.68) / 0.24), wind = ease(t, 0.06, 0.22), near = fly - back;
      shot.position.set(mix(-0.5, X, near), back ? T + 0.1 + Math.abs(sin(back * PI * 1.5)) * 0.44 : mix(mix(mix(0.52, 1.2, wind), Y, fly), T + 0.1, drop * drop) + sin(fly * PI) * 0.85, mix(0.44, 0.05, near)); shot.rotation.z = -t * 20;
      const rest = poses.carry, high = [2.45, 0.02, 0.35, 0.25]; ace.pose(between(rest, { armL: high, armR: high, head: [-0.3] }, wind * (1 - ease(t, 0.5, 0.8)))); guard.pose(between(rest, UP, ease(t, 0.12, 0.26) * (1 - ease(t, 0.5, 0.7))));
    } };
  yield;

  const acts = [kalamazoo, council, state, act, capitol, court], turned = (i: number) => (i / 6) * PI * 2;
  const stages = acts.map(({ set, moves }, i) => turn(group([sin(turned(i)) * 3.45, 0.64, cos(turned(i)) * 3.45], set, ...moves), turned(i)));
  const shady = stages.map((s) => { const all: THREE.Object3D[] = []; s.traverse((o) => { if (o.castShadow) all.push(o); }); return all; });
  const plate = cut((s) => { s.absarc(0, 0, 5.4, 0, PI * 2); range(6).forEach((i) => { const h = new THREE.Path(), a = turned(i + 0.5); h.absarc(cos(a) * 1.75, sin(a) * 1.75, 0.44, 0, PI * 2, true); s.holes.push(h); }); }, 0.28, C.navy, [0, 0.48, 0], 0); plate.rotation.x = PI / 2;
  const table = group([0, 0, 0], still(plate, rod(5.2, 5.2, 0.1, C.deep, [0, 0.27, 0], 64), rod(4.4, 4.6, 0.28, C.gold, [0, 0, 0], 72), ...range(72).map((i) => turn(box(0.13, 0.1, 0.03, C.paper, [sin(turned(i / 12)) * 5.42, 0.43, cos(turned(i / 12)) * 5.42], 0), turned(i / 12))), rod(0.62, 0.66, 0.2, C.gold, [0, 0.6, 0], 40), rod(0.2, 0.24, 0.34, C.navy, [0, 0.78, 0])), ...stages);
  yield;
  table.userData.first = true;
  // Behind it a strip of film runs from one spool to the other, a frame for each year.
  const W = 1.75, M = 4.35, film = picture(W * 6, 1.25, (c) => {
    c.fillStyle = C.deep; c.fillRect(0, 0, W * 6, 1.25); c.fillStyle = C.paper; range(72).forEach((i) => c.fillRect((i >> 1) * W / 6 + 0.09, i % 2 ? 0.05 : 1.1, 0.12, 0.1));
    ["1940", "1969", "1973", "1976", "1990", "2025"].forEach((name, i) => { c.fillStyle = [C.gold, "#c98a63", C.teal, C.paper, C.mint, C.honey][i]; c.fillRect(i * W + 0.08, 0.2, W - 0.16, 0.85); c.fillStyle = C.navy; year(c, name, (i + 0.5) * W, 0.65, 0.6); });
  }, [0, 0.5, -4.35]), map = (film.material as THREE.MeshLambertMaterial).map!, arc = new THREE.RingGeometry(M - 0.62, M + 0.62, 120, 1, 0, PI); map.wrapS = THREE.RepeatWrapping; film.geometry = arc;
  range(242).forEach((i) => arc.attributes.uv.setXY(i, (((0.5 - (i % 121) / 120) * PI * M) / W + 0.5) / 6, i > 120 ? 1 : 0));
  const spools = [-1, 1].map((s) => put(quiet(still(disc(0.72, 0.05, C.gold), disc(0.7, 0.05, C.navy, [0, 0, 0.012]), ...range(5).map((i) => disc(0.15, 0.05, C.mint, [sin(i * 1.257) * 0.43, cos(i * 1.257) * 0.43, 0.025])))), s * (M + 0.3), 0.86, -4.24));
  yield;
  const gate = still(...[-1, 1].flatMap((s) => boxes([W + 0.1, 0.09, 0.12, C.gold, 0, s * 0.66 - 0.045], [0.09, 1.4, 0.12, C.gold, s * 0.9, -0.7]))), fresh = news(); gate.position.set(0, 0.5 + M, -4.33);
  const root = group([0, 0, 0], table, enter(group([0, 0, 0], film, ...spools, gate), "stands", 0.3));
  yield;
  return {
    root,
    views: [{ eye: [0, 8.6, 21], at: [0, 2, 0.2] }, { eye: [0, 7.4, 20], at: [0, 2, 0.4] }],
    alive: true,
    update({ p, step, on, time }) {
      const run = ease(p, 0, 0.3); table.rotation.y = -turned(step);
      // The film runs on by a frame for each choice.
      map.offset.x = step / 6; arc.setDrawRange(0, Math.round(run * 120) * 6); spools.forEach((s) => { s.rotation.z = -step * 2.4 - run * 9; }); gate.visible = run > 0.55;
      acts.forEach(({ go }, i) => { const d = Math.abs(step - i), near = 1 - ease(Math.min(d, 6 - d)); stages[i].scale.setScalar(mix(0.84, 1.32, near)); shady[i].forEach((o) => { o.castShadow = near > 0.01; }); go(on(i), time, p); });
      return fresh(p + step * 10) || on(5) > 0.01 || on(2) > 0.01;
    },
  };
}
export const models: Models = { fair, show, space, thriller, reel };
export const backdrop: Backdrop = { key: "show", p: 0.42, pick: 0, view: { eye: [0, 5.4, 25], at: [0, 1, 0] } };
