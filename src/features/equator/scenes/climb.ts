import gsap from "gsap";
import { follow } from "../../../pages/consulting/flight/follow";
import type { Scenes } from "../scrollScenes";

/** Consulting: the climb from the courtyard into the clouds. */
export function climb(root: HTMLElement, scenes: Scenes) {
  const scene = root.querySelector<HTMLElement>(".scene");
  if (!scene) return;
  scenes.add("(min-height:540px) and (min-width:350px)", () => {
    const panels = gsap.utils.toArray<HTMLElement>(".scene-panel", scene);
    // Fall back to flowing panels for zoomed text or a short viewport.
    scene.classList.add("playing");
    if (panels.some((panel) => (panel.firstElementChild as HTMLElement).offsetHeight > innerHeight * 0.76 - 84)) {
      scene.classList.remove("playing");
      return;
    }
    const panelsIn = panels.map((panel) =>
      gsap.fromTo(panel, { y: 48, opacity: 0 }, { y: 0, opacity: 1, ease: "power2.out", duration: 1.1, paused: true }),
    );
    // The flight plays this with its camera. Where the sky can't be drawn, the
    // photograph itself makes a simpler climb.
    const timeline = gsap.timeline({
      paused: true,
      onUpdate: () => {
        panelsIn.forEach((animation, i) => {
          if (timeline.progress() * panels.length >= i + 0.72) animation.timeScale(1).play();
          // A jump to the top finds no words of the sky over the title.
          else if (timeline.progress() < 0.2) animation.pause(0);
          else animation.timeScale(2.4).reverse();
        });
      },
    });
    timeline
      .to(".ross-building img", { y: () => innerHeight * 1.25, scale: 1.3, transformOrigin: "50% 0%", ease: "power1.in", duration: 0.44 }, 0)
      .to(".ross-sky img", { scale: 2.1, transformOrigin: "46% 22%", ease: "sine.inOut", duration: 0.7 }, 0)
      .to(".scene-opening", { opacity: 0, y: () => innerHeight * 0.16, ease: "sine.in", duration: 0.17 }, 0.02)
      .to(".ross-calm", { opacity: 0, ease: "none", duration: 0.17 }, 0.02)
      .to(".ross-haze", { opacity: 1, ease: "sine.inOut", duration: 0.24 }, 0.42)
      .to({}, { duration: 0 }, 1);
    follow.timeline = timeline;
    follow.measure?.();
    // The words stay put while the page moves, so a reader who had them in front
    // of them is taken to where they show.
    const find = (event: Event) => {
      const i = panels.findIndex((panel) => panel.contains(event.target as Node));
      const from = scene.getBoundingClientRect().top + scrollY;
      if (i >= 0) scrollTo({ top: from + ((i + 0.9) / panels.length) * (scene.offsetHeight - innerHeight), behavior: "instant" });
    };
    scene.addEventListener("find", find);
    return () => {
      scene.removeEventListener("find", find);
      follow.timeline = undefined;
      scene.classList.remove("playing");
      follow.measure?.();
    };
  });
}
