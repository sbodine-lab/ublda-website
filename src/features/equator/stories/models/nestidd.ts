import * as THREE from "three";
import { C, ball, box, boxShape, clamp, cord, cut, ease, group, house, many, mix, noise, paint, person, polygon, range, rider, rod, sheet, slab, solid, tree, turn, type Model, type Models, type V3 } from "./kit";

/* A fire, two chairs and a guest on the screen. */
function fireside(): Model {
  const picture = sheet(8, 4.5, (c) => {
    c.fillStyle = C.teal; c.beginPath(); c.arc(4, 1.75, 0.85, 0, 7); c.fill();
    c.beginPath(); c.ellipse(4, 4.7, 2.1, 1.75, 0, 0, 7); c.fill();
  }, [0, 1.75, -2.9], C.mint);
  const armchair = (color: string) => group([0, 0, 0], box(1.9, 0.75, 1.7, color, [0, 0.2, 0], 0.16), box(1.9, 2, 0.5, color, [0, 0.3, 0.75], 0.2), ...[-0.85, 0.85].map((x) => box(0.45, 1.25, 1.75, color, [x, 0.2, 0.05], 0.18)), box(1.15, 0.24, 1.2, C.paper, [0, 0.92, -0.12], 0.1), ...[-0.75, 0.75].flatMap((x) => [-0.65, 0.75].map((z) => rod(0.07, 0.05, 0.24, C.sand, [x, 0, z]))));
  const flame = (h: number, r: number, color: string, glow: string) => solid(new THREE.LatheGeometry([[0, 0], [r * 0.7, 0.04], [r, h * 0.24], [r * 0.72, h * 0.5], [r * 0.25, h * 0.82], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 24), paint(color, { emissive: glow, emissiveIntensity: 0.75 }));
  const flames = [[0, 0, 1.6, 0.46], [-0.36, 0.12, 1, 0.3], [0.38, 0.06, 1.15, 0.32], [0.05, 0.36, 0.75, 0.26]].map(([x, z, h, r], i) => { const f = flame(h, r, i % 2 ? "#e98a2b" : C.gold, i % 2 ? "#ff6a00" : "#ff9d1a"); f.position.set(x, 0.3, z); return f; });
  const fire = group([0, 0.16, 1.2], rod(1.15, 1.25, 0.16, C.olive, [0, 0, 0], 40), ...range(9).map((i) => ball(0.23, i % 2 ? C.paper : C.mint, [Math.sin((i / 9) * 6.283) * 1.05, 0.2, Math.cos((i / 9) * 6.283) * 1.05])), ...range(3).map((i) => turn(group([0, 0.28, 0], turn(rod(0.12, 0.12, 1.4, "#8a5a3c", [0.7, 0, 0]), 0, 0, Math.PI / 2)), i * 1.05)), ...flames);
  const sparks = range(10).map((i) => ball(0.045, paint(C.gold, { emissive: "#ffae25", emissiveIntensity: 1 }), [0, i, 0]));
  return {
    root: group([0, 0, 0], slab(12.6, 8, "#0f4468", [0, 0, 0.4], 0.16), group([0, 0, 0], box(8.5, 5, 0.2, C.gold, [0, 1.5, -3.05], 0.05), picture, ...[-3.2, 3.2].map((x) => box(0.24, 1.6, 0.24, C.gold, [x, 0.1, -3.05]))),
      group([-3.3, 0.16, 2.1], turn(armchair(C.teal), -0.55)), group([3.3, 0.16, 2.1], turn(armchair(C.gold), 0.55)), fire, group([0, 0.4, 1.2], ...sparks),
      ...[-5.4, 5.4].map((x) => group([x, 0.16, -2.3], rod(0.3, 0.22, 0.5, C.sand), ball(0.55, "#2d7a6d", [0, 0.95, 0])))),
    views: [{ eye: [-11, 7, 19], at: [0, 2.4, -0.2] }, { eye: [4, 6.2, 22.5], at: [0, 2.7, -0.4] }],
    alive: true,
    update({ time }) {
      flames.forEach((f, i) => { f.scale.set(1 + Math.sin(time * 4 + i) * 0.07, 1 + Math.sin(time * 5.3 + i * 2) * 0.14, 1); f.rotation.z = Math.sin(time * 3 + i * 1.4) * 0.09; });
      sparks.forEach((s, i) => { const t = (time * 0.24 + i / 10) % 1; s.position.set(Math.sin(i * 2.4 + t * 5) * 0.5, 0.6 + t * 2.7, Math.cos(i * 1.7) * 0.35); s.scale.setScalar(Math.max(0.0001, Math.sin(t * Math.PI))); });
    },
  };
}

/* School, law school and law, affordable housing, then a house. */
function path(): Model {
  const points: V3[] = [[-6, 0.2, 3.6], [-4.3, 0.2, 3.5], [-2.7, 0.2, 2.1], [-1.2, 0.2, 1.2], [0.4, 0.2, 2.3], [2, 0.2, 3.2], [3.5, 0.2, 2.2], [4.3, 0.2, 0.8]];
  const road = cord(points, 0.42, C.navy); road.scale.y = 0.12; road.position.y = 0.2;
  const dashes = range(22).map((i) => { const v = road.curve.getPointAt((i + 0.5) / 22), t = road.curve.getTangentAt((i + 0.5) / 22); return turn(box(0.26, 0.015, 0.05, C.sand, [v.x, 0.27, v.z], 0), Math.atan2(-t.z, t.x)); });
  const panes = (cols: number, rows: number, w: number, h: number, z: number, color: string, y = 0.5) => range(cols * rows).map((i) => box((w / cols) * 0.5, (h / rows) * 0.52, 0.05, color, [-w / 2 + (w / cols) * ((i % cols) + 0.5), y + (h / rows) * Math.floor(i / cols), z], 0.01));
  const school = group([0, 0, 0], box(3, 2.3, 1.5, "#c9824f", [0, 0, 0], 0.03), box(3.2, 0.18, 1.7, C.paper, [0, 2.3, 0]), ...panes(4, 2, 2.7, 1.8, 0.76, C.sand, 0.45), box(0.95, 3.5, 1.7, "#b8713f", [0, 0, 0.02], 0.02), rod(0.01, 0.78, 0.9, C.navy, [0, 3.5, 0], 4), box(0.45, 0.85, 0.06, C.navy, [0, 0, 0.87], 0.02), rod(0.25, 0.25, 0.05, C.paper, [0, 0, 0]));
  const clock = school.children[school.children.length - 1]; clock.position.set(0, 2.95, 0.86); clock.rotation.x = Math.PI / 2;
  school.children[school.children.length - 3].rotation.y = Math.PI / 4;
  const courthouse = group([0, 0, 0], box(3.2, 0.3, 2, C.paper), box(2.7, 2, 1.1, C.teal, [0, 0.3, -0.3], 0.02), ...range(4).map((i) => rod(0.14, 0.17, 2, C.paper, [-1.14 + i * 0.76, 0.3, 0.6])), box(3.1, 0.24, 1.9, C.paper, [0, 2.3, 0]), cut(polygon([[-1.6, 0], [1.6, 0], [0, 0.85]]), 1.8, C.navy, [0, 2.54, 0], 0.01));
  const flats = group([0, 0, 0], box(2.2, 4.2, 1.5, C.paper, [0, 0, 0], 0.03), box(2.34, 0.2, 1.64, C.navy, [0, 4.2, 0]), ...panes(3, 5, 2, 3.7, 0.76, C.teal, 0.55), box(0.5, 0.42, 0.08, C.gold, [0, 0, 0.77], 0.01));
  const glow = paint(C.teal, { emissive: "#ff9a3c", emissiveIntensity: 0 });
  const home = house({ wall: C.paper, roof: "#b57f22", door: C.navy, pane: glow }, 1.35);
  const walker = group([0, 0, 0], person(C.gold, C.sand, 1.05));
  return {
    root: group([0, 0, 0], slab(12.8, 9.4, "#5d8f6b", [0, 0, 0.2], 0.2), road, group([0, 0, 0], ...dashes), group([-4.4, 0.2, 0.2], school), group([-1.1, 0.2, -1.3], courthouse), group([1.9, 0.2, -0.7], flats), group([4.5, 0.2, -0.9], home), walker,
      ...([[-5.9, -2.6, 1.6], [-3, -2.9, 1.3], [0.7, -3.4, 1.5], [3.6, -3.2, 1.8], [5.8, -2.8, 1.3], [5.7, 3, 1], [-0.3, 0.2, 0.6]] as const).map(([x, z, s], i) => group([x, 0.2, z], tree(i % 2 ? C.teal : C.pine, s)))),
    views: [{ eye: [-12.5, 9.2, 19.5], at: [-0.4, 1.4, 0] }, { eye: [6, 10, 22.5], at: [0.2, 1.4, 0] }],
    update({ p }) {
      const t = mix(0.03, 1, ease(p, 0, 0.88)), v = road.curve.getPointAt(t);
      walker.position.set(v.x, 0.26 + Math.abs(Math.sin(t * 60)) * 0.07, v.z);
      const lit = ease(p, 0.78, 0.92); glow.emissiveIntensity = lit * 0.6; glow.color.set(C.teal).lerp(new THREE.Color("#ffd08a"), lit);
    },
  };
}

/* The empty lot fills in as the reader picks each step. */
function street(): Model {
  const lawn = group([0, 0, 0], box(3.6, 0.04, 3.6, "#a98a4c", [0, 0.2, -0.5], 0.01), ...[-1.5, 1.5].flatMap((x) => [-1.9, 1].map((z) => rod(0.05, 0.05, 0.62, C.navy, [x, 0.2, z]))), ...[-1.9, 1].map((z) => box(3, 0.05, 0.03, C.paper, [0, 0.68, z], 0)), ...[-1.5, 1.5].map((x) => box(0.03, 0.05, 2.9, C.paper, [x, 0.68, -0.45], 0)));
  const ask = sheet(1.1, 1.1, (c) => { c.fillStyle = C.navy; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "500 0.9px ClubSans, Arial, sans-serif"; c.fillText("?", 0.55, 0.6); }, [0, 0.9, 0]);
  const post = group([0, 0.2, 0], rod(0.06, 0.06, 1, C.navy), ask);
  const walls = paint("#c9cfc8"), roof = paint("#7d8a92"), door = paint("#7d8a92"), pane = paint("#5b6f7b", { emissive: "#ff9a3c", emissiveIntensity: 0 });
  const home = group([0, 0.2, -0.8], box(2.7, 0.34, 2.2, C.paper, [0, 0, 0], 0.02), group([0, 0.34, 0], house({ wall: walls, roof, door, pane }, 1.5)));
  // A porch at the door, then a ramp along the front of the house.
  const wood = "#b06f35";
  const ramp = group([0, 0.2, 0.75], box(1.2, 0.34, 1.05, wood, [0, 0, 0], 0.01), cut(polygon([[0, 0], [2.5, 0], [0, 0.34]]), 1.03, wood, [0.6, 0, 0], 0.005),
    ...range(4).map((i) => rod(0.035, 0.035, 0.66, C.navy, [0.7 + i * 0.75, 0.3 - i * 0.1, 0.48])), turn(box(2.35, 0.07, 0.07, C.navy, [1.82, 0.77, 0.48], 0.02), 0, 0, -0.135), ...[-0.55, 0.55].map((x) => rod(0.035, 0.035, 0.7, C.navy, [x, 0.34, 0.48])), box(1.2, 0.07, 0.07, C.navy, [0, 1, 0.48], 0.02));
  const people = [group([0, 0.54, 0.75], rider(C.gold, C.sand, C.navy, 1)), group([-1.5, 0.2, 1.9], person(C.teal, C.sand, 1.2)), group([-2.3, 0.2, 2.1], person(C.navy, C.sand, 1.15))];
  const new_ = [C.paper, C.teal, C.navy].map((c) => new THREE.Color(c)), old = ["#c9cfc8", "#7d8a92", "#7d8a92"].map((c) => new THREE.Color(c));
  const warm = new THREE.Color("#ffd08a"), cold = new THREE.Color("#5b6f7b");
  const show = (o: THREE.Object3D, t: number) => { o.visible = t > 0.01; o.scale.set(mix(0.7, 1, t), Math.max(t, 0.0001), mix(0.7, 1, t)); };
  const inside = group([0, 0, 0], lawn, post, home, ramp, ...people);
  return {
    root: group([0, 0, 0], slab(12.8, 4.6, "#5d8f6b", [0, 0, -0.9], 0.2), slab(12.8, 1.2, C.paper, [0, 0, 2], 0.2), slab(12.8, 1.7, C.navy, [0, 0, 3.5], 0.12), ...range(7).map((i) => box(0.9, 0.02, 0.09, C.sand, [-5.4 + i * 1.8, 0.12, 3.5], 0)),
      ...([[-4.4, C.mint, C.navy, C.gold], [4.4, C.sand, C.pine, C.navy]] as const).map(([x, wall, top, d]) => group([x, 0.2, -0.8], house({ wall, roof: top, door: d, pane: C.teal }, 1.55), box(0.7, 0.03, 1.2, C.paper, [0, 0, 1.7], 0))), inside,
      ...[-2.4, 2.6].map((x, i) => group([x, 0.2, -2.6], tree(i ? C.teal : C.pine, 1.7))), ...[-6, 6].map((x) => group([x, 0.2, 0.7], tree("#2d7a6d", 0.9)))),
    views: [{ eye: [-6.5, 6.6, 17], at: [0, 1.6, 0] }, { eye: [4.6, 6, 17], at: [0, 1.6, 0] }],
    update({ step }) {
      const [buy, adapt, lease] = [0, 1, 2].map((from) => ease(clamp(step - from)));
      show(post, 1 - buy); show(lawn, 1 - ease(buy, 0, 0.6)); show(home, buy); show(ramp, adapt);
      [walls, roof, door].forEach((m, i) => m.color.copy(old[i]).lerp(new_[i], adapt));
      pane.color.copy(cold).lerp(warm, lease); pane.emissiveIntensity = lease * 0.55;
      people.forEach((o, i) => { const t = ease(lease, i * 0.2, 0.6 + i * 0.2); o.visible = t > 0.01; o.scale.setScalar(Math.max(t, 0.0001)); o.position.y = (i ? 0.2 : 0.54) + Math.sin(t * Math.PI) * 0.5; });
    },
  };
}

/* A maze of paperwork, with one way through to the door. */
function rules(): Model {
  const stacks = range(3).flatMap((r) => range(8).map((i) => ({ x: (r % 2 ? 1 : -1) * (5.3 - i * 1.22), z: 2.5 - r * 2.3, n: 3 + Math.floor(noise(r * 8 + i, 3) * 5), k: r * 8 + i })));
  const sheets = stacks.flatMap(({ x, z, n, k }) => range(n).map((i) => ({ x: x + (noise(k * 20 + i, 5) - 0.5) * 0.12, y: 0.14 + i * 0.145, z: z + (noise(k * 20 + i, 6) - 0.5) * 0.12, turn: (noise(k * 20 + i, 7) - 0.5) * 0.24, k, i })));
  const paper = many(boxShape(0.98, 0.125, 1.2), sheets.length, (i) => { const { k, i: n } = sheets[i]; return noise(k * 20 + n, 8) > 0.82 ? [C.teal, C.navy, C.gold][(k + n) % 3] : n % 2 ? C.paper : "#e6e2d6"; });
  paper.place((o, i) => { const s = sheets[i]; o.position.set(s.x, s.y, s.z); o.rotation.y = s.turn; });
  const lined = stacks.map(({ x, z, n, k }) => { const top = sheet(0.94, 1.16, (c) => { c.fillStyle = C.navy; range(6).forEach((l) => c.fillRect(0.14, 0.2 + l * 0.14, l === 5 ? 0.36 : 0.66, 0.035)); c.fillStyle = C.teal; c.fillRect(0.14, 0.09, 0.3, 0.05); }); const g = group([x, 0.17 + n * 0.145, z], turn(top, 0, -Math.PI / 2)); top.position.z = 0.58; return turn(g, (noise(k, 9) - 0.5) * 0.24); });
  const way = cord([[-5.4, 0.2, 4.1], [-2, 0.2, 3.95], [2, 0.2, 3.95], [4.7, 0.2, 3.6], [5.25, 0.2, 2.4], [4.4, 0.2, 1.4], [0, 0.2, 1.35], [-4.4, 0.2, 1.3], [-5.25, 0.2, 0.2], [-4.4, 0.2, -0.9], [0, 0.2, -0.95], [4.4, 0.2, -1], [5.2, 0.2, -2.1], [4.2, 0.2, -3.2], [1.8, 0.2, -3.5], [0.5, 0.2, -3.7]], 0.07, "#b57f22");
  const walker = group([0, 0, 0], rider(C.teal, C.sand, C.navy, 0.92));
  return {
    root: group([0, 0, 0], slab(12.8, 9.4, "#d8bd7a", [0, 0, 0.1], 0.14), paper, ...lined, way, walker, group([0, 0.1, -5], house({ wall: C.paper, roof: C.navy, door: C.gold, pane: C.teal }, 1.9)), group([-3.6, 0, -4.9], tree(C.pine, 1.8)), group([3.8, 0, -5.2], tree(C.teal, 1.7))),
    views: [{ eye: [-8.5, 16.5, 18.5], at: [0, 0.4, -0.9] }, { eye: [4.5, 18.5, 17.5], at: [0, 0.4, -1] }],
    update({ p }) {
      const t = mix(0.02, 1, ease(p, 0, 0.92)), v = way.curve.getPointAt(t), d = way.curve.getTangentAt(t);
      way.grow(t); walker.position.set(v.x, 0.14, v.z); walker.rotation.y = Math.atan2(-d.z, d.x);
    },
  };
}

/* A ruler makes a ramp over a row of books, up to an open door. */
function advice(): Model {
  const X0 = -5.6, X1 = 2.6, RISE = 2.5, top = (x: number) => ((x - X0) / (X1 - X0)) * RISE;
  const colors = [C.navy, C.gold, C.paper, C.pine, C.olive, C.sand];
  const book = (w: number, h: number, d: number, i: number) => group([0, 0, 0], box(w, h, d, colors[i % 6], [0, 0, 0], 0.03), box(w * 0.7, h - 0.06, 0.06, i % 6 === 2 ? C.sand : C.paper, [0, 0.08, -d / 2], 0), ...[0.2, 0.78].map((y) => box(w * 1.01, 0.05, 0.02, i % 2 ? C.navy : C.gold, [0, h * y, d / 2], 0)));
  const row: THREE.Group[] = [];
  for (let x = -4.2, i = 0; x < X1 - 0.2; i++) { const w = 0.42 + noise(i, 4) * 0.3; row.push(group([x + w / 2, 0, noise(i, 5) * 0.12], book(w - 0.03, top(x) - 0.03, 1.9, i))); x += w; }
  const angle = Math.atan2(RISE, X1 - X0), long = Math.hypot(X1 - X0, RISE);
  const ruler = turn(group([X0, 0, 0], box(long, 0.1, 1.7, C.honey, [long / 2, 0, 0], 0.02), ...range(33).map((i) => box(0.03, 0.02, i % 4 ? 0.22 : 0.42, C.navy, [0.2 + i * 0.262, 0.095, 0.84 - (i % 4 ? 0.11 : 0.21)], 0))), 0, 0, angle);
  const glow = paint("#ffedc2", { emissive: "#ffd98a", emissiveIntensity: 0.5 });
  const leaf = group([-0.75, 0, 0.12], box(1.5, 2.9, 0.12, C.gold, [0.75, 0, 0], 0.03), ball(0.09, C.navy, [1.3, 1.35, 0.1]));
  const shelf = group([4.2, 0, 0], ...range(5).map((i) => group([noise(i) * 0.14 - 0.07, i * 0.5, 0], box(3.2, 0.48, 2.5, colors[(i + 1) % 6], [0, 0, 0], 0.05), box(3.22, 0.34, 2.36, C.paper, [0.04, 0.07, 0.04], 0.01), box(0.3, 0.49, 2.52, colors[(i + 1) % 6], [-1.4, 0, 0], 0.03))));
  const doorway = group([4.4, RISE, -0.3], box(0.22, 3.2, 0.36, C.navy, [-0.88, 0, 0]), box(0.22, 3.2, 0.36, C.navy, [0.88, 0, 0]), box(1.98, 0.24, 0.36, C.navy, [0, 3, 0]), box(1.6, 3, 0.05, glow, [0, 0, -0.12], 0), leaf);
  const student = group([0, 0, 0], rider(C.teal, C.sand, C.navy, 1.25));
  student.children[0].add(box(0.2, 0.55, 0.42, C.gold, [-0.42, 0.62, 0], 0.08));
  return {
    root: group([-0.1, 0, 0], ...row, ruler, shelf, doorway, student, group([-5.4, 0, -1.9], tree(C.pine, 1.4))),
    views: [{ eye: [-10, 6.4, 21.5], at: [0, 2.2, 0] }, { eye: [4, 6.6, 25], at: [0, 2.5, 0] }],
    update({ p }) {
      const t = ease(p, 0.02, 0.85), x = mix(-5, 4.1, t), up = x < X1 - 0.3;
      student.position.set(x, up ? top(x) + 0.12 : mix(top(X1 - 0.3) + 0.12, RISE + 0.02, clamp((x - X1 + 0.3) / 0.4)), 0.25);
      student.rotation.z = up ? angle : angle * (1 - clamp((x - X1 + 0.3) / 0.5));
      leaf.rotation.y = -ease(p, 0.35, 0.8) * 1.9;
    },
  };
}
export const models: Models = { fireside, path, street, rules, advice };
