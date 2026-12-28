import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMotionPaused } from "./motionPreference";
import { insist } from "../../lib/insist";
import type { Stage } from "./stories/models/engine";
import { useSaver, watchLoss } from "./webgl";
import "./community.css";

/** How long the building takes to go up, however fast the page is scrolled. */
const BUILD = 24_000;

/** Waits until the reader stops scrolling for a moment, or two seconds at most.
    Making the model takes a few frames, which would show in the scroll. */
const quiet = () => new Promise<void>((done) => {
  let timer = 0;
  const finish = () => { clearTimeout(timer); clearTimeout(limit); removeEventListener("scroll", wait); done(); };
  const wait = () => { clearTimeout(timer); timer = setTimeout(finish, 200); };
  const limit = setTimeout(finish, 2000);
  addEventListener("scroll", wait, { passive: true });
  wait();
});

/** A paper model of Ross that goes up one floor at a time, once, while it is on
    screen. With motion off or Data Saver on, a picture of the finished building stands in. */
function Building() {
  const paused = useMotionPaused();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const saver = useSaver();
  const still = paused || failed || saver;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const built = useRef(0);

  useEffect(() => {
    if (still) return;
    const holder = box.current!, surface = canvas.current!;
    let stage: Stage | undefined, gone = false, dropped = false, started = false, inSight = false, frame = 0, last = 0;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = holder, wide = w > 899;
      const left = wide ? w * 0.4 : 0, size = Math.min((w - left) * (wide ? 0.98 : 1.04), h);
      stage?.resize(w, h, { left: left + (w - left - size) / 2, top: h - size * 1.02, size });
    };
    const build = (now: number) => {
      // A slow frame slows the building down. It never jumps ahead.
      built.current = Math.min(1, built.current + (last ? Math.min(now - last, 50) : 0) / BUILD);
      last = now;
      stage?.show("home", built.current, 0);
      if (built.current === 1) setFinished(true);
      frame = inSight && built.current < 1 ? requestAnimationFrame(build) : 0;
    };
    const go = () => { if (stage && inSight && !frame) { last = 0; frame = requestAnimationFrame(build); } };
    const start = async () => {
      started = true;
      try {
        const [{ createStage }, { models }] = await insist(() => Promise.all([import("./stories/models/engine"), import("./stories/models/roadmap")]));
        await quiet();
        if (gone) return;
        const made = createStage(surface, models);
        stage = made;
        made.watch(inSight);
        await made.warm("home");
        if (gone) return;
      } catch {
        if (!gone && !dropped) setFailed(true); // no WebGL, or the model didn't load
        return;
      }
      sizes.observe(holder);
      fit();
      go();
      setReady(true);
    };
    const sizes = new ResizeObserver(fit);
    const unwatch = watchLoss(surface, {
      lost: () => { dropped = true; stage?.watch(false); setReady(false); },
      found: () => setAttempt((n) => n + 1),
      over: () => setFailed(true), // the picture takes over
    });
    const near = new IntersectionObserver((seen) => { if (seen.at(-1)!.isIntersecting && !started) void start(); }, { rootMargin: "2400px 0px" });
    const inView = new IntersectionObserver((seen) => { inSight = seen.at(-1)!.isIntersecting; stage?.watch(inSight); go(); }, { threshold: 0.3 });
    near.observe(holder); inView.observe(holder);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      unwatch();
      near.disconnect(); inView.disconnect(); sizes.disconnect();
      stage?.dispose();
      setReady(false);
    };
  }, [still, attempt]);
  // Once it stands, the picture also fills in while the model is made again.
  const picture = still || (finished && !ready);

  return (
    <div className="growing-art" ref={box} role="img" aria-label="A paper model of the Ross building goes up one floor at a time. Each floor fills with people and the UBLDA mark lands on the roof.">
      {picture && <img src="/stories/roadmap/home.webp" alt="" width="1200" height="1200" loading="lazy" decoding="async" />}
      {!still && <canvas ref={canvas} />}
    </div>
  );
}

/** The way into the roadmap. */
export function Growing() {
  return (
    <section className="growing" aria-labelledby="growing-h">
      <div>
        <h2 id="growing-h">Where we’re going</h2>
        <p>
          We started in January 2026 and have a lot left to do. We are looking for
          motivated people to build UBLDA with us.
        </p>
        <Link className="club-btn" to="/roadmap">See our roadmap</Link>
      </div>
      <Building />
    </section>
  );
}
