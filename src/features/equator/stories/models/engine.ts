import * as THREE from "three";
import { clamp, ease, mix, paint, type Frame, type Model, type Models, type View } from "./kit";

export type Place = { left: number; top: number; size: number };
type Held = { model: Model; warm: boolean; picks: THREE.Object3D[]; parts: { o: THREE.Object3D; scale: THREE.Vector3; wait: number }[]; shown: number; p: number; options: number[]; step: number };

/** Missing from the types. */
type Compiled = THREE.WebGLProgram & { isReady: () => boolean };

const FOV = 26;
/** Seconds the camera takes from one model to the next. */
const GLIDE = 1;
const smooth = (t: number) => 1 - (1 - t) ** 3;
const UP = new THREE.Vector3(0, 1, 0);
const SUN = new THREE.Vector3(-9, 17, 11);
/** Runs a job once the browser has a moment. Safari has no idle callback. */
const whenIdle = (job: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(job, { timeout: 1500 }) : setTimeout(job, 60));

/** One speck of each kind of surface the models use. Drawing these first means
    that no later model has to stop and compile its own. */
function specks() {
  const shape = new THREE.BoxGeometry(0.01, 0.01, 0.01);
  const map = new THREE.CanvasTexture(document.createElement("canvas"));
  map.colorSpace = THREE.SRGBColorSpace;
  const all: THREE.Mesh[] = [{}, { map }, { side: THREE.DoubleSide }, { transparent: true }].map((kind) => new THREE.Mesh(shape, paint("#ffffff", kind)));
  const [same, tinted] = [0, 1].map(() => new THREE.InstancedMesh(shape, paint("#ffffff"), 1));
  tinted.setColorAt(0, new THREE.Color());
  all.push(same, tinted);
  all.forEach((o) => { o.castShadow = true; o.frustumCulled = false; });
  return new THREE.Group().add(...all);
}

/** Draws one model at a time on a clear canvas, so it stands on the page's own
    colour. Nothing is drawn while nothing moves. */
