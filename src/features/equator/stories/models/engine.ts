import * as THREE from "three";
import { clamp, ease, mix, dye, many, paint, quickShadows, type Frame, type Light, type Making, type Model, type Models, type View } from "./base";
import { beam, glows } from "./props";
import { byHand } from "../../webgl";

export type Place = { left: number; top: number; size: number };
/** One piece of a model on its hinge. `foot` is where it stands, measured from
    the piece itself, so it can fold up from wherever it has moved to. `fold` is
    how much it leans back while it does. */
type Part = { o: THREE.Object3D; hinge: THREE.Group; foot: THREE.Vector3; wait: number; kind: "whole" | "ground" | "stands" | "rise" | "drop" | "grow"; fold: number; still: boolean };
/** A number on its way somewhere, and how fast it is going. */
type Going = { at: number; speed: number };
type Held = { model: Model; warm: boolean; picks: THREE.Object3D[]; parts: Part[]; shown: number; p: Going; pick: number; options: Going[]; step: Going; light: Light };

/** Missing from the types. */
type Compiled = THREE.WebGLProgram & { isReady: () => boolean };

const FOV = 26;
/** Seconds the camera takes from one model to the next. */
const GLIDE = 1;
const smooth = (t: number) => 1 - (1 - t) ** 3;
/** Arrives with a small overshoot, like stiff paper. */
const spring = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
/** Moves without jerks: it speeds up and slows down, and never overshoots. */
function chase(g: Going, to: number, dt: number, k: number) {
  if (g.at === to && !g.speed) return false;
  const off = g.at - to, pull = (g.speed + k * off) * dt, fade = Math.exp(-k * dt);
  const next = to + (off + pull) * fade;
  g.speed = (g.speed - k * pull) * fade;
  if ((next - to) * off <= 0 || (Math.abs(next - to) < 0.0005 && Math.abs(g.speed) < 0.004)) { g.at = to; g.speed = 0; } else g.at = next;
  return true;
}
const settle = (at: number): Going => ({ at, speed: 0 });
const DAY = { sun: 1, sky: 1, warm: "#fff1da", cool: "#f4f8ff" };
const daylight = (): Light => ({ ...DAY, from: [-9, 17, 11], lamp: { at: [0, 0, 0], power: 0, color: "#ffc46b" } });
const UP = new THREE.Vector3(0, 1, 0);
const SUN = 2.55, SKY = 1.7;
/** Units the shadows reach from the middle. */
const REACH = 13;
/** As many dots as a 4K screen has. A 5K one asks for twice that, and the
    memory for it, without looking sharper. */
const MOST_PIXELS = 8_300_000;
/** Milliseconds between frames while a model only stirs. A screen that shows 120
    a second gets 60 of them, and a page nobody has touched for minutes 30. */
const STIR = 10, REST = 24, AWAY = 300_000;
/** Runs a job once the browser has a moment. Safari has no idle callback. */
const whenIdle = (job: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(job, { timeout: 1500 }) : setTimeout(job, 60));

/** One speck of each kind of surface the models use. Drawing these first means
    that no later model has to stop and compile its own. */
