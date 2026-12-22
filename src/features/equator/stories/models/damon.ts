import * as THREE from "three";
import { C, ball, box, cut, ease, group, hoop, many, mix, noise, paint, person, polygon, range, rider, rod, sheet, sign, size, slab, solid, tree, turn, type Backdrop, type Model, type Models } from "./kit";

/* The Art Fair, a camera and a microphone at a child's height. */
function fair(): Model {
  const tent = (x: number, z: number, a: string, b: string) => group([x, 0.16, z],
    ...[-1.15, 1.15].flatMap((px) => [0.95, -0.95].map((pz) => rod(0.05, 0.05, 2.1, C.navy, [px, 0, pz]))),
    ...range(6).map((i) => group([-1.1 + i * 0.44, 2.05, 0], turn(box(0.44, 0.07, 1.35, i % 2 ? C.paper : a, [0, 0.36, 0.56], 0), 0, 0.5), turn(box(0.44, 0.07, 1.35, i % 2 ? C.paper : a, [0, 0.36, -0.56], 0), 0, -0.5), box(0.44, 0.34, 0.06, i % 2 ? C.paper : a, [0, -0.2, 1.17], 0.02))),
    box(2.1, 0.85, 0.7, b, [0, 0, 0.3]), ...range(3).map((i) => [rod(0.12, 0.2, 0.42, C.teal, [-0.65 + i * 0.65, 0.85, 0.3]), ball(0.22, C.gold, [-0.65 + i * 0.65, 1.05, 0.3]), box(0.4, 0.5, 0.08, C.mint, [-0.65 + i * 0.65, 0.85, 0.3])][(i + Math.round(x * 3 + 60)) % 3]));
  const bulb = paint("#fff6dc", { emissive: "#fff0c0", emissiveIntensity: 0 });
  const leg = (a: number) => turn(group([0, 3, 0], turn(rod(0.08, 0.06, 3.4, C.navy, [0, -3.25, 0]), 0)), a);
  const legs = range(3).map((i) => { const l = leg((i / 3) * Math.PI * 2 + 0.5); l.children[0].position.y = 0; l.children[0].rotation.z = Math.PI - 0.34; return l; });
  const lens = (r: number, d: number, color: string | THREE.Material, z: number) => solid(new THREE.CylinderGeometry(r, r, d, 40).rotateX(Math.PI / 2), color, [0, 0.72, z]);
  const camera = group([-2.4, 0, 3], ...legs, group([0, 2.95, 0], rod(0.24, 0.24, 0.16, C.gold), box(2, 1.3, 1, C.navy, [0, 0.12, 0], 0.14), box(0.7, 0.34, 0.7, C.navy, [0, 1.4, 0], 0.06), lens(0.52, 0.5, C.paper, 0.7), lens(0.42, 0.56, C.teal, 0.72), lens(0.24, 0.6, C.deep, 0.74), box(0.56, 0.4, 0.36, bulb, [0.72, 1.46, 0.1], 0.08), rod(0.1, 0.1, 0.12, C.gold, [-0.7, 1.42, 0])));
  camera.children.at(-1)!.rotation.y = 0.5;
  const mic = group([1.9, 0, 3.3], rod(0.42, 0.46, 0.1, C.navy), rod(0.05, 0.05, 1.05, C.navy), turn(group([0, 1.05, 0], rod(0.07, 0.07, 0.36, C.deep), solid(new THREE.CapsuleGeometry(0.17, 0.16, 8, 20), C.paper, [0, 0.5, 0])), 0, 0.5, 0.35));
  return {
    root: group([0, 0, 0], slab(12.6, 4.6, C.sand, [0, 0, -2.2], 0.16), tent(-4.5, -2.4, C.teal, C.navy), tent(-1.5, -2.8, C.gold, C.pine), tent(1.5, -2.8, C.navy, C.gold), tent(4.5, -2.4, C.teal, C.navy),
      group([-3.1, 0.16, -0.7], person(C.pine, C.sand, 1.1)), group([0.2, 0.16, -0.7], person(C.navy, C.sand, 1.1)), group([3, 0.16, -0.6], size(rider(C.gold, C.sand, C.navy), 1.05)),
      camera, mic, group([3.5, 0, 3], person(C.gold, C.sand, 0.95)), group([-5.6, 0, 0.8], tree(C.pine, 1.5)), group([5.9, 0, 0.8], tree(C.pine, 1.3))),
    views: [{ eye: [-10, 6.5, 21], at: [-0.4, 2, 0.8] }, { eye: [6, 6, 21], at: [0.1, 1.9, 0.8] }],
    update({ p }) { const f = Math.max(0, 1 - Math.abs(p - 0.6) / 0.09); bulb.emissiveIntensity = f * 2.6; },
  };
}

