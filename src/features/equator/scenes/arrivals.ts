import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { alreadySeen } from "../../../lib/firstLook";
import type { Scenes } from "../scrollScenes";

/** Speakers: the columns of the collage settle at slightly different speeds. */
export function collage(root: HTMLElement, scenes: Scenes) {
  if (!root.querySelector(".collage")) return;
  scenes.add("(min-width:1000px)", () => {
    gsap.utils.toArray<HTMLElement>(".collage-col", root).forEach((col, i) =>
      gsap.to(col, {
        y: [0, -56, -16, -80][i],
        ease: "none",
        scrollTrigger: { trigger: ".collage", start: "top top", end: "bottom top", scrub: 0.6 },
      }),
    );
  });
}

/** Home: the film card grows to full width and its corners tighten as it arrives. */
export function reel(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>(".reel-frame");
  if (!frame) return;
  gsap.fromTo(
    frame,
    { "--reel-scale": 0.84, "--reel-radius": "56px" },
    {
      "--reel-scale": 1,
      "--reel-radius": "20px",
      ease: "none",
      scrollTrigger: {
        trigger: frame,
        start: "top bottom",
        end: "top 25%",
        scrub: 0.6,
      },
    },
  );
}

/** Cards rise out of a blur in a short stagger. */
export function cards(root: HTMLElement, scenes: Scenes) {
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    const cards = gsap.utils.toArray<HTMLElement>(
      ".report:not(.access) .report-grid > :not(.sform-card)",
      root,
    ).filter((card) => !alreadySeen(card));
    if (cards.length) {
      // Opacity only, so cards stay reachable by keyboard before they arrive.
      gsap.set(cards, { opacity: 0, y: 32, filter: "blur(12px)" });
      ScrollTrigger.batch(cards, {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            stagger: 0.15,
            duration: 1,
            ease: "power2.out",
            clearProps: "filter,transform",
          }),
      });
    }
  });
}

/** Section headings read in letter by letter as they cross the fold. */
export function headings(root: HTMLElement, scenes: Scenes) {
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    gsap.utils.toArray<HTMLElement>(".club-row h2", root).forEach((heading) => {
      const split = SplitText.create(heading, { type: "chars", tag: "span" });
      gsap.fromTo(
        split.chars,
        { opacity: 0.68 },
        {
          opacity: 1,
          stagger: { amount: 0.6 },
          ease: "none",
          scrollTrigger: { trigger: heading, start: "top 85%", end: "top 45%", scrub: 1 },
        },
      );
    });
  });
}
