import { useEffect, useRef, useState } from "react";
import { insist } from "../../../lib/insist";
import { savingData } from "../../../lib/network";
import { lookForKept, strain } from "../lighter";
import { useMotionPaused } from "../motionPreference";
import { useFading } from "../sky/changing";
import { Falls } from "../sky/Falls.tsx";
import { weatherOf } from "../sky/ground";
import { useSky, watchWeather } from "../sky/useSky";
import type { State } from "./endScene";
import { FOLDER, UPRIGHT } from "./endView";
import { lean } from "./lean";

/** The end of every page: the 6th floor gallery at Ross, looking out over Ann
    Arbor at the hour and in the weather there now. */
export function EndScene() {
  const paused = useMotionPaused();
  const sky = useSky(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const state = useRef<State>(undefined);
  const wake = useRef<() => void>(undefined);
  // Nothing loads until the reader is about a screen away.
  const [near, setNear] = useState(false);
  const [close, setClose] = useState(false);
  const [restored, setRestored] = useState(0);
  // The camera won't move, so the page moves the picture: one that is drawn, or the still.
  const [resting, setResting] = useState<"drawn" | "still">();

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
      delete el.dataset.dry;
      strain();
    };
    const found = () => setRestored((count) => count + 1);
    sight.observe(el);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", found);
    return () => {
      sight.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", found);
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
    const load = savingData() ? Promise.reject() : Promise.all([insist(() => import("./endScene")), lookForKept()]);
    load.then(([{ startScene }]) => {
      if (gone) return;
      scene = startScene(canvas.current!, () => state.current!, { settled: (drawn) => setResting(drawn ? "drawn" : "still") });
      wake.current = scene?.wake;
      setResting(scene ? undefined : "still");
    }).catch(() => setResting("still"));
    return () => {
      gone = true;
      wake.current = undefined;
      scene?.stop();
    };
  }, [near, restored]);

  useEffect(() => (resting && !paused ? lean(canvas.current!.parentElement!) : undefined), [resting, paused]);

  // The words are white until the sun is nearly up, so they need the dark still.
  const still = near && sky ? `${FOLDER}still-${sky.bright ? sky.hour : "night"}${sky.light.settled > 0.5 ? "-snow" : ""}` : undefined;
  const weather = sky ? weatherOf(sky.light, sky.light.settled > 0.5 ? "snow" : "bare") : "fair";
  const under = still && still + (weather === "fair" ? "" : `-${weather}`);
  useFading(picture, under);
  return (
    <div className="end-scene" data-still={paused ? "" : undefined} data-resting={resting} aria-hidden="true">
      {still && (
        <picture>
          <source media={UPRIGHT} srcSet={`${under}-portrait.avif`} type="image/avif" />
          <source media={UPRIGHT} srcSet={`${still}-portrait.jpg`} />
          <source srcSet={`${under}.avif`} type="image/avif" />
          <img ref={picture} src={`${still}.jpg`} alt="" decoding="async" />
        </picture>
      )}
      <canvas ref={canvas} />
      {near && <Falls over={canvas} light={sky?.light} />}
    </div>
  );
}
