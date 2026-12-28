import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { events, EVENT_BOUNDARIES, isPastEvent } from "../../lib/events";
import { MEET_THE_CLUBS } from "../../lib/recruiting";
import { useClock } from "../../lib/useClock";
import { useMotionPaused } from "./motionPreference";
import { past } from "./pastEvents";
import type { Stage } from "./stories/models/engine";
import { insist } from "../../lib/insist";
import type { push } from "./stories/models/events";
import { useSaver, watchLoss } from "./webgl";
import "./event-swirl.css";

const rows = past.map((row) => {
  const event = events.find((e) => e.id === row.id)!;
  return { ...row, event, to: event.recap?.to ?? `/events#${row.id}`, link: event.recap ? "Read the recap" : "Event details" };
});
const ARRIVE = 3400;

/** What someone can still come to, ahead of the past events. */
function NextUp() {
  const now = useClock(...EVENT_BOUNDARIES, MEET_THE_CLUBS.over);
  const event = events.filter((e) => !isPastEvent(e, now)).sort((a, b) => a.isoDate.localeCompare(b.isoDate))[0];
  const next = event ? [event.shortTitle ?? event.title, event.date] : now < MEET_THE_CLUBS.over ? [MEET_THE_CLUBS.name, MEET_THE_CLUBS.dates] : null;
  return next && <p className="swirl-next"><Link to="#upcoming-events">Next is {next[0]}, {next[1]}</Link></p>;
}

/** Every past event circling the club's mark. Picking one brings it forward
    with a link to its story, and a sideways drag turns the ring. That is not the
    stage's own `pull`, which turns the camera a little and springs back: this
    ring goes all the way around and keeps its speed. With motion off or Data
    Saver on, still pictures stand in. */
