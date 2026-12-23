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

// Touch and short layouts use a native sticky art shelf with flowing copy.
// Subscribe for rotation so desktop pinning never traps enlarged phone text.
const compactQuery = "(max-width: 768px), (max-height: 750px), (pointer: coarse)";
const subscribeCompact = (callback: () => void) => {
  const media = matchMedia(compactQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
export const useCompactMotion = () => useSyncExternalStore(subscribeCompact, () => matchMedia(compactQuery).matches, () => false);

/** Scroll scenes change height when motion stops or starts. Remembers what is in
    the middle of the screen and returns a function that puts it back there. */
export function holdPlace(root: HTMLElement) {
  const middle = innerHeight / 2;
  let nearest = Infinity;
  let held: Element | null = null;
  // Backdrops, hidden copies and waiting panels say nothing about the place.
  root.querySelectorAll(":is(main, footer) :not(.club-film *, .sr-only, .ab-pane, .ab-line *, .playing .ab-panel:not(.now) *)").forEach((el) => {
    if (el.childElementCount) return;
    const { top, height, width } = el.getBoundingClientRect();
    const away = Math.abs(top + height / 2 - middle);
    if (away >= nearest || !width || away > middle || !el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return;
    nearest = away;
    // Animated letters come and go. The paragraph around them stays.
    held = el.closest("h1, h2, h3, p, li, section, footer");
  });
  const before = (held as Element | null)?.getBoundingClientRect().top;
  return () => {
    if (held && before !== undefined) scrollBy({ top: held.getBoundingClientRect().top - before, behavior: "instant" });
  };
}
