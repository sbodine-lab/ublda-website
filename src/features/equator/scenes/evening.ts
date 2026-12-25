import gsap from "gsap";
import type { Scenes } from "../scrollScenes";

/** December panel: the photo opens from the guests in the middle to everyone who was there. */
export function evening(root: HTMLElement, scenes: Scenes) {
  const photo = root.querySelector<HTMLElement>(".evening");
  if (!photo) return;
  scenes.add("(min-width:900px) and (min-height:560px) and (min-aspect-ratio:5/4) and (prefers-reduced-motion:no-preference)", () => {
    photo.classList.add("playing");
    gsap.timeline({ defaults: { duration: 0.75, ease: "sine.inOut" }, scrollTrigger: { trigger: photo, start: "top 60%", end: "bottom bottom", scrub: 0.6 } })
      .fromTo(photo.querySelector(".evening-frame"), { clipPath: "inset(0% 25% 0% 32% round 32px)" }, { clipPath: "inset(0% 0% 0% 0% round 32px)" }, 0.1)
      .fromTo(photo.querySelector("img"), { scale: 1.12 }, { scale: 1 }, 0.1)
      .to({}, { duration: 0.15 });
    return () => photo.classList.remove("playing");
  });
}