export function EventSwirl() {
  const paused = useMotionPaused();
  const [failed, setFailed] = useState(false);
  const saver = useSaver();
  const still = paused || saver || failed;
  const [pick, setPick] = useState(0);
  const [touched, setTouched] = useState(false);
  const [drawn, setDrawn] = useState(false);
  /** The browser has taken the drawing away for now. */
  const [dropped, setDropped] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const ring = useRef<typeof push | null>(null);
  const drag = useRef({ id: -1, x: 0, turning: false });
  const far = useRef(0);
  const latest = useRef(pick);
  const navigate = useNavigate();

  const show = useCallback(() => stage.current?.show("swirl", far.current, latest.current), []);
  const choose = (next: number) => { setTouched(true); setPick(next); };
  useEffect(() => { latest.current = pick; show(); }, [pick, show]);

  useEffect(() => {
    if (still) return;
    const holder = box.current!, surface = canvas.current!;
    let gone = false, lost = false, frame = 0;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = holder, wide = w > 899;
      // On small screens the canvas goes on behind the title and under the
      // buttons, for the shadows. On wide ones the header and the buttons need room.
      const left = wide ? w * 0.36 : 0, over = wide ? 0 : 40, tall = wide ? h : h - over - 36, size = wide ? Math.min((w - left) * 0.92, (h - 150) * 1.03) : Math.min(w * 0.92, tall * 1.06);
      // The islands spread out as far as the page lets them.
      if (ring.current) ring.current.room = Math.max(0.95, Math.min(1.25, ((w - left) / size) * 1.27 - 0.42));
      stage.current?.resize(w, h, { left: left + (w - left - size) / 2, top: over + (tall - size) / 2 - 6, size });
    };
    const sizes = new ResizeObserver(fit);
    const inView = new IntersectionObserver((seen) => stage.current?.watch(seen.at(-1)!.isIntersecting));
    // Leaning would turn the camera against the drag, so it waits.
    const lean = (e: globalThis.PointerEvent) => { if (e.pointerType === "mouse" && !ring.current?.held) stage.current?.lean(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    const unwatch = watchLoss(surface, {
      lost: () => { lost = true; setDropped(true); setDrawn(false); stage.current?.watch(false); },
      found: () => setAttempt((n) => n + 1),
      over: () => setFailed(true), // the pictures take over
    });
    void (async () => {
      try {
        const [{ createStage }, { models, push }] = await insist(() => Promise.all([import("./stories/models/engine"), import("./stories/models/events")]));
        if (gone) return;
        const made = createStage(surface, models);
        stage.current = made;
        ring.current = Object.assign(push, { by: 0, held: false });
        await made.warm("swirl");
        if (gone) return;
      } catch {
        if (!gone && !lost) setFailed(true); // no WebGL, or the models didn't load
        return;
      }
      sizes.observe(holder); inView.observe(holder);
      addEventListener("pointermove", lean, { passive: true });
      fit();
      setDrawn(true);
      setDropped(false);
      // They come up once. After a pause they are already there. The clock starts
      // on the second frame, because the first one can be slow to draw.
      const from = far.current;
      let begin = 0, frames = 0;
      const arrive = (now: number) => {
        if (++frames < 3) begin = now;
        far.current = Math.min(1, from + (now - begin) / ARRIVE);
        show();
        if (far.current < 1) frame = requestAnimationFrame(arrive);
      };
      frame = requestAnimationFrame(arrive);
    })();
    return () => {
      gone = true;
      unwatch();
      cancelAnimationFrame(frame);
      sizes.disconnect(); inView.disconnect();
      removeEventListener("pointermove", lean);
      stage.current?.dispose();
      stage.current = ring.current = null;
      setDrawn(false);
    };
  }, [still, show, attempt]);

  const under = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return stage.current?.hit(e.clientX - r.left, e.clientY - r.top);
  };
  const current = rows[pick - 1];
  const press = (e: PointerEvent) => { if (e.isPrimary && !e.button) drag.current = { id: e.pointerId, x: e.clientX, turning: false }; };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current, held = d.id === e.pointerId, surface = e.currentTarget;
    if (!ring.current) return;
    // A few pixels are still a click.
    if (held && (d.turning || Math.abs(e.clientX - d.x) > 6)) {
      if (d.turning) ring.current.by += (e.clientX - d.x) / (Math.min(surface.clientWidth, surface.clientHeight) * 0.4);
      else surface.setPointerCapture(e.pointerId);
      d.turning = ring.current.held = true;
      stage.current?.stir();
      d.x = e.clientX;
    }
    if (e.pointerType !== "mouse") return;
    surface.style.cursor = held && d.turning ? "grabbing" : under(e) ? "pointer" : "";
  };
  const release = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.style.cursor = "";
    drag.current.id = -1;
    if (ring.current) ring.current.held = false;
  };
  const tap = (e: { clientX: number; clientY: number }) => {
    if (drag.current.turning) { drag.current.turning = false; return; }
    const hit = under(e);
    if (hit && hit === pick) void navigate(current.to);
    else if (hit) choose(hit);
  };

  return (
    <section className="swirl" aria-labelledby="swirl-title" data-dark={current?.dark} style={{ "--ground": current?.ground ?? "#ead69f" } as CSSProperties}>
      <div className="swirl-stage" ref={box} aria-hidden="true">
        {(still || dropped) && <img src={`/stories/events/swirl-${pick}.webp`} alt="" width="1200" height="1000" decoding="async" />}
        {!still && <canvas ref={canvas} data-drawn={drawn} onClick={tap} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onPointerLeave={release} />}
      </div>
      <div className="swirl-top">
        <h1 id="swirl-title">Events at <br />Michigan Ross</h1>
        <NextUp />
      </div>
      <div className="swirl-picks" role="group" aria-label="Past events">
        {["All events", ...rows.map((r) => r.label)].map((label, i) => (
          <button key={label} type="button" aria-pressed={pick === i} onClick={() => choose(i)}>{label}</button>
        ))}
      </div>
      <div className="swirl-words" aria-live={touched ? "polite" : "off"}>
        <p className="swirl-lead" data-on={!pick} aria-hidden={!!pick}>Three events we hosted and two by BLDA, the Ross MBA club.</p>
        {rows.map(({ id, line, to, link, event, blda }, i) => (
          <div key={id} data-on={pick === i + 1} aria-hidden={pick !== i + 1}>
            <h2>{event.title}</h2>
            {blda && <p className="swirl-host">Hosted by BLDA, the Ross MBA club</p>}
            <p>{line}</p>
            <time dateTime={event.isoDate}>{event.date}</time>
            <Link className="swirl-link" to={to}>{link}<span className="eq-sr-only"> for {event.title}</span><ArrowUpRight aria-hidden="true" /></Link>
          </div>
        ))}
      </div>
    </section>
  );
}
