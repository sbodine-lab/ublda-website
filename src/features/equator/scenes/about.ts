import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { alreadySeen } from "../../../lib/firstLook";
import type { Scenes } from "../scrollScenes";

/** About: the words fade away, a pane of glass comes in over the wall and the
    story slides through it. Everything is tied to one timeline, measured in
    screens of scrolling, so nothing starts or stops on its own. */
export function about(root: HTMLElement, scenes: Scenes) {
  const story = root.querySelector<HTMLElement>(".ab-scene");
  if (!story) return;
  const large = "(min-width:900px) and (min-height:620px)";
  scenes.add(`${large} and (prefers-reduced-motion:no-preference)`, () => {
    const panels = gsap.utils.toArray<HTMLElement>(".ab-panel", story);
    story.classList.add("playing");
    // Zoomed text that no longer fits goes back to separate panes.
    if (panels.some((panel) => panel.scrollHeight > panel.clientHeight + 1)) {
      story.classList.remove("playing");
      return;
    }
    const words = SplitText.create(".ab-open p", { type: "words", tag: "span", aria: "none" });
    if (!alreadySeen(story)) gsap.from(words.words, { opacity: 0, filter: "blur(14px)", y: 18, duration: 1.1, ease: "power2.out", stagger: 0.028, delay: 0.15, clearProps: "filter,transform" });

    const [say, club] = [".ab-say", ".ab-club"];
    const text = panels.map((panel) => panel.querySelector(".ab-words"));
    const photos = panels.map((panel) => panel.querySelector(".ab-photo"));
    const high = () => panels[0].clientHeight;
    const slide = 0.85; // How long one panel takes to replace another.
    const stops = [1.5, 2.8, 4.1]; // When each change begins.
    const end = 5.4; // When the next section starts to cover the scene.
    gsap.set(".ab-pane", { opacity: 0, y: () => innerHeight * 0.3, scale: 0.94 });
    gsap.set(say, { opacity: 0, y: () => innerHeight * 0.3 });
    gsap.set(club, { yPercent: 100 });
    // The last text sits below its photo, so the two arrive together.
    const below = (i: number) => (i === panels.length - 1 ? high() : high() * 0.45);
    gsap.set(text.slice(1), { opacity: 0, y: (i) => below(i + 1) });
    gsap.set(photos.slice(1), { y: high });
    gsap.set(".ab-line", { opacity: 0 });

    let shown = -2;
    const show = (now: number) => {
      if (now === shown) return;
      shown = now;
      panels.forEach((panel, i) => panel.classList.toggle("now", i === now));
    };
    const play = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: story, start: "top top", end: "bottom bottom", scrub: 0.8, invalidateOnRefresh: true },
      onUpdate() {
        const now = play.time();
        show(now < 0.8 ? -1 : stops.filter((stop) => now > stop + slide / 2).length);
      },
    });
    play
      .to(".ab-open", { opacity: 0, duration: 0.42 }, 0.05)
      .to(".ab-open", { y: () => innerHeight * -0.3, duration: 0.6, ease: "sine.in" }, 0)
      .to(".ab-pane", { opacity: 1, duration: 0.35 }, 0.2)
      .to(".ab-pane", { y: 0, scale: 1, duration: 0.75, ease: "sine.out" }, 0.2)
      .to(say, { opacity: 1, duration: 0.4 }, 0.38)
      .to(say, { y: 0, duration: 0.75, ease: "sine.out" }, 0.3)
      .to(club, { yPercent: 0, duration: 0.7, ease: "sine.out" }, 0.42);
    stops.forEach((at, i) => {
      const [before, after] = i ? [text[i], photos[i]] : [say, club];
      play.to(before, { opacity: 0, duration: slide * 0.45 }, at);
      play.to(before, { y: () => high() * -0.45, duration: slide, ease: "sine.inOut" }, at);
      // The club goes back down. A photo leaves through the top as the next
      // one comes in below it.
      if (i) play.to(after, { y: () => -high(), duration: slide, ease: "sine.inOut" }, at);
      else play.to(club, { yPercent: 100, duration: slide * 0.7, ease: "sine.in" }, at);
      play
        .to(photos[i + 1], { y: 0, duration: slide, ease: "sine.inOut" }, at)
        .to(text[i + 1], { y: 0, duration: slide, ease: "sine.inOut" }, at)
        .to(text[i + 1], { opacity: 1, duration: slide * 0.45 }, at + slide * 0.5)
        // Inside its frame each picture keeps settling while the frame rests.
        .fromTo(
          photos[i + 1]!.querySelector("img"),
          { scale: 1.18 },
          { scale: 1, duration: (stops[i + 1] ?? end + 1 - slide) + slide - at },
          at,
        );
    });
    const line = stops[0] + slide;
    play
      .to(".ab-line", { opacity: 1, duration: 0.3 }, line - 0.35)
      .fromTo(".ab-drawn", { xPercent: -100 }, { xPercent: 0, duration: end - line }, line)
      .fromTo(".ab-drawn svg", { xPercent: 100 }, { xPercent: 0, duration: end - line }, line)
      .fromTo(".ab-dot", { xPercent: 0 }, { xPercent: 100, duration: end - line }, line)
      // Level, up the ramp, level.
      .fromTo(".ab-dot", { yPercent: 0 }, { yPercent: -96, duration: (end - line) * 0.16 }, line + (end - line) * 0.42)
      .to(".ab-screen", { y: () => innerHeight * -0.12, duration: 1 }, end);
    show(-1);
    // A link reached by keyboard brings its panel into view, and so does
    // starting motion again while reading one.
    const reveal = (event: Event) => {
      const at = panels.findIndex((panel) => panel.contains(event.target as Node));
      const { start, end: last } = play.scrollTrigger!;
      if (at > 0 && (event.type === "find" || (event.target as Element).matches(":focus-visible")))
        scrollTo({ top: start + ((stops[at - 1] + slide + 0.2) / play.duration()) * (last - start), behavior: "instant" });
    };
    story.addEventListener("focusin", reveal);
    story.addEventListener("find", reveal);
    return () => {
      story.removeEventListener("focusin", reveal);
      story.removeEventListener("find", reveal);
      words.revert();
      story.classList.remove("playing");
      panels.forEach((panel) => panel.classList.remove("now"));
    };
  });
  // Smaller windows scroll past separate panes. The club still steps up into
  // the first one and the pictures drift in their frames.
  scenes.add("(prefers-reduced-motion:no-preference) and (max-width:899px), (prefers-reduced-motion:no-preference) and (max-height:619px)", () => {
    gsap.from(".ab-club", {
      yPercent: 60,
      ease: "none",
      scrollTrigger: { trigger: ".ab-start", start: "top 75%", end: "bottom 85%", scrub: 0.6 },
    });
    gsap.utils.toArray<HTMLElement>(".ab-photo", story).forEach((photo) =>
      gsap.fromTo(
        photo.querySelector("img"),
        { scale: 1.15 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: photo, start: "top bottom", end: "bottom top", scrub: 0.6 } },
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
