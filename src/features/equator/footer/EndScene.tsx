import { useEffect, useRef, useState } from "react";
import { useMotionPaused } from "../motionPreference";
import { useSky, watchWeather } from "../sky/useSky";
import type { State } from "./endScene";
import { FOLDER, UPRIGHT } from "./endView";

const saving = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** The end of every page: the 6th floor gallery at Ross, looking out over Ann
    Arbor at the hour and in the weather there now. */
export function EndScene() {
  const paused = useMotionPaused();
  const sky = useSky(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<State>(undefined);
  const wake = useRef<() => void>(undefined);
  // Nothing loads until the reader is about a screen away.
  const [near, setNear] = useState(false);
  const [close, setClose] = useState(false);
  const [restored, setRestored] = useState(0);
  // Nothing will be drawn, so the still scrolls with the page.
  const [plain, setPlain] = useState(false);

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
    // Phones can drop a drawing while the page is in the background. The still
    // shows until the browser hands it back.
    const lost = (event: Event) => {
      event.preventDefault();
      delete el.dataset.live;
    };
    const found = () => setRestored((count) => count + 1);
    sight.observe(el);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", found);
    return () => {
      sight.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", found);
      // Browsers keep only a few drawings alive, so a page left behind gives its up.
      setTimeout(() => {
        if (!el.isConnected) el.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      });
    };
  }, []);
  useEffect(() => (close ? watchWeather() : undefined), [close]);

  useEffect(() => {
    if (sky) state.current = { held: paused, sky };
    wake.current?.();
  }, [paused, sky]);

  useEffect(() => {
    if (!near) return;
    let gone = false;
    let scene: ReturnType<typeof import("./endScene").startScene>;
    const load = saving() ? Promise.reject() : import("./endScene");
    load.then(({ startScene }) => {
      if (gone) return;
      scene = startScene(canvas.current!, () => state.current!);
      wake.current = scene?.wake;
      setPlain(!scene);
    }).catch(() => setPlain(true));
    return () => {
      gone = true;
      wake.current = undefined;
      scene?.stop();
    };
  }, [near, restored]);

  const still = near && sky ? `${FOLDER}still-${sky.hour}` : undefined;
  return (
    <div className="end-scene" data-still={plain || paused ? "" : undefined} aria-hidden="true">
      {still && (
        <picture>
          <source media={UPRIGHT} srcSet={`${still}-portrait.avif`} type="image/avif" />
          <source media={UPRIGHT} srcSet={`${still}-portrait.jpg`} />
          <source srcSet={`${still}.avif`} type="image/avif" />
          <img src={`${still}.jpg`} alt="" decoding="async" />
        </picture>
      )}
      <canvas ref={canvas} />
    </div>
  );
}
