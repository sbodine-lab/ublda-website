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

/** What is in the middle of the screen, how far down it that is and where on
    the screen. Its height can change, and so can the screen's. */
export function findPlace(root: HTMLElement) {
  const middle = innerHeight / 2;
  let nearest = Infinity;
  let held: Element | null = null;
  // Backdrops, hidden copies, waiting panels and what stays put beside a story
  // say nothing about the place.
  root.querySelectorAll(":is(main, footer) :not(.club-film *, .end-view *, .sr-only, .ab-pane, .ab-line *, .playing .ab-panel:not(.now) *, .story-stage, .story-stage *)").forEach((el) => {
    if (el.childElementCount) return;
    const { top, height, width } = el.getBoundingClientRect();
    const away = Math.abs(top + height / 2 - middle);
    if (away >= nearest || !width || away > middle || !el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return;
    nearest = away;
    // Animated letters come and go. The paragraph around them stays.
    held = el.closest("h1, h2, h3, p, li, section, footer");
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
  scrollBy({ top: top + down * height - at * innerHeight, behavior: "instant" });
  // In a scene that stays put, scrolling moves other things than this one.
  it.dispatchEvent(new Event("find", { bubbles: true }));
}

/** Scroll scenes change height when motion stops or starts. Returns a function
    that puts the reader back where they were. */
export function holdPlace(root: HTMLElement) {
  const place = findPlace(root);
  return () => {
    if (place) returnTo(place);
  };
}
