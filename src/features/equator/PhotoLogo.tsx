import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import cut from "./photoLogo.json";
import { nextMix, readSeen, writeSeen } from "./photoMixes";
import { followScroll, isSlow, PACES, paceFor, RUSH } from "./photoPace";
import "./photoLogo.css";

/* The UBLDA mark in 23 pieces, each filled with a club photo. `box` is where
   the piece sits in the logo. `shape` is the photo's outline inside that box and
   `cell` the color showing around it. A mix gives every piece its photo and
   where the whole photo would lie, measured on the same box. All in percent.
   docs/photo-logo.md says how they are made. */
type Point = [x: number, y: number];

const polygon = (points: Point[]) => `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",")})`;
const points = (list: string) => list.split(" ").map((pair) => pair.split(",").map(Number) as Point);
/** A rectangle in as many points as every outline, clockwise from the top left like them. */
const RECTANGLE = polygon(
  Array.from({ length: 48 }, (_, i): Point => {
    const along = ((i % 12) / 12) * 100;
    return i < 12 ? [along, 0] : i < 24 ? [100, along] : i < 36 ? [100 - along, 100] : [0, 100 - along];
  }),
);
/** The color's own box is this much larger than the photo's on each side, as in photoLogo.css. */
const EDGE = 12;
const PIECES = cut.pieces.map((piece) => ({
  ...piece,
  clip: polygon(points(piece.shape)),
  rim: polygon(points(piece.cell).map(([x, y]) => [((x + EDGE) / (100 + 2 * EDGE)) * 100, ((y + EDGE) / (100 + 2 * EDGE)) * 100])),
}));
const MIXES = cut.mixes.map((mix) => mix.map(([photo]) => photo));
const fill = (mix: number) => PIECES.map((piece, i) => {
  const [photo, ...full] = cut.mixes[mix][i];
  return { ...piece, ...cut.photos[photo], full, cut: `/team/logo/set/${cut.photos[photo].id}-${i}.webp` };
});
type Photo = ReturnType<typeof fill>[number];
const FRAME = polygon(
  Array.from({ length: 48 }, (_, i): Point => {
    const side = (100 * EDGE * 0.7) / (100 + 2 * EDGE);
    const along = side + ((i % 12) / 12) * (100 - 2 * side);
    return i < 12 ? [along, side] : i < 24 ? [100 - side, along] : i < 36 ? [100 - along, 100 - side] : [side, 100 - along];
  }),
);
/** The piece's outline, measured against the whole photo. */
const pieceInPhoto = (photo: Photo) =>
  polygon(points(photo.shape).map(([x, y]) => [((x - photo.full[0]) / photo.full[2]) * 100, ((y - photo.full[1]) / photo.full[3]) * 100]));

const whole = (id: string) => `/team/logo/set/${id}.webp`;
const fetchWhole = (id: string) => void (new Image().src = whole(id));
const EASE = "cubic-bezier(.45,0,.1,1)";

/** Lays the photos loose. Returns three paused animations for each photo and one
    for the mark that take them to their places. */
function scatter(el: HTMLElement) {
  const places = PIECES.map((_, i) => i).sort(() => Math.random() - 0.5);
  const across = 5;
  const down = Math.ceil(PIECES.length / across);
  const timing = { duration: 1000, easing: EASE, fill: "backwards" as const };
  const turns = [...el.querySelectorAll<HTMLElement>(".plogo-piece")].flatMap((piece, i) => {
    const [x, y, w, h] = PIECES[i].box;
    const place = places[i];
    // Turned pieces reach further, and none may widen a small page.
    const reach = (w + h / 4) / 2 - 4;
    const toX = Math.min(100 - reach, Math.max(reach, ((place % across) + 0.5 + (Math.random() - 0.5) * 0.5) * (108 / across) - 4));
    const toY = (Math.floor(place / across) + 0.5 + (Math.random() - 0.5) * 0.5) * (100 / down);
    const loose = `translate(${((toX - x - w / 2) / w) * 100}%, ${((toY - y - h / 2) / h) * 100}%) rotate(${(Math.random() - 0.5) * 26}deg) scale(.86)`;
    return [
      piece.animate([{ transform: loose }, { transform: "none" }], timing),
      piece.firstElementChild!.animate([{ clipPath: FRAME }, { clipPath: FRAME, offset: 0.2 }, { clipPath: PIECES[i].rim }], timing),
      piece.lastElementChild!.animate([{ clipPath: RECTANGLE }, { clipPath: RECTANGLE, offset: 0.2 }, { clipPath: PIECES[i].clip }], timing),
    ];
  });
  // It ends at the mark's own opacity, which is lower while a photo is open.
  turns.push(el.querySelector(".plogo-mark")!.animate({ opacity: 0, offset: 0 }, timing));
  turns.forEach((one) => one.pause());
  return turns;
}

/** Photos of the club that gather into the UBLDA logo, a new mix on every visit.
    Picking one lifts it out and opens it to its full frame in front of the others. */
