import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Link, useNavigationType } from "react-router-dom";
import { mixed } from "../../lib/mixed";
import { guests } from "./guests";
import { useMotionPaused } from "./motionPreference";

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
  const [order] = useState(() => kept?.order ?? mixed(guests));
  const [index, setIndex] = useState(kept?.index ?? 0);
  /** How many cards keep their place on the left while the row moves on. */
  const [behind, setBehind] = useState(1);
  const [moved, setMoved] = useState(false);
  const [stopped, setStopped] = useState(kept?.stopped ?? false);
  const [busy, setBusy] = useState(false);
  const [inView, setInView] = useState(false);
  const still = useMotionPaused();
  const deck = useRef<HTMLDivElement>(null);
  const front = ((index % n) + n) % n;
  useEffect(() => { last = { order, index, stopped }; }, [order, index, stopped]);
  useEffect(() => {
    const watch = new IntersectionObserver((seen) => setInView(seen.at(-1)!.isIntersecting), { threshold: 0.5 });
    watch.observe(deck.current!);
    return () => watch.disconnect();
  }, []);
  const running = inView && !still && !stopped && !busy;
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
    setStopped(true);
    setMoved(true);
    setBehind(Math.max(1, to - index));
    setIndex(to);
  };
  const touch = useRef({ x: 0, y: 0 });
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
        onPointerEnter={(e) => e.pointerType === "mouse" && setBusy(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setBusy(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setBusy(true)}
        onBlur={() => setBusy(false)}
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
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
