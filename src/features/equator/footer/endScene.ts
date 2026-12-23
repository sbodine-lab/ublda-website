// Draws the room at the end of every page. EndScene.tsx loads this once a reader
// gets near, and shows a still until the first frame is ready.
import { gallery } from "../art";
import { between, type Light } from "../sky/light";
import { wanted } from "../sky/overhead";
import { plates } from "../sky/plates";
import { shootingStars, stillness } from "../sky/stillness";
import { awaitingWeather, type Sky } from "../sky/useSky";
import { inStrips } from "../strips";
import { roomLight, townOf } from "./endLight";
import { FRAGMENT, PACK, VERTEX } from "./endShader";
import { CITY, CITY_SCALE, FILM, FOLDER, PEOPLE, type Rect, ROOM, ROOM_UPRIGHT, UPRIGHT, type View, viewOf } from "./endView";
import { mist } from "./mist";

const FRAME = 1000 / 30;
const MOST_PIXELS = 2_600_000;
/** How far the room moves in front of the town, in flat units. */
const SWAY = 0.02;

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

const PLAIN: ImageBitmapOptions = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
const nextFrame = () => new Promise(requestAnimationFrame);

type Options = {
  /** Seconds that have already passed in the picture. */
  clock?: number;
  /** Called when the drawing has stopped for good and the still is back. */
  gaveUp?: () => void;
};

