import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPaused } from "./motionPreference";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll motion for the opening view of /opportunities. The hover lift is CSS.
 * Movement sits on list items and hover on the buttons inside, so the two never
 * fight. Nothing is hidden before it arrives, so keyboard and screen reader
 * users reach every card, and none of this runs with motion paused or reduced.
 */
export function useCatalogMotion(root: RefObject<HTMLElement | null>, on: boolean) {
  const paused = useMotionPaused();
  useLayoutEffect(() => {
    const el = root.current;
    if (!on || paused || !el) return;
    const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, el);
    const media = gsap.matchMedia();
    const arrive = (targets: HTMLElement[], from: gsap.TweenVars, trigger: Element, start = "top bottom", end = "top 40%") =>
      gsap.from(targets, { ...from, force3D: true, ease: "none", scrollTrigger: { trigger, start, end, scrub: 0.8 } });

    media.add("(min-width: 901px)", () => {
      // The mosaic starts loose, like cards dealt on a table, and locks into its grid.
      const mosaic = el.querySelector(".cat-mosaic ul");
      if (mosaic) {
        const loose = [[0, 0], [70, 1.2], [130, -1], [90, -1.6], [170, 1], [120, 1.4], [190, 0]];
        [".is-photo", ".is-sum", ".is-logo", ".is-words", ".is-tint", ".is-read", ".is-wide"].forEach((look, i) =>
          arrive(all(`.cat-mosaic ${look}`), { y: loose[i][0], rotation: loose[i][1] }, mosaic, "top bottom", i < 3 ? "top 25%" : "center 60%"),
        );
      }
      // Alternate cards travel at their own pace.
      all(".cat-soon li").forEach((card, i) => arrive([card], { y: 40 + (i % 3) * 50 }, card.parentElement!, "top bottom", "center 55%"));
      const courses = el.querySelector(".cat-um ul");
      if (courses) arrive(all(".cat-um li:nth-child(even)"), { y: 90 }, courses, "top bottom", "center 50%");
      all(".cat-sums > div > div").forEach((panel, i) => arrive([panel], { y: i ? 150 : 50, rotation: i ? 1.2 : -1.2 }, panel, "top bottom", "top 35%"));
      const logos = el.querySelector(".cat-logos ul");
      if (logos) {
        // Two rows slide past each other for as long as they are on screen.
        const cards = all(".cat-logos li");
        const glide = (targets: HTMLElement[], x: number) =>
          targets.length && gsap.fromTo(targets, { x }, { x: 0, ease: "none", scrollTrigger: { trigger: logos, start: "top bottom", end: "top 40%", scrub: 0.8 } });
        const across = getComputedStyle(logos).gridTemplateColumns.split(" ").length;
        glide(cards.filter((_, i) => Math.floor(i / across) % 2 === 0), 110);
        glide(cards.filter((_, i) => Math.floor(i / across) % 2 === 1), -110);
      }
    });
    media.add("(max-width: 900px)", () => {
      // One column on a phone: each card settles into place on its own.
      all(".cat-mosaic li:not(.is-photo), .cat-soon li, .cat-um li, .cat-sums > div > div, .cat-logos li").forEach((card) =>
        arrive([card], { y: 36 }, card, "top bottom", "top 75%"),
      );
    });
    // Photos drift inside their frames.
    all(".is-photo .cat-frame img, .cat-lead .cat-frame img").forEach((img) =>
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: img.parentElement!, start: "top bottom", end: "bottom top", scrub: true } }),
    );
    return () => media.revert();
  }, [root, on, paused]);
}