/* Ann Arbor Tonight. The curtain opens on the set. */
function show(): Model {
  const skyline = sheet(8.6, 3.7, (c) => {
    c.fillStyle = "#123f4b"; c.fillRect(0, 0, 8.6, 3.7); c.fillStyle = C.sand; c.beginPath(); c.arc(7.1, 0.75, 0.32, 0, 7); c.fill();
    [[0, 1.4], [0.9, 2], [1.7, 1.2], [2.6, 2.6], [3.6, 1.6], [4.5, 2.2], [5.5, 1.3], [6.4, 1.9], [7.4, 2.3]].forEach(([x, h], i) => {
      c.fillStyle = i % 2 ? C.deep : C.navy; c.fillRect(x, 3.7 - h, 1, h);
      for (let y = 0.2; y < h - 0.2; y += 0.3) for (let k = 0.15; k < 0.8; k += 0.26) if (noise(i * 7 + y * 9 + k * 5) > 0.45) { c.fillStyle = C.sand; c.fillRect(x + k, 3.7 - h + y, 0.12, 0.15); }
    });
  }, [0, 0.9, -3.1], "#123f4b");
  const drape = (side: number) => {
    const folds = range(9).map((i) => rod(0.27, 0.3, 5.5, i % 2 ? C.gold : "#bf8f38", [side * i * 0.42, 0.3, -1.9 + (i % 2) * 0.12], 20));
    return { folds, group: group([0, 0, 0], ...folds) };
  };
  const [left, right] = [drape(-1), drape(1)];
  const beam = (x: number, to: number) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6, 40, 1, true), new THREE.MeshBasicMaterial({ color: "#ffeebc", transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide })); m.position.set((x + to) / 2, 3.2, 0.6); m.rotation.z = (x - to) * 0.16; return m; };
  const beams = [beam(-3.4, -1.6), beam(3.6, 1.6)];
  const drum = (r: number, h: number, x: number, y: number, z: number, color: string) => group([x, y, z], rod(r, r, h, color), rod(r * 1.03, r * 1.03, 0.05, C.paper, [0, h, 0]));
  return {
    root: group([0, 0, 0], rod(6.1, 6.3, 0.3, C.pine, [0, 0, -0.3], 96), skyline, box(9.1, 0.16, 0.24, C.paper, [0, 0.76, -3.05]), left.group, right.group, box(10.8, 0.7, 0.7, "#bf8f38", [0, 5.6, -1.9], 0.1),
      group([-1.7, 0.3, 1.3], box(3, 1.15, 1.1, C.teal, [0, 0, 0], 0.08), box(3.3, 0.14, 1.36, C.paper, [0, 1.15, 0]), box(2.4, 0.7, 0.06, "#4f9f9a", [0, 0.22, 0.55], 0.02), rod(0.12, 0.1, 0.28, C.gold, [1.1, 1.29, 0.2]), rod(0.14, 0.14, 0.05, C.navy, [-0.7, 1.29, 0.2]), rod(0.03, 0.03, 0.42, C.navy, [-0.7, 1.29, 0.2]), solid(new THREE.CapsuleGeometry(0.1, 0.14, 8, 16), C.navy, [-0.7, 1.84, 0.2])), group([-1.9, 0.3, 0.2], person(C.navy, C.sand, 1.55)),
      group([1.35, 0.3, 1.1], box(1.5, 0.5, 1.2, C.gold, [0, 0.2, 0], 0.16), box(1.5, 1.35, 0.34, C.gold, [0, 0.45, -0.52], 0.15), box(0.32, 0.55, 1.2, C.gold, [-0.7, 0.45, 0], 0.14), box(0.32, 0.55, 1.2, C.gold, [0.7, 0.45, 0], 0.14)),
      group([3.9, 0.3, 0], turn(rod(0.72, 0.72, 0.6, C.teal, [0, 0.74, 0.3]), 0, Math.PI / 2), turn(rod(0.64, 0.64, 0.02, C.paper, [0, 0.74, 0.91]), 0, Math.PI / 2), drum(0.34, 0.34, -0.5, 1.42, 0.1, C.gold), drum(0.34, 0.34, 0.45, 1.42, 0.1, C.gold), drum(0.44, 0.5, 1.15, 0.35, 0.5, C.gold), ...[[-1.15, 1.7], [1.35, 2.1]].map(([x, h]) => group([x, 0, -0.1], rod(0.03, 0.03, h, C.paper), turn(rod(0.6, 0.6, 0.04, C.sand, [0, h, 0]), 0, 0.12, 0.1))), group([0.1, 0, -0.75], person(C.mint, C.sand, 1.5))),
      ...beams, ...range(17).map((i) => { const a = -0.75 + (i % 9) * 0.19 + (i > 8 ? 0.09 : 0), d = i > 8 ? 7.4 : 6.6; return group([Math.sin(a) * d, 0, Math.cos(a) * d - 1.2], person([C.teal, C.gold, C.mint, C.paper][i % 4], C.sand, 0.85)); })),
    views: [{ eye: [-8, 7, 23], at: [0, 2.3, 0] }, { eye: [4, 5.6, 21], at: [0, 2.3, 0] }],
    update({ p }) {
      const open = ease(p, 0.1, 0.5);
      for (const { folds } of [left, right]) folds.forEach((f, i) => { const side = Math.sign(folds[1].position.x || 1); f.position.x = side * mix(0.24 + i * 0.52, 4.4 + i * 0.13, open); });
      beams.forEach((b) => { (b.material as THREE.MeshBasicMaterial).opacity = 0.15 * ease(p, 0.35, 0.65); });
    },
  };
}

