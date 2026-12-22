import { useEffect, useRef } from "react";
import { FRAGMENT, VERTEX } from "./facadeShader";
import { useMotionPaused } from "./motionPreference";

// The building at this second is what the still pictures in public/film show,
// so the live drawing takes over from them without a jump.
const START = 19;
const UPRIGHT = "(max-width:767px), (max-aspect-ratio:11/10)";
const FRAME = 1000 / 30;
const MOST_PIXELS = 2_600_000;

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

export function HeroFacade() {
  const paused = useMotionPaused();
  const canvas = useRef<HTMLCanvasElement>(null);
  // Kept between pauses, so the building carries on from where it stopped.
  const clock = useRef(START);

  useEffect(() => {
    const el = canvas.current;
    if (!el || paused) return;
    // Without a graphics card the still picture stays.
    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl || gl.isContextLost()) return;
    const program = compile(gl);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");

    let request = 0;
    let ready = false;
    let visible = true;
    let last = 0;
    let quality = 1;
    let slow = 0;
    let touch = 0;
    let touching = false;
    const pointer = { x: 0.8, y: 0.5, toX: 0.8, toY: 0.5 };
    const at: Record<string, WebGLUniformLocation | null> = {};

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const scale =
        Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (w * h || 1))) *
        quality;
      el.width = Math.max(1, Math.round(w * scale));
      el.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(at.uRes, el.width, el.height);
      gl.uniform1i(at.uSamples, scale >= 1.5 ? 4 : 6);
    };
    const paint = () => {
      gl.uniform1f(at.uTime, clock.current);
      gl.uniform2f(at.uPointer, pointer.x, pointer.y);
      gl.uniform1f(at.uTouch, touch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const draw = (now: number) => {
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
        for (const name of ["uRes", "uTime", "uPointer", "uTouch", "uSamples"])
          at[name] = gl.getUniformLocation(program, name);
        ready = true;
        resize();
      }
      const passed = now - last;
      if (last && passed < FRAME - 4) return;
      // A device that cannot keep up gets fewer pixels, then the still picture.
      slow =
        last && passed > FRAME * 1.8 && passed < 1000
          ? slow + 1
          : Math.max(0, slow - 1);
      if (slow > 12) {
        quality *= 0.8;
        slow = 0;
        if (quality < 0.6) {
          cancelAnimationFrame(request);
          delete el.dataset.live;
          return;
        }
        resize();
      }
      const step = last ? Math.min(passed, 100) / 1000 : 0;
      last = now;
      clock.current += step;
      const ease = 1 - Math.exp(-step * 2.4);
      touch += ((touching ? 1 : 0) - touch) * ease;
      pointer.x += (pointer.toX - pointer.x) * ease;
      pointer.y += (pointer.toY - pointer.y) * ease;
      paint();
      el.dataset.live = "true";
    };
    const run = () => {
      cancelAnimationFrame(request);
      last = 0;
      if (visible && !document.hidden) request = requestAnimationFrame(draw);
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
    const lost = () => {
      cancelAnimationFrame(request);
      delete el.dataset.live;
    };

    const size = new ResizeObserver(() => {
      if (!ready) return;
      resize();
      paint();
    });
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    size.observe(el);
    sight.observe(el);
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", run);
      el.removeEventListener("webglcontextlost", lost);
      gl.deleteProgram(program);
    };
  }, [paused]);

  return (
    <div className="club-film" aria-hidden="true">
      <picture>
        <source
          media={UPRIGHT}
          srcSet="/film/facade-portrait.avif"
          type="image/avif"
        />
        <source media={UPRIGHT} srcSet="/film/facade-portrait.jpg" />
        <source srcSet="/film/facade.avif" type="image/avif" />
        <img src="/film/facade.jpg" alt="" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} />
      <div className="film-glass" />
      <div className="film-color" />
    </div>
  );
}
