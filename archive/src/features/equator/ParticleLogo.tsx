import { useLayoutEffect, useRef } from "react";
import logoSource from "../../../public/logo-mark.svg?raw";
import { useMotionPaused } from "./motionPreference";

type Particle = { x: number; y: number; color: string; seed: number; strand: number; along: number };
let sampledLogo: Promise<Particle[]> | undefined;

/** Sample the actual artwork so the flock retains the club's exact silhouette. */
function getParticles() {
  return (sampledLogo ??= new Promise<Particle[]>((resolve, reject) => {
    const image = new Image();
    const source = logoSource.replace(
      'width="1000" height="1000"',
      'width="460" height="460" viewBox="275 285 460 460"',
    );
    image.onload = () => {
      const sample = document.createElement("canvas");
      sample.width = sample.height = 460;
      const context = sample.getContext("2d", { willReadFrequently: true });
      if (!context) return reject(new Error("Canvas unavailable"));
      context.drawImage(image, 0, 0, 460, 460);
      const { data } = context.getImageData(0, 0, 460, 460);
      const points: Particle[] = [];
      for (let y = 3; y < 460; y += 6) {
        for (let x = 3; x < 460; x += 6) {
          const seed = ((x * 73856093) ^ (y * 19349663)) >>> 0;
          const px = Math.min(459, x + (seed % 3) - 1);
          const py = Math.min(459, y + ((seed >>> 3) % 3) - 1);
          const index = (py * 460 + px) * 4;
          if (data[index + 3] < 180) continue;
          points.push({
            x: px,
            y: py,
            seed: (seed % 10000) / 10000,
            along: 0.84 * (py / 460) + 0.16 * (seed / 2 ** 32),
            // Keep the blue, teal and gold parts of the mark together in flight.
            strand: data[index] > 160 ? 1 : data[index + 1] > 125 ? 0 : -1,
            color: `rgb(${data[index]},${data[index + 1]},${data[index + 2]})`,
          });
        }
      }
      resolve(points);
    };
    image.onerror = reject;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  }));
}

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

// Zero velocity and acceleration at both ends of the final material transition.
const settle = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Three strands sweep through one another, then gather into the original SVG.
const entranceDuration = 2.25;

function drawEntrance(
  ink: CanvasRenderingContext2D,
  particles: Particle[],
  seconds: number,
  fleckScale: number,
) {
  const progress = seconds / entranceDuration;
  const spread = 1 - smooth(progress / 0.89);
  const sweep = 2.7 * smooth(progress / 0.75);
  for (const { x, y, strand, along, seed, color } of particles) {
    const phase = along * 5.4 - sweep + strand * 1.55;
    const arc = Math.sin(phase);
    const depth = Math.cos(phase);
    const flight = 1 - settle((progress - 0.27 * along - 0.04 * seed) / 0.65);
    const startX = (along - 0.5) * 540 + strand * 14;
    const startY = 112 * arc + (seed - 0.5) * (35 + 44 * depth ** 2);
    const radius = (2.7 + seed - spread * 1.3 + depth * 0.35) * fleckScale;
    ink.fillStyle = color;
    ink.globalAlpha = 0.80 + depth * 0.18;
    ink.beginPath();
    ink.ellipse(
      300 + (x - 230) * (456 / 460) * (1 - flight) + startX * flight,
      300 + (y - 230) * (456 / 460) * (1 - flight) + startY * flight,
      radius * (1 + 1.7 * spread),
      radius * (0.95 - 0.23 * spread),
      Math.atan(1.25 * depth) * flight,
      0,
      Math.PI * 2,
    );
    ink.fill();
  }
  ink.globalAlpha = 1;
}

