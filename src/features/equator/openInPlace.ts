import type { MouseEvent } from "react";

/** For groups that open one at a time. Closing a long group above would carry
    the heading just pressed off the top of a phone, so this holds it where it
    was pressed until both have finished moving. */
export function openInPlace(e: MouseEvent<HTMLElement>) {
  const heading = e.currentTarget;
  const top = heading.getBoundingClientRect().top;
  const until = performance.now() + 500;
  const scrolled = new AbortController();
  for (const by of ["wheel", "touchmove"]) addEventListener(by, () => scrolled.abort(), { passive: true, signal: scrolled.signal });
  const hold = () => {
    if (scrolled.signal.aborted) return;
    const moved = heading.getBoundingClientRect().top - top;
    if (Math.abs(moved) >= 1) scrollBy({ top: moved, behavior: "instant" });
    if (performance.now() < until) requestAnimationFrame(hold);
    else scrolled.abort();
  };
  requestAnimationFrame(hold);
}