function specks() {
  const shape = new THREE.BoxGeometry(0.01, 0.01, 0.01), dyed = shape.clone();
  dyed.setAttribute("color", new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
  const map = new THREE.CanvasTexture(document.createElement("canvas"));
  map.colorSpace = THREE.SRGBColorSpace;
  const all: THREE.Object3D[] = [{}, { map }, { side: THREE.DoubleSide }, { transparent: true }].map((kind) => new THREE.Mesh(shape, paint("#ffffff", kind)));
  all.push(new THREE.Mesh(dyed, dye));
  for (const [g, tinted] of [[shape, false], [shape, true], [dyed, true], [dyed, false]] as const) {
    const copies = many(g, 1, tinted ? () => "#ffffff" : "#ffffff");
    copies.place(() => {});
    all.push(copies);
  }
  all.forEach((o) => { o.castShadow = true; });
  all.push(glows(1, "#ffffff", 0.01), beam([0, 0, 0], [0, -0.01, 0], 0.01));
  all.forEach((o) => { o.frustumCulled = false; });
  return new THREE.Group().add(...all);
}

/** Draws one model at a time on a clear canvas, so it stands on the page's own
    colour. Nothing is drawn while nothing moves. */
export function createStage(canvas: HTMLCanvasElement, models: Models, { still = false } = {}) {
  // A processor starts about where a slow graphics card ends up. The edges stay
  // smooth: without that the logo on /events is a staircase.
  const slowly = !still && byHand();
  const wish: WebGLContextAttributes = { alpha: true, antialias: true, powerPreference: "low-power", preserveDrawingBuffer: still };
  // Asking for it here first keeps three.js from filling the console on a computer without 3D.
  if (!canvas.getContext("webgl2", wish)) throw new Error("No 3D on this computer");
  const renderer = new THREE.WebGLRenderer({ canvas, ...wish });
  renderer.setClearColor(0, 0);
  // Asking for errors makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160);
  const sky = new THREE.HemisphereLight(DAY.cool, "#c4ad78", SKY), lamp = new THREE.PointLight("#ffc46b", 0, 0, 1.6);
  scene.add(sky, lamp);
  const sun = new THREE.DirectionalLight(DAY.warm, SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(slowly ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 50 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ color: "#04182a", opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.material.onBeforeCompile = quickShadows;
  scene.add(floor);

  const kinds = specks();
  let primed = false;
  kinds.visible = false;
  scene.add(kinds);

  const held = new Map<string, Held>(), making = new Map<string, Making>();
  /** Builds a model, or as much of one as fits in `ms`. The rest waits for the next call. */
  function build(key: string, ms = Infinity) {
    let steps = making.get(key);
    if (!steps) {
      const made = models[key]();
      if (!("next" in made)) return made;
      making.set(key, steps = made);
    }
    for (const from = performance.now(); ;) {
      const { done, value } = steps.next();
      if (done) { making.delete(key); return value; }
      if (performance.now() - from >= ms) return undefined;
    }
  }
  function hold(key: string, model = held.get(key)?.model ?? build(key)!) {
    let h = held.get(key);
    if (h) return h;
    const pieces = [...model.root.children], bounds = new THREE.Box3(), at = new THREE.Vector3();
    const xs = pieces.map((o) => o.position.x + o.position.z * 0.4);
    const [low, high] = [Math.min(...xs), Math.max(...xs)];
    const picks: THREE.Object3D[] = [];
    model.root.traverse((o) => { if (o.userData.pick !== undefined) picks.push(o); });
    const parts = pieces.map((o, i): Part => {
      bounds.setFromObject(o);
      if (bounds.isEmpty()) bounds.set(o.position, o.position);
      // Low and wide is ground. A row of books up on a wall is not.
      const wide = Math.max(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z), flat = bounds.max.y - bounds.min.y < 0.45 && bounds.min.y < 1 && wide > 4;
      const kind: Part["kind"] = o.userData.first ? "whole" : o.userData.enter ?? (flat ? "ground" : "stands"), hinge = new THREE.Group();
      hinge.matrixAutoUpdate = false;
      hinge.add(o);
      model.root.add(hinge);
      bounds.getCenter(at);
      // What comes first grows from one point, or a window would float over its wall.
      if (o.userData.first) at.set(0, 0, 0); else if (kind === "whole") at.copy(o.position); else if (kind !== "grow") at.y = bounds.min.y;
      // A deep piece, such as a whole street, comes straight up. On a hinge its
      // front would swing through the air and then dip under the ground.
      const fold = kind === "stands" ? clamp((4 - bounds.max.z + bounds.min.z) / 1.5) : 0;
      at.z = mix(at.z, bounds.min.z, fold);
      return {
        o, hinge, kind, fold, still: false, foot: at.clone().sub(o.position),
        wait: o.userData.wait ?? (kind === "whole" || kind === "ground" ? 0 : 0.2 + 0.3 * ((xs[i] - low) / (high - low || 1))),
      };
    });
    h = { model, picks, parts, warm: false, shown: 0, p: settle(0), pick: 0, options: [], step: settle(0), light: daylight() };
    // Off the stage, a model costs nothing at all.
    held.set(key, h);
    return h;
  }

  /** A model that someone reached before it was ready, built between frames. */
  function reach(key: string) {
    const model = held.has(key) ? undefined : build(key, still ? Infinity : 5);
    return model ? hold(key, model) : held.get(key);
  }

  const seat = (h: Held, on: boolean) => { if (on !== (h.model.root.parent === scene)) { if (on) scene.add(h.model.root); else scene.remove(h.model.root); } };

  let key = "", goal = 0, pick = 0, frame = 0, last = 0, seen = true, time = 0;
  const ray = new THREE.Raycaster();
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const view: { eye: THREE.Vector3; at: THREE.Vector3; ready: boolean } = { eye: new THREE.Vector3(), at: new THREE.Vector3(), ready: false };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  /* From one model to the next, the camera glides from wherever it was. */
  const left = { eye: new THREE.Vector3(), at: new THREE.Vector3() };
  let glide = 1, gone = false;
  const pulled = { at: 0, to: 0, held: false };
  /** Turns c towards `to` by t, and brings it as near or as far. */
  function swing(from: THREE.Vector3, to: THREE.Vector3, t: number) {
    const length = mix(from.length(), to.length(), t);
    return from.normalize().lerp(to.normalize(), t).setLength(length);
  }

  /* The light follows the camera. It moves by whole dots of its shadow map, or
     the edges of every shadow would shimmer. */
  const across = new THREE.Vector3(), along = new THREE.Vector3(), beamed = new THREE.Vector3(), cast = new THREE.Vector3(), tint = new THREE.Color();
  const now = daylight();
  /** Moves the light towards what the model asks for. True when the shadows have to follow. */
  function light(at: THREE.Vector3, want: Light, k: number) {
    now.sun = mix(now.sun, want.sun, k); now.sky = mix(now.sky, want.sky, k); now.lamp.power = mix(now.lamp.power, want.lamp.power, k);
    sun.intensity = now.sun * SUN; sky.intensity = now.sky * SKY; lamp.intensity = now.lamp.power;
    sun.color.lerp(tint.set(want.warm), k); sky.color.lerp(tint.set(want.cool), k); lamp.color.lerp(tint.set(want.lamp.color), k);
    lamp.position.set(...want.lamp.at);
    want.from.forEach((v, i) => { now.from[i] = mix(now.from[i], v, k); });
    beamed.fromArray(now.from);
    across.crossVectors(UP, beamed).normalize(); along.crossVectors(beamed, across).normalize();
    const dot = REACH * 2 / sun.shadow.mapSize.x;
    c.set(at.x, 0, at.z);
    const x = c.dot(across), y = c.dot(along);
    c.addScaledVector(across, Math.round(x / dot) * dot - x).addScaledVector(along, Math.round(y / dot) * dot - y);
    sun.position.copy(c).add(beamed);
    sun.target.position.copy(c);
    sun.target.updateMatrixWorld();
    const moved = cast.distanceToSquared(sun.position) > 1e-8;
    cast.copy(sun.position);
    return moved;
  }

  const turned = new THREE.Matrix4(), foot = new THREE.Vector3();
  /** Puts a model where it should be. False when its shadows can stay as they are. */
  function pose(h: Held, dt = 0) {
    const s = clamp(h.shown);
    seat(h, s > 0.002);
    if (s <= 0.002) return false;
    let folding = false;
    for (const part of h.parts) {
      const { hinge, o, kind, fold } = part, t = clamp((s - part.wait) / 0.5);
      if (t === 1 && part.still) continue;
      folding = true;
      part.still = t === 1;
      hinge.visible = t > 0.001;
      if (t === 1) hinge.matrix.identity();
      else {
        // Ground unrolls, and pieces fold up along their back edge as in a pop-up book.
        const soft = smooth(t), up = kind === "stands" || kind === "rise" || kind === "grow" ? spring(t) : soft;
        const wide = kind === "ground" || kind === "grow" ? up : mix(kind === "whole" ? 0.7 : kind === "drop" ? 0.55 : 1 - 0.45 * fold, 1, soft);
        const tall = kind === "ground" ? smooth(clamp(t * 3)) : kind === "drop" ? wide : up;
        foot.copy(part.foot).add(o.position);
        hinge.matrix.makeTranslation(foot);
        if (fold) hinge.matrix.multiply(turned.makeRotationX(-1.15 * fold * (1 - up)));
        if (kind === "drop") hinge.matrix.multiply(turned.makeTranslation(0, (1 - t) ** 2 * 5, 0));
        hinge.matrix.multiply(turned.makeScale(Math.max(wide, 0.0001), Math.max(tall, 0.0001), Math.max(wide, 0.0001))).multiply(turned.makeTranslation(-foot.x, -foot.y, -foot.z));
      }
      hinge.matrixWorldNeedsUpdate = true;
    }
    Object.assign(h.light, DAY); h.light.from = [-9, 17, 11]; h.light.lamp.power = 0;
    const f: Frame = { p: h.p.at, time, dt, pick: h.pick, step: h.step.at, on: (i) => h.options[i]?.at ?? 0, light: h.light, mouse: { x: lean.x, y: lean.y } };
    const cast = h.model.update?.(f);
    return folding || (h.model.update !== undefined && cast !== false);
  }

  let playing: Held | undefined;
  /** Frames since the shadows were drawn, how many a slow device keeps them for, and whether they are behind. */
  let age = 0, keep = slowly ? 3 : 1, stale = false;
  function step(dt: number) {
    let moving = false, cast = false, alive = false;
    const near = (v: number, to: number, k: number) => {
      if (v === to) return to;
      moving = true;
      const next = still ? to : v + (to - v) * (1 - Math.exp(-dt * k));
      return Math.abs(to - next) < 0.0006 ? to : next;
    };
    const go = (g: Going, to: number, k: number) => {
      if (still) { g.at = to; g.speed = 0; } else if (chase(g, to, dt, k)) moving = true;
    };
    time += dt;
    const current = key ? reach(key) : undefined;
    if (current !== playing) {
      playing = current;
      if (current && !current.shown) { current.p = settle(goal); current.step = settle(pick); current.options = []; }
    }
    if (key && !current) moving = true;
    // Someone who scrolls fast reads the heading soon, so the model has to stand by then.
    const due = clamp(goal * 5), hurry = current ? 1 + 4 * clamp(due - current.shown) : 1;
    lean.x = near(lean.x, lean.tx, 3); lean.y = near(lean.y, lean.ty, 3);
    pulled.at = near(pulled.at, pulled.to, pulled.held ? 14 : 4);
    held.forEach((h) => {
      const on = h === current;
      const to = on ? 1 : 0;
      if (h.shown !== to) {
        // Leave quickly, then arrive. A model that rises in one piece waits for
        // an empty stage, or the old one would stand inside it.
        const room = h.parts.some((part) => part.kind === "whole") ? 0.12 : 0.4;
        const taken = on && [...held.values()].some((o) => o !== h && o.shown > room);
        if (!taken) h.shown = still ? to : clamp(h.shown + (on ? dt / 1.6 : -dt / 0.45) * hurry);
        moving = true;
      }
      if (on) {
        h.pick = pick;
        go(h.p, goal, 10);
        go(h.step, pick, 6.5);
        for (let i = 0; i < 8; i++) go(h.options[i] ??= settle(i === pick ? 1 : 0), i === pick ? 1 : 0, 7.5);
        if (h.model.alive) alive = true;
      }
      if (h.shown > 0 || h.model.root.parent) cast = pose(h, dt) || cast;
    });
    if (current) {
      const { at: p } = current.p, way = current.model.look?.(p);
      const [from, to] = way ? [way, way] : current.model.views;
      const t = p * p * (3 - 2 * p);
      const arrive = 1 + (1 - smooth(clamp(current.shown))) * 0.14;
      a.fromArray(from.at).lerp(b.fromArray(to.at), t);
      // Around the model, not through it: distance and direction on their own.
      swing(c.fromArray(from.eye).sub(b.fromArray(from.at)), b.fromArray(to.eye).sub(foot.fromArray(to.at)), t);
      c.multiplyScalar(arrive * 1.1);
      if (glide < 1) {
        glide = still ? 1 : Math.min(1, glide + dt / GLIDE);
        moving = true;
        const k = ease(glide);
        b.copy(c);
        swing(c.copy(left.eye).sub(left.at), b, k);
        a.lerpVectors(left.at, a, k);
      }
      view.eye.copy(c).add(a); view.at.copy(a);
      camera.position.copy(c).applyAxisAngle(UP, lean.x * 0.09 + pulled.at).add(a);
      camera.position.y += lean.y * 0.6;
      camera.lookAt(view.at);
      const turning = light(view.at, current.light, still || !view.ready ? 1 : 1 - Math.exp(-dt * 5));
      // A model that only stirs keeps each shadow for two frames.
      age++;
      stale ||= turning || cast;
      if (still || !view.ready || (stale && (age >= (moving || turning ? keep : keep * 2) || !(moving || alive)))) {
        renderer.shadowMap.needsUpdate = true;
        age = 0;
        stale = false;
      }
      view.ready = true;
    }
    busy = moving;
    return moving || alive;
  }

  /* On a slow device, draw fewer pixels instead of fewer frames. */
  let slow = 0, pace = 16, before = Infinity, ceiling = slowly ? 0.75 : Infinity, settled = false, area = { width: 0, height: 0 };
  function coarse() {
    if (sun.shadow.mapSize.x <= 1024) return;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    renderer.shadowMap.needsUpdate = true;
  }
  function sharpen(ratio: number) {
    ceiling = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(area.width, area.height, false);
  }
  function relax(ms: number) {
    if (settled) return;
    // One long frame is a hiccup. A run of them is a slow device, and very long
    // ones say so sooner.
    slow = ms > (slowly ? 80 : 26) ? slow + (ms > 100 ? 4 : 1) : Math.max(0, slow - 2);
    pace += (Math.min(ms, 100) - pace) * 0.2;
    if (slow < 14) return;
    slow = 0;
    const sharp = renderer.getPixelRatio();
    // Phones that save power hold 30 frames a second whatever is drawn. A slower
    // one spends its time on shapes, and the shadows draw every shape again.
    if (pace > before * 0.85) { settled = true; if (pace > 40) keep = 3; sharpen(sharp / 0.75); return; }
    if (sharp <= 0.64) { settled = true; keep = 3; return; }
    before = pace;
    coarse();
    sharpen(sharp * 0.75);
  }

  /** Something moves faster than a model does by itself, and when someone last did anything. */
  let busy = true, stirred = performance.now();
  function loop(now: number) {
    frame = 0;
    const gap = busy ? 0 : slowly ? 60 : now - stirred > AWAY ? REST : STIR;
    if (last && now - last < gap) return wake();
    if (last && gap <= STIR) relax(now - last);
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016;
    last = now;
    const moving = step(dt);
    renderer.render(scene, camera);
    if (moving && seen) wake(); else last = 0;
  }
  function wake() { if (!frame && !still && seen) frame = requestAnimationFrame(loop); }
  /** Someone did something, so the next frame doesn't wait. */
  function stir() { stirred = performance.now(); busy = true; wake(); }

  /* The first time a model is drawn, the browser compiles its materials and
     sends its shapes to the graphics card. Doing that ahead of time, on a
     single pixel, keeps it out of the way of a scroll. */
  function dot() {
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
  }
  const moment = () => new Promise((r) => setTimeout(r, 16));
  async function warm(k: string) {
    // A little at a time, with a moment for the page in between.
    while (!held.has(k)) {
      const model = build(k, 4);
      if (model) hold(k, model);
      await moment();
      if (gone) return;
    }
    const h = hold(k);
    if (h.warm) return;
    h.warm = true;
    await moment();
    if (gone) return;
    renderer.compile(h.model.root, camera, scene);
    if (!primed) renderer.compile(kinds, camera, scene);
    while (!gone && renderer.info.programs?.some((program) => !(program as Compiled).isReady())) await moment();
    if (!primed) {
      primed = true;
      // One kind at a time, so the page never waits long.
      for (const kind of kinds.children) {
        if (gone || view.ready) break;
        kinds.visible = true;
        kinds.children.forEach((o) => { o.visible = o === kind; });
        dot();
        kinds.visible = false;
        await moment();
      }
    }
    if (gone || h.shown > 0) return;
    held.forEach((o) => seat(o, o === h));
    h.parts.forEach((part) => { part.hinge.visible = true; part.hinge.matrix.identity(); part.still = false; });
    // What is on its way out stays in the same place while this one gets ready.
    const was = { at: camera.position.clone(), turn: camera.quaternion.clone() };
    const [start] = h.model.look ? [h.model.look(0)] : h.model.views;
    camera.position.fromArray(start.eye);
    camera.lookAt(c.fromArray(start.at));
    dot();
    camera.position.copy(was.at); camera.quaternion.copy(was.turn);
    held.forEach((o) => pose(o));
    if (!view.ready) { renderer.clear(); return; }
    step(0);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  let queue: string[] = [], waiting = false, touched = 0, since = 0;
  function prepare() {
    queue = queue.filter((k) => !held.get(k)?.warm);
    if (waiting || gone || !queue.length) return;
    waiting = true;
    since ||= performance.now();
    setTimeout(() => whenIdle(() => {
      waiting = false;
      if (gone || !queue.length) return;
      // Not while a model is arriving. Someone who never stops scrolling still
      // gets the next one before they reach it.
      const now = performance.now(), arriving = seen && key && (held.get(key)?.shown ?? 1) < 1;
      if (arriving || (now - touched < 250 && now - since < 700)) return prepare();
      since = 0;
      void warm(queue[0]).then(prepare);
    }), 120);
  }

  return {
    /** The square of the canvas that the model should fill. */
    resize(width: number, height: number, place: Place, ratio = Math.min(devicePixelRatio, 2)) {
      area = { width, height };
      renderer.setPixelRatio(Math.min(ratio, ceiling, Math.sqrt(MOST_PIXELS / (width * height || 1))));
      // A model this small can't show more shadow than this.
      if (!still && place.size * ratio < 900) coarse();
      renderer.setSize(width, height, false);
      camera.aspect = 1;
      camera.setViewOffset(place.size, place.size, -place.left, -place.top, width, height);
      if (view.ready) { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); }
      wake();
    },
    show(next: string, progress: number, option: number) {
      if (next === key && progress === goal && option === pick) return;
      touched = performance.now();
      if (next !== key && key && view.ready) { left.eye.copy(view.eye); left.at.copy(view.at); glide = 0; }
      key = next; goal = progress; pick = option;
      stir();
    },
    warm,
    /** Gets models ready one at a time while the reader is still, the first ones first. */
    prepare(keys: string[]) { queue = keys; prepare(); },
    lean(x: number, y: number) { lean.tx = x; lean.ty = y; stir(); },
    /** Turns the model by hand. It swings back when let go. */
    pull(by: number | null) { pulled.held = by !== null; pulled.to = by === null ? 0 : 0.7 * Math.tanh(by / 0.7); stir(); },
    /** For a model that is moved by hand from outside. */
    stir,
    watch(on: boolean) { seen = on; if (on) wake(); },
    /** Which piece is under a point on the canvas, by the `pick` in its userData. */
    hit(x: number, y: number) {
      if (!key) return undefined;
      ray.setFromCamera(new THREE.Vector2((x / area.width) * 2 - 1, 1 - (y / area.height) * 2), camera);
      for (let o: THREE.Object3D | null = ray.intersectObjects(held.get(key)?.picks ?? [])[0]?.object ?? null; o; o = o.parent)
        if (o.userData.pick !== undefined) return o.userData.pick as number;
      return undefined;
    },
    /** One finished picture, for the still versions. */
    shoot(k: string, progress: number, option: number, from?: View) {
      held.forEach((h) => { h.shown = 0; });
      key = k; goal = progress; pick = option;
      const h = hold(k);
      h.options = [];
      const views = h.model.views;
      if (from) h.model.views = [from, from];
      step(0);
      renderer.render(scene, camera);
      h.model.views = views;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      [kinds, ...[...held.values()].map((h) => h.model.root)].forEach((root) => root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat()) {
          if (x && "map" in x && x.map) (x.map as THREE.Texture).dispose();
          // Shared colours outlive the page and would keep this renderer alive.
          x?.dispose();
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      }));
      renderer.dispose();
      // Browsers allow about 16 drawings at once, so give this one back.
      if (!renderer.domElement.isConnected && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
