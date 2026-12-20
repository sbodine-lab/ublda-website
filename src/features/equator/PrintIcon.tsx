import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { useMotionPaused } from "./motionPreference";
import "./printIcon.css";

export type PrintName =
  | "community"
  | "voice"
  | "team"
  | "work"
  | "partner"
  | "links"
  | "home"
  | "education";

// Plates in press order, bottom to top. Each lands from its own direction.
const plates = [
  { ink: "marigold", x: -15, y: 18, rotation: -1.6 },
  { ink: "teal", x: 21, y: -9, rotation: 1.3 },
  { ink: "navy", x: -9, y: -20, rotation: -0.9 },
] as const;
// Separations with no coverage are never requested.
const empty = new Set(["voice-navy", "community-teal"]);

// Under-damped spring (about 20% overshoot) normalised to settle at t = 1.
const spring = (t: number) => {
  if (t >= 1) return 1;
  const w = 12;
  const z = 0.45;
  const wd = w * Math.sqrt(1 - z * z);
  return (
    1 -
    Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))
  );
};

/**
 * A three-ink risograph print. Large placements load the per-ink separations
 * once the print nears the viewport and land them into register the first
 * time it is seen; the composite is what settles underneath, so the printed
 * overprint colours are always the final state. Reduced motion and the site's
 * pause toggle show the composite alone. Small placements use the 256 px file.
 */
export function PrintIcon({
  name,
  size = "lg",
  alt = "",
  className,
  landOn = "view",
  breathe = false,
}: {
  name: PrintName;
  size?: "lg" | "sm";
  alt?: string;
  className?: string;
  /** "current" waits for the closest figure to carry the current class. */
  landOn?: "view" | "current";
  /** A slow 1 to 2 px drift of the plates after they land. */
  breathe?: boolean;
}) {
  const paused = useMotionPaused();
  const root = useRef<HTMLSpanElement>(null);
  const composite = useRef<HTMLImageElement>(null);
  const tray = useRef<HTMLSpanElement>(null);
  const landed = useRef(false);
  const animate = size === "lg" && !paused;

  useLayoutEffect(() => {
    const el = root.current;
    const base = composite.current;
    const holder = tray.current;
    if (!animate || !el || !base || !holder) return;
    const figure = landOn === "current" ? el.closest("figure") : null;
    const isCurrent = () => !figure || figure.classList.contains("current");
    const isNext = () =>
      !!figure?.previousElementSibling?.classList.contains("current");

    let disposed = false;
    let inks: HTMLImageElement[] = [];
    let loading: Promise<boolean> | undefined;
    let timeline: gsap.core.Timeline | undefined;
    let drift: gsap.core.Tween[] = [];
    let near = false;
    let inView = false;
    let fallback = 0;

    const used = plates.filter((p) => !empty.has(`${name}-${p.ink}`));
    const load = () =>
      (loading ??= Promise.all(
        used.map((p) => {
          const img = document.createElement("img");
          img.alt = "";
          img.decoding = "async";
          img.draggable = false;
          img.src = `/prints/ink/${name}-${p.ink}.webp`;
          img.className = "print-icon__ink";
          holder.append(img);
          inks.push(img);
          return img.decode();
        }),
      ).then(
        () => !disposed,
        () => false,
      ));

    const reveal = () => {
      // Masks failed or were too slow: show the print as it is.
      gsap.to(base, { opacity: 1, duration: 0.4, ease: "power1.out" });
      landed.current = true;
    };

    const breath = () => {
      if (!breathe || disposed) return;
      // Ghost plates sit lightly over the composite so their 1 to 2 px drift
      // reads as ink edges breathing out of register.
      drift = inks.flatMap((img, i) => [
        gsap.to(img, { opacity: 0.26, duration: 1.4, ease: "sine.inOut" }),
        gsap.fromTo(
          img,
          { x: 0, y: 0, rotation: 0 },
          {
            x: [1.6, -1.4, 1.1][i],
            y: [-1.1, 1.5, 1.8][i],
            rotation: 0,
            duration: [5.6, 6.8, 7.7][i],
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: i * 0.6,
          },
        ),
      ]);
    };

    const land = () => {
      if (landed.current || timeline || disposed) return;
      landed.current = true;
      window.clearTimeout(fallback);
      timeline = gsap.timeline({ onComplete: breath });
      used.forEach((p, i) => {
        const img = inks[i];
        const at = i * 0.11;
        timeline!
          .fromTo(
            img,
            { x: p.x, y: p.y, rotation: p.rotation },
            { x: 0, y: 0, rotation: 0, duration: 0.68, ease: spring },
            at,
          )
          .fromTo(
            img,
            { opacity: 0 },
            { opacity: 1, duration: 0.22, ease: "power1.out" },
            at,
          );
      });
      // The composite carries the true overprint colours; it settles in
      // underneath as the last plate lands.
      timeline
        .to(base, { opacity: 1, duration: 0.3, ease: "power1.inOut" }, 0.6)
        .to(inks, { opacity: 0, duration: 0.3, ease: "power1.in" }, 0.66);
    };

    // Fetch separations ahead of time, for a stage figure only once it is
    // current or next in line.
    const prefetch = () => {
      if (near && !landed.current && (isCurrent() || isNext())) void load();
    };
    const tryLand = () => {
      if (!near || !inView || !isCurrent() || landed.current) return;
      void load().then((ok) => {
        if (!ok) {
          if (!disposed) reveal();
        } else if (inView && isCurrent()) land();
      });
      window.clearTimeout(fallback);
      fallback = window.setTimeout(() => {
        if (!timeline && !disposed) reveal();
      }, 1600);
    };

    if (landed.current) {
      // Motion came back after the first landing: keep the composite and only
      // resume the idle breath.
      if (breathe)
        void load().then((ok) => {
          if (ok) breath();
        });
    } else {
      gsap.set(base, { opacity: 0 });
    }

    const approach = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        prefetch();
        tryLand();
      },
      { rootMargin: "60% 0px" },
    );
    const sight = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.29;
        tryLand();
      },
      { threshold: [0, 0.3, 0.6] },
    );
    approach.observe(el);
    sight.observe(el);
    const turn = figure
      ? new MutationObserver(() => {
          prefetch();
          tryLand();
        })
      : null;
    turn?.observe(figure!, { attributes: true, attributeFilter: ["class"] });

    return () => {
      disposed = true;
      approach.disconnect();
      sight.disconnect();
      turn?.disconnect();
      window.clearTimeout(fallback);
      timeline?.kill();
      drift.forEach((t) => t.kill());
      inks.forEach((img) => img.remove());
      inks = [];
      gsap.set(base, { clearProps: "opacity" });
    };
  }, [animate, name, landOn, breathe]);

  if (size === "sm")
    return (
      <img
        className={className}
        src={`/prints/${name}-sm.webp`}
        alt={alt}
        loading="lazy"
        width={256}
        height={256}
      />
    );
  return (
    <span
      ref={root}
      className={"print-icon" + (className ? " " + className : "")}
    >
      <span className="print-icon__plate">
        <img
          ref={composite}
          src={`/prints/${name}.webp`}
          alt={alt}
          loading="lazy"
          decoding="async"
          width={1200}
          height={1200}
        />
        <span ref={tray} className="print-icon__inks" aria-hidden="true" />
      </span>
    </span>
  );
}
