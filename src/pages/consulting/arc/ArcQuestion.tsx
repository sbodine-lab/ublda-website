import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { flushSync } from "react-dom";
import gsap from "gsap";
import { holdPlace, useMotionPaused } from "../../../features/equator/motionPreference";
import { byHand, watchLoss } from "../../../features/equator/webgl";
import { insist } from "../../../lib/insist";
import { savingData } from "../../../lib/network";
import { spring } from "../flight/follow";
import { noCard, pacer } from "../webgl";
import type { Seats } from "./renderer";

// A phone on its side has no room for the scene.
const low = "(max-height:539px)";
const subscribe = (tell: () => void) => {
  const media = matchMedia(low);
  media.addEventListener("change", tell);
  return () => media.removeEventListener("change", tell);
};
/** Without WebGL, other pages start with the picture. */
let weak = false;

/** The question Arc asked, as chairs: one class around a lectern in Denver, and
    then an audience set out in the shape of the country. */
export function ArcQuestion({ link = false }: { link?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paused = useMotionPaused();
  const [failed, setFailed] = useState(weak);
  const picture = useSyncExternalStore(subscribe, () => matchMedia(low).matches || savingData() || matchMedia("(forced-colors:active)").matches, () => false);
  const still = paused || failed || picture;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (still) return;
    const el = canvas.current!;
    const stage = el.parentElement!, scene = stage.parentElement!, title = stage.querySelector("h2")!;
    const narrow = matchMedia("(max-width:767px)");
    let seats: Seats | undefined;
    let gone = false;
    // The picture is shorter than the scene.
    const giveUp = () => {
      const putBack = holdPlace(document.body);
      flushSync(() => setFailed(true));
      putBack();
    };
    let shown = -1;
    // Without a graphics card it starts with as few dots as a slow one ends up with.
    let fine = byHand() ? 0.56 : 1;
    const pace = pacer(26);
    const camera = spring(11);
    const size = () => {
      if (!seats) return;
      const { clientWidth: width, clientHeight: height } = stage;
      const most = Math.sqrt((narrow.matches ? 2_400_000 : 4_600_000) / (width * height));
      const from = title.offsetTop + title.offsetHeight;
      seats.resize({ width, height, from: from + height * 0.02, to: height * 0.965 }, Math.min(devicePixelRatio, 2, most) * fine);
      shown = -1;
    };
    const tick = (_: number, ms: number) => {
      if (!seats) return pace.rest(ms);
      if (seats.lost()) return;
      const { top, height } = scene.getBoundingClientRect();
      const way = height - stage.offsetHeight;
      const at = camera.to(-top, Math.min(ms, 60) / 1000);
      // It holds for a moment once the whole country is there.
      const progress = Math.min(1, Math.max(0, at / way / 0.88));
      if (Math.abs(progress - shown) < 0.00005) return pace.rest(ms);
      if (pace.behind(ms) && fine > 0.45) {
        fine *= 0.75;
        size();
      }
      shown = progress;
      seats.draw(progress);
      el.dataset.live = "";
    };
    let seen = false;
    const watch = new IntersectionObserver((entries) => {
      // Turning a phone sends two readings at once. The last one is true now.
      const here = entries.at(-1)!.isIntersecting;
      if (here === seen) return;
      seen = here;
      if (seen) {
        void load();
        // Someone who comes back finds it as it is there, not on its way.
        camera.set(-scene.getBoundingClientRect().top);
        gsap.ticker.add(tick);
      } else gsap.ticker.remove(tick);
    }, { rootMargin: "60% 0px" });
    let asked = false;
    let dropped = false;
    const load = async () => {
      if (asked) return;
      asked = true;
      try {
        const { createSeats } = await insist(() => import("./renderer"));
        if (gone) return;
        seats = await createSeats(el, narrow.matches, () => gone);
        size();
      } catch (error) {
        weak ||= error === noCard;
        // A drawing that was taken away halfway comes back by itself.
        if (!gone && !dropped) giveUp();
      }
    };
    watch.observe(scene);
    const sizing = new ResizeObserver(() => {
      const was = shown;
      size();
      // A canvas that changes size is empty, so it is drawn again before anyone sees it.
      if (seats && was >= 0) seats.draw((shown = was));
    });
    sizing.observe(stage);
    sizing.observe(title);
    const unwatch = watchLoss(el, {
      lost: () => { dropped = true; delete el.dataset.live; },
      found: () => setAttempt((n) => n + 1),
      over: giveUp,
    });
    return () => {
      gone = true;
      watch.disconnect();
      sizing.disconnect();
      gsap.ticker.remove(tick);
      unwatch();
      delete el.dataset.live;
      // Development mounts twice on one canvas, which has to keep its context.
      setTimeout(() => {
        if (!el.isConnected) seats?.end();
      });
    };
  }, [still, attempt]);
  return (
    <section className="program-arc" aria-labelledby="arc-title" data-still={still}>
      <div className="arc-scene">
        <div className="arc-stage">
          <h2 id="arc-title">Could Arc University reach a national audience?</h2>
          {still ? (
            <picture>
              <source media="(max-width:767px)" type="image/avif" srcSet="/consulting/arc-seats-mobile.avif" width={988} height={663} />
              <source media="(max-width:767px)" srcSet="/consulting/arc-seats-mobile.webp" width={988} height={663} />
              <source type="image/avif" srcSet="/consulting/arc-seats.avif" />
              <img src="/consulting/arc-seats.webp" alt="" width={1600} height={940} loading="lazy" decoding="async" />
            </picture>
          ) : (
            <canvas ref={canvas} aria-hidden="true" />
          )}
        </div>
      </div>
      <div className="arc-ask">
        <img src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores" />
        <div>
          <p>Arc Thrift Stores is based in Colorado. It asked UBLDA whether an online version of Arc University, its education program for employees, could reach learners nationwide and cover its costs.</p>
          {link && <Link className="club-btn is-navy" to="/consulting/work">Read about the project</Link>}
        </div>
      </div>
    </section>
  );
}
