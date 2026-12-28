import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { firstLook } from "../../../lib/firstLook";
import { insist } from "../../../lib/insist";
import { reloadIfOutdated } from "../../../lib/outdated";
import { holdPlace, useMotionPaused } from "../motionPreference";
import { quietly } from "../pageLoading";
import { useSaver, useWebGL, watchLoss } from "../webgl";
import type { Beat } from "./copy";
import type { Stage } from "./models/engine";
import type { Models } from "./models/kit";
import { packPicks } from "./picks";
import { useSamePart } from "./useSamePart";
import "./stories.css";

/** With pictures the story is much shorter, so this puts the reader back where they were. */
function keepPlace(change: () => void) {
  const putBack = holdPlace(document.body);
  flushSync(change);
  putBack();
}

// Too short to hold a model beside the words, as when a page is zoomed in.
const shortQuery = "(max-height:560px)";
const subscribeShort = (callback: () => void) => {
  const media = matchMedia(shortQuery);
  const change = () => keepPlace(callback);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
};
const useShort = () => useSyncExternalStore(subscribeShort, () => matchMedia(shortQuery).matches, () => false);
const isPhone = () => matchMedia("(max-width:767px)").matches;
/** Keeps U-M on one line. */
const unbroken = (text: string) => text.split(/(U-M)/).map((part, i) => (i % 2 ? <span className="story-name" key={i}>{part}</span> : part));
const anchor = (beat: Beat) => "story-" + beat.key;
const dark = (beat: Beat) => beat.ground === "navy" || beat.ground === "pine";

