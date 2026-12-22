import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { events } from "../../lib/events";
import { useMotionPaused } from "./motionPreference";
import { past } from "./pastEvents";
import type { Stage } from "./stories/models/engine";
import "./event-swirl.css";

const rows = past.map((row) => ({ ...row, event: events.find((e) => e.id === row.id)! }));
const ARRIVE = 3600;

/** Every past event circling the club's mark. Picking one brings it forward
    with a link to its story. With motion off, still pictures stand in. */
export function EventSwirl() {
  const paused = useMotionPaused();
  const [failed, setFailed] = useState(false);
  const still = paused || failed;
  const [pick, setPick] = useState(0);
  const [touched, setTouched] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const far = useRef(0);
  const latest = useRef(pick);
  const navigate = useNavigate();

  const show = useCallback(() => stage.current?.show("swirl", far.current, latest.current), []);
  const choose = (next: number) => { setTouched(true); setPick(next); };
  useEffect(() => { latest.current = pick; show(); }, [pick, show]);

  useEffect(() => {
    if (still) return;
    const holder = box.current!, surface = canvas.current!;
    let gone = false, frame = 0;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = holder, wide = w > 899;
      const left = wide ? w * 0.36 : 0, size = wide ? Math.min((w - left) * 0.92, h) : Math.min(w * 1.02, h * 1.2);
      stage.current?.resize(w, h, { left: left + (w - left - size) / 2, top: (h - size) / 2 + (wide ? h * 0.02 : 0), size });
    };
    const sizes = new ResizeObserver(fit);
    const inView = new IntersectionObserver(([e]) => stage.current?.watch(e.isIntersecting));
    const lean = (e: globalThis.PointerEvent) => { if (e.pointerType === "mouse") stage.current?.lean(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    const lost = () => setFailed(true); // the pictures take over
    surface.addEventListener("webglcontextlost", lost);
    void (async () => {
      try {
        const [{ createStage }, { models }] = await Promise.all([import("./stories/models/engine"), import("./stories/models/events")]);
        if (gone) return;
        const made = createStage(surface, models);
        stage.current = made;
        await made.warm("swirl");
        if (gone) return;
      } catch {
        if (!gone) setFailed(true); // no WebGL, or the models didn't load
        return;
      }
      sizes.observe(holder); inView.observe(holder);
      addEventListener("pointermove", lean, { passive: true });
      fit();
      setDrawn(true);
      // They spin out once. After a pause they are already out. The clock starts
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
      surface.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(frame);
      sizes.disconnect(); inView.disconnect();
      removeEventListener("pointermove", lean);
      stage.current?.dispose();
      stage.current = null;
      setDrawn(false);
    };
  }, [still, show]);

  const under = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return stage.current?.hit(e.clientX - r.left, e.clientY - r.top);
  };
  const current = rows[pick - 1];
  const tap = (e: { clientX: number; clientY: number }) => {
    const hit = under(e);
    if (hit && hit === pick) void navigate(current.to);
    else if (hit) choose(hit);
  };

  return (
    <section className="swirl" aria-labelledby="swirl-title" data-dark={current?.dark} style={{ "--ground": current?.ground ?? "#ead69f" } as CSSProperties}>
      <div className="swirl-stage" ref={box} aria-hidden="true">
        {still
          ? <img src={`/stories/events/swirl-${pick}.webp`} alt="" width="1200" height="1000" decoding="async" />
          : <canvas ref={canvas} data-drawn={drawn} onClick={tap} onPointerMove={(e) => { if (e.pointerType === "mouse") e.currentTarget.style.cursor = under(e) ? "pointer" : ""; }} />}
      </div>
      <h1 id="swirl-title">Events at <br />Michigan Ross</h1>
      <div className="swirl-picks" role="group" aria-label="Past events">
        {["All events", ...rows.map((r) => r.label)].map((label, i) => (
          <button key={label} type="button" aria-pressed={pick === i} onClick={() => choose(i)}>{label}</button>
        ))}
      </div>
      <div className="swirl-words" aria-live={touched ? "polite" : "off"}>
        <p className="swirl-lead" data-on={!pick} aria-hidden={!!pick}>Three events we hosted and two by BLDA, the Ross MBA club. Pick one to look inside.</p>
        {rows.map(({ id, line, to, link, event, blda }, i) => (
          <div key={id} data-on={pick === i + 1} aria-hidden={pick !== i + 1}>
            <h2>{event.title}</h2>
            {blda && <p className="swirl-host">Hosted by BLDA, the Ross MBA club</p>}
            <p>{line}</p>
            <time dateTime={event.isoDate}>{event.date}</time>
            <Link className="swirl-link" to={to}>{link}<span className="eq-sr-only"> about {event.title}</span><ArrowUpRight aria-hidden="true" /></Link>
          </div>
        ))}
      </div>
    </section>
  );
}
