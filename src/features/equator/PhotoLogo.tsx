import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import cut from "./photoLogo.json";
import "./photoLogo.css";

/* Each photo is cut to one piece of the UBLDA mark. `box` is where the piece
   sits in the logo. The rest is measured inside that box: `shape` is the
   photo's outline, `cell` the color showing around it and `full` where the
   whole photo would lie. All in percent. */
type Photo = (typeof cut)[number];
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
const PHOTOS = cut.map((photo) => ({
  ...photo,
  clip: polygon(points(photo.shape)),
  rim: polygon(points(photo.cell).map(([x, y]) => [((x + EDGE) / (100 + 2 * EDGE)) * 100, ((y + EDGE) / (100 + 2 * EDGE)) * 100])),
}));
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

const src = (id: string, size = "") => `/team/logo/${id}${size}.webp`;
const fetchFull = (id: string) => void (new Image().src = src(id, "-full"));
const EASE = "cubic-bezier(.45,0,.1,1)";

/** Photos of the club that gather into the UBLDA logo. Picking one lifts it out
    and opens it to its full frame in front of the others. */
export function PhotoLogo() {
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const stage = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<number | null>(null);

  // The photos lie loose until the reader gets here, then build the logo from
  // the ground up.
  useLayoutEffect(() => {
    const el = stage.current!;
    if (still || el.dataset.built) return;
    const places = PHOTOS.map((_, i) => i).sort(() => Math.random() - 0.5);
    const across = 6;
    const down = Math.ceil(PHOTOS.length / across);
    const order = PHOTOS.map(({ box }, i) => ({ i, low: box[1] + box[3] })).sort((a, b) => b.low - a.low);
    const turns = [...el.querySelectorAll<HTMLElement>(".plogo-piece")].map((piece, i) => {
      const [x, y, w, h] = PHOTOS[i].box;
      const place = places[i];
      const toX = ((place % across) + 0.5 + (Math.random() - 0.5) * 0.5) * (108 / across) - 4;
      const toY = (Math.floor(place / across) + 0.5 + (Math.random() - 0.5) * 0.5) * (100 / down);
      const loose = `translate(${((toX - x - w / 2) / w) * 100}%, ${((toY - y - h / 2) / h) * 100}%) rotate(${(Math.random() - 0.5) * 26}deg) scale(.86)`;
      const timing = { duration: 1500, delay: order.findIndex((one) => one.i === i) * 95, easing: EASE, fill: "backwards" as const };
      return [
        piece.animate([{ transform: loose }, { transform: "none" }], timing),
        piece.firstElementChild!.animate([{ clipPath: FRAME }, { clipPath: FRAME, offset: 0.2 }, { clipPath: PHOTOS[i].rim }], timing),
        // Once the logo stands, a ripple shows that the photos can be picked.
        piece.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 700, delay: 4300 + x * 9, easing: "ease-in-out" }),
        piece.lastElementChild!.animate([{ clipPath: RECTANGLE }, { clipPath: RECTANGLE, offset: 0.2 }, { clipPath: PHOTOS[i].clip }], timing),
      ];
    });
    const all = [...turns.flat(), el.querySelector(".plogo-mark")!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 3900, fill: "backwards" })];
    all.forEach((one) => one.pause());
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.at(-1)!.isIntersecting) return;
        watch.disconnect();
        el.dataset.built = "true";
        all.forEach((one) => one.play());
      },
      { threshold: 0.45 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      all.forEach((one) => one.cancel());
    };
  }, [still]);

  const show = (next: number | null) => {
    setLeaving(still ? null : open);
    setOpen(next);
  };
  const close = () => {
    if (open === null) return;
    stage.current!.querySelectorAll<HTMLElement>(".plogo-piece")[open].focus({ preventScroll: true });
    show(null);
  };
  const step = (by: number) => show((open! + by + PHOTOS.length) % PHOTOS.length);

  const opened = open !== null;
  useEffect(() => {
    if (opened) stage.current!.querySelector<HTMLElement>(".plogo-controls button")!.focus({ preventScroll: true });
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
        {PHOTOS.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              className="plogo-piece"
              style={{ left: `${photo.box[0]}%`, top: `${photo.box[1]}%`, width: `${photo.box[2]}%`, height: `${photo.box[3]}%` }}
              aria-expanded={open === i}
              onClick={() => (open === i ? close() : show(i))}
              onPointerEnter={() => fetchFull(photo.id)}
              onFocus={() => fetchFull(photo.id)}
            >
              <span data-color={photo.color} style={{ clipPath: photo.rim }} />
              <img
                src={src(photo.id)}
                srcSet={`${src(photo.id, "-s")} ${Math.round(photo.box[2] * 8.4)}w, ${src(photo.id)} ${Math.round(photo.box[2] * 16.8)}w`}
                sizes={`(max-width: 767px) ${Math.round(photo.box[2] * 0.92)}vw, ${Math.round(photo.box[2] * 0.5)}vw`}
                style={{ clipPath: photo.clip }}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
              />
            </button>
          </li>
        ))}
      </ul>
      {leaving !== null && leaving !== open && <Opened key={`${leaving} out`} photo={PHOTOS[leaving]} still={still} out onGone={() => setLeaving(null)} />}
      <div aria-live="polite">{open !== null && <Opened key={open} photo={PHOTOS[open]} still={still} />}</div>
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

/** A whole photo in front of the logo. It grows out of its piece and folds back into it. */
function Opened({ photo, still, out, onGone }: { photo: Photo; still: boolean; out?: boolean; onGone?: () => void }) {
  const figure = useRef<HTMLElement>(null);
  const [x, y, w, h] = photo.box;
  const [left, top, width, height] = photo.full;
  const [across, down] = photo.size;

  useLayoutEffect(() => {
    if (still) return;
    const el = figure.current!;
    const box = el.parentElement!.closest<HTMLElement>(".plogo")!.getBoundingClientRect();
    const now = el.getBoundingClientRect();
    const scale = (((w / 100) * width) / 100) * (box.width / now.width);
    const fromX = box.left + ((x + (left * w) / 100) / 100) * box.width - now.left;
    const fromY = box.top + ((y + (top * h) / 100) / 100) * box.height - now.top;
    const frame = el.querySelector<HTMLElement>(".plogo-frame")!;
    const timing = { duration: out ? 520 : 680, easing: EASE, direction: out ? ("reverse" as const) : ("normal" as const), fill: "both" as const };
    const all = [
      el.animate([{ transform: `translate(${fromX}px, ${fromY}px) scale(${scale})` }, { transform: "none" }], timing),
      frame.animate([{ clipPath: pieceInPhoto(photo) }, { clipPath: RECTANGLE }], timing),
      el.querySelector(".plogo-shade")!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], timing),
    ];
    if (out) all[0].onfinish = () => onGone!();
    return () => all.forEach((one) => one.cancel());
    // One run for each photo shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <figure className="plogo-photo" ref={figure} aria-hidden={out} style={{ "--ratio": across / down } as CSSProperties}>
      <span className="plogo-shade" />
      <span className="plogo-frame">
        {/* The piece itself holds the place while the whole photo loads. */}
        <img src={src(photo.id)} alt="" style={{ left: `${(-left / width) * 100}%`, top: `${(-top / height) * 100}%`, width: `${10000 / width}%`, height: `${10000 / height}%` }} />
        <img src={src(photo.id, "-full")} width={across} height={down} alt={photo.alt} />
      </span>
    </figure>
  );
}
