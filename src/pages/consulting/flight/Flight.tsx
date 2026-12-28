import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { holdPlace, useMotionPaused } from "../../../features/equator/motionPreference";
import { byHand } from "../../../features/equator/webgl";
import { bring, insist } from "../../../lib/insist";
import { savingData } from "../../../lib/network";
import { noCard, pacer } from "../webgl";
import { follow, placeOn, spring, type Page } from "./follow";
import { isUpright, shot } from "./path";
import type { Flight as Drawing, Frame, Ground } from "./renderer";
import { setFlightStatus } from "./status";

/** Settings that ask for the pictures instead. A slow line doesn't: the sky is
    20 KB of code and is worked out on the device. */
const plain = () => savingData() || matchMedia("(forced-colors: active)").matches;
/** Drawing has failed for good, so other pages start with the pictures. */
let weak = false;
/** The largest dots the clouds are drawn in. */
const COARSE = 0.26;
const isPhone = () => matchMedia("(max-width:767px)").matches;

/** Where the opening's photograph sits, and the calm blue behind its words. */
function onThePage() {
  const [sky, building] = ["sky", "building"].map((name) => document.querySelector<HTMLImageElement>(`.ross-${name} img`));
  if (!sky || !building) return;
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = building;
  let frame: Frame = [x, y, w, h];
  if (building.naturalWidth && getComputedStyle(building).objectFit === "cover") {
    const scale = Math.max(w / building.naturalWidth, h / building.naturalHeight);
    const wide = building.naturalWidth * scale, tall = building.naturalHeight * scale;
    frame = [x + (w - wide) / 2, y + (h - tall) * 0.12, wide, tall];
  }
  // The same patches as .ross-calm in editions.css.
  const top = Math.min(220, Math.max(120, innerHeight * 0.19)) + 44;
  const calm: Frame[] = isPhone()
    ? [[innerWidth * -0.8, 6, innerWidth * 2.6, 340]]
    : [[-310, top - 190, 840, 380], [innerWidth - 850, top - 190, 1240, 380]];
  return { sky, building, frame, calm };
}

async function loadGround(phone: boolean): Promise<Ground | undefined> {
  for (const type of ["avif", "webp"])
    try {
      const picture = await createImageBitmap(await bring(`/consulting/ross-ground${phone ? "-mobile" : ""}.${type}`));
      return { picture, covers: phone ? [-40, -150, 190, 115] : [-190, -150, 190, 115] };
    } catch {
      /* The next format. */
    }
}

/** The sky behind the consulting pages. It stays in place while a page scrolls
    over it, and the scroll flies the camera. */
