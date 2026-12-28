import { type CSSProperties, useEffect, useRef, useState } from "react";
import { attempt } from "../../lib/attempt";
import { sparing } from "../../lib/network";
import { type Art, gallery } from "./art";
import { type Scene, SCENES, type Shader } from "./heroScenes";
import { useMotionPaused } from "./motionPreference";
import { useFading } from "./sky/changing";
import { Falls } from "./sky/Falls";
import { groundOf, weatherOf, WEATHERED } from "./sky/ground";
import { between, type Light } from "./sky/light";
import { plates } from "./sky/plates";
import { shootingStars, stillness } from "./sky/stillness";
import { UPRIGHT } from "./sky/upright";
import { awaitingWeather, useSky, watchWeather } from "./sky/useSky";
import { goPlain } from "./webgl";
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
  const { shader: source, still, start, focus, day, samples, dive, breeze = 1, outdoors, night, leaves } = SCENES[scene];
  const paused = useMotionPaused();
  const sky = useSky(outdoors, night);
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const drawing = useRef<WebGL2RenderingContext>(null);
  // Kept between pauses, so the building carries on from where it stopped.
  const clock = useRef(start);
  // How often this device fell behind. After the second time the picture stops
  // moving and is only drawn again for a new sky. Rain and snow go on in Falls.tsx.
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
    source().then((it) => {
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
    if (!el || !shader || (shader.ART && sparing())) return;
    // Without a graphics card the still picture stays.
    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
    drawing.current = gl;
    if (!gl) goPlain();
    if (!gl || gl.isContextLost()) return;
    const program = compile(gl, shader);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const art = gallery(gl, program);
    const clouds = shader.ART && outdoors ? plates(art) : undefined;

    let request = 0;
    let ready = false;
    let visible = true;
    let last = 0;
    let quality = tooSlow.current === 1 ? 0.64 : 1;
    let slow = 0;
    let began = 0;
    let rest = 0;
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
    const needs = () => (typeof shader.ART === "function" ? shader.ART(light.current!) : (shader.ART ?? []));
    const listed = (pictures: Art[]) => pictures.map(({ file }) => file).join();
    let hung: string | undefined;
    const sent = new Set<string>();
    // Those that only the way in needs may come later. This is how far they have faded in.
    let late = 0;
    const glass = el.parentElement!.querySelector<HTMLElement>(".film-glass")!;
    const picture = el.parentElement!.querySelector("img")!;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const sharp = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt((shader.MOST_PIXELS ?? MOST_PIXELS) / (w * h || 1)),
      );
      const scale = sharp * quality;
      el.width = Math.max(1, Math.round(w * scale));
      el.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(at.uRes, el.width, el.height);
      // An upright drawing lines up with the still under it, which the page places.
      // Unlike offsetTop these keep the parts of a pixel.
      const place = getComputedStyle(picture);
      gl.uniform2f(at.uStill, (parseFloat(place.top) || 0) * scale, (parseFloat(place.height) || h) * scale);
      gl.uniform1i(at.uUpright, upright.matches ? 1 : 0);
      fine = samples[quality < 1 ? 2 : sharp >= 1.25 ? 1 : 0];
      gl.uniform1i(at.uSamples, fine);
    };
    const shut = () => glass.style.getPropertyValue("--wipe") === "100%";
    // How far scrolling has taken the camera in, from 0 to 1.
    const scrolled = () => {
      if (!dive || holding()) return 0;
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
    const paint = () => {
      gl.uniform1f(at.uDive, deep);
      gl.uniform1f(at.uTime, clock.current);
      gl.uniform1f(at.uDrift, drift);
      gl.uniform2f(at.uPointer, pointer.x, pointer.y);
      gl.uniform1f(at.uTouch, touch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
        resize();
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
        if (el.dataset.live && !holding()) dissolve();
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
      const stopped = tooSlow.current > 1 && !held.current;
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
          if (halted) el.dataset.frozen = "";
          else delete el.dataset.frozen;
          el.dataset.live = "true";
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
      const star = falling?.(now, still, clear, !!shown && shown.moon[2] > 0);
      const gliding = (!!star || Math.abs(further) > 0.0005) && quality === 1;
      // A page left open for minutes draws half as often.
      const pace = still > 300 ? 2 : 1;
      if (last && !gliding && passed < FRAME * pace - 4) return;
      // Behind closed glass nobody can tell that it has stopped.
      if (last && !gliding && shut()) return;
      // A device that cannot keep up gets fewer pixels, then a picture that doesn't move.
      // One without a graphics card shows it in a few frames.
      const crawling = passed > 180;
      // The first moments don't count: the page is still loading and the card
      // is still preparing the drawing.
      began ||= now;
      slow = last && passed > 45 * pace && now - began > 2500 ? slow + (crawling ? 4 : 1) : Math.max(0, slow - 1);
      if (slow > 12) {
        quality *= crawling ? 0.5 : 0.8;
        slow = 0;
        if (quality < 0.6) {
          // Close up, that would be a jump back, so it waits for the top.
          if (deep < 0.02) {
            tooSlow.current += 1;
            quality = 1;
            resize();
            paint();
            last = 0;
            if (tooSlow.current > 1) return goPlain();
            // Something else may have kept the device busy, so it gets one more chance.
            cancelAnimationFrame(request);
            rest = window.setTimeout(function again() {
              // Half way in, the camera would rush after the scroll.
              if (visible && !shut() && scrolled() > 0.02) {
                rest = window.setTimeout(again, 500);
                return;
              }
              rest = 0;
              began = 0;
              quality = 0.64;
              if (gl.isContextLost()) return;
              resize();
              paint();
              run();
            }, 10_000);
            return;
          }
          quality = 0.6;
        }
        resize();
      }
      const step = last ? Math.min(passed, 100) / 1000 : 0;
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
      paint();
      el.dataset.live = "true";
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
        !rest &&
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
      clearTimeout(rest);
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", back);
      art.close();
      gl.deleteProgram(program);
    };
  }), [restored, shader, day, samples, dive, breeze, whole, outdoors]);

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
