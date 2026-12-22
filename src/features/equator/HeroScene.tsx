import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Scene, SCENES, type Shader } from "./heroScenes";
import { useMotionPaused } from "./motionPreference";
import "./heroDay.css";

const UPRIGHT = "(max-width:767px), (max-aspect-ratio:11/10)";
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

/** With `whole`, the camera takes the length of its section to glide in. */
export function HeroScene({ scene, whole }: { scene: Scene; whole?: boolean }) {
  const { shader: source, still, start, focus, day, samples, dive } = SCENES[scene];
  const paused = useMotionPaused();
  const canvas = useRef<HTMLCanvasElement>(null);
  // Kept between pauses, so the building carries on from where it stopped.
  const clock = useRef(start);
  const tooSlow = useRef(false);
  const [restored, setRestored] = useState(0);
  const [fetched, setFetched] = useState<Shader>();
  const shader = typeof source === "function" ? fetched : source;
  useEffect(() => {
    if (typeof source !== "function") return;
    let gone = false;
    source().then((it) => {
      if (!gone) setFetched(it);
    }, () => {}); // The still stays.
    return () => {
      gone = true;
    };
  }, [source]);

  // Phones can drop a drawing while the page is in the background. The still
  // shows until the browser hands it back.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const lost = (event: Event) => {
      event.preventDefault();
      delete el.dataset.live;
    };
    const back = () => setRestored((count) => count + 1);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", back);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", back);
    };
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !shader || tooSlow.current) return;
    if (paused) {
      // The held picture fits the window it was drawn for. In any other, the
      // still takes its place.
      const width = el.clientWidth;
      const height = el.clientHeight;
      const size = new ResizeObserver(() => {
        if (el.clientWidth !== width || el.clientHeight !== height)
          delete el.dataset.live;
      });
      size.observe(el);
      return () => size.disconnect();
    }
    // Without a graphics card the still picture stays.
    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl || gl.isContextLost()) return;
    const program = compile(gl, shader);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");

    let request = 0;
    let ready = false;
    let visible = true;
    let last = 0;
    let quality = 1;
    let slow = 0;
    let deep = -1;
    let touch = 0;
    let touching = false;
    const pointer = { x: 0.8, y: 0.5, toX: 0.8, toY: 0.5 };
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
      gl.uniform1f(at.uDay, day);
      gl.uniform1i(at.uSamples, samples[quality < 1 ? 2 : sharp >= 1.25 ? 1 : 0]);
    };
    // How far scrolling has taken the camera in, from 0 to 1.
    const scrolled = () => {
      const box = dive && el.closest(".club-opening, .ab-scene")?.getBoundingClientRect();
      if (!box) return 0;
      if (whole)
        return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - el.clientHeight)));
      // Upright, the glass has less of the picture left to close over.
      const way = el.clientHeight * dive * (upright.matches ? 0.75 : 1);
      return Math.min(1, Math.max(0, -box.top / way));
    };
    const paint = () => {
      gl.uniform1f(at.uDive, deep);
      gl.uniform1f(at.uTime, clock.current);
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
          "uPointer",
          "uTouch",
          "uSamples",
          "uUpright",
          "uDay",
          "uDive",
        ])
          at[name] = gl.getUniformLocation(program, name);
        ready = true;
        deep = scrolled();
        resize();
      }
      const passed = now - last;
      // Thirty frames a second suit the slow light. The glide follows the
      // scroll, so it gets every frame while it moves.
      const further = scrolled() - deep;
      const gliding = Math.abs(further) > 0.0005 && quality === 1;
      if (last && !gliding && passed < FRAME - 4) return;
      // Behind closed glass nobody can tell that it has stopped.
      if (last && !gliding && glass.style.getPropertyValue("--wipe") === "100%") return;
      // A device that cannot keep up gets fewer pixels, then the still picture.
      slow =
        last && passed > 45 && passed < 1000 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 12) {
        quality *= 0.8;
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
      const ease = 1 - Math.exp(-step * 2.4);
      deep += further * (1 - Math.exp(-step * 7));
      touch += ((touching ? 1 : 0) - touch) * ease;
      pointer.x += (pointer.toX - pointer.x) * ease;
      pointer.y += (pointer.toY - pointer.y) * ease;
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
      touching = event.clientY < box.bottom;
      pointer.toX = (event.clientX - box.left) / box.width;
      pointer.toY = 1 - (event.clientY - box.top) / box.height;
    };
    const leave = () => {
      touching = false;
    };
    const size = new ResizeObserver(() => {
      if (!ready || gl.isContextLost()) return;
      resize();
      paint();
    });
    const sight = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      run();
    });
    size.observe(el);
    sight.observe(el);
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", run);
      gl.deleteProgram(program);
    };
  }, [paused, restored, shader, day, samples, dive, whole]);

  return (
    <div
      className="club-film"
      style={{ "--focus": focus } as CSSProperties}
      aria-hidden="true"
    >
      <picture>
        <source
          media={UPRIGHT}
          srcSet={`/film/${still}-portrait.avif`}
          type="image/avif"
        />
        <source media={UPRIGHT} srcSet={`/film/${still}-portrait.jpg`} />
        <source srcSet={`/film/${still}.avif`} type="image/avif" />
        <img src={`/film/${still}.jpg`} alt="" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} data-dive={dive ? "" : undefined} />
      <div className="film-glass" />
      <div className="film-color" />
    </div>
  );
}
