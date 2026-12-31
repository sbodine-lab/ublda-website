import { type CSSProperties, useEffect, useRef, useState } from "react";
import { attempt } from "../../lib/attempt";
import { insist } from "../../lib/insist";
import { savingData } from "../../lib/network";
import { type Art, gallery } from "./art";
import { type Scene, SCENES, type Shader } from "./heroScenes";
import { lighter, lookForKept, strain } from "./lighter";
import { useMotionPaused } from "./motionPreference";
import { bandsNeeded, inParts, stopwatch } from "./parts";
import { useFading } from "./sky/changing";
import { Falls } from "./sky/Falls.tsx";
import { groundOf, weatherOf, WEATHERED } from "./sky/ground";
import { between, type Light } from "./sky/light";
import { plates } from "./sky/plates";
import { shootingStars, stillness } from "./sky/stillness";
import { UPRIGHT } from "./sky/upright";
import { awaitingWeather, useSky, watchWeather } from "./sky/useSky";
import { drawingOn, goPlain } from "./webgl";
import "./court.css";
import "./heroDay.css";

const FRAME = 1000 / 30;
const MOST_PIXELS = 2_600_000;

function compile(gl: WebGL2RenderingContext, shader: Shader) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, shader.VERTEX],
    [gl.FRAGMENT_SHADER, shader.FRAGMENT],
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

/** The camera glides in as the page scrolls away from the picture. With
    `whole` it takes the length of its section to do it. */
