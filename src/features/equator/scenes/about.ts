import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { alreadySeen } from "../../../lib/firstLook";
import type { Scenes } from "../scrollScenes";

/** About: the panes go past over a photograph of Ross, which slides along the
    glass. A photo in the story moves a little slower than the words beside it. */
export function about(root: HTMLElement, scenes: Scenes) {
  const story = root.querySelector<HTMLElement>(".ab-scene");
  if (!story) return;
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    const view = story.querySelector<HTMLElement>(".ab-view img");
    if (view) gsap.to(view, { x: () => -view.offsetLeft, ease: "none", scrollTrigger: { trigger: story, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });
    const words = SplitText.create(".ab-open p", { type: "words", tag: "span", aria: "none" });
    if (!alreadySeen(story)) gsap.from(words.words, { opacity: 0, filter: "blur(14px)", y: 18, duration: 1.1, ease: "power2.out", stagger: 0.028, delay: 0.15, clearProps: "filter,transform" });
    gsap.from(".ab-club", {
      yPercent: 70,
      ease: "none",
      scrollTrigger: { trigger: ".ab-start", start: "top 80%", end: "bottom 92%", scrub: 0.6 },
    });
    gsap.utils.toArray<HTMLElement>(".ab-photo", story).forEach((photo) =>
      gsap.fromTo(
        photo.querySelector("img"),
        { scale: 1.12 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: photo, start: "top bottom", end: "bottom top", scrub: 0.6 } },
      ),
    );
    return () => words.revert();
  });
  scenes.add("(prefers-reduced-motion:no-preference) and (min-width:900px)", () => {
    gsap.utils.toArray<HTMLElement>(".ab-pair .ab-photo", story).forEach((photo) =>
      gsap.fromTo(
        photo,
        { y: 56 },
        { y: -56, ease: "none", scrollTrigger: { trigger: photo.parentElement, start: "top bottom", end: "bottom top", scrub: 0.4 } },
      ),
    );
  });
}

/** About: two rows of team photos pass each other. */
export function aboutTeam(root: HTMLElement, scenes: Scenes) {
  const team = root.querySelector<HTMLElement>(".ab-team");
  if (!team) return;
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    team.classList.add("playing");
    gsap.utils.toArray<HTMLElement>(".ab-row", team).forEach((row, i) => {
      const far = () => Math.min(0, team.offsetWidth - row.offsetWidth);
      gsap.fromTo(
        row,
        { x: () => (i ? far() : 0) },
        {
          x: () => (i ? 0 : far()),
          ease: "none",
          scrollTrigger: { trigger: team, start: "top bottom", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
        },
      );
    });
    return () => team.classList.remove("playing");
  });
}
