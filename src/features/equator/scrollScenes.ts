import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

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
        const exit = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: opening,
            start: "top top",
            end: () => "+=" + duration() * (phone() ? 1 : 1.1),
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
          .to(".film-glass", { "--wipe": "100%", duration: 0.6 }, 0.05)
          .to(".film-color", { opacity: 1, duration: 1.1 }, 0.4)
          .to({}, { duration: 1 }, 0.91);
        gsap.set(story.words, { opacity: 0, y: 24 });
        gsap.set(story.chars, { opacity: 0.62 });
        const read = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: opening,
                        start: () => "top -=" + duration() * (phone() ? 0.3 : 0.45),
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
  const scene = root.querySelector<HTMLElement>(".scene");
  if (scene)
    scenes.add("(min-height:680px) and (min-width:350px)", () => {
      const panels = gsap.utils.toArray<HTMLElement>(".scene-panel", scene);
      const screen = scene.querySelector<HTMLElement>(".scene-screen")!;
      // Fall back to flowing panels for zoomed text or a short viewport.
      if (panels.some((panel) => panel.scrollHeight > innerHeight - 40)) return;
      scene.classList.add("playing");
      const panelsIn = panels.map((panel) =>
        gsap.fromTo(
          panel,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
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
          onUpdate: ({ progress }) => {
            panelsIn.forEach((animation, i) => {
              if (progress * panels.length >= i + 0.4)
                animation.timeScale(1).play();
              else animation.timeScale(2.4).reverse();
            });
          },
        },
      });
      timeline
        .to(".scene-opening", {
          opacity: 0,
          filter: "blur(16px)",
          duration: 1,
          ease: "none",
        })
        .to({}, { duration: panels.length - 1 });
      if (scene.classList.contains("scene-program")) {
        timeline.to(
          ".ross-photo img",
          { scale: 1.08, transformOrigin: "50% 30%", ease: "none", duration: panels.length },
          0,
        );
      }
      return () => scene.classList.remove("playing");
    });
  // The speakers opening: an oval window opens to full bleed, the photograph
  // breaks into strips and each strip turns over to a portrait.
  const strips = root.querySelector<HTMLElement>(".strips");
  if (strips) {
    const open = (mobile: boolean) => {
      strips.classList.add("playing");
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: strips,
          start: "top top",
          end: () => "+=" + (strips.offsetHeight - innerHeight),
          scrub: 0.8,
          onUpdate: (self) =>
            strips.classList.toggle("ready", self.progress > 0.86),
        },
      });
      timeline
        .to(".strips-stage h1", { opacity: 0, filter: "blur(12px)", duration: 0.2 }, 0)
        .to(".strips-row", { clipPath: "inset(0svh 0% round 0px)", "--zoom": 1, "--drop": "0%", duration: 0.34, ease: "power1.inOut" }, 0)
        .to(".strips-stage", { backgroundColor: "#062a47", duration: 0.02 }, 0.32)
        .to(".strips-row", mobile
          ? { padding: "78px 16px 28px", gap: "8px", duration: 0.2, ease: "power2.inOut" }
          : { padding: "14svh 24px 23svh", gap: "12px", duration: 0.2, ease: "power2.inOut" }, 0.34)
        .to(".strip-front, .strip-back", { borderRadius: mobile ? 14 : 20, duration: 0.16 }, 0.34)
        .to(".strip-turn", {
          [mobile ? "rotationX" : "rotationY"]: 180,
          duration: 0.24,
          ease: "power2.inOut",
          stagger: { each: 0.034, from: "start" },
        }, 0.4)
        .fromTo(".strip-label", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.02 }, 0.66)
        .to({}, { duration: 0.08 }, 0.92);
      // Someone tabbing through the links gets the finished row, not hidden links.
      const reveal = (event: FocusEvent) => {
        const trigger = timeline.scrollTrigger;
        if (!trigger || strips.classList.contains("ready") || !(event.target as Element).closest("a")) return;
        window.scrollTo({ top: trigger.end, behavior: "instant" });
        trigger.getTween()?.progress(1);
      };
      strips.addEventListener("focusin", reveal);
      return () => {
        strips.removeEventListener("focusin", reveal);
        strips.classList.remove("playing", "ready");
      };
    };
    scenes.add("(min-width:768px) and (min-height:600px)", () => open(false));
    scenes.add("(max-width:767px) and (min-width:340px) and (min-height:600px)", () => open(true));
  }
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
      ".chapter-frame .chapter-image, .report-grid .img-frame > img, .photo-grid img",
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
  const team = root.querySelector(".club-team");
  if (team)
    gsap.fromTo(
      ".club-team > img",
      { clipPath: "inset(0 30% round 400px)" },
      {
        clipPath: "inset(0 0% round 400px)",
        ease: "power2.out",
        scrollTrigger: {
          trigger: team,
          start: "top 60%",
          end: "center 55%",
          scrub: 1,
        },
      },
    );
  // Traced-style arrivals: cards rise out of a blur in a short stagger, and
  // section headlines read in character by character as they cross the fold.
  scenes.add("(prefers-reduced-motion:no-preference)", () => {
    const cards = gsap.utils.toArray<HTMLElement>(
      ".guest-card, .report:not(.access) .report-grid > :not(.sform-card), .photo-grid > *, .guest-chats article",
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
  return () => scenes.revert();
}
