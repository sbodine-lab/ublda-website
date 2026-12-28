import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { attempt } from "../../lib/attempt";
import { alreadySeen } from "../../lib/firstLook";
import { about, aboutTeam } from "./scenes/about";
import { cards, collage, headings, reel } from "./scenes/arrivals";
import { board } from "./scenes/board";
import { climb } from "./scenes/climb";
import { evening } from "./scenes/evening";
import { opening } from "./scenes/opening";

gsap.registerPlugin(ScrollTrigger, SplitText);
// The page finds its own place after a move (useArrive.ts).
ScrollTrigger.clearScrollMemory("manual");

export type Scenes = gsap.MatchMedia;

export const measure = (calmly?: boolean) => ScrollTrigger.refresh(calmly);

/** Sets up what moves with the scroll and returns what undoes it. */
export function scrollScenes(root: HTMLElement) {
  const context = gsap.context(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const clean = eachScene(root);
      gsap.utils.toArray<HTMLElement>("[data-reveal]").filter((el) => !alreadySeen(el)).forEach((el) =>
        gsap.from(el, {
          y: 24,
          duration: 0.65,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        }),
      );
      return clean;
    });
    return () => media.revert();
  }, root);
  return () => context.revert();
}

/** Each scene looks for its own part of the page and does nothing without it.
    Sticky stages keep the browser's own wheel, touch and keyboard scrolling, and
    their lengths live in CSS, so the page has its height before fonts load. */
function eachScene(root: HTMLElement) {
  const scenes = gsap.matchMedia();
  // A scene that fails is undone, and the page stands still there. GSAP must not
  // see the error, because it would stop halfway and mix up later scenes.
  const add = scenes.add.bind(scenes);
  scenes.add = (when, setUp, scope) => add(when, (context, event) => {
    let whole = false;
    const cleanUp = attempt(() => {
      const made = setUp(context, event);
      whole = true;
      return made;
    });
    if (!whole) context.revert();
    return cleanUp;
  }, scope);
  const playOpening = attempt(() => opening(root, scenes)) ?? (() => {});
  // Splitting its words keeps a phone busy for a moment, and at the top of the
  // page they look the same either way. So it waits until the page is at rest or
  // someone starts to scroll.
  if (scrollY > 0) playOpening();
  else addEventListener("scroll", playOpening, { once: true, passive: true });
  for (const scene of [climb, board, about, aboutTeam, collage, evening, reel, cards]) attempt(() => scene(root, scenes));
  // The headings are all further down, so splitting them into letters waits
  // until the page has opened.
  const rest = () => {
    playOpening();
    attempt(() => headings(root, scenes));
  };
  const idle = "requestIdleCallback" in window;
  const later = idle ? requestIdleCallback(rest, { timeout: 2000 }) : setTimeout(rest, 300);
  return () => {
    removeEventListener("scroll", playOpening);
    if (idle) cancelIdleCallback(later as number);
    else clearTimeout(later);
    scenes.revert();
  };
}