function Choices({ beat, pick, onPick, touched }: { beat: Beat; pick: number; onPick: (i: number) => void; touched: boolean }) {
  const { label, options } = beat.choices!;
  return (
    <div className="story-choices">
      <div role="group" aria-label={label}>
        {options.map((o, i) => (
          <button key={o.label} type="button" data-open={o.open} aria-pressed={i === pick} onClick={() => onPick(i)}>{o.label}</button>
        ))}
      </div>
      {options.some((o) => o.picture) && <p className="eq-sr-only" aria-live="polite">{touched && options[pick].picture}</p>}
      {/* All the answers share one space, so the page never jumps. */}
      {options.some((o) => o.text) && (
        <div className="story-answer" aria-live={touched ? "polite" : "off"}>
          {options.map((o, i) => (
            <p key={o.label} data-on={i === pick} aria-hidden={i !== pick}>
              {o.figure && <strong>{o.figure}</strong>}
              <span>{o.text && unbroken(o.text)}{o.source && <> <a href={o.source.url}>{o.source.label}</a></>}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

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
  /** The page's own heading, beside the first model before the parts begin. */
  opening?: ReactNode;
  className?: string;
};

/** A story in parts. One model at a time stands on a stage that stays put while
    the words go by. With motion off, each part has a still picture instead. */
export function Story({ label, beats, load, pictures, extras = {}, world = false, opening, className = "" }: Props) {
  const paused = useMotionPaused();
  const short = useShort();
  const saver = useSaver();
  const webgl = useWebGL();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [covered, setCovered] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const flow = paused || short || saver || !webgl || failed;
  const sections = useRef<(HTMLElement | null)[]>([]);
  useSamePart();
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
    const line = innerHeight * (isPhone() ? 0.83 : 0.55);
    const rects = sections.current.filter(Boolean).map((el) => el!.getBoundingClientRect());
    if (!rects.length) return;
    let i = rects.filter((r) => r.top <= line).length - 1;
    if (i >= 0) setSeen((s) => Math.max(s, i));
    i = Math.max(i, 0);
    setActive(i);
    const { beats: all, picks: chosen } = latest.current;
    const p = Math.min(1, Math.max(0, (line - rects[i].top) / rects[i].height));
    if (!world) stage.current?.show(all[i].key, p, chosen[all[i].key] ?? 0);
    else stage.current?.show("world", (i + p) / all.length, packPicks(all.filter((b) => b.choices).map((b) => chosen[b.key] ?? 0)));
  }, [world]);

  // Words that were being read before the code arrived don't arrive again.
  useLayoutEffect(() => { if (firstLook.seen && !flow) follow(); }, [flow, follow]);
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
    let gone = false, dropped = false, started = false, inSight = false, wait = 0;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = holder;
      const top = 68, bottom = 74, phone = isPhone();
      const left = phone ? 0 : w * 0.4, size = Math.min(w - left, h - top - bottom) * (phone ? 0.92 : 1);
      stage.current?.resize(w, h, { left: left + (w - left - size) / 2, top: top + (h - top - bottom - size) / 2, size });
    };
    const sizes = new ResizeObserver(fit);
    const lean = (e: PointerEvent) => { if (e.pointerType === "mouse") stage.current?.lean(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    /* Dragging sideways turns the model. A finger moving up or down still scrolls. */
    let grabbed: number | null = null;
    // A second finger is a pinch, not another hand on the model.
    const grab = (e: PointerEvent) => { if (e.button || !e.isPrimary || !stage.current) return; grabbed = e.clientX; surface.setPointerCapture(e.pointerId); surface.dataset.held = "true"; };
    const drag = (e: PointerEvent) => { if (grabbed !== null && e.isPrimary) stage.current?.pull((grabbed - e.clientX) / Math.min(innerWidth, 700)); };
    const drop = (e: PointerEvent) => { if (!e.isPrimary) return; grabbed = null; delete surface.dataset.held; stage.current?.pull(null); };
    const start = async () => {
      started = true;
      try {
        const [{ createStage }, { models }] = await Promise.all([insist(() => quietly(() => import("./models/engine"))), insist(() => quietly(load)), document.fonts.load("500 20px ClubSans").catch(() => [])]);
        if (gone) return;
        const made = createStage(surface, models);
        stage.current = made;
        made.watch(inSight);
        await made.warm(world ? "world" : latest.current.beats[0].key);
        if (gone) return;
      } catch (error) {
        // The models didn't load, or 3D stopped working.
        if (!gone && !dropped && !(await reloadIfOutdated(error))) keepPlace(() => setFailed(true));
        return;
      }
      setReady(true);
      wait = window.setTimeout(() => setCovered(false), 700);
      sizes.observe(holder);
      fit();
      follow();
    };
    const unwatch = watchLoss(surface, {
      // A picture of this part stands in until the model is back.
      lost: () => { dropped = true; clearTimeout(wait); stage.current?.watch(false); setCovered(true); setReady(false); },
      found: () => setAttempt((n) => n + 1),
      over: () => keepPlace(() => setFailed(true)), // the pictures take over
    });
    surface.addEventListener("pointerdown", grab); surface.addEventListener("pointermove", drag);
    surface.addEventListener("pointerup", drop); surface.addEventListener("pointercancel", drop);
    const near = new IntersectionObserver((seen) => { if (seen.at(-1)!.isIntersecting && !started) void start(); }, { rootMargin: "900px 0px" });
    const inView = new IntersectionObserver((seen) => { inSight = seen.at(-1)!.isIntersecting; stage.current?.watch(inSight); }, { rootMargin: "200px 0px" });
    near.observe(holder); inView.observe(holder);
    addEventListener("pointermove", lean, { passive: true });
    return () => {
      gone = true;
      clearTimeout(wait);
      unwatch();
      surface.removeEventListener("pointerdown", grab); surface.removeEventListener("pointermove", drag);
      surface.removeEventListener("pointerup", drop); surface.removeEventListener("pointercancel", drop);
      near.disconnect(); inView.disconnect(); sizes.disconnect();
      removeEventListener("pointermove", lean);
      stage.current?.dispose();
      stage.current = null;
      setReady(false);
      setCovered(true);
    };
  }, [flow, load, follow, world, attempt]);

  // Get the other models ready while the reader is still, the next one first.
  useEffect(() => {
    if (ready && !world) stage.current?.prepare([...beats.slice(active), ...beats.slice(0, active).reverse()].map((beat) => beat.key));
  }, [ready, active, beats, world]);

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
    const watch = new ResizeObserver(() => el.style.setProperty("--tall", el.offsetHeight + "px"));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const pickOf = (beat: Beat) =>
    picks[beat.key] ?? (flow && beat.choices?.play ? beat.choices.options.length - 1 : 0);
  const picture = (beat: Beat) => `${pictures}/${beat.key}${beat.choices ? "-" + pickOf(beat) : ""}.webp`;
  const choose = (beat: Beat, i: number) => {
    setTouched((t) => ({ ...t, [beat.key]: true }));
    setPicks((p) => ({ ...p, [beat.key]: i }));
  };

  return (
    <section className={"story" + (flow ? " is-flow" : "") + (className && " " + className)} aria-label={label} data-ground={flow ? undefined : current.ground} data-dark={!flow && dark(current)}>
      {flow && opening}
      <div className="story-stage" ref={box}>
        {/* On a slow connection a picture stands here until the model does. */}
        {!flow && covered && <img className="story-wait" data-gone={ready} src={world ? `${pictures}/start.webp` : picture(current)} alt="" width="1200" height="1000" loading="lazy" decoding="async" fetchPriority={world ? "high" : "low"} />}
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
        {!flow && opening}
        {beats.map((beat, i) => (
          <section key={beat.key} id={anchor(beat)} aria-labelledby={anchor(beat) + "-h"} ref={(el) => { sections.current[i] = el; }}
            data-seen={flow || i <= seen} data-ground={flow ? beat.ground : undefined} data-dark={flow && dark(beat)}>
            <div className="story-text" ref={measure}>
              {beat.when && <p className="story-when">{beat.when}</p>}
              <h2 id={anchor(beat) + "-h"}>{beat.title}</h2>
              <p className="story-line">{unbroken(beat.line)}</p>
              {beat.more?.map((p) => <p className="story-more" key={p}>{unbroken(p)}</p>)}
              {beat.choices && <Choices beat={beat} pick={pickOf(beat)} onPick={(n) => choose(beat, n)} touched={!!touched[beat.key]} />}
              {extras[beat.key]?.((n) => choose(beat, n))}
              {beat.link && (beat.link.url.startsWith("/")
                ? <Link className="story-link" to={beat.link.url}>{beat.link.label} <ArrowUpRight aria-hidden="true" /></Link>
                : <a className="story-link" href={beat.link.url}>{beat.link.label} <ArrowUpRight aria-hidden="true" /></a>)}
              <p className="eq-sr-only">Picture: {beat.picture}</p>
            </div>
            {flow && (
              <img src={picture(beat)} alt="" width="1200" height="1000" loading="lazy" decoding="async" />
            )}
          </section>
        ))}
      </div>
    </section>
  );
}
