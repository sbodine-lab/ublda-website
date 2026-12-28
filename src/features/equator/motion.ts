/* What moves with the scroll needs GSAP, about a fifth of a page's code, and nothing
   on screen waits for it. So the first page opens without it, laid out as in its file
   (data-first in motion.css), and its scenes begin once the code is here. If it never
   comes, the page stays as it is and everything on it still works. */
import { firstLook } from "../../lib/firstLook";
import { holdPlace } from "./motionPreference";

let here: typeof import("./scrollScenes") | undefined;

/** Brings that code. */
export const motion = async () => void (here ??= await import("./scrollScenes"));

/** The same on a line that drops it, where it keeps asking. */
const inTheEnd = async () => {
  for (let wait = 1000; !here; wait = Math.min(wait * 2, 30_000))
    await motion().catch(() => new Promise((done) => setTimeout(done, wait)));
};

/** Once the page holds still, so no flick of the thumb is cut short. */
const atRest = () =>
  new Promise<void>((done) => {
    const end = () => {
      removeEventListener("scroll", again);
      done();
    };
    let timer = setTimeout(end, 120);
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(end, 120);
    };
    addEventListener("scroll", again, { passive: true });
  });

/** Starts the scenes of the page on screen, now or when their code is here.
    Returns what ends them. */
export function moveWithScroll(root: HTMLElement) {
  const { dataset } = document.documentElement;
  let ended = false;
  let end = () => {};
  const begin = () => {
    end = here!.scrollScenes(root);
  };
  if (here && !("first" in dataset)) begin();
  else
    void inTheEnd().then(atRest).then(() => {
      if (ended) return;
      // The scenes make some parts of the page taller, and what someone is
      // reading doesn't arrive a second time.
      const putBack = holdPlace(root);
      delete dataset.first;
      firstLook.seen = true;
      begin();
      firstLook.seen = false;
      putBack();
    });
  return () => {
    ended = true;
    end();
  };
}

/** The page's height changed, so the scenes are measured again. `calmly` waits for
    scrolling to end, so that never stops a flick. */
export const measure = (calmly?: boolean) => here?.measure(calmly);
