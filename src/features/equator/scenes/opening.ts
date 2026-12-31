import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import type { Scenes } from "../scrollScenes";

/** Home: scrolling takes the reader up to the glass and through it into the
    story. Returns the function that sets it up, for when the page is at rest. */
export function opening(root: HTMLElement, scenes: Scenes) {
  const opening = root.querySelector<HTMLElement>(".club-opening");
  if (!opening) return () => {};
  let played = false;
  const playOpening = () => {
    if (played) return;
    played = true;
    scenes.add(
      "(min-height:600px) and (prefers-reduced-motion:no-preference)",
      () => {
        const heading = opening.querySelector("h1")!;
        const words = heading.parentElement!;
        // Everything under the title leaves together, whatever is there. A line
        // left out of this stays on the screen over the story.
        const below = [...words.children].filter((el) => el !== heading);
        const title = SplitText.create(heading, { type: "words", tag: "span" });
        const story = SplitText.create(
          // Splitting would hide the link inside from screen readers.
          opening.querySelectorAll(".club-story-copy p:not(.story-blda)"),
          { type: "words", tag: "span", aria: "hidden" },
        );
        // Keep each paragraph whole for screen readers. The decorative
        // “About UBLDA” label already has a matching accessible heading.
        const spoken = [...opening.querySelectorAll(".club-story-copy p:not(.story-blda, .story-ask)")].map((p) => {
          const copy = document.createElement("p");
          copy.className = "sr-only";
          copy.textContent = p.textContent;
          p.after(copy);
          return copy;
        });
        const duration = () =>
          opening.querySelector<HTMLElement>(".club-film")!.offsetHeight;
        const phone = () => matchMedia("(max-width:767px)").matches;
        const film = (part: string) => opening.querySelector(".club-film " + part);
        const exit = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: opening,
            start: "top top",
            end: () => "+=" + duration() * (phone() ? 1.3 : 1.55),
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        exit
          .to(
            title.words,
            { opacity: 0, filter: "blur(16px)", stagger: 0.08, duration: 0.4 },
            0.05,
          )
          .to(below, { opacity: 0, filter: "blur(16px)", duration: 0.4 }, 0.51)
          // Out of the pointer's way once they can't be seen.
          .set(below, { pointerEvents: "none" }, 0.8)
          // The view moves in first, then the glass closes over it. The still,
          // and a scene that cannot move its own camera, are enlarged instead.
          .to(film("picture"), { scale: 1.5, duration: 1, ease: "sine.inOut" }, 0)
          .to(film(".film-glass"), { "--wipe": "100%", duration: 0.62 }, 0.98)
          .to(film(".film-color"), { opacity: 1, duration: 1.1 }, 1.1)
          .to({}, { duration: 0.5 }, 2.2);
        const fixed = opening.querySelector(".club-film canvas:not([data-dive], .sky-falls)");
        if (fixed) exit.to(fixed, { scale: 1.3, duration: 1.6, ease: "sine.inOut" }, 0);
        gsap.set(story.words, { opacity: 0, y: 24 });

        const read = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: opening,
            start: () => "top -=" + duration() * (phone() ? 0.6 : 0.78),
            end: () => "+=" + duration() * (phone() ? 0.9 : 1.2),
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        read
          .to(
            story.words,
            { opacity: 0.62, y: 0, stagger: { amount: 0.6 }, duration: 0.5 },
            0.6,
          )
          .to(
            story.words,
            {
              opacity: 1,
              stagger: { amount: 1.6 },
              duration: 0.5,
            },
            1.6,
          )
          .from(".story-blda", { opacity: 0, y: 24, duration: 0.6 }, 2.4)
          .fromTo(
            ".club-story-copy",
            { "--read": "0%" },
            { "--opacity": 1, "--read": "100%", duration: 2 },
            2.2,
          );
        // Going back with the keyboard, the links come into view again.
        const reveal = (event: FocusEvent) => {
          if ((event.target as Element).matches(":focus-visible") && exit.time() > 0.5) scrollTo({ top: 0, behavior: "instant" });
        };
        words.addEventListener("focusin", reveal);
        return () => {
          words.removeEventListener("focusin", reveal);
          title.revert();
          story.revert();
          spoken.forEach((copy) => copy.remove());
        };
      },
    );
  };
  return playOpening;
}
