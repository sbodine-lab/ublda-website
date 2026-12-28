// Draws the room at the end of every page. EndScene.tsx loads this once a reader
// gets near, and shows a still until the first frame is ready.
import { bring } from "../../../lib/insist";
import { gallery } from "../art";
import { addressOf, LIGHT, lighter } from "../lighter";
import { bandsNeeded, inParts, stopwatch } from "../parts";
import { between, type Light, mix } from "../sky/light";
import { wanted } from "../sky/overhead";
import { plates } from "../sky/plates";
import type { Sun } from "../sky/sun";
import { shootingStars, stillness } from "../sky/stillness";
import { awaitingWeather, type Sky } from "../sky/useSky";
import { inStrips, modern } from "../strips";
import { drawingOn, goPlain } from "../webgl";
import { roomLight, townOf } from "./endLight";
import { FRAGMENT, PACK, VERTEX } from "./endShader";
import { CITY, CITY_UPRIGHT, END, LEDGE, LEDGE_UPRIGHT, ROOM, ROOM_SCALE, ROOM_SCALE_UPRIGHT, ROOM_UPRIGHT, UPRIGHT, type View, viewOf } from "./endView";
import { covered, isPinned, leanOf } from "./lean";
import { mist } from "./mist";

const FRAME = 1000 / 30;
// Every pixel of a large sharp screen where there is a strong processor.
const MOST_PIXELS = navigator.hardwareConcurrency >= 8 ? 5_200_000 : 2_600_000;
/** How far the room moves in front of the town, in flat units. */
const SWAY = 0.03;

export type State = {
  /** Motion is paused or turned down: draw one picture of this sky and stop. */
  held: boolean;
  sky: Sky;
};

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const part = gl.createShader(type)!;
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }
  gl.linkProgram(program);
  return program;
}

/** Opened upside down where that can be trusted. Its strips turn back (see strips.ts). */
const TURNED = modern();
const PLAIN: ImageBitmapOptions = { premultiplyAlpha: "none", colorSpaceConversion: "none", ...(TURNED && { imageOrientation: "flipY" }) };
const nextFrame = () => new Promise(requestAnimationFrame);

type Options = {
  /** Seconds that have already passed in the picture. */
  clock?: number;
  /** Called when the camera stays at rest, so lean.ts moves the picture. `drawn` is false when the still is back. */
  settled?: (drawn: boolean) => void;
};