export function PhotoLogo() {
  // The page's file is the same for everyone, so it holds the plain logo.
  const [mix] = useState(() => (import.meta.env.SSR ? null : nextMix(MIXES, readSeen(MIXES.length))));
  const photos = useMemo(() => (mix === null ? [] : fill(mix)), [mix]);
  useEffect(() => {
    if (mix === null) return;
    const seen = readSeen(MIXES.length);
    if (seen.at(-1) !== mix) writeSeen([...seen, mix], MIXES.length);
  }, [mix]);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const stage = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  /** Photos on their way back to their pieces. Quick steps leave more than one. */
  const [leaving, setLeaving] = useState<number[]>([]);

  // Someone who was here before keeps the short build for the whole visit.
  const [returning] = useState(() => !import.meta.env.SSR && readSeen(MIXES.length).length > 0);

  // The plain logo stands until every photo is ready. If the reader isn't here
  // yet, the photos then lie loose and build the logo when they arrive. If the
  // reader is already looking, the photos fade in where they belong.
  useLayoutEffect(() => {
    const el = stage.current!;
    if (el.dataset.state === "built") return;
    el.dataset.state = "waiting";
    const pictures = [...el.querySelectorAll<HTMLImageElement>(".plogo-piece img")];
    const scroll = followScroll();
    let ready = false;
    let inView = false;
    let gone = false;
    let turns: Animation[] = [];
    const settle = () => {
      el.dataset.state = "built";
      arrive.disconnect();
    };
    const unfollow = () => {
      removeEventListener("scroll", hurry);
      scroll.stop();
    };
    // Whoever rushes on in the middle of it sees it finish at once.
    const hurry = () => {
      if (scroll.speed() >= RUSH) turns.forEach((one) => one.finish());
    };
    const play = () => {
      settle();
      const pace = paceFor({ speed: scroll.speed(), returning, slow: isSlow() });
      if (pace === "none") {
        turns.forEach((one) => one.cancel());
        return;
      }
      const { move, spread } = PACES[pace];
      // The photos nearest to where the reader comes from go first.
      const { top, height } = el.getBoundingClientRect();
      const fromTop = top + height / 2 > innerHeight / 2;
      const order = PIECES.map(({ box }, i) => ({ i, y: box[1] + box[3] / 2 })).sort((a, b) => (fromTop ? a.y - b.y : b.y - a.y));
      const mark = turns.at(-1)!;
      mark.effect!.updateTiming({ duration: move * 0.4, delay: spread + move * 0.6 });
      PIECES.forEach((_, i) => {
        const delay = (order.findIndex((one) => one.i === i) / (PIECES.length - 1)) * spread;
        turns.slice(i * 3, i * 3 + 3).forEach((one) => one.effect!.updateTiming({ duration: move, delay }));
      });
      // Once the logo stands, a ripple shows that the photos can be picked.
      if (pace === "full")
        turns.push(
          ...[...el.querySelectorAll<HTMLElement>(".plogo-piece")].map((piece, i) =>
            piece.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 600, delay: spread + move + 100 + PIECES[i].box[0] * 5, easing: "ease-in-out" }),
          ),
        );
      turns.forEach((one) => one.play());
      addEventListener("scroll", hurry, { passive: true });
      void Promise.allSettled(turns.map((one) => one.finished)).then(unfollow);
    };
    const arrive = new IntersectionObserver(
      (seen) => {
        inView = seen.at(-1)!.isIntersecting;
        if (inView && ready && el.dataset.state === "loose") play();
      },
      { threshold: 0.25 },
    );
    const load = new IntersectionObserver(
      (seen) => {
        if (!seen.at(-1)!.isIntersecting) return;
        load.disconnect();
        pictures.forEach((picture) => (picture.loading = "eager"));
        void Promise.allSettled(pictures.map((picture) => picture.decode())).then(() => {
          if (gone) return;
          ready = true;
          const { top, bottom } = el.getBoundingClientRect();
          if (still || inView || (top < innerHeight && bottom > 0)) return settle();
          turns = scatter(el);
          el.dataset.state = "loose";
        });
      },
      { rootMargin: "200% 0px" },
    );
    load.observe(el);
    if (!still) arrive.observe(el);
    return () => {
      gone = true;
      load.disconnect();
      arrive.disconnect();
      unfollow();
      turns.forEach((one) => one.cancel());
    };
  }, [still, returning]);

  const show = (next: number | null) => {
    setLeaving(still || open === null ? leaving.filter((i) => i !== next) : [...leaving, open].filter((i) => i !== next));
    setOpen(next);
  };
  const close = () => {
    if (open === null) return;
    stage.current!.querySelectorAll<HTMLElement>(".plogo-piece")[open].focus({ preventScroll: true });
    show(null);
  };
  const step = (by: number) => show((open! + by + photos.length) % photos.length);

  const opened = open !== null;
  // A piece can be picked while half the logo is off the screen. The photo and
  // its controls come into view, clear of the menu and the event banner.
  const comeIntoView = useEffectEvent(() => {
    const el = stage.current!;
    const banner = document.querySelector<HTMLElement>(".eq-promo-bar")?.offsetHeight ?? 0;
    const below = el.querySelector(".plogo-controls")!.getBoundingClientRect().bottom + 16 - (innerHeight - banner);
    const above = el.getBoundingClientRect().top + el.querySelector<HTMLElement>(".plogo-photo")!.offsetTop - 72;
    const by = below > 0 ? below : Math.max(below, Math.min(0, above));
    if (by) scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
  });
  useEffect(() => {
    if (!opened) return;
    stage.current!.querySelector<HTMLElement>(".plogo-controls button")!.focus({ preventScroll: true });
    comeIntoView();
  }, [opened]);
  useEffect(() => {
    if (!opened) return;
    const outside = (event: PointerEvent) => {
      if (!(event.target as Element).closest(".plogo-piece, .plogo-photo, .plogo-controls")) show(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });

  return (
    <div
      className="plogo"
      ref={stage}
      data-open={opened}
      onKeyDown={(event) => {
        if (!opened) return;
        if (event.key === "Escape") close();
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
    >
      {/* The whole mark closes the hairlines between the colors. */}
      <span className="plogo-mark">
        <img src="/logo-mark.svg" width={1000} height={1000} alt="" loading="lazy" decoding="async" />
      </span>
      <ul>
        {photos.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              className="plogo-piece"
              style={{ left: `${photo.box[0]}%`, top: `${photo.box[1]}%`, width: `${photo.box[2]}%`, height: `${photo.box[3]}%` }}
              aria-expanded={open === i}
              onClick={() => (open === i ? close() : show(i))}
              onPointerEnter={() => fetchWhole(photo.id)}
              onFocus={() => fetchWhole(photo.id)}
            >
              <span data-color={photo.color} style={{ clipPath: photo.rim }} />
              <img
                src={photo.cut}
                style={{ clipPath: photo.clip }}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
              />
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite">
        {[...leaving, ...(open === null ? [] : [open])].map((i) => (
          <Opened key={i} photo={photos[i]} still={still} out={i !== open} onGone={() => setLeaving((rest) => rest.filter((it) => it !== i))} />
        ))}
      </div>
      {opened && (
        <div className="plogo-controls" role="group" aria-label="Club photos">
          <button type="button" aria-label="Previous photo" onClick={() => step(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next photo" onClick={() => step(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
          <button type="button" aria-label="Close" onClick={close}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

/** Milliseconds a photo takes to open, and how much faster it goes back. */
const OPENING = 680;
const BACK = -OPENING / 520;

/** A whole photo in front of the logo. It grows out of its piece and folds back
    into it, from wherever it is when someone changes their mind halfway. */
function Opened({ photo, still, out, onGone }: { photo: Photo; still: boolean; out: boolean; onGone: () => void }) {
  const figure = useRef<HTMLElement>(null);
  const turns = useRef<Animation[]>([]);
  const [x, y, w, h] = photo.box;
  const [left, top, width, height] = photo.full;
  const [across, down] = photo.size;

  useLayoutEffect(() => {
    if (still) return out ? onGone() : undefined;
    const el = figure.current!;
    // Measured again on the way back, as the window may have changed since.
    const { offsetWidth: logo } = el.closest<HTMLElement>(".plogo")!;
    const scale = ((w * width) / 1e4) * (logo / el.offsetWidth);
    const fromX = ((x + (left * w) / 100) / 100) * logo - el.offsetLeft;
    const fromY = ((y + (top * h) / 100) / 100) * logo - el.offsetTop;
    const path = [{ transform: `translate(${fromX}px, ${fromY}px) scale(${scale})` }, { transform: "none" }];
    if (turns.current.length) (turns.current[0].effect as KeyframeEffect).setKeyframes(path);
    else {
      const timing = { duration: OPENING, easing: EASE, fill: "both" as const };
      turns.current = [
        el.animate(path, timing),
        el.querySelector(".plogo-frame")!.animate([{ clipPath: pieceInPhoto(photo) }, { clipPath: RECTANGLE }], timing),
        el.querySelector(".plogo-shade")!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], timing),
      ];
      if (out) turns.current.forEach((one) => (one.currentTime = OPENING));
    }
    turns.current.forEach((one) => {
      one.playbackRate = out ? BACK : 1;
      one.play();
    });
    turns.current[0].onfinish = out ? onGone : null;
    // One run each time it opens or goes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out]);
  useEffect(() => {
    if (still) turns.current.forEach((one) => one.finish());
  }, [still]);

  return (
    <figure className="plogo-photo" ref={figure} aria-hidden={out} style={{ "--ratio": across / down } as CSSProperties}>
      <span className="plogo-shade" />
      <span className="plogo-frame">
        {/* The piece itself holds the place while the whole photo loads. */}
        <img src={photo.cut} alt="" style={{ left: `${(-left / width) * 100}%`, top: `${(-top / height) * 100}%`, width: `${10000 / width}%`, height: `${10000 / height}%` }} />
        <img src={whole(photo.id)} width={across} height={down} alt={photo.alt} />
      </span>
    </figure>
  );
}