export function createStage(canvas: HTMLCanvasElement, models: Models, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", preserveDrawingBuffer: still });
  renderer.setClearColor(0, 0);
  // Asking for errors makes the page wait for the graphics card.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160);
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9b98d", 1.75));
  const sun = new THREE.DirectionalLight("#fff4de", 2.5);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ color: "#04182a", opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const kinds = specks();
  let primed = false;
  kinds.visible = false;
  scene.add(kinds);

  const held = new Map<string, Held>();
  function hold(key: string) {
    let h = held.get(key);
    if (h) return h;
    const model = models[key]();
    const xs = model.root.children.map((o) => o.position.x + o.position.z * 0.4);
    const [low, high] = [Math.min(...xs), Math.max(...xs)];
    const picks: THREE.Object3D[] = [];
    model.root.traverse((o) => { if (o.userData.pick !== undefined) picks.push(o); });
    h = {
      model, picks, warm: false, shown: 0, p: 0, options: [], step: 0,
      parts: model.root.children.map((o, i) => ({ o, scale: o.scale.clone(), wait: o.userData.first ? 0 : 0.1 + 0.4 * ((xs[i] - low) / (high - low || 1)) })),
    };
    model.root.visible = false;
    scene.add(model.root);
    held.set(key, h);
    return h;
  }

  let key = "", goal = 0, pick = 0, frame = 0, last = 0, seen = true, time = 0;
  const ray = new THREE.Raycaster();
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const view: { eye: THREE.Vector3; at: THREE.Vector3; ready: boolean } = { eye: new THREE.Vector3(), at: new THREE.Vector3(), ready: false };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  /* From one model to the next, the camera glides from wherever it was. */
  const left = { eye: new THREE.Vector3(), at: new THREE.Vector3() };
  let glide = 1, gone = false;

  /* The light follows the camera. It moves by whole dots of its shadow map, or
     the edges of every shadow would shimmer. */
  const across = new THREE.Vector3().crossVectors(UP, SUN).normalize(), along = new THREE.Vector3().crossVectors(SUN, across).normalize();
  function light(at: THREE.Vector3) {
    const dot = 26 / sun.shadow.mapSize.x;
    c.set(at.x, 0, at.z);
    const x = c.dot(across), y = c.dot(along);
    c.addScaledVector(across, Math.round(x / dot) * dot - x).addScaledVector(along, Math.round(y / dot) * dot - y);
    sun.target.position.copy(c);
    sun.position.copy(c).add(SUN);
    sun.target.updateMatrixWorld();
  }

  function pose(h: Held) {
    const s = clamp(h.shown);
    h.model.root.visible = s > 0.002;
    if (!h.model.root.visible) return;
    for (const part of h.parts) {
      const t = smooth(clamp((s - part.wait) / 0.5));
      // Pieces fold up out of the ground, as in a pop-up book.
      part.o.scale.set(part.scale.x * mix(0.7, 1, t), part.scale.y * Math.max(t, 0.0001), part.scale.z * mix(0.7, 1, t));
      part.o.visible = t > 0.001;
    }
    const f: Frame = { p: h.p, time, pick, step: h.step, on: (i) => h.options[i] ?? 0 };
    h.model.update?.(f);
  }

  function step(dt: number) {
    let moving = false, recast = still || !view.ready;
    const near = (v: number, to: number, k: number) => {
      if (v === to) return to;
      const next = still ? to : v + (to - v) * (1 - Math.exp(-dt * k));
      moving = true;
      return Math.abs(to - next) < 0.0006 ? to : next;
    };
    time += dt;
    const current = key ? hold(key) : undefined;
    held.forEach((h) => {
      const on = h === current;
      const to = on ? 1 : 0;
      if (h.shown !== to) {
        // Leave quickly, then arrive. A model that rises in one piece waits for
        // an empty stage, or the old one would stand inside it.
        const room = h.parts.some((part) => !part.wait) ? 0.12 : 0.4;
        const taken = on && [...held.values()].some((o) => o !== h && o.shown > room);
        if (!taken) h.shown = still ? to : clamp(h.shown + (on ? dt / 1.5 : -dt / 0.45));
        moving = true;
      }
      if (on) {
        h.p = near(h.p, goal, 5);
        h.step = near(h.step, pick, 3.2);
        for (let i = 0; i < 8; i++) h.options[i] = near(h.options[i] ?? (i === pick ? 1 : 0), i === pick ? 1 : 0, 3.6);
        if (h.model.alive) moving = true;
      }
      pose(h);
    });
    // Leaning only turns the camera, so the shadows stay as they are.
    recast ||= moving || glide < 1;
    lean.x = near(lean.x, lean.tx, 3); lean.y = near(lean.y, lean.ty, 3);
    if (current) {
      const way = current.model.look?.(current.p);
      const [from, to] = way ? [way, way] : current.model.views;
      const t = current.p * current.p * (3 - 2 * current.p);
      a.fromArray(from.eye).lerp(b.fromArray(to.eye), t);
      const arrive = 1 + (1 - smooth(clamp(current.shown))) * 0.14;
      b.fromArray(from.at).lerp(c.fromArray(to.at), t);
      a.sub(b).multiplyScalar(arrive * 1.1);
      if (glide < 1) {
        glide = still ? 1 : Math.min(1, glide + dt / GLIDE);
        moving = true;
        // Around the model, not through it: distance and direction on their own.
        const k = ease(glide), far = mix(left.eye.distanceTo(left.at), a.length(), k);
        c.copy(left.eye).sub(left.at).normalize();
        a.normalize().lerpVectors(c, a, k).setLength(far);
        b.lerpVectors(left.at, b, k);
      }
      view.eye.copy(a).add(b); view.at.copy(b); view.ready = true;
      camera.position.copy(a).applyAxisAngle(UP, lean.x * 0.07).add(b);
      camera.position.y += lean.y * 0.5;
      camera.lookAt(view.at);
      light(view.at);
    }
    if (recast) renderer.shadowMap.needsUpdate = true;
    return moving;
  }

  /* On a slow device, draw fewer pixels instead of fewer frames. */
  let slow = 0, pace = 16, before = Infinity, ceiling = Infinity, settled = false, area = { width: 0, height: 0 };
  function sharpen(ratio: number) {
    ceiling = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(area.width, area.height, false);
  }
  function relax(ms: number) {
    if (settled) return;
    // One long frame is a hiccup. A run of them is a slow device.
    slow = ms > 26 ? slow + 1 : Math.max(0, slow - 2);
    pace += (Math.min(ms, 100) - pace) * 0.2;
    if (slow < 14) return;
    slow = 0;
    const sharp = renderer.getPixelRatio();
    // Phones that save power hold 30 frames a second whatever is drawn.
    if (pace > before * 0.85) { settled = true; sharpen(sharp / 0.75); return; }
    if (sharp <= 0.75) { settled = true; return; }
    before = pace;
    if (sun.shadow.mapSize.x > 1024) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      renderer.shadowMap.needsUpdate = true;
    }
    sharpen(sharp * 0.75);
  }

  function loop(now: number) {
    frame = 0;
    if (last) relax(now - last);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    const moving = step(dt);
    renderer.render(scene, camera);
    if (moving && seen) wake(); else last = 0;
  }
  function wake() { if (!frame && !still && seen) frame = requestAnimationFrame(loop); }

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
    const h = hold(k);
    if (h.warm) return;
    h.warm = true;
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
    held.forEach((o) => { o.model.root.visible = o === h; });
    h.parts.forEach(({ o }) => { o.visible = true; });
    const [start] = h.model.look ? [h.model.look(0)] : h.model.views;
    camera.position.fromArray(start.eye);
    camera.lookAt(c.fromArray(start.at));
    dot();
    held.forEach(pose);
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
      const now = performance.now(), arriving = seen && key && held.get(key)!.shown < 1;
      if (arriving || (now - touched < 250 && now - since < 700)) return prepare();
      since = 0;
      void warm(queue[0]).then(prepare);
    }), 120);
  }

  return {
    /** The square of the canvas that the model should fill. */
    resize(width: number, height: number, place: Place, ratio = Math.min(devicePixelRatio, 2)) {
      area = { width, height };
      renderer.setPixelRatio(Math.min(ratio, ceiling));
      renderer.setSize(width, height, false);
      camera.aspect = 1;
      camera.setViewOffset(place.size, place.size, -place.left, -place.top, width, height);
      if (view.ready) { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); }
      wake();
    },
    show(next: string, progress: number, option: number) {
      if (next === key && progress === goal && option === pick) return;
      touched = performance.now();
      if (next !== key) {
        const h = hold(next);
        if (h.shown === 0) { h.p = progress; h.step = option; h.options = []; }
        if (key && view.ready) { left.eye.copy(view.eye); left.at.copy(view.at); glide = 0; }
      }
      key = next; goal = progress; pick = option;
      wake();
    },
    warm,
    /** Gets models ready one at a time while the reader is still, the first ones first. */
    prepare(keys: string[]) { queue = keys; prepare(); },
    lean(x: number, y: number) { lean.tx = x; lean.ty = y; wake(); },
    watch(on: boolean) { seen = on; if (on) wake(); },
    /** Which piece is under a point on the canvas, by the `pick` in its userData. */
    hit(x: number, y: number) {
      if (!key) return undefined;
      ray.setFromCamera(new THREE.Vector2((x / area.width) * 2 - 1, 1 - (y / area.height) * 2), camera);
      for (let o: THREE.Object3D | null = ray.intersectObjects(hold(key).picks)[0]?.object ?? null; o; o = o.parent)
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
      if (!renderer.domElement.isConnected) renderer.forceContextLoss();
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
