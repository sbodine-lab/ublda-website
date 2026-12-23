import { useEffect, type RefObject } from "react";
import { findPlace, returnTo } from "./motionPreference";

/** A phone that is turned gets another layout, where the same distance from the
    top is somewhere else in the text. Takes the reader back to what they had in
    front of them. */
export function useTurn(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    let width = innerWidth;
    let place: ReturnType<typeof findPlace>;
    let resting = 0;
    let settling = 0;
    const note = () => {
      place = scrollY > innerHeight / 4 ? findPlace(root.current!) : undefined;
    };
    const onScroll = () => {
      clearTimeout(resting);
      if (!settling) resting = setTimeout(note, 150);
    };
    const settled = () => {
      clearTimeout(settling);
      settling = 0;
    };
    const onResize = () => {
      if (innerWidth === width) return; // A keyboard only changes the height.
      width = innerWidth;
      clearTimeout(resting);
      settled();
      if (!place) return;
      const back = () => place && returnTo(place);
      requestAnimationFrame(() => requestAnimationFrame(back));
      // The scroll scenes are measured again a moment later.
      settling = setTimeout(() => {
        back();
        settled();
      }, 500);
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    // Someone who is already moving on knows where they are.
    addEventListener("touchmove", settled, { passive: true });
    return () => {
      clearTimeout(resting);
      settled();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("touchmove", settled);
    };
  }, [root]);
}