/** Starts drawing in the canvas. Returns undefined where the still is better. */
export function startScene(el: HTMLCanvasElement, state: () => State, { clock = 0, gaveUp }: Options = {}) {
  // Without a graphics card the still stays.
  const gl = el.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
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
  let quality = 1;
  let slow = 0;
  let drift = 32 + clock * 1.6;
  let risen = -1;
  let sharp = 1;
  let pinned = false; // The picture stays while the card slides over it.
  let round = 0; // The card's corners.
  let light: Light | undefined;
  let lit: Sky | undefined;
  // The still waits a moment for the weather, so rain or snow is there from the
  // start and doesn't arrive over a clear sky.
  const patience = performance.now() + 1200;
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
  // in unit 0 and hangs them in unit 1. Ours follow, then those being packed.
  const art = gallery(gl, program);
  const clouds = plates(art);
  const UNITS = ["uRoomDay", "uRoomLamps", "uRoomMasks", "uCityDay", "uCityNight", "uCityMasks", "uFilm", "uTrail"];
  const [WORK, OURS, PACKING] = [0, 2, 2 + UNITS.length];
  const [CITIES, REEL, TRAIL] = [3, 6, 7]; // Where in UNITS these start.
  const at = (unit: number) => gl.activeTexture(gl.TEXTURE0 + unit);
  const hung: (WebGLTexture | undefined)[] = [];
  const all = new Set<WebGLTexture>();
  let room: Rect = ROOM;
  let part = ""; // Which picture of the room is loaded.
  let town = ""; // Which town is loaded.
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
  /** Fills a texture that changes all the time: the film or the trail. */
  const refill = (which: number, from: TexImageSource) => {
    at(OURS + which);
    hung[which] ??= texture(false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from);
  };
  const picture = async (name: string) => {
    const answer = await fetch(`${FOLDER}${name}.avif`, { signal: leaving.signal });
    if (!answer.ok) throw new Error(name);
    return createImageBitmap(await answer.blob(), PLAIN);
  };
  const upload = async (image: ImageBitmap, mips: boolean, part?: number[]) => {
    at(WORK);
    const made = texture(mips);
    const strips = inStrips(gl, made, image, { mips, part });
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
  const short = () => part !== "room" && part !== (upright.matches ? "room-upright" : "room");
  // The pictures for this window and this season. Asks again only when a
  // different one is needed.
  let loading = false;
  let missing = false;
  const gather = async () => {
    if (loading || missing) return;
    loading = true;
    try {
      if (short()) {
        const wantedPart = upright.matches ? "room-upright" : "room";
        hang(0, await load(wantedPart, "lamps"));
        part = wantedPart;
        room = part === "room" ? ROOM : ROOM_UPRIGHT;
      }
      const now = outside().town;
      if (town !== now) {
        hang(CITIES, await load(`city-${now}`, "night"));
        town = now;
      }
      loading = false;
      run();
    } catch {
      missing = true; // What is on the screen stays.
      if (!gone && !live) giveUp();
    }
  };

  // ------------------------------------------------------------- the film

  let film: HTMLVideoElement | undefined;
  let told = false; // The browser says when a new frame is there.
  let fresh = false; // A frame has come that isn't in the texture yet.
  let refused = false;
  const roll = () => {
    const it = (film = document.createElement("video"));
    it.muted = it.loop = it.playsInline = true;
    it.preload = "auto";
    told = "requestVideoFrameCallback" in it;
    const tell = () => {
      fresh = true;
      it.requestVideoFrameCallback(tell);
    };
    if (told) it.requestVideoFrameCallback(tell);
    // Where it is missing or can't play, the people in the picture stay.
    it.src = FILM;
  };
  const playing = (on: boolean) => {
    if (!film || film.readyState < 2) return;
    if (!on) film.pause();
    else if (film.paused && !refused) film.play().catch(() => (refused = true));
  };
  const expose = () => {
    if (film && film.readyState >= 2 && (fresh || (!told && !film.paused))) {
      fresh = false;
      refill(REEL, film);
    }
    // It opens on the picture that is already there. A fade would show everyone twice.
    set("uFilmOn", hung[REEL] ? 1 : 0);
  };

  // ------------------------------------------------------------- drawing

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = el;
    sharp = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (w * h || 1))) * quality;
    const [wide, tall] = [Math.max(1, Math.round(w * sharp)), Math.max(1, Math.round(h * sharp))];
    if (el.width !== wide || el.height !== tall) [el.width, el.height] = [wide, tall];
    round = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  };
  /** How much of the picture the card covers, now and when the page ends. */
  const covered = () => {
    const box = el.getBoundingClientRect();
    const end = footer.getBoundingClientRect().bottom;
    const over = card.getBoundingClientRect();
    const tall = box.height || 1;
    const part = (y: number) => Math.min(1, Math.max(0, y / tall));
    return { box, over, now: part(box.bottom - over.top), most: pinned ? part(end - over.top) : 0 };
  };
  const settle = (step: number) => {
    const { sky, held } = state();
    const change = clouds.turn(sky.light.cover, held ? undefined : step);
    if (change) set("uForming", change.forming);
    if (light === sky.light && lit === sky && !change) return;
    // After hours in the background the sky has moved on, so it is simply there.
    const near = lit && Math.abs(lit.sun.height - sky.sun.height) < 4;
    light = light && !held && near ? between(light, sky.light, 1 - Math.exp(-step * 1.1)) : sky.light;
    lit = sky;
    for (const [key, value] of [...Object.entries(light), ...Object.entries(roomLight(light, sky.sun, sky.moon))]) {
      const name = key[0] === "u" ? key : "u" + key[0].toUpperCase() + key.slice(1);
      if (typeof value === "number") set(name, value);
      else set(name, ...value);
    }
    set("uCover", clouds.within(light.cover));
    set("uInk", sky.bright ? 1 : 0);
    set("uTurned", outside().turned);
  };
  const paint = (step: number, { box, over, now, most } = covered()) => {
    gl.useProgram(program);
    gl.viewport(0, 0, el.width, el.height);
    risen = risen < 0 || !step ? now : risen + (now - risen) * (1 - Math.exp(-step * 14));
    view = viewOf(el.width / el.height, upright.matches, risen, most);
    // The camera breathes a little and leans with the pointer.
    const s = clock * 0.21;
    const lean = [0.0035 * Math.sin(s), 0.002 * Math.sin(s * 1.37)];
    set("uView", view.x + lean[0], view.y + lean[1], view.w, view.h);
    set("uShift", SWAY * pointer.x - lean[0] * 0.6, SWAY * 0.4 * pointer.y - lean[1] * 0.6);
    set("uRoom", ...room);
    set("uWhole", ...ROOM);
    set("uPeople", ...PEOPLE);
    set("uCity", ...CITY);
    set("uPixel", (2 * view.h) / el.height);
    set("uSharp", Math.max(0, Math.log2((CITY_SCALE * 2 * view.h) / el.height) - 0.4));
    set("uTime", clock);
    set("uDrift", drift);
    set("uCard", (over.left - box.left + 1) * sharp, (over.right - box.left - 1) * sharp, (box.bottom - over.bottom + round) * sharp, (box.bottom - over.top - round) * sharp);
    const copy = words.firstElementChild!.getBoundingClientRect();
    set("uWords", ((copy.left + copy.right) / 2 - box.left) * sharp, (box.bottom - (copy.top + copy.bottom) / 2) * sharp, (copy.width / 2) * sharp, (copy.height / 2) * sharp);
    set("uSoft", Math.min(210, 0.22 * box.height) * sharp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // The trail of the mouse in the mist. It is small, so it goes in anew each time.
  const trace = () => {
    if (glass?.draw(clock)) refill(TRAIL, glass.canvas);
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
      set("uForming", 1);
      ready = true;
      resize();
    }
    gl.useProgram(program);
    const busy = art.receive();
    if (!live) {
      if (awaitingWeather() && performance.now() < patience) return false;
      const first = clouds.open(state().sky.light.cover);
      if (first === "missing") giveUp();
      if (first !== "here") return false;
    }
    return !busy && !!town && !short();
  };
  const show = () => {
    if (!live) el.dataset.live = "true";
    live = true;
  };
  const draw = (now: number) => {
    if (gl.isContextLost()) return;
    request = requestAnimationFrame(draw);
    if (!prepared()) return;
    const { held, sky } = state();
    if (held) {
      playing(false);
      settle(0);
      set("uAge", -1);
      set("uFilmOn", hung[REEL] ? 1 : 0);
      paint(0);
      show();
      // Clouds of another kind may still be on their way.
      if (clouds.settled(sky.light.cover)) cancelAnimationFrame(request);
      return;
    }
    const passed = now - last;
    const still = idle.seconds(now);
    const clear = !!light && light.day < 0.01 && light.cover < 0.5 && !(light.rain + light.snow + light.fog);
    const star = falling(now, still, clear, !!light && light.moon[2] > 0);
    // Thirty frames a second suit the slow light. The view follows the scroll,
    // so it gets every frame while it moves.
    const card = covered();
    const gliding = (!!star || Math.abs(card.now - risen) > 0.0005) && quality === 1;
    // A page left open for minutes draws half as often.
    const pace = still > 300 ? 2 : 1;
    if (last && !gliding && passed < FRAME * pace - 4) return;
    // A device that can't keep up gets fewer pixels, then the still. One without
    // a graphics card shows it in a few frames.
    const crawling = passed > 180;
    slow = last && passed > 45 * pace ? slow + (crawling ? 4 : 1) : Math.max(0, slow - 1);
    if (slow > 12) {
      slow = 0;
      quality *= crawling ? 0.5 : 0.8;
      // Under the card the still would be a jump, so that waits for the card to leave.
      if (quality < 0.5 && risen < 0.02) {
        giveUp();
        return;
      }
      quality = Math.max(quality, 0.5);
      resize();
    }
    const step = last ? Math.min(passed, 100) / 1000 : 0;
    last = now;
    clock += step;
    drift += step * (1 + 3 * (light?.wind ?? 0.2));
    const ease = 1 - Math.exp(-step * 5);
    pointer.midX += (pointer.toX - pointer.midX) * ease;
    pointer.midY += (pointer.toY - pointer.midY) * ease;
    pointer.x += (pointer.midX - pointer.x) * ease;
    pointer.y += (pointer.midY - pointer.y) * ease;
    settle(step);
    if (!film) roll();
    playing(true);
    expose();
    trace();
    set("uAge", star ? star.age : -1);
    // Its path is laid out for the hero, so it moves to the high panes here.
    if (star) set("uPath", ...star.path.map((v, i) => (i % 2 ? (v - 1) * 1.1 + 0.42 : (v + 0.85) * 1.2 + 0.1)));
    paint(step, card);
    show();
  };

  const run = () => {
    cancelAnimationFrame(request);
    last = 0;
    refused = false;
    if (gone || gl.isContextLost() || !visible || document.hidden) {
      playing(false);
      return;
    }
    pinned = getComputedStyle(el.parentElement!).position === "sticky";
    if (short() || outside().town !== town) void gather();
    request = requestAnimationFrame(draw);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.toX = (event.clientX / innerWidth) * 2 - 1;
    pointer.toY = 1 - (event.clientY / innerHeight) * 2;
    if (!view || !light || state().held || !(light.rain + light.snow)) return;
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
    if (film) {
      film.pause();
      film.removeAttribute("src");
      film.load();
      film = undefined;
    }
    art.close();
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
    gaveUp?.();
  };
  size.observe(el);
  size.observe(words);
  sight.observe(el);
  addEventListener("pointermove", move, { passive: true, signal: leaving.signal });
  document.addEventListener("visibilitychange", run, { signal: leaving.signal });
  void gather();
  return { wake: run, stop };
}