export function Flight() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paused = useMotionPaused();
  const { pathname } = useLocation();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const el = canvas.current!;
    // The page's own pictures step aside for a view that is drawn. flight.css
    // reads it from the site, because browsers from before 2023 have no :has.
    const site = el.parentElement!;
    site.dataset.flight = "";
    const show = (view?: "sky" | "ground") => {
      if (el.dataset.live === view) return;
      if (view) el.dataset.live = view;
      else delete el.dataset.live;
      // The next page may have no sky, and the last frame can come after it does.
      if (el.isConnected) site.dataset.flight = view ?? "";
    };
    if (paused || weak) {
      setFlightStatus("still");
      return;
    }
    setFlightStatus("waiting");
    let gone = false;
    let drawing: Drawing | undefined;
    let asked = false;
    let ready = false;
    let page: Page = { endFrom: Infinity, endTo: Infinity, screen: innerHeight };
    let clock = 0;
    let last: number | undefined;
    let shown = "";
    let quiet = 0;
    // How finely the clouds are drawn.
    let soft = isPhone() ? 0.6 : 0.55;
    // And how finely everything else, as a share of the screen.
    let fine = 1;
    const pace = pacer(11.6);
    // The gap over Ross is made for a wide screen or an upright one.
    let upright: boolean | undefined;
    let turning = 0;
    let turned = false;
    const camera = spring(13);

    // The photograph the page is showing, and the one on the graphics card.
    let dressed = "";
    let dressing = "";
    const dress = async () => {
      const photo = onThePage();
      const source = photo?.building.currentSrc && photo.sky.currentSrc + photo.building.currentSrc;
      if (!drawing || !photo || !source || dressing === source) return;
      dressing = source;
      await Promise.all([photo.sky.decode(), photo.building.decode()]);
      const [sky, building] = await Promise.all([
        createImageBitmap(photo.sky),
        createImageBitmap(photo.building, { premultiplyAlpha: "premultiply" }),
      ]);
      if (!gone && dressing === source) drawing?.photograph({ sky, building, frame: photo.frame, calm: photo.calm });
      // The graphics card has its own copy, and these are 10 MB each.
      sky.close();
      building.close();
      if (gone || dressing !== source) return;
      dressed = source;
      shown = "";
      size();
    };
    /** For a photograph that came later. If it was swapped again or got lost, the next one asks again. */
    const redress = () => void dress().catch(() => { dressing = dressed; });
    let landing = false;
    const land = async () => {
      if (landing || !drawing) return;
      landing = true;
      const ground = await loadGround(isPhone());
      if (ground && !gone) drawing?.ground(ground);
      ground?.picture.close();
      shown = "";
    };
    const size = () => {
      if (!drawing) return false;
      const { clientWidth: w, clientHeight: h } = el;
      const most = isPhone() ? 2_600_000 : 5_200_000;
      const cleared = drawing.resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(most / (w * h))) * fine, soft);
      const photo = onThePage();
      if (photo) drawing.reframe(photo);
      shown = "";
      return cleared;
    };
    const measure = () => {
      const scene = document.querySelector<HTMLElement>(".scene-program.playing");
      const end = document.querySelector<HTMLElement>(".consulting-end");
      const top = (node: HTMLElement) => node.getBoundingClientRect().top + scrollY;
      page = { endFrom: Infinity, endTo: Infinity, screen: innerHeight };
      if (scene) {
        page.climbFrom = top(scene);
        page.climbTo = page.climbFrom + scene.offsetHeight - scene.querySelector<HTMLElement>(".scene-screen")!.offsetHeight;
      }
      if (end) {
        page.endFrom = top(end);
        page.endTo = page.endFrom + end.offsetHeight;
      }
      shown = "";
    };
    const giveUp = () => {
      drawing?.end();
      drawing = undefined;
      ready = false;
      show();
      // The footer is shorter without it.
      const putBack = holdPlace(document.body);
      flushSync(() => setFlightStatus("still"));
      putBack();
    };
    const start = async () => {
      if (asked || gone) return;
      asked = true;
      try {
        // A processor would need a tenth of a second for each view. The courtyard's
        // own photograph climbs just as far with it and never stutters.
        if (plain() || (byHand() && !(window as { softClouds?: boolean }).softClouds)) throw new Error("pictures are enough");
        const { createFlight } = await insist(() => import("./renderer"));
        upright = isUpright(el.clientWidth / el.clientHeight);
        drawing = await createFlight(el, isPhone(), upright, () => gone);
        size();
        await dress();
        // The thickest cloud is the slowest view, so it decides how fine they can be.
        const cost = await drawing.cost(shot({ climb: 0.5, leave: 0, land: 0, rise: 0 }, el.width / el.height));
        if (cost > 240 && !(window as { softClouds?: boolean }).softClouds) throw new Error("too slow");
        soft = Math.min(0.75, Math.max(cost > 60 ? COARSE : 0.38, soft * Math.sqrt(6 / cost)));
        if (cost > 90) fine = 0.75;
        size();
        ready = true;
      } catch (error) {
        if (gone) return;
        weak = error === noCard;
        giveUp();
      }
    };

    const tick = (_: number, ms: number) => {
      const y = scrollY;
      // A link or the End key goes straight there.
      if (last !== undefined && Math.abs(y - last) > innerHeight * 2.5) camera.set(y);
      last = y;
      const at = camera.to(y, Math.min(ms, 60) / 1000);
      const place = placeOn(page, at);
      follow.timeline?.progress(place.climb);
      const ending = y + innerHeight * 2.5 > page.endFrom;
      if (ending || (y > 0 && page.climbTo !== undefined)) void start();
      if (ending) void land();
      // A little past the opening, so it is there before it comes back into view.
      const climbing = page.climbTo !== undefined && at < page.climbTo + page.screen * 1.4;
      const here = ready && drawing && !drawing.lost() && (climbing ? dressed : place.land > 0 && drawing.hasGround());
      // The clouds are worked out again for a turned screen, unseen if it can be.
      if (turned && (!here || !climbing)) {
        turned = false;
        setAttempt((n) => n + 1);
      }
      if (!here || document.hidden) {
        show();
        pace.rest(ms);
        return;
      }
      clock += Math.min(ms, 60) / 1000;
      // Nothing is behind the courtyard until the page moves, and when only the
      // wind does, every other frame is enough.
      const key = at.toFixed(1);
      quiet = key === shown ? quiet + 1 : 0;
      shown = key;
      // At rest the page's own photograph is sharper than a drawing in few dots.
      if (fine < 1 && place.climb === 0) return show();
      if (quiet > 0 && place.climb === 0) return;
      if (quiet > 30 && quiet % 2) return;
      if (quiet === 0 && pace.behind(ms)) {
        if (soft > COARSE) {
          soft = Math.max(COARSE, soft * 0.78);
          size();
        } else if (fine > 0.5) {
          fine *= 0.75;
          size();
        } else if (pace.lately() > 80) {
          weak = true;
          return giveUp();
        }
      }
      drawing!.draw(shot(place, el.width / el.height), clock);
      setFlightStatus("drawn");
      show(climbing ? "sky" : "ground");
    };

    follow.measure = () => {
      measure();
      // The next page starts where it is, not on the way there from this one.
      camera.set(scrollY);
      redress();
    };
    measure();
    gsap.ticker.add(tick);
    const sizing = new ResizeObserver(() => {
      measure();
      // A canvas that changes size is empty, so it is drawn again before anyone sees it.
      if (size() && el.dataset.live) drawing!.draw(shot(placeOn(page, camera.to(scrollY, 0)), el.width / el.height), clock);
      redress();
      clearTimeout(turning);
      turning = window.setTimeout(() => {
        turned = upright !== undefined && isUpright(el.clientWidth / el.clientHeight) !== upright;
      }, 250);
    });
    sizing.observe(el);
    sizing.observe(document.body);
    // A turned or zoomed screen fetches the photograph again in another size.
    const arrived = ({ target }: Event) => {
      if ((target as Element).closest?.(".ross-layer")) redress();
    };
    document.addEventListener("load", arrived, true);
    // The clouds are worked out once the first view is up and all is quiet.
    let idle = 0;
    const settled = () => {
      idle = window.setTimeout(() => {
        if (page.climbTo !== undefined) void start();
      }, 700);
    };
    if (document.readyState === "complete") settled();
    else addEventListener("load", settled, { once: true });
    // The pictures stand in until the card is back.
    const lost = (event: Event) => {
      event.preventDefault();
      // What this one drew with does not come back with the card.
      ready = false;
      if (drawing) setFlightStatus("waiting");
    };
    const found = () => setAttempt((n) => n + 1);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", found);
    return () => {
      gone = true;
      follow.measure = undefined;
      gsap.ticker.remove(tick);
      clearTimeout(idle);
      clearTimeout(turning);
      sizing.disconnect();
      document.removeEventListener("load", arrived, true);
      removeEventListener("load", settled);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", found);
      show();
      // Development mounts twice on one canvas, which has to keep its context.
      setTimeout(() => {
        if (!el.isConnected) drawing?.end();
      });
    };
  }, [paused, attempt]);
  useEffect(() => follow.measure?.(), [pathname]);
  // A new canvas each time, so what the last one kept on the graphics card goes.
  return <canvas key={`${paused} ${attempt}`} ref={canvas} className="flight" aria-hidden="true" />;
}
