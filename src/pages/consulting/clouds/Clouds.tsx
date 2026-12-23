import { useEffect, useRef, useState } from "react";
import { useMotionPaused } from "../../../features/equator/motionPreference";
import type { Clouds as Drawing } from "./renderer";
import { climb } from "./climb";
import { climbing, mist, smooth } from "./layout";

type View = (time: number, aspect: number) => Parameters<Drawing["draw"]>[0] | undefined;

/** The climb from the courtyard into the clouds and out above them. */
const upwards: View = (time, aspect) => {
  const p = climb.progress;
  if (p < 0.06) return;
  const out = smooth(0.5, 0.75, p);
  return {
    clouds: climbing(p, time, aspect),
    mist: mist(p),
    flight: p * 3.1 + time * 0.012,
    time,
    air: [0.62 + 0.13 * out, 0.78 + 0.08 * out, 0.94 + 0.03 * out],
    light: [0.93, 0.96, 0.985],
    // The lowest clouds turn into the page that follows.
    paper: p > 0.5 ? [-0.78, -1] : [-2, -3],
  };
};

const VIEWS = { upwards };
const saving = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Clouds drawn over a picture. They arrive once the page has settled, and
    without a graphics card, on Save-Data or when paused the picture is enough. */
export function Clouds({ view }: { view: keyof typeof VIEWS }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paused = useMotionPaused();
  const clock = useRef(20);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const el = canvas.current!;
    if (paused || saving()) return;
    let drawing: Drawing | undefined;
    let gone = false;
    let asked = false;
    let visible = false;
    let request = 0;
    let last = 0;
    let slow = 0;
    let quality = 1;
    const size = () => {
      const phone = matchMedia("(max-width:767px)").matches;
      const most = Math.sqrt((phone ? 700_000 : 2_100_000) / (el.clientWidth * el.clientHeight || 1));
      drawing?.resize(Math.min(devicePixelRatio, 1.5, most) * quality);
    };
    const draw = (now: number) => {
      request = 0;
      if (!drawing || !visible || document.hidden || drawing.lost()) return;
      request = requestAnimationFrame(draw);
      const step = last ? now - last : 0;
      last = now;
      clock.current += Math.min(step, 100) / 1000;
      const frame = VIEWS[view](clock.current, el.width / el.height);
      if (!frame) {
        delete el.dataset.live;
        return;
      }
      drawing.draw(frame);
      el.dataset.live = "";
      // Fewer pixels when the phone or laptop cannot keep up, then none. Phones
      // saving power draw 30 frames a second, which is fine.
      slow = step > 42 && step < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow < 24) return;
      slow = 0;
      quality *= 0.7;
      if (quality < 0.4) {
        delete el.dataset.live;
        visible = false;
      } else size();
    };
    const wake = () => {
      last = 0;
      if (!request) request = requestAnimationFrame(draw);
    };
    const start = async () => {
      if (asked || gone) return;
      asked = true;
      try {
        const { createClouds } = await import("./renderer");
        if (gone) return;
        const made = await createClouds(el, matchMedia("(max-width:767px)").matches);
        if (gone) return;
        drawing = made;
        size();
        wake();
      } catch {
        /* The picture behind stays as it is. */
      }
    };
    // Fetched when the first view is up and the browser has nothing else to do.
    let idle = 0;
    const settled = () => {
      idle = window.setTimeout(start, 900);
    };
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        if (document.readyState === "complete") settled();
        else addEventListener("load", settled, { once: true });
      },
      { rootMargin: "150% 0px" },
    );
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && quality >= 0.4;
      if (visible) wake();
    });
    const sizing = new ResizeObserver(size);
    const lost = (event: Event) => {
      event.preventDefault();
      delete el.dataset.live;
    };
    const found = () => setAttempt((n) => n + 1);
    near.observe(el);
    sight.observe(el);
    sizing.observe(el);
    document.addEventListener("visibilitychange", wake);
    addEventListener("scroll", start, { once: true, passive: true });
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", found);
    return () => {
      gone = true;
      cancelAnimationFrame(request);
      clearTimeout(idle);
      near.disconnect();
      sight.disconnect();
      sizing.disconnect();
      removeEventListener("load", settled);
      removeEventListener("scroll", start);
      document.removeEventListener("visibilitychange", wake);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", found);
      delete el.dataset.live;
      // Browsers keep only a few drawings alive, so a page left behind gives its up.
      setTimeout(() => {
        if (!el.isConnected) drawing?.end();
      });
    };
  }, [paused, view, attempt]);
  return <canvas ref={canvas} className="clouds" aria-hidden="true" />;
}
