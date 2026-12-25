import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { about, aboutTeam } from "./scenes/about";
import { cards, collage, headings, reel } from "./scenes/arrivals";
import { board } from "./scenes/board";
import { climb } from "./scenes/climb";
import { evening } from "./scenes/evening";
import { opening } from "./scenes/opening";

gsap.registerPlugin(ScrollTrigger, SplitText);

export type Scenes = gsap.MatchMedia;

/** Sets up what moves with the scroll. Each scene looks for its own part of the
    page and does nothing without it. Sticky stages keep the browser's own wheel,
    touch and keyboard scrolling, and their lengths live in CSS, so the page has
    its height before fonts load. */
export function scrollScenes(root: HTMLElement) {
  const scenes = gsap.matchMedia();
  const playOpening = opening(root, scenes);
  // Splitting its words keeps a phone busy for a moment, and at the top of the
  // page they look the same either way. So it waits until the page is at rest or
  // someone starts to scroll.
  if (scrollY > 0) playOpening();
  else addEventListener("scroll", playOpening, { once: true, passive: true });
  climb(root, scenes);
  board(root, scenes);
  about(root, scenes);
  aboutTeam(root, scenes);
  collage(root, scenes);
  evening(root, scenes);
  reel(root);
  cards(root, scenes);
  // The headings are all further down, so splitting them into letters waits
  // until the page has opened.
  const rest = () => {
    playOpening();
    headings(root, scenes);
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
