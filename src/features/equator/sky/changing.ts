import { type RefObject, useLayoutEffect, useRef } from "react";

/** Fades from one still to the next when the weather or the hour changes. The
    old one lies on top until the new one has arrived. */
export function useFading(img: RefObject<HTMLImageElement | null>, name: string | undefined) {
  const was = useRef(name);
  useLayoutEffect(() => {
    const el = img.current;
    const changed = was.current !== undefined && was.current !== name;
    was.current = name;
    // The address of the one on the screen stays here until the new one is.
    if (!el || !changed || !el.naturalWidth || !el.currentSrc) return;
    const before = new Image();
    before.alt = "";
    before.src = el.currentSrc;
    before.className = "still-before";
    el.closest("picture")!.after(before);
    const fade = () => {
      const gone = () => before.remove();
      before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, easing: "ease-in-out" }).finished.then(gone, gone);
    };
    el.addEventListener("load", fade, { once: true });
    return () => {
      el.removeEventListener("load", fade);
      before.remove();
    };
  }, [img, name]);
}