export function HeroScene({ scene, whole }: { scene: Scene; whole?: boolean }) {
  const { shader: source, still, start, focus, day, samples, dive, breeze = 1, outdoors, night, leaves, light: copies } = SCENES[scene];
  const paused = useMotionPaused();
  const sky = useSky(outdoors, night);
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const drawing = useRef<WebGL2RenderingContext>(null);
  // Kept between pauses, so the building carries on from where it stopped.
  const clock = useRef(start);
  // 1 on a device that needs several frames for a picture (parts.ts), and 2 on one that
  // can't even do that. There the picture stops moving and is only drawn again for a new
  // sky. In both, rain and snow fall in Falls.tsx.
  const tooSlow = useRef(0);
  const held = useRef(paused);
  const light = useRef(sky?.light);
  const hour = useRef(sky?.hour ?? "night");
  const wake = useRef<() => void>(undefined);
  const [restored, setRestored] = useState(0);
  const [close, setClose] = useState(true);
  const [shader, setShader] = useState<Shader>();
  useEffect(() => {
    let gone = false;
    void Promise.all([insist(source), lookForKept()]).then(([it]) => {
      if (!gone) setShader(it);
    }, () => {}); // The still stays.
    return () => {
      gone = true;
    };
  }, [source]);
  useEffect(() => {
    const el = canvas.current!;
    const sight = new IntersectionObserver(
      (entries) => setClose(entries[entries.length - 1].isIntersecting),
      { rootMargin: "100% 0px" },
    );
    sight.observe(el);
    return () => {
      sight.disconnect();
      // Browsers keep only a few drawings alive, so a page left behind gives its up.
      setTimeout(() => {
        if (!el.isConnected) drawing.current?.getExtension("WEBGL_lose_context")?.loseContext();
      });
    };
  }, []);
  useEffect(() => (outdoors && close ? watchWeather() : undefined), [outdoors, close]);

  // Phones can drop a drawing while the page is in the background. The still
  // shows until the browser hands it back.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const lost = (event: Event) => {
      event.preventDefault();
      delete el.dataset.live;
      strain();
    };
    const found = () => setRestored((count) => count + 1);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", found);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", found);
    };
  }, []);

  useEffect(() => {
    held.current = paused;
    light.current = sky?.light;
    hour.current = sky?.hour ?? "night";
    wake.current?.();
  }, [paused, sky]);

  useEffect(() => attempt(() => {
    const el = canvas.current;
    if (!el || !shader || (shader.ART && savingData())) return;
    // Without WebGL the still picture stays.
    const { gl, gently } = drawingOn(el);
    drawing.current = gl;
    if (!gl || gl.isContextLost()) return;
    const program = compile(gl, shader);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const art = gallery(gl, program);
    // The full pictures, or light copies where those do as well or the line is slow.
    let folder = "";
    let turned: boolean | undefined;
    const named = (file: string) => folder + file;
    const clouds = shader.ART && outdoors ? plates(art, named) : undefined;

    let request = 0;
    let ready = false;
    let visible = true;
    let last = 0;
    let slow = 0;
    let began = 0;
    let parts: ReturnType<typeof inParts> | undefined;
    let easy = 0; // Since when that has been no trouble at all.
    let chances = 1; // To go back to whole pictures. Something else may have kept the device busy.
    const watch = stopwatch(gl);
    let fine = 1; // Samples in each pixel.
    let deep = -1;
    let touch = 0;
    let touching = false;
    const holding = () => held.current || tooSlow.current > 1;
    // The still waits a moment for the weather, so rain or snow is there from
    // the start and doesn't arrive over a clear sky.
    const patience = performance.now() + 1200;
    let shown: Light | undefined;
    let halted = false;
    // The wind carries the clouds, so their path adds up over time.
    let drift = clock.current * 1.6;
    const idle = stillness();
    const falling = outdoors ? shootingStars() : undefined;
    // The light trails the pointer in two steps, so it starts and stops softly.
    const pointer = { x: 0.8, y: 0.5, midX: 0.8, midY: 0.5, toX: 0.8, toY: 0.5 };
    const at: Record<string, WebGLUniformLocation | null> = {};
    const upright = matchMedia(UPRIGHT);
    // The pictures this light calls for, and the files of those on show.
    const all = () => (typeof shader.ART === "function" ? shader.ART(light.current!) : (shader.ART ?? []));
    const needs = () => all().map((it) => ({ ...it, file: named(it.file) }));
    const listed = (pictures: Art[]) => pictures.map(({ file }) => file).join();
    let hung: string | undefined;
    const sent = new Set<string>();
    // Those that only the way in needs may come later. This is how far they have faded in.
    let late = 0;
    const glass = el.parentElement!.querySelector<HTMLElement>(".film-glass")!;
    const picture = el.parentElement!.querySelector("img")!;

    let placed = [0, 0]; // Where it begins in the canvas, and its height.
    /** Sets the size of what is drawn next, as a share of the canvas. */
    const fit = (share: number) => {
      gl.uniform2f(at.uRes, Math.round(el.width * share), Math.round(el.height * share));
      gl.uniform2f(at.uStill, placed[0] * share, placed[1] * share);
    };
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const sharp = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt((shader.MOST_PIXELS ?? MOST_PIXELS) / (w * h || 1)),
      );
      parts?.drop();
      const [wide, tall] = [w, h].map((it) => Math.max(1, Math.round(it * sharp)));
      // Even the same size again would empty it.
      if (el.width !== wide || el.height !== tall) [el.width, el.height] = [wide, tall];
      gl.viewport(0, 0, el.width, el.height);
      // An upright drawing lines up with the still under it, which the page places.
      // Unlike offsetTop these keep the parts of a pixel.
      const place = getComputedStyle(picture);
      const under = parseFloat(place.height) || h;
      placed = [(parseFloat(place.top) || 0) * sharp, under * sharp];
      fit(1);
      gl.uniform1i(at.uUpright, upright.matches ? 1 : 0);
      fine = samples[parts ? 2 : sharp >= 1.25 ? 1 : 0];
      gl.uniform1i(at.uSamples, fine);
      if (!copies || !shader.SHARE) return;
      const share = shader.SHARE(w * sharp, h * sharp, upright.matches, under * sharp);
      const left = copies[upright.matches ? "upright" : "wide"];
      // It is asked again when a screen is turned or a window becomes much larger.
      if (turned === upright.matches && (!folder || share <= left * 1.5)) return;
      turned = upright.matches;
      folder = lighter(share, left, all()[0].file) ? "light/" : "";
    };
    const shut = () => glass.style.getPropertyValue("--wipe") === "100%";
    // How far scrolling has taken the camera in, from 0 to 1.
    const scrolled = () => {
      if (!dive || gently || holding()) return 0;
      const part = (way: number, of: number) => Math.min(1, Math.max(0, way / Math.max(1, of)));
      const box = el.closest(".club-opening, .ab-scene, .joinup-open")?.getBoundingClientRect();
      if (!box) return 0;
      if (whole) return part(-box.top, box.height - el.clientHeight);
      // Upright, the glass has less of the picture left to close over.
      return part(-box.top, el.clientHeight * dive * (upright.matches ? 0.75 : 1));
    };
    // The sky changes slowly when the weather arrives or the hour moves on.
    // Answers whether it did.
    const settle = (step: number) => {
      const next = light.current;
      if (!next) return false;
      const change = clouds?.turn(hour.current, next.cover, holding() ? undefined : step);
      for (const [name, value] of Object.entries(change ?? {})) {
        const place = (at[name] ??= gl.getUniformLocation(program, name));
        if (typeof value === "number") gl.uniform1f(place, value);
        else gl.uniform3fv(place, value);
      }
      if (shown === next && !change) return false;
      // After hours in the background the moon has moved on, so it is simply there.
      const leapt = !!shown && Math.hypot(next.moon[0] - shown.moon[0], next.moon[1] - shown.moon[1]) > 0.04;
      shown = shown && !holding() && !leapt ? between(shown, next, 1 - Math.exp(-step * 1.1)) : next;
      for (const [key, value] of Object.entries(shown)) {
        const name = "u" + key[0].toUpperCase() + key.slice(1);
        const place = (at[name] ??= gl.getUniformLocation(program, name));
        if (key === "cover" && clouds) gl.uniform1f(place, clouds.within(shown.cover));
        else if (typeof value === "number") gl.uniform1f(place, value);
        else gl.uniform3f(place, ...value);
      }
      return true;
    };
    const pose = () => {
      gl.uniform1f(at.uDive, deep);
      gl.uniform1f(at.uTime, clock.current);
      gl.uniform1f(at.uDrift, drift);
      gl.uniform2f(at.uPointer, pointer.x, pointer.y);
      gl.uniform1f(at.uTouch, touch);
    };
    const paint = () => {
      fit(1);
      pose();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const cover = () => {
      if (halted) el.dataset.dry = "";
      else delete el.dataset.dry;
      el.dataset.live = "true";
    };
    /** From now on each picture takes several frames. */
    const divide = (bands: number | "gently") => {
      tooSlow.current = 1;
      goPlain();
      parts = inParts(gl, program, bands);
      resize();
      easy = 0;
    };
    // Lays the picture as it is over what comes next and fades it out.
    const dissolve = () => {
      paint();
      const before = document.createElement("canvas");
      before.width = el.width;
      before.height = el.height;
      before.getContext("2d")!.drawImage(el, 0, 0);
      el.after(before);
      const gone = () => before.remove();
      before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 2000, easing: "ease-in-out" }).finished.then(gone, gone);
    };
    const draw = (now: number) => {
      if (gl.isContextLost()) return;
      request = requestAnimationFrame(draw);
      if (!ready) {
        // Compiling happens in the background where the browser allows it.
        if (
          parallel &&
          !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
        )
          return;
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          cancelAnimationFrame(request);
          return;
        }
        gl.useProgram(program);
        for (const name of [
          "uRes",
          "uStill",
          "uLate",
          "uTime",
          "uDrift",
          "uPointer",
          "uTouch",
          "uSamples",
          "uUpright",
          "uDive",
          "uAge",
          "uHalted",
          "uPath",
        ])
          at[name] = gl.getUniformLocation(program, name);
        gl.uniform1f(gl.getUniformLocation(program, "uDay"), day);
        gl.uniform1f(at.uAge, -1);
        gl.uniform1f(at.uHalted, 0);
        ready = true;
        deep = scrolled();
        if (gently) divide("gently");
        else if (tooSlow.current === 1 || bandsNeeded()) divide(bandsNeeded() || 8);
        else resize();
      }
      // The processor can't move the camera, so the drawing grows with the still under it.
      if (gently && el.style.transform !== picture.parentElement!.style.transform) el.style.transform = picture.parentElement!.style.transform;
      const bands = watch.look();
      if (parts?.going) {
        // The camera moves on, so what was begun is out of date.
        if (holding() || Math.abs(scrolled() - deep) > 0.0005) parts.drop();
        else {
          if (shut()) return;
          const able = parts.more(now);
          if (parts.shown) cover();
          easy = parts.easy ? easy || now : 0;
          if (easy && chances && now - easy > 10_000) {
            chances--;
            parts.close(true);
            parts = undefined;
            tooSlow.current = 0;
            return resize();
          }
          // Close up, stopping would be a jump back, so it waits for the top.
          if (able || deep > 0.02) return;
          parts.close();
          parts = undefined;
          tooSlow.current = 2;
        }
      }
      // Pictures are handed over a strip a frame. If one can't be had, the still stays.
      const pictures = needs();
      const send = (some: Art[]) => some.map((it) => (sent.add(it.file), art.state(it)));
      const early = pictures.filter((it) => !it.late);
      if (outdoors && hung === undefined && awaitingWeather() && performance.now() < patience) {
        // Snow may call for other ones, but most scenes look the same in any weather.
        if (Array.isArray(shader.ART)) send(early);
        return void art.receive();
      }
      const states = send(early);
      if (hung === undefined && states.includes("missing")) return cancelAnimationFrame(request);
      const busy = art.receive();
      if (clouds && hung === undefined) {
        const first = clouds.open(hour.current, light.current!.cover);
        if (first === "missing") return cancelAnimationFrame(request);
        if (first !== "here") return;
      }
      const here = states.every((state) => state === "here");
      if (hung === undefined && (busy || !here)) return;
      const wanted = listed(pictures);
      const before = hung;
      if (wanted !== hung && here && (hung === undefined || holding() || deep < 0.02)) {
        // Snow has settled or the sun has moved on.
        if (el.dataset.live && !holding() && !parts) dissolve();
        early.forEach(art.show);
        hung = wanted;
        gl.uniform1f(at.uLate, (late = 0));
        for (const file of sent) if (!pictures.some((it) => it.file === file) && art.forget(file)) sent.delete(file);
      }
      if (late < 1 && wanted === hung && !holding()) {
        const rest = pictures.filter((it) => it.late);
        if (send(rest).every((state) => state === "here")) {
          if (!late) rest.forEach(art.show);
          late = Math.min(1, late + 0.06);
          gl.uniform1f(at.uLate, late);
        }
      }
      const stopped = tooSlow.current > 0 && !held.current;
      if (stopped !== halted) {
        halted = stopped;
        gl.uniform1f(at.uHalted, halted ? 1 : 0);
        last = 0;
      }
      if (holding()) {
        // Paused, or motion is turned down: one picture of this sky.
        cancelAnimationFrame(request);
        deep = 0;
        // While others are on their way it stays as it is.
        if (settle(0) || hung !== before || !last) {
          gl.uniform1f(at.uAge, -1);
          paint();
          cover();
        }
        last = now;
        // Other clouds or pictures may still be on their way.
        if ((clouds && !clouds.settled(hour.current, light.current!.cover)) || (wanted !== hung && !states.includes("missing"))) request = requestAnimationFrame(draw);
        return;
      }
      const passed = now - last;
      // Thirty frames a second suit the slow light. The glide follows the
      // scroll, so it gets every frame while it moves.
      const further = scrolled() - deep;
      const still = idle.seconds(now);
      const clear = !!shown && deep < 0.05 && shown.day < 0.01 &&
        shown.cover < 0.5 && !(shown.rain + shown.fog) && shown.snow < 0.25;
      const star = parts ? undefined : falling?.(now, still, clear, !!shown && shown.moon[2] > 0);
      const gliding = !!star || Math.abs(further) > 0.0005;
      // A page left open for minutes draws half as often.
      const pace = still > 300 ? 2 : 1;
      if (last && !gliding && passed < (parts ? 500 * (pace - 1) : FRAME * pace - 4)) return;
      // Behind closed glass nobody can tell that it has stopped.
      if (last && !gliding && shut()) return;
      // The first moments don't count: the page is still loading and the card
      // is still preparing the drawing.
      began ||= now;
      if (!parts) {
        slow = last && passed > 45 * pace && now - began > 2500 ? slow + (passed > 180 ? 4 : 1) : Math.max(0, slow - 1);
        if (bands || slow > 12) divide(bands || 4);
      }
      const step = last ? Math.min(passed, parts ? 2500 : 100) / 1000 : 0;
      last = now;
      clock.current += step;
      drift += step * breeze * (1 + 3 * (shown?.wind ?? 0.2));
      const ease = 1 - Math.exp(-step * 5);
      deep += further * (1 - Math.exp(-step * 7));
      touch += ((touching ? 1 : 0) - touch) * (1 - Math.exp(-step * 2.4));
      pointer.midX += (pointer.toX - pointer.midX) * ease;
      pointer.midY += (pointer.toY - pointer.midY) * ease;
      pointer.x += (pointer.midX - pointer.x) * ease;
      pointer.y += (pointer.midY - pointer.y) * ease;
      settle(step);
      // Close up the glass takes twice as long to draw, and frames went missing
      // on the way in. Nobody sees fewer samples while it moves.
      gl.uniform1i(at.uSamples, gliding ? samples[2] : fine);
      gl.uniform1f(at.uAge, star ? star.age : -1);
      if (star) gl.uniform4f(at.uPath, ...star.path);
      if (!parts) {
        paint();
        watch.start();
        return cover();
      }
      fit(gliding ? parts.hurried : 1);
      pose();
      if (gliding) parts.hurry(now);
      else parts.begin(now);
      if (parts.shown) cover();
    };
    // Shows the still picture again.
    const stop = () => {
      cancelAnimationFrame(request);
      delete el.dataset.live;
    };
    const run = () => {
      cancelAnimationFrame(request);
      last = 0;
      if (
        !gl.isContextLost() &&
        visible &&
        !document.hidden
      )
        request = requestAnimationFrame(draw);
    };
    const back = () => {
      if (!document.hidden) art.retry();
      run();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      touching = event.clientY < box.bottom && event.clientY > box.top;
      pointer.toX = (event.clientX - box.left) / box.width;
      pointer.toY = 1 - (event.clientY - box.top) / box.height;
    };
    const leave = () => {
      touching = false;
    };
    const size = new ResizeObserver(() => {
      if (!ready || gl.isContextLost()) return;
      resize();
      if (hung !== undefined && listed(needs()) === hung) return paint();
      // Turned on its side a screen may need other pictures. The still is there at once until they are.
      hung = undefined;
      stop();
      run();
    });
    const sight = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      run();
    });
    wake.current = run;
    size.observe(el);
    sight.observe(el);
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", back);
    return () => {
      wake.current = undefined;
      idle.stop();
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", back);
      art.close();
      parts?.close();
      gl.deleteProgram(program);
    };
  }), [restored, shader, day, samples, dive, breeze, whole, outdoors, copies]);

  const ground = sky && groundOf(sky.light);
  const dressed = ground === "snow" || (ground === "spring" && leaves) ? `-${ground}` : "";
  const name = still + (sky && sky.hour !== "night" ? `-${sky.hour}` : "") + dressed;
  const weather = sky && ground && WEATHERED.includes(still) ? weatherOf(sky.light, ground) : "fair";
  const under = name + (weather === "fair" ? "" : `-${weather}`);
  useFading(picture, under);
  return (
    <div
      className="club-film"
      data-scene={scene}
      style={{ "--focus": focus } as CSSProperties}
      aria-hidden="true"
    >
      <picture>
        <source
          media={UPRIGHT}
          srcSet={`/film/${under}-portrait.avif`}
          type="image/avif"
        />
        <source media={UPRIGHT} srcSet={`/film/${name}-portrait.jpg`} />
        <source srcSet={`/film/${under}.avif`} type="image/avif" />
        <img ref={picture} src={`/film/${name}.jpg`} alt="" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} data-dive={dive ? "" : undefined} />
      {outdoors && <Falls over={canvas} light={sky?.light} />}
      <div className="film-glass" />
      <div className="film-color" />
    </div>
  );
}
