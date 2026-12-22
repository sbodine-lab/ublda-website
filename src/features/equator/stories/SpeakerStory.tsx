import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useMotionPaused } from "../motionPreference";
import type { Beat } from "./copy";
import { stories } from "./copy";
import { TeamTest } from "./TeamTest";
import type { SceneProps } from "./kit";
import * as bernstein from "./bernstein";
import * as page from "./page";
import * as joshi from "./joshi";
import * as damon from "./damon";
import * as wathore from "./wathore";
import * as lewis from "./lewis";
import * as parker from "./parker";
import "./stories.css";

/* Every key in a speaker's story has a drawing of the same name. */
const art: Record<string, { scenes: Record<string, ComponentType<SceneProps>>; Backdrop: ComponentType }> = {
  bernstein, page, joshi, damon, wathore, lewis, parker,
};

// Too short to pin a picture beside the words, as when a page is zoomed in.
const shortQuery = "(max-height:560px)";
const subscribeShort = (callback: () => void) => {
  const media = matchMedia(shortQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const useShort = () => useSyncExternalStore(subscribeShort, () => matchMedia(shortQuery).matches, () => false);

const anchor = (beat: Beat) => "story-" + beat.key;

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
            <span>{o.text}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function SpeakerStory({ id, name }: { id: string; name: string }) {
  const beats = stories[id];
  const { scenes } = art[id];
  const paused = useMotionPaused();
  const short = useShort();
  /* With motion off, or little height, each picture sits beside its own words. */
  const flow = paused || short;
  const sections = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const current = beats[active];

  useEffect(() => {
    if (flow) return;
    // Whichever part crosses the reading line decides the picture.
    const line = matchMedia("(max-width:767px)").matches ? "-72% 0px -27% 0px" : "-55% 0px -44% 0px";
    const watch = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        setActive(sections.current.indexOf(e.target as HTMLElement));
        setSeen(true);
      }),
      { rootMargin: line },
    );
    sections.current.forEach((el) => el && watch.observe(el));
    return () => watch.disconnect();
  }, [flow, id]);

  /* A picture with stages plays through them once, unless someone has chosen. */
  const steps = current.choices?.play ? current.choices.options.length : 0;
  const at = picks[current.key] ?? 0;
  const still = flow || !seen || touched[current.key] || at >= steps - 1;
  useEffect(() => {
    if (still) return;
    const timer = setTimeout(() => setPicks((p) => ({ ...p, [current.key]: at + 1 })), at ? 1100 : 1500);
    return () => clearTimeout(timer);
  }, [still, at, current.key]);

  const pickOf = (beat: Beat) =>
    picks[beat.key] ?? (flow && beat.choices?.play ? beat.choices.options.length - 1 : 0);
  const choose = (beat: Beat, i: number) => {
    setTouched((t) => ({ ...t, [beat.key]: true }));
    setPicks((p) => ({ ...p, [beat.key]: i }));
  };
  const scene = (beat: Beat, on: boolean) => {
    const Scene = scenes[beat.key];
    return (
      <svg viewBox="0 0 800 800" aria-hidden="true" focusable="false">
        <Scene on={on} pick={pickOf(beat)} />
      </svg>
    );
  };

  return (
    <section className={"story" + (flow ? " is-flow" : "")} aria-label={`${name}’s story`}>
      <div className="story-stage">
        {!flow && (
          <div className="story-frame" aria-hidden="true">
            {beats.map((beat, i) => (
              <div key={beat.key} className="story-scene" data-ground={beat.ground} data-open={i <= active} data-on={seen && i === active}>
                {scene(beat, seen && i === active)}
              </div>
            ))}
          </div>
        )}
        <nav className="story-rail" aria-label={`${name}’s timeline`}>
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
          <section key={beat.key} id={anchor(beat)} aria-labelledby={anchor(beat) + "-h"} ref={(el) => { sections.current[i] = el; }}>
            <div className="story-text">
              <p className="story-when">{beat.when}</p>
              <h2 id={anchor(beat) + "-h"}>{beat.title}</h2>
              {beat.text.map((p) => <p key={p}>{p}</p>)}
              {beat.choices && <Choices beat={beat} pick={pickOf(beat)} onPick={(n) => choose(beat, n)} touched={!!touched[beat.key]} />}
              {beat.key === "team" && <TeamTest onResult={(n) => choose(beat, n)} />}
              {beat.note && <p className="story-note">{beat.note}</p>}
              <p className="eq-sr-only">Picture: {beat.picture}</p>
            </div>
            {flow && (
              <div className="story-inset" data-ground={beat.ground}>{scene(beat, true)}</div>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

export function SpeakerBackdrop({ id }: { id: string }) {
  const { Backdrop } = art[id];
  return (
    <svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Backdrop />
    </svg>
  );
}
