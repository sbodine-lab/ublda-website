import gsap from "gsap";
import type { Scenes } from "../scrollScenes";

/** December panel: the wall of photos comes closer until the group fills the frame. */
export function evening(root: HTMLElement, scenes: Scenes) {
  const photos = root.querySelector<HTMLElement>(".evening");
  if (!photos) return;
  scenes.add("(min-width:900px) and (min-height:560px) and (min-aspect-ratio:5/4) and (prefers-reduced-motion:no-preference)", () => {
    photos.classList.add("playing");
    const wall = photos.querySelector<HTMLElement>(".evening-wall")!;
    const [group, ...others] = gsap.utils.toArray<HTMLElement>("li", wall);
    const start = Number(getComputedStyle(photos).getPropertyValue("--start"));
    // Growing by the same share at every step keeps the speed even to the eye.
    const at = { zoom: 0 };
    const away = others.map((el) => {
      const style = getComputedStyle(el);
      return { x: Number(style.getPropertyValue("--x")) / 100, y: Number(style.getPropertyValue("--y")) / 100 };
    });
    const draw = () => {
      const size = start ** (1 - at.zoom);
      const near = size / start;
      gsap.set(group, { scale: size });
      others.forEach((el, i) => gsap.set(el, {
        x: away[i].x * (near - 1) * group.offsetWidth, y: away[i].y * (near - 1) * group.offsetHeight, scale: near,
      }));
    };
    draw();
    gsap.timeline({ scrollTrigger: { trigger: photos, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true, onRefresh: draw } })
      .to(at, { zoom: 1, duration: 0.8, ease: "sine.inOut", onUpdate: draw }, 0.06)
      .to({}, { duration: 0.14 });
    return () => photos.classList.remove("playing");
  });
}
