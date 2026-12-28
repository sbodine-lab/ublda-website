import { UPRIGHT, viewOf } from "./endView.ts";

/** How a picture drawn at rest has to be scaled and moved, in shares of its width and
    height, to show what the camera sees once the card has risen. */
export function leanOf(aspect: number, upright: boolean, risen: number, most: number) {
  const from = viewOf(aspect, upright), to = viewOf(aspect, upright, risen, most);
  return {
    scale: from.h / to.h,
    x: (from.x - from.w - to.x + to.w) / (2 * to.w),
    y: (to.y + to.h - from.y - from.h) / (2 * to.h),
  };
}

const CARD = ".club-directory";

/** How much of the picture the card covers, now and when the page ends, from 0 to 1. */
export function covered(scene: HTMLElement, pinned: boolean) {
  const footer = scene.closest("footer")!;
  const box = scene.getBoundingClientRect();
  const over = footer.querySelector(CARD)!.getBoundingClientRect();
  const part = (y: number) => Math.min(1, Math.max(0, y / (box.height || 1)));
  return { box, over, now: part(box.bottom - over.top), most: pinned ? part(footer.getBoundingClientRect().bottom - over.top) : 0 };
}

/** Whether the picture stays while the card slides over it. */
export const isPinned = (scene: HTMLElement) => getComputedStyle(scene).position === "sticky";

/** Lets the picture follow the card where the camera of the drawing can't: without a
    drawing, and where the processor draws. Moving a finished picture costs next to nothing. */
export function lean(scene: HTMLElement) {
  const upright = matchMedia(UPRIGHT);
  let request = 0;
  let pinned = isPinned(scene);
  const place = () => {
    request = 0;
    const { box, now, most } = covered(scene, pinned);
    if (!now || !most) return void scene.style.removeProperty("--lean");
    const { scale, x, y } = leanOf(box.width / box.height, upright.matches, now, most);
    scene.style.setProperty("--lean", `translate(${(x * box.width).toFixed(2)}px, ${(y * box.height).toFixed(2)}px) scale(${scale.toFixed(4)})`);
  };
  const soon = () => void (request ||= requestAnimationFrame(place));
  const size = new ResizeObserver(() => {
    pinned = isPinned(scene);
    soon();
  });
  size.observe(scene);
  size.observe(scene.closest("footer")!);
  addEventListener("scroll", soon, { passive: true });
  return () => {
    cancelAnimationFrame(request);
    size.disconnect();
    removeEventListener("scroll", soon);
    scene.style.removeProperty("--lean");
  };
}