export function ParticleLogo({ colored = false }: { colored?: boolean }) {
  const paused = useMotionPaused();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !parent || !context) return;
    const staticMark = parent.querySelector<HTMLElement>(".eq-particle-static");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let particles: Particle[] = [];
    let frame = 0;
    let disposed = false;
    let visible = false;
    let elapsed = 0;
    let previous = 0;
    let lastPaint = 0;
    let pointerX = 0;
    let pointerY = 0;
    let aimX = 0;
    let aimY = 0;
    let fleckScale = 1;
    // Keep the vector visible for reduced motion and when sampling fails.
    if (colored && staticMark && !paused && !motion.matches) staticMark.style.opacity = "0";
    const resize = new ResizeObserver(([entry]) => {
      // Keep individual flecks legible when the canvas is scaled down on phones.
      fleckScale = Math.max(1, Math.min(2, 380 / entry.contentRect.width));
      if (particles.length && (paused || motion.matches)) paint(0, true);
    });

    const size = Math.round(600 * Math.min(devicePixelRatio || 1, 1.5));
    canvas.width = canvas.height = size;
    context.setTransform(size / 600, 0, 0, size / 600, 0, 0);
    resize.observe(parent);

    const paint = (seconds: number, still = false) => {
      context.clearRect(0, 0, 600, 600);
      if (colored) {
        const solid = still ? 1 : settle((seconds / entranceDuration - 0.71) / 0.29);
        if (staticMark) staticMark.style.opacity = String(solid);
        // Keep the strands dense until the vector can cover the spaces between them.
        canvas.style.opacity = String(1 - solid ** 3);
        if (solid < 1) drawEntrance(context, particles, seconds, fleckScale);
        return;
      }

      // The white marks in the other sections keep their continuous wave.
      if (staticMark) staticMark.style.opacity = "0";
      canvas.style.opacity = "1";
      const cycle = seconds % 16;
      const disperse = still || cycle < 3 ? 0
        : cycle < 8 ? smooth((cycle - 3) / 5)
        : cycle < 10 ? 1 : 1 - smooth((cycle - 10) / 6);
      const ink = context;
      pointerX += (aimX - pointerX) * 0.04;
      pointerY += (aimY - pointerY) * 0.04;
      for (const point of particles) {
        const seed = point.seed;
        const sx = (point.x - 230) * 1.06;
        const sy = (point.y - 230) * 1.06;
        const phase = seed * Math.PI * 2;
        const depth = Math.sin(phase + seconds * 0.45);
        const ripple = Math.sin(
          point.x * 0.021 + seconds * 1.8 + point.y * 0.008,
        );
        const flutter = still ? 0 : Math.sin(seconds * 2.5 + phase);
        const waveX = sx * 0.87 + 45 * Math.sin(phase + seconds * 0.42);
        const waveY =
          83 * Math.sin(sx * 0.012 + seconds * 0.7) + (seed - 0.5) * 85;
        const x =
          300 +
          sx * (1 - disperse) +
          waveX * disperse +
          ripple * 15 * disperse +
          pointerX * depth;
        const y =
          300 +
          sy * (1 - disperse) +
          waveY * disperse +
          flutter * 10 * (disperse + 0.12) +
          pointerY * depth;
        const radius = (0.75 + seed * 0.85 + (depth + 1) * 0.22) * fleckScale;
        ink.globalAlpha = 0.48 + (depth + 1) * 0.22;
        ink.fillStyle = "#ffffff";
        // Short elliptical strokes capture the original bird's feather-like texture.
        ink.beginPath();
        ink.ellipse(
          x,
          y,
          radius * (1.2 + disperse * 1.5),
          radius * 0.65,
          ripple * 0.6 + disperse * Math.cos(phase + seconds) * 0.6,
          0,
          Math.PI * 2,
        );
        ink.fill();
      }
      ink.globalAlpha = 1;
    };
    const tick = (now: number) => {
      if (disposed || !visible || document.hidden || paused || motion.matches) {
        frame = 0;
        return;
      }
      if (previous) elapsed += Math.min((now - previous) / 1000, 0.08);
      previous = now;
      if (colored && elapsed >= entranceDuration) {
        paint(0, true);
        frame = 0;
        return;
      }
      const interval = 1000 / (colored ? 60 : 30);
      if (now - lastPaint >= interval) {
        paint(elapsed);
        lastPaint = now - ((now - lastPaint) % interval);
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (!particles.length) return;
      if (paused || motion.matches) paint(0, true);
      else if (visible && !document.hidden && (!colored || elapsed < entranceDuration)) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.05 },
    );
    observer.observe(parent);
    const pointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = parent.getBoundingClientRect();
      aimX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 12;
      aimY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 12;
    };
    const leave = () => {
      aimX = aimY = 0;
    };
    if (!colored) {
      parent.addEventListener("pointermove", pointer);
      parent.addEventListener("pointerleave", leave);
    }
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    getParticles()
      .then((artwork) => {
        if (disposed) return;
        particles = artwork;
        parent.dataset.particlesReady = "true";
        paint(0, paused || motion.matches);
        sync();
      })
      .catch(() => {
        if (!disposed && staticMark) staticMark.style.opacity = "1";
      });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      parent.removeEventListener("pointermove", pointer);
      parent.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [colored, paused]);
  return (
    <canvas ref={canvasRef} className="eq-particle-canvas" aria-hidden="true" />
  );
}