/* Floating in the cabin, crutches adrift. */
function space(): Model {
  const limb = (h: number, r: number, color: string) => solid(new THREE.CapsuleGeometry(r, h, 8, 20).translate(0, -h / 2, 0), color);
  const bend = (a: number, b: number, h: number, r: number, color: string, end: string) => { const upper = turn(limb(h, r, color), 0, 0, a), lower = turn(limb(h, r * 0.9, color), 0, 0, b); lower.position.y = -h; lower.add(ball(r * 1.15, end, [0, -h - r * 0.4, 0])); upper.add(lower); return upper; };
  const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
  const body = group([0, 0, 0], solid(new THREE.CapsuleGeometry(0.46, 0.95, 12, 28), C.gold), ball(0.44, C.sand, [0, 1.42, 0]), box(0.96, 0.14, 0.96, C.navy, [0, -0.42, 0], 0.06),
    put(bend(2.3, -0.5, 0.66, 0.16, C.gold, C.sand), 0.44, 0.45, 0), put(bend(-1.2, -0.7, 0.66, 0.16, C.gold, C.sand), -0.44, 0.45, 0), put(bend(0.35, -0.5, 0.82, 0.2, C.gold, C.navy), 0.24, -0.72, 0.1), put(bend(-0.22, -0.6, 0.82, 0.2, C.gold, C.navy), -0.24, -0.72, -0.1));
  const floater = group([0, 3.7, 0.4], body);
  const crutch = () => group([0, 0, 0], rod(0.055, 0.055, 2.6, C.paper, [0, -1.4, 0]), box(0.09, 0.09, 0.5, C.paper, [0, 0.32, 0.2], 0.04), rod(0.05, 0.05, 0.62, C.paper, [0, 1.15, 0]), turn(hoop(0.2, 0.05, C.teal, [0, 1.76, 0.1], 4.6), 0, Math.PI / 2), rod(0.09, 0.09, 0.12, C.navy, [0, -1.48, 0]));
  const [one, two] = [put(crutch(), 3, 4.4, 0.4), put(crutch(), -2.9, 2.7, 0.8)];
  const stars = many(new THREE.SphereGeometry(0.06, 10, 8), 70, C.sand);
  (stars.material as THREE.MeshStandardMaterial).emissive.set("#ffe9b0"); (stars.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7; stars.castShadow = false;
  stars.place((o, i) => { const a = i * 2.399, r = Math.sqrt(noise(i)) * 3.4; o.position.set(Math.cos(a) * r, 3.7 + Math.sin(a) * r, -2.36 + noise(i, 3) * 0.1); o.scale.setScalar(0.5 + noise(i, 2) * 0.9); });
  const disc = (r: number, d: number, color: string, z: number) => solid(new THREE.CylinderGeometry(r, r, d, 96).rotateX(Math.PI / 2), color, [0, 3.7, z]);
  const planet = solid(new THREE.SphereGeometry(2.6, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), C.teal); planet.scale.set(1, 0.62, 0.12); planet.position.set(0.6, 0.62, -2.4);
  return {
    root: group([0, 0, 0], disc(3.72, 0.2, C.navy, -2.6), ...range(5).map((i) => hoop(3.85 + i * 0.03, 0.26, i % 2 ? C.mint : C.paper, [0, 3.7, -2.2 + i * 0.85])), ...range(8).map((i) => { const a = (i / 8) * Math.PI * 2 + 0.39; const g = group([Math.cos(a) * 3.66, 3.7 + Math.sin(a) * 3.66, -0.5], box(0.5, 0.12, 3.6, C.gold, [0, 0, 0], 0.04)); return turn(g, 0, 0, a + Math.PI / 2); }),
      stars, planet, floater, one, two, box(3.4, 0.36, 3.6, C.navy, [0, 0, -0.5], 0.1)),
    views: [{ eye: [-9, 5.5, 20], at: [0, 3.7, 0] }, { eye: [5, 4.6, 19], at: [0, 3.6, 0] }],
    alive: true,
    update({ p, time }) {
      floater.position.y = 3.75 + Math.sin(time * 0.7) * 0.16; body.rotation.set(Math.sin(time * 0.4) * 0.14, mix(-0.5, 0.35, p), mix(1.05, 0.5, ease(p)) + Math.sin(time * 0.5) * 0.05);
      one.rotation.set(0.3, 0.3, mix(-0.6, -1.1, p) + Math.sin(time * 0.5) * 0.08); one.position.y = 4.6 + Math.sin(time * 0.6 + 1) * 0.14;
      two.rotation.set(-0.2, 0.2, mix(1.9, 1.2, p) + Math.sin(time * 0.45 + 2) * 0.08); two.position.y = 2.5 + Math.sin(time * 0.55 + 2) * 0.14;
    },
  };
}

/* Six moments from the film, standing on its own reel. */
function reel(): Model {
  const kerb = group([0, 0, 0], cut(polygon([[-1.3, 0], [1.3, 0], [0.45, 0.5], [-1.3, 0.5]]), 1.5, C.paper), turn(box(1.0, 0.04, 1.2, C.gold, [0.87, 0.235, 0.1], 0.01), 0, 0, -0.53), group([-0.5, 0.52, 0.2], rider(C.navy, C.sand, C.navy, 0.95)));
  const council = group([0, 0, 0], ...range(3).map((i) => group([-0.8 + i * 0.8, 0, -0.35], person([C.navy, C.pine, C.navy][i], C.sand, 1.05))), box(2.6, 0.7, 0.5, C.olive, [0, 0, 0.35]), box(2.8, 0.1, 0.7, C.paper, [0, 0.7, 0.35]), rod(0.04, 0.04, 0.24, C.navy, [0.6, 0.8, 0.35]));
  const corner = (side: number) => group([side * 1.02, 0.06, 0], box(0.86, 0.34, 2, C.paper), turn(box(0.62, 0.05, 0.9, C.gold, [-side * 0.66, 0.13, 0.1], 0.01), 0, 0, side * 0.55));
  const plaque = sign("1973", 0.6, C.paper, C.navy); plaque.position.set(0, 1.15, -0.72);
  const state = group([0, 0, 0], box(2.9, 0.06, 2.1, C.navy), ...range(4).map((i) => box(0.8, 0.02, 0.2, C.paper, [0, 0.06, -0.5 + i * 0.42], 0)), corner(-1), corner(1), rod(0.04, 0.04, 1.3, C.navy, [0, 0, -0.78]), plaque, group([1.05, 0.4, 0.2], person(C.teal, C.sand, 0.95)));
  const act = group([0, 0, 0], turn(sheet(1.7, 2.2, (c) => { c.fillStyle = C.navy; c.fillRect(0.25, 0.28, 1.2, 0.14); range(6).forEach((i) => c.fillRect(0.25, 0.62 + i * 0.19, 1.2 - noise(i) * 0.4, 0.06)); c.strokeStyle = C.gold; c.lineWidth = 0.06; c.beginPath(); c.moveTo(0.3, 1.95); c.bezierCurveTo(0.5, 1.6, 0.6, 2.1, 0.8, 1.85); c.stroke(); }), 0, -0.12), turn(group([0.95, 0.1, 0.5], rod(0.06, 0.06, 1.5, C.navy), rod(0.06, 0.01, 0.2, C.gold, [0, -0.2, 0])), 0, 0, -0.35));
  const capitol = group([0, 0, 0], box(2.7, 0.2, 1.4, C.paper), box(2.4, 0.18, 1.2, C.paper, [0, 0.2, 0]), ...range(5).map((i) => rod(0.1, 0.12, 1.05, C.paper, [-0.92 + i * 0.46, 0.38, 0.35])), box(2.1, 1.05, 0.7, C.teal, [0, 0.38, -0.15]), box(2.4, 0.2, 1.2, C.navy, [0, 1.43, 0]), solid(new THREE.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), C.navy, [0, 1.63, 0]), rod(0.05, 0.08, 0.3, C.gold, [0, 2.22, 0]));
  const court = group([0, 0, 0], rod(0.07, 0.09, 2.5, C.navy, [1.05, 0, -0.4]), box(1.2, 0.8, 0.08, C.paper, [1, 1.95, -0.25]), turn(hoop(0.24, 0.035, C.gold, [0.95, 2.05, 0.08]), 0, Math.PI / 2), group([-0.5, 0, 0.3], rider(C.gold, C.sand, C.navy, 1.05)), ball(0.2, "#c9772c", [0.25, 1.75, 0.3]));
  const scenes = [kerb, council, state, act, capitol, court];
  const plate = cut((s) => {
    s.absarc(0, 0, 5.6, 0, Math.PI * 2);
    range(6).forEach((i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; const h = new THREE.Path(); h.absarc(Math.cos(a) * 2, Math.sin(a) * 2, 0.5, 0, Math.PI * 2, true); s.holes.push(h); });
  }, 0.24, C.navy, [0, 0.5, 0], 0.03); plate.rotation.x = Math.PI / 2;
  const film = turn(hoop(5.15, 0.2, C.deep, [0, 0.3, 0]), 0, Math.PI / 2);
  const table = group([0, 0, 0], plate, film, rod(0.7, 0.7, 0.3, C.gold, [0, 0.5, 0]), rod(0.24, 0.24, 0.5, C.navy, [0, 0.6, 0]), ...scenes.map((s, i) => { const a = (i / 6) * Math.PI * 2; return turn(group([Math.sin(a) * 3.95, 0.66, Math.cos(a) * 3.95], rod(1.55, 1.55, 0.05, C.mint, [0, 0, 0], 48), s), a); }));
  table.userData.first = true;
  return {
    root: group([0, 0, 0], rod(4.6, 4.8, 0.28, C.gold, [0, 0, 0], 72), table),
    views: [{ eye: [0, 8.5, 21], at: [0, 1.1, 1] }, { eye: [0, 6.6, 18.5], at: [0, 1.3, 1.6] }],
    update({ step }) { table.rotation.y = (-step / 6) * Math.PI * 2; scenes.forEach((s, i) => { const d = Math.min(Math.abs(step - i), 6 - Math.abs(step - i)); s.scale.setScalar(mix(1.16, 0.84, ease(d))); }); },
  };
}
/* A knock, a door and a shape that won't settle. Five lamps, one for each day of the contest. */
function thriller(): Model {
  const glow = paint("#f0cd84", { emissive: "#e8b65a", emissiveIntensity: 0.5 }), eye = paint("#ffe9b0", { emissive: "#ffd070", emissiveIntensity: 1.4 });
  const wall = "#123f4b", dark = C.deep;
  const shape = (...draws: ((s: THREE.Shape) => void)[]) => group([0, 0, 0], ...draws.map((d) => cut(d, 0.12, dark, [0, 0, 0], 0.03)));
  const oval = (x: number, y: number, rx: number, ry: number, tilt = 0) => (s: THREE.Shape) => { s.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, tilt); };
  const eyes = (y: number, gap = 0.17) => [-gap, gap].map((x) => ball(0.065, eye, [x, y, 0.12]));
  const hare = shape(oval(0, 0.7, 0.62, 0.85), oval(0, 1.75, 0.42, 0.45), oval(-0.24, 2.65, 0.13, 0.65, 0.12), oval(0.24, 2.65, 0.13, 0.65, -0.12)); hare.add(...eyes(1.84));
  const horse = shape(polygon([[-0.75, 0], [-0.62, 1.5], [-0.2, 2.9], [0.35, 3.05], [0.75, 1.7], [0.95, 0]]), polygon([[-0.1, 3.05], [0.2, 3.1], [-0.55, 1.75], [-0.98, 1.78], [-1.06, 2.02], [-0.55, 2.8]]), polygon([[-0.1, 2.9], [0.02, 3.5], [0.2, 2.95]]), polygon([[0.12, 2.95], [0.3, 3.45], [0.4, 2.95]]), polygon([[0.3, 3], [0.62, 2.75], [0.62, 2.4], [0.86, 2.1], [0.8, 1.7], [1.02, 1.3], [0.5, 1.4]])); horse.add(ball(0.07, eye, [-0.32, 2.68, 0.12]));
  const goat = shape(oval(0, 0.85, 0.68, 1), oval(0, 2.02, 0.38, 0.5), polygon([[-0.14, 1.75], [0.14, 1.75], [0, 1.1]]), (s) => { s.moveTo(-0.12, 2.35); s.bezierCurveTo(-0.3, 3, -0.8, 3.1, -1.05, 2.7); s.bezierCurveTo(-0.8, 2.85, -0.5, 2.7, -0.34, 2.25); s.closePath(); }, (s) => { s.moveTo(0.12, 2.35); s.bezierCurveTo(0.3, 3, 0.8, 3.1, 1.05, 2.7); s.bezierCurveTo(0.8, 2.85, 0.5, 2.7, 0.34, 2.25); s.closePath(); }); goat.add(...eyes(2.12));
  const forms = [hare, goat, horse];
  const leaf = group([-1.45, 0.2, -1.5], box(2.9, 4.1, 0.16, C.gold, [1.45, 0, 0], 0.03), ...[0.5, 2.3].map((y) => box(1.9, 1.4, 0.06, "#bf8f38", [1.45, y, 0.09], 0.02)), ball(0.12, C.navy, [2.6, 2, 0.16]));
  const lamps = range(5).map(() => paint("#24506b", { emissive: "#ffb84a", emissiveIntensity: 0 }));
  const arm = group([-1.2, 1.5, 0.04], box(2.4, 0.34, 0.12, C.paper, [1.2, 0, 0], 0.02), ...range(4).map((i) => turn(box(0.26, 0.42, 0.14, C.navy, [0.42 + i * 0.58, -0.03, 0], 0), 0, 0, -0.45)));
  const clap = group([3.9, 0.2, 1.9], box(2.4, 1.5, 0.12, C.navy, [0, 0, 0], 0.03), ...range(3).map((i) => box(1.9 - i * 0.4, 0.07, 0.14, C.paper, [-0.1 - i * 0.2, 0.35 + i * 0.36, 0.01], 0)), arm);
  return {
    root: group([0, 0, 0], slab(12.4, 7.4, C.navy, [0, 0, 0.4], 0.2), box(4.2, 5.8, 0.24, wall, [-3.65, 0.2, -1.6], 0.02), box(4.2, 5.8, 0.24, wall, [3.65, 0.2, -1.6], 0.02), box(3.2, 1.6, 0.24, wall, [0, 4.4, -1.6], 0.02),
      box(3.3, 4.3, 0.1, glow, [0, 0.2, -2.6], 0), ...[-1.58, 1.58].map((x) => box(0.2, 4.3, 0.4, C.paper, [x, 0.2, -1.55], 0.02)), box(3.36, 0.2, 0.4, C.paper, [0, 4.4, -1.55], 0.02),
      group([0, 0.2, -2.1], ...forms), group([0, 0, 0], leaf), turn(clap, -0.25),
      ...lamps.map((m, i) => group([-5.2 + i * 0.95, 0.2, 2.9], rod(0.2, 0.26, 0.14, C.gold), rod(0.05, 0.05, 0.6, C.gold, [0, 0.14, 0]), ball(0.24, m, [0, 0.9, 0]))),
      group([-3.7, 0.2, 0.7], person(C.teal, C.sand, 1.5)), group([-2.5, 0.2, 1.3], size(rider(C.mint, C.sand, C.gold), 1.2))),
    views: [{ eye: [-7, 5.4, 21], at: [-0.2, 2.5, 0] }, { eye: [4, 4.6, 20], at: [0.1, 2.5, 0] }],
    update({ p }) {
      const knock = p < 0.2 ? Math.max(0, Math.sin(p * 95)) * 0.035 : 0;
      leaf.rotation.y = -(knock + ease(p, 0.22, 0.46) * 1.75);
      forms.forEach((f, i) => { const s = ease(p, [-1, 0.5, 0.69][i], [-0.9, 0.57, 0.76][i]) * (i < 2 ? 1 - ease(p, [0.5, 0.69][i], [0.56, 0.75][i]) : 1); f.scale.set(1.05, Math.max(0.0001, 1.05 * s), 1); f.visible = s > 0.01; });
      lamps.forEach((m, i) => { const t = ease(p, 0.12 + i * 0.14, 0.18 + i * 0.14); m.emissiveIntensity = t * 0.7; m.color.set("#24506b").lerp(new THREE.Color("#ffd79a"), t); });
      arm.rotation.z = p > 0.86 ? 0 : 0.42;
    },
  };
}
export const models: Models = { fair, show, space, thriller, reel };
export const backdrop: Backdrop = { key: "show", p: 1, pick: 0, view: { eye: [0, 5.4, 25], at: [0, 1, 0] } };
