import { useEffect } from "react";

/** A story's parts are far shorter in a narrow or low window. When a window is
    resized or zoomed, takes the reader back to the same point of the same part,
    or of what follows the story. useTurn does this for phones and tablets. */
export function useSamePart() {
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    let part: Element | undefined;
    let share = 0;
    let resized = -Infinity;
    const onScroll = () => {
      // Not the reader's own scrolling, but what resizing did to the page.
      if (performance.now() - resized < 300) return;
      const middle = innerHeight / 2;
      part = undefined;
      for (const el of document.querySelectorAll(".story-words > section, .story ~ *, footer")) {
        const { top, height } = el.getBoundingClientRect();
        if (top > middle || top + height < middle) continue;
        part = el;
        share = (middle - top) / height;
      }
    };
    const back = () => {
      if (!part?.isConnected) return;
      const { top, height } = part.getBoundingClientRect();
      scrollBy({ top: top + share * height - innerHeight / 2, behavior: "instant" });
    };
    const onResize = () => {
      resized = performance.now();
      back();
      requestAnimationFrame(back); // Pictures may have replaced the 3D since.
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
    };
  }, []);
}
