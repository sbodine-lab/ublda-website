import { type CSSProperties, useEffect, useRef, useState } from "react";
import { gallery, sparing } from "./art";
import { type Scene, SCENES, type Shader } from "./heroScenes";
import { useMotionPaused } from "./motionPreference";
import { between, type Light } from "./sky/light";
import { plates } from "./sky/plates";
import { shootingStars, stillness } from "./sky/stillness";
import { UPRIGHT } from "./sky/upright";
import { awaitingWeather, useSky, watchWeather } from "./sky/useSky";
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
    `whole` it takes the length of its section to do it. With `back` it comes
    back out as the picture arrives. */
export function HeroScene({ scene, whole, back }: { scene: Scene; whole?: boolean; back?: boolean }) {
  const { shader: source, still, start, focus, day, samples, dive, outdoors, night } = SCENES[scene];
  const paused = useMotionPaused();
  const sky = useSky(outdoors, night);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<WebGL2RenderingContext>(null);
  // Kept between pauses, so the building carries on from where it stopped.
  const clock = useRef(start);
  const tooSlow = useRef(false);
  const held = useRef(paused);
  const light = useRef(sky?.light);
  const wake = useRef<() => void>(undefined);
  const [restored, setRestored] = useState(0);
  // A picture further down is only drawn once the reader gets near it.
  const [near, setNear] = useState(!back);
  const [close, setClose] = useState(!back);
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
      (entries) => {
        const seen = entries[entries.length - 1].isIntersecting;
        setClose(seen);
        if (seen) setNear(true);
      },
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
    wake.current?.();
  }, [paused, sky]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !shader || !near || tooSlow.current || (shader.ART && sparing())) return;
    // Without a graphics card the still picture stays.
    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
    drawing.current = gl;
    if (!gl || gl.isContextLost()) return;
    const program = compile(gl, shader);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const art = gallery(gl, program);
    const clouds = shader.ART && outdoors ? plates(art) : undefined;

    let request = 0;
    let ready = false;
    let visible = true;
    let last = 0;
    let quality = 1;
    let slow = 0;
    let deep = -1;
    let touch = 0;
    let touching = false;
    // The still waits a moment for the weather, so rain or snow is there from
    // the start and doesn't arrive over a clear sky.
    const patience = performance.now() + 1200;
    let shown: Light | undefined;
    // The wind carries the clouds, so their path adds up over time.
    let drift = clock.current * 1.6;
    const idle = stillness();
    const falling = outdoors ? shootingStars() : undefined;
    // The light trails the pointer in two steps, so it starts and stops softly.
    const pointer = { x: 0.8, y: 0.5, midX: 0.8, midY: 0.5, toX: 0.8, toY: 0.5 };
    const at: Record<string, WebGLUniformLocation | null> = {};
    const upright = matchMedia(UPRIGHT);
    const glass = el.parentElement!.querySelector<HTMLElement>(".film-glass")!;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const sharp = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt(MOST_PIXELS / (w * h || 1)),
      );
      const scale = sharp * quality;
      el.width = Math.max(1, Math.round(w * scale));
      el.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(at.uRes, el.width, el.height);
      gl.uniform1i(at.uUpright, upright.matches ? 1 : 0);
      gl.uniform1i(at.uSamples, samples[quality < 1 ? 2 : sharp >= 1.25 ? 1 : 0]);
    };
    // How far scrolling has taken the camera in, from 0 to 1.
    const scrolled = () => {
      if (!dive || held.current) return 0;
      const part = (way: number, of: number) => Math.min(1, Math.max(0, way / Math.max(1, of)));
      if (back) {
        // The page can end before the whole picture is on the screen.
        const { top } = el.getBoundingClientRect();
        const end = el.closest("footer")!.getBoundingClientRect().bottom;
        return 0.9 * (1 - part(innerHeight - top, Math.min(end - top, innerHeight) * 0.96));
      }
      const box = el.closest(".club-opening, .ab-scene")?.getBoundingClientRect();
      if (!box) return 0;
      if (whole) return part(-box.top, box.height - el.clientHeight);
      // Upright, the glass has less of the picture left to close over.
      return part(-box.top, el.clientHeight * dive * (upright.matches ? 0.75 : 1));
    };
    // The sky changes slowly when the weather arrives or the hour moves on.
    const settle = (step: number) => {
      const next = light.current;
      if (!next) return;
      const change = clouds?.turn(next.cover, held.current ? undefined : step);
      if (change) gl.uniform1f(at.uForming, change.forming);
      if (shown === next && !change) return;
      // After hours in the background the moon has moved on, so it is simply there.
      const leapt = !!shown && Math.hypot(next.moon[0] - shown.moon[0], next.moon[1] - shown.moon[1]) > 0.04;
      shown = shown && !held.current && !leapt ? between(shown, next, 1 - Math.exp(-step * 1.1)) : next;
      for (const [key, value] of Object.entries(shown)) {
        const name = "u" + key[0].toUpperCase() + key.slice(1);
        const place = (at[name] ??= gl.getUniformLocation(program, name));
        if (key === "cover" && clouds) gl.uniform1f(place, clouds.within(shown.cover));
        else if (typeof value === "number") gl.uniform1f(place, value);
        else gl.uniform3f(place, ...value);
      }
    };
    const paint = () => {
      gl.uniform1f(at.uDive, deep);
      gl.uniform1f(at.uTime, clock.current);
      gl.uniform1f(at.uDrift, drift);
      gl.uniform2f(at.uPointer, pointer.x, pointer.y);
      gl.uniform1f(at.uTouch, touch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
          "uTime",
          "uDrift",
          "uPointer",
          "uTouch",
          "uSamples",
          "uUpright",
          "uDive",
          "uAge",
          "uPath",
          "uForming",
        ])
          at[name] = gl.getUniformLocation(program, name);
        gl.uniform1f(gl.getUniformLocation(program, "uDay"), day);
        gl.uniform1f(at.uAge, -1);
        gl.uniform1f(at.uForming, 1);
        ready = true;
        deep = scrolled();
        resize();
      }
      // Pictures are handed over one a frame. If one can't be had, the still stays.
      const states = shader.ART?.map(art.state) ?? [];
      if (states.includes("missing")) return cancelAnimationFrame(request);
      const busy = art.receive();
      if (outdoors && !el.dataset.live && awaitingWeather() && performance.now() < patience) return;
      if (clouds && !el.dataset.live) {
        const first = clouds.open(light.current!.cover);
        if (first === "missing") return cancelAnimationFrame(request);
        if (first !== "here") return;
      }
      if (busy || states.some((state) => state !== "here")) return;
      if (held.current) {
        // Paused, or motion is turned down: one picture of this sky.
        cancelAnimationFrame(request);
        deep = 0;
        settle(0);
        gl.uniform1f(at.uAge, -1);
        paint();
        el.dataset.live = "true";
        // Clouds of another kind may still be on their way.
        if (clouds && !clouds.settled(light.current!.cover)) request = requestAnimationFrame(draw);
        return;
      }
      const passed = now - last;
      // Thirty frames a second suit the slow light. The glide follows the
      // scroll, so it gets every frame while it moves.
      const further = scrolled() - deep;
      const still = idle.seconds(now);
      const clear = !!shown && deep < 0.05 && shown.day < 0.01 &&
        shown.cover < 0.5 && !(shown.rain + shown.snow + shown.fog);
      const star = falling?.(now, still, clear, !!shown && shown.moon[2] > 0);
      const gliding = (!!star || Math.abs(further) > 0.0005) && quality === 1;
      // A page left open for minutes draws half as often.
      const pace = still > 300 ? 2 : 1;
      if (last && !gliding && passed < FRAME * pace - 4) return;
      // Behind closed glass nobody can tell that it has stopped.
      if (last && !gliding && glass.style.getPropertyValue("--wipe") === "100%") return;
      // A device that cannot keep up gets fewer pixels, then the still picture.
      // One without a graphics card shows it in a few frames.
      const crawling = passed > 180;
      slow = last && passed > 45 * pace ? slow + (crawling ? 4 : 1) : Math.max(0, slow - 1);
      if (slow > 12) {
        quality *= crawling ? 0.5 : 0.8;
        slow = 0;
        if (quality < 0.6) {
          // Close up, the still would be a jump back, so that waits for the top.
          if (deep < 0.02) {
            tooSlow.current = true;
            stop();
            return;
          }
          quality = 0.6;
        }
        resize();
      }
      const step = last ? Math.min(passed, 100) / 1000 : 0;
      last = now;
      clock.current += step;
      drift += step * (1 + 3 * (shown?.wind ?? 0.2));
      const ease = 1 - Math.exp(-step * 5);
      deep += further * (1 - Math.exp(-step * 7));
      touch += ((touching ? 1 : 0) - touch) * (1 - Math.exp(-step * 2.4));
      pointer.midX += (pointer.toX - pointer.midX) * ease;
      pointer.midY += (pointer.toY - pointer.midY) * ease;
      pointer.x += (pointer.midX - pointer.x) * ease;
      pointer.y += (pointer.midY - pointer.y) * ease;
      settle(step);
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
        !tooSlow.current &&
        !gl.isContextLost() &&
        visible &&
        !document.hidden
      )
        request = requestAnimationFrame(draw);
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
      if (!shader.ART?.some((it) => art.state(it) !== "here")) return paint();
      // Turned on its side a screen may need another picture. The still shows until it is here.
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
    document.addEventListener("visibilitychange", run);
    return () => {
      wake.current = undefined;
      idle.stop();
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", run);
      art.close();
      gl.deleteProgram(program);
    };
  }, [restored, shader, near, day, samples, dive, whole, back, outdoors]);

  const name = sky && sky.hour !== "night" ? `${still}-${sky.hour}` : still;
  return (
    <div
      className="club-film"
      style={{ "--focus": focus } as CSSProperties}
      aria-hidden="true"
    >
      <picture>
        <source
          media={UPRIGHT}
          srcSet={`/film/${name}-portrait.avif`}
          type="image/avif"
        />
        <source media={UPRIGHT} srcSet={`/film/${name}-portrait.jpg`} />
        <source srcSet={`/film/${name}.avif`} type="image/avif" />
        {back ? (
          <img src={`/film/${name}.jpg`} alt="" loading="lazy" />
        ) : (
          <img src={`/film/${name}.jpg`} alt="" fetchPriority="high" />
        )}
      </picture>
      <canvas ref={canvas} data-dive={dive ? "" : undefined} />
      <div className="film-glass" />
      <div className="film-color" />
    </div>
  );
}
