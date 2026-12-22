import * as THREE from "three";
import { clamp, mix, type Frame, type Model, type Models, type View } from "./kit";

export type Place = { left: number; top: number; size: number };
type Held = { model: Model; parts: { o: THREE.Object3D; scale: THREE.Vector3; wait: number }[]; shown: number; p: number; options: number[]; step: number };

const FOV = 26;
const smooth = (t: number) => 1 - (1 - t) ** 3;

/** Draws one model at a time on a clear canvas, so it stands on the page's own
    colour. Nothing is drawn while nothing moves. */
export function createStage(canvas: HTMLCanvasElement, models: Models, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", preserveDrawingBuffer: still });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160);
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9b98d", 1.75));
  const sun = new THREE.DirectionalLight("#fff4de", 2.5);
  sun.position.set(-9, 17, 11);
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

  const held = new Map<string, Held>();
  function hold(key: string) {
    let h = held.get(key);
    if (h) return h;
    const model = models[key]();
    const xs = model.root.children.map((o) => o.position.x + o.position.z * 0.4);
    const [low, high] = [Math.min(...xs), Math.max(...xs)];
    h = {
      model, shown: 0, p: 0, options: [], step: 0,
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
  const a = new THREE.Vector3(), b = new THREE.Vector3();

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
    let moving = false;
    const near = (v: number, to: number, k: number) => {
      const next = still ? to : v + (to - v) * (1 - Math.exp(-dt * k));
      if (Math.abs(to - next) < 0.0006) return to;
      moving = true;
      return next;
    };
    time += dt;
    const current = key ? hold(key) : undefined;
    held.forEach((h) => {
      const on = h === current;
      const to = on ? 1 : 0;
      if (h.shown !== to) {
        // Leave quickly, then arrive.
        const clear = on && [...held.values()].some((o) => o !== h && o.shown > 0.35);
        if (!clear) h.shown = still ? to : clamp(h.shown + (on ? dt / 1.5 : -dt / 0.45));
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
    lean.x = near(lean.x, lean.tx, 3); lean.y = near(lean.y, lean.ty, 3);
    if (current) {
      const way = current.model.look?.(current.p);
      const [from, to] = way ? [way, way] : current.model.views;
      const t = current.p * current.p * (3 - 2 * current.p);
      a.fromArray(from.eye).lerp(b.fromArray(to.eye), t);
      const arrive = 1 + (1 - smooth(clamp(current.shown))) * 0.14;
      b.fromArray(from.at).lerp(new THREE.Vector3(...to.at), t);
      a.sub(b).multiplyScalar(arrive * 1.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), lean.x * 0.07).add(b);
      a.y += lean.y * 0.5;
      view.eye.copy(a); view.at.copy(b); view.ready = true;
      camera.position.copy(view.eye);
      camera.lookAt(view.at);
      sun.position.set(view.at.x - 9, 17, view.at.z + 11);
      sun.target.position.set(view.at.x, 0, view.at.z);
      sun.target.updateMatrixWorld();
    }
    return moving;
  }

  /* On a slow device, draw fewer pixels instead of fewer frames. */
  let pace = 16, sharp = 1, area = { width: 0, height: 0 };
  function relax(ms: number) {
    pace += (Math.min(ms, 100) - pace) * 0.08;
    if (pace < 30 || sharp <= 0.75) return;
    sharp = Math.max(0.75, sharp * 0.75); pace = 16;
    renderer.setPixelRatio(sharp);
    renderer.setSize(area.width, area.height, false);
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
  function wake() { if (!frame && !still) frame = requestAnimationFrame(loop); }

  return {
    /** The square of the canvas that the model should fill. */
    resize(width: number, height: number, place: Place, ratio = Math.min(devicePixelRatio, 2)) {
      sharp = pace === 16 || !area.width ? ratio : Math.min(ratio, sharp);
      area = { width, height };
      renderer.setPixelRatio(sharp);
      renderer.setSize(width, height, false);
      camera.aspect = 1;
      camera.setViewOffset(place.size, place.size, -place.left, -place.top, width, height);
      if (view.ready) renderer.render(scene, camera);
      wake();
    },
    show(next: string, progress: number, option: number) {
      if (next === key && progress === goal && option === pick) return;
      if (next !== key) { const h = hold(next); if (h.shown === 0) { h.p = progress; h.step = option; h.options = []; } }
      key = next; goal = progress; pick = option;
      wake();
    },
    ready: (k: string) => { hold(k); },
    lean(x: number, y: number) { lean.tx = x; lean.ty = y; wake(); },
    watch(on: boolean) { seen = on; if (on) wake(); },
    /** Which piece is under a point on the canvas, by the `pick` in its userData. */
    hit(x: number, y: number) {
      if (!key) return undefined;
      ray.setFromCamera(new THREE.Vector2((x / area.width) * 2 - 1, 1 - (y / area.height) * 2), camera);
      for (let o: THREE.Object3D | null = ray.intersectObject(hold(key).model.root)[0]?.object ?? null; o; o = o.parent)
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
      cancelAnimationFrame(frame);
      held.forEach(({ model }) => model.root.traverse((o) => {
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
