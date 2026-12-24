import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Square, Volume2 } from "lucide-react";

// Only voices that live on the device. Others send the words to the browser's
// maker, and those words say what someone looked up about their health.
const pick = () => {
  if (typeof speechSynthesis === "undefined") return null;
  const local = speechSynthesis.getVoices().filter((v) => v.localService && /^en\b/i.test(v.lang.replace("_", "-")));
  return local.find((v) => v.default)
    // Without an English default, novelty voices come first on a Mac.
    ?? local.find((v) => /samantha|zira|aria|jenny|daniel/i.test(v.name))
    ?? local.find((v) => /^en.us/i.test(v.lang))
    ?? local[0]
    ?? null;
};
const onVoices = (tell: () => void) => {
  if (typeof speechSynthesis === "undefined") return () => {};
  // Safari has no events here, so ask again once its list is ready.
  speechSynthesis.addEventListener?.("voiceschanged", tell);
  const again = setTimeout(tell, 800);
  return () => {
    clearTimeout(again);
    speechSynthesis.removeEventListener?.("voiceschanged", tell);
  };
};
const hasVoice = () => Boolean(pick());

/** Phone numbers digit by digit, with a rest between groups. */
const spoken = (text: string) =>
  text.replace(/\b(?:\d{3}-){1,2}\d{4}\b|\b(?:911|988)\b/g, (n) => n.split("-").map((g) => [...g].join(" ")).join(", "));

const BLOCKS = "h2, h3, p, .res-actions a, .res-steps li";

/** Reads the card or section it sits in, marking the part being read. Starts
    only when pressed, so it never talks over a screen reader on its own. It
    stops when `of`, what the card shows, changes under it. */
export function ReadAloud({ of, within = ".res-card, .res-plan" }: { of: string | number; within?: string }) {
  const can = useSyncExternalStore(onVoices, hasVoice, () => false);
  const [reading, setReading] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const halt = useRef<(() => void) | null>(null);

  useEffect(() => () => halt.current?.(), [of]);
  useEffect(() => {
    if (!reading) return;
    const off = new AbortController();
    const { signal } = off;
    addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      halt.current?.();
    }, { capture: true, signal });
    addEventListener("pagehide", () => halt.current?.(), { signal });
    return () => off.abort();
  }, [reading]);

  const read = () => {
    const card = button.current?.closest(within);
    const voice = pick();
    if (!card || !voice) return;
    speechSynthesis.cancel();
    const blocks = [...card.querySelectorAll<HTMLElement>(BLOCKS)].filter((b) => !b.closest("details:not([open]), .res-checked, .sr-only"));
    let on = true;
    let marked: HTMLElement | undefined;
    const mark = (next?: HTMLElement) => {
      marked?.removeAttribute("data-reading");
      marked = next;
      next?.setAttribute("data-reading", "");
    };
    const finish = () => {
      if (!on) return;
      on = false;
      halt.current = null;
      mark();
      setReading(false);
    };
    halt.current = () => {
      finish();
      speechSynthesis.cancel();
    };
    blocks.forEach((block, i) => {
      const words = block.innerText.trim().replace(/([.?!])?\s*\n\s*/g, (_, end) => `${end ?? "."} `);
      const part = new SpeechSynthesisUtterance(spoken(words));
      part.voice = voice;
      part.lang = voice.lang;
      part.onstart = () => on && mark(block);
      part.onend = () => i === blocks.length - 1 && finish();
      part.onerror = finish;
      speechSynthesis.speak(part);
    });
    setReading(true);
  };

  if (!can) return null;
  return (
    <button type="button" ref={button} className="res-read" onClick={() => (reading ? halt.current?.() : read())}>
      {reading ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
      {reading ? "Stop reading" : "Read aloud"}
    </button>
  );
}