/** Starts drawing in the canvas. Returns undefined where the still is better. */
export function startScene(el: HTMLCanvasElement, state: () => State, { clock = 0, settled }: Options = {}) {
  // Without WebGL the still stays.
  const { gl, gently } = drawingOn(el);
  if (!gl || gl.isContextLost()) return;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const packer = link(gl, VERTEX, PACK);
  const program = link(gl, VERTEX, FRAGMENT);
  // Compiling happens in the background where the browser allows it.
  const compiled = (it: WebGLProgram) => !parallel || !!gl.getProgramParameter(it, parallel.COMPLETION_STATUS_KHR);
  const footer = el.closest("footer")!;
  const card = footer.querySelector<HTMLElement>(".club-directory")!;
  const words = footer.querySelector<HTMLElement>(".club-invite")!; // Its first line changes from page to page.
  const upright = matchMedia(UPRIGHT);

  const leaving = new AbortController();
  let gone = false;
  let request = 0;
  let ready = false;
  let live = false; // The drawing covers the still.
  let visible = true;
  let last = 0;
  let slow = 0;
  let parts: ReturnType<typeof inParts> | undefined; // On a device that needs several frames for a picture.
  let resting = false; // The camera stays at rest and the page moves the picture (lean.ts).
  let tired = false; // Too slow even for that, so one picture of each new sky. In both rain and snow fall in Falls.tsx.
  const watch = stopwatch(gl);
  let halted = false;
  let drift = 32 + clock * 1.6;
  let risen = -1;
  let sharp = 1;
  let pinned = false; // The picture stays while the card slides over it.
  let round = 0; // The card's corners.
  let light: Light | undefined;
  let sun: Sun | undefined;
  let lit: Sky | undefined;
  // The still waits a moment for the weather, so rain or snow is there from the
  // start and doesn't arrive over a clear sky.
  const patience = performance.now() + 1200;
  const holding = () => tired || state().held;
  const idle = stillness();
  const falling = shootingStars();
  let glass: ReturnType<typeof mist> | undefined;
  let view: View | undefined;
  const pointer = { x: 0, y: 0, midX: 0, midY: 0, toX: 0, toY: 0 };

  // ------------------------------------------------------------- uniforms

  const places = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, ...value: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const at = places.get(name)!;
    if (value.length === 1) gl.uniform1f(at, value[0]);
    else if (value.length === 2) gl.uniform2f(at, value[0], value[1]);
    else if (value.length === 3) gl.uniform3f(at, value[0], value[1], value[2]);
    else gl.uniform4f(at, value[0], value[1], value[2], value[3]);
  };

  // ------------------------------------------------------------- pictures

  // The clouds are shared with the opening of the home page. Their helper works
  // in unit 0 and hangs them in units 1 and 2. Ours follow, then those being packed.
  const art = gallery(gl, program);
  // The full pictures, or light copies where those do as well or the line is slow.
  let folder = "";
  const clouds = plates(art, (file) => folder + file);
  const UNITS = ["uRoomDay", "uRoomLamps", "uRoomMasks", "uCityDay", "uCityNight", "uCityMasks", "uTrail", "uLedge"];
  const [WORK, OURS, PACKING] = [0, 3, 3 + UNITS.length];
  const [CITIES, TRAIL, SNOW] = [3, 6, 7]; // Where in UNITS these start.
  const at = (unit: number) => gl.activeTexture(gl.TEXTURE0 + unit);
  const hung: (WebGLTexture | undefined)[] = [];
  const all = new Set<WebGLTexture>();
  // Which pictures of the room, the town and the snow on the sill are loaded.
  const loaded = { room: "", town: "", ledge: "" };
  const texture = (mips: boolean) => {
    const made = gl.createTexture();
    all.add(made);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  const drop = (it: WebGLTexture) => {
    all.delete(it);
    gl.deleteTexture(it);
  };
  const hang = (from: number, made: WebGLTexture[]) =>
    made.forEach((it, i) => {
      if (hung[from + i]) drop(hung[from + i]!);
      hung[from + i] = it;
      at(OURS + from + i);
      gl.bindTexture(gl.TEXTURE_2D, it);
    });
  /** Puts the trail in the mist into its texture. */
  const refill = (from: TexImageSource) => {
    at(OURS + TRAIL);
    hung[TRAIL] ??= texture(false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from);
  };
  const picture = async (name: string) => createImageBitmap(await bring(await addressOf(folder + END + name), leaving.signal), PLAIN);
  const upload = async (image: ImageBitmap, mips: boolean, part?: number[]) => {
    at(WORK);
    const made = texture(mips);
    const strips = inStrips(gl, made, image, { mips, part, turned: TURNED });
    do {
      await nextFrame();
      if (gone) throw new Error("The reader has left.");
    } while (strips.fill() !== "full");
    return made;
  };
  const loadPhoto = async (name: string) => {
    const image = await picture(name);
    try {
      return await upload(image, true);
    } finally {
      image.close();
    }
  };
  const choose = () => {
    const tall = el.clientHeight, turned = upright.matches;
    const dots = (tall * Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (el.clientWidth * tall || 1)))) / (2 * viewOf(el.clientWidth / tall || 1, turned).h);
    folder = lighter(dots / (turned ? ROOM_SCALE_UPRIGHT : ROOM_SCALE), LIGHT.end[turned ? "upright" : "wide"], `${END}room${turned ? "-upright" : ""}-day`) ? "light/" : "";
  };
  /** Loads a picture of four gray tiles and joins them in one texture. The whole
      can be larger than a phone's graphics take. */
  const loadMasks = async (name: string) => {
    const whole = await picture(name);
    const [w, h] = [whole.width / 2, whole.height / 2];
    const tiles: WebGLTexture[] = [];
    try {
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]])
        tiles.push(await upload(whole, false, [x, y, w, h]));
    } finally {
      whole.close();
    }
    do await nextFrame();
    while (!gone && !compiled(packer));
    if (gone) throw new Error("The reader has left.");
    at(WORK);
    const made = texture(true);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
    gl.useProgram(packer);
    gl.uniform1iv(gl.getUniformLocation(packer, "uTile"), tiles.map((_, i) => PACKING + i));
    tiles.forEach((tile, i) => {
      at(PACKING + i);
      gl.bindTexture(gl.TEXTURE_2D, tile);
    });
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
    tiles.forEach(drop);
    at(WORK);
    gl.generateMipmap(gl.TEXTURE_2D);
    return made;
  };
  /** The day, the lamps or the night, and the masks of the room or the town. */
  const load = async (name: string, second: string) => [
    await loadPhoto(`${name}-day`),
    await loadPhoto(`${name}-${second}`),
    await loadMasks(`${name}-masks`),
  ];
  const outside = () => townOf(state().sky.light, wanted());
  /** Upright windows get by with the middle of a picture, but the whole one does too. */
  const fits = (has: string, name: string) => has === name || (upright.matches && has === `${name}-upright`);
  const lacking = () => ({
    room: !fits(loaded.room, "room"),
    town: !fits(loaded.town, `city-${outside().town}`),
    ledge: state().sky.light.settled > 0 && !fits(loaded.ledge, "ledge"),
  });
  const short = () => Object.values(lacking()).some(Boolean);
  // The pictures for this window and this season. Asks again only when a
  // different one is needed.
  let loading = false;
  let missing = false;
  const gather = async () => {
    if (loading || missing) return;
    loading = true;
    choose();
    try {
      const need = lacking();
      const part = upright.matches ? "-upright" : "";
      const town = `city-${outside().town}${part}`;
      if (need.room) {
        hang(0, await load(`room${part}`, "lamps"));
        loaded.room = `room${part}`;
      }
      if (need.town) {
        hang(CITIES, await load(town, "night"));
        loaded.town = town;
      }
      if (need.ledge) {
        hang(SNOW, [await loadMasks(`ledge${part}-masks`)]);
        loaded.ledge = `ledge${part}`;
      }
      loading = false;
      run();
    } catch {
      missing = true; // What is on the screen stays.
      if (!gone && !live) giveUp();
    }
  };

  // ------------------------------------------------------------- drawing

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = el;
    sharp = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (w * h || 1)));
    parts?.drop();
    const [wide, tall] = [Math.max(1, Math.round(w * sharp)), Math.max(1, Math.round(h * sharp))];
    if (el.width !== wide || el.height !== tall) [el.width, el.height] = [wide, tall];
    round = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  };
  const scene = el.parentElement!;
  /** How much of the picture the card covers, as far as the camera has to know. */
  const cover = () => {
    const over = covered(scene, pinned);
    return resting ? { ...over, now: 0, leaning: over.now } : { ...over, leaning: 0 };
  };
  const rest = () => {
    resting = true;
    settled?.(true);
  };
  /** Answers whether the sky changed. */
  const settle = (step: number) => {
    const { sky } = state();
    const held = holding();
    const change = clouds.turn(sky.hour, sky.light.cover, held ? undefined : step);
    for (const [name, value] of Object.entries(change ?? {})) {
      if (typeof value === "number") set(name, value);
      else gl.uniform3fv(gl.getUniformLocation(program, name), value);
    }
    if (light === sky.light && lit === sky && !change) return false;
    // After hours in the background the sky has moved on, so it is simply there.
    const near = lit && Math.abs(lit.sun.height - sky.sun.height) < 4;
    const k = light && !held && near ? 1 - Math.exp(-step * 1.1) : 1;
    light = light && k < 1 ? between(light, sky.light, k) : sky.light;
    // The sun goes with it, or its light in the room would jump every minute.
    sun = sun && light !== sky.light ? { height: mix(sun.height, sky.sun.height, k), bearing: mix(sun.bearing, sky.sun.bearing, k) } : sky.sun;
    lit = sky;
    for (const [key, value] of [...Object.entries(light), ...Object.entries(roomLight(light, sun, sky.moon))]) {
      const name = key[0] === "u" ? key : "u" + key[0].toUpperCase() + key.slice(1);
      if (typeof value === "number") set(name, value);
      else set(name, ...value);
    }
    set("uCover", clouds.within(light.cover));
    set("uInk", sky.bright ? 1 : 0);
    set("uTurned", outside().turned);
    return true;
  };
  /** Sets everything the drawing needs to know for a picture of this share of the canvas. */
  const pose = (step: number, { box, over, now, most, leaning } = cover(), share = 1) => {
    gl.useProgram(program);
    const [tall, dots] = [Math.round(el.height * share), sharp * share];
    risen = risen < 0 || !step ? now : risen + (now - risen) * (1 - Math.exp(-step * 14));
    view = viewOf(el.width / el.height, upright.matches, risen, most);
    // The camera breathes a little and leans with the pointer.
    const s = clock * 0.21;
    const lean = [0.0035 * Math.sin(s), 0.002 * Math.sin(s * 1.37)];
    set("uView", view.x + lean[0], view.y + lean[1], view.w, view.h);
    set("uShift", SWAY * pointer.x - lean[0] * 0.6, SWAY * 0.4 * pointer.y - lean[1] * 0.6);
    const cut = (name: string) => name.endsWith("-upright");
    set("uRoom", ...(cut(loaded.room) ? ROOM_UPRIGHT : ROOM));
    set("uWhole", ...ROOM);
    set("uCity", ...(cut(loaded.town) ? CITY_UPRIGHT : CITY));
    set("uLedgeAt", ...(cut(loaded.ledge) ? LEDGE_UPRIGHT : LEDGE));
    set("uPiled", loaded.ledge ? 1 : 0);
    set("uPixel", (2 * view.h) / tall);
    set("uSharp", folder ? -Math.log2(LIGHT.end[cut(loaded.room) ? "upright" : "wide"]) : 0);
    set("uTime", clock);
    set("uDrift", drift);
    // A picture that the page moves is drawn whole, because the card uncovers it again.
    if (resting) set("uCard", 0, 0, 0, 0);
    else set("uCard", (over.left - box.left + 1) * dots, (over.right - box.left - 1) * dots, (box.bottom - over.bottom + round) * dots, (box.bottom - over.top - round) * dots);
    const copy = words.firstElementChild!.getBoundingClientRect();
    // Where the words are in the picture as it was drawn.
    const { scale, x, y } = leanOf(el.width / el.height, upright.matches, leaning, leaning && most);
    const [across, down] = [((copy.left + copy.right) / 2 - box.left - x * box.width) / scale, ((copy.top + copy.bottom) / 2 - box.top - y * box.height) / scale];
    set("uWords", across * dots, (box.height - down) * dots, (copy.width / 2 / scale) * dots, (copy.height / 2 / scale) * dots);
    set("uSoft", Math.min(210, 0.22 * box.height) * dots);
  };
  const paint = (step: number, over = cover()) => {
    pose(step, over);
    gl.viewport(0, 0, el.width, el.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** From now on each picture takes several frames. */
  const divide = (bands: number | "gently") => {
    goPlain();
    gl.useProgram(program);
    parts = inParts(gl, program, bands);
  };
  // The trail of the mouse in the mist. It is small, so it goes in anew each time.
  const trace = () => {
    if (glass?.draw(clock)) refill(glass.canvas);
    set("uWiped", glass && !glass.blank ? 1 : 0);
  };
  /** Whether there is anything to draw with yet. */
  const prepared = () => {
    if (!ready) {
      if (!compiled(program)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        giveUp();
        return false;
      }
      gl.useProgram(program);
      UNITS.forEach((name, i) => gl.uniform1i(gl.getUniformLocation(program, name), OURS + i));
      set("uAge", -1);
      set("uHalted", 0);
      ready = true;
      resize();
      if (gently) {
        divide("gently");
        rest();
      } else if (bandsNeeded()) divide(bandsNeeded());
    }
    gl.useProgram(program);
    const busy = art.receive();
    if (!live) {
      if (awaitingWeather() && performance.now() < patience) return false;
      const first = clouds.open(state().sky.hour, state().sky.light.cover);
      if (first === "missing") giveUp();
      if (first !== "here") return false;
    }
    // A change of season or weather finds its new pictures while the old ones stay.
    return !busy && !!loaded.town && (live ? !lacking().room : !short());
  };
  const show = () => {
    if (halted) el.dataset.dry = "";
    else delete el.dataset.dry;
    if (!live) el.dataset.live = "true";
    live = true;
  };
  const draw = (now: number) => {
    if (gl.isContextLost()) return;
    request = requestAnimationFrame(draw);
    const bands = watch.look();
    if (parts?.going) {
      // The view moves on, so what was begun is out of date.
      if (holding() || Math.abs(cover().now - risen) > 0.0005) parts.drop();
      else {
        gl.useProgram(program);
        const able = parts.more(now);
        if (parts.shown) show();
        // Under the card, stopping would be a jump, so that waits for the card to leave.
        if (able || risen > 0.02) return;
        parts.close();
        parts = undefined;
        tired = true;
        rest();
      }
    }
    if (!prepared()) return;
    const { sky } = state();
    const stopped = (tired || !!parts) && !state().held;
    if (stopped !== halted) {
      halted = stopped;
      set("uHalted", halted ? 1 : 0);
      last = 0;
    }
    if (holding()) {
      // While other clouds are on their way it stays as it is.
      if (settle(0) || !last) {
        set("uAge", -1);
        paint(0);
        show();
      }
      last = now;
      // Clouds of another kind may still be on their way.
      if (clouds.settled(sky.hour, sky.light.cover)) cancelAnimationFrame(request);
      return;
    }
    const passed = now - last;
    const still = idle.seconds(now);
    const clear = !!light && light.day < 0.01 && light.cover < 0.5 && !(light.rain + light.fog) && light.snow < 0.25;
    const star = parts ? undefined : falling(now, still, clear, !!light && light.moon[2] > 0);
    // Thirty frames a second suit the slow light. The view follows the scroll,
    // so it gets every frame while it moves.
    const card = cover();
    const gliding = !!star || Math.abs(card.now - risen) > 0.0005;
    // A page left open for minutes draws half as often.
    const pace = still > 300 ? 2 : 1;
    if (last && !gliding && passed < (parts ? 500 * (pace - 1) : FRAME * pace - 4)) return;
    if (!parts) {
      slow = last && passed > 45 * pace ? slow + (passed > 180 ? 4 : 1) : Math.max(0, slow - 1);
      if (bands || slow > 12) divide(bands || 4);
    }
    const step = last ? Math.min(passed, parts ? 2500 : 100) / 1000 : 0;
    last = now;
    clock += step;
    drift += step * (1 + 3 * (light?.wind ?? 0.2));
    const ease = 1 - Math.exp(-step * 5);
    pointer.midX += (pointer.toX - pointer.midX) * ease;
    pointer.midY += (pointer.toY - pointer.midY) * ease;
    pointer.x += (pointer.midX - pointer.x) * ease;
    pointer.y += (pointer.midY - pointer.y) * ease;
    settle(step);
    trace();
    set("uAge", star ? star.age : -1);
    // Its path is laid out for the hero. Here it falls past the panes beside the words.
    if (star) set("uPath", ...star.path.map((v, i) => (i % 2 ? v - 0.8 : v + 0.78)));
    if (!parts) {
      paint(step, card);
      watch.start();
      return show();
    }
    pose(step, card, gliding ? parts.hurried : 1);
    if (gliding) parts.hurry(now);
    else parts.begin(now);
    if (parts.shown) show();
  };

  const run = () => {
    cancelAnimationFrame(request);
    last = 0;
    if (gone || gl.isContextLost() || !visible || document.hidden) return;
    pinned = isPinned(scene);
    if (short()) void gather();
    request = requestAnimationFrame(draw);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.toX = (event.clientX / innerWidth) * 2 - 1;
    pointer.toY = 1 - (event.clientY / innerHeight) * 2;
    if (!view || !light || holding() || !(light.rain + light.snow)) return;
    const box = el.getBoundingClientRect();
    glass ??= mist();
    glass.wipe(
      view.x + (((event.clientX - box.left) / box.width) * 2 - 1) * view.w + SWAY * pointer.x,
      view.y + (1 - ((event.clientY - box.top) / box.height) * 2) * view.h + SWAY * 0.4 * pointer.y,
      clock,
    );
  };
  const size = new ResizeObserver(() => {
    if (!ready || gl.isContextLost()) return;
    resize();
    if (live && lacking().room) {
      // Turned on its side a window shows more than a phone has loaded. The still is there at once until it has.
      if (missing) return giveUp();
      live = false;
      delete el.dataset.live;
    }
    if (live) paint(0);
    run();
  });
  const sight = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    run();
  });
  const stop = () => {
    gone = true;
    live = false;
    delete el.dataset.live;
    cancelAnimationFrame(request);
    leaving.abort();
    idle.stop();
    size.disconnect();
    sight.disconnect();
    art.close();
    parts?.close();
    all.forEach(drop);
    gl.deleteProgram(program);
    gl.deleteProgram(packer);
    // Browsers keep only a few drawings alive, so a page left behind gives its up.
    setTimeout(() => {
      if (!el.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
    });
  };
  const giveUp = () => {
    stop();
    settled?.(false);
  };
  size.observe(el);
  size.observe(words);
  sight.observe(el);
  addEventListener("pointermove", move, { passive: true, signal: leaving.signal });
  document.addEventListener("visibilitychange", run, { signal: leaving.signal });
  void gather();
  return { wake: run, stop };
}
