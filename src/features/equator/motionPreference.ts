import { createContext, useContext, useSyncExternalStore } from "react";

export const MotionPreference = createContext(false);
export const useMotionPaused = () => useContext(MotionPreference);

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (callback: () => void) => {
  const media = matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
export const useDeviceReducedMotion = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);

/** On phones a story's 3D stands over the top of the screen while the words go
    by below it. */
const standing = ".story:not(.is-flow)";
const onPhone = () => matchMedia("(max-width:767px)").matches;
/** How far down the screen that 3D reaches. */
function covered(root: HTMLElement) {
  if (!onPhone()) return 0;
  const stages = [...root.querySelectorAll(standing + " > .story-stage")].map((el) => el.getBoundingClientRect());
  return Math.max(0, ...stages.filter(({ top }) => top <= 1).map(({ bottom }) => bottom));
}

/** Safari before 17.4, Chrome 104 and Firefox 105 can't say it themselves. */
const visible = (el: Element) => {
  if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (getComputedStyle(el).visibility !== "visible") return false;
  for (let up: Element | null = el; up; up = up.parentElement) if (getComputedStyle(up).opacity === "0") return false;
  return true;
};

/** What is in the middle of the screen, how far down it that is and where on
    the screen. Its height can change, and so can the screen's. */
export function findPlace(root: HTMLElement) {
  const above = covered(root);
  const middle = (above + innerHeight) / 2;
  let nearest = Infinity;
  let held: Element | null = null;
  // Backdrops, hidden copies, what stays put beside a story and photos on their
  // way out from behind a title say nothing about the place.
  root.querySelectorAll(":is(main, footer) :not(.club-film *, .end-view *, .ross-layer *, .sr-only, .eq-sr-only, .story-stage, .story-stage *, .playing .board-shots *)").forEach((el) => {
    if (el.childElementCount) return;
    const { top, height, width } = el.getBoundingClientRect();
    const off = Math.abs(top + height / 2 - middle);
    if (!width || off > middle - above) return;
    // Animated letters come and go. The paragraph around them stays.
    const words = el.closest("h1, h2, h3, p, li, a, button");
    // Words hold a place better than a picture, which may be swapped or resized.
    const away = words ? off : off + innerHeight;
    if (away >= nearest || !visible(el)) return;
    nearest = away;
    held = words ?? el.closest("section, footer");
  });
  if (!held) return;
  const it = held as Element;
  const { top, height } = it.getBoundingClientRect();
  const down = height ? Math.min(1, Math.max(0, (middle - top) / height)) : 0;
  return { it, down, at: (top + down * height) / innerHeight };
}

/** Scrolls to a place that findPlace found. */
export function returnTo({ it, down, at }: NonNullable<ReturnType<typeof findPlace>>) {
  if (!it.isConnected) return;
  const { top, height } = it.getBoundingClientRect();
  const stage = onPhone() && it.closest(".story-words") && it.closest(standing)?.querySelector<HTMLElement>(".story-stage")?.offsetHeight || 0;
  // Out from behind the 3D, if it is what came back.
  const to = at * innerHeight > stage ? at * innerHeight : (stage + innerHeight) / 2;
  const off = top + down * height - to;
  // Even an empty scroll would stop one that is under way.
  if (Math.abs(off) >= 1) scrollBy({ top: off, behavior: "instant" });
  // In a scene that stays put, scrolling moves other things than this one.
  it.dispatchEvent(new Event("find", { bubbles: true }));
}

/** Scroll scenes change height when motion stops or starts. Returns a function
    that puts the reader back where they were. */
export function holdPlace(root: HTMLElement) {
  // The top of a page is still the top.
  const place = scrollY > 1 ? findPlace(root) : undefined;
  return () => {
    if (place) returnTo(place);
  };
}
