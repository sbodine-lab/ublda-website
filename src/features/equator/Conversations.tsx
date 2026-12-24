import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Link, useNavigationType } from "react-router-dom";
import { orderSeen } from "../../lib/firstLook";
import { mixed } from "../../lib/mixed";
import { guests } from "./guests";
import { useMotionPaused } from "./motionPreference";
import { copies } from "./photoSizes";

/** How long each speaker stays in front, in milliseconds. */
const STAY = 6000;
const n = guests.length;

/** The order, who is in front and whether the row was stopped, for readers who
    open a profile and come Back. */
let last: { order: typeof guests; index: number; stopped: boolean } | undefined;

/** Everyone who spoke, in a new order each visit. The row moves along slowly by
    itself while it is on screen, waits for anyone who points at it or tabs into
    it, and stops for good once someone picks a speaker. `index` keeps counting, so the row never runs back. */
export function Conversations() {
  // The first page of a visit counts as a move back too, but has nothing kept.
  const [kept] = useState(useNavigationType() === "POP" ? last : undefined);
  const [order] = useState(() => kept?.order ?? orderSeen(mixed(guests), ".club-track", ([, img]) => `/guests/${img}-`));
  const [index, setIndex] = useState(kept?.index ?? 0);
  /** How many cards keep their place on the left while the row moves on. */
  const [behind, setBehind] = useState(1);
  const [moved, setMoved] = useState(false);
  const [stopped, setStopped] = useState(kept?.stopped ?? false);
  const [pointedAt, setPointedAt] = useState(false);
  const [tabbedInto, setTabbedInto] = useState(false);
  const [inView, setInView] = useState(false);
  const still = useMotionPaused();
  const deck = useRef<HTMLDivElement>(null);
  const front = ((index % n) + n) % n;
  useEffect(() => { last = { order, index, stopped }; }, [order, index, stopped]);
  useEffect(() => {
    // In view while it crosses the middle of the screen. A share of the row
    // itself would never be reached on a phone held sideways, where it is taller
    // than the screen.
    const watch = new IntersectionObserver((seen) => setInView(seen.at(-1)!.isIntersecting), { rootMargin: "-50% 0px" });
    watch.observe(deck.current!);
    return () => watch.disconnect();
  }, []);
  const running = inView && !still && !stopped && !pointedAt && !tabbedInto;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setMoved(false);
      setBehind(1);
      setIndex(index + 1);
    }, STAY);
    return () => clearTimeout(timer);
  }, [running, index]);
  const go = (to: number) => {
    const row = deck.current!.firstElementChild as HTMLElement;
    // Quick steps leave cards behind that are still on their way out. They keep
    // their place too, as long as enough are left to fill the row.
    const moving = row.getAnimations().length > 0;
    const inRow = Math.ceil((deck.current!.clientWidth - parseFloat(getComputedStyle(deck.current!).paddingLeft)) / (row.clientWidth + parseFloat(getComputedStyle(row).columnGap)));
    setStopped(true);
    setMoved(true);
    setBehind(Math.max(1, to - index, moving ? Math.min(behind + to - index, n - inRow) : 0));
    setIndex(to);
  };
  /** Where a finger came down. Two fingers zoom, so they never count as a swipe. */
  const touch = useRef<{ x: number; y: number }>(undefined);
  return (
    <section
      className="club-talks"
      id="our-work"
      aria-labelledby="talks-title"
      aria-roledescription="carousel"
    >
      <div className="club-row">
        <div>
          <h2 id="talks-title">
            Who we heard from{" "}
            <br />
            <em>in 2026</em>
          </h2>
        </div>
        <Link to="/speakers">Meet our speakers</Link>
      </div>
      <div
        className="club-deck"
        ref={deck}
        onPointerEnter={(e) => e.pointerType === "mouse" && setPointedAt(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPointedAt(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setTabbedInto(true)}
        onBlur={() => setTabbedInto(false)}
        onTouchStart={(e) => (touch.current = e.touches.length > 1 ? undefined : { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const across = touch.current.x - e.changedTouches[0].clientX;
          const down = touch.current.y - e.changedTouches[0].clientY;
          // A scroll that drifts sideways is not a swipe.
          if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(down) * 1.5)
            go(index + Math.sign(across));
        }}
      >
        <div
          className={moved ? "club-track" : "club-track is-slow"}
          style={{ "--slide": index } as CSSProperties}
        >
          {order.map(([name, img, role, story], i) => {
            // Whoever has gone by waits again at the far end, one row further on.
            const row = Math.ceil((index - behind - i) / n);
            const place = i + row * n;
            return (
              <article
                key={name}
                aria-hidden={i !== front}
                style={{ "--row": row * n } as CSSProperties}
                onClick={i !== front ? () => go(place) : undefined}
              >
                <div>
                  <div className="portrait-frame">
                    <img
                      loading={inView ? "eager" : "lazy"}
                      decoding="async"
                      src={"/guests/" + img + "-900.webp"}
                      srcSet={copies("/guests/" + img + "-900.webp")}
                      sizes="(max-width: 767px) 68vw, min(31vw, 442px)"
                      alt=""
                    />
                  </div>
                  <h3>{i === front ? <Link className="card-link" to={"/speakers/" + img}>{name}</Link> : name}</h3>
                  <p>{role}</p>
                </div>
                <p>{story}</p>
              </article>
            );
          })}
        </div>
      </div>
      <p className="sr-only" role="status">
        {moved && `${order[front][0]}, ${front + 1} of ${n}`}
      </p>
      <div className="club-controls">
        <button aria-label="Previous speaker" onClick={() => go(index - 1)}>
          <ArrowLeft />
        </button>
        <button aria-label="Next speaker" onClick={() => go(index + 1)}>
          <ArrowRight />
        </button>
        {!still && (
          <button aria-label={stopped ? "Play speakers" : "Pause speakers"} onClick={() => setStopped(!stopped)}>
            {stopped ? <Play /> : <Pause />}
          </button>
        )}
      </div>
    </section>
  );
}
