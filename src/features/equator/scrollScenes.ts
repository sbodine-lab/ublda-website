import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { climb } from "../../pages/consulting/clouds/climb";

gsap.registerPlugin(ScrollTrigger, SplitText);

// Sticky stages retain native wheel, touch and keyboard scrolling. The scene
// lengths live in CSS so the page also has stable geometry before fonts load.
export function scrollScenes(root: HTMLElement) {
  const opening = root.querySelector<HTMLElement>(".club-opening");
  const scenes = gsap.matchMedia();
  if (opening)
    scenes.add(
      "(min-height:600px) and (prefers-reduced-motion:no-preference)",
      () => {
        const title = SplitText.create(opening.querySelector("h1")!, {
          type: "words",
          tag: "span",
        });
        const story = SplitText.create(
          // Splitting would hide the link inside from screen readers.
          opening.querySelectorAll(".club-story-copy p:not(.story-blda)"),
          { type: "words,chars", tag: "span", aria: "hidden" },
        );
        // Screen readers get each paragraph whole instead of letter by letter.
        const spoken = [...opening.querySelectorAll(".club-story-copy p:not(.story-blda)")].map((p) => {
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
          .to(
            ".club-facts,.club-hero .hero-what,.club-hero .film-actions",
            { autoAlpha: 0, filter: "blur(16px)", duration: 0.4 },
            0.51,
          )
          // The view moves in first, then the glass closes over it. The still,
          // and a scene that cannot move its own camera, are enlarged instead.
          .to(film("picture"), { scale: 1.5, duration: 1, ease: "sine.inOut" }, 0)
          .to(film(".film-glass"), { "--wipe": "100%", duration: 0.62 }, 0.98)
          .to(film(".film-color"), { opacity: 1, duration: 1.1 }, 1.1)
          .to({}, { duration: 0.5 }, 2.2);
        const fixed = opening.querySelector(".club-film canvas:not([data-dive])");
        if (fixed) exit.to(fixed, { scale: 1.3, duration: 1.6, ease: "sine.inOut" }, 0);
        gsap.set(story.words, { opacity: 0, y: 24 });
        gsap.set(story.chars, { opacity: 0.62 });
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
          .from(
            ".club-why h2",
            { opacity: 0, y: 32, filter: "blur(12px)", duration: 1 },
            0.2,
          )
          .to(
            story.words,
            { opacity: 1, y: 0, stagger: { amount: 0.6 }, duration: 0.5 },
            0.6,
          )
          .to(
            story.chars,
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
        return () => {
          title.revert();
          story.revert();
          spoken.forEach((copy) => copy.remove());
        };
      },
    );
  // The glass over the footer opens on Ross as the page ends, the way it closed
  // over the opening.
  const pane = root.querySelector(".club-end .film-glass");
  if (pane)
    scenes.add("(prefers-reduced-motion:no-preference)", () => {
      gsap.fromTo(
        pane,
        { "--wipe": "100%" },
        {
          "--wipe": "0%",
          ease: "sine.inOut",
          scrollTrigger: { trigger: ".club-end", start: "top 60%", end: "top 8%", scrub: 1 },
        },
      );
    });
  const scene = root.querySelector<HTMLElement>(".scene");
  if (scene)
    scenes.add("(min-height:540px) and (min-width:350px)", () => {
      const panels = gsap.utils.toArray<HTMLElement>(".scene-panel", scene);
      const screen = scene.querySelector<HTMLElement>(".scene-screen")!;
      // Fall back to flowing panels for zoomed text or a short viewport.
      scene.classList.add("playing");
      if (panels.some((panel) => (panel.firstElementChild as HTMLElement).offsetHeight > innerHeight * 0.76 - 84)) {
        scene.classList.remove("playing");
        return;
      }
      const panelsIn = panels.map((panel) =>
        gsap.fromTo(
          panel,
          { y: 64, scale: 0.94, opacity: 0, filter: "blur(14px)" },
          {
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            opacity: 1,
            ease: "power2.out",
            duration: 1.1,
            paused: true,
          },
        ),
      );
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: scene,
          start: "top top",
          end: () => "+=" + (scene.offsetHeight - screen.offsetHeight),
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: ({ progress }) => {
            panelsIn.forEach((animation, i) => {
              if (progress * panels.length >= i + 0.73)
                animation.timeScale(1).play();
              else animation.timeScale(2.4).reverse();
            });
          },
        },
      });
      // The camera climbs: the building drops away in front, clouds come down
      // out of the sky, the mist closes in and it comes out above them.
      timeline
        .fromTo(climb, { progress: 0 }, { progress: 1, ease: "none", duration: 1 }, 0)
        .to(".ross-building img", { y: () => innerHeight * 1.25, scale: 1.3, transformOrigin: "50% 0%", ease: "power1.in", duration: 0.44 }, 0)
        .to(".ross-sky img", { scale: 2.1, transformOrigin: "46% 22%", ease: "sine.inOut", duration: 0.7 }, 0)
        .to(".scene-opening", { opacity: 0, y: 90, filter: "blur(16px)", ease: "none", duration: 0.19 }, 0.03)
        .to(".ross-calm", { opacity: 0, ease: "none", duration: 0.19 }, 0.03)
        .to(".ross-haze", { opacity: 1, ease: "sine.inOut", duration: 0.24 }, 0.42);
      return () => {
        climb.progress = 0;
        scene.classList.remove("playing");
      };
    });
  // The Arc question: light spreads from Colorado to the rest of the map.
  const map = root.querySelector<HTMLElement>(".arc-map");
  if (map)
    scenes.add("(prefers-reduced-motion:no-preference)", () => {
      gsap.fromTo(
        map.querySelector("i"),
        { scale: 0.12 },
        { scale: 1, ease: "power1.in", scrollTrigger: { trigger: map, start: "top 80%", end: "center 38%", scrub: 1 } },
      );
    });
  // The board's photos slide out from behind the title and settle around it.
  const people = root.querySelector<HTMLElement>(".board-photos");
  if (people)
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
        .fromTo(shots, { opacity: 0 }, { opacity: 1, duration: 0.08, ease: "none", stagger: 0.035 }, 0.06)
        .fromTo(".board-title a", { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, 0.72)
        .to({}, { duration: 0.12 });
      // Keyboard focus moves on to the settled photos, so it is never on a hidden one.
      const settle = (event: FocusEvent) => {
        const trigger = timeline.scrollTrigger!;
        if ((event.target as Element).matches(":focus-visible") && trigger.progress < 0.95)
          scrollTo({ top: trigger.end, behavior: "instant" });
      };
      people.addEventListener("focusin", settle);
      return () => {
        people.removeEventListener("focusin", settle);
        people.classList.remove("playing");
      };
    });
  // About: the words fade away, a pane of glass comes in over the wall and the
  // story slides through it. Everything is tied to one timeline, measured in
  // screens of scrolling, so nothing starts or stops on its own.
  const story = root.querySelector<HTMLElement>(".ab-scene");
  if (story) {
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
      gsap.from(words.words, { opacity: 0, filter: "blur(14px)", y: 18, duration: 1.1, ease: "power2.out", stagger: 0.028, delay: 0.15, clearProps: "filter,transform" });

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
      // A link reached by keyboard brings its panel into view.
      const reveal = (event: FocusEvent) => {
        const at = panels.findIndex((panel) => panel.contains(event.target as Node));
        const { start, end: last } = play.scrollTrigger!;
        if (at > 0 && (event.target as Element).matches(":focus-visible"))
          scrollTo({ top: start + ((stops[at - 1] + slide + 0.2) / play.duration()) * (last - start), behavior: "instant" });
      };
      story.addEventListener("focusin", reveal);
      return () => {
        story.removeEventListener("focusin", reveal);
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
  if (root.querySelector(".ab"))
    scenes.add("(prefers-reduced-motion:no-preference)", () => {
      const team = root.querySelector<HTMLElement>(".ab-team")!;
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
  // The speakers collage: its columns settle at slightly different speeds.
  if (root.querySelector(".collage"))
    scenes.add("(min-width:1000px)", () => {
      gsap.utils.toArray<HTMLElement>(".collage-col", root).forEach((col, i) =>
        gsap.to(col, {
          y: [0, -56, -16, -80][i],
          ease: "none",
          scrollTrigger: { trigger: ".collage", start: "top top", end: "bottom top", scrub: 0.6 },
        }),
      );
    });
  const rows = gsap.utils.toArray<HTMLElement>(".club-step", root);
  if (rows.length)
    scenes.add("(min-width:768px)", () => {
      const slides = gsap.utils.toArray<HTMLElement>(
        ".club-stage figure",
        root,
      );
      const activate = (index: number) => {
        slides.forEach((slide, i) =>
          slide.classList.toggle("current", i === index),
        );
      };
      rows.forEach((row, i) => {
        ScrollTrigger.create({
          trigger: row,
          start: "top center",
          end: "bottom center",
          onEnter: () => activate(i),
          onEnterBack: () => activate(i),
        });
        gsap.fromTo(
          row,
          { "--step": "0%" },
          {
            "--step": "100%",
            ease: "none",
            scrollTrigger: {
              trigger: row,
              start: "top center",
              end: "bottom center",
              scrub: 0.45,
            },
          },
        );
      });
    });
  // The film card grows to full width and its corners tighten as it arrives.
  const reel = root.querySelector<HTMLElement>(".reel-frame");
  if (reel)
    gsap.fromTo(
      reel,
      { "--reel-scale": 0.84, "--reel-radius": "56px" },
      {
        "--reel-scale": 1,
        "--reel-radius": "20px",
        ease: "none",
        scrollTrigger: {
          trigger: reel,
          start: "top bottom",
          end: "top 25%",
          scrub: 0.6,
        },
      },
    );
  // Photos and object renders drift inside their frames, as on the reference.
  gsap.utils
    .toArray<HTMLElement>(
      ".chapter-frame .chapter-image, .report-grid .img-frame > img",
      root,
    )
    .forEach((img) =>
      gsap.fromTo(
        img,
        { scale: 1.12, yPercent: -4 },
        {
          scale: 1,
          yPercent: 4,
          ease: "none",
          scrollTrigger: {
            trigger: img.parentElement,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      ),
    );
  // Traced-style arrivals: cards rise out of a blur in a short stagger, and
  // section headlines read in character by character as they cross the fold.
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    const cards = gsap.utils.toArray<HTMLElement>(
      ".report:not(.access) .report-grid > :not(.sform-card), .guest-chats article",
      root,
    );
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
  // These headings are all further down, so splitting them into letters waits
  // until the page has opened.
  const split = () =>
    scenes.add("(prefers-reduced-motion:no-preference)", () => {
      gsap.utils
        .toArray<HTMLElement>(".club-row h2, .guest-panel > h2, .guest-chats > h2", root)
        .forEach((heading) => {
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
  const idle = "requestIdleCallback" in window;
  const later = idle ? requestIdleCallback(split, { timeout: 2000 }) : setTimeout(split, 300);
  return () => {
    if (idle) cancelIdleCallback(later as number);
    else clearTimeout(later);
    scenes.revert();
  };
}
