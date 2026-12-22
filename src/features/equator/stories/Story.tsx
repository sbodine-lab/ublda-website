import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useMotionPaused } from "../motionPreference";
import type { Beat } from "./copy";
import type { Stage } from "./models/engine";
import type { Models } from "./models/kit";
import "./stories.css";

// Too short to hold a model beside the words, as when a page is zoomed in.
const shortQuery = "(max-height:560px)";
const subscribeShort = (callback: () => void) => {
  const media = matchMedia(shortQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const useShort = () => useSyncExternalStore(subscribeShort, () => matchMedia(shortQuery).matches, () => false);
const isPhone = () => matchMedia("(max-width:767px)").matches;
const anchor = (beat: Beat) => "story-" + beat.key;
const dark = (beat: Beat) => beat.ground === "navy" || beat.ground === "pine";

function Choices({ beat, pick, onPick, touched }: { beat: Beat; pick: number; onPick: (i: number) => void; touched: boolean }) {
  const { label, options } = beat.choices!;
  return (
    <div className="story-choices">
      <div role="group" aria-label={label}>
        {options.map((o, i) => (
          <button key={o.label} type="button" aria-pressed={i === pick} onClick={() => onPick(i)}>{o.label}</button>
        ))}
      </div>
      {/* All the answers share one space, so the page never jumps. */}
      <div className="story-answer" aria-live={touched ? "polite" : "off"}>
        {options.map((o, i) => (
          <p key={o.label} data-on={i === pick} aria-hidden={i !== pick}>
            {o.figure && <strong>{o.figure}</strong>}
            <span>{o.text}{o.source && <> <a href={o.source.url}>{o.source.label}</a></>}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** Every choice in a story as one number, three options to each, for a shared model. */
const packPicks = (beats: Beat[], picks: Record<string, number>) =>
  beats.filter((b) => b.choices).reduce((sum, b, i) => sum + (picks[b.key] ?? 0) * 3 ** i, 0);

type Props = {
  /** Whose story it is, for screen readers. */
  label: string;
  beats: Beat[];
  /** Brings in the models, one for each part's key. */
  load: () => Promise<{ models: Models }>;
  /** Folder of still pictures, made with scripts/story-pictures. */
  pictures: string;
  /** Anything a part needs beyond choices. `choose` changes its model. */
  extras?: Record<string, (choose: (option: number) => void) => ReactNode>;
  /** One model named "world" that the whole story moves through, instead of one for each part. */
  world?: boolean;
  className?: string;
};

/** A story in parts. One model at a time stands on a stage that stays put while
    the words go by. With motion off, each part has a still picture instead. */
export function Story({ label, beats, load, pictures, extras = {}, world = false, className = "" }: Props) {
  const paused = useMotionPaused();
  const short = useShort();
  const [failed, setFailed] = useState(false);
  const flow = paused || short || failed;
  const sections = useRef<(HTMLElement | null)[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(-1);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const current = beats[active];

  const latest = useRef({ picks, beats });
  useEffect(() => { latest.current = { picks, beats }; });

  /* Where the reader is decides the part, and how far through it the camera is. */
  const follow = useCallback(() => {
    const line = innerHeight * (isPhone() ? 0.8 : 0.55);
    const rects = sections.current.filter(Boolean).map((el) => el!.getBoundingClientRect());
    if (!rects.length) return;
    let i = rects.filter((r) => r.top <= line).length - 1;
    if (i >= 0) setSeen((s) => Math.max(s, i));
    i = Math.max(i, 0);
    setActive(i);
    const { beats: all, picks: chosen } = latest.current;
    const p = Math.min(1, Math.max(0, (line - rects[i].top) / rects[i].height));
    if (!world) stage.current?.show(all[i].key, p, chosen[all[i].key] ?? 0);
    else stage.current?.show("world", (i + p) / all.length, packPicks(all, chosen));
  }, [world]);

  useEffect(() => {
    if (flow) return;
    let frame = 0;
    const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; follow(); }); };
    follow();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, [flow, follow]);
  useEffect(() => { if (!flow) follow(); }, [picks, flow, follow]);

  /* The models arrive shortly before the story does. */
  useEffect(() => {
    if (flow) return;
    const holder = box.current!, surface = canvas.current!;
    let gone = false, started = false;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = holder;
      const top = 68, bottom = 74, phone = isPhone();
      const left = phone ? 0 : w * 0.4, size = Math.min(w - left, h - top - bottom) * (phone ? 0.92 : 1);
      stage.current?.resize(w, h, { left: left + (w - left - size) / 2, top: top + (h - top - bottom - size) / 2, size });
    };
    const sizes = new ResizeObserver(fit);
    const lean = (e: PointerEvent) => { if (e.pointerType === "mouse") stage.current?.lean(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    const start = async () => {
      started = true;
      try {
        const [{ createStage }, { models }] = await Promise.all([import("./models/engine"), load(), document.fonts.load("500 20px ClubSans")]);
        if (gone) return;
        stage.current = createStage(surface, models);
      } catch {
        if (!gone) setFailed(true); // no WebGL, or the models didn't load
        return;
      }
      sizes.observe(holder);
      fit();
      follow();
    };
    const lost = () => setFailed(true); // the pictures take over
    surface.addEventListener("webglcontextlost", lost);
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) void start(); }, { rootMargin: "900px 0px" });
    const inView = new IntersectionObserver(([e]) => stage.current?.watch(e.isIntersecting));
    near.observe(holder); inView.observe(holder);
    addEventListener("pointermove", lean, { passive: true });
    return () => {
      gone = true;
      surface.removeEventListener("webglcontextlost", lost);
      near.disconnect(); inView.disconnect(); sizes.disconnect();
      removeEventListener("pointermove", lean);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [flow, load, follow]);

  // Get the next model ready while the reader is still on this one.
  useEffect(() => {
    const next = beats[active + 1];
    if (flow || world || !next) return;
    const timer = setTimeout(() => stage.current?.ready(next.key), 700);
    return () => clearTimeout(timer);
  }, [active, beats, flow, world]);

  /* A model with stages plays through them once, unless someone has chosen. */
  const steps = current.choices?.play ? current.choices.options.length : 0;
  const at = picks[current.key] ?? 0;
  const still = flow || seen < active || touched[current.key] || at >= steps - 1;
  useEffect(() => {
    if (still) return;
    const timer = setTimeout(() => setPicks((p) => ({ ...p, [current.key]: at + 1 })), at ? 1700 : 2400);
    return () => clearTimeout(timer);
  }, [still, at, current.key]);

  /* Keeps the words centred while they are pinned, however tall they get. */
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(() => {
      const top = el.getBoundingClientRect().top;
      el.style.setProperty("--tall", el.offsetHeight + "px");
      // Opening Read more makes the words taller. Scroll back to where they
      // were pinned, so what was pressed stays under the finger.
      const passed = top - el.parentElement!.getBoundingClientRect().top;
      if (el.querySelector("details[open]") && passed > 0 && el.getBoundingClientRect().top < top - 1)
        scrollBy({ top: -passed, behavior: "instant" });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const pickOf = (beat: Beat) =>
    picks[beat.key] ?? (flow && beat.choices?.play ? beat.choices.options.length - 1 : 0);
  const choose = (beat: Beat, i: number) => {
    setTouched((t) => ({ ...t, [beat.key]: true }));
    setPicks((p) => ({ ...p, [beat.key]: i }));
  };

  return (
    <section className={"story" + (flow ? " is-flow" : "") + (className && " " + className)} aria-label={label} data-ground={flow ? undefined : current.ground} data-dark={!flow && dark(current)}>
      <div className="story-stage" ref={box}>
        {!flow && <canvas ref={canvas} aria-hidden="true" />}
        <nav className="story-rail" aria-label="Timeline">
          <ol style={{ "--at": active, "--stops": beats.length } as CSSProperties}>
            {beats.map((beat, i) => (
              <li key={beat.key} data-past={!flow && i < active}>
                <Link to={"#" + anchor(beat)} aria-current={!flow && i === active ? "step" : undefined}>
                  <i aria-hidden="true" />
                  <span>{beat.stop}<span className="eq-sr-only">, {beat.title}</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="story-words">
        {beats.map((beat, i) => (
          <section key={beat.key} id={anchor(beat)} aria-labelledby={anchor(beat) + "-h"} ref={(el) => { sections.current[i] = el; }}
            data-seen={flow || i <= seen} data-ground={flow ? beat.ground : undefined} data-dark={flow && dark(beat)}>
            <div className="story-text" ref={measure}>
              {beat.when && <p className="story-when">{beat.when}</p>}
              <h2 id={anchor(beat) + "-h"}>{beat.title}</h2>
              <p className="story-line">{beat.line}</p>
              {beat.choices && <Choices beat={beat} pick={pickOf(beat)} onPick={(n) => choose(beat, n)} touched={!!touched[beat.key]} />}
              {extras[beat.key]?.((n) => choose(beat, n))}
              {beat.link && (beat.link.url.startsWith("/")
                ? <Link className="story-link" to={beat.link.url}>{beat.link.label} <ArrowUpRight aria-hidden="true" /></Link>
                : <a className="story-link" href={beat.link.url}>{beat.link.label} <ArrowUpRight aria-hidden="true" /></a>)}
              {beat.more && (
                <details className="story-more">
                  <summary>Read more<span className="eq-sr-only"> about {beat.title}</span> <Plus aria-hidden="true" /></summary>
                  {beat.more.map((p) => <p key={p}>{p}</p>)}
                  {beat.note && <p>{beat.note}</p>}
                </details>
              )}
              <p className="eq-sr-only">Picture: {beat.picture}</p>
            </div>
            {flow && (
              <img src={`${pictures}/${beat.key}${beat.choices ? "-" + pickOf(beat) : ""}.webp`} alt="" width="1200" height="1000" loading="lazy" decoding="async" />
            )}
          </section>
        ))}
      </div>
    </section>
  );
}
