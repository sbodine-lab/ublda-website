import gsap from "gsap";
import type { Scenes } from "../scrollScenes";

/** Home: the board's photos slide out from behind the title and settle around it. */
export function board(root: HTMLElement, scenes: Scenes) {
  const people = root.querySelector<HTMLElement>(".board-photos");
  if (!people) return;
  scenes.add("(min-height:560px) and (min-width:340px) and (prefers-reduced-motion:no-preference)", () => {
    people.classList.add("playing");
    const stage = people.querySelector<HTMLElement>(".board-stage")!;
    const shots = gsap.utils.toArray<HTMLElement>(".board-shots li", people);
    // All the photos are measured before the first one is moved.
    let away: { x: number; y: number }[] = [];
    const fromCenter = (axis: "x" | "y") => (i: number) => {
      if (axis === "x" && i === 0)
        away = shots.map((shot) => ({
          x: stage.offsetWidth / 2 - shot.offsetLeft - shot.offsetWidth / 2,
          y: stage.offsetHeight / 2 - shot.offsetTop - shot.offsetHeight / 2,
        }));
      return away[i][axis];
    };
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: people,
        start: "top 45%",
        end: "bottom bottom",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    timeline
      .fromTo(".board-title h2", { scale: 1.3 }, { scale: 1, duration: 0.8, ease: "power1.out" }, 0)
      .fromTo(
        shots,
        { x: fromCenter("x"), y: fromCenter("y"), scale: 0.3, rotation: (i: number) => (i % 2 ? 14 : -14) },
        { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.5, ease: "power2.out", stagger: 0.035 },
        0.06,
      )
      // They show up as they come out from under the title, so it can always be read.
      .fromTo(shots, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "none", stagger: 0.035 }, 0.2)
      // Before that nobody can point at them. The keyboard still can, see below.
      .set(shots, { pointerEvents: "auto", stagger: 0.035 }, 0.27)
      .fromTo(".board-title a", { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, 0.72)
      .to({}, { duration: 0.12 });
    // Keyboard focus moves on to the settled photos, so it is never on a hidden
    // one. A photo that was opened and closed again stays where it is.
    const settle = (event: FocusEvent) => {
      const trigger = timeline.scrollTrigger!;
      const target = event.target as Element;
      const seen = Number(getComputedStyle(target.closest("li") ?? target).opacity) === 1;
      if (target.matches(":focus-visible") && !seen)
        scrollTo({ top: trigger.end, behavior: "instant" });
    };
    people.addEventListener("focusin", settle);
    return () => {
      people.removeEventListener("focusin", settle);
      people.classList.remove("playing");
    };
  });
}
